// Starts a new journey site: the starter app (starter/), and one of the example worlds (worlds/)
// to stand in until the site's own is built.
// What comes out builds and rides as it stands.
//
//   node <skill>/scripts/new-site.cjs <folder> [--world name] [--theme name]
//   cd <folder> && npm install && npm run dev
//
// --world   which example world to start from (default: valley): one of worlds/index.json,
//           which says what each is. They differ in kind, not only in looks. Start from the one
//           nearest the world the brief asks for.
// --theme   which theme in components/journey/theme.js ships (default: the example world's own).
//           A real site's theme is designed from its brief; these are placeholders.
//
// The folder must be new or empty. Nothing is installed and nothing outside it is touched.
const fs = require("fs")
const path = require("path")

const skill = path.join(__dirname, "..")
const args = process.argv.slice(2)
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null)
const target = args[0] && !args[0].startsWith("--") && path.resolve(args[0])
const worlds = JSON.parse(fs.readFileSync(path.join(skill, "worlds", "index.json"), "utf8"))
const world = option("--world") || "valley"
if (!target || !worlds[world]) {
  console.error(`usage: node new-site.cjs <folder> [--world ${Object.keys(worlds).join("|")}] [--theme name]`)
  process.exit(1)
}
if (fs.existsSync(target) && fs.readdirSync(target).length) {
  console.error(`${target} is not empty: give a new folder`)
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
const walk = (folder, each, under = "") => {
  for (const entry of fs.readdirSync(path.join(folder, under), { withFileTypes: true })) {
    const file = path.join(under, entry.name)
    if (entry.isDirectory()) walk(folder, each, file)
    else each(file)
  }
}

let count = 0
walk(path.join(skill, "starter"), (file) => {
  // Kept as "gitignore" in the skill so that the skill's own folder is not half hidden by it.
  put(path.join(skill, "starter", file), path.join(target, file === "gitignore" ? ".gitignore" : file))
  count++
})
for (const [file, to] of Object.entries(WORLD)) {
  put(path.join(skill, "worlds", world, file), path.join(target, to))
  count++
}

// Each example has a name in the header and tab until the owner supplies their own.
const siteFile = path.join(target, "data/site.js")
const exampleName = world.charAt(0).toUpperCase() + world.slice(1)
fs.writeFileSync(siteFile, fs.readFileSync(siteFile, "utf8").replace('name: "Journey Site"', 'name: ' + JSON.stringify(exampleName)))

// The theme the site ships with.
const themeFile = path.join(target, "components/journey/theme.js")
const theme = option("--theme") || worlds[world].theme
const source = fs.readFileSync(themeFile, "utf8")
if (!new RegExp(`^  ${theme}: \\{`, "m").test(source)) {
  console.error(`no theme called ${theme} in components/journey/theme.js: left at the default`)
} else {
  fs.writeFileSync(themeFile, source.replace(/export const DEFAULT_THEME = "[a-z]+"/, `export const DEFAULT_THEME = "${theme}"`))
}

console.log(`${count} files written to ${target}
world: ${world} (${worlds[world].is})   theme: ${theme}

next:
  cd "${target}"
  npm install
  npm run dev            then open http://localhost:3000

then:
${[
  ["data/site.js", "the site's name and address"],
  ["components/journey/theme.js", "the look: colours, light, fonts, shading. Design it from the brief."],
  ["components/journey/world/world.js", "the world. Replace the example with the subject's own."],
  ["components/journey/journeys/", "a journey a page (README.md there is the API)"],
  ["components/journey/routes/copy.js", "the words of each page"],
].map(([file, what]) => "  " + file.padEnd(36) + what).join("\n")}`)
