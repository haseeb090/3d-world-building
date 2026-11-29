// Capture a ride page at chosen points on its journey, in a browser of this process's own, and
// tile the frames into contact sheets. Several of these can run at once.
//
//   node <skill>/scripts/shoot.cjs --route about --tag about --out <dir> \
//     --points "intro:0,intro:0.6,more:0.3,more:0.8" [--size 1440x900] [--wait 2300]
//     [--settle 8000] [--port 3000 | --base https://example.com] [--script file.cjs] [--full] [--reduced]
//
// --points  beat:fraction pairs. The page is scrolled so that point of the beat is at the middle
//           of the window (the top of the page for the very first screen), then given --wait ms.
//           "all" takes every beat at 0.15, 0.5 and 0.85.
// --script  a module exporting async (page, { shot, scrollTo, out, tag }) => {} run after the
//           points, for clicks, hovers and anything else. shot(name) saves <tag>-<name>.jpg.
// --full    also save each frame as a full-size PNG-quality JPEG (q92) next to the sheet frames.
// --clean   hide the tools that are not the site: the palette picker and the dev server's badge
//           (for pictures to show; a production server, `next start`, has no badge at all).
// Prints JSON: { frames, sheets, errors } where errors are page errors and console errors.
const fs = require("fs")
const path = require("path")
const { execFileSync } = require("child_process")
const { chromium } = require("./site.cjs")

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

async function main() {
  fs.mkdirSync(out, { recursive: true })
  let browser
  const flags = ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--enable-webgl", "--hide-scrollbars"]
  try {
    browser = await chromium.launch({ channel: "chrome", headless: true, args: flags })
  } catch {
    const root = path.join(process.env.LOCALAPPDATA || "", "ms-playwright")
    const build = fs.readdirSync(root).filter((name) => /^chromium-\d+$/.test(name)).sort().pop()
    const exe = ["chrome-win64", "chrome-win"].map((folder) => path.join(root, build, folder, "chrome.exe")).find((file) => fs.existsSync(file))
    browser = await chromium.launch({ executablePath: exe, headless: true, args: flags })
  }
  // --reduced asks for reduced motion, as a visitor's system setting would.
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: args.reduced ? "reduce" : "no-preference" })
  const errors = []
  page.on("pageerror", (error) => errors.push("PAGE " + error.message.slice(0, 300)))
  page.on("console", (message) => { if (message.type() === "error") errors.push("CONSOLE " + message.text().slice(0, 300)) })
  const response = await page.goto(origin + route, { waitUntil: "load", timeout: 180000 })
  if (!response || response.status() >= 400) errors.push("STATUS " + (response && response.status()))
  if (args.clean) await page.addStyleTag({ content: ".theme-picker, nextjs-portal { display: none !important; }" })
  await page.waitForTimeout(settle)
  await page.mouse.move(width / 2, height - 30)

  const frames = []
  const shot = async (name) => {
    const file = path.join(out, `${tag}-${name}.jpg`)
    await page.screenshot({ path: file, type: "jpeg", quality: args.full ? 92 : 72 })
    frames.push(file)
    return file
  }
  const scrollTo = async (key, fraction) => {
    const y = await page.evaluate(([beatKey, f, vh]) => {
      const section = document.querySelector('[data-journey-beat="' + beatKey + '"]')
      if (!section) return -1
      const rect = section.getBoundingClientRect()
      const top = rect.top + scrollY
      return Math.max(0, top + f * rect.height - (top + f * rect.height > vh ? 0.5 * vh : 0))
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
      return [pair.slice(0, at), Number(pair.slice(at + 1))]
    })
  }
  for (const [key, fraction] of points) {
    if (await scrollTo(key, fraction)) await shot(`${key}-${Math.round(fraction * 100)}`)
  }
  if (typeof args.script === "string") await require(path.resolve(args.script))(page, { shot, scrollTo, out, tag, width, height })
  await browser.close()

  // Contact sheets, twelve frames to a sheet.
  const sheets = []
  const [cell, cols] = width < height ? [[260, Math.round((260 * height) / width)], 6] : [[640, Math.round((640 * height) / width)], 4]
  for (let start = 0, number = 1; start < frames.length; start += 12, number++) {
    const group = frames.slice(start, start + 12)
    const file = path.join(out, `${tag}-sheet${number}.jpg`)
    const inputs = group.flatMap((frame) => ["-i", frame])
    const scaled = group.map((_, index) => `[${index}]scale=${cell[0]}:${cell[1]}[s${index}]`).join(";")
    const layout = group.map((_, index) => `${(index % cols) * cell[0]}_${Math.floor(index / cols) * cell[1]}`).join("|")
    const graph = group.length > 1 ? `${scaled};${group.map((_, index) => `[s${index}]`).join("")}xstack=inputs=${group.length}:layout=${layout}:fill=black` : `[0]scale=${cell[0]}:${cell[1]}`
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...inputs, "-filter_complex", graph, "-q:v", "4", file])
    sheets.push(file)
  }
  console.log(JSON.stringify({ frames: frames.length, sheets, errors: [...new Set(errors)].slice(0, 12) }, null, 1))
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
