"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Component, Suspense, useEffect, useRef } from "react"
import Scene from "./Scene"
import { atPace, drawDue, drawGap, fitMachine, framePeriod, getRide, holdsStill, newFrames, paceOf, setReady, stepRide } from "./store"

function showStage(stage) {
  stage.current?.setAttribute("data-ready", "")
  setReady(true)
}

// Runs before every scene's own frame work, so they all read the same eased timeline. It also
// watches the frame rate: a machine that cannot keep up gets the lighter picture and then a
// softer one, not a slower ride, and both back when the going gets lighter (fitMachine in
// store).
// And it says when a picture is drawn at all: the canvas does not draw of its own accord
// (`frameloop="never"`), because nothing the visitor is doing needs a new one on every frame a
// fast display shows (see drawGap in store).
function Driver({ stage }) {
  const pace = useRef({ warmup: 90, frames: 0, time: 0, dpr: 0, top: 0, light: false, calm: 0, hold: 4, tried: false, period: 1 / 60, riding: null, cut: 0, steady: true })
  const get = useThree((state) => state.get)

  useEffect(() => {
    const watch = pace.current
    let frame = 0
    let last = 0 // the display's last frame, drawn or not
    let drawn = 0 // the last one drawn
    let ticks = 0 // frames the display has shown since
    let clock = 0 // the scene's own time, in seconds: it stops while the scene holds still
    let held = true // the last picture was a held one: time picks up from it without a jump
    let period = 1000 / 60 // ms between the display's frames, measured (framePeriod in store)
    const frames = newFrames()
    let sized = null // the canvas as it was last drawn: a resized one is empty until drawn again
    let shaders = false // the journey whose shaders were last asked for
    let compiled = false // and whether they are ready
    let asked = 0 // when they were asked for
    let clear = 0 // when something was last still compiling
    let handed = -Infinity // when the scene was last handed to the compiler
    let materials = [] // and what it was handed
    let seen = performance.now()
    let focused = document.hasFocus()
    const here = () => {
      seen = performance.now()
    }
    const onFocus = () => {
      focused = true
      here()
    }
    const onBlur = () => {
      focused = false
    }
    const tick = (now) => {
      frame = requestAnimationFrame(tick)
      const since = now - last
      period = framePeriod(frames, since, drawn === last)
      watch.period = paceOf(period) / 1000 // the pace pictures are asked for at, in seconds
      last = now
      // A second or more and the display was away (a hidden tab). Anything less is a slow
      // picture, and counts as one: the machine that draws ten a second is the one that most
      // needs its time told truly.
      if (!(since < 1000)) held = true
      ticks += 1
      const state = get()
      // three compiles a material's shaders the first time it is drawn, and waits for them: a
      // frozen page, for seconds on a slow machine. Asked for ahead (before the first picture,
      // and again when another page brings things of its own into the scene) the browser
      // compiles them in the background and the loader keeps moving. Nothing is drawn meanwhile.
      const journey = getRide().journey
      if (shaders !== journey) {
        shaders = journey
        if (watch.riding && watch.riding !== journey) {
          // The cut to the new page starts here, out of sight; the frame work below finishes it.
          stage.current?.removeAttribute("data-ready")
          setReady(false)
        }
        compiled = false
        asked = clear = now
        handed = -Infinity
      }
      if (!compiled) {
        // Whatever stands in the scene is handed to the compiler, again and again: a page's own
        // things arrive a moment after the page does. Twenty times a second is often enough, and
        // on every frame was a couple of hundred times a second on a fast display, with every
        // material's shader worked out afresh each time only to be found already there. In
        // between, what was handed over is asked whether it is ready. The wait is over once
        // nothing has been compiling for a little while and a last handing over finds nothing
        // new, or after six seconds whatever happens (a lost context never answers), and where
        // the browser cannot say, at once.
        const unready = (material) => {
          const program = state.gl.properties.get(material).currentProgram
          return program && !program.isReady()
        }
        const hand = () => {
          handed = now
          materials = [...state.gl.compile(state.scene, state.camera)]
          return materials
        }
        let waiting = (now - handed >= 50 ? hand() : materials).some(unready)
        if (!waiting && now - clear >= 80 && handed !== now) waiting = hand().some(unready)
        if (waiting) clear = now
        if (now - clear < 80 && now - asked < 6000) return
        compiled = true
        materials = []
      }
      const busy = watch.warmup > 0 || watch.cut > 0 || sized !== state.viewport
      const gap = drawGap(now, { busy, focused, seen })
      if (!drawDue(ticks, now - drawn, gap, period)) return
      const hold = holdsStill(gap)
      clock += hold ? 0 : held ? period / 1000 : Math.min((now - drawn) / 1000, 0.1)
      watch.steady = atPace(gap) && !hold
      held = hold
      drawn = now
      ticks = 0
      sized = state.viewport
      state.advance(clock)
    }
    frame = requestAnimationFrame(tick)
    const signs = ["keydown", "pointerdown", "touchstart", "wheel"]
    signs.forEach((sign) => window.addEventListener(sign, here, { passive: true }))
    window.addEventListener("focus", onFocus)
    window.addEventListener("blur", onBlur)
    return () => {
      cancelAnimationFrame(frame)
      signs.forEach((sign) => window.removeEventListener(sign, here))
      window.removeEventListener("focus", onFocus)
      window.removeEventListener("blur", onBlur)
    }
  }, [get, stage])

  useFrame((state, delta) => {
    const ride = stepRide(delta, state.size.width < state.size.height)
    const watch = pace.current
    // Another page has taken the scene over: it cuts to that page's rail out of sight, under the
    // loader's cover, and shows again a few frames later, once it is drawn there.
    if (watch.riding !== ride.journey) {
      if (watch.riding) {
        stage.current?.removeAttribute("data-ready")
        setReady(false)
        watch.cut = 4
        watch.hold = 4 // what the last page could not carry, this one may
        watch.frames = watch.time = 0 // and the old page's pictures are no measure of the new one
      }
      watch.riding = ride.journey
    }
    if (watch.cut > 0 && --watch.cut === 0) showStage(stage)
    if (watch.warmup > 0) {
      // A few frames in there is a picture: the page lets it come up through the dark.
      if (watch.warmup === 86) showStage(stage)
      // The rest of the warm-up is a second and a half, however few pictures a slow machine
      // draws in it.
      watch.warmup = watch.warmup > 86 ? watch.warmup - 1 : Math.max(0, watch.warmup - Math.max(1, Math.round(delta * 60)))
      watch.dpr = watch.top = state.viewport.dpr
      return
    }
    // Only pictures drawn at the usual pace say how fast the machine is, and not those of a cut,
    // which carry the new page's first loads.
    if (!watch.steady || watch.cut > 0) return
    watch.frames += 1
    watch.time += delta
    // Fifty pictures, or a second's worth: a slow machine is not kept waiting for its fifty.
    if (watch.frames < 50 && (watch.time < 1 || watch.frames < 5)) return
    const mean = watch.time / watch.frames
    watch.frames = 0
    watch.time = 0
    const dpr = watch.dpr
    fitMachine(watch, mean, watch.period, Math.abs(ride.speed) > 1e-4)
    ride.light = watch.light
    if (watch.dpr !== dpr) state.setDpr(watch.dpr)
  }, -10)
  return null
}

// No WebGL, or a lost context: the copy still reads over the page's own background.
class StageBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function Stage({ lite }) {
  const stage = useRef(null)
  // Leaving the journey pages takes the scene with it: the next stage starts from nothing to show.
  useEffect(() => () => setReady(false), [])
  return (
    <div ref={stage} className="journey-stage" aria-hidden="true">
      <StageBoundary>
        <Canvas
          flat
          frameloop="never"
          shadows={!lite}
          dpr={lite ? [1, 1.25] : [1, 1.75]}
          gl={{ antialias: !lite, powerPreference: "high-performance" }}
          camera={{ fov: 50, near: 0.3, far: 12000 }}
        >
          <Driver stage={stage} />
          <Suspense fallback={null}>
            <Scene lite={lite} />
          </Suspense>
        </Canvas>
      </StageBoundary>
    </div>
  )
}
