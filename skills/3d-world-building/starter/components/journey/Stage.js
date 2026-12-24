"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Component, Suspense, useEffect, useRef, useState } from "react"
import Scene from "./Scene"
import { plainPicture } from "./renderer"
import { AHEAD } from "./world/once"
import { PICTURE } from "./world/Picture"
import { assetsLoading, atPace, drawDue, drawGap, fitMachine, framePeriod, getRide, holdsStill, newFrames, paceOf, setReady, stepRide } from "./store"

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
  // A picture asked for in the address (`?render=full`) is held as asked: it is not made coarser
  // to keep pace, so a still of it can be judged on a slow machine.
  const asked = useRef(typeof window !== "undefined" && new URLSearchParams(window.location.search).has("render"))
  const pace = useRef({ warmup: 90, frames: 0, time: 0, dpr: 0, top: 0, light: false, calm: 0, hold: 4, tried: false, period: 1 / 60, cut: 0, steady: true })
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
    let rehearsed = 0 // pictures worked out and not drawn since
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
      // A page whose backdrop is a film (journey.film, the film kit) is drawn by that kit's own
      // stage, which also steps the ride. This one rests on its last picture until a page of
      // the scene comes back, and then takes it up as it would any other cut.
      if (getRide().journey?.film) {
        last = now
        held = true
        return
      }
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
        if (shaders) {
          // Schedule the reveal as soon as the scene is hidden. Back can interrupt
          // compilation before the other journey draws even one frame.
          stage.current?.removeAttribute("data-ready")
          setReady(false)
          watch.cut = 4
          watch.hold = 4
          watch.frames = watch.time = 0
        }
        shaders = journey
        compiled = false
        asked = clear = now
        handed = -Infinity
        rehearsed = 0
      }
      if (!compiled) {
        // Whatever stands in the scene is handed to the compiler, again and again: a page's own
        // things arrive a moment after the page does. Twenty times a second is often enough, and
        // on every frame was a couple of hundred times a second on a fast display, with every
        // material's shader worked out afresh each time only to be found already there. In
        // between, what was handed over is asked whether it is ready. The wait is over once
        // nothing has been compiling for a little while and a last handing over finds nothing
        // new, or after six seconds whatever happens (a lost context never answers), and where
        // the browser cannot say, at once. Files the world is still loading are waited for too.
        const unready = (material) => [...(state.gl.properties.get(material).programs?.values() || [])].some((program) => !program.isReady())
        const hand = () => {
          handed = now
          materials = [...AHEAD, [state.scene, false]].flatMap(([thing, onScreen]) => {
            const scene = typeof thing === "function" ? thing() : thing
            // three writes a material's program for where it will be drawn (Picture.js).
            state.gl.setRenderTarget(onScreen ? null : PICTURE.target)
            return scene ? [...state.gl.compile(scene, state.camera)] : []
          })
          state.gl.setRenderTarget(null)
          return materials
        }
        let waiting = (now - handed >= 50 ? hand() : materials).some(unready)
        if (!waiting && now - clear >= 80 && handed !== now) waiting = hand().some(unready)
        if (waiting) clear = now
        const late = now - asked >= 6000
        if ((now - clear < 80 || assetsLoading()) && !late) return
        // Then two pictures are worked out and not drawn. What a page puts on the things it finds in the
        // scene it puts on at its first picture, or at its second where another part has to speak
        // first, and each such thing is a shader more to wait for.
        if (rehearsed < 2) {
          PICTURE.rehearsal = true
          try {
            while (rehearsed < 2) {
              rehearsed += 1
              clock += getRide().still ? 0 : period / 1000
              state.advance(clock)
            }
          } finally {
            PICTURE.rehearsal = false
          }
          if (hand().some(unready) && !late) {
            clear = now
            return
          }
        }
        compiled = true
        materials = []
      }
      const busy = watch.warmup > 0 || watch.cut > 0 || sized !== state.viewport
      const gap = drawGap(now, { busy, focused, seen })
      if (!drawDue(ticks, now - drawn, gap, period)) return
      // Cuts and resize still need a frame in reduced motion. Keep the clock frozen
      // on those frames too, including for custom journey scenes.
      const hold = getRide().still || holdsStill(gap)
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
    if (PICTURE.rehearsal) return
    const watch = pace.current
    if (watch.cut > 0 && --watch.cut === 0) showStage(stage)
    if (watch.warmup > 0) {
      // A few frames in there is a picture: the page lets it come up through the dark.
      if (watch.warmup === 86) showStage(stage)
      // The rest of the warm-up is a second and a half, however few pictures a slow machine
      // draws in it.
      if (watch.warmup > 86) watch.warmup--
      else watch.warmup = ride.still ? 0 : Math.max(0, watch.warmup - Math.max(1, Math.round(delta * 60)))
      watch.dpr = watch.top = state.viewport.dpr
      return
    }
    // A new page or a new window size hands the canvas its full size again, and a screen of another
    // sharpness changes what that is: a machine that was given less keeps what it was given.
    if (state.viewport.dpr !== watch.dpr && !asked.current) {
      watch.dpr = watch.dpr < watch.top ? Math.min(watch.dpr, state.viewport.dpr) : state.viewport.dpr
      watch.top = state.viewport.dpr
      if (state.viewport.dpr !== watch.dpr) state.setDpr(watch.dpr)
    }
    // Only pictures drawn at the usual pace say how fast the machine is, and not those of a cut,
    // which carry the new page's first loads.
    if (!watch.steady || watch.cut > 0 || asked.current) return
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

  componentDidCatch() {
    this.props.onFailure()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function Stage({ lite, onFailure }) {
  const stage = useRef(null)
  const lost = useRef(0)
  const [round, setRound] = useState(0)
  // Leaving the journey pages takes the scene with it: the next stage starts from nothing to show.
  useEffect(() => () => {
    clearTimeout(lost.current)
    setReady(false)
  }, [])
  // A lost context (a phone short of memory, a reset driver) is mostly given back by the browser
  // at once. What the graphics card had worked out for itself is gone all the same (the surfaces, the
  // clouds, the light that comes off things), so the stage starts over, as if just opened. One not
  // given back soon leaves the plain page, not an empty canvas over it.
  const watchContext = ({ gl }) => {
    gl.domElement.addEventListener("webglcontextlost", () => {
      // (A canvas that has left the page is thrown away by losing its context: that is no failure.)
      if (!gl.domElement.isConnected) return
      clearTimeout(lost.current)
      lost.current = setTimeout(onFailure, 3000)
    })
    gl.domElement.addEventListener("webglcontextrestored", () => {
      clearTimeout(lost.current)
      stage.current?.removeAttribute("data-ready")
      setReady(false)
      setRound((before) => before + 1)
    })
  }
  return (
    <div ref={stage} className="journey-stage" aria-hidden="true">
      <StageBoundary onFailure={onFailure}>
        <Canvas
          key={round}
          flat
          frameloop="never"
          // "percentage" is fiber's name for three's PCFShadowMap: the soft type its plain `true` asks for was removed in three 0.187, which warns and uses this one.
          shadows={lite && plainPicture() ? false : "percentage"}
          dpr={lite ? [1, 1.5] : [1, 1.75]}
          // Edges are smoothed in the picture the world is drawn into (Picture.js), not on the canvas.
          gl={{ antialias: false, powerPreference: "high-performance" }}
          camera={{ fov: 50, near: 0.3, far: 12000 }}
          onCreated={watchContext}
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
