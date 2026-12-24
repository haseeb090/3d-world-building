// What a first visit to a page costs: bytes by kind, the biggest files, and when things happen.
//   node load.cjs [--base https://example.com] [--routes home,about] [--cpu 4] [--mobile] [--top 12] [--gpu weak|strong]
// --gpu  optional: draw on one of the adapters written in journey.check.json; without it Chrome chooses
const { chromium } = require("./site.cjs")

const args = {}
for (let index = 2; index < process.argv.length; index++) {
  const word = process.argv[index]
  if (!word.startsWith("--")) continue
  const next = process.argv[index + 1]
  args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
}
const base = args.base || (require("./site.cjs").live || "http://localhost:3000")
const routes = String(args.routes || "home").split(",")

async function main() {
  const flags = ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--enable-webgl", "--hide-scrollbars"]
  if (args.gpu) flags.push(...require("./site.cjs").adapter(args.gpu))
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: flags })
  for (const route of routes) {
    // A new visitor each time: nothing cached.
    const context = await browser.newContext(args.mobile ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1920, height: 1080 } })
    await context.addInitScript(() => {
      const seen = (window.__load = { long: [], paints: {}, lcp: 0 })
      new PerformanceObserver((list) => list.getEntries().forEach((entry) => seen.long.push([Math.round(entry.startTime), Math.round(entry.duration)]))).observe({ type: "longtask", buffered: true })
      new PerformanceObserver((list) => list.getEntries().forEach((entry) => { seen.paints[entry.name] = Math.round(entry.startTime) })).observe({ type: "paint", buffered: true })
      new PerformanceObserver((list) => list.getEntries().forEach((entry) => { seen.lcp = Math.round(entry.startTime) })).observe({ type: "largest-contentful-paint", buffered: true })
    })
    const page = await context.newPage()
    const client = await context.newCDPSession(page)
    await client.send("Network.enable")
    if (args.cpu) await client.send("Emulation.setCPUThrottlingRate", { rate: Number(args.cpu) })
    const requests = new Map()
    client.on("Network.responseReceived", ({ requestId, response, type }) => requests.set(requestId, { url: response.url, type, bytes: 0 }))
    client.on("Network.loadingFinished", ({ requestId, encodedDataLength }) => { if (requests.has(requestId)) requests.get(requestId).bytes = encodedDataLength })
    const started = Date.now()
    await page.goto(base + "/" + (route === "home" ? "" : route), { waitUntil: "load", timeout: 180000 })
    const loaded = Date.now() - started
    await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 }).catch(() => {})
    const ready = Date.now() - started
    await page.waitForTimeout(4000)
    const seen = await page.evaluate(() => window.__load)
    const heap = await page.evaluate(() => performance.memory && Math.round(performance.memory.usedJSHeapSize / 1048576))
    const all = [...requests.values()]
    const kinds = {}
    for (const { type, bytes } of all) kinds[type] = (kinds[type] || 0) + bytes
    const kb = (bytes) => (bytes / 1024).toFixed(0).padStart(5) + " KB"
    const blocked = seen.long.reduce((sum, [, duration]) => sum + Math.max(0, duration - 50), 0)
    console.log(`\n${route}  (${all.length} requests, ${kb(all.reduce((sum, item) => sum + item.bytes, 0)).trim()} over the wire)`)
    console.log("  " + Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([type, bytes]) => `${type} ${kb(bytes).trim()}`).join("   "))
    console.log(`  first paint ${seen.paints["first-contentful-paint"]} ms   largest paint ${seen.lcp} ms   load ${loaded} ms   scene up ${ready} ms`)
    console.log(`  long tasks ${seen.long.length}, blocking ${blocked} ms, longest ${Math.max(0, ...seen.long.map(([, duration]) => duration))} ms   JS heap ${heap} MB`)
    console.log("  long tasks (start, length): " + seen.long.filter(([, duration]) => duration > 80).map(([start, duration]) => `${start}+${duration}`).join("  "))
    all.sort((a, b) => b.bytes - a.bytes).slice(0, Number(args.top || 10)).forEach((item) => console.log(`  ${kb(item.bytes)}  ${item.type.padEnd(10)} ${item.url.replace(base, "").slice(0, 110)}`))
    await context.close()
  }
  await browser.close()
}
main().catch((error) => {
  console.error(error)
  process.exit(1)
})
