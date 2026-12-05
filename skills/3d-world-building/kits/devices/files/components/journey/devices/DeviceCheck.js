"use client"

import { useEffect, useRef, useState } from "react"
import { getReady, getRide, watchReady } from "../store"
import { reportLine, reportRows } from "./report"
import "./devicecheck.css"

// The check a real phone runs on itself. Nothing happens unless the address has ?devicecheck.
// Then the page waits for its scene, rides itself from top to bottom, and shows what it found on
// the device's own screen, with one line the owner can copy and send back. It is the owner's
// reading of their own device: nothing is sent anywhere.
export default function DeviceCheck({ mode }) {
  const [on, setOn] = useState(false)
  useEffect(() => setOn(new URLSearchParams(window.location.search).has("devicecheck")), [])
  return on ? <Check mode={mode} /> : null
}

const DRAWS = ["clear", "drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced", "drawRangeElements"]

// Counts the pictures the scene draws to the screen: a frame of the display in which anything was
// drawn to the stage's own canvas, not into a texture (shadows, a lens pass). It wraps WebGL2's
// calls only while the ride lasts, and gives them back after.
function countPictures() {
  const proto = window.WebGL2RenderingContext?.prototype
  if (!proto) return { tick: () => {}, stop: () => 0 }
  const target = new WeakMap() // the framebuffer each context draws into; none is the screen
  const stage = new WeakMap() // whether a context is the stage's
  const own = (gl) => {
    if (!stage.has(gl)) stage.set(gl, Boolean(gl.canvas?.closest?.(".journey-stage")))
    return stage.get(gl)
  }
  let marked = false
  let drawn = 0
  const saved = { bindFramebuffer: proto.bindFramebuffer }
  proto.bindFramebuffer = function (where, buffer) {
    if (where !== this.READ_FRAMEBUFFER) target.set(this, buffer)
    return saved.bindFramebuffer.call(this, where, buffer)
  }
  for (const name of DRAWS) {
    saved[name] = proto[name]
    proto[name] = function (...args) {
      if (!target.get(this) && own(this)) marked = true
      return saved[name].apply(this, args)
    }
  }
  return {
    tick() {
      if (marked) drawn++
      marked = false
    },
    stop() {
      Object.assign(proto, saved)
      return drawn
    },
  }
}

function rendererName() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2") || document.createElement("canvas").getContext("webgl")
    if (!gl) return ""
    const info = gl.getExtension("WEBGL_debug_renderer_info")
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension("WEBGL_lose_context")?.loseContext()
    return name
  } catch {
    return ""
  }
}

const frame = () => new Promise((done) => requestAnimationFrame(done))
const pause = (ms) => new Promise((done) => setTimeout(done, ms))
const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2)
const WAIT = 30000 // how long a scene may take to come up before the check says it did not

function Check({ mode }) {
  const [phase, setPhase] = useState("waiting")
  const [finding, setFinding] = useState(null)
  const [copied, setCopied] = useState(false)
  const [closed, setClosed] = useState(false)
  const line = useRef(null)
  const latest = useRef(mode)
  const modes = useRef([])

  // The shell starts every page at "html" and settles on its picture a moment later: only what it
  // settles on, and any change after, is kept.
  useEffect(() => {
    latest.current = mode
  }, [mode])

  useEffect(() => {
    let stopped = false
    const errors = []
    const note = (text) => errors.push(String(text).slice(0, 160))
    const onError = (event) => note(event.message || event.error)
    const onRejection = (event) => note("unhandled: " + (event.reason?.message || event.reason))
    const consoleError = console.error
    console.error = (...args) => {
      note(args.map(String).join(" "))
      consoleError.apply(console, args)
    }
    window.addEventListener("error", onError)
    window.addEventListener("unhandledrejection", onRejection)
    let readyAt = getReady() ? performance.now() : null
    const unwatch = watchReady((ready) => {
      if (ready && readyAt === null) readyAt = performance.now()
    })
    let canvas = null
    let lost = false
    let restored = false
    const onLost = () => {
      lost = true
      restored = false
    }
    const onRestored = () => {
      restored = true
    }
    const watchCanvas = () => {
      if (canvas) return
      canvas = document.querySelector(".journey-stage canvas")
      canvas?.addEventListener("webglcontextlost", onLost)
      canvas?.addEventListener("webglcontextrestored", onRestored)
    }
    const keep = () => {
      if (modes.current[modes.current.length - 1] !== latest.current) modes.current.push(latest.current)
    }
    let pictures = null

    ;(async () => {
      if (document.readyState !== "complete") await new Promise((done) => window.addEventListener("load", done, { once: true }))
      await frame()
      await frame()
      window.scrollTo({ top: 0, behavior: "instant" })
      const started = performance.now()
      keep()
      while (!stopped && readyAt === null && latest.current !== "html" && !getRide().journey?.film && performance.now() - started < WAIT) {
        watchCanvas()
        keep()
        await pause(100)
      }
      watchCanvas()
      const waitedMs = performance.now() - started
      await pause(1000) // the first pictures settle before the ride
      if (stopped) return
      setPhase("riding")
      // Down the whole page at about a screen a second and a bit: long enough for the scene to show
      // what it does at its usual pace, short enough to hold still for.
      const top = document.documentElement.scrollHeight - window.innerHeight
      const length = Math.max(4000, (top / window.innerHeight) * 1200)
      pictures = countPictures()
      let asked = 0
      const from = performance.now()
      while (!stopped) {
        const now = await frame()
        pictures.tick()
        asked++
        keep()
        const u = Math.min(1, (now - from) / length)
        window.scrollTo({ top: top * ease(u), behavior: "instant" })
        if (u >= 1) break
      }
      await pause(600)
      const drawn = pictures.stop()
      pictures = null
      if (stopped) return
      keep()
      watchCanvas()
      setFinding({
        ua: navigator.userAgent,
        renderer: rendererName(),
        modes: [...modes.current],
        film: Boolean(getRide().journey?.film),
        readyMs: readyAt,
        waitedMs,
        errors: [...errors],
        lost: lost || Boolean(canvas?.isConnected && canvas.getContext("webgl2")?.isContextLost()),
        restored,
        drawn,
        asked,
        light: Boolean(getRide().light),
        still: Boolean(getRide().still),
        screen: { width: window.innerWidth, height: window.innerHeight, dpr: Math.round(window.devicePixelRatio * 100) / 100 },
      })
      setPhase("done")
    })()

    return () => {
      stopped = true
      pictures?.stop()
      console.error = consoleError
      window.removeEventListener("error", onError)
      window.removeEventListener("unhandledrejection", onRejection)
      canvas?.removeEventListener("webglcontextlost", onLost)
      canvas?.removeEventListener("webglcontextrestored", onRestored)
      unwatch()
    }
  }, [])

  if (closed) return null
  const text = finding ? reportLine(finding) : ""
  // The clipboard is only there on https: on a phone reading the site over the local network the
  // line is selected instead, for the phone's own copy.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      line.current?.focus()
      line.current?.select()
    }
  }
  return (
    <aside className="journey-devicecheck" aria-label="Device check" data-journey-phase={phase}>
      <h2 className="journey-devicecheck__title">Device check</h2>
      {phase !== "done" ? (
        <p className="journey-devicecheck__status" role="status">
          {phase === "waiting" ? "Waiting for the scene to come up." : "Riding the page by itself. Leave the screen alone until it stops."}
        </p>
      ) : (
        <>
          <dl className="journey-devicecheck__rows">
            {reportRows(finding).map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <label className="journey-devicecheck__line">
            The line to send back
            <textarea ref={line} readOnly rows={6} value={text} />
          </label>
          <div className="journey-devicecheck__actions">
            <button type="button" className="journey-devicecheck__copy" onClick={copy}>
              {copied ? "Copied" : "Copy the line"}
            </button>
            <button type="button" onClick={() => setClosed(true)}>
              Close
            </button>
          </div>
          <p className="journey-devicecheck__small">Read on this device only. Nothing is sent anywhere.</p>
        </>
      )}
    </aside>
  )
}
