// What differs from site to site and machine to machine, kept in one place. Every script in this
// folder reads it. Run the scripts from the project's root:
//
//   node <skill>/scripts/finalcheck.cjs http://localhost:3000
//
// An optional journey.check.json in the project's root says what this site and machine are:
//
//   { "routes": ["", "about"],                    every page, without the leading slash ("" is home)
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

// A package the project may or may not ship: looked for in the project, in its git-ignored tools
// folder, then beside these scripts.
function find(name, first) {
  if (first) return require(first)
  const from = [root, path.join(root, ".journey-check", "tools"), path.join(root, "tools"), __dirname]
  try {
    return require(require.resolve(name, { paths: from }))
  } catch {
    throw new Error(`${name} was not found. Install it in a git-ignored folder of the project:\n  npm i --prefix .journey-check/tools ${name}\nThe scripts drive the Chrome already installed (channel "chrome"), so no browser is downloaded.`)
  }
}

const list = (process.env.JOURNEY_ROUTES ? process.env.JOURNEY_ROUTES.split(",") : config.routes) || null
const luid = { weak: process.env.JOURNEY_LUID_WEAK || config.weak || "", strong: process.env.JOURNEY_LUID_STRONG || config.strong || "" }

module.exports = {
  // Every page of the site. Some scripts call the home page "home" and some "": say which.
  routes(home = "") {
    if (!list) console.error('no routes given (journey.check.json "routes", or JOURNEY_ROUTES): checking the home page only')
    return (list || [""]).map((route) => route.trim().replace(/^\/+/, "")).map((route) => (route === "" || route === "home" ? home : route))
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
  // Where a script leaves what it makes: a folder of the project's to git-ignore.
  out(name) {
    const folder = path.join(root, ".journey-check")
    fs.mkdirSync(folder, { recursive: true })
    return path.join(folder, name)
  },
  get chromium() {
    return find("playwright-core", process.env.PLAYWRIGHT_CORE || config.playwright).chromium
  },
  get sharp() {
    return find("sharp")
  },
}
