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
const addKit = (...args) => execFileSync(process.execPath, [path.join(here, "add-kit.cjs"), ...args], { encoding: "utf8" })

// The least add-kit.cjs takes for a site: the scene, and the folders the two lists go in.
const site = path.join(tmp, "site")
put(path.join(site, "components/journey/world/Scene.js"), "export default function Scene() {}\n")
// A kit somewhere else, as an add-on pack would hold it.
const fake = path.join(tmp, "pack", "fake")
put(path.join(fake, "kit.json"), JSON.stringify({ is: "test", scene: ["world/Fake"] }))
put(path.join(fake, "files/components/journey/world/Fake.js"), "export default function Fake() {}\n")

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

test("a site kit cannot take the name of one of the skill's", () => {
  put(path.join(site, "journey-kits/moving/kit.json"), JSON.stringify({ is: "impostor" }))
  assert.notEqual(kits.list(site).moving.is, "impostor")
  const clash = path.join(tmp, "pack", "moving")
  put(path.join(clash, "kit.json"), JSON.stringify({ is: "impostor" }))
  assert.throws(() => kits.install(site, [clash]), /has a kit called moving already/)
})
