// node directory/build.cjs <new folder>
//
// The folder Anthropic's plugin directory lists the skill from.
//
// The directory takes scripts and code files only from an organization that Anthropic has verified. What it lists
// here is therefore an edition of its own, in text alone: guides (directory/edition), with the code of a site
// standing in them for Claude to write into the person's project. It has its own version, in listing.json. The full
// skill in skills/ is not touched by it, and neither is any way of installing that.
//
// The folder is made here and put on the branch claude-directory by .github/workflows/directory.yml. Before
// anything is written it is held to the rules the directory publishes and shows, those that a change here could
// break (claude.com/docs/plugins/pre-submission-checklist, and the portal's own report).
const fs = require("node:fs")
const path = require("node:path")

const top = path.resolve(__dirname, "..")
const out = process.argv[2] && path.resolve(process.argv[2])
if (!out || fs.existsSync(out)) {
  console.error("usage: node directory/build.cjs <new folder>")
  process.exit(1)
}

const SKILL = "skills/3d-world-building"
const files = new Map() // path in the folder -> its bytes
const wrong = []
const read = (file) => fs.readFileSync(path.join(top, file))
const text = (name) => files.get(name).toString("utf8")

const card = { ...JSON.parse(read(".claude-plugin/plugin.json")), ...JSON.parse(read("directory/listing.json")) }
files.set(".claude-plugin/plugin.json", Buffer.from(JSON.stringify(card, null, 2) + "\n"))
files.set(".claude-plugin/icon.png", read(".claude-plugin/icon.png"))
files.set("LICENSE", read("LICENSE"))
files.set("README.md", read("directory/README.md"))
for (const [, picture] of text("README.md").matchAll(/!\[[^\]]*\]\((images\/[\w.-]+)\)/g)) files.set(picture, read(`directory/${picture}`))
// (The entry page is called guide.md here, so that nothing which looks through this repository for skills finds two.)
files.set(`${SKILL}/SKILL.md`, read("directory/edition/guide.md"))
const guides = fs.readdirSync(path.join(top, "directory/edition/references")).filter((name) => name.endsWith(".md"))
for (const name of guides) files.set(`${SKILL}/references/${name}`, read(`directory/edition/references/${name}`))

// ---------------------------------------------------------------- the directory's rules
const KIB = 1024
const FIELDS = "name displayName version description author homepage repository license keywords icon documentationUrl supportUrl privacyPolicyUrl".split(" ")
const PICTURE = /\.(png|jpe?g|webp)$/i
const FENCE = /^( *)(`{3,})(\S*)[^\n]*\n([\s\S]*?)^\1\2 *$/gm
const say = (name, what) => wrong.push(`${name}: ${what}`)

for (const field of Object.keys(card)) if (!FIELDS.includes(field)) say("listing.json", `"${field}" is not a field the directory knows`)
// (A page the card names is read as a settings file, and a settings file may not name a picture.)
if (/README/.test(JSON.stringify(card))) say("listing.json", "names the README, which names a picture")
let written = 0
for (const [name, body] of files) {
  if (!/^[\w./-]+$/.test(name)) say(name, "not a name every system can hold")
  if (PICTURE.test(name)) {
    if (body.length >= 1024 * KIB) say(name, "a picture of 1 MiB or more")
    if (body.includes("PK\x03\x04")) say(name, "a picture that looks as if it held an archive")
    // What can be printed of its bytes is searched for commands, 64 KiB at the most, and in a file of this size three
    // letters turn up by chance. The same picture saved at another quality has other bytes.
    const printed = body.toString("latin1").replace(/[^ -~]/g, "")
    const [spelt] = /curl|wget|iwr|irm|iex|invoke/i.exec(printed) || []
    if (spelt) say(name, `its bytes spell "${spelt}" by chance: save it again at another quality`)
    if (printed.length > 60 * KIB) say(name, "more bytes than the directory reads: save it smaller")
    continue
  }
  written += body.length
  if (body.length >= 256 * KIB) say(name, "256 KiB or more")
  if (body.includes(0) || !Buffer.from(body.toString("utf8")).equals(body)) say(name, "not plain UTF-8 text")
  if (body.subarray(0, 2).toString() === "#!") say(name, "begins as a script does")
  if (!name.endsWith(".md")) continue

  const page = body.toString("utf8")
  const fences = [...page.matchAll(FENCE)]
  const prose = page.replace(FENCE, "").replace(/^---\n[\s\S]*?\n---\n/, "")
  for (const [, , , kind] of fences) if (!["", "js", "css", "json", "svg", "markdown"].includes(kind)) say(name, `a block of "${kind}": commands and other languages stay out`)
  for (const [line] of prose.matchAll(/^\s*(import|export|const|let|function|npm|npx|pnpm|yarn|bun|node|git|curl|pip|brew|sudo|cd) [^\n]*[;({=/@-][^\n]*$/gm)) if (!/[.,:]$/.test(line)) say(name, `reads as code outside a block: ${line.trim().slice(0, 60)}`)
  // Nothing that fetches or runs a package: the person's own package manager does, from a list with exact versions.
  for (const [found] of page.matchAll(/\b(npx|bunx|uvx|pipx|pnpm dlx|yarn dlx|npm (i|install|exec|config)|yarn add|pnpm add|bun add|pip install|brew install|git clone|curl|wget)\b/g)) say(name, `"${found}"`)
  for (const [, pack, version] of page.matchAll(/"((?:@[\w-]+\/)?[\w.-]+)": "([\^~>]?\d[\w.-]*|latest|\*)"/g)) if (!/^\d+\.\d+\.\d+$/.test(version)) say(name, `${pack} without an exact version: ${version}`)
  if (/process\.env|\$[A-Z]{2,}[A-Z_]*\b/.test(page)) say(name, "reads the environment")
  if (/\$\{\s*\w*(key|token|secret|password)\s*\}/i.test(page)) say(name, "a ${key}, which is taken for a secret: another name for it")
  if (/\bpass +[<=\w]/.test(page)) say(name, "the word pass before another, which is taken for the password manager of that name")
  if (page.includes("${!")) say(name, "a ${!, which a shell reads as a variable named at run time: say it another way")
  // (A picture that the code writes out for itself, in words, is not that: `data:image/svg+xml,${...}`.)
  if (/data:[\w-]+\/[\w.+-]+(;|,(?!\$\{))|[A-Za-z0-9+/=]{160,}/.test(page)) say(name, "something encoded")
  if (/(^|[^`\w])@\.[\w]/m.test(page)) say(name, "an @ before a name that begins with a dot")
  if (name !== "README.md") for (const picture of files.keys()) if (PICTURE.test(picture) && page.includes(path.basename(picture))) say(name, `names a picture of the plugin's, ${path.basename(picture)}`)
}
if (written > 500 * KIB) say("the folder", `${Math.ceil(written / KIB)} KiB of text, and 500 is the most`)

// ---------------------------------------------------------------- what a reader would stumble over
const entry = text(`${SKILL}/SKILL.md`)
const [, name, description] = /^---\nname: "([^"\n]+)"\ndescription: "([^"\n]+)"\n/.exec(entry) || []
if (name !== card.name || !description || description.length > 1024) say("guide.md", "its name, or its description (one line, in double quotes, 1,024 characters at the most)")
for (const guide of guides) if (!entry.includes(`references/${guide}`)) say("guide.md", `does not name ${guide}`)
for (const [page, body] of files) {
  if (page.endsWith(".md")) for (const [, other] of body.toString("utf8").matchAll(/`(?:references\/)?([\w-]+\.md)`/g)) if (!guides.includes(other)) say(page, `names ${other}, which is not there`)
}
const words = text("README.md").replace(FENCE, "").split(/\s+/).length
if (words < 40) say("README.md", "too short")
if (!text("README.md").includes(`${guides.length + 1} guides`)) say("README.md", `does not say "${guides.length + 1} guides"`)

if (wrong.length) {
  console.error(`Not made. The directory would not take it:\n  ${wrong.join("\n  ")}`)
  process.exit(1)
}
for (const [file, body] of files) {
  fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true })
  fs.writeFileSync(path.join(out, file), body)
}
console.log(`edition ${card.version}: ${files.size} files, ${Math.round(written / KIB)} KiB of text (500 at the most), in ${out}`)
