// Adds a kit to a site that already exists: one more kind of experience (a product on a stage,
// a film, parts that move, a captured place), as files of its own.
//
//   node <skill>/scripts/add-kit.cjs <site folder> <kit>[,<kit>] [--force] [--option value ...]
//   node <skill>/scripts/add-kit.cjs <site folder> <kit folder>     a kit from outside the skill
//   node <skill>/scripts/add-kit.cjs [<site folder>]                lists the kits (and the site's own)
//
// It copies the kit's files, adds what it needs to package.json (run `npm install` after),
// writes the two lists the engine reads, and runs the kit's own setup. A file the site already
// has is left alone and named, since the site's own edits outrank a kit's; --force replaces it.
// Every other option is the kit's own setup's (--label art.png, for the product kit), written --name
// value or --name=value; one the kits do not take is refused.
// Naming a kit the site already has, with options, runs its setup again: that changes the label.
// A kit named by its folder is copied in: its kit.json (and setup.cjs) is kept in the site's
// journey-kits/<folder name>/, so later runs know it by that name.
const fs = require("fs")
const path = require("path")
const kits = require("./kits.cjs")

const { options, words } = kits.read(process.argv.slice(2), ["force"])
const [folder, names] = words
const all = kits.list(folder && path.resolve(folder))
if (!folder || !names) {
  const width = Math.max(4, ...Object.keys(all).map((name) => name.length)) + 2
  console.log(`usage: node add-kit.cjs <site folder> <kit or kit folder>[,<kit>] [--force]\n\n${Object.entries(all).map(([name, kit]) => "  " + name.padEnd(width) + kit.is).join("\n") || "  (no kits)"}`)
  process.exit(folder ? 1 : 0)
}
const target = path.resolve(folder)
if (!fs.existsSync(path.join(target, "components/journey/world/Scene.js"))) {
  console.error(`${target} is not a site made by new-site.cjs (no components/journey/world/Scene.js)`)
  process.exit(1)
}
const { force = false, ...rest } = options
const named = names.split(",").map((name) => name.trim()).filter(Boolean)
const wrong = kits.unknown(rest, named, ["force"], all)
if (wrong) {
  console.error(wrong)
  process.exit(1)
}
let done
try {
  done = kits.install(target, named, { options: rest, force })
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
if (done.added.length) console.log(`added: ${done.added.join(", ")} (${done.files} files)`)
if (done.set.length) console.log(`set up again with the options given: ${done.set.join(", ")}`)
if (!done.added.length && !done.set.length) console.log(done.files ? `copied in again: ${done.files} file${done.files === 1 ? "" : "s"}` : "nothing to add: the site has those kits")
if (done.kept.length) console.log(`left alone, because the site has its own (compare, or run again with --force):\n${done.kept.map((file) => "  " + file).join("\n")}`)
if (Object.keys(done.needs).length) console.log(`package.json now asks for ${Object.keys(done.needs).join(", ")}: run npm install`)
