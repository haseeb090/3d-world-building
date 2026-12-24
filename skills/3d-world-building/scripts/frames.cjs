// The scene's picture at every beat of every page, with the scene's clock pinned so that two runs
// of the same code give the same pixels. Needs the temporary window.__freeze hook.
//   node frames.cjs --base http://localhost:3000 --out dir [--routes all|home,...] [--frac 0.5] [--size 1600x900]
const fs = require("fs")
const path = require("path")
const { chromium } = require("./site.cjs")
const args = {}
for (let index = 2; index < process.argv.length; index++) {
  const word = process.argv[index]
  if (!word.startsWith("--")) continue
  const next = process.argv[index + 1]
  args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
}
const ALL = require("./site.cjs").routes("home")
const routes = !args.routes || args.routes === "all" ? ALL : String(args.routes).split(",")
const base = args.base || "http://localhost:3000"
const [width, height] = (args.size || "1600x900").split("x").map(Number)
const fracs = String(args.frac || "0.5").split(",").map(Number)
const out = path.resolve(args.out || "frames")
;(async () => {
  fs.mkdirSync(out, { recursive: true })
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--hide-scrollbars"] })
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  // The canvas keeps its size from its first picture, whatever else the machine is doing: a
  // slow frame must not soften a picture.
  await page.addInitScript(require("./site.cjs").pictures) // window.__pictures: how many the page has shown
  await page.addInitScript(() => {
    const timer = setInterval(() => {
      if (!window.__three || !window.__pace) return
      window.__three.set({ setDpr() {} })
      // Nor may a busy machine be given the lighter picture while its picture is taken.
      Object.defineProperty(window.__pace, "light", { get: () => false, set() {} })
      clearInterval(timer)
    }, 4)
  })
  const errors = []
  page.on("pageerror", (error) => errors.push("PAGE " + error.message.slice(0, 200)))
  let count = 0
  for (const route of routes) {
    await page.goto(base + "/" + (route === "home" ? "" : route), { waitUntil: "load", timeout: 180000 })
    await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 })
    await page.addStyleTag({ content: "html { scroll-snap-type: none !important; }" }) // section stops would move every point to a stop
    await page.evaluate(() => document.fonts.ready.then(() => true))
    await page.waitForLoadState("networkidle").catch(() => {})
    await page.waitForTimeout(5000)
    if (!(await page.evaluate(() => "__three" in window))) throw new Error("the measuring hook is not in this build")
    const beats = await page.evaluate(() => [...document.querySelectorAll("[data-journey-beat]")].map((section) => section.dataset.journeyBeat))
    for (const key of beats) {
      for (const fraction of fracs) {
        await page.evaluate(([beatKey, f]) => {
          window.__freeze = null
          const rect = document.querySelector('[data-journey-beat="' + beatKey + '"]').getBoundingClientRect()
          const line = rect.top + scrollY + f * rect.height
          window.scrollTo({ top: Math.max(0, line - (line > innerHeight ? 0.5 * innerHeight : 0)), behavior: "instant" })
        }, [key, fraction])
        // Not a fixed wait: until the camera has stopped, and a good many pictures have been drawn
        // since for whatever eases in after it. A busy machine takes as long as it takes.
        await page.evaluate(() => new Promise((resolve) => {
          const three = window.__three
          const start = window.__pictures
          let last = ""
          let same = 0
          const timer = setInterval(() => {
            window.dispatchEvent(new Event("resize")) // keeps the scene drawing every frame
            // The camera can stand still on a dwell while the hour, and so the light, is still
            // easing to its place: the light is watched too, to the last digit.
            let now = three.camera.matrixWorld.elements.join() + three.camera.fov
            three.scene.traverse((item) => {
              if (item.isLight) now += "|" + item.position.toArray().join() + "," + item.intensity + "," + item.color.toArray().join() + (item.groundColor ? "," + item.groundColor.toArray().join() : "")
            })
            if (three.scene.fog) now += "|" + three.scene.fog.density + "," + three.scene.fog.color.toArray().join()
            same = now === last ? same + 1 : 0
            last = now
            if (same >= 8 && window.__pictures - start > 240) {
              clearInterval(timer)
              resolve()
            }
          }, 150)
        }))
        // Pin the clock, give the scene a touch so it draws at once, and hide the page over it.
        await page.evaluate(() => {
          // The lens and the shadows' reach are only reset past a threshold, so where they rest
          // depends on how the scene came here. Knocked well off, both are set afresh, exactly.
          window.__three.camera.fov = 1
          window.__three.scene.traverse((item) => {
            if (item.isDirectionalLight) item.shadow.camera.right = 0
          })
          window.__freeze = window.__frozen = (window.__frozen || 1000) + 100
          document.documentElement.classList.add("only-scene")
          if (!document.getElementById("only-scene")) {
            const style = document.createElement("style")
            style.id = "only-scene"
            style.textContent = "html.only-scene body * { visibility: hidden !important } html.only-scene .journey-stage, html.only-scene .journey-stage * { visibility: visible !important }"
            document.head.append(style)
          }
          window.dispatchEvent(new Event("resize"))
        })
        // Two seconds of pictures with the clock pinned: light that has come off something is worked
        // out a little a picture, and must have come to its end.
        await page.evaluate(() => new Promise((resolve) => {
          const start = window.__pictures
          const timer = setInterval(() => {
            window.dispatchEvent(new Event("resize"))
            if (window.__pictures - start >= 120) {
              clearInterval(timer)
              resolve()
            }
          }, 60)
        }))
        const name = `${route.replace(/\//g, "-")}__${key}${fracs.length > 1 ? "_" + fraction : ""}.png`
        await page.screenshot({ path: path.join(out, name) })
        await page.evaluate(() => document.documentElement.classList.remove("only-scene"))
        count++
      }
    }
    console.log(route, beats.length)
  }
  console.log(count, "frames in", out)
  if (errors.length) console.log([...new Set(errors)].join("\n"))
  await browser.close()
})().catch((error) => { console.error(error); process.exit(1) })
