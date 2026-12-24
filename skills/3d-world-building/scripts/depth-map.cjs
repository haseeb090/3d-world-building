// Makes a depth map for a photograph: a grey picture of the same size, white where the
// photograph is near and black where it is far, for the depth kit (world/Depths.js) and for a
// particle cloud made from a photograph (world/Particles.js).
//
//   node depth-map.cjs <photo> [<photo> ...] [--out folder] [--model small|base] [--yes]
//   node depth-map.cjs --setup                  says what must be installed, and how big it is
//
// The depth is guessed by a model, Depth Anything V2, run on the processor through
// @huggingface/transformers: no graphics card, no account, no key. Nothing is installed in the
// site. The tools live in one folder for every site on the machine (DEPTH_TOOLS, or
// ~/.cache/3d-world-building/depth), which the owner fills once, on their word:
//
//   npm i --prefix ~/.cache/3d-world-building/depth @huggingface/transformers@4.3.2 sharp@0.35.6 --ignore-scripts
//
// That is about 480 MB, most of it the ONNX runtime for every platform. The model is fetched
// from Hugging Face on the first run, and only with --yes: small is about 99 MB (Apache-2.0),
// base about 390 MB (CC-BY-NC-4.0: not for a client's commercial site). Ask before both.
//
// Writes <name>-depth.png beside each photo (or in --out), no wider than 2048 px. Three things
// are done to the model's guess, each for the way the kit draws it:
//   - it is stretched so the nearest and farthest hundredths of the picture reach white and
//     black, so a few stray pixels do not flatten the rest;
//   - what is near is grown outward by a few pixels, so the edge of a near thing (a rock against
//     the sky) stays on the thing: where the sheet tears, it tears in the background, which the
//     eye forgives, and not through the rock;
//   - it is softened a little, so the sheet the kit bends with it has no steps.
// Check every map by eye before using it: a model can read a reflection in still water as
// another world below, or the sky as near when it is plain.
const fs = require("fs")
const os = require("os")
const path = require("path")
const { createRequire } = require("module")

const MODELS = {
  small: "onnx-community/depth-anything-v2-small",
  base: "onnx-community/depth-anything-v2-base",
}
const WIDEST = 2048
const tools = process.env.DEPTH_TOOLS || path.join(os.homedir(), ".cache", "3d-world-building", "depth")
// At the versions this was made with. Nothing in them needs a script run as it installs, and on Linux one
// of those would fetch a graphics card's library that this never uses.
const INSTALL = `npm i --prefix "${tools}" @huggingface/transformers@4.3.2 sharp@0.35.6 --ignore-scripts`

const args = process.argv.slice(2)
const photos = []
const options = {}
for (let index = 0; index < args.length; index++) {
  if (!args[index].startsWith("--")) photos.push(args[index])
  else options[args[index].slice(2)] = args[index + 1] && !args[index + 1].startsWith("--") ? args[++index] : true
}

// The tools are found in their own folder, not beside this script: on a machine where the skill
// is read from somewhere else, this file may run from anywhere.
function load(name) {
  try {
    return createRequire(path.join(tools, "package.json"))(name)
  } catch {
    return null
  }
}

// Grows what is near (bright) outward by `radius` pixels: the largest value in a square round
// each pixel, done along rows and then along columns.
function growNear(values, width, height, radius) {
  const across = new Float32Array(values.length)
  const out = new Float32Array(values.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let most = 0
      for (let dx = -radius; dx <= radius; dx++) most = Math.max(most, values[y * width + Math.min(width - 1, Math.max(0, x + dx))])
      across[y * width + x] = most
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let most = 0
      for (let dy = -radius; dy <= radius; dy++) most = Math.max(most, across[Math.min(height - 1, Math.max(0, y + dy)) * width + x])
      out[y * width + x] = most
    }
  }
  return out
}

// The value below which `share` of them lie.
function below(values, share) {
  const sorted = Float32Array.from(values).sort()
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))]
}

async function main() {
  const transformers = load("@huggingface/transformers")
  const sharp = load("sharp")
  if (options.setup || !transformers || !sharp) {
    console.log(`depth tools: ${transformers && sharp ? "installed" : "not installed"} in ${tools}`)
    if (!transformers || !sharp) console.log(`To install them (about 480 MB; ask the owner first):\n  ${INSTALL}`)
    console.log(`Models, fetched on first use with --yes: small about 99 MB (Apache-2.0), base about 390 MB (CC-BY-NC-4.0, not for commercial sites).`)
    process.exit(options.setup ? 0 : 1)
  }
  if (!photos.length) {
    console.error("usage: node depth-map.cjs <photo> [<photo> ...] [--out folder] [--model small|base] [--yes]")
    process.exit(1)
  }
  const model = MODELS[options.model || "small"]
  if (!model) throw new Error(`--model is small or base, not ${options.model}`)

  const { env, pipeline, RawImage } = transformers
  env.cacheDir = path.join(tools, "models")
  // The model is fetched only when the owner has said so: it is a download of 99 to 390 MB.
  env.allowRemoteModels = Boolean(options.yes)
  let estimate
  try {
    estimate = await pipeline("depth-estimation", model, { dtype: "fp32" })
  } catch (error) {
    if (!options.yes) {
      console.error(`The model ${model} is not on this machine yet. Fetching it is a download of ${options.model === "base" ? "about 390 MB" : "about 99 MB"} from Hugging Face: ask the owner, then run again with --yes.`)
      process.exit(1)
    }
    throw error
  }

  for (const photo of photos) {
    const meta = await sharp(photo).metadata()
    const width = Math.min(WIDEST, meta.width)
    const height = Math.round((meta.height * width) / meta.width)
    const { predicted_depth: guess } = await estimate(await RawImage.read(path.resolve(photo)))
    const [rows, columns] = guess.dims.slice(-2)
    // The model's numbers grow with nearness; nothing says how far they run, so they are
    // stretched between the nearest and farthest hundredths.
    const raw = Float32Array.from(guess.data)
    const far = below(raw, 0.01)
    const near = below(raw, 0.99)
    // Brought up to the photograph's size between the model's own pixels (kept as numbers, not
    // 256 greys, until the end: steps here would show as terraces in the sheet).
    const values = new Float32Array(width * height)
    for (let y = 0; y < height; y++) {
      const fy = Math.min(rows - 1, Math.max(0, ((y + 0.5) * rows) / height - 0.5))
      const y0 = Math.floor(fy)
      const y1 = Math.min(rows - 1, y0 + 1)
      for (let x = 0; x < width; x++) {
        const fx = Math.min(columns - 1, Math.max(0, ((x + 0.5) * columns) / width - 0.5))
        const x0 = Math.floor(fx)
        const x1 = Math.min(columns - 1, x0 + 1)
        const top = raw[y0 * columns + x0] + (raw[y0 * columns + x1] - raw[y0 * columns + x0]) * (fx - x0)
        const bottom = raw[y1 * columns + x0] + (raw[y1 * columns + x1] - raw[y1 * columns + x0]) * (fx - x0)
        values[y * width + x] = Math.min(1, Math.max(0, (top + (bottom - top) * (fy - y0) - far) / Math.max(1e-6, near - far)))
      }
    }
    const grown = growNear(values, width, height, Math.max(1, Math.round(width / 500)))
    const grey = Buffer.alloc(values.length)
    for (let index = 0; index < values.length; index++) grey[index] = Math.round(grown[index] * 255)
    const folder = options.out ? path.resolve(options.out) : path.dirname(path.resolve(photo))
    fs.mkdirSync(folder, { recursive: true })
    const file = path.join(folder, path.basename(photo, path.extname(photo)) + "-depth.png")
    await sharp(grey, { raw: { width, height, channels: 1 } }).blur(Math.max(0.6, width / 1600)).png({ compressionLevel: 9 }).toFile(file)
    console.log(`${path.relative(process.cwd(), file)}  ${width}x${height}`)
  }
}

main().catch((error) => {
  console.error(error.message || error)
  process.exit(1)
})
