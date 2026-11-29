// How many frames the browser puts on the display each second with the page at rest: the scene's
// own pictures, and whatever else makes it put the page together again (a pointer drawn on a
// canvas, a CSS animation). Counted from the browser's own trace.
//   node present.cjs --base http://localhost:3000 [--luid <adapter luid>] [--size 1600x900] [--beat key]
// --beat  the beat to rest at after the first screen (default: the page's second beat)
const { chromium } = require("./site.cjs")
const args = {}
for (let index = 2; index < process.argv.length; index++) {
  const word = process.argv[index]
  if (!word.startsWith("--")) continue
  const next = process.argv[index + 1]
  args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
}
const base = args.base || "http://localhost:3000"
const [width, height] = (args.size || "1600x900").split("x").map(Number)
;(async () => {
  const flags = ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--hide-scrollbars"]
  if (args.luid) flags.push("--use-adapter-luid=" + args.luid)
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: flags })
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  const errors = []
  page.on("pageerror", (error) => errors.push("PAGE " + error.message.slice(0, 200)))
  await page.addInitScript(() => {
    window.__pictures = 0
    const proto = WebGL2RenderingContext.prototype
    let target = null
    const bind = proto.bindFramebuffer
    proto.bindFramebuffer = function (where, buffer) { if (where !== 0x8ca8) target = buffer; return bind.call(this, where, buffer) }
    const clear = proto.clear
    proto.clear = function (mask) { if (!target && this.canvas?.closest?.(".journey-stage")) window.__pictures++; return clear.call(this, mask) }
  })
  // Frames put on the display over `ms`, and the scene's pictures drawn in the same time.
  const count = async (ms) => {
    const before = await page.evaluate(() => [window.__pictures, performance.now()])
    await browser.startTracing(page, { categories: ["viz", "cc", "gpu", "benchmark"] })
    await page.waitForTimeout(ms)
    const trace = JSON.parse((await browser.stopTracing()).toString())
    const after = await page.evaluate(() => [window.__pictures, performance.now()])
    const events = Array.isArray(trace) ? trace : trace.traceEvents
    const names = {}
    for (const event of events) if (/DrawAndSwap|SwapBuffers|Display::DrawAndSwap/.test(event.name) && (event.ph === "X" || event.ph === "B" || event.ph === "b")) names[event.name] = (names[event.name] || 0) + 1
    const seconds = (after[1] - before[1]) / 1000
    const shown = names["Display::DrawAndSwap"] ?? Math.max(0, ...Object.values(names))
    if (args.names) console.log(JSON.stringify(names))
    return `${(shown / seconds).toFixed(0)} frames shown a second, ${((after[0] - before[0]) / seconds).toFixed(0)} scene pictures`
  }
  const stop = async (key) => {
    if (key) await page.evaluate((beatKey) => {
      const rect = document.querySelector('[data-journey-beat="' + beatKey + '"]').getBoundingClientRect()
      window.scrollTo({ top: rect.top + scrollY + 0.5 * rect.height - 0.5 * innerHeight, behavior: "instant" })
    }, key)
  }
  await page.goto(base + "/", { waitUntil: "load", timeout: 180000 })
  await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 })
  await page.waitForTimeout(6000)
  console.log("first screen, no pointer on the page, 4 s:   ", await count(4000))
  console.log("first screen, no pointer, the next 8.5 s:    ", await count(8500))
  await page.mouse.move(width / 2 - 40, height / 2)
  await page.mouse.move(width / 2, height / 2)
  await page.waitForTimeout(300)
  console.log("first screen, pointer just moved, 0.6 s:     ", await count(600))
  await page.waitForTimeout(1500)
  console.log("first screen, pointer left still, 12.5 s:    ", await count(12500))
  const beat = typeof args.beat === "string" ? args.beat : await page.evaluate(() => document.querySelectorAll("[data-journey-beat]")[1]?.dataset.journeyBeat)
  await stop(beat)
  await page.waitForTimeout(13000)
  console.log(`${beat}, pointer still, at rest 13 s on, 4 s:`.padEnd(46), await count(4000))
  const link = await page.evaluate(() => { const rect = document.querySelector("header a, .site-header a").getBoundingClientRect(); return [rect.left + rect.width / 2, rect.top + rect.height / 2] })
  await page.mouse.move(link[0], link[1])
  await page.waitForTimeout(13000)
  console.log(`${beat}, pointer resting on a link, 4 s:`.padEnd(46), await count(4000))
  console.log(errors.length ? [...new Set(errors)].join("\n") : "no page errors")
  await browser.close()
})().catch((error) => { console.error(error); process.exit(1) })
