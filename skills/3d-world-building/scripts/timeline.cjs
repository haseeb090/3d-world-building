// What the main thread does while a page loads, from the browser's own timeline: time by kind of
// work (scripts run, compiled, layout, paint, garbage) and the long tasks with what was in them.
//   node timeline.cjs [--base http://localhost:3007] [--route home] [--cpu 6] [--mobile] [--luid <adapter luid>]
const { chromium } = require("./site.cjs")
const args = {}
for (let index = 2; index < process.argv.length; index++) {
  const word = process.argv[index]
  if (!word.startsWith("--")) continue
  const next = process.argv[index + 1]
  args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
}
const base = args.base || "http://localhost:3007"
const route = !args.route || args.route === "home" ? "" : args.route
;(async () => {
  const flags = ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--hide-scrollbars"]
  if (args.luid) flags.push("--use-adapter-luid=" + args.luid)
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: flags })
  const context = await browser.newContext(args.mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1920, height: 1080 } })
  const page = await context.newPage()
  const client = await context.newCDPSession(page)
  if (args.cpu) await client.send("Emulation.setCPUThrottlingRate", { rate: Number(args.cpu) })
  if (args.ride) {
    await page.goto(base + "/" + route, { waitUntil: "load", timeout: 180000 })
    await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 })
    await page.waitForTimeout(4000)
    if (args.beat) {
      await page.evaluate((key) => { const rect = document.querySelector("[data-journey-beat=\"" + key + "\"]").getBoundingClientRect(); window.scrollTo({ top: rect.top + scrollY + 0.5 * rect.height - 0.5 * innerHeight, behavior: "instant" }) }, args.beat)
      await page.waitForTimeout(5000)
      console.log("notes showing:", await page.evaluate(() => [...document.querySelectorAll(".journey-note")].filter((note) => note.style.opacity !== "0" && note.style.opacity !== "").length))
    }
  }
  await browser.startTracing(page, { categories: ["toplevel", "devtools.timeline", "v8.execute", "disabled-by-default-v8.compile", "blink.user_timing"] })
  const started = Date.now()
  if (args.still) {
    await page.mouse.move(700, 400)
    await page.waitForTimeout(4000)
  } else if (args.ride) {
    await page.evaluate(() => new Promise((resolve) => {
      const start = performance.now()
      const end = document.documentElement.scrollHeight - innerHeight
      const step = (now) => {
        const u = Math.min(1, (now - start) / 8000)
        window.scrollTo({ top: end * u, behavior: "instant" })
        if (u < 1) requestAnimationFrame(step)
        else resolve()
      }
      requestAnimationFrame(step)
    }))
  } else {
    await page.goto(base + "/" + route, { waitUntil: "load", timeout: 180000 })
    await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 })
  }
  const up = Date.now() - started
  if (!args.ride) await page.waitForTimeout(1500)
  const trace = JSON.parse((await browser.stopTracing()).toString())
  const events = (Array.isArray(trace) ? trace : trace.traceEvents).filter((event) => event.ph === "X" && event.dur)
  // The page's own main thread: the one with the most RunTask time.
  const byThread = new Map()
  for (const event of events) if (event.name === (args.ride ? "FireAnimationFrame" : "FunctionCall") || (!args.ride && event.name === "EvaluateScript")) byThread.set(event.pid + ":" + event.tid, (byThread.get(event.pid + ":" + event.tid) || 0) + event.dur)
  const main = [...byThread.entries()].sort((a, b) => b[1] - a[1])[0][0]
  const mine = events.filter((event) => event.pid + ":" + event.tid === main).sort((a, b) => a.ts - b.ts)
  const tasks = mine.filter((event) => (event.name === "RunTask" || event.name === "ThreadControllerImpl::RunTask") && event.dur > 50000)
  const first = mine[0].ts
  const KINDS = ["EvaluateScript", "v8.compile", "V8.CompileCode", "FunctionCall", "TimerFire", "FireAnimationFrame", "Layout", "UpdateLayoutTree", "RecalculateStyles", "Paint", "PrePaint", "Layerize", "MinorGC", "MajorGC", "V8.GC_SCAVENGER", "ParseHTML", "XHRReadyStateChange", "EventDispatch", "RunMicrotasks", "v8.run", "DecodeImage", "Commit"]
  const total = {}
  for (const event of mine) if (KINDS.includes(event.name)) total[event.name] = (total[event.name] || 0) + event.dur / 1000
  console.log(`scene up in ${up} ms; long tasks ${tasks.length}, their sum ${(tasks.reduce((sum, task) => sum + task.dur, 0) / 1000).toFixed(0)} ms`)
  console.log("time by kind (ms, nested kinds overlap):", Object.entries(total).sort((a, b) => b[1] - a[1]).map(([name, ms]) => `${name} ${ms.toFixed(0)}`).join("  "))
  const frames = mine.filter((event) => event.name === "FireAnimationFrame").length
  if (args.ride) console.log("frames with page work:", frames, " per frame (ms):", Object.entries(total).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, ms]) => name + " " + (ms / frames).toFixed(2)).join("  "))
  console.log("long tasks: start, length, and the largest things inside each")
  for (const task of tasks) {
    const inside = mine.filter((event) => event !== task && event.ts >= task.ts && event.ts + event.dur <= task.ts + task.dur && event.dur > task.dur * 0.12)
    const said = inside.sort((a, b) => b.dur - a.dur).slice(0, 5).map((event) => {
      const data = event.args?.data || {}
      const where = (data.url || data.fileName || data.scriptName || "").split("/").pop().split("?")[0].slice(0, 28)
      return `${event.name}${data.functionName ? " " + data.functionName : ""}${where ? " [" + where + "]" : ""} ${(event.dur / 1000).toFixed(0)}`
    })
    console.log(`  ${((task.ts - first) / 1000).toFixed(0).padStart(5)} ms  ${(task.dur / 1000).toFixed(0).padStart(5)} ms   ${said.join("  |  ")}`)
  }
  await browser.close()
})().catch((error) => { console.error(error); process.exit(1) })
