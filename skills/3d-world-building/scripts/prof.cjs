// Where the main thread's time goes while a page loads (or, with --ride, while it is scrolled).
//   node prof.cjs [--base http://localhost:3000] [--route home] [--top 30] [--ride] [--mobile]
const { chromium } = require("./site.cjs")
const args = {}
for (let index = 2; index < process.argv.length; index++) {
  const word = process.argv[index]
  if (!word.startsWith("--")) continue
  const next = process.argv[index + 1]
  args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
}
const base = args.base || "http://localhost:3000"
const route = !args.route || args.route === "home" ? "" : args.route
;(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--hide-scrollbars", ...(args.luid ? ["--use-adapter-luid=" + args.luid] : [])] })
  const context = await browser.newContext(args.mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1920, height: 1080 } })
  const page = await context.newPage()
  const client = await context.newCDPSession(page)
  await client.send("Profiler.enable")
  await client.send("Profiler.setSamplingInterval", { interval: 200 })
  if (args.ride || args.nav) {
    await page.goto(base + "/" + route, { waitUntil: "load", timeout: 180000 })
    await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 })
    await page.waitForTimeout(4000)
  }
  await client.send("Profiler.start")
  if (args.nav) {
    // A click on a link to another page, as a visitor would move.
    const href = "/" + args.nav
    await page.evaluate((target) => [...document.querySelectorAll("a[href]")].find((item) => item.getAttribute("href") === target).click(), href)
    await page.waitForFunction((target) => location.pathname === target, href)
    await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 })
    await page.waitForTimeout(2500)
  } else if (args.ride) {
    await page.evaluate(() => new Promise((resolve) => {
      const start = performance.now()
      const end = document.documentElement.scrollHeight - innerHeight
      const step = (now) => {
        const u = Math.min(1, (now - start) / 12000)
        window.scrollTo({ top: end * u, behavior: "instant" })
        if (u < 1) requestAnimationFrame(step)
        else resolve()
      }
      requestAnimationFrame(step)
    }))
  } else {
    await page.goto(base + "/" + route, { waitUntil: "load", timeout: 180000 })
    await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 })
    await page.waitForTimeout(3000)
  }
  const { profile } = await client.send("Profiler.stop")
  const self = new Map()
  const byId = new Map(profile.nodes.map((node) => [node.id, node]))
  const step = profile.timeDeltas
  profile.samples.forEach((id, index) => {
    const node = byId.get(id)
    const frame = node.callFrame
    const file = frame.url.split("/").pop().split("?")[0].slice(0, 44)
    const key = `${frame.functionName || "(anonymous)"}  ${file}:${frame.lineNumber + 1}`
    self.set(key, (self.get(key) || 0) + (step[index] || 0) / 1000)
  })
  const rows = [...self.entries()].sort((a, b) => b[1] - a[1])
  const total = rows.reduce((sum, [, ms]) => sum + ms, 0)
  const idle = rows.filter(([key]) => /^\((idle|program)\)/.test(key)).reduce((sum, [, ms]) => sum + ms, 0)
  console.log(`total ${total.toFixed(0)} ms, of which idle or native ${idle.toFixed(0)} ms`)
  rows.filter(([key]) => !/^\(idle\)/.test(key)).slice(0, Number(args.top || 30)).forEach(([key, ms]) => console.log(`${ms.toFixed(1).padStart(8)} ms  ${key}`))
  await browser.close()
})().catch((error) => { console.error(error); process.exit(1) })
