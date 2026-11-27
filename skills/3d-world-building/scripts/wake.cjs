// Coming back to the page after the display has slept: does the scene play again? What a sleep
// can do to a page is tried one thing at a time: the graphics context lost and given back, the
// page frozen for a while, the window left out of focus until the scene holds still.
//   node wake.cjs [base] [which: lost,frozen,held]
const { chromium } = require("./site.cjs")
const { sharp } = require("./site.cjs")
const base = process.argv[2] || "http://localhost:3007"
const which = (process.argv[3] || "lost,frozen,held").split(",")
;(async () => {
  for (const test of which) {
    const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--hide-scrollbars"] })
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
    const errors = []
    const notes = []
    page.on("pageerror", (error) => errors.push("PAGE " + error.message.slice(0, 160)))
    page.on("console", (message) => {
      if (message.type() === "error") errors.push("CONSOLE " + message.text().slice(0, 160))
      if (/Context (Lost|Restored)/.test(message.text())) notes.push(message.text())
    })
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
    await page.waitForTimeout(4000)
    const scene = async () => (await sharp(await page.locator(".journey-stage canvas").screenshot()).resize(64, 36, { fit: "fill" }).raw().toBuffer())
    const differ = (a, b) => { let sum = 0; for (let index = 0; index < a.length; index++) sum += Math.abs(a[index] - b[index]); return +(sum / a.length).toFixed(1) }
    // Scrolls down the page for a second and says how many pictures were drawn and how far the
    // scene's picture changed (0 is not at all).
    const ride = async () => {
      const before = await scene()
      const start = await page.evaluate(() => window.__pictures)
      for (let step = 0; step < 25; step++) { await page.mouse.wheel(0, 60); await page.waitForTimeout(40) }
      await page.waitForTimeout(1500)
      const drawn = (await page.evaluate(() => window.__pictures)) - start
      return `${drawn} pictures drawn, the scene's picture changed by ${differ(before, await scene())}`
    }
    console.log(`== ${test}`)
    console.log("before:                ", await ride())
    if (test === "lost") {
      await page.evaluate(() => {
        const gl = document.querySelector(".journey-stage canvas").getContext("webgl2")
        const ext = gl.getExtension("WEBGL_lose_context")
        ext.loseContext()
        setTimeout(() => ext.restoreContext(), 2000)
      })
      await page.waitForTimeout(1000)
      console.log("while it is lost:      ", await ride())
      await page.waitForTimeout(4000)
      console.log("after it is given back:", await ride())
      console.log("and again:             ", await ride())
    }
    if (test === "frozen") {
      const session = await page.context().newCDPSession(page)
      await session.send("Page.setWebLifecycleState", { state: "frozen" })
      await page.waitForTimeout(20000)
      await session.send("Page.setWebLifecycleState", { state: "active" })
      await page.waitForTimeout(1000)
      console.log("after 20 s frozen:     ", await ride())
    }
    if (test === "held") {
      await page.evaluate(() => window.dispatchEvent(new Event("blur")))
      await page.waitForTimeout(190000)
      const start = await page.evaluate(() => window.__pictures)
      await page.waitForTimeout(3000)
      console.log("out of focus 190 s:     ", (await page.evaluate(() => window.__pictures)) - start, "pictures in 3 s (it holds still)")
      await page.mouse.click(640, 500)
      await page.waitForTimeout(300)
      console.log("after a click and scroll:", await ride())
    }
    if (notes.length) console.log("three said:", notes.join(" | "))
    console.log(errors.length ? [...new Set(errors)].slice(0, 6).join("\n") : "no page or console errors")
    await browser.close()
  }
})().catch((error) => { console.error(error); process.exit(1) })
