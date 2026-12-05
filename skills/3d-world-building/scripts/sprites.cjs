// Finds each separate thing in pictures of cut-outs, trims it, and packs them all into one atlas
// with its cells written as JSON, for a scene that draws many small pictures in one draw call.
//   node sprites.cjs <picture> [<picture> ...] [--name atlas] [--max 512] [--gap 6] [--pad 4] [--out folder]
//
// A picture with clear parts (a PNG with transparency) is read by its alpha. One without is read
// as things on a plain ground, which is taken away first (cutout.cjs, with its --tolerance).
// Things closer than --gap pixels are one thing (a stalk drawn apart from its leaf). Specks
// smaller than a two-thousandth of the picture are left out and counted. Each thing is scaled
// so its longer side is at most --max pixels, and cells sit --pad clear pixels apart, so a
// mip-mapped cell does not pick up its neighbour's edge.
//
// Writes <name>.png and <name>.json:
//   { "image": "atlas.png", "width": 1024, "height": 512,
//     "cells": [{ "name": "sheet-1", "from": "sheet.png", "x": 4, "y": 4, "w": 420, "h": 420,
//                 "uv": [u0, v0, u1, v1] }] }
// x, y, w, h are pixels from the top left. uv is the same box in texture terms as three.js
// reads a picture by default (flipY): u across from the left, v up from the bottom.
// Cells are named after their picture and numbered in reading order (rows, then left to right).
const fs = require("fs")
const path = require("path")
const { cut, pieces } = require("./cutout.cjs")

const args = { _: [] }
for (let index = 2; index < process.argv.length; index++) {
  const word = process.argv[index]
  if (!word.startsWith("--")) { args._.push(word); continue }
  const next = process.argv[index + 1]
  args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
}
const stop = (reason) => { console.error("sprites: " + reason); process.exit(1) }
if (!args._.length) stop("give one or more pictures: node sprites.cjs <picture> [...] [--name atlas] [--max 512] [--gap 6] [--pad 4] [--out folder]")
for (const file of args._) if (!fs.existsSync(file)) stop("no such picture: " + file)
const max = Number(args.max || 512), gap = Number(args.gap ?? 6), pad = Number(args.pad ?? 4)
const LARGEST = 4096 // the atlas is kept to this side; a weak device may take less (gl.MAX_TEXTURE_SIZE)

// Shelf packing: tallest first, rows left to right. Returns the height used at this width.
function pack(cells, width) {
  let x = pad, y = pad, row = 0
  for (const cell of cells) {
    if (x + cell.w + pad > width) { x = pad; y += row + pad; row = 0 }
    if (cell.w + 2 * pad > width) return Infinity
    cell.x = x
    cell.y = y
    x += cell.w + pad
    row = Math.max(row, cell.h)
  }
  return y + row + pad
}

;(async () => {
  const { sharp } = require("./site.cjs")
  const cells = []
  for (const file of args._) {
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const { width, height } = info
    let clear = 0
    for (let i = 3; i < data.length; i += 4) if (data[i] < 128) clear++
    let rgba = data
    if (clear < 0.01 * width * height) {
      const made = await cut(sharp, data, width, height, 4, { tolerance: Number(args.tolerance || 12) })
      if (made.plain < 0.9) stop(`${path.basename(file)} has no clear parts and no plain ground (${Math.round(100 * made.plain)}% of its edge is near one colour): cut the things out first.`)
      rgba = made.rgba
      console.log(`${path.basename(file)}: ${width}x${height}, no clear parts: took the plain ground away`)
    } else console.log(`${path.basename(file)}: ${width}x${height}, read by its clear parts`)
    const mask = new Uint8Array(width * height)
    for (let i = 0; i < mask.length; i++) mask[i] = rgba[i * 4 + 3] > 16 ? 1 : 0
    const found = pieces(mask, width, height)
    const least = Math.max(16, (width * height) / 2000)
    // Join the pieces whose boxes come within the gap, until none do.
    let groups = found.pieces.map((piece) => ({ ...piece, ids: [piece.id] }))
    for (let joined = true; joined; ) {
      joined = false
      for (let a = 0; a < groups.length; a++) for (let b = a + 1; b < groups.length; b++) {
        const one = groups[a], two = groups[b]
        if (one.left - gap > two.right || two.left - gap > one.right || one.top - gap > two.bottom || two.top - gap > one.bottom) continue
        groups[a] = { left: Math.min(one.left, two.left), top: Math.min(one.top, two.top), right: Math.max(one.right, two.right), bottom: Math.max(one.bottom, two.bottom), size: one.size + two.size, ids: [...one.ids, ...two.ids] }
        groups.splice(b, 1)
        b = a // the grown box is checked against the rest again
        joined = true
      }
    }
    // What is still a speck once joined is left out.
    const specks = groups.filter((group) => group.size < least)
    groups = groups.filter((group) => group.size >= least)
    // Reading order: a thing starts a new row when its top is below the middle of the row's first.
    groups.sort((a, b) => a.top - b.top)
    const ordered = []
    while (groups.length) {
      const first = groups[0], line = groups.filter((g) => g.top <= (first.top + first.bottom) / 2)
      ordered.push(...line.sort((a, b) => a.left - b.left))
      groups = groups.filter((g) => !line.includes(g))
    }
    const name = path.basename(file, path.extname(file))
    for (const [n, group] of ordered.entries()) {
      const w = group.right + 1 - group.left, h = group.bottom + 1 - group.top
      const own = new Set(group.ids)
      const piece = Buffer.alloc(w * h * 4)
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (group.top + y) * width + group.left + x
        // Only this thing's own pixels and its soft rim: a neighbour reaching into the box is left out.
        const near = own.has(found.label[i]) || (!found.label[i] && [-1, 1, -width, width].some((d) => own.has(found.label[i + d])))
        if (near) rgba.copy(piece, (y * w + x) * 4, i * 4, i * 4 + 4)
      }
      const scale = Math.min(1, max / Math.max(w, h))
      const cell = { name: `${name}-${n + 1}`, from: path.basename(file), w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) }
      cell.data = await sharp(piece, { raw: { width: w, height: h, channels: 4 } }).resize(cell.w, cell.h).png().toBuffer()
      cells.push(cell)
      console.log(`  ${cell.name}: ${w}x${h} at ${group.left},${group.top}` + (scale < 1 ? `, scaled to ${cell.w}x${cell.h}` : "") + (group.ids.length > 1 ? `, ${group.ids.length} pieces joined` : ""))
    }
    if (specks.length) console.log(`  left out ${specks.length} speck${specks.length > 1 ? "s" : ""} smaller than ${Math.round(least)} px`)
  }
  if (!cells.length) stop("no things were found in the pictures.")

  // The smallest square-ish atlas, in widths of a power of two, that holds every cell.
  cells.sort((a, b) => b.h - a.h || b.w - a.w)
  let best = null
  for (let width = 64; width <= LARGEST; width *= 2) {
    const tall = pack(cells, width)
    if (tall > LARGEST || tall > width) continue
    const height = Math.ceil(tall / 4) * 4
    if (!best || width * height < best.width * best.height) best = { width, height }
  }
  if (!best) stop(`the cells do not fit in one ${LARGEST}x${LARGEST} atlas: lower --max, or split the pictures into two atlases.`)
  pack(cells, best.width)

  const folder = args.out || path.dirname(args._[0])
  fs.mkdirSync(folder, { recursive: true })
  const name = args.name || "atlas"
  const image = path.join(folder, name + ".png")
  await sharp({ create: { width: best.width, height: best.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(cells.map((cell) => ({ input: cell.data, left: cell.x, top: cell.y })))
    .png()
    .toFile(image)
  const r = (v) => Math.round(v * 100000) / 100000
  const json = {
    image: name + ".png",
    width: best.width,
    height: best.height,
    cells: cells
      .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))
      .map(({ name, from, x, y, w, h }) => ({ name, from, x, y, w, h, uv: [r(x / best.width), r(1 - (y + h) / best.height), r((x + w) / best.width), r(1 - y / best.height)] })),
  }
  fs.writeFileSync(path.join(folder, name + ".json"), JSON.stringify(json, null, 1) + "\n")
  console.log(`packed ${cells.length} cells into ${best.width}x${best.height}`)
  console.log(`wrote ${image} and ${name}.json`)
})().catch((error) => stop(error.message))
