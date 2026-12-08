// Cuts a photograph into sheets by depth, for a ride that goes into it (world/Depths.js
// `layers`). One sheet bent by its depth map holds while the camera moves a little; go further
// and the near rock pulls away from the peaks and there is nothing behind it. Cut into sheets,
// each sheet carries what the sheets in front of it hid, filled in, so the camera can move until
// the fill shows.
//
//   node depth-layers.cjs <photo> <depth map> [--layers 4] [--fill clean.png] [--out folder]
//
// --layers  how many sheets (2 to 6; 4 unless said). Where they are cut is found from the
//           depth map itself, at the gaps between what is near and what is far (multi-level
//           Otsu), not at even steps: a cut through the middle of a rock would show.
// --fill    the same photograph with the near things taken out (photographed again without
//           them, or made with an image model told to remove them and change nothing else).
//           What a sheet hid is then taken from it. Without one, it is filled by spreading the
//           sheet's own colours inward from round the hole: soft, fine for a ride that moves a
//           few metres, and visible if the camera goes far round the near thing.
// --out     the folder to write into (default: beside the photo, a folder named after it)
//
// Writes <out>/layers.json ({ width, height, cuts, layers: [{ image, depth }] } far to near),
// and per sheet <n>.webp (the colour, with the parts that belong to farther sheets clear) and
// <n>-depth.png (its depth, with what it hid filled in too, so the sheet bends smoothly behind
// the near thing). Uses sharp, from the site or from the depth tools (depth-map.cjs --setup).
const fs = require("fs")
const os = require("os")
const path = require("path")
const { createRequire } = require("module")

const WIDEST = 2048
const args = process.argv.slice(2)
const words = []
const options = {}
for (let index = 0; index < args.length; index++) {
  if (!args[index].startsWith("--")) words.push(args[index])
  else options[args[index].slice(2)] = args[index + 1] && !args[index + 1].startsWith("--") ? args[++index] : true
}

function find(name) {
  const tools = process.env.DEPTH_TOOLS || path.join(os.homedir(), ".cache", "3d-world-building", "depth")
  for (const from of [path.join(process.cwd(), "package.json"), path.join(tools, "package.json")]) {
    try {
      return createRequire(from)(name)
    } catch {}
  }
  return null
}

// Where to cut a histogram of 256 depths into `count` runs, so each run is as alike inside and
// as unlike the next as can be (the sum of each run's weight times its mean squared, at its
// largest). Returns the count - 1 depths the runs start at, in order.
function cutsOf(histogram, count) {
  const weight = [0]
  const moment = [0]
  for (let level = 0; level < 256; level++) {
    weight.push(weight[level] + histogram[level])
    moment.push(moment[level] + histogram[level] * level)
  }
  const worth = (from, to) => {
    const w = weight[to] - weight[from]
    return w > 0 ? ((moment[to] - moment[from]) ** 2) / w : 0
  }
  // best[k][j]: the most the first j levels are worth cut into k runs; from[k][j]: where its last run starts.
  const best = [Array.from({ length: 257 }, (_, j) => worth(0, j))]
  const from = [Array(257).fill(0)]
  for (let k = 1; k < count; k++) {
    best.push(Array(257).fill(-Infinity))
    from.push(Array(257).fill(0))
    for (let j = k + 1; j <= 256; j++) {
      for (let i = k; i < j; i++) {
        const value = best[k - 1][i] + worth(i, j)
        if (value > best[k][j]) {
          best[k][j] = value
          from[k][j] = i
        }
      }
    }
  }
  const cuts = []
  for (let k = count - 1, j = 256; k > 0; k--) {
    j = from[k][j]
    cuts.unshift(j)
  }
  return cuts
}

// Fills the unknown pixels of `values` (channels per pixel) from the known ones round them: the
// picture is halved again and again, averaging only what is known, and each hole takes the
// value of the first smaller copy that has something there (push-pull).
function fillHoles(values, known, width, height, channels) {
  const levels = [{ values: Float32Array.from(values), weight: Float32Array.from(known), width, height }]
  while (levels.at(-1).width > 1 || levels.at(-1).height > 1) {
    const fine = levels.at(-1)
    const w = Math.max(1, Math.ceil(fine.width / 2))
    const h = Math.max(1, Math.ceil(fine.height / 2))
    const sums = new Float32Array(w * h * channels)
    const weight = new Float32Array(w * h)
    for (let y = 0; y < fine.height; y++) {
      for (let x = 0; x < fine.width; x++) {
        const from = y * fine.width + x
        const to = (y >> 1) * w + (x >> 1)
        const k = fine.weight[from]
        if (!k) continue
        weight[to] += k
        for (let c = 0; c < channels; c++) sums[to * channels + c] += fine.values[from * channels + c] * k
      }
    }
    for (let at = 0; at < w * h; at++) {
      if (!weight[at]) continue
      for (let c = 0; c < channels; c++) sums[at * channels + c] /= weight[at]
      weight[at] = 1
    }
    levels.push({ values: sums, weight, width: w, height: h })
  }
  for (let level = levels.length - 2; level >= 0; level--) {
    const fine = levels[level]
    const coarse = levels[level + 1]
    // Read between the smaller copy's pixels, not from the nearest one: blocks would show.
    const clampX = (x) => Math.min(coarse.width - 1, Math.max(0, x))
    const clampY = (y) => Math.min(coarse.height - 1, Math.max(0, y))
    for (let y = 0; y < fine.height; y++) {
      const fy = (y + 0.5) / 2 - 0.5
      const y0 = Math.floor(fy)
      const ty = fy - y0
      for (let x = 0; x < fine.width; x++) {
        const at = y * fine.width + x
        if (fine.weight[at]) continue
        const fx = (x + 0.5) / 2 - 0.5
        const x0 = Math.floor(fx)
        const tx = fx - x0
        const a = clampY(y0) * coarse.width
        const b = clampY(y0 + 1) * coarse.width
        const corners = [[a + clampX(x0), (1 - tx) * (1 - ty)], [a + clampX(x0 + 1), tx * (1 - ty)], [b + clampX(x0), (1 - tx) * ty], [b + clampX(x0 + 1), tx * ty]]
        for (let c = 0; c < channels; c++) {
          let sum = 0
          for (const [from, share] of corners) sum += coarse.values[from * channels + c] * share
          fine.values[at * channels + c] = sum
        }
        fine.weight[at] = 1
      }
    }
  }
  return levels[0].values
}

async function main() {
  const [photo, depthFile] = words
  if (!photo || !depthFile) {
    console.error("usage: node depth-layers.cjs <photo> <depth map> [--layers 4] [--fill clean.png] [--out folder]")
    process.exit(1)
  }
  const sharp = find("sharp")
  if (!sharp) {
    console.error("sharp is not installed in this site or in the depth tools: node depth-map.cjs --setup says how")
    process.exit(1)
  }
  const count = Math.min(6, Math.max(2, Number(options.layers) || 4))
  const meta = await sharp(photo).metadata()
  const width = Math.min(WIDEST, meta.width)
  const height = Math.round((meta.height * width) / meta.width)
  const rgbOf = (file) => sharp(file).removeAlpha().resize(width, height, { fit: "fill" }).toColourspace("srgb").raw().toBuffer()
  const colour = await rgbOf(photo)
  const clean = options.fill ? await rgbOf(options.fill) : null
  const depth = await sharp(depthFile).resize(width, height, { fit: "fill" }).toColourspace("b-w").raw().toBuffer()
  const pixels = width * height

  const histogram = new Float64Array(256)
  for (let at = 0; at < pixels; at++) histogram[depth[at]]++
  const cuts = cutsOf(histogram, count)
  const starts = [0, ...cuts]
  const ends = [...cuts, 256]

  const name = path.basename(photo, path.extname(photo))
  const out = path.resolve(options.out || path.join(path.dirname(photo), name + "-layers"))
  fs.mkdirSync(out, { recursive: true })
  const layers = []
  for (let layer = 0; layer < count; layer++) {
    const [low, high] = [starts[layer], ends[layer]]
    // Its own pixels are known; what nearer sheets cover is filled; what is farther is clear.
    const known = new Float32Array(pixels)
    let own = 0
    for (let at = 0; at < pixels; at++) if (depth[at] >= low && depth[at] < high) known[at] = 1, own++
    if (!own) continue
    const values = new Float32Array(pixels * 4)
    for (let at = 0; at < pixels; at++) {
      values[at * 4] = colour[at * 3]
      values[at * 4 + 1] = colour[at * 3 + 1]
      values[at * 4 + 2] = colour[at * 3 + 2]
      values[at * 4 + 3] = depth[at]
    }
    const filled = fillHoles(values, known, width, height, 4)
    const rgba = Buffer.alloc(pixels * 4)
    const deep = Buffer.alloc(pixels)
    for (let at = 0; at < pixels; at++) {
      const hidden = depth[at] >= high
      const mine = known[at] === 1
      const fromClean = hidden && clean
      for (let c = 0; c < 3; c++) rgba[at * 4 + c] = Math.round(mine ? colour[at * 3 + c] : fromClean ? clean[at * 3 + c] : filled[at * 4 + c])
      // The farthest sheet is whole; the others are clear where a farther sheet shows.
      rgba[at * 4 + 3] = layer === 0 || mine || hidden ? 255 : 0
      deep[at] = Math.round(Math.min(high - 1, Math.max(low, mine ? depth[at] : filled[at * 4 + 3])))
    }
    // A sheet's edge against the sheets beyond it is softened a pixel, so it does not shimmer.
    const alpha = await sharp(rgba, { raw: { width, height, channels: 4 } }).extractChannel(3).blur(0.8).raw().toBuffer()
    for (let at = 0; at < pixels; at++) rgba[at * 4 + 3] = alpha[at]
    await sharp(rgba, { raw: { width, height, channels: 4 } }).webp({ quality: 88, alphaQuality: 90 }).toFile(path.join(out, `${layer}.webp`))
    await sharp(deep, { raw: { width, height, channels: 1 } }).blur(1).png({ compressionLevel: 9 }).toFile(path.join(out, `${layer}-depth.png`))
    layers.push({ image: `${layer}.webp`, depth: `${layer}-depth.png` })
    console.log(`sheet ${layers.length - 1}: depths ${low} to ${high - 1}, ${Math.round((own / pixels) * 100)}% of the picture its own`)
  }
  fs.writeFileSync(path.join(out, "layers.json"), JSON.stringify({ width, height, cuts, layers }, null, 2) + "\n")
  console.log(`${path.relative(process.cwd(), out)}/layers.json  ${layers.length} sheets, cut at ${cuts.join(", ")}`)
}

main().catch((error) => {
  console.error(error.message || error)
  process.exit(1)
})
