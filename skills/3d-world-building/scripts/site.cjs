// What differs from site to site and machine to machine, kept in one place. Every script in this
// folder reads it. Run the scripts from the project's root:
//
//   node <skill>/scripts/finalcheck.cjs http://localhost:3000
//
// An optional journey.check.json in the project's root says what this site and machine are:
//
//   { "routes": ["", "about"],                    only to check some pages: left out, every page
//                                                 under app/(journey) is found ("" is home)
//     "live": "https://example.com",              the deployed site, for before/after comparisons
//     "weak": "0,12345", "strong": "0,67890",     graphics adapters by LUID (references/measuring.md)
//     "stage": "components/journey/Stage.js" }     where the scene's frame loop lives (hook.cjs)
//
// The environment wins over the file: JOURNEY_ROUTES (comma list), JOURNEY_LIVE,
// JOURNEY_LUID_WEAK, JOURNEY_LUID_STRONG, PLAYWRIGHT_CORE (path to that package).
const fs = require("fs")
const path = require("path")

const root = process.cwd()
const file = path.join(root, "journey.check.json")
const config = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {}

// The versions these scripts were run with, for the message below: a tool is fetched as it was tried.
const TRIED = { "playwright-core": "1.65.2", sharp: "0.35.6" }

// A package the project may or may not ship: looked for in the project, in its git-ignored tools
// folder, then beside these scripts.
function find(name, first) {
  if (first) return require(first)
  const from = [root, path.join(root, ".journey-check", "tools"), path.join(root, "tools"), __dirname]
  try {
    return require(require.resolve(name, { paths: from }))
  } catch {
    throw new Error(`${name} was not found. Install it in a git-ignored folder of the project:\n  npm i --prefix .journey-check/tools ${name}@${TRIED[name]}\nThe scripts drive the Chrome already installed (channel "chrome"), so no browser is downloaded.`)
  }
}

// With JOURNEY_CPU=1 the graphics card is to be left alone altogether. Chrome then draws on
// SwiftShader, but a card's driver may still have registered a Vulkan layer that Chrome's GPU
// process loads beside it. This keeps that out of every browser a script launches.
if (process.env.JOURNEY_CPU && !process.env.VK_LOADER_LAYERS_DISABLE) process.env.VK_LOADER_LAYERS_DISABLE = "~implicit~"

const list = (process.env.JOURNEY_ROUTES ? process.env.JOURNEY_ROUTES.split(",") : config.routes) || null

// The pages the site has: every folder under app/(journey) that holds a page ("" is home).
function pages() {
  const found = []
  const walk = (folder, route) => {
    if (!fs.existsSync(folder)) return
    const entries = fs.readdirSync(folder, { withFileTypes: true })
    if (entries.some((entry) => entry.isFile() && /^page\.[jt]sx?$/.test(entry.name))) found.push(route)
    // Not a route group, a slot, a private folder or a page that needs a parameter.
    for (const entry of entries) if (entry.isDirectory() && !/^[[(@_]/.test(entry.name)) walk(path.join(folder, entry.name), route ? `${route}/${entry.name}` : entry.name)
  }
  walk(path.join(root, "app", "(journey)"), "")
  return found
}
const luid = { weak: process.env.JOURNEY_LUID_WEAK || config.weak || "", strong: process.env.JOURNEY_LUID_STRONG || config.strong || "" }

// For page.addInitScript: window.__pictures counts the pictures a page has shown, and window.__drawn
// says when each came. The world is drawn into a picture of its own, which goes to the canvas when it
// is finished: so the first thing drawn on the canvas itself counts, once for each run of the scene.
// A film (the film kit) puts its frames on a 2D canvas, and only when the frame changes.
function pictures() {
  window.__pictures = 0
  window.__drawn = []
  let counted = false
  const count = () => {
    if (counted) return
    counted = true
    queueMicrotask(() => { counted = false })
    window.__pictures++
    window.__drawn.push(performance.now())
  }
  const proto = WebGL2RenderingContext.prototype
  let target = null
  const bind = proto.bindFramebuffer
  proto.bindFramebuffer = function (where, buffer) {
    if (where !== 0x8ca8) target = buffer
    return bind.call(this, where, buffer)
  }
  for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
    const draw = proto[name]
    proto[name] = function (...rest) {
      if (!target && this.canvas?.closest?.(".journey-stage")) count()
      return draw.apply(this, rest)
    }
  }
  const put = CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage = function (...rest) {
    if (this.canvas?.closest?.(".journey-film")) count()
    return put.apply(this, rest)
  }
}

module.exports = {
  // Every page of the site. Some scripts call the home page "home" and some "": say which.
  routes(home = "") {
    const found = pages()
    const clean = (route) => route.trim().replace(/^\/+/, "")
    if (list) {
      // A list kept by hand goes stale when a page is renamed: say so, and check what it says.
      const named = list.map(clean).map((route) => (route === "home" ? "" : route))
      const missed = found.filter((route) => !named.includes(route))
      if (missed.length) console.error(`not checked, because the route list leaves them out: ${missed.map((route) => "/" + route).join(", ")} (journey.check.json "routes", or JOURNEY_ROUTES)`)
    } else if (!found.length) console.error("no pages found under app/(journey): checking the home page only")
    return (list || (found.length ? found : [""])).map(clean).map((route) => (route === "" || route === "home" ? home : route))
  },
  luid,
  // The graphics back end Chrome is asked for: Direct3D on Windows, its own choice elsewhere. With
  // JOURNEY_CPU=1, SwiftShader: drawn on the processor, slow, but the same picture on any machine
  // and with the graphics card left alone. For looking at frames, never for timing them.
  angle: process.env.JOURNEY_CPU ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : process.platform === "win32" ? ["--use-angle=d3d11"] : [],
  // Chrome's flag for the adapter asked for, or nothing where this machine's are not written down.
  adapter: (which = "weak") => (luid[which] ? ["--use-adapter-luid=" + luid[which]] : []),
  live: process.env.JOURNEY_LIVE || config.live || "",
  stage: path.join(root, config.stage || "components/journey/Stage.js"),
  pictures,
  // Where a script leaves what it makes: a folder of the project's to git-ignore.
  out(name) {
    const folder = path.join(root, ".journey-check")
    fs.mkdirSync(folder, { recursive: true })
    return path.join(folder, name)
  },
  // The whole of playwright-core, for a script that drives Firefox or WebKit as well (devices.cjs).
  get playwright() {
    return find("playwright-core", process.env.PLAYWRIGHT_CORE || config.playwright)
  },
  get chromium() {
    return this.playwright.chromium
  },
  get sharp() {
    return find("sharp")
  },
}
