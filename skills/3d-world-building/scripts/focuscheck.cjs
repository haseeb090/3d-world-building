// Three things before the pointer and arrow fixes ship: the arrow still bobs, twice and then
// rests; a window that loses the focus is drawn thirty times a second at once and in full again
// when scrolled; and a tab that is hidden is not drawn for at all.
//   node focuscheck.cjs [base]
const { chromium } = require("./site.cjs")
const base = process.argv[2] || "http://localhost:3007"
;(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--hide-scrollbars"] })
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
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
  })
  await page.goto(base + "/", { waitUntil: "load", timeout: 180000 })
  await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 })
  const rate = async (ms) => {
    const before = await page.evaluate(() => [window.__pictures, performance.now()])
    await page.waitForTimeout(ms)
    const after = await page.evaluate(() => [window.__pictures, performance.now()])
    return Math.round(((after[0] - before[0]) * 1000) / (after[1] - before[1]))
  }
  // The arrow: how far down it stands, every 150 ms over one round and a bit.
  const drops = await page.evaluate(() => new Promise((resolve) => {
    const arrow = document.querySelector(".journey-cue svg")
    const seen = []
    const timer = setInterval(() => {
      seen.push(Math.round(new DOMMatrix(getComputedStyle(arrow).transform).m42))
      if (seen.length >= 96) { clearInterval(timer); resolve(seen) }
    }, 150)
  }))
  console.log("arrow, px down every 150 ms:", drops.join(" "))
  // In focus and left alone a few seconds; then the focus goes to another window.
  await page.evaluate(() => window.scrollTo({ top: 300, behavior: "instant" }))
  await page.waitForTimeout(4000)
  console.log("in focus, 4 s after stopping:        ", await rate(1500), "pictures a second")
  await page.evaluate(() => window.dispatchEvent(new Event("blur")))
  await page.waitForTimeout(300)
  console.log("focus gone to another window:        ", await rate(1500), "pictures a second")
  const moving = (async () => { for (let step = 0; step < 25; step++) { await page.mouse.wheel(0, 30); await page.waitForTimeout(40) } })()
  await page.waitForTimeout(250)
  console.log("scrolled while out of focus:         ", await rate(600), "pictures a second")
  await moving
  await page.waitForTimeout(3500)
  console.log("out of focus, 3.5 s after that scroll:", await rate(1500), "pictures a second")
  await page.evaluate(() => window.dispatchEvent(new Event("focus")))
  await page.waitForTimeout(300)
  console.log("focus back:                          ", await rate(1500), "pictures a second")
  // Another tab in front: is this one hidden, and is anything drawn for it?
  const other = await context.newPage()
  await other.goto("data:text/html,<title>other</title>other")
  await other.bringToFront()
  await other.waitForTimeout(1500)
  const hidden = await page.evaluate(() => document.visibilityState)
  const before = await page.evaluate(() => window.__pictures)
  await other.waitForTimeout(4000)
  const after = await page.evaluate(() => window.__pictures)
  console.log(`another tab in front: this page says it is "${hidden}", and ${after - before} pictures were drawn for it in 4 s`)
  await page.bringToFront()
  await page.waitForTimeout(1500)
  console.log("back in front:                       ", await rate(1500), "pictures a second, and the page says it is", await page.evaluate(() => document.visibilityState))
  console.log(errors.length ? [...new Set(errors)].join("\n") : "no page or console errors")
  await browser.close()
})().catch((error) => { console.error(error); process.exit(1) })
