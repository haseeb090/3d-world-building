// Tests for kits from outside the skill: a kit named by its folder, kept in the site, and still
// there when a kit of the skill's is added after it. On a bare site made here: no npm, no browser.
//   node --test <skill>/scripts/kits.test.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const require = createRequire(import.meta.url)
const kits = require("./kits.cjs")
const here = path.dirname(fileURLToPath(import.meta.url))
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kits-"))
process.on("exit", () => fs.rmSync(tmp, { recursive: true, force: true }))

const put = (file, text) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, text)
}
const addKit = (...args) => execFileSync(process.execPath, [path.join(here, "add-kit.cjs"), ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })

// The least add-kit.cjs takes for a site: the scene, and the folders the two lists go in.
const site = path.join(tmp, "site")
put(path.join(site, "components/journey/world/Scene.js"), "export default function Scene() {}\n")
// A kit somewhere else, as an add-on pack would hold it.
const fake = path.join(tmp, "pack", "fake")
put(path.join(fake, "kit.json"), JSON.stringify({ is: "test", scene: ["world/Fake"], over: ["fake/Over"], css: ["fake/fake.css"] }))
put(path.join(fake, "files/components/journey/world/Fake.js"), "export default function Fake() {}\n")
put(path.join(fake, "files/components/journey/fake/Over.js"), "export default function Over() {}\n")
put(path.join(fake, "files/components/journey/fake/fake.css"), ".fake { color: inherit; }\n")

const record = () => JSON.parse(fs.readFileSync(path.join(site, "journey.kits.json"), "utf8")).kits
const sceneList = () => fs.readFileSync(path.join(site, "components/journey/world/kits.js"), "utf8")

test("a kit named by its folder is copied into the site and listed", () => {
  addKit(site, fake)
  assert.ok(fs.existsSync(path.join(site, "components/journey/world/Fake.js")))
  assert.ok(fs.existsSync(path.join(site, "journey-kits/fake/kit.json")))
  assert.deepEqual(record(), ["fake"])
  assert.match(sceneList(), /from "\.\.\/world\/Fake"/)
})

test("adding a kit of the skill's by name keeps the site's own", () => {
  addKit(site, "moving")
  assert.ok(record().includes("fake") && record().includes("moving"))
  assert.match(sceneList(), /from "\.\.\/world\/Fake"/)
  assert.match(sceneList(), /from "\.\.\/world\/Moving"/)
})

test("a kit's style sheets are asked for in the list alone, ahead of its parts", () => {
  addKit(site, "effects")
  const list = fs.readFileSync(path.join(site, "components/journey/kits.js"), "utf8")
  assert.deepEqual([...list.matchAll(/^import .*?"(\.\/[^"]+)"$/gm)].map((found) => found[1]), ["./fake/fake.css", "./effects/effects.css", "./arrival/arrival.css", "./fake/Over", "./passage/Passage", "./arrival/Arrival", "./arrival/Inset"])
  for (const [name, kit] of Object.entries(kits.list())) {
    const files = path.join(here, "../kits", name, "files")
    const all = fs.readdirSync(files, { recursive: true }).map((file) => file.replace(/\\/g, "/"))
    const sheets = all.filter((file) => file.startsWith("components/journey/") && file.endsWith(".css")).map((file) => file.slice("components/journey/".length))
    assert.deepEqual(sheets.sort(), [...(kit.css || [])].sort(), `${name}: kit.json lists the style sheets it has`)
    for (const file of all.filter((file) => /\.jsx?$/.test(file))) assert.doesNotMatch(fs.readFileSync(path.join(files, file), "utf8"), /^import .*\.css"/m, `${name}: ${file} asks for a style sheet itself`)
  }
})

test("a site kit cannot take the name of one of the skill's", () => {
  put(path.join(site, "journey-kits/moving/kit.json"), JSON.stringify({ is: "impostor" }))
  assert.notEqual(kits.list(site).moving.is, "impostor")
  const clash = path.join(tmp, "pack", "moving")
  put(path.join(clash, "kit.json"), JSON.stringify({ is: "impostor" }))
  assert.throws(() => kits.install(site, [clash]), /has a kit called moving already/)
})

test("an option is read in either spelling, and a flag takes no value", () => {
  const { options, words } = kits.read(["site", "product", "--label=a b.png", "--force", "--form", "can", "--bare"], ["force"])
  assert.deepEqual(options, { label: "a b.png", force: true, form: "can", bare: true })
  assert.deepEqual(words, ["site", "product"])
  assert.deepEqual(kits.read(["--force", "product"], ["force"]).words, ["product"])
  assert.deepEqual(kits.read(["--crop", "-1,0,2", "--cut=a=b"]).options, { crop: "-1,0,2", cut: "a=b" })
})

test("an option that nothing takes is refused, before anything is written", () => {
  assert.equal(kits.unknown({ label: "a.png", form: "can" }, ["product"], []), null)
  assert.match(kits.unknown({ lable: "a.png" }, ["product"], ["world"]), /^--lable: nothing here takes this\. The options are --world, --label, --form/)
  assert.match(kits.unknown({ scan: "a.ply" }, ["product"], []), /--scan is for the place kit/)
  const folder = path.join(tmp, "never")
  const run = (...args) => execFileSync(process.execPath, [path.join(here, "new-site.cjs"), folder, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })
  assert.throws(() => run("--world", "can", "--lable", "a.png"), /--lable: nothing here takes this/)
  assert.throws(() => run("--world=valley", "--label=a.png"), /--label is for the product kit/)
  assert.ok(!fs.existsSync(folder))
})

test("every option a setup reads is one its kit lists", () => {
  for (const [name, kit] of Object.entries(kits.list())) {
    const file = path.join(here, "../kits", name, "setup.cjs")
    const read = fs.existsSync(file) ? [...fs.readFileSync(file, "utf8").matchAll(/\boptions\.(\w+)|\bnumber\("(\w+)"\)/g)].map((match) => match[1] || match[2]) : []
    assert.deepEqual([...new Set(read)].sort(), [...(kit.options || [])].sort(), name)
  }
})

test("a label and a form may be given on two occasions", () => {
  const artwork = () => fs.readFileSync(path.join(site, "components/journey/world/artwork.js"), "utf8").match(/^export const ARTWORK = (.*)$/m)[1]
  put(path.join(tmp, "a.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"></svg>`)
  addKit(site, "product", `--label=${path.join(tmp, "a.svg")}`)
  assert.equal(artwork(), `{ label: "/product/label.svg", labels: ["/product/label.svg"], form: null }`)
  addKit(site, "product", "--form", "bottle")
  assert.equal(artwork(), `{ label: "/product/label.svg", labels: ["/product/label.svg"], form: "bottle" }`)
  addKit(site, "product", "--label", [path.join(tmp, "a.svg"), path.join(tmp, "a.svg")].join(","))
  assert.equal(artwork(), `{ label: "/product/label.svg", labels: ["/product/label.svg","/product/label-2.svg"], form: "bottle" }`)
})

test("a kit whose setup stops is not taken for one the site has", () => {
  const picky = path.join(tmp, "pack", "picky")
  put(path.join(picky, "kit.json"), JSON.stringify({ is: "test", options: ["size"], scene: ["world/Picky"] }))
  put(path.join(picky, "files/components/journey/world/Picky.js"), "export default function Picky() {}\n")
  put(path.join(picky, "setup.cjs"), `module.exports = ({ options }) => { if (options.size !== "3") throw new Error("--size is 3") }\n`)
  assert.throws(() => addKit(site, picky, "--size", "4"), /--size is 3/)
  assert.ok(!record().includes("picky") && !sceneList().includes("Picky"))
  addKit(site, picky, "--size", "3")
  assert.ok(record().includes("picky") && sceneList().includes("Picky"))
})

test("--force puts a kit's own files back", () => {
  const file = path.join(site, "components/journey/world/Fake.js")
  fs.writeFileSync(file, "// the site's own\n")
  assert.match(addKit(site, fake), /nothing to add/)
  assert.equal(fs.readFileSync(file, "utf8"), "// the site's own\n")
  assert.match(addKit(site, fake, "--force"), /copied in again: 3 files\b/)
  assert.match(fs.readFileSync(file, "utf8"), /function Fake/)
})

// A site may take any kits together, on a disk that does not tell Shapes.js from shapes.js.
test("no two of the skill's kits bring a file of the same name", () => {
  const from = {}
  const root = path.join(here, "../kits")
  for (const kit of fs.readdirSync(root)) {
    const files = path.join(root, kit, "files")
    if (!fs.existsSync(files)) continue
    kits.walk(files, (file) => {
      const name = file.replace(/\\/g, "/").toLowerCase()
      assert.ok(!from[name], `${kit} and ${from[name]} both bring ${name}`)
      from[name] = kit
    })
  }
})
