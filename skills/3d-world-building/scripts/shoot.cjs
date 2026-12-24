// Capture a ride page at chosen points on its journey, in a browser of this process's own, and
// tile the frames into contact sheets. Several of these can run at once.
//
//   node <skill>/scripts/shoot.cjs --route about --tag about --out <dir> \
//     --points "intro:0,intro:0.6,more:0.3,more:0.8" [--size 1440x900] [--wait 2300]
//     [--settle 8000] [--port 3000 | --base https://example.com] [--script file.cjs] [--full] [--reduced] [--scene-only]
//     [--stops] [--query "theme=chalk"]
//   node <skill>/scripts/shoot.cjs --route about --poster public/posters/about.jpg [--port 3000]
//
// --points  beat:fraction pairs. The page is scrolled so that point of the beat is at the middle
//           of the window (the top of the page for the very first screen), then given --wait ms.
//           "all" takes every beat at 0.15, 0.5 and 0.85.
// --stops   as a visitor with a wheel: one notch at a time down the page, a picture wherever it
//           comes to rest (<tag>-stop-<n>-<beat>.jpg). On a page with section stops (`stops: true`)
//           these are the stops themselves; --points pictures scroll positions, which are not.
// --query   a query string for the page, such as a palette ("theme=chalk").
// --script  a module exporting async (page, { shot, scrollTo, out, tag }) => {} run after the
//           points, for clicks, hovers and anything else. shot(name) saves <tag>-<name>.jpg.
// --full    also save each frame as a full-size PNG-quality JPEG (q92) next to the sheet frames.
// --clean   hide the tools that are not the site: the palette picker and the dev server's badge
//           (for pictures to show; a production server, `next start`, has no badge at all).
// --scene-only  capture the world without page copy or controls, keeping the scroll geometry.
// --poster  one picture and nothing else: the page's opening view, the world alone, written to the
//           file named. It is the still a journey's `poster` shows where WebGL cannot run.
// Prints { frames, sheets, errors }. A missing frame or browser error sets a failing exit code.
const fs = require("fs")
const path = require("path")
const site = require("./site.cjs")
const { chromium } = site

const args = {}
for (let index = 2; index < process.argv.length; index++) {
  const word = process.argv[index]
  if (!word.startsWith("--")) continue
  const next = process.argv[index + 1]
  args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
}
// Git Bash rewrites an argument that starts with a slash into a Windows path: undo that, and take
// the route without its leading slash too ("about").
const route = "/" + String(!args.route || args.route === true || args.route === "home" ? "" : args.route).replace(/\\/g, "/").replace(/^\/+/, "")
const tag = args.tag || "shot"
const out = path.resolve(args.out || require("./site.cjs").out("shots"))
const [width, height] = (args.size || "1440x900").split("x").map(Number)
const wait = Number(args.wait || 2300)
const settle = Number(args.settle || 8000)
const origin = typeof args.base === "string" ? args.base.replace(/\/$/, "") : `http://localhost:${args.port || 3000}`
const poster = typeof args.poster === "string" ? path.resolve(args.poster) : null

async function main() {
  fs.mkdirSync(out, { recursive: true })
  const flags = ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--enable-webgl", "--hide-scrollbars"]
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: flags })
    .catch(() => chromium.launch({ headless: true, args: flags }))
  const errors = []
  const frames = []
  try {
    await capture(browser, frames, errors)
  } catch (error) {
    errors.push(error.message)
  } finally {
    await browser.close()
  }
  if (!frames.length) errors.push("No frames captured")
  const sheets = poster ? [] : await makeSheets(frames)
  console.log(JSON.stringify({ frames: frames.length, sheets, errors: [...new Set(errors)].slice(0, 12) }, null, 1))
  if (errors.length) process.exitCode = 1
}

async function capture(browser, frames, errors) {
  // --reduced asks for reduced motion, as a visitor's system setting would.
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: args.reduced ? "reduce" : "no-preference" })
  page.on("pageerror", (error) => errors.push("PAGE " + error.message.slice(0, 300)))
  page.on("console", (message) => { if (message.type() === "error") errors.push("CONSOLE " + message.text().slice(0, 300)) })
  const query = typeof args.query === "string" ? "?" + args.query.replace(/^\?/, "") : ""
  const response = await page.goto(origin + route + query, { waitUntil: "load", timeout: 180000 })
  if (!response || response.status() >= 400) errors.push("STATUS " + (response && response.status()))
  // A picture is of a scroll position, not of where a page with section stops would come to rest
  // (--stops is for that, and leaves the page's own snapping alone).
  if (!args.stops) await page.addStyleTag({ content: "html { scroll-snap-type: none !important; }" })
  if (args["scene-only"] || poster) {
    await page.locator(".journey-stage[data-ready] canvas").waitFor({ state: "visible" })
    await page.addStyleTag({ content: ".journey-main, .site-header, .site-footer, .theme-picker, .demo-bar, nextjs-portal { visibility: hidden !important; }" })
  } else if (args.clean) {
    await page.addStyleTag({ content: ".theme-picker, nextjs-portal { display: none !important; }" })
  }
  await page.waitForTimeout(settle)
  await page.mouse.move(width / 2, height - 30)
  if (poster) {
    fs.mkdirSync(path.dirname(poster), { recursive: true })
    await page.screenshot({ path: poster, type: "jpeg", quality: 82 })
    frames.push(poster)
    return
  }

  const shot = async (name) => {
    const file = path.join(out, `${tag}-${name}.jpg`)
    await page.screenshot({ path: file, type: "jpeg", quality: args.full ? 92 : 72 })
    frames.push(file)
    // Each sheet is written as it fills, so a long run that is cut short leaves what it took.
    if (frames.length % 12 === 0) await makeSheets(frames, frames.length - 12)
    return file
  }
  const scrollTo = async (key, fraction) => {
    const y = await page.evaluate(([beatKey, f, vh]) => {
      const section = [...document.querySelectorAll("[data-journey-beat]")].find((item) => item.dataset.journeyBeat === beatKey)
      if (!section) return -1
      const rect = section.getBoundingClientRect()
      // Invert JourneyPage's reading line, which moves from the top to its place in the window
      // (--journey-start, journey.css) during the first viewport of scrolling.
      const line = rect.top + scrollY + f * rect.height
      const start = parseFloat(getComputedStyle(document.querySelector(".journey-main")).getPropertyValue("--journey-start")) || 0.5
      return Math.max(0, line <= (1 + start) * vh ? line / (1 + start) : line - start * vh)
    }, [key, fraction, height])
    if (y < 0) {
      errors.push("NO BEAT " + key)
      return false
    }
    await page.evaluate((value) => window.scrollTo(0, value), y)
    await page.waitForTimeout(wait)
    return true
  }

  let points = []
  if (args.points === "all") {
    const keys = await page.evaluate(() => [...document.querySelectorAll("[data-journey-beat]")].map((section) => section.dataset.journeyBeat))
    points = keys.flatMap((key) => [0.15, 0.5, 0.85].map((fraction) => [key, fraction]))
  } else if (typeof args.points === "string") {
    points = args.points.split(",").map((pair) => pair.trim()).filter(Boolean).map((pair) => {
      const at = pair.lastIndexOf(":")
      const fraction = Number(pair.slice(at + 1))
      if (at <= 0 || at === pair.length - 1 || !Number.isFinite(fraction) || fraction < 0 || fraction > 1) {
        throw new Error("Invalid capture point: " + pair)
      }
      return [pair.slice(0, at), fraction]
    })
  }
  for (const [key, fraction] of points) {
    if (await scrollTo(key, fraction)) await shot(`${key}-${Math.round(fraction * 100)}`)
  }
  if (args.stops) {
    // Where the page is, once it has stopped moving: the same place for half a second.
    const rest = async () => {
      let last = -1
      for (let same = 0, tries = 0; same < 5 && tries < 80; tries++) {
        await page.waitForTimeout(100)
        const y = await page.evaluate(() => Math.round(scrollY))
        same = y === last ? same + 1 : 0
        last = y
      }
      return last
    }
    const beat = () => page.evaluate(() => {
      const start = parseFloat(getComputedStyle(document.querySelector(".journey-main")).getPropertyValue("--journey-start")) || 0.5
      const line = innerHeight * start * Math.min(1, scrollY / innerHeight)
      const section = [...document.querySelectorAll("[data-journey-beat]")].filter((item) => item.getBoundingClientRect().top <= line + 1).pop()
      return section ? section.dataset.journeyBeat : "top"
    })
    await page.mouse.move(width / 2, height / 2)
    let y = await rest()
    // shortcut: 60 notches at most, enough for any page with stops; a long free-scrolling page is cut off there.
    for (let notch = 0; notch < 60; notch++) {
      await shot(`stop-${String(notch).padStart(2, "0")}-${await beat()}`)
      await page.mouse.wheel(0, 100)
      const next = await rest()
      if (next <= y) break
      y = next
      await page.waitForTimeout(wait)
    }
  }
  if (typeof args.script === "string") await require(path.resolve(args.script))(page, { shot, scrollTo, out, tag, width, height })
}

async function makeSheets(frames, from = 0) {
  const sheets = []
  const [cell, cols] = width < height ? [[260, Math.round((260 * height) / width)], 6] : [[640, Math.round((640 * height) / width)], 4]
  for (let start = from, number = from / 12 + 1; start < frames.length; start += 12, number++) {
    const group = frames.slice(start, start + 12)
    const file = path.join(out, `${tag}-sheet${number}.jpg`)
    const sharp = site.sharp
    const tiles = await Promise.all(group.map(async (frame, index) => ({
      input: await sharp(frame).resize(cell[0], cell[1]).png().toBuffer(),
      left: (index % cols) * cell[0],
      top: Math.floor(index / cols) * cell[1],
    })))
    const create = { width: Math.min(cols, group.length) * cell[0], height: Math.ceil(group.length / cols) * cell[1], channels: 3, background: "#000" }
    await sharp({ create }).composite(tiles).jpeg({ quality: 86 }).toFile(file)
    sheets.push(file)
  }
  return sheets
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
