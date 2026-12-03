#!/usr/bin/env node
// A small front door, for starting a site without an agent:
//
//   npx 3d-world-building install [flags for the skills installer]
//   npx 3d-world-building new <folder> [--world name] [--theme name]
//   npx 3d-world-building worlds
//
// "install" hands over to the open skills installer, which puts the skill where each agent reads it.
const { spawnSync } = require("child_process")
const fs = require("fs")
const path = require("path")

const skill = path.join(__dirname, "..", "skills", "3d-world-building")
const [command, ...rest] = process.argv.slice(2)

if (command === "install") {
  const args = ["skills", "add", "haseeb090/3d-world-building", ...rest]
  // shortcut: on Windows npx is a .cmd and needs a shell, so a flag holding a space would split; quote flags if that is ever needed.
  const run = spawnSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" })
  // A missing npx gives no one exit code across shells, so any failure prints the command.
  if (run.status !== 0) console.log(`\nThat did not finish. If npx is missing here, run this where it is:\n\n  npx ${args.join(" ")}`)
  process.exit(run.status ?? 1)
} else if (command === "new") {
  process.exit(spawnSync(process.execPath, [path.join(skill, "scripts", "new-site.cjs"), ...rest], { stdio: "inherit" }).status ?? 1)
} else if (command === "worlds") {
  const worlds = JSON.parse(fs.readFileSync(path.join(skill, "worlds", "index.json"), "utf8"))
  const width = Math.max(...Object.keys(worlds).map((name) => name.length)) + 2
  for (const [name, world] of Object.entries(worlds)) console.log(name.padEnd(width), world.is)
} else {
  const names = Object.keys(JSON.parse(fs.readFileSync(path.join(skill, "worlds", "index.json"), "utf8"))).join("|")
  console.log(`3d-world-building

  install [flags]
                 add the skill to your agents: runs npx skills add haseeb090/3d-world-building,
                 passing flags such as -a codex -g on
  new <folder> [--world ${names}] [--theme name]
                 start a site that already builds and rides
  worlds         list the example worlds

The skill itself is in skills/3d-world-building: an agent reads SKILL.md there and takes it from the interview.`)
  process.exit(command && command !== "help" && command !== "--help" ? 1 : 0)
}
