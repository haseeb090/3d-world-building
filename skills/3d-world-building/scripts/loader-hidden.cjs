// A page opened in a background tab draws no frames, but its timers still run. Hold every
// animation frame back for a while, as a hidden tab does, then let them go, and report the
// loader's phase throughout: it must end "off", not come back up.
//
//   node <skill>/scripts/loader-hidden.cjs [route] [--port 3000] [--hold 9500]
const { chromium } = require("./site.cjs")

const args = process.argv.slice(2)
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback)
// The route is given without its leading slash (Git Bash turns one into a Windows path): "about",
// or "home" for the front page.
const named = args[0] && !args[0].startsWith("--") ? args[0] : "home"
const route = "/" + (named === "home" ? "" : named.replace(/^\/+/, ""))
const port = option("--port", 3000)
const hold = Number(option("--hold", 9500))

;(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--enable-webgl"] })
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.addInitScript((ms) => {
    const real = window.requestAnimationFrame.bind(window)
    const cancel = window.cancelAnimationFrame.bind(window)
    const held = new Map()
    let open = false
    let count = 0
    window.requestAnimationFrame = (callback) => {
      if (open) return real(callback)
      held.set(--count, callback)
      return count
    }
    // A held frame can be cancelled, as a real one can.
    window.cancelAnimationFrame = (id) => (id < 0 ? held.delete(id) : cancel(id))
    setTimeout(() => {
      open = true
      const waiting = [...held.values()]
      held.clear()
      waiting.forEach((callback) => real(callback))
    }, ms)
  }, hold)
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message.slice(0, 200)))
  await page.goto(`${option("--origin", "http://localhost:" + port)}${route}`, { waitUntil: "load", timeout: 180000 })
  const seen = await page.evaluate(async (ms) => {
    const out = []
    let last = ""
    const start = performance.now()
    while (performance.now() - start < ms + 9000) {
      const loader = document.querySelector(".journey-loader")
      const now = `${loader?.dataset.phase}|ready=${document.querySelector(".journey-stage")?.hasAttribute("data-ready")}`
      if (now !== last) {
        out.push(`${Math.round(performance.now())}ms ${now}`)
        last = now
      }
      await new Promise((resolve) => setTimeout(resolve, 60))
    }
    return { timeline: out, end: document.querySelector(".journey-loader")?.dataset.phase, opacity: getComputedStyle(document.querySelector(".journey-loader")).opacity }
  }, hold)
  await browser.close()
  console.log(JSON.stringify({ route, hold, ...seen, errors }, null, 1))
  if (seen.end !== "off") process.exitCode = 1
})()
