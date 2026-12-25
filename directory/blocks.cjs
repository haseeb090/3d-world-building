// The code of the text edition stands in its guides, each file in a block under a line that is only its path. To
// change it, run it: write it out into a site, work on it there, and take it back.
//
//   node directory/blocks.cjs out <site> engine,light-and-picture,building,land,moving,copy,example-world
//   node directory/blocks.cjs in  <site> engine,light-and-picture,building,land,moving,copy,example-world
//
// The guides are taken in the order given, so an example's own files come last. A site of the kind wants these
// besides (engine.md says what is in them): package.json, jsconfig.json, app/page.js, app/icon.svg, public/poster.jpg.
const fs = require("node:fs")
const path = require("node:path")

const [way, site, names] = process.argv.slice(2)
if (!["in", "out"].includes(way) || !site || !names) {
  console.error("usage: node directory/blocks.cjs <in|out> <site folder> <guide,guide,...>")
  process.exit(1)
}
const BLOCK = /^\*\*`([^`]+)`\*\*[^\n]*\n\n```\w+\n([\s\S]*?)^```$/gm
for (const name of names.split(",")) {
  const guide = path.join(__dirname, "edition/references", `${name.replace(/\.md$/, "")}.md`)
  const text = fs.readFileSync(guide, "utf8")
  let count = 0
  const next = text.replace(BLOCK, (whole, at, code) => {
    const file = path.join(site, at)
    if (way === "out") {
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file, code)
    } else {
      const now = fs.existsSync(file) ? fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n").trimEnd() + "\n" : code
      if (now === code) return whole
      whole = whole.replace(code, () => now)
    }
    count++
    return whole
  })
  if (next !== text) fs.writeFileSync(guide, next)
  console.log(`${path.basename(guide)}: ${count} ${way === "out" ? "files written" : "blocks changed"}`)
}
