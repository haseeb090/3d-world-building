// Measures what the scene costs: frames drawn a second, draw calls a frame, and what the GPU
// reports (nvidia-smi) while the page sits at a stop.
//   node gpu.cjs --route home --points "arrival:0.5,proj-1:0.5" [--size 2560x1440] [--dpr 1.5] [--secs 8] [--blur] [--idle 0]
const path = require("path")
const { execFile } = require("child_process")
const { chromium } = require("./site.cjs")

const args = {}
for (let index = 2; index < process.argv.length; index++) {
  const word = process.argv[index]
  if (!word.startsWith("--")) continue
  const next = process.argv[index + 1]
  args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
}
const route = "/" + String(!args.route || args.route === "home" ? "" : args.route)
const [width, height] = (args.size || "2560x1440").split("x").map(Number)
const dpr = Number(args.dpr || 1.5)
const secs = Number(args.secs || 8)
const idle = Number(args.idle ?? 4) // seconds to sit still before measuring
const origin = typeof args.base === "string" ? args.base.replace(/\/$/, "") : `http://localhost:${args.port || 3005}`

const smi = () => new Promise((resolve) => {
  execFile("nvidia-smi", ["--query-gpu=utilization.gpu,power.draw", "--format=csv,noheader,nounits"], (error, out) => {
    if (error) return resolve(null)
    const [use, power] = out.trim().split(",").map(Number)
    resolve({ use, power })
  })
})

// How busy the adapter the page is drawn on is, by Windows' own count (3D engine, all processes).
const adapter = (seconds) => new Promise((resolve) => {
  if (!args.luid) return resolve(null)
  const hex = "0x" + Number(String(args.luid).split(",")[1]).toString(16).toUpperCase().padStart(8, "0")
  const command = "$s = (Get-Counter '\\GPU Engine(*luid_0x00000000_" + hex + "*engtype_3D)\\Utilization Percentage' -SampleInterval 1 -MaxSamples " + Math.max(2, seconds - 2) + ").CounterSamples; ($s | Group-Object Timestamp | ForEach-Object { ($_.Group | Measure-Object CookedValue -Sum).Sum } | Measure-Object -Average).Average"
  execFile("powershell", ["-NoProfile", "-Command", command], (error, out) => resolve(error ? null : Number(String(out).trim())))
})

async function gpuFor(seconds) {
  const samples = []
  const until = Date.now() + seconds * 1000
  while (Date.now() < until) {
    const sample = await smi()
    if (sample) samples.push(sample)
    await new Promise((done) => setTimeout(done, 250))
  }
  const mean = (key) => samples.reduce((sum, sample) => sum + sample[key], 0) / Math.max(1, samples.length)
  return { use: mean("use"), power: mean("power") }
}

async function main() {
  const flags = ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--enable-webgl", "--hide-scrollbars"]
  if (args.luid) flags.push("--use-adapter-luid=" + args.luid)
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: flags })
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr })
  const errors = []
  page.on("pageerror", (error) => errors.push("PAGE " + error.message.slice(0, 300)))
  // Count every draw call the page makes.
  await page.addInitScript(() => {
    window.__draws = 0
    const proto = WebGL2RenderingContext.prototype
    for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
      const real = proto[name]
      proto[name] = function (...rest) {
        window.__draws++
        return real.apply(this, rest)
      }
    }
  })
  // The page with no scene at all (it shows its copy over its own background): what the rest of
  // the page costs to keep on screen.
  if (args.noscene) await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      return /webgl/.test(kind) ? null : real.call(this, kind, ...rest)
    }
  })
  const rest = await gpuFor(2)
  console.log(`at rest (no page): gpu ${rest.use.toFixed(0)}%  ${rest.power.toFixed(0)} W`)
  await page.goto(origin + route + (args.query ? "?" + args.query : ""), { waitUntil: "load", timeout: 180000 })
  await page.waitForTimeout(8000)
  if (!args.nomouse) await page.mouse.move(width / 2, height / 2)
  if (args.css) await page.addStyleTag({ content: String(args.css) })
  const canvas = await page.evaluate(() => {
    const element = document.querySelector(".journey-stage canvas")
    return element ? [element.width, element.height] : null
  })
  console.log(`${route}  window ${width}x${height} @${dpr}  canvas ${canvas}`)
  if (args.keys) console.log(await page.evaluate(() => [...document.querySelectorAll("[data-journey-beat]")].map((section) => section.dataset.journeyBeat).join(" ")))

  const points = String(args.points || "").split(",").filter(Boolean).map((pair) => {
    const at = pair.lastIndexOf(":")
    return [pair.slice(0, at), Number(pair.slice(at + 1))]
  })
  if (!points.length) points.push([null, 0])
  for (const [key, fraction] of points) {
    if (key) {
      await page.evaluate(([beatKey, f, vh]) => {
        const section = document.querySelector('[data-journey-beat="' + beatKey + '"]')
        const rect = section.getBoundingClientRect()
        const top = rect.top + scrollY
        window.scrollTo({ top: Math.max(0, top + f * rect.height - (top + f * rect.height > vh ? 0.5 * vh : 0)), behavior: "instant" })
      }, [key, fraction, height])
    }
    if (args.blur) await page.evaluate(() => window.dispatchEvent(new Event("blur")))
    await page.waitForTimeout(idle * 1000)
    const frames = page.evaluate((seconds) => new Promise((resolve) => {
      const start = performance.now()
      let ticks = 0
      let drawn = 0
      let last = window.__draws
      const first = last
      const tick = () => {
        ticks++
        if (window.__draws !== last) {
          drawn++
          last = window.__draws
        }
        if (performance.now() - start < seconds * 1000) requestAnimationFrame(tick)
        else resolve({ ticks: ticks / seconds, drawn: drawn / seconds, calls: drawn ? (last - first) / drawn : 0 })
      }
      requestAnimationFrame(tick)
    }), secs)
    const [load, count, busy] = await Promise.all([gpuFor(secs), frames, adapter(secs)])
    const kept = await page.evaluate(() => [...document.querySelectorAll(".journey-root span")].some((span) => span.textContent === "reusing the rest now"))
    const drawnAt = await page.evaluate(() => { const element = document.querySelector(".journey-stage canvas"); return element ? element.width + "x" + element.height : "no canvas" })
    console.log(`${(key || "top").padEnd(14)} ${String(fraction).padEnd(5)} display ${count.ticks.toFixed(0)}/s  drawn ${count.drawn.toFixed(1)}/s  at ${drawnAt}  gpu ${load.use.toFixed(0)}%  ${load.power.toFixed(0)} W${busy == null ? "" : "  this adapter " + busy.toFixed(0) + "% busy"}${kept ? "  reusing" : ""}`)
  }
  if (errors.length) console.log(errors.join("\n"))
  await browser.close()
}
main().catch((error) => {
  console.error(error)
  process.exit(1)
})
