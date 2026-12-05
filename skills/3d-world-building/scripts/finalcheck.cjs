// The finished build, as a visitor gets it: every page comes up with its scene ready and no page
// or console error, the scene is drawn at rest and on the move, and a picture of each page's
// first screen is left in .journey-check/ to look at. Run it before a push, and against the live
// address after one.
//   node finalcheck.cjs [base] [adapter luid]
const site = require("./site.cjs")
const { chromium } = site
const base = (process.argv[2] || "http://localhost:3000").replace(/[/]$/, "")
const ALL = site.routes("")
;(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--hide-scrollbars", ...(process.argv[3] ? ["--use-adapter-luid=" + process.argv[3]] : [])] })
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })
  const errors = []
  page.on("pageerror", (error) => errors.push("PAGE " + error.message.slice(0, 200)))
  page.on("console", (message) => { if (message.type() === "error") errors.push("CONSOLE " + message.text().slice(0, 200)) })
  // The scene's own pictures: a clear of the canvas itself, not of a texture it draws into.
  await page.addInitScript(() => {
    window.__pictures = 0
    const proto = WebGL2RenderingContext.prototype
    let target = null
    const bind = proto.bindFramebuffer
    proto.bindFramebuffer = function (where, buffer) { if (where !== 0x8ca8) target = buffer; return bind.call(this, where, buffer) }
    const clear = proto.clear
    proto.clear = function (mask) { if (!target && this.canvas?.closest?.(".journey-stage")) window.__pictures++; return clear.call(this, mask) }
    // A film page (the film kit) draws its frames on a 2D canvas, and only when the frame changes.
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (...args) { if (this.canvas?.closest?.(".journey-film")) window.__pictures++; return draw.apply(this, args) }
  })
  const rate = async (ms) => {
    const before = await page.evaluate(() => window.__pictures)
    await page.waitForTimeout(ms)
    return Math.round(((await page.evaluate(() => window.__pictures)) - before) / (ms / 1000))
  }
  // Whether three.js came down for the page: a page of films alone should fetch none of it.
  let three = false
  let reading = []
  page.on("response", (response) => {
    if (response.request().resourceType() !== "script") return
    reading.push(response.text().then((text) => { if (text.includes("WebGLRenderer")) three = true }, () => {}))
  })
  let bad = 0
  for (const route of ALL) {
    const name = "/" + route
    three = false
    reading = []
    const response = await page.goto(base + name, { waitUntil: "load", timeout: 180000 })
    const up = await page.waitForSelector(".journey-stage[data-ready], .journey-film[data-ready]", { timeout: 60000 }).then(() => true, () => false)
    // A film holds still at rest: it draws a frame only when the frame changes.
    const film = await page.evaluate(() => Boolean(document.querySelector(".journey-film")))
    await page.waitForTimeout(3500)
    const rest = up ? await rate(1500) : 0
    const moving = (async () => { for (let step = 0; step < 24; step++) { await page.mouse.wheel(0, 40); await page.waitForTimeout(40) } })()
    await page.waitForTimeout(250)
    const ride = up ? await rate(700) : 0
    await moving
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
    await page.waitForTimeout(1500)
    await page.screenshot({ path: site.out("final-" + (route.replace(/[^a-z0-9]+/gi, "-") || "home") + ".png") })
    const status = response ? response.status() : 0
    const ok = up && status < 400 && (rest > 0 || film) && ride > 0
    if (!ok) bad++
    await Promise.all(reading)
    console.log(name.padEnd(30), ok ? "ok  " : "BAD ", `status ${status}, ${film ? "film" : "scene"} ${up ? "ready" : "NOT READY"}${film ? `, three.js ${three ? "fetched" : "not fetched"}` : ""}, ${rest} pictures a second at rest, ${ride} on the move`)
  }
  console.log(`${ALL.length} pages, ${bad} not as expected`)
  console.log(errors.length ? [...new Set(errors)].join("\n") : "no page or console errors")
  await browser.close()
  if (bad || errors.length) process.exitCode = 1
})().catch((error) => { console.error(error); process.exit(1) })
