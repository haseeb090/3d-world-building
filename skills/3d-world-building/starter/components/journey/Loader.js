"use client"

import { useEffect, useState } from "react"
import Mark from "@/components/brand/Mark"
import { site } from "@/data/site"
import { getReady, watchJourney, watchReady } from "./store"
import "./loader.css"

const FLOOR = 650 // ms: once up, it stays this long, so a quick page never blinks
const HOLD = 240 // ms it holds once the scene is ready, before it lifts
const CLEAR = 720 // ms the lifting takes (loader.css)
// It can never stay up: if the scene never says it is ready, it clears anyway.
const GIVE_UP_FIRST = 7000 // from hydration
const GIVE_UP_ROUTE = 10000 // a page that never arrives
const GIVE_UP_SCENE = 3000 // the page has arrived; the scene has not come back up

// A plain cover over the page while the scene loads, lifted once the scene has a picture. It is in
// the server markup, so it is there from the first paint; a click to another journey page puts it
// back until that page's journey has the scene. Decorative status only: it never locks the
// document, focus, pointer or navigation. How it looks is the site's (loader.css).
// Phases: cover (shown), wait (shown, waiting on the scene), ready, clear (lifting), off.
export default function Loader({ root }) {
  const [phase, setPhase] = useState("cover")

  useEffect(() => {
    const shell = root.current
    shell.querySelector(".journey-loader").dataset.live = "" // JavaScript is here: the CSS failsafe stands down
    const timers = new Set()
    const later = (work, ms) => timers.add(window.setTimeout(work, ms))
    const cancel = () => {
      timers.forEach((id) => window.clearTimeout(id))
      timers.clear()
    }
    let current = "cover"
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
      // A tab in the background draws no frames, but its timers run: the wait below may still be
      // waiting for its frame when the loader clears. It must not arrive afterwards and bring the
      // cover back up with nothing left to clear it.
      cancelAnimationFrame(frame)
      later(() => {
        go("ready")
        later(() => {
          go("clear")
          delete shell.dataset.leaving
        }, HOLD)
        later(() => go("off"), HOLD + CLEAR)
      }, Math.max(0, shownAt + FLOOR - performance.now()))
    }

    const wait = () => {
      cancelAnimationFrame(frame)
      // Two frames: the cover is drawn first, so a loader that styles the wait can transition to it.
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          if (waiting) go("wait")
        })
      })
    }

    const close = () => {
      cancel()
      shownAt = performance.now()
      waiting = "journey"
      shell.dataset.leaving = ""
      // From nothing it covers again; caught while still up, it carries on from where it is.
      if (current === "off") go("cover")
      wait()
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

    wait()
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
        <div className="journey-loader__status">
          <Mark className="journey-loader__mark" />
          <span>{site.loader}</span>
        </div>
      </div>
    </div>
  )
}
