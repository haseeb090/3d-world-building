#!/usr/bin/env node
// A small front door, for starting a site without an agent:
//
//   npx 3d-world-building install [flags for the skills installer]
//   npx 3d-world-building new <folder> [--world name | --kind product --form can --label art.png]
//   npx 3d-world-building worlds
//   npx 3d-world-building kits
//   npx 3d-world-building add <site folder> <kit>
//
// "install" hands over to the open skills installer, which puts the skill where each agent reads it.
const { spawnSync } = require("child_process")
const fs = require("fs")
const path = require("path")

const skill = path.join(__dirname, "..", "skills", "3d-world-building")
const [command, ...rest] = process.argv.slice(2)
const script = (name, args) => process.exit(spawnSync(process.execPath, [path.join(skill, "scripts", name), ...args], { stdio: "inherit" }).status ?? 1)

if (command === "install") {
  const args = ["skills", "add", "haseeb090/3d-world-building", ...rest]
  // shortcut: on Windows npx is a .cmd and needs a shell, so a flag holding a space would split; quote flags if that is ever needed.
  const run = spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" })
  // A missing npx gives no one exit code across shells, so any failure prints the command.
  if (run.status !== 0) console.log(`\nThat did not finish. If npx is missing here, run this where it is:\n\n  npx ${args.join(" ")}`)
  process.exit(run.status ?? 1)
} else if (command === "new") {
  script("new-site.cjs", rest)
} else if (command === "add") {
  script("add-kit.cjs", rest)
} else if (command === "kits") {
  const kits = Object.entries(require(path.join(skill, "scripts", "kits.cjs")).list())
  const width = Math.max(...kits.map(([name]) => name.length)) + 2
  for (const [name, kit] of kits) console.log(name.padEnd(width) + kit.is)
  console.log("\nAdd one to a site: npx 3d-world-building add <site folder> <kit>")
} else if (command === "worlds") {
  // By what a site is for (`focus`), each with its kind: a world, a product, a film, a place.
  const worlds = Object.entries(JSON.parse(fs.readFileSync(path.join(skill, "worlds", "index.json"), "utf8")))
  const width = Math.max(...worlds.map(([name]) => name.length)) + 2
  for (const focus of [...new Set(worlds.map(([, world]) => world.focus))]) {
    console.log(`\n${focus}`)
    for (const [name, world] of worlds) if (world.focus === focus) console.log("  " + name.padEnd(width) + (world.kind || "world").padEnd(9) + world.is)
  }
} else {
  console.log(`3d-world-building

  install [flags]
                 add the skill to your agents: runs npx skills add haseeb090/3d-world-building,
                 passing flags such as -a codex -g on
  new <folder> [--world name] [--theme name] [--kit name]
                 start a site that already builds and rides, from one of the examples
  new <folder> --kind product --form can --label my-label.png
                 start from the first example of a kind (world, product, film, place),
                 with your own artwork on it
  worlds         list the examples, by what a site is for, each with its kind
  kits           list the kits: what a site takes on for one more kind of experience
  add <site folder> <kit>
                 add a kit to a site that already exists

The skill itself is in skills/3d-world-building: an agent reads SKILL.md there and takes it from the interview.`)
  process.exit(command && command !== "help" && command !== "--help" ? 1 : 0)
}
