// Sixty pictures a second on the move: are they evenly spaced, how soon does the first one come
// after the page starts to scroll, and what does the scene rest at before and after.
//   node pace60.cjs [--base http://localhost:3007] [--luid <adapter luid>] [--size 2560x1440] [--dpr 1.5]
const { chromium } = require("./site.cjs")
const args = {}
for (let index = 2; index < process.argv.length; index++) {
  const word = process.argv[index]
  if (!word.startsWith("--")) continue
  const next = process.argv[index + 1]
  args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
}
const base = args.base || "http://localhost:3007"
const [width, height] = (args.size || "1920x1080").split("x").map(Number)
;(async () => {
  const flags = ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--hide-scrollbars"]
  if (args.luid) flags.push("--use-adapter-luid=" + args.luid)
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: flags })
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(args.dpr || 1) })
  const errors = []
  page.on("pageerror", (error) => errors.push("PAGE " + error.message.slice(0, 200)))
  page.on("console", (message) => { if (message.type() === "error") errors.push("CONSOLE " + message.text().slice(0, 200)) })
  await page.addInitScript(() => {
    window.__drawn = []
    const proto = WebGL2RenderingContext.prototype
    let target = null
    const bind = proto.bindFramebuffer
    proto.bindFramebuffer = function (where, buffer) { if (where !== 0x8ca8) target = buffer; return bind.call(this, where, buffer) }
    const clear = proto.clear
    proto.clear = function (mask) { if (!target && this.canvas?.closest?.(".journey-stage")) window.__drawn.push(performance.now()); return clear.call(this, mask) }
    // Scrolls a little on every frame the display shows, for `ms`: when it began, how many frames
    // the display showed, and when each picture of the scene was drawn.
    window.__ride = (ms, way) => new Promise((resolve) => {
      let frames = 0
      const began = performance.now()
      window.__drawn = []
      const step = () => {
        frames++
        window.scrollBy(0, way * 2)
        if (performance.now() - began < ms) requestAnimationFrame(step)
        else resolve({ began, frames, drawn: window.__drawn.slice() })
      }
      window.scrollBy(0, way * 2)
      requestAnimationFrame(step)
    })
  })
  await page.goto(base + "/" + (args.route || ""), { waitUntil: "load", timeout: 180000 })
  await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 })
  await page.waitForTimeout(4000)
  await page.evaluate(() => window.scrollTo({ top: 300, behavior: "instant" }))
  const rows = []
  let way = 1
  for (const [name, wait] of [["rested 5 s (at 60)", 5000], ["rested 13 s (at 30)", 13500], ["rested 5 s (at 60)", 5000], ["rested 13 s (at 30)", 13500], ["no rest", 300]]) {
    await page.waitForTimeout(wait)
    const ride = await page.evaluate(([ms, direction]) => window.__ride(ms, direction), [3000, way])
    way = -way
    const gaps = ride.drawn.slice(1).map((at, index) => at - ride.drawn[index])
    const steady = gaps.slice(3)
    const sorted = [...steady].sort((a, b) => a - b)
    const usual = sorted[Math.floor(sorted.length / 2)]
    rows.push({
      name,
      display: Math.round(ride.frames / 3),
      scene: Math.round(ride.drawn.length / 3),
      first: (ride.drawn[0] - ride.began).toFixed(1),
      usual: usual.toFixed(2),
      spread: `${sorted[0].toFixed(1)} to ${sorted[sorted.length - 1].toFixed(1)}`,
      off: steady.filter((gap) => Math.abs(gap - usual) > usual * 0.25).length,
      of: steady.length,
    })
  }
  console.log("scrolling for 3 s: frames the display showed a second | scene pictures a second | first picture after the scroll began | usual gap between pictures | shortest to longest | gaps more than a quarter off")
  for (const row of rows) console.log(row.name.padEnd(20), `${row.display}/s | ${row.scene}/s | ${row.first} ms | ${row.usual} ms | ${row.spread} ms | ${row.off} of ${row.of}`)
  console.log(errors.length ? [...new Set(errors)].join("\n") : "no page or console errors")
  await browser.close()
})().catch((error) => { console.error(error); process.exit(1) })
