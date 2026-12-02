// node gallery/build.cjs <new output directory>
// The public rides use the same scaffolder and dependency versions as the sites under test.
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
if (process.argv.length !== 3) throw new Error("Usage: node gallery/build.cjs <new output directory>")
const dist = path.resolve(process.argv[2])

function worldCards() {
  const readme = fs.readFileSync(path.join(top, "README.md"), "utf8")
  const card = /<img src="[^"]*docs\/world-(\w+)\.jpg" alt="([^"]+)"><br><b>(?:<code>(\w+)<\/code>|<a href="([^"]+)">([^<]+)<\/a>)<\/b> · ([^<]+)<br><sub>([^<]+)<\/sub>/g
  const worlds = Array.from(readme.matchAll(card), ([, id, alt, code, url, title, kind, caption]) => {
    if ((code && code !== id) || (url && url !== `${publicUrl}/${id}/`)) throw new Error(`Check the README link for ${id}`)
    return { id, title: title || id, kind, caption, alt }
  })
  const ids = Object.keys(JSON.parse(fs.readFileSync(path.join(skill, "worlds/index.json"), "utf8")))
  if (ids.length !== worlds.length || !ids.every((id) => worlds.some((world) => world.id === id))) {
    throw new Error("The README gallery and the registered worlds differ")
  }
  return worlds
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

function writeIndex(worlds) {
  const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")
  const cards = worlds.map(({ id, title, kind, caption, alt }, index) => `    <li>
      <a href="${id}/">
        <img src="images/world-${id}.jpg" alt="${escape(alt)}" width="1280" height="720" ${index < 3 ? 'fetchpriority="high"' : 'loading="lazy"'}>
        <span class="meta"><span class="n">${String(index + 1).padStart(2, "0")}</span><span class="name">${escape(title)}</span><span class="kind">${escape(kind)}</span></span>
        <span class="caption">${escape(caption)}</span><span class="go">Explore ${escape(title)} <span aria-hidden="true">→</span></span>
      </a>
    </li>`)
  const template = fs.readFileSync(path.join(__dirname, "index.html"), "utf8")
  fs.writeFileSync(path.join(dist, "index.html"), template.replaceAll("{{count}}", String(worlds.length)).replace("{{cards}}", () => cards.join("\n")))
}

const worlds = worldCards()
fs.mkdirSync(dist) // Require a fresh destination so a removed world can never linger.
const work = fs.mkdtempSync(path.join(os.tmpdir(), "world-gallery-"))
try {
  fs.mkdirSync(path.join(dist, "images"))
  fs.copyFileSync(path.join(skill, "starter/package.json"), path.join(work, "package.json"))
  fs.copyFileSync(path.join(__dirname, "package-lock.json"), path.join(work, "package-lock.json"))
  execFileSync("npm", ["ci", "--no-audit", "--no-fund"], { cwd: work, stdio: "inherit", shell: process.platform === "win32" })
  const next = path.join(work, "node_modules/next/dist/bin/next")
  for (const [i, world] of worlds.entries()) {
    const { id, title } = world
    const site = path.join(work, id)
    const options = { cwd: site, stdio: "inherit" }
    execFileSync(process.execPath, [path.join(skill, "scripts/new-site.cjs"), site, "--world", id], { stdio: "inherit" })
    const prev = worlds[(i + worlds.length - 1) % worlds.length]
    const nextWorld = worlds[(i + 1) % worlds.length]
    const bar = { index: prefix + "/", name: title, n: i + 1, of: worlds.length, prev: prev.id, prevTitle: prev.title, next: nextWorld.id, nextTitle: nextWorld.title, prefix, repo }
    const toolbar = path.join(site, "components/demo")
    fs.cpSync(path.join(__dirname, "toolbar"), toolbar, { recursive: true })
    fs.writeFileSync(path.join(toolbar, "gallery.json"), JSON.stringify(bar))
    const layout = path.join(site, "app/layout.js")
    replace(layout, 'import "./globals.css"', 'import DemoBar from "@/components/demo/DemoBar"\nimport "./globals.css"')
    replace(layout, "<SiteHeader />", "<DemoBar />\n        <SiteHeader />")
    replace(path.join(site, "data/site.js"), 'url: "https://example.com"', `url: ${JSON.stringify(publicUrl + "/" + id)}`)
    const config = { output: "export", basePath: prefix + "/" + id, trailingSlash: true, turbopack: { root: work } }
    replace(path.join(site, "next.config.mjs"), "export default nextConfig", `export default { ...nextConfig, ...${JSON.stringify(config)} }`)
    execFileSync(process.execPath, ["--test"], options)
    execFileSync(process.execPath, [next, "build"], options)
    const ride = path.join(dist, id)
    fs.cpSync(path.join(site, "out"), ride, { recursive: true })
    repairSegmentPaths(ride)
    fs.copyFileSync(path.join(docs, `world-${id}.jpg`), path.join(dist, `images/world-${id}.jpg`))
  }
  writeIndex(worlds)
  fs.writeFileSync(path.join(dist, ".nojekyll"), "")
  fs.copyFileSync(path.join(skill, "starter/app/icon.svg"), path.join(dist, "icon.svg"))
  fs.copyFileSync(path.join(docs, "social-preview.jpg"), path.join(dist, "images/social-preview.jpg"))
  console.log(`Exported ${worlds.length} worlds to ${dist}`)
} finally {
  fs.rmSync(work, { recursive: true, force: true })
}
