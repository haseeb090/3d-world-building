// Check the generated site's HTML fallback, its reduced-motion ride, and that the scene comes back
// after the browser has taken the graphics card away for a moment. In Chrome.
// Run from the generated project: node <skill>/scripts/accesscheck.cjs [base]
const assert = require("node:assert/strict")
const site = require("./site.cjs")
const base = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "") + "/"
const viewports = [{ width: 1040, height: 820 }, { width: 390, height: 844 }]

// The scene, or on a film page the film, once it has its first picture.
const STAGE = ":is(.journey-stage, .journey-film)"
const READY = STAGE + "[data-ready]"

// A cover can hide an element that still has a bounding box and receives clicks. Removing
// its ink must change the screenshot if a visitor could actually see it.
async function painted(page, selector) {
  const element = page.locator(selector).first()
  // (Not every opening has a button under its words.)
  if (selector.startsWith(".journey-actions") && !(await element.count())) return
  const rect = await element.boundingBox()
  assert.ok(rect && rect.width && rect.height, selector + " has a visible box")
  const visible = await page.screenshot({ clip: rect })
  const hidden = await page.screenshot({ clip: rect, style: selector + " { visibility: hidden !important }" })
  assert.ok(!visible.equals(hidden), selector + " is painted above the backdrop")
}

// The first visible link from the hero, else the header, to another of the site's pages. A
// hero's first link may be an anchor on this page (a booking form further down).
async function away(page) {
  const home = new URL(base)
  for (const selector of [".journey-actions a", "header nav a"]) {
    for (const link of await page.locator(selector).all()) {
      const to = new URL(await link.evaluate((a) => a.href))
      if (to.origin === home.origin && to.pathname !== home.pathname && await link.isVisible()) return link
    }
  }
  throw new Error("no visible link from the hero or the header to another page of the site")
}

async function warming(browser, viewport) {
  const page = await browser.newPage({ viewport, reducedMotion: "reduce" })
  try {
    // A slow first frame keeps the real loader visible while we examine the first screen.
    await page.addInitScript(() => {
      const schedule = window.requestAnimationFrame.bind(window)
      let released = false
      window.requestAnimationFrame = (callback) => schedule(function wait(time) {
        if (released) callback(time)
        else schedule(wait)
      })
      window.releaseFirstFrame = () => { released = true }
    })
    await page.goto(base)
    await page.locator('.journey-loader[data-phase="wait"]').waitFor()
    await painted(page, "main h1")
    await painted(page, ".journey-actions a")
    await painted(page, "header nav a")
    await page.screenshot({ path: site.out("warming-" + viewport.width + ".png") })
    await page.evaluate(() => window.releaseFirstFrame())
    await page.locator(READY).waitFor()
    console.log("warm-up", viewport.width, "page painted over the loader before the first scene frame")
  } finally {
    await page.close()
  }
}

async function fallback(browser, viewport, failure) {
  const page = await browser.newPage({ viewport, reducedMotion: "reduce", javaScriptEnabled: failure !== "no-js" })
  try {
    if (failure !== "no-js") {
      await page.addInitScript((mode) => {
        const get = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
          if (kind.startsWith("webgl") && (mode === "no-gl" || this.closest(".journey-stage"))) {
            document.documentElement.dataset.contextRefused = ""
            return null
          }
          return get.call(this, kind, ...options)
        }
      }, failure)
    }
    const response = await page.goto(base)
    assert.equal(response.status(), 200)
    if (failure === "renderer-failure") {
      await page.locator(".journey-film, html[data-context-refused]").first().waitFor({ state: "attached" })
      // (A page of film has no renderer to fail.)
      if (await page.locator(".journey-film").count()) return
    }
    if (failure !== "no-js") await page.locator("html[data-context-refused]").waitFor({ state: "attached" })
    await page.locator('.journey-root[data-renderer="html"] .journey-loader[data-phase="off"]').waitFor({ state: "attached" })
    assert.equal(await page.locator(".journey-stage canvas").count(), 0)
    await painted(page, "main h1")
    await painted(page, "header nav a")
    await painted(page, ".journey-actions a")
    await page.screenshot({ path: site.out(failure + "-" + viewport.width + ".png") })
    const link = await away(page)
    const destination = await link.evaluate((a) => a.href)
    await link.click()
    await page.waitForURL(destination)
    await painted(page, "main h1")
    await page.goBack()
    await page.waitForURL(base)
    await painted(page, "main h1")
    console.log(failure, viewport.width, "heading, navigation and link painted; destination and history passed")
  } finally {
    await page.close()
  }
}

async function interruptedCut(page) {
  // (Pages of film have a stage each, and nothing to compile.)
  if (!(await page.locator(".journey-stage").count())) return false
  // Go Back after the renderer hides the home scene, before the next page draws.
  await page.evaluate(() => {
    const home = location.href
    const stage = document.querySelector(".journey-stage")
    const observer = new MutationObserver(() => {
      if (stage.hasAttribute("data-ready") || location.href === home) return
      observer.disconnect()
      document.documentElement.dataset.returnedDuringCut = ""
      history.back()
    })
    observer.observe(stage, { attributes: true, attributeFilter: ["data-ready"] })
  })
  await (await away(page)).click()
  await page.locator("html[data-returned-during-cut]").waitFor({ state: "attached" })
  await page.waitForURL(base)
  await page.locator(".journey-stage[data-ready]").waitFor()
  return true
}

async function reduced(browser, viewport) {
  const page = await browser.newPage({ viewport, reducedMotion: "reduce" })
  try {
    await page.goto(base)
    await page.locator(READY).waitFor()
    if (await interruptedCut(page)) console.log("navigation", viewport.width, "Back during shader warm-up restored the home scene")
    const beats = page.locator("[data-journey-beat]")
    assert.ok(await beats.count() >= 2, "the home ride needs two beats to check a cut")
    const next = beats.nth(Math.min(2, await beats.count() - 1))
    const jump = async (beat, fraction) => {
      await beat.evaluate((element, part) => {
        const rect = element.getBoundingClientRect()
        const line = rect.top + scrollY + part * rect.height
        const start = parseFloat(getComputedStyle(document.querySelector(".journey-main")).getPropertyValue("--journey-start")) || 0.5
        window.scrollTo({ top: line <= (1 + start) * innerHeight ? line / (1 + start) : line - start * innerHeight, behavior: "instant" })
      }, fraction)
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
      // A scan holds the last picture until it has sorted its splats for the new view (the place
      // kit marks <html data-journey-settling> meanwhile).
      await page.waitForFunction(() => !("journeySettling" in document.documentElement.dataset), null, { timeout: 5000 })
    }
    // Keep HTML layout and native scrolling, but compare only the rendered world.
    await page.addStyleTag({ content: ".journey-main, .site-header, .site-footer, .theme-picker {visibility:hidden!important}" })
    const pixels = async () => site.sharp(await page.screenshot()).resize(160, 100, { fit: "fill" }).removeAlpha().raw().toBuffer()
    const same = (one, other) => one.every((value, index) => Math.abs(value - other[index]) <= 2)
    // The same view come to by another way: the light that comes off things may settle a shade apart.
    const alike = (one, other) => {
      const apart = Array.from(one, (value, index) => Math.abs(value - other[index]))
      return apart.reduce((sum, by) => sum + by, 0) / apart.length <= 3 && apart.filter((by) => by > 16).length <= apart.length / 100
    }
    // The picture once it has come to rest, the same for over a second: after a cut the light that
    // comes off things is worked out over the next few pictures.
    const rest = async () => {
      let last = await pixels()
      for (let tries = 0, held = 0; tries < 40; tries++) {
        await page.waitForTimeout(300)
        const now = await pixels()
        held = same(now, last) ? held + 1 : 0
        if (held === 4) return now
        last = now
      }
      throw new assert.AssertionError({ message: "the scene comes to rest after a cut" })
    }
    const home = await rest()
    await jump(next, 0.35)
    const cut = await rest()
    assert.ok(!alike(home, cut), "the new beat has its own composition")
    await page.mouse.move(10, 10)
    await jump(next, 0.65)
    await page.waitForTimeout(650)
    assert.ok(same(cut, await pixels()), "scrolling within the beat, pointer and ambient motion leave the scene fixed")
    await jump(beats.first(), 0)
    assert.ok(alike(home, await rest()), "the reverse cut returns to the opening composition")
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await jump(next, 0.35)
    const moving = await pixels()
    await page.waitForTimeout(450)
    assert.ok(!moving.equals(await pixels()), "full motion resumes on a live preference change")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await jump(next, 0.55)
    const held = await rest()
    await page.waitForTimeout(650)
    assert.ok(same(held, await pixels()), "turning reduced motion back on holds the current section")
    console.log("reduced-motion", viewport.width, "forward and reverse cuts, held pixels, pointer and both live toggles passed")
  } finally {
    await page.close()
  }
}

// The graphics card taken away for a moment and given back, as a phone short of memory does it: the
// scene starts again, and is still there once the page would have given up on a card gone for good.
async function lostCard(browser, viewport) {
  const page = await browser.newPage({ viewport })
  try {
    await page.goto(base)
    await page.locator(READY).waitFor()
    if (!(await page.locator(".journey-stage canvas").count())) return
    await page.evaluate(() => {
      window.__card = document.querySelector(".journey-stage canvas").getContext("webgl2").getExtension("WEBGL_lose_context")
      window.__card.loseContext()
    })
    await page.waitForTimeout(500)
    await page.evaluate(() => window.__card.restoreContext())
    await page.waitForTimeout(6000)
    await page.locator(".journey-stage[data-ready] canvas").waitFor()
    assert.notEqual(await page.locator(".journey-root").getAttribute("data-renderer"), "html", "the scene is back, not the plain page")
    console.log("lost card", viewport.width, "the scene started again and stayed")
  } finally {
    await page.close()
  }
}

async function main() {
  const browser = await site.chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle] })
  try {
    for (const viewport of viewports) {
      await warming(browser, viewport)
      for (const failure of ["no-js", "no-gl", "renderer-failure"]) await fallback(browser, viewport, failure)
      await reduced(browser, viewport)
    }
    await lostCard(browser, viewports[0])
  } finally {
    await browser.close()
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1 })
