// The site in other engines and at phone sizes: the checks the other scripts run in desktop
// Chrome, run in Chrome, Firefox and WebKit, at a desktop size and, with --phones, at two phone
// sizes and one held sideways, with touch. For each page: it comes up with its scene ready, or
// has fallen back to plain HTML as designed; no page or console error; the page is no wider than
// its window; the scene is not blank (the canvas changes the picture, and what it shows varies);
// the page scrolls; the ride follows the scroll (with reduced motion, the scene cuts to the next
// beat); and with reduced motion the scene holds still. One table. It never times anything.
//
//   node <skill>/scripts/devices.cjs [base] [--engines chromium,firefox,webkit] [--phones]
//
// Run it from the project's root, against a production build (`next build && next start`). Pages
// are the site's own (site.cjs finds them). Firefox and WebKit are the builds Playwright
// installs: `node <playwright-core>/cli.js install firefox webkit` downloads them (once; ask first),
// and the playwright-core found must be the version that installed them. Chrome is the one
// already on the machine.
//
// Every engine is kept off the graphics card, and the run says how it knows:
//   chromium  SwiftShader (--use-angle=swiftshader): WebGL drawn on the processor. The Vulkan layers
//             other programs register (a card maker's, overlays) are kept out of it too
//             (VK_LOADER_LAYERS_DISABLE=~implicit~): otherwise one loads the card's driver file.
//   firefox   WARP, Windows' own software Direct3D (webgl.angle.force-warp), and a software
//             compositor (layers.acceleration.disabled, gfx.webrender.software).
//   webkit    no switch found: Playwright's WebKit on Windows draws WebGL on the graphics card
//             whatever ANGLE_DEFAULT_PLATFORM says. So WebGL is refused in WebKit, and its pages
//             are checked as plain HTML: the fallback, not the scene.
// The proof is printed for each engine: the graphics the page is given, and on Windows the
// graphics drivers the engine's own processes have loaded (a card's driver, or WARP's and
// SwiftShader's software ones).
//
// What this is not: Playwright's WebKit on Windows is not Safari, and nothing here is an iPhone
// or an Android phone. A phone size with touch is a narrow window that says it has a touch
// screen; it scrolls by script, not by a finger. Real phones are checked with the devices kit
// (?devicecheck, references/devices.md).
const { execFileSync } = require("child_process")
const fs = require("fs")
const site = require("./site.cjs")

const args = process.argv.slice(2)
const option = (name) => {
  const at = args.indexOf("--" + name)
  return at < 0 ? null : args[at + 1] && !args[at + 1].startsWith("--") ? args[at + 1] : true
}
const base = (args.find((arg) => !arg.startsWith("--") && args[args.indexOf(arg) - 1] !== "--engines") || "http://localhost:3000").replace(/\/$/, "")
const ENGINES = String(option("engines") || "chromium,firefox,webkit").split(",").map((name) => name.trim()).filter(Boolean)
const SIZES = [
  { name: "desktop", viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, touch: false },
  ...(option("phones")
    ? [
        // (An iPhone of 390 by 844 with its browser's bars showing.)
        { name: "phone 390", viewport: { width: 390, height: 664 }, deviceScaleFactor: 3, touch: true },
        { name: "phone 360", viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, touch: true },
        { name: "sideways", viewport: { width: 750, height: 342 }, deviceScaleFactor: 3, touch: true },
      ]
    : []),
]
const ROUTES = site.routes("")


const LAUNCH = {
  // SwiftShader draws through Vulkan, and the Vulkan loader also loads the layers other programs
  // register for every Vulkan program (a card's own, overlays): left out, so only SwiftShader is.
  chromium: { channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--hide-scrollbars"], env: { ...process.env, VK_LOADER_LAYERS_DISABLE: "~implicit~" } },
  firefox: { firefoxUserPrefs: { "webgl.angle.force-warp": true, "webgl.force-enabled": true, "layers.acceleration.disabled": true, "gfx.webrender.software": true } },
  webkit: {},
}

// Graphics drivers loaded by a process and everything it started (Windows only): a list of
// names, or a string saying why there is none. A card's own driver here means something was
// drawn on the card. Looked at while each page is still open: an engine lets a driver go once
// nothing draws.
const DRIVERS = { nvwgf2umx: "card", nvldumdx: "card", nvoglv64: "card", amdxx64: "card", amdxc64: "card", atidxx64: "card", aticfx64: "card", igd10iumd64: "card", igd12umd64: "card", igdumdim64: "card", d3d10warp: "software", vk_swiftshader: "software" }
function drivers(pid) {
  if (process.platform !== "win32" || !pid) return "not looked at (Windows only)"
  const script = `$all = Get-CimInstance Win32_Process | Select-Object ProcessId, ParentProcessId
$ids = [System.Collections.ArrayList]@(${pid}); $i = 0
while ($i -lt $ids.Count) { foreach ($p in $all) { if ($p.ParentProcessId -eq $ids[$i]) { [void]$ids.Add($p.ProcessId) } }; $i++ }
$ids | ForEach-Object { try { (Get-Process -Id $_ -ErrorAction Stop).Modules.ModuleName } catch {} } | Sort-Object -Unique`
  try {
    const names = execFileSync("powershell", ["-NoProfile", "-Command", script], { encoding: "utf8" }).split(/\r?\n/).map((name) => name.trim().toLowerCase().replace(/\.dll$/, ""))
    return names.filter((name) => DRIVERS[name])
  } catch (error) {
    return "could not look: " + error.message.split("\n")[0]
  }
}

// Every request for a WebGL context is marked, so the check knows the shell has made its choice;
// in WebKit it is refused.
function prepare(refuse) {
  const get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    if (/webgl/.test(kind)) {
      document.documentElement.dataset.journeyAsked = ""
      if (refuse) return null
    }
    return get.call(this, kind, ...rest)
  }
}

function graphics() {
  const gl = document.createElement("canvas").getContext("webgl2")
  if (!gl) return "no WebGL2 context"
  const info = gl.getExtension("WEBGL_debug_renderer_info")
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  gl.getExtension("WEBGL_lose_context")?.loseContext()
  return name
}

const COPY = ".journey-main, .site-header, .site-footer, .theme-picker, .journey-devicecheck { visibility: hidden !important }"

async function check(page, engine, route, size, refuse) {
  const errors = []
  page.on("pageerror", (error) => errors.push("page: " + error.message.split("\n")[0].slice(0, 200)))
  page.on("console", (message) => message.type() === "error" && errors.push("console: " + message.text().split("\n")[0].slice(0, 200)))
  const row = { route: "/" + route, size: size.name, status: 0, picture: "?", scene: "?", pixels: "-", scroll: "-", follows: "-", holds: "-", errors }
  const response = await page.goto(base + "/" + route, { waitUntil: "load", timeout: 180000 })
  row.status = response ? response.status() : 0
  // The scene ready (or the film, on a page of the film kit, which asks for no WebGL), or the shell
  // settled on plain HTML (its loader off) once it has asked for WebGL.
  const settled = await page
    .waitForFunction(() => document.querySelector(".journey-stage[data-ready], .journey-film[data-ready]") || ("journeyAsked" in document.documentElement.dataset && document.querySelector('.journey-root[data-renderer="html"] .journey-loader[data-phase="off"]')), null, { timeout: 120000, polling: 250 })
    .then(() => true, () => false)
  row.picture = await page.evaluate(() => document.querySelector(".journey-root")?.dataset.renderer || "none")
  const film = await page.locator(".journey-film[data-ready]").count()
  const up = film || (await page.locator(".journey-stage[data-ready]").count())
  row.scene = film ? "film ready" : up ? "ready" : !settled ? "NOT READY" : row.picture === "html" ? "plain HTML" + (refuse ? " (WebGL refused)" : "") : "NOT READY"
  await page.waitForTimeout(1500)
  const name = `devices-${engine}-${size.name.replace(/ /g, "")}-${route.replace(/[^a-z0-9]+/gi, "-") || "home"}.png`
  await page.screenshot({ path: site.out(name) })
  // A phone lays the whole page out as wide as the widest box on it: whatever stands at the right
  // of the header is then off the screen.
  const wide = await page.evaluate((width) => {
    const across = Math.max(document.documentElement.scrollWidth, window.innerWidth)
    if (across <= width + 1) return ""
    const box = [...document.querySelectorAll("body *")].find((element) => element.getBoundingClientRect().right >= across - 1 && getComputedStyle(element).position !== "fixed")
    return `the page is ${across} px wide in a window of ${width}` + (box ? `, because of ${box.tagName.toLowerCase()}${[...box.classList].map((name) => "." + name).join("")}` : "")
  }, size.viewport.width)
  if (wide) errors.push(wide)
  const sharp = site.sharp
  const pixels = async () => sharp(await page.screenshot()).resize(160, 100, { fit: "fill" }).removeAlpha().raw().toBuffer()
  const differ = (one, other) => one.reduce((sum, value, index) => sum + Math.abs(value - other[index]), 0) / one.length
  // Scroll a little way: by the wheel on a desktop, by script on a touch screen.
  const scroll = async () => {
    for (let step = 0; step < 12; step++) {
      if (size.touch) await page.evaluate(() => window.scrollBy({ top: 60, behavior: "instant" }))
      else await page.mouse.wheel(0, 60)
      await page.waitForTimeout(60)
    }
    await page.waitForTimeout(800)
    return page.evaluate(() => window.scrollY)
  }
  if (!up) {
    if (row.picture === "html") {
      const copy = await page.locator("main h1").first().isVisible().catch(() => false)
      const canvas = await page.locator(".journey-stage canvas").count()
      row.pixels = copy && !canvas ? "copy shows" : "NO COPY"
      row.scroll = (await scroll()) > 0 ? "ok" : "STUCK"
    }
    return row
  }
  await page.addStyleTag({ content: COPY })
  await page.mouse.move(size.viewport.width / 2, size.viewport.height / 2)
  // Not blank: the canvas changes the picture (a transparent one would leave the page's own
  // background, which varies too), and what it shows varies (a cleared one is one colour).
  const shot = await page.screenshot()
  const hide = await page.addStyleTag({ content: ".journey-stage, .journey-film { visibility: hidden !important }" })
  const bare = await sharp(await page.screenshot()).resize(160, 100, { fit: "fill" }).removeAlpha().raw().toBuffer()
  await hide.evaluate((element) => element.remove())
  const stats = await sharp(shot).stats()
  const varies = Math.max(...stats.channels.slice(0, 3).map((channel) => channel.stdev)) > 3
  row.pixels = !varies ? "BLANK" : differ(await sharp(shot).resize(160, 100, { fit: "fill" }).removeAlpha().raw().toBuffer(), bare) > 2 ? "vary" : "NOT DRAWN"
  row.scroll = (await scroll()) > 0 ? "ok" : "STUCK"
  // Reduced motion, switched on live: the scene cuts to the beat in view and holds there.
  await page.emulateMedia({ reducedMotion: "reduce" })
  const beats = page.locator("[data-journey-beat]")
  const count = await beats.count()
  if (count < 2) {
    row.follows = row.holds = "n/a (one beat)"
    return row
  }
  const jump = (beat, part) =>
    beat.evaluate((element, fraction) => {
      const rect = element.getBoundingClientRect()
      const line = rect.top + window.scrollY + fraction * rect.height
      const start = parseFloat(getComputedStyle(document.querySelector(".journey-main")).getPropertyValue("--journey-start")) || 0.5
      window.scrollTo({ top: line <= (1 + start) * innerHeight ? line / (1 + start) : line - start * innerHeight, behavior: "instant" })
    }, part)
  // A picture once two in a row agree: a cut drawn in software takes a moment.
  const steady = async () => {
    let last = await pixels()
    for (let tries = 0; tries < 8; tries++) {
      await page.waitForTimeout(500)
      const now = await pixels()
      if (differ(last, now) < 0.5) return now
      last = now
    }
    return null
  }
  await jump(beats.first(), 0)
  const opening = await steady()
  await jump(beats.nth(Math.min(2, count - 1)), 0.5)
  const later = await steady()
  row.follows = opening && later ? (differ(opening, later) > 2 ? "ok" : "NO CUT") : "-"
  row.holds = opening && later ? "ok" : "MOVES"
  await page.emulateMedia({ reducedMotion: "no-preference" })
  return row
}

;(async () => {
  const pw = site.playwright
  const rows = []
  const proof = []
  for (const engine of ENGINES) {
    if (!LAUNCH[engine]) throw new Error(`no engine called ${engine}: chromium, firefox, webkit`)
    const server = await pw[engine].launchServer({ headless: true, ...LAUNCH[engine] }).catch((error) => {
      rows.push({ engine, route: "-", size: "-", status: 0, picture: "-", scene: "DID NOT START", pixels: "-", scroll: "-", follows: "-", holds: "-", errors: [error.message.split("\n")[0]] })
      return null
    })
    if (!server) continue
    const browser = await pw[engine].connect(server.wsEndpoint())
    const refuse = engine === "webkit"
    let seen = ""
    const loaded = new Set()
    let looked = ""
    for (const size of SIZES) {
      for (const route of ROUTES) {
        const context = await browser.newContext({
          viewport: size.viewport,
          deviceScaleFactor: size.deviceScaleFactor,
          hasTouch: size.touch,
          ...(size.touch && engine !== "firefox" ? { isMobile: true } : {}), // Firefox has no mobile mode
          reducedMotion: "no-preference",
        })
        await context.addInitScript(prepare, refuse)
        const page = await context.newPage()
        const row = await check(page, engine, route, size, refuse).catch((error) => ({ route: "/" + route, size: size.name, status: 0, picture: "?", scene: "FAILED", pixels: "-", scroll: "-", follows: "-", holds: "-", errors: ["check: " + error.message.split("\n")[0]] }))
        rows.push({ engine, ...row })
        console.error(`${engine} ${size.name} /${route}: ${row.scene}`)
        if (!seen) seen = await page.evaluate(graphics).catch(() => "?")
        const found = drivers(server.process().pid)
        if (Array.isArray(found)) found.forEach((name) => loaded.add(name))
        else looked = found
        await context.close()
      }
    }
    const named = [...loaded].map((name) => `${name}.dll (${DRIVERS[name]})`).join(", ")
    proof.push(`${engine} ${browser.version()}: the page is given "${seen}"; drivers loaded while its pages were open: ${looked || named || "none"}`)
    await browser.close()
    await server.close()
  }

  const columns = [["engine", 8], ["size", 9], ["page", 12], ["status", 6], ["picture", 7], ["scene", 26], ["pixels", 10], ["scroll", 6], ["ride follows", 14], ["reduced holds", 14], ["errors", 6]]
  const cells = (row) => [row.engine, row.size, row.route, row.status, row.picture, row.scene, row.pixels, row.scroll, row.follows, row.holds, row.errors.length]
  console.log(columns.map(([name, width]) => name.padEnd(width)).join(" "))
  let bad = 0
  for (const row of rows) {
    const failed = /NOT|BLANK|STUCK|NO |MOVES|FAILED|DID NOT/.test(cells(row).join(" ")) || row.errors.length || row.status >= 400 || !row.status
    if (failed) bad++
    console.log(cells(row).map((cell, index) => String(cell).padEnd(columns[index][1])).join(" ") + (failed ? "  <" : ""))
  }
  console.log(`\n${rows.length} checks, ${bad} not as expected (marked <). Pictures of each first screen: .journey-check/devices-*.png`)
  const errors = rows.flatMap((row) => row.errors.map((error) => `${row.engine} ${row.size} ${row.route}: ${error}`))
  if (errors.length) console.log("\n" + [...new Set(errors)].join("\n"))
  console.log("\nKept off the graphics card:\n  " + proof.join("\n  "))
  console.log("\nNot checked here: Safari on a Mac or an iPhone, Chrome on Android, a real finger, a real phone's graphics. Use ?devicecheck on the devices themselves (references/devices.md).")
  if (bad) process.exitCode = 1
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
