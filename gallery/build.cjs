// node gallery/build.cjs <new output directory> [--reuse <new folder>] [--only id,id] [--par n]
//
// The live demo. Every example the registry lists (skills/3d-world-building/worlds/index.json)
// is scaffolded with new-site.cjs, tested, given the gallery's bar (gallery/toolbar) and
// exported as static files under the gallery's base path; then the front page (page.cjs) is
// written from the cards in README.md, grouped by what each site is for (its `focus` in the
// registry), each title in the typeface its own site uses. The playground (gallery/playground) is
// a product site with a page of its own put in, listed last among the products. The workflow runs
// it with no options: a clean `npm ci` and everything.
//
// The pictures are taken beforehand, since the workflow's machine has no graphics card:
//   docs/world-<id>.jpg           the card, the same file as the README's
//   gallery/stills/<id>-<n>.webp  what the card runs through while it is pointed at
//   gallery/stills/<id>.webp      the site alone, large, for those the opening shows
//
// --reuse <new folder>  for local runs: build in that new folder, using the node_modules of the
//                       folder it stands in instead of `npm ci` into a temporary one (slow, and a
//                       large download). It is removed afterwards, like the temporary one.
// --only a,b            for local runs: build only these examples ("playground" for the
//                       playground); the index lists only them. The README is still checked whole.
//                       It may name an example that has a world.json but is not registered yet,
//                       as new-site.cjs allows, to try it before it is listed: its card is read from
//                       world.json and it needs no picture.
// --par 4               how many sites are built at once (a quarter of the processor's threads, 2 to 4)
const fs = require("node:fs")
const os = require("node:os")
const path = require("node:path")
const { execFile, execFileSync } = require("node:child_process")
const { promisify } = require("node:util")
const { FOCUS, lost: lostPage, page: frontPage } = require("./page.cjs")

const repo = "https://github.com/haseeb090/3d-world-building"
const publicUrl = "https://haseeb090.github.io/3d-world-building"
const prefix = new URL(publicUrl).pathname
const top = path.resolve(__dirname, "..")
const skill = path.join(top, "skills", "3d-world-building")
const docs = path.join(top, "docs")
const kits = require(path.join(skill, "scripts", "kits.cjs"))

const args = process.argv.slice(2)
const option = (name) => {
  const at = args.indexOf(`--${name}`)
  return at < 0 ? null : args.splice(at, 2)[1] || null
}
const reuse = option("reuse")
const par = Number(option("par")) || Math.min(4, Math.max(2, os.availableParallelism() >> 2))
const only = option("only")?.split(",").map((id) => id.trim()).filter(Boolean) || null
if (args.length !== 1 || args[0].startsWith("--")) throw new Error("Usage: node gallery/build.cjs <new output directory> [--reuse <new folder>] [--only id,id] [--par n]")
const dist = path.resolve(args[0])

// The sites the front page opens on, one after another, each with the weight its typeface is set at.
const OPENING = { reef: 400, facet: 400, fold: 700, temple: 400, device: 600, watch: 400, network: 280, valley: 800 }

// The playground's card: it is not an example, so it has no README card and no registry entry.
const PLAYGROUND = {
  id: "playground",
  focus: "product",
  title: "Drop your label",
  sort: "playground",
  caption: "Put your own label on a can, a bottle, a box or a phone and turn it in studio light, in the browser. Nothing is uploaded.",
  alt: "A cold yellow can of lemon and lime water on a deep yellow sweep of paper, beside its label laid flat and the choices of form, finish and stage",
  image: path.join(__dirname, "playground", "card.jpg"),
}

// The examples in the registry's order, each with its README card; and those not yet registered.
function examples() {
  const named = (id) => id[0].toUpperCase() + id.slice(1)
  const readme = fs.readFileSync(path.join(top, "README.md"), "utf8")
  const card = /<img src="[^"]*docs\/world-(\w+)\.jpg" alt="([^"]+)"><br><b>(?:<code>(\w+)<\/code>|<a href="([^"]+)">([^<]+)<\/a>)<\/b> · ([^<]+)<br><sub>([^<]+)<\/sub>/g
  const cards = new Map(Array.from(readme.matchAll(card), ([, id, alt, code, url, title, sort, caption]) => {
    if ((code && code !== id) || (url && url !== `${publicUrl}/${id}/`)) throw new Error(`Check the README link for ${id}`)
    return [id, { id, title: title || named(id), sort, caption, alt }]
  }))
  const registry = JSON.parse(fs.readFileSync(path.join(skill, "worlds/index.json"), "utf8"))
  const ids = Object.keys(registry)
  if (ids.length !== cards.size || !ids.every((id) => cards.has(id))) {
    throw new Error(`The README gallery and the registered examples differ: registered ${ids.join(", ")}; cards ${[...cards.keys()].join(", ")}`)
  }
  const listed = ids.map((id) => ({ ...cards.get(id), focus: registry[id].focus, image: path.join(docs, `world-${id}.jpg`) }))
  const unlisted = fs.readdirSync(path.join(skill, "worlds")).filter((id) => !registry[id] && fs.existsSync(path.join(skill, "worlds", id, "world.json"))).map((id) => {
    const own = JSON.parse(fs.readFileSync(path.join(skill, "worlds", id, "world.json"), "utf8"))
    return { id, title: own.name || named(id), sort: own.kind || "world", caption: own.is, alt: own.is, focus: own.focus, image: null }
  })
  return { listed, unlisted }
}

// Grouped by what they are for, in the front page's order.
function grouped(list) {
  const lost = list.filter((item) => !FOCUS[item.focus])
  if (lost.length) throw new Error(`No focus (${Object.keys(FOCUS).join(", ")}) in the registry for ${lost.map((item) => item.id).join(", ")}`)
  return Object.keys(FOCUS).map((id) => ({ id, items: list.filter((item) => item.focus === id) })).filter((group) => group.items.length)
}

// The work folder's package.json: the starter's, with what every kit of the skill needs, so a
// new example of a kit that is already here never needs a new lock. gallery/package-lock.json
// must match it; `npm ci` stops if it does not, so it is checked first, with the way to remake it.
function packageFile() {
  const pkg = JSON.parse(fs.readFileSync(path.join(skill, "starter/package.json"), "utf8"))
  for (const kit of Object.values(kits.list())) Object.assign(pkg.dependencies, kit.needs || {})
  const lock = JSON.parse(fs.readFileSync(path.join(__dirname, "package-lock.json"), "utf8"))
  const locked = lock.packages[""].dependencies || {}
  const names = [...new Set([...Object.keys(pkg.dependencies), ...Object.keys(locked)])]
  const differ = names.filter((name) => pkg.dependencies[name] !== locked[name])
  if (differ.length) {
    throw new Error(`gallery/package-lock.json does not match the starter and the kits (${differ.join(", ")}). Remake it: put this package.json in an empty folder, run \`npm install --package-lock-only\` there and copy its package-lock.json to gallery/.\n${JSON.stringify(pkg, null, 2)}`)
  }
  return pkg
}

function replace(file, before, after) {
  const source = fs.readFileSync(file, "utf8")
  if (!source.includes(before)) throw new Error(`Missing ${JSON.stringify(before)} in ${file}`)
  fs.writeFileSync(file, source.replace(before, () => after))
}

// Some Windows exports put router segment files in a directory where the client asks for a dotted name.
function repairSegmentPaths(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const subdir = path.join(dir, entry.name)
    if (!entry.name.startsWith("__next.")) {
      repairSegmentPaths(subdir)
      continue
    }
    for (const file of fs.readdirSync(subdir, { recursive: true, withFileTypes: true })) {
      if (!file.isFile()) continue
      const source = path.join(file.parentPath, file.name)
      fs.copyFileSync(source, path.join(dir, path.relative(dir, source).split(path.sep).join(".")))
    }
  }
}

// The typeface a site sets its headings in, copied beside the front page from the site as exported:
// the file with the Latin letters. Nothing where a site uses the visitor's own fonts.
function displayFace(id) {
  const ride = path.join(dist, id)
  const name = /--display:\s*var\((--font-[\w-]+)\)/.exec(fs.readFileSync(path.join(ride, "index.html"), "utf8"))?.[1]
  if (!name) return null
  const sheets = fs.readdirSync(path.join(ride, "_next"), { recursive: true }).filter((file) => file.endsWith(".css")).map((file) => path.join(ride, "_next", file))
  const css = sheets.map((file) => [file, fs.readFileSync(file, "utf8")])
  const family = css.map(([, text]) => new RegExp(`${name}:\\s*["']?([^"',;}]+)`).exec(text)?.[1]).find(Boolean)
  for (const [file, text] of css) {
    for (const [rule] of text.matchAll(/@font-face\s*\{[^}]*\}/g)) {
      const url = /url\(["']?([^)"']+\.woff2)["']?\)/.exec(rule)?.[1]
      if (!url || !new RegExp(`font-family:\\s*["']?${family}["']?[;}]`).test(rule) || !/U\+(\?\?|0{0,4}-0*FF)/i.test(rule) || /font-style:\s*italic/.test(rule)) continue
      fs.mkdirSync(path.join(dist, "type"), { recursive: true })
      fs.copyFileSync(path.resolve(path.dirname(file), url), path.join(dist, "type", `${id}.woff2`))
      return { file: `type/${id}.woff2`, weight: /font-weight:\s*([\d ]+)/.exec(rule)?.[1] }
    }
  }
  throw new Error(`${id}: the file of ${family || name} was not found in the exported site`)
}

function writeIndex(groups, count) {
  const stills = path.join(__dirname, "stills")
  const pictures = fs.existsSync(stills) ? fs.readdirSync(stills) : []
  for (const item of groups.flatMap((group) => group.items)) {
    item.shot = `images/world-${item.id}.jpg`
    item.stills = pictures.filter((file) => file.startsWith(`${item.id}-`)).sort().map((file) => `images/${file}`)
    item.clean = pictures.includes(`${item.id}.webp`) && `images/${item.id}.webp`
    for (const file of [...item.stills, item.clean].filter(Boolean)) fs.copyFileSync(path.join(stills, path.basename(file)), path.join(dist, file))
  }
  const faces = Object.fromEntries(groups.flatMap((group) => group.items).map((item) => [item.id, displayFace(item.id)]).filter(([, face]) => face))
  const told = { groups, count, faces, opening: OPENING }
  fs.writeFileSync(path.join(dist, "index.html"), frontPage(told))
  fs.writeFileSync(path.join(dist, "404.html"), lostPage({ ...told, home: prefix + "/" }))
}

const { listed, unlisted } = examples()
const pkg = packageFile()
const wanted = only ? [...listed, PLAYGROUND, ...unlisted].filter((item) => only.includes(item.id)) : [...listed, PLAYGROUND]
if (only && wanted.length !== only.length) throw new Error(`--only: there is no ${only.filter((id) => !wanted.some((item) => item.id === id)).join(", ")}`)
// The pages in the front page's order.
const groups = grouped(wanted)
const pages = groups.flatMap((group) => group.items)
const shown = pages.filter((page) => page.id !== PLAYGROUND.id)

async function main() {
  fs.mkdirSync(dist) // Require a fresh destination so a removed example can never linger.
  let work
  let modules
  if (reuse) {
    work = path.resolve(reuse)
    modules = path.dirname(work)
    if (fs.existsSync(work)) throw new Error(`--reuse ${reuse}: give a new folder`)
    const missing = Object.keys(pkg.dependencies).filter((name) => !fs.existsSync(path.join(modules, "node_modules", name, "package.json")))
    if (missing.length) throw new Error(`--reuse: ${path.join(modules, "node_modules")} has no ${missing.join(", ")}`)
    fs.mkdirSync(work)
  } else {
    work = modules = fs.mkdtempSync(path.join(os.tmpdir(), "world-gallery-"))
  }
  try {
    fs.mkdirSync(path.join(dist, "images"))
    if (!reuse) {
      fs.writeFileSync(path.join(work, "package.json"), JSON.stringify(pkg, null, 2))
      fs.copyFileSync(path.join(__dirname, "package-lock.json"), path.join(work, "package-lock.json"))
      execFileSync("npm", ["ci", "--no-audit", "--no-fund"], { cwd: work, stdio: "inherit", shell: process.platform === "win32" })
    }
    const next = path.join(modules, "node_modules/next/dist/bin/next")
    // What a site prints is kept, and printed whole only if it fails.
    const run = (site, ...command) => promisify(execFile)(process.execPath, command, { cwd: site, maxBuffer: 1 << 28 }).catch((error) => {
      throw new Error(`${path.basename(site)}: ${command.map((word) => path.basename(word)).join(" ")} failed\n${error.stdout}\n${error.stderr}`)
    })
    const make = async (page, i) => {
      const { id, title } = page
      const site = path.join(work, id)
      const base = `${prefix}/${id}`
      const playground = id === PLAYGROUND.id
      // The playground is the product site of the can, its ride taken out and the page put in.
      await run(work, path.join(skill, "scripts/new-site.cjs"), site, ...(playground ? ["--kind", "product", "--form", "can"] : ["--world", id]))
      if (playground) require("./playground/lay.cjs")(site)
      const prev = pages[(i + pages.length - 1) % pages.length]
      const after = pages[(i + 1) % pages.length]
      const bar = { index: prefix + "/", name: title, group: FOCUS[page.focus]?.[0], prev: prev.id, prevTitle: prev.title, next: after.id, nextTitle: after.title, prefix, repo }
      const toolbar = path.join(site, "components/demo")
      fs.cpSync(path.join(__dirname, "toolbar"), toolbar, { recursive: true })
      fs.writeFileSync(path.join(toolbar, "gallery.json"), JSON.stringify(bar))
      if (!playground) {
        // The playground's own layout carries the bar already.
        const layout = path.join(site, "app/layout.js")
        replace(layout, 'import "./globals.css"', 'import DemoBar from "@/components/demo/DemoBar"\nimport "./globals.css"')
        replace(layout, "<SiteHeader />", "<DemoBar />\n        <SiteHeader />")
      }
      replace(path.join(site, "data/site.js"), 'url: "https://example.com"', `url: ${JSON.stringify(publicUrl + "/" + id)}`)
      // The sites find their own public files under the base path through components/journey/asset.js.
      const config = { output: "export", basePath: base, env: { NEXT_PUBLIC_BASE_PATH: base }, trailingSlash: true, turbopack: { root: modules } }
      replace(path.join(site, "next.config.mjs"), "export default nextConfig", `export default { ...nextConfig, ...${JSON.stringify(config)} }`)
      await run(site, "--test")
      await run(site, next, "build")
      const ride = path.join(dist, id)
      fs.cpSync(path.join(site, "out"), ride, { recursive: true })
      repairSegmentPaths(ride)
      if (page.image) fs.copyFileSync(page.image, path.join(dist, `images/world-${id}.jpg`))
      console.log(`${id}: tested and exported`)
    }
    const queue = [...pages.entries()]
    // One that fails ends the queue, and the rest finish what they are at before the folder goes.
    const workers = await Promise.allSettled(Array.from({ length: par }, async () => {
      for (let due = queue.shift(); due; due = queue.shift()) await make(due[1], due[0]).catch((error) => {
        queue.length = 0
        throw error
      })
    }))
    const failed = workers.find((worker) => worker.reason)
    if (failed) throw failed.reason
    writeIndex(groups, shown.length)
    fs.writeFileSync(path.join(dist, ".nojekyll"), "")
    fs.copyFileSync(path.join(skill, "starter/app/icon.svg"), path.join(dist, "icon.svg"))
    fs.copyFileSync(path.join(docs, "social-preview.jpg"), path.join(dist, "images/social-preview.jpg"))
    console.log(`Exported ${shown.length} examples${pages.length > shown.length ? " and the playground" : ""} to ${dist}`)
  } finally {
    fs.rmSync(work, { recursive: true, force: true })
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
