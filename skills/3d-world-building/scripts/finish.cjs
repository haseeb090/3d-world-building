// Maps for foil and embossing on a label, so the printed metal shines and the raised parts catch
// the light: roughness, metalness and (for embossing) a normal map, each the label's own size.
//   node finish.cjs <label> --foil <#colour or mask.png> [--emboss <mask.png>] [--tolerance 10]
//                   [--varnish <mask.png>] [--gleam 0.24]
//                   [--rough 0.55] [--shine 0.18] [--depth 3] [--edge 6] [--out folder]
//
// --foil     where the foil is: a colour in the artwork (where the artwork marks the foil with a
//            flat colour of its own), or a mask picture, white where the foil lies.
// --emboss   a mask picture, white where the label is raised (a crest, a name). Blurred into a
//            gentle rise and turned into a normal map. Give the foil mask here too for raised foil.
// --varnish  a mask picture, white where a gloss varnish lies over matt print (a spot varnish: a
//            picture, a name, a pattern that shines as the pack turns); --gleam is its roughness.
// --tolerance  how near a colour counts as the foil's, in percent of the whole colour range.
// --rough    roughness of the printed ink; --shine roughness of the foil (0 is a mirror).
// --depth    how steep the embossing looks.
// --edge     how wide the slope at the edge of a raised part is, in pixels of the label (by
//            default a 150th of its shorter side). Small type and fine lines want a narrow one:
//            about half a millimetre of the print.
// A mask must have the label's shape (it is scaled to the label's size); a mask of another shape
// is refused. Clear parts of the label are not foil: the pack's own material shows there.
//
// Writes <name>.roughness.png, <name>.metalness.png and, with --emboss, <name>.normal.png. In
// three.js: roughnessMap, metalnessMap (a grey picture serves both: three reads its green and
// blue), and normalMap, whose green points up the picture as three expects.
const fs = require("fs")
const path = require("path")
const { RANGE, hex } = require("./cutout.cjs")

const args = { _: [] }
for (let index = 2; index < process.argv.length; index++) {
  const word = process.argv[index]
  if (!word.startsWith("--")) { args._.push(word); continue }
  const next = process.argv[index + 1]
  args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
}
const stop = (reason) => { console.error("finish: " + reason); process.exit(1) }
const file = args._[0]
if (!file || !fs.existsSync(file) || (!args.foil && !args.emboss && !args.varnish)) stop("give a label and what to finish: node finish.cjs <label> --foil <#colour or mask.png> [--emboss <mask.png>] [--varnish <mask.png>]")
const rough = Number(args.rough ?? 0.55), shine = Number(args.shine ?? 0.18), depth = Number(args.depth ?? 3), gleam = Number(args.gleam ?? 0.24)

;(async () => {
  const { sharp } = require("./site.cjs")
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width, height } = info
  const n = width * height
  console.log(`${path.basename(file)}: ${width}x${height}`)

  // A mask of the label's shape, as 0 to 1 a pixel.
  async function mask(name) {
    if (!fs.existsSync(name)) stop(`no such mask: ${name}`)
    const meta = await sharp(name).metadata()
    const off = (meta.width / meta.height) / (width / height) - 1
    if (Math.abs(off) > 0.01) stop(`${path.basename(name)} is ${meta.width}x${meta.height}, a different shape from the label (${(off * 100).toFixed(0)}%): draw the mask on the label's own canvas.`)
    const grey = await sharp(name).flatten({ background: "#000000" }).resize(width, height, { fit: "fill" }).greyscale().extractChannel(0).raw().toBuffer()
    return Float32Array.from(grey, (v) => v / 255)
  }

  const folder = args.out || path.dirname(file)
  fs.mkdirSync(folder, { recursive: true })
  const base = path.join(folder, path.basename(file, path.extname(file)))
  const grey = (values, name) => sharp(Buffer.from(values.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255))), { raw: { width, height, channels: 1 } }).png().toFile(base + name)

  // The print's own roughness: the ink's, and the varnish's where a spot varnish lies.
  const varnish = args.varnish ? await mask(String(args.varnish)) : null
  const printed = (i) => (varnish ? rough + (gleam - rough) * varnish[i] : rough)
  if (varnish && !args.foil) {
    await grey(Array.from(varnish, (_, i) => printed(i)), ".roughness.png")
    console.log(`wrote ${base}.roughness.png: roughness ${rough} on ink, ${gleam} under the varnish`)
  }

  if (args.foil) {
    let foil
    const colour = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(args.foil))
    if (colour) {
      const h = colour[1].length === 3 ? colour[1].replace(/./g, "$&$&") : colour[1]
      const want = [0, 2, 4].map((at) => parseInt(h.slice(at, at + 2), 16))
      const limit = (Number(args.tolerance || 10) / 100) * RANGE
      foil = new Float32Array(n)
      for (let i = 0; i < n; i++) {
        const d = Math.hypot(data[i * 4] - want[0], data[i * 4 + 1] - want[1], data[i * 4 + 2] - want[2])
        // Full foil within the tolerance, fading out over a quarter as much again: the soft rim of a letter.
        foil[i] = Math.max(0, Math.min(1, (1.25 - d / limit) * 4)) * (data[i * 4 + 3] / 255)
      }
      // The soft rim between two other colours can pass for the foil's (green on yellow is gold
      // half way): a line that thin is taken away, the foil's own shapes keep their size.
      const opened = await sharp(Buffer.from(foil.map((v) => v * 255)), { raw: { width, height, channels: 1 } }).erode(1).dilate(1).extractChannel(0).raw().toBuffer()
      foil = Float32Array.from(opened, (v) => v / 255)
    } else foil = await mask(String(args.foil))
    let covered = 0
    for (const v of foil) covered += v
    if (covered < 0.0005 * n) {
      // Say which colours the artwork does have, most used first, so the right one can be given.
      const count = new Map()
      for (let i = 0; i < n; i += 7) if (data[i * 4 + 3] > 128) {
        const key = hex([0, 1, 2].map((c) => data[i * 4 + c] & 0xf0 | 0x08))
        count.set(key, (count.get(key) || 0) + 1)
      }
      const most = [...count].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([key]) => key).join(" ")
      stop(`no foil found: nothing in the label is near ${args.foil}. Its main colours are about ${most}. Give one of those, raise --tolerance, or draw a mask.`)
    }
    await grey(Array.from(foil, (m, i) => printed(i) + (shine - printed(i)) * m), ".roughness.png")
    await grey(Array.from(foil), ".metalness.png")
    console.log(`  foil covers ${((100 * covered) / n).toFixed(1)}% of the label; roughness ${rough} on ink, ${shine} on foil`)
    console.log(`wrote ${base}.roughness.png and .metalness.png`)
  }

  if (args.emboss) {
    // Height: the mask blurred into a rise with sloped sides. Then its slope, a pixel at a time.
    const raised = await mask(String(args.emboss))
    const soft = Number(args.edge) > 0 ? Math.max(1, Number(args.edge) / 2) : Math.max(1, Math.round(Math.min(width, height) / 300))
    const rise = await sharp(Buffer.from(raised.map((v) => v * 255)), { raw: { width, height, channels: 1 } }).blur(soft).extractChannel(0).raw().toBuffer()
    const at = (x, y) => rise[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))] / 255
    const normal = Buffer.alloc(n * 3)
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * depth * soft
      const dy = (at(x, y + 1) - at(x, y - 1)) * depth * soft
      // x to the right, y up the picture (rows run down, hence +dy), z out of the label.
      const length = Math.hypot(dx, dy, 1)
      const i = (y * width + x) * 3
      normal[i] = Math.round((-dx / length * 0.5 + 0.5) * 255)
      normal[i + 1] = Math.round((dy / length * 0.5 + 0.5) * 255)
      normal[i + 2] = Math.round((1 / length * 0.5 + 0.5) * 255)
    }
    await sharp(normal, { raw: { width, height, channels: 3 } }).png().toFile(base + ".normal.png")
    let area = 0
    for (const v of raised) area += v
    console.log(`  embossing covers ${((100 * area) / n).toFixed(1)}% of the label, its sides ${soft * 2} px wide`)
    console.log(`wrote ${base}.normal.png`)
  }
})().catch((error) => stop(error.message))
