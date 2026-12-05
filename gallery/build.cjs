// node gallery/build.cjs <new output directory> [--reuse <new folder>] [--only id,id]
//
// The live demo. Every example the registry lists (skills/3d-world-building/worlds/index.json)
// is scaffolded with new-site.cjs, tested, given the gallery's bar (gallery/toolbar) and
// exported as static files under the gallery's base path; then an index of cards, grouped by
// kind in the registry's order, is written from the cards in README.md. The playground
// (gallery/playground) is a product site with a page of its own put in, listed first among the
// products. The workflow runs it with no options: a clean `npm ci` and everything.
//
// --reuse <new folder>  for local runs: build in that new folder, using the node_modules of the
//                       folder it stands in instead of `npm ci` into a temporary one (slow, and a
//                       large download). It is removed afterwards, like the temporary one.
// --only a,b            for local runs: build only these examples ("playground" for the
//                       playground); the index lists only them. The README is still checked whole.
//                       It may name an example that has a world.json but is not registered yet,
//                       as new-site.cjs allows, to try it before it is listed: its card is read from
//                       world.json and it needs no picture.
const fs = require("node:fs")
const os = require("node:os")
const path = require("node:path")
const { execFileSync } = require("node:child_process")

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
const only = option("only")?.split(",").map((id) => id.trim()).filter(Boolean) || null
if (args.length !== 1 || args[0].startsWith("--")) throw new Error("Usage: node gallery/build.cjs <new output directory> [--reuse <new folder>] [--only id,id]")
const dist = path.resolve(args[0])

// The kinds, in the order the index shows them, each with the one line that says what it is for.
const KINDS = {
  world: ["Worlds", "A place built in code that the visitor travels through by scrolling, page after page."],
  product: ["Products", "The thing itself on a stage, built from its real shape and the owner's own artwork: it turns, changes, opens and comes apart."],
  film: ["Films", "Frames from a video or a render, played by the scroll. No 3D is drawn in the browser."],
  place: ["Places", "A real room or garden, captured as a scan, ridden on the same rails as a world."],
}

// The playground's card: it is not an example, so it has no README card and no registry entry.
const PLAYGROUND = {
  id: "playground",
  kind: "product",
  title: "Drop your label",
  sort: "playground",
  caption: "Put your own label on a can, a bottle, a box or a phone and turn it in studio light, in the browser. Nothing is uploaded.",
  alt: "A drinks can with a green test label wrapped part of the way round, on a pale green stage beside a panel of choices",
  image: path.join(__dirname, "playground", "card.jpg"),
}

// The examples in the registry's order, each with its README card; and those not yet registered.
function examples() {
  const readme = fs.readFileSync(path.join(top, "README.md"), "utf8")
  const card = /<img src="[^"]*docs\/world-(\w+)\.jpg" alt="([^"]+)"><br><b>(?:<code>(\w+)<\/code>|<a href="([^"]+)">([^<]+)<\/a>)<\/b> · ([^<]+)<br><sub>([^<]+)<\/sub>/g
  const cards = new Map(Array.from(readme.matchAll(card), ([, id, alt, code, url, title, sort, caption]) => {
    if ((code && code !== id) || (url && url !== `${publicUrl}/${id}/`)) throw new Error(`Check the README link for ${id}`)
    return [id, { id, title: title || id, sort, caption, alt }]
  }))
  const registry = JSON.parse(fs.readFileSync(path.join(skill, "worlds/index.json"), "utf8"))
  const ids = Object.keys(registry)
  if (ids.length !== cards.size || !ids.every((id) => cards.has(id))) {
    throw new Error(`The README gallery and the registered examples differ: registered ${ids.join(", ")}; cards ${[...cards.keys()].join(", ")}`)
  }
  const listed = ids.map((id) => ({ ...cards.get(id), kind: registry[id].kind || "world", image: path.join(docs, `world-${id}.jpg`) }))
  const unlisted = fs.readdirSync(path.join(skill, "worlds")).filter((id) => !registry[id] && fs.existsSync(path.join(skill, "worlds", id, "world.json"))).map((id) => {
    const own = JSON.parse(fs.readFileSync(path.join(skill, "worlds", id, "world.json"), "utf8"))
    return { id, title: id, sort: own.kind || "world", caption: own.is, alt: own.is, kind: own.kind || "world", image: null }
  })
  return { listed, unlisted }
}

// Grouped by kind: the kinds above first, in their order, then any other in the registry's order.
function grouped(list) {
  const kinds = [...new Set([...Object.keys(KINDS), ...list.map((item) => item.kind)])]
  return kinds.map((kind) => ({ kind, items: list.filter((item) => item.kind === kind) })).filter((group) => group.items.length)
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

function writeIndex(groups, count) {
  const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")
  let number = 0
  let first = 3
  const card = ({ id, title, sort, caption, alt }) => {
    const n = id === PLAYGROUND.id ? "Try it" : String(++number).padStart(2, "0")
    return `      <li>
        <a href="${id}/">
          <img src="images/world-${id}.jpg" alt="${escape(alt)}" width="1280" height="720" ${first-- > 0 ? 'fetchpriority="high"' : 'loading="lazy"'}>
          <span class="meta"><span class="n">${n}</span><span class="name">${escape(title)}</span><span class="kind">${escape(sort)}</span></span>
          <span class="caption">${escape(caption)}</span><span class="go">${id === PLAYGROUND.id ? "Try" : "Explore"} ${escape(title)} <span aria-hidden="true">→</span></span>
        </a>
      </li>`
  }
  const sections = groups.map(({ kind, items }) => {
    const [heading, line] = KINDS[kind] || [kind.charAt(0).toUpperCase() + kind.slice(1), ""]
    return `  <section class="group" aria-labelledby="kind-${kind}">
    <h2 id="kind-${kind}">${escape(heading)}</h2>
${line ? `    <p class="group-line">${escape(line)}</p>\n` : ""}    <ol class="worlds">
${items.map(card).join("\n")}
    </ol>
  </section>`
  })
  const template = fs.readFileSync(path.join(__dirname, "index.html"), "utf8")
  fs.writeFileSync(path.join(dist, "index.html"), template.replaceAll("{{count}}", String(count)).replace("{{groups}}", () => sections.join("\n")))
}

const { listed, unlisted } = examples()
const pkg = packageFile()
const wanted = only ? [...listed, PLAYGROUND, ...unlisted].filter((item) => only.includes(item.id)) : [...listed, PLAYGROUND]
if (only && wanted.length !== only.length) throw new Error(`--only: there is no ${only.filter((id) => !wanted.some((item) => item.id === id)).join(", ")}`)
// The pages in the index's order, the playground first among the products.
const groups = grouped(wanted).map((group) => ({ ...group, items: group.items.sort((a, b) => (b.id === PLAYGROUND.id) - (a.id === PLAYGROUND.id)) }))
const pages = groups.flatMap((group) => group.items)
const shown = pages.filter((page) => page.id !== PLAYGROUND.id)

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
  for (const [i, page] of pages.entries()) {
    const { id, title } = page
    const site = path.join(work, id)
    const base = `${prefix}/${id}`
    const options = { cwd: site, stdio: "inherit" }
    const playground = id === PLAYGROUND.id
    // The playground is the product site of the can, its ride taken out and the page put in.
    execFileSync(process.execPath, [path.join(skill, "scripts/new-site.cjs"), site, ...(playground ? ["--kind", "product", "--form", "can"] : ["--world", id])], { stdio: "inherit" })
    if (playground) {
      fs.rmSync(path.join(site, "app", "(journey)"), { recursive: true, force: true })
      fs.cpSync(path.join(__dirname, "playground", "site"), site, { recursive: true })
    }
    const prev = pages[(i + pages.length - 1) % pages.length]
    const after = pages[(i + 1) % pages.length]
    const n = shown.indexOf(page) + 1
    const bar = { index: prefix + "/", name: title, n: n || null, of: shown.length, prev: prev.id, prevTitle: prev.title, next: after.id, nextTitle: after.title, prefix, repo }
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
    execFileSync(process.execPath, ["--test"], options)
    execFileSync(process.execPath, [next, "build"], options)
    const ride = path.join(dist, id)
    fs.cpSync(path.join(site, "out"), ride, { recursive: true })
    repairSegmentPaths(ride)
    if (page.image) fs.copyFileSync(page.image, path.join(dist, `images/world-${id}.jpg`))
  }
  writeIndex(groups, shown.length)
  fs.writeFileSync(path.join(dist, ".nojekyll"), "")
  fs.copyFileSync(path.join(skill, "starter/app/icon.svg"), path.join(dist, "icon.svg"))
  fs.copyFileSync(path.join(docs, "social-preview.jpg"), path.join(dist, "images/social-preview.jpg"))
  console.log(`Exported ${shown.length} examples${pages.length > shown.length ? " and the playground" : ""} to ${dist}`)
} finally {
  fs.rmSync(work, { recursive: true, force: true })
}
