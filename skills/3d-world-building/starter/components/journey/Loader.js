"use client"

import { useEffect, useState } from "react"
import Mark from "@/components/brand/Mark"
import { site } from "@/data/site"
import { getReady, watchJourney, watchReady } from "./store"
import "./loader.css"

const FLOOR = 650 // ms: once up, it stays this long, so a quick page never blinks
const DAWN = 240 // ms of first light before the cloud parts
const CLEAR = 720 // ms the parting takes (loader.css)
// It can never stay up: if the scene never says it is ready, it clears anyway.
const GIVE_UP_FIRST = 7000 // from hydration
const GIVE_UP_ROUTE = 10000 // a page that never arrives
const GIVE_UP_SCENE = 3000 // the page has arrived; the scene has not come back up

// The cloud the journey comes down through, at night, warming to first light as the scene gets
// ready, then parting. It is in the server markup, so it is there from the first paint; a click to
// another page of the ride closes it in again until that page's journey has the scene. Decorative
// status only: it never locks the document, focus, pointer or navigation.
// Phases: night (shown), rise (warming while it waits), dawn (ready), clear (parting), off.
export default function Loader({ root }) {
  const [phase, setPhase] = useState("night")
  const [run, setRun] = useState(0)

  useEffect(() => {
    const shell = root.current
    shell.querySelector(".journey-loader").dataset.live = "" // JavaScript is here: the CSS failsafe stands down
    const timers = new Set()
    const later = (work, ms) => timers.add(window.setTimeout(work, ms))
    const cancel = () => {
      timers.forEach((id) => window.clearTimeout(id))
      timers.clear()
    }
    let current = "night"
    const go = (next) => {
      current = next
      setPhase(next)
    }
    let frame = 0
    let shownAt = 0 // first load: it has been up since the first paint
    let waiting = "ready" // after a click: "journey" until the next page has the scene, then "ready"
    let here = window.location.pathname

    const finish = () => {
      if (!waiting) return
      waiting = null
      cancel()
      // A tab in the background draws no frames, but its timers run: the warming below may still
      // be waiting for its frame when the loader clears. It must not arrive afterwards and bring
      // the cloud back up with nothing left to clear it.
      cancelAnimationFrame(frame)
      later(() => {
        go("dawn")
        later(() => {
          go("clear")
          delete shell.dataset.leaving
        }, DAWN)
        later(() => go("off"), DAWN + CLEAR)
      }, Math.max(0, shownAt + FLOOR - performance.now()))
    }

    const rise = () => {
      cancelAnimationFrame(frame)
      // Two frames: night is drawn first, so the warming is a transition from it.
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          if (waiting) go("rise")
        })
      })
    }

    const close = () => {
      cancel()
      shownAt = performance.now()
      waiting = "journey"
      shell.dataset.leaving = ""
      // From nothing it starts again at night; caught while still up, it warms back from where it
      // is, with nothing restarted.
      if (current === "off") {
        setRun((value) => value + 1)
        go("night")
      }
      rise()
      later(finish, GIVE_UP_ROUTE)
    }

    const onClick = (event) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === "_blank") return
      if (link.origin !== window.location.origin || link.pathname === window.location.pathname) return
      here = link.pathname
      close()
    }
    // Back and forward between pages load a page too.
    const onPop = () => {
      const path = window.location.pathname
      if (path === here) return
      here = path
      close()
    }
    const stopJourney = watchJourney(() => {
      if (waiting !== "journey") return
      // The page is here; now only the scene is awaited, and not for long.
      waiting = "ready"
      cancel()
      later(finish, GIVE_UP_SCENE)
    })
    const stopReady = watchReady((ready) => {
      if (ready && waiting === "ready") finish()
    })

    rise()
    if (getReady()) finish()
    else later(finish, GIVE_UP_FIRST)
    document.addEventListener("click", onClick)
    window.addEventListener("popstate", onPop)
    return () => {
      waiting = null // nothing of this run may change the phase after it is gone
      cancel()
      cancelAnimationFrame(frame)
      stopJourney()
      stopReady()
      document.removeEventListener("click", onClick)
      window.removeEventListener("popstate", onPop)
    }
  }, [root])

  return (
    <div className="journey-loader" data-phase={phase} aria-hidden="true">
      <div className="journey-loader__air">
        <div className="journey-loader__stars" />
        <div className="journey-loader__bank journey-loader__bank--high" />
        <div className="journey-loader__bank journey-loader__bank--sea" />
        <div key={run} className="journey-loader__bank journey-loader__bank--near" />
        <div className="journey-loader__status">
          <Mark key={run} className="journey-loader__mark" animated locked={phase === "dawn" || phase === "clear"} />
          <span>{site.loader}</span>
        </div>
      </div>
    </div>
  )
}
