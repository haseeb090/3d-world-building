// node directory/build.cjs <new folder>
//
// The folder Anthropic's plugin directory lists the skill from. The directory wants a plugin alone: no
// command line beside it, no large file, every tool at a fixed version, and a README that says what the
// plugin runs, fetches and sends. This repository holds more than that (bin/, the README's moving picture,
// the live gallery), so the folder is made from it: the skill as it stands, the licence, the icon, this
// folder's README with the pictures it shows, and the plugin's own card with the lines in listing.json.
//
// The workflow (.github/workflows/directory.yml) keeps it on the branch claude-directory, one commit for
// each release. Nothing else reads that branch: the skills installer, npm and the Claude Code marketplace
// file take the skill from main or from the package, as they always have.
//
// Before anything is written it is held to the rules the directory publishes, those that a change here
// could break (claude.com/docs/plugins/pre-submission-checklist).
const fs = require("node:fs")
const path = require("node:path")
const { execFileSync } = require("node:child_process")

const top = path.resolve(__dirname, "..")
const out = process.argv[2] && path.resolve(process.argv[2])
if (!out || fs.existsSync(out)) {
  console.error("usage: node directory/build.cjs <new folder>")
  process.exit(1)
}

const files = new Map() // path in the folder -> its bytes
const wrong = []
const read = (file) => fs.readFileSync(path.join(top, file))
const json = (file) => JSON.parse(read(file).toString("utf8"))

// The skill: what is committed, and nothing that happens to lie beside it.
for (const line of execFileSync("git", ["ls-files", "-s", "-z", "skills"], { cwd: top, encoding: "utf8", maxBuffer: 1 << 26 }).split("\0").filter(Boolean)) {
  const [, mode, file] = /^(\d+) \S+ \d\t(.+)$/s.exec(line)
  if (mode.startsWith("100")) files.set(file, read(file))
  else wrong.push(`${file} is a link, and only plain files are taken`)
}

files.set(".claude-plugin/plugin.json", Buffer.from(JSON.stringify({ ...json(".claude-plugin/plugin.json"), ...json("directory/listing.json") }, null, 2) + "\n"))
files.set("icon.png", read(".claude-plugin/icon.png"))
files.set("LICENSE", read("LICENSE"))
const readme = read("directory/README.md").toString("utf8").replace(/\]\(\.\.\/docs\/([\w.-]+)\)/g, (_, picture) => {
  files.set(`images/${picture}`, read(`docs/${picture}`))
  return `](images/${picture})`
})
files.set("README.md", Buffer.from(readme))

// ---------------------------------------------------------------- the directory's rules
const KIB = 1024
const seen = new Map()
for (const [name, body] of files) {
  const picture = /\.(png|jpe?g|gif|webp)$/i.test(name)
  if (body.length >= 5 * KIB * KIB) wrong.push(`${name} is 5 MiB or more`)
  if (!picture && body.length >= 256 * KIB) wrong.push(`${name} is 256 KiB or more, and not a picture`)
  if (!picture && body.includes(0)) wrong.push(`${name} is neither text nor a picture`)
  if (/(^|\/)(bin|node_modules|__MACOSX|\.DS_Store|Thumbs\.db|desktop\.ini|\.npmrc|\.gitattributes|bunfig\.toml|uv\.toml)(\/|$)/i.test(name)) wrong.push(`${name} may not be in the folder`)
  if (/[<>:"\\|?*]|[. ](\/|$)|(^|\/)(con|prn|aux|nul|com\d|lpt\d)(\.|\/|$)/i.test(name)) wrong.push(`${name} is not a name every system can hold`)
  const same = seen.get(name.toLowerCase())
  if (same) wrong.push(`${name} and ${same} differ only in capitals`)
  seen.set(name.toLowerCase(), name)
}

// A tool that is fetched is fetched at one exact version, and the README says which.
const FIXED = /^((?:@[\w.-]+\/)?[\w.-]+)@(\d+\.\d+\.\d+[\w.-]*)$/
const tools = new Map()
const fetched = (name, word) => {
  const fixed = FIXED.exec(word.replace(/["'`]/g, ""))
  if (fixed) tools.set(fixed[1], fixed[2])
  else if (!word.includes("${")) wrong.push(`${name} fetches "${word}" without an exact version`)
}
for (const [name, body] of files) {
  if (!/\.(md|cjs|mjs|js|json|ya?ml)$/.test(name)) continue
  const text = body.toString("utf8")
  for (const [, word] of text.matchAll(/\b(?:npx|bunx|uvx|pnpm dlx|yarn dlx|npm exec|pipx run|uv run)\b(?:[ \t]+-{1,2}[\w-]+)*[ \t]*(\S*)/g)) fetched(name, word)
  for (const [, words] of text.matchAll(/\bnpm (?:i|install|add) --prefix (?:"[^"\n]*"|\S+) ([^#`\n]*)/g)) {
    for (const word of words.split("\\n")[0].trim().split(/\s+/)) if (!word.startsWith("--")) fetched(name, word)
  }
}
for (const [tool, version] of tools) if (!readme.includes(`${tool} ${version}`)) wrong.push(`the README does not say "${tool} ${version}", which the skill fetches`)

const examples = Object.keys(json("skills/3d-world-building/worlds/index.json")).length
if (!readme.includes(`${examples} examples`)) wrong.push(`the README does not say "${examples} examples"`)

if (wrong.length) {
  console.error(`Not made. The directory would not take it:\n  ${wrong.join("\n  ")}`)
  process.exit(1)
}

for (const [name, body] of files) {
  fs.mkdirSync(path.dirname(path.join(out, name)), { recursive: true })
  fs.writeFileSync(path.join(out, name), body)
}
const sizes = [...files].map(([name, body]) => [body.length, name]).sort((a, b) => b[0] - a[0])
console.log(`${files.size} files, ${(sizes.reduce((sum, [size]) => sum + size, 0) / KIB / KIB).toFixed(1)} MiB, in ${out}`)
console.log(`the largest: ${sizes[0][1]}, ${(sizes[0][0] / KIB / KIB).toFixed(2)} MiB`)
console.log(`fetched, each at one version: ${[...tools].map((tool) => tool.join(" ")).join(", ")}`)
if (files.size > 512) console.log("over 512 files, so a person at Anthropic reads each new version before it is listed")
