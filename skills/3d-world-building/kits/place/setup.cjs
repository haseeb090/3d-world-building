// The place kit's setup, run once its files are in a site (new-site.cjs, add-kit.cjs).
//
//   --scan <file>    the owner's scan (PLY, SPZ or .splat). Copied into the site's raw/ (kept out
//                    of git: it may hold what must not be published), never written beside;
//                    checked with scripts/place-check.cjs; written to public/place/<name>.spz
//                    (cropped and cut when asked); and its PLACES entry recorded in
//                    components/journey/world/scan.js, which a bare room's world file reads.
//   --room 6.4x4.2   the floor as measured (metres): the scale comes from it. Or --scale n.
//   --crop "x0,y0,z0,x1,y1,z1"   keep only what is inside, in the world metres place-check prints
//   --cut "box[;box...]"         take out what is inside each (a person, a neighbour's door)
//   --up, --turn     as place-check takes them, when its guesses are wrong.
//
// It stops with a reason when the file is not there or cannot be read.
const fs = require("fs")
const path = require("path")

module.exports = ({ target, options, skill }) => {
  if (typeof options.scan !== "string") return
  const original = path.resolve(options.scan)
  if (!fs.existsSync(original)) throw new Error(`--scan ${options.scan}: no such file`)
  const { check } = require(path.join(skill, "scripts", "place-check.cjs"))
  // A working copy in raw/, so a later crop starts from the whole scan and the owner's file is
  // never written beside. raw/ is kept out of git: an uncut scan can hold a face or a plate.
  const raw = path.join(target, "raw", path.basename(original))
  fs.mkdirSync(path.dirname(raw), { recursive: true })
  fs.copyFileSync(original, raw)
  const ignore = path.join(target, ".gitignore")
  if (fs.existsSync(ignore) && !/^\/?raw\/?$/m.test(fs.readFileSync(ignore, "utf8"))) fs.appendFileSync(ignore, "\n# the owner's scan as it came: it may hold what must not be published\n/raw/\n")
  const name = path.basename(original).replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "room"
  const out = path.join(target, "public", "place", `${name}.spz`)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  const number = (key) => (options[key] == null || options[key] === true ? undefined : Number(options[key]))
  const cuts = typeof options.cut === "string" ? options.cut.split(";").map((each) => each.trim()).filter(Boolean) : []
  // Written whole when nothing is cropped: an SPZ is several times smaller than a PLY.
  const crop = typeof options.crop === "string" ? options.crop : null
  let result
  try {
    result = check(raw, { up: typeof options.up === "string" ? options.up : undefined, room: typeof options.room === "string" ? options.room : undefined, scale: number("scale"), turn: number("turn"), crop, cuts, out })
  } catch (error) {
    throw new Error(`--scan ${options.scan}: ${error.message}`)
  }
  console.log(result.say.map((line) => "  " + line).join("\n"))
  for (const line of result.warn) console.log("  WARNING: " + line)
  if (!result.place) throw new Error(`--scan ${options.scan}: place-check could not place it (above)`)
  if (!fs.existsSync(out)) throw new Error(`--scan ${options.scan}: nothing was written to public/place/`)
  const file = path.join(target, "components/journey/world/scan.js")
  const source = fs.readFileSync(file, "utf8")
  const scan = { ...result.place, room: result.room }
  fs.writeFileSync(file, source.replace(/export const SCAN = .*/, () => `export const SCAN = ${JSON.stringify(scan)}`))
  console.log(`place: the scan is /place/${name}.spz (components/journey/world/scan.js); the owner's file is copied to raw/ and was not written beside.${crop || cuts.length ? "" : " Nothing was cropped or cut: look at it with place-check --view and --walls, then crop the street through the window, cut any person who has not agreed, and run the setup again."}`)
}
