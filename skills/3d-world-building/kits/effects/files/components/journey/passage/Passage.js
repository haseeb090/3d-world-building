"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { hub } from "../effects/hub"
import { getJourney, getReady, getRide, stirScene, watchJourney, watchReady } from "../store"
import { takenHref } from "./clicks"

// Changes of page that are moves rather than cuts. Without this a page cuts to the next under
// the loader's plain cover. A journey that says how it is left
//
//   leave: { by: "wipe" }                          a sheet of the night, led by a band of the accent, sweeps up over the page
//   leave: { by: "iris", toward: [x, y, z] }       the night closes in on that point of the scene
//   leave: { by: "push", toward: [x, y, z] }       the camera walks on toward that point (a doorway) as the light comes up
//   leave: { by: "rift" }                          the night's two halves meet along a slanted tear, and part on the next page
//   leave: { by: "dots" }                          a field of dots grows over the page until they meet, and shrinks away
//
// has a plain click on a link to another of the site's pages (clicks.js says which) taken over:
// the cover closes within CLOSE ms, the page changes under it, and it opens again once the next
// ride says it is ready (the stage has compiled and drawn it: getReady in store.js), or after
// WAIT ms whatever happens. Back and forward are the browser's and are left alone: they cut, as
// before. For a visitor who asks for reduced motion nothing is taken over: the plain cut. Where
// there is no WebGL the wipe, the rift, the dots and the iris still run (the iris on the link
// that was clicked) and a push is the light coming up alone.
const CLOSE = 400
const OPEN = 650
const WAIT = 6000

export default function Passage({ mode, journey }) {
  const router = useRouter()
  const [cover, setCover] = useState(null) // { by, phase: "closing" | "closed" | "opening", x, y, r }
  const [body, setBody] = useState(null)
  const timer = useRef(0)
  const going = useRef(null) // { left: the journey clicked away from, cut: the stage has gone dark since }
  useEffect(() => setBody(document.body), [])
  // Gone from the ride's pages in the middle of a change: nothing is left half done for the next visit.
  useEffect(() => () => {
    clearTimeout(timer.current)
    timer.current = 0
    going.current = null
    hub.leave = null
  }, [])

  const leave = journey?.leave
  useEffect(() => {
    if (!leave) return
    const onClick = (event) => {
      if (getRide().still || hub.leave) return
      const link = event.target.closest?.("a[href]")
      const href = takenHref(event, link && { href: link.getAttribute("href"), target: link.getAttribute("target"), download: link.hasAttribute("download") }, window.location, process.env.NEXT_PUBLIC_BASE_PATH || "")
      if (!href) return
      // Taken before Next's own link sees it, which then leaves it alone.
      event.preventDefault()
      const box = link.getBoundingClientRect()
      const [x, y] = (leave.by === "iris" && mode !== "html" && hub.aim) || [box.left + box.width / 2, box.top + box.height / 2]
      hub.leave = { by: leave.by, toward: leave.toward, journey: getJourney() }
      going.current = { left: getJourney(), cut: false }
      // The scene is drawn at its full pace through the move.
      stirScene()
      setCover({ by: leave.by, phase: "closing", x, y, r: Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 8 })
      router.prefetch(href)
      timer.current = setTimeout(() => {
        router.push(href)
        setCover((now) => (now ? { ...now, phase: "closed" } : now))
      }, CLOSE)
    }
    window.addEventListener("click", onClick, true)
    return () => window.removeEventListener("click", onClick, true)
  }, [leave, mode, router])

  // Back or forward while the cover closes: the browser's move wins, and the cover waits for it.
  useEffect(() => {
    const onPop = () => {
      if (!timer.current) return
      clearTimeout(timer.current)
      timer.current = 0
      setCover((now) => (now ? { ...now, phase: "closed" } : now))
    }
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])

  // Closed: wait for the next page's ride, then for the stage to have cut to it and drawn it.
  // The cut is watched from the click on, so a quick one is not missed.
  useEffect(
    () =>
      watchReady((ready) => {
        if (!ready && going.current) going.current.cut = true
      }),
    []
  )
  const phase = cover?.phase
  useEffect(() => {
    if (phase !== "closed") return
    timer.current = 0
    const open = () =>
      setCover((now) => (now?.phase === "closed" ? { ...now, phase: "opening", x: window.innerWidth / 2, y: window.innerHeight / 2, r: Math.hypot(window.innerWidth, window.innerHeight) / 2 + 8 } : now))
    const check = () => {
      const next = getJourney()
      if (!going.current || next === going.current.left) return
      // No stage to wait for: the page itself is the picture.
      if (mode === "html" || next?.film || (going.current.cut && getReady())) open()
    }
    const unwatchReady = watchReady(check)
    const unwatchJourney = watchJourney(check)
    const giveUp = setTimeout(open, WAIT)
    check()
    return () => {
      unwatchReady()
      unwatchJourney()
      clearTimeout(giveUp)
    }
  }, [phase, mode])

  useEffect(() => {
    if (phase !== "opening") return
    hub.leave = null
    going.current = null
    const done = setTimeout(() => setCover(null), OPEN)
    return () => clearTimeout(done)
  }, [phase])

  if (!body || !cover) return null
  return createPortal(
    <div
      className={`journey-passage journey-passage--${cover.by}`}
      data-phase={cover.phase}
      aria-hidden="true"
      style={{ "--journey-passage-x": `${cover.x}px`, "--journey-passage-y": `${cover.y}px`, "--journey-passage-r": `${cover.r}px` }}
    />,
    body
  )
}
