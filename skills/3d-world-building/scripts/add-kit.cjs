// Adds a kit to a site that already exists: one more kind of experience (a product on a stage,
// a film, parts that move, a captured place), as files of its own.
//
//   node <skill>/scripts/add-kit.cjs <site folder> <kit>[,<kit>] [--force] [--option value ...]
//   node <skill>/scripts/add-kit.cjs                       lists the kits
//
// It copies the kit's files, adds what it needs to package.json (run `npm install` after),
// writes the two lists the engine reads, and runs the kit's own setup. A file the site already
// has is left alone and named, since the site's own edits outrank a kit's; --force replaces it.
// Options it does not know are handed to the kit's setup (--label art.png, for the product kit).
// Naming a kit the site already has, with options, runs its setup again: that changes the label.
const fs = require("fs")
const path = require("path")
const kits = require("./kits.cjs")

const all = kits.list()
// Words in order: an option takes the word after it, unless that is an option too.
const options = {}
const words = []
const args = process.argv.slice(2)
for (let index = 0; index < args.length; index++) {
  if (!args[index].startsWith("--")) words.push(args[index])
  else if (args[index] === "--force") options.force = true
  else options[args[index].slice(2)] = args[index + 1] && !args[index + 1].startsWith("--") ? args[++index] : true
}
const [folder, names] = words
if (!folder || !names) {
  const width = Math.max(4, ...Object.keys(all).map((name) => name.length)) + 2
  console.log(`usage: node add-kit.cjs <site folder> <kit>[,<kit>] [--force]\n\n${Object.entries(all).map(([name, kit]) => "  " + name.padEnd(width) + kit.is).join("\n") || "  (no kits)"}`)
  process.exit(folder ? 1 : 0)
}
const target = path.resolve(folder)
if (!fs.existsSync(path.join(target, "components/journey/world/Scene.js"))) {
  console.error(`${target} is not a site made by new-site.cjs (no components/journey/world/Scene.js)`)
  process.exit(1)
}
const { force = false, ...rest } = options
let done
try {
  done = kits.install(target, names.split(",").map((name) => name.trim()).filter(Boolean), { options: rest, force })
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
if (done.added.length) console.log(`added: ${done.added.join(", ")} (${done.files} files)`)
if (done.set.length) console.log(`set up again with the options given: ${done.set.join(", ")}`)
if (!done.added.length && !done.set.length) console.log("nothing to add: the site has those kits")
if (done.kept.length) console.log(`left alone, because the site has its own (compare, or run again with --force):\n${done.kept.map((file) => "  " + file).join("\n")}`)
if (Object.keys(done.needs).length) console.log(`package.json now asks for ${Object.keys(done.needs).join(", ")}: run npm install`)
