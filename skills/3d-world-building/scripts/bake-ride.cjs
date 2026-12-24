// Bakes a page's live ride into a film: the 3D scene's picture at evenly spaced points of the
// timeline, from the top of the page to its foot, with the scene's clock pinned so that nothing
// lives on its own between two frames (water, smoke, a flag) and two runs give the same pixels.
// The frames are PNG stills for film-frames.cjs, and optionally a video of them.
//
//   node <skill>/scripts/hook.cjs            (the measuring hook; build and start the site after)
//   node <skill>/scripts/bake-ride.cjs --route home --frames 240 --size 1920x1080 --out bake/home
//     [--video ride.mp4] [--fps 30] [--port 3000 | --base https://example.com]
//   node <skill>/scripts/film-frames.cjs bake/home --out public/film/home --half --portrait 9:16
//   node <skill>/scripts/hook.cjs off        (and build again)
//
// Needs the temporary window.__freeze hook (hook.cjs), as frames.cjs does. Slow on purpose: each
// frame waits until the camera and the light have come to rest at its point of the ride, so the
// spring and the pace the live page keeps do not smear one frame into the next. The numbered stills an
// earlier run left in --out are taken away first.
const { spawnSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const site = require("./site.cjs")

const args = {}
for (let index = 2; index < process.argv.length; index++) {
  const word = process.argv[index]
  if (!word.startsWith("--")) continue
  const next = process.argv[index + 1]
  args[word.slice(2)] = next !== undefined && !next.startsWith("--") ? process.argv[++index] : true
}
const route = String(args.route || "home")
const count = Number(args.frames || 240)
const [width, height] = String(args.size || "1920x1080").split("x").map(Number)
const base = args.base || `http://localhost:${args.port || 3000}`
const out = path.resolve(String(args.out || `bake/${route.replace(/\//g, "-")}`))
const fps = Number(args.fps || 30)
if (!(count >= 2) || !(width > 0 && height > 0)) throw new Error("--frames is 2 or more, --size is WIDTHxHEIGHT")

;(async () => {
  fs.mkdirSync(out, { recursive: true })
  for (const name of fs.readdirSync(out)) if (/^\d{4}\.png$/.test(name)) fs.rmSync(path.join(out, name))
  const browser = await site.chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist", "--enable-gpu", ...site.angle, "--hide-scrollbars"] })
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "no-preference" })
  // The canvas keeps its full size and the full picture, however busy the machine (as frames.cjs).
  await page.addInitScript(site.pictures) // window.__pictures: how many the page has shown
  await page.addInitScript(() => {
    const timer = setInterval(() => {
      if (!window.__three || !window.__pace) return
      window.__three.set({ setDpr() {} })
      Object.defineProperty(window.__pace, "light", { get: () => false, set() {} })
      clearInterval(timer)
    }, 4)
  })
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message.slice(0, 200)))
  await page.goto(base + "/" + (route === "home" ? "" : route), { waitUntil: "load", timeout: 180000 })
  await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 })
  await page.evaluate(() => document.fonts.ready.then(() => true))
  await page.waitForLoadState("networkidle").catch(() => {})
  await page.waitForTimeout(3000)
  if (!(await page.evaluate(() => "__three" in window))) throw new Error("the measuring hook is not in this build: run hook.cjs, build and start the site again")
  // Only the scene shows, and section stops let go of the page.
  await page.evaluate(() => {
    const style = document.createElement("style")
    style.textContent = "html { scroll-snap-type: none !important } body * { visibility: hidden !important } .journey-stage, .journey-stage * { visibility: visible !important }"
    document.head.append(style)
  })
  // The scroll position that puts the ride at t, worked out backwards from JourneyPage's line:
  // line = y + start * h * min(1, y/h), start being --journey-start (journey.css).
  const furthest = await page.evaluate(() => {
    const sections = [...document.querySelectorAll("[data-journey-beat]")]
    const tops = sections.map((section) => section.getBoundingClientRect().top + scrollY)
    const max = document.documentElement.scrollHeight - innerHeight
    const start = parseFloat(getComputedStyle(document.querySelector(".journey-main")).getPropertyValue("--journey-start")) || 0.5
    const line = max + innerHeight * start * Math.min(1, max / innerHeight)
    let index = tops.length - 1
    while (index > 0 && line < tops[index]) index--
    return Math.min(sections.length - 0.001, index + (line - tops[index]) / sections[index].offsetHeight)
  })
  // The scene's clock is pinned (window.__freeze, read by the hook on every picture) and moved on
  // by hand, a tenth of a second for each picture drawn: the ride's spring has the same steps on
  // every run, so two bakes give the same pixels, and the clock only ever goes forward (a clock
  // set back breaks a scene's own motion). A frame is taken once the camera and the light have
  // stopped moving. The world's own life (water, steam) moves on by the time that takes.
  await page.evaluate(() => {
    window.__freeze = 1000
  })
  const settle = () =>
    page.evaluate(
      () =>
        new Promise((resolve) => {
          const three = window.__three
          let seen = window.__pictures
          let last = null
          let calm = 0
          let steps = 0
          const state = () => {
            const values = [...three.camera.matrixWorld.elements, three.camera.fov]
            three.scene.traverse((item) => {
              if (item.isLight) values.push(...item.position.toArray(), item.intensity, ...item.color.toArray())
            })
            return values
          }
          const tick = () => {
            window.dispatchEvent(new Event("resize")) // keeps the scene drawing
            if (window.__pictures !== seen) {
              seen = window.__pictures
              steps += 1
              const now = state()
              calm = last && now.length === last.length && now.every((value, index) => Math.abs(value - last[index]) < 1e-4) ? calm + 1 : 0
              last = now
              if ((calm >= 4 && steps >= 6) || steps > 600) return resolve(steps)
              window.__freeze += 0.1
            }
            requestAnimationFrame(tick)
          }
          requestAnimationFrame(tick)
        })
    )
  for (let frame = 0; frame < count; frame++) {
    const t = (frame / (count - 1)) * furthest
    await page.evaluate((at) => {
      const sections = [...document.querySelectorAll("[data-journey-beat]")]
      const index = Math.min(sections.length - 1, Math.floor(at))
      const section = sections[index]
      const line = section.getBoundingClientRect().top + scrollY + (at - index) * section.offsetHeight
      const h = innerHeight
      const start = parseFloat(getComputedStyle(document.querySelector(".journey-main")).getPropertyValue("--journey-start")) || 0.5
      const y = line <= (1 + start) * h ? line / (1 + start) : line - start * h
      window.scrollTo({ top: Math.max(0, y), behavior: "instant" })
      window.dispatchEvent(new Event("scroll"))
    }, t)
    await settle()
    await page.screenshot({ path: path.join(out, String(frame).padStart(4, "0") + ".png") })
    process.stdout.write(`\r  ${frame + 1} of ${count}`)
  }
  await browser.close()
  console.log(`${count} frames of ${route}, t 0 to ${furthest.toFixed(3)}, in ${path.relative(process.cwd(), out) || out}`)
  if (errors.length) console.log("page errors: " + [...new Set(errors)].join("; "))
  if (args.video) {
    const video = path.resolve(String(args.video))
    const made = spawnSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(fps), "-i", path.join(out, "%04d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", video], { encoding: "utf8" })
    if (made.error) console.log("ffmpeg was not found on the PATH: the frames are made, the video is not.")
    else if (made.status !== 0) console.log("ffmpeg: " + made.stderr)
    else console.log(`and the video, ${(fs.statSync(video).size / 1e6).toFixed(1)} MB at ${fps} frames a second: ${path.relative(process.cwd(), video)}`)
  }
  // The ride runs evenly through the frames: frame n is at t = n / (count - 1) * furthest.
  console.log(`
Next: node <skill>/scripts/film-frames.cjs ${path.relative(process.cwd(), out) || out} --out public/film/${route.replace(/\//g, "-")} --half
The frames follow the ride evenly, so the film's keys are the ride itself:
  at: [[0, 0], [${Number(furthest.toFixed(3))}, ${count - 1}]]
or hold on a frame at each beat for the visitor to read over, as the film example does.`)
})().catch((error) => {
  console.error(error.message || error)
  process.exit(1)
})
