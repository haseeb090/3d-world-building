// Starts a new journey site: the starter app (starter/), one of the example worlds (worlds/)
// to stand in until the site's own is built, and the kits that world's kind of experience needs
// (kits/). What comes out builds and rides as it stands.
//
//   node <skill>/scripts/new-site.cjs <folder> [--world name] [--theme name] [--kit name[,name]]
//   node <skill>/scripts/new-site.cjs <folder> --kind product --form can --label art.png
//   (an option is written --name value or --name=value; one that nothing takes is refused)
//   cd <folder> && npm install && npm run dev
//
// --world   which example to start from (default: valley): one of worlds/index.json, which says
//           what each is. They differ in kind, not only in looks. Start from the one nearest
//           what the brief asks for.
// --kind    with no --world: the first example of that kind (world, product, film, place), and
// --form    of that form where the kind has forms (a product's: can, bottle, box, phone...).
//           A form with no example of its own is made by the kind's first example.
// --theme   which theme in components/journey/theme.js ships (default: the example's own).
//           A real site's theme is designed from its brief; these are placeholders. An example asked
//           for by name or kind has its own look alone; with no example named, or with --theme, the
//           placeholders are there too, and the page has a picker to compare them.
// --kit     kits to add beyond the example's own (scripts/kits.cjs; add-kit.cjs adds one later).
// --form and any other --option are handed to the example's and the kits' own setup:
// --label art.png puts the owner's label on a product.
//
// The folder must be new or empty. Nothing is installed and nothing outside it is touched.
const fs = require("fs")
const path = require("path")
const kits = require("./kits.cjs")

const skill = path.join(__dirname, "..")
const KNOWN = ["world", "theme", "kit", "kind", "form"]
const args = process.argv.slice(2)
const target = args[0] && !args[0].startsWith("--") && path.resolve(args[0])
const { options } = kits.read(args)

// The examples: worlds/index.json, and any folder that says what it is in a world.json of its
// own (how an example is tried before it is listed).
const worlds = JSON.parse(fs.readFileSync(path.join(skill, "worlds", "index.json"), "utf8"))
for (const entry of fs.readdirSync(path.join(skill, "worlds"), { withFileTypes: true })) {
  const own = path.join(skill, "worlds", entry.name, "world.json")
  if (entry.isDirectory() && !worlds[entry.name] && fs.existsSync(own)) worlds[entry.name] = JSON.parse(fs.readFileSync(own, "utf8"))
}
const kindOf = (entry) => entry.kind || "world"
let world = typeof options.world === "string" ? options.world : null
if (!world && (options.kind || options.form)) {
  const ofKind = (name) => !options.kind || kindOf(worlds[name]) === options.kind
  // The example of that form; or, since a kind's kit makes its forms itself, the kind's first
  // example with the form handed to it (--form bottle: the can's pages, with a bottle).
  world = Object.keys(worlds).find((name) => ofKind(name) && (!options.form || worlds[name].form === options.form))
    || (options.form && Object.keys(worlds).find((name) => ofKind(name) && worlds[name].form))
  if (!world) {
    console.error(`no example of kind ${options.kind || "any"}${options.form ? " and form " + options.form : ""}. There are:\n${Object.entries(worlds).map(([name, entry]) => `  ${name.padEnd(12)} ${kindOf(entry)}${entry.form ? " (" + entry.form + ")" : ""}`).join("\n")}`)
    process.exit(1)
  }
}
world = world || "valley"
if (!target || !worlds[world]) {
  console.error(`usage: node new-site.cjs <folder> [--world ${Object.keys(worlds).join("|")}] [--theme name] [--kit ${Object.keys(kits.list()).join(",") || "name"}]`)
  process.exit(1)
}
if (fs.existsSync(target) && fs.readdirSync(target).length) {
  console.error(`${target} is not empty: give a new folder`)
  process.exit(1)
}

// The kits come before the example, so that an example may replace a kit's file with its own.
const wanted = [...(worlds[world].kits || []), ...(typeof options.kit === "string" ? options.kit.split(",").map((name) => name.trim()).filter(Boolean) : [])]
const wrong = kits.unknown(options, wanted, KNOWN)
if (wrong) {
  console.error(wrong)
  process.exit(1)
}

// The example world's files, and where each goes.
const WORLD = {
  "world.js": "components/journey/world/world.js",
  "home.js": "components/journey/journeys/home.js",
  "about.js": "components/journey/journeys/about.js",
  "copy.js": "components/journey/routes/copy.js",
}

const put = (from, to) => {
  fs.mkdirSync(path.dirname(to), { recursive: true })
  fs.copyFileSync(from, to)
}

let count = 0
kits.walk(path.join(skill, "starter"), (file) => {
  // Kept as "gitignore" in the skill so that the skill's own folder is not half hidden by it.
  put(path.join(skill, "starter", file), path.join(target, file === "gitignore" ? ".gitignore" : file))
  count++
})

const passed = Object.fromEntries(Object.entries(options).filter(([name]) => !KNOWN.includes(name) || name === "form"))
let added = { added: [], files: 0, needs: {} }
try {
  if (wanted.length) added = kits.install(target, wanted, { options: passed, force: true })
} catch (error) {
  // A kit's setup says what is wrong with an option (--form, --label) in plain words. The
  // folder was new or empty when this began, so what was put in it is taken out again.
  for (const entry of fs.readdirSync(target)) fs.rmSync(path.join(target, entry), { recursive: true, force: true })
  console.error(error.message)
  process.exit(1)
}
count += added.files

const from = path.join(skill, "worlds", world)
for (const [file, to] of Object.entries(WORLD)) {
  put(path.join(from, file), path.join(target, to))
  count++
}
// Whatever else the example brings, placed as it lies: a page's own scene, pictures in public/.
if (fs.existsSync(path.join(from, "files"))) {
  kits.walk(path.join(from, "files"), (file) => {
    put(path.join(from, "files", file), path.join(target, file))
    count++
  })
}

// Each example has a name in the header and tab, and a line for search engines, until the owner
// supplies their own.
const siteFile = path.join(target, "data/site.js")
const exampleName = worlds[world].name || world.charAt(0).toUpperCase() + world.slice(1)
fs.writeFileSync(
  siteFile,
  fs
    .readFileSync(siteFile, "utf8")
    .replace('name: "Journey Site"', () => "name: " + JSON.stringify(exampleName))
    .replace(/description: "A starter[^"]*"/, (line) => (worlds[world].says ? "description: " + JSON.stringify(worlds[world].says) : line))
)

// The theme the site ships with. An example brings the look it was lit for
// (worlds/<name>/theme.js: the entry as it would stand in THEMES), written in before the default
// is chosen.
const themeFile = path.join(target, "components/journey/theme.js")
let source = fs.readFileSync(themeFile, "utf8")
const own = path.join(from, "theme.js")
if (fs.existsSync(own)) {
  const mark = "\n}\n\n// The theme the site ships with."
  if (!source.includes(mark)) throw new Error("components/journey/theme.js: the end of THEMES was not found")
  const entry = fs.readFileSync(own, "utf8").replace(/\r\n/g, "\n").replace(/\s+$/, "")
  // It takes the place of a placeholder of the same name, or of them all.
  const name = entry.match(/^  (\w+): \{/m)[1]
  const alone = (options.world || options.kind || options.form) && !options.theme
  const start = source.indexOf("export const THEMES = {") + 23
  const end = source.indexOf(mark)
  const others = alone ? "" : source.slice(start, end + 1).replace(new RegExp(`^  ${name}: \\{\\n[\\s\\S]*?^  \\},\\n`, "m"), "").trimEnd()
  source = source.slice(0, start) + others + "\n" + entry + source.slice(end)
}
const theme = typeof options.theme === "string" ? options.theme : worlds[world].theme
if (!new RegExp(`^  ${theme}: \\{`, "m").test(source)) {
  console.error(`no theme called ${theme} in components/journey/theme.js: left at the default`)
} else {
  source = source.replace(/export const DEFAULT_THEME = "[a-z]+"/, `export const DEFAULT_THEME = "${theme}"`)
}
fs.writeFileSync(themeFile, source)

// What the example makes for itself, once everything else is in: a stand-in film's frames, a
// stand-in scan (worlds/<name>/make.cjs: module.exports = ({ target, options, skill }) => {}).
const make = path.join(from, "make.cjs")
if (fs.existsSync(make)) require(make)({ target, options: passed, skill })

const kind = kindOf(worlds[world])
console.log(`${count} files written to ${target}
${kind === "world" ? "world" : kind}: ${world} (${worlds[world].is})   theme: ${theme}${added.added.length ? "   kits: " + added.added.join(", ") : ""}

next:
  cd "${target}"
  npm install
  npm run dev            then open http://localhost:3000

then:
${[
  ["data/site.js", "the site's name, the line that describes it, and its address"],
  ["components/journey/theme.js", "the look: colours, light, fonts, shading. Design it from the brief."],
  // What the site is made of, by kind: a film has no world file to edit, a scan is a file.
  ...({
    film: [["public/film/", "the frames. Make the owner's with scripts/film-frames.cjs, then delete the example's sets (public/film/home, public/film/about) and its about page."]],
    place: options.scan
      ? [["public/place/", "the owner's scan, checked and cut (the line it stands by is in components/journey/world/scan.js)"], ["components/journey/world/world.js", "what is built round the scan: the bare room's floor is all there is yet"]]
      : [["public/place/", "the scan. Check the owner's with scripts/place-check.cjs; it prints the line for world.js."], ["components/journey/world/world.js", "what is built round the scan, and where the scan stands (PLACES)"]],
    product: [["components/journey/world/world.js", "the product (PRODUCTS) and its stage. Check the owner's label with scripts/label-check.cjs."]],
  }[kind] || [["components/journey/world/world.js", "the world. Replace the example with the subject's own."]]),
  ["components/journey/journeys/", "a journey a page (README.md there is the API)"],
  ["components/journey/routes/copy.js", "the words of each page, and of the one for a wrong address"],
].map(([file, what]) => "  " + file.padEnd(36) + what).join("\n")}`)
