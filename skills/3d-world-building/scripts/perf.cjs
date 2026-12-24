// What every scene of the site costs to draw, page by page and beat by beat.
//   node perf.cjs --out file.jsonl [--base http://localhost:3000] [--routes all|home,about,...]
//     [--size 1920x1080] [--dpr 1] [--gpu weak|strong] [--capped] [--cpu 4] [--lite] [--mobile]
//     [--split] [--kinds sky=uStars] [--query "?x=y"] [--fix] [--secs 1.5] [--settle 3500] [--frac 0.5] [--noride] [--noaa]
// --gpu       optional: draw on one of the adapters written in journey.check.json ("weak" or
//             "strong", references/measuring.md); without it Chrome chooses
// --kinds     shaders to count apart, as name=uniform pairs (sky=uStars,air=uLit): a shader whose
//             source names the uniform is counted as that kind
// --split     at each beat, also with parts of the frame switched off (each of --kinds, offscreen passes, all)
// --query     added to every page's address, for a switch the page reads (?theme=slate)
// --fix       hold the canvas at its first resolution (needs the temporary window.__three hook)
// --cpu N     slow the main thread N times
// Each line of the output is one measurement.
const fs = require("fs")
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
const [width, height] = (args.size || "1920x1080").split("x").map(Number)
const secs = Number(args.secs || 1.5)
const settle = Number(args.settle || 3500)
const fracs = String(args.frac || "0.5").split(",").map(Number)
const out = args.out || "perf.jsonl"
const KINDS = String(args.kinds || "sky=uStars").split(",").map((pair) => pair.split("="))

function instrument({ lite, still, kinds }) {
  if (lite) Object.defineProperty(Navigator.prototype, "hardwareConcurrency", { get: () => 4 })
  const S = (window.__perf = { draws: 0, frames: 0, kinds: { ...Object.fromEntries(kinds.map(([name]) => [name, 0])), off: 0, main: 0 }, skip: {}, raf: 0, cpu: 0, sync: true, gl: null })
  const proto = WebGL2RenderingContext.prototype
  const kindOf = new WeakMap()
  let current = null
  let target = null
  const source = proto.shaderSource
  proto.shaderSource = function (shader, text) {
    const kind = kinds.find(([, uniform]) => text.includes(uniform))
    if (kind) kindOf.set(shader, kind[0])
    return source.call(this, shader, text)
  }
  const attach = proto.attachShader
  proto.attachShader = function (program, shader) {
    if (kindOf.has(shader)) kindOf.set(program, kindOf.get(shader))
    return attach.call(this, program, shader)
  }
  const use = proto.useProgram
  proto.useProgram = function (program) {
    current = (program && kindOf.get(program)) || null
    return use.call(this, program)
  }
  const bind = proto.bindFramebuffer
  proto.bindFramebuffer = function (where, buffer) {
    if (where !== 0x8ca8) target = buffer
    return bind.call(this, where, buffer)
  }
  // The world is drawn into a picture of its own, several samples to a dot and as wide as the canvas,
  // which goes to the canvas when it is finished. What goes into it counts by its kind; what goes into
  // any other (shadows, a mirror, the bloom) counts as "off".
  const worlds = new WeakMap()
  const inWorld = (gl) => {
    if (!target) return true
    if (!worlds.has(target)) worlds.set(target, gl.getParameter(gl.SAMPLES) > 0 && gl.getParameter(gl.VIEWPORT)[2] === gl.canvas.width)
    return worlds.get(target)
  }
  // A picture is counted at the first thing drawn on the canvas itself.
  let counted = false
  const pixel = new Uint8Array(4)
  for (const name of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "drawRangeElements"]) {
    const real = proto[name]
    proto[name] = function (...rest) {
      if (!target && !counted && this.canvas?.closest?.(".journey-stage")) {
        counted = true
        queueMicrotask(() => { counted = false })
        S.frames++
        S.gl = this
      }
      const kind = inWorld(this) ? current || "main" : "off"
      if (S.skip.all || S.skip[kind]) return
      S.draws++
      S.kinds[kind]++
      return real.apply(this, rest)
    }
  }
  const raf = window.requestAnimationFrame.bind(window)
  S.frame = raf
  let synced = 0
  window.requestAnimationFrame = (callback) => raf((time) => {
    const start = performance.now()
    try {
      callback(time)
      S.cpu += performance.now() - start
      // Reading a pixel back makes the GPU finish the picture first: the wait is its cost. Every
      // picture is waited for, so none is ever queued behind another.
      if (S.sync && S.gl && S.frames !== synced) {
        synced = S.frames
        S.gl.readPixels(0, 0, 1, 1, S.gl.RGBA, S.gl.UNSIGNED_BYTE, pixel)
      }
    } finally {
      S.raf += performance.now() - start
    }
  })
  let nudge = 0
  let timer = 0
  // Keeps the scene drawing every frame, as it does while the visitor is moving something.
  S.stir = (on) => {
    clearInterval(timer)
    // `still`: the page is stirred without anything in the picture moving (the scene at rest, drawn as fast as it can be).
    if (on) timer = setInterval(() => window.dispatchEvent(still ? new Event("resize") : new PointerEvent("pointermove", { clientX: innerWidth - 6 - (nudge++ & 1), clientY: innerHeight - 6, pointerType: "mouse" })), 150)
  }
  // Over `span` ms: frames shown, pictures drawn, the page's own work per picture, the waits between pictures.
  // Time per picture is the whole cost, CPU and GPU; `cpu` is the page's own share of it.
  S.watch = (span) => new Promise((resolve) => {
    const start = performance.now()
    const cpu = S.cpu
    const before = { ...S.kinds }
    const costs = []
    let work = S.raf
    let last = S.frames
    const tick = (now) => {
      if (S.frames !== last) {
        last = S.frames
        costs.push(S.raf - work)
      }
      work = S.raf
      if (now - start < span) return raf(tick)
      const drawn = Math.max(1, costs.length)
      const total = costs.reduce((sum, cost) => sum + cost, 0)
      costs.sort((a, b) => a - b)
      const calls = {}
      for (const kind in S.kinds) calls[kind] = +((S.kinds[kind] - before[kind]) / drawn).toFixed(1)
      const canvas = document.querySelector(".journey-stage canvas")
      resolve({
        drawn: +(costs.length / (span / 1000)).toFixed(1),
        ms: +(total / drawn).toFixed(2),
        cpu: +((S.cpu - cpu) / drawn).toFixed(2),
        slow: +(costs[Math.floor(costs.length * 0.95)] || 0).toFixed(2),
        fast: +(costs[Math.floor(costs.length * 0.2)] || 0).toFixed(2),
        worst: +(costs[costs.length - 1] || 0).toFixed(1),
        calls,
        canvas: canvas ? canvas.width + "x" + canvas.height : "none",
      })
    }
    raf(tick)
  })
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  // The first moments of a visit, in steps: how many pictures, how long each took, how large the canvas.
  S.series = async (steps, step) => {
    const began = performance.now()
    const rows = []
    for (let index = 0; index < steps; index++) {
      S.stir(true)
      const row = await S.watch(step)
      rows.push({ at: +((performance.now() - began) / 1000).toFixed(1), ready: !!document.querySelector(".journey-stage[data-ready]"), drawn: row.drawn, ms: row.ms, canvas: row.canvas })
    }
    return rows
  }
  // A whole beat in one go: scroll there, let the ride settle, then measure each case.
  S.beat = async (key, fraction, settle, cases, span, gap) => {
    const rect = document.querySelector('[data-journey-beat="' + key + '"]').getBoundingClientRect()
    const line = rect.top + scrollY + fraction * rect.height
    window.scrollTo({ top: Math.max(0, line - (line > innerHeight ? 0.5 * innerHeight : 0)), behavior: "instant" })
    S.stir(true)
    await pause(settle)
    const rows = []
    for (const [name, skip] of cases) {
      S.skip = skip
      if (gap) await pause(gap)
      const row = await S.watch(span)
      const three = window.__three
      rows.push({ case: name, ...row, ...(three ? { tris: three.gl.info.render.triangles, geometries: three.gl.info.memory.geometries, textures: three.gl.info.memory.textures, programs: three.gl.info.programs.length } : {}) })
    }
    S.skip = {}
    return rows
  }
}

async function main() {
  const flags = ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--enable-webgl", "--hide-scrollbars"]
  if (!args.capped) flags.push("--disable-gpu-vsync", "--disable-frame-rate-limit")
  if (args.gpu) {
    const adapter = require("./site.cjs").adapter(args.gpu)
    if (!adapter.length) console.error(`no "${args.gpu}" adapter in journey.check.json: Chrome chooses`)
    flags.push(...adapter)
  }
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: flags })
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: Number(args.dpr || 1), isMobile: !!args.mobile, hasTouch: !!args.mobile })
  await context.addInitScript(instrument, { lite: !!args.lite, still: !!args.still, kinds: KINDS })
  if (args.noaa) await context.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, options) {
      return real.call(this, kind, kind === "webgl2" ? { ...options, antialias: false } : options)
    }
  })
  const page = await context.newPage()
  if (args.cpu) await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: Number(args.cpu) })
  const errors = []
  page.on("pageerror", (error) => errors.push("PAGE " + error.message.slice(0, 200)))
  const write = (row) => fs.appendFileSync(out, JSON.stringify(row) + "\n")
  fs.writeFileSync(out, "")
  const cases = args.split ? [["as is", {}], ...KINDS.map(([name]) => ["no " + name, { [name]: true }]), ["no offscreen", { off: true }], ["nothing", { all: true }]] : [["as is", {}]]
  let said = false
  for (const route of routes) {
    if (args.startup) {
      await page.goto(base + "/" + (route === "home" ? "" : route), { waitUntil: "commit", timeout: 180000 })
      const rows = await page.evaluate(([steps, step]) => window.__perf.series(steps, step), [Number(args.startup) * 2, 500])
      for (const row of rows) write({ route, ...row })
      console.log(route, "startup", rows.filter((row, index) => index % 4 === 3).map((row) => `${row.at}s ${row.canvas} ${row.drawn}/s`).join(" | "))
      continue
    }
    const started = Date.now()
    await page.goto(base + "/" + (route === "home" ? "" : route) + (typeof args.query === "string" ? args.query : ""), { waitUntil: "load", timeout: 180000 })
    await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 }).catch(() => errors.push("NOT READY " + route))
    const ready = Date.now() - started
    if (args.fix) await page.evaluate(() => window.__three?.set({ setDpr() {} }))
    await page.waitForTimeout(3000)
    if (!said) {
      said = true
      const renderer = await page.evaluate(() => {
        const gl = document.createElement("canvas").getContext("webgl2")
        return gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL)
      })
      console.log(renderer)
      write({ renderer, size: `${width}x${height}`, dpr: Number(args.dpr || 1), args })
    }
    const beats = await page.evaluate(() => [...document.querySelectorAll("[data-journey-beat]")].map((section) => section.dataset.journeyBeat))
    for (const key of beats) {
      for (const fraction of fracs) {
        const rows = await page.evaluate(([beatKey, f, wait, list, span, gap]) => window.__perf.beat(beatKey, f, wait, list, span, gap), [key, fraction, settle, cases, secs * 1000, args.split ? 300 : 0])
        for (const row of rows) write({ route, beat: key, frac: fraction, ...row })
      }
    }
    // The ride: the whole page scrolled through at a steady walk.
    if (!args.noride) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
      await page.waitForTimeout(2500)
      const span = Math.max(4000, beats.length * 1500)
      const ride = page.evaluate((length) => window.__perf.watch(length), span)
      await page.evaluate((length) => new Promise((resolve) => {
        const start = performance.now()
        const end = document.documentElement.scrollHeight - innerHeight
        const step = (now) => {
          const u = Math.min(1, (now - start) / (length - 300))
          window.scrollTo({ top: end * u, behavior: "instant" })
          if (u < 1) window.__perf.frame(step)
          else resolve()
        }
        window.__perf.frame(step)
      }), span)
      write({ route, beat: "(ride)", case: "as is", ...(await ride) })
    }
    await page.evaluate(() => window.__perf.stir(false))
    console.log(route.padEnd(30), `${beats.length} beats`, `ready in ${ready} ms`)
  }
  if (errors.length) console.log([...new Set(errors)].join("\n"))
  await browser.close()
}
main().catch((error) => {
  console.error(error)
  process.exit(1)
})
