// Starting to move again after a stop: how the first frames come, when the scene had been resting
// at sixty pictures a second, at thirty, or had not rested at all. And a smoke check of the rates.
//   node resume.cjs [--base http://localhost:3000] [--luid <adapter luid>] [--size 1920x1080] [--dpr 1] [--rounds 4] [--bar text]
// --bar  words of a trial switch on the page (a pattern): warn when they are there, as such a bar
//        can change what is drawn
const { chromium } = require("./site.cjs")
const args = {}
for (let index = 2; index < process.argv.length; index++) {
  const word = process.argv[index]
  if (!word.startsWith("--")) continue
  const next = process.argv[index + 1]
  args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
}
const base = args.base || "http://localhost:3000"
const [width, height] = (args.size || "1920x1080").split("x").map(Number)
const rounds = Number(args.rounds || 4)
;(async () => {
  const flags = ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--hide-scrollbars"]
  if (args.luid) flags.push("--use-adapter-luid=" + args.luid)
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: flags })
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(args.dpr || 1) })
  const errors = []
  page.on("pageerror", (error) => errors.push("PAGE " + error.message.slice(0, 200)))
  page.on("console", (message) => { if (message.type() === "error") errors.push("CONSOLE " + message.text().slice(0, 200)) })
  await page.addInitScript(() => {
    window.__pictures = 0
    const proto = WebGL2RenderingContext.prototype
    let target = null
    const bind = proto.bindFramebuffer
    proto.bindFramebuffer = function (where, buffer) { if (where !== 0x8ca8) target = buffer; return bind.call(this, where, buffer) }
    const clear = proto.clear
    proto.clear = function (mask) { if (!target && this.canvas?.closest?.(".journey-stage")) window.__pictures++; return clear.call(this, mask) }
    // Scrolls a little on every frame for `ms`, and says when each frame came and how many
    // pictures had been drawn by then.
    window.__scroll = (ms, way) => new Promise((resolve) => {
      const stamps = []
      const start = performance.now()
      const step = (now) => {
        stamps.push([now, window.__pictures])
        window.scrollBy(0, way * 3)
        if (performance.now() - start < ms) requestAnimationFrame(step)
        else resolve(stamps)
      }
      requestAnimationFrame(step)
    })
  })
  await page.goto(base + "/" + (args.route || ""), { waitUntil: "load", timeout: 180000 })
  await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 })
  await page.waitForTimeout(4000)
  await page.mouse.move(width / 2, height / 2)
  await page.evaluate(() => window.scrollTo({ top: 200, behavior: "instant" }))
  const rate = async (ms) => {
    const before = await page.evaluate(() => [window.__pictures, performance.now()])
    await page.waitForTimeout(ms)
    const after = await page.evaluate(() => [window.__pictures, performance.now()])
    return (((after[0] - before[0]) * 1000) / (after[1] - before[1])).toFixed(0)
  }
  // The rates at rest.
  await page.waitForTimeout(4000)
  const early = await rate(1500)
  await page.waitForTimeout(7000)
  const late = await rate(1500)
  const bar = typeof args.bar === "string" && (await page.evaluate((words) => new RegExp(words).test(document.body.innerText), args.bar))
  console.log(`at rest: ${early} pictures a second 4 s after stopping, ${late} after 12.5 s${bar ? "  TRIAL BAR PRESENT" : ""}`)

  const tell = (stamps) => {
    const gaps = stamps.slice(1).map((stamp, index) => stamp[0] - stamps[index][0])
    const sorted = [...gaps].sort((a, b) => a - b)
    const usual = sorted[Math.floor(sorted.length / 2)]
    const first = gaps.slice(0, 12)
    return { usual, worstFirst: Math.max(...first), slowFirst: first.filter((gap) => gap > usual * 1.6).length, worstAll: Math.max(...gaps), slowAll: gaps.filter((gap) => gap > usual * 1.6).length, frames: gaps.length, drawn: stamps[stamps.length - 1][1] - stamps[0][1] }
  }
  const sums = {}
  let way = 1
  for (let round = 0; round < rounds; round++) {
    for (const [name, wait] of [["no rest", 150], ["rested at 60", 5000], ["rested at 30", 13500]]) {
      await page.waitForTimeout(wait)
      const told = tell(await page.evaluate(([ms, direction]) => window.__scroll(ms, direction), [700, way]))
      way = -way
      const sum = (sums[name] ??= { usual: 0, worstFirst: 0, slowFirst: 0, worstAll: 0, slowAll: 0, frames: 0, n: 0 })
      for (const key of ["usual", "worstFirst", "slowFirst", "worstAll", "slowAll", "frames"]) sum[key] += told[key]
      sum.n++
    }
  }
  console.log("starting to scroll again, over 0.7 s (mean of " + rounds + " goes): usual gap between frames; longest of the first 12; how many of the first 12 ran long; longest of all; how many ran long in all; frames")
  for (const [name, sum] of Object.entries(sums)) console.log(name.padEnd(14), `${(sum.usual / sum.n).toFixed(1)} ms   ${(sum.worstFirst / sum.n).toFixed(1)} ms   ${(sum.slowFirst / sum.n).toFixed(1)}   ${(sum.worstAll / sum.n).toFixed(1)} ms   ${(sum.slowAll / sum.n).toFixed(1)}   ${(sum.frames / sum.n).toFixed(0)}`)
  console.log(errors.length ? [...new Set(errors)].join("\n") : "no page or console errors")
  await browser.close()
})().catch((error) => { console.error(error); process.exit(1) })
