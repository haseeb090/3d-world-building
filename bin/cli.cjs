#!/usr/bin/env node
// A small front door, for starting a site without an agent:
//
//   npx 3d-world-building new <folder> [--world name] [--theme name]
//   npx 3d-world-building worlds
//
// Installing the skill into an agent is done by the agents' own installers (see the README).
const { spawnSync } = require("child_process")
const fs = require("fs")
const path = require("path")

const skill = path.join(__dirname, "..", "skills", "3d-world-building")
const [command, ...rest] = process.argv.slice(2)

if (command === "new") {
  process.exit(spawnSync(process.execPath, [path.join(skill, "scripts", "new-site.cjs"), ...rest], { stdio: "inherit" }).status ?? 1)
} else if (command === "worlds") {
  const worlds = JSON.parse(fs.readFileSync(path.join(skill, "worlds", "index.json"), "utf8"))
  for (const [name, world] of Object.entries(worlds)) console.log(name.padEnd(8), world.is)
} else {
  const names = Object.keys(JSON.parse(fs.readFileSync(path.join(skill, "worlds", "index.json"), "utf8"))).join("|")
  console.log(`3d-world-building

  new <folder> [--world ${names}] [--theme name]
                 start a site that already builds and rides
  worlds         list the example worlds

The skill itself is in skills/3d-world-building: an agent reads SKILL.md there and takes it from the interview.`)
  process.exit(command && command !== "help" && command !== "--help" ? 1 : 0)
}
