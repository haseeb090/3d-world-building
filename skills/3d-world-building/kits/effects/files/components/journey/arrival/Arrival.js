"use client"

import { useEffect, useRef, useState } from "react"
import Mark from "@/components/brand/Mark"
import { site } from "@/data/site"
import { getReady, watchReady } from "../store"
import { ARRIVALS, HOLD, LINES, WAIT, overAfter, wordSize } from "./arrive"
import "./arrival.css"

// How a visit opens. Without this the first page comes up under the loader's plain veil. A
// journey that says how it is arrived at
//
//   arrive: { by: "iris" }                    the night opens in a circle from the site's mark
//   arrive: { by: "frame" }                   the scene shows in a small window, which grows to the whole screen
//   arrive: { by: "type", word: "SOLLUND" }   a word stands across the night (the site's name unless one is given);
//                                             the scene shows through its letters, and the page comes through them
//   arrive: { by: "dots" }                    the night breaks into a field of dots, which shrink away
//   arrive: { by: "rift" }                    the night tears along a slanted line and its halves part
//   arrive: { by: "frame", from: [0.7, 0.5], portrait: [0.5, 0.35] }
//                                             where an iris or a frame opens from, as fractions of the window
//                                             (the product, not the copy), and on a screen held upright
//
// has the page a visit begins on (the one the browser loaded: a change of page is the passage's)
// held under a sheet of the theme's night, the site's mark on it, until the scene has drawn its
// first picture, and then opened. The hero's lines come up one after another as it opens, and
// the site's header with them (it stands over the sheet, so it waits out of sight). The
// sheet is there from the page's first paint (arrival.css puts it up for a page that carries
// `data-journey-arrive`), so nothing of the page shows before it. For a visitor who asks for
// reduced motion, and where no script runs, there is no sheet: the page as the starter shows it.
// Where there is no WebGL it opens on the page's poster and copy.
export default function Arrival({ mode, journey }) {
  // "wait" under the sheet, "open" while it goes, "over" for the rest of the visit.
  const [phase, setPhase] = useState("wait")
  const first = useRef(null) // the journey the visit began on
  const began = useRef(0)
  if (journey && !first.current) first.current = journey
  const arrive = first.current?.arrive
  // `?arrive=dots` in the address shows another way on a page that has an arrival: to choose by eye.
  const asked = arrive && typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("arrive") : null
  const by = arrive && ARRIVALS[asked] ? asked : arrive && ARRIVALS[arrive.by] ? arrive.by : null

  useEffect(() => {
    began.current = performance.now()
  }, [])

  // A visit that began on a page with no arrival has none later, and nor has a visitor who asks
  // for reduced motion. The hero's lines keep the arrival's own time.
  useEffect(() => {
    if (!first.current) return
    if (!by || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setPhase("over")
    const root = document.documentElement.style
    root.setProperty("--journey-arrival-lead", `${ARRIVALS[by].lead}ms`)
    root.setProperty("--journey-arrival-gap", `${LINES.gap}ms`)
    root.setProperty("--journey-arrival-takes", `${LINES.takes}ms`)
  }, [journey, by])

  // Open once the scene has drawn its first picture, the sheet having stood long enough to be
  // seen; at once where there is no scene to wait for; and after WAIT whatever has happened.
  useEffect(() => {
    if (phase !== "wait" || !by) return
    let timer = 0
    const open = () => {
      clearTimeout(timer)
      timer = setTimeout(() => setPhase("open"), Math.max(0, HOLD - (performance.now() - began.current)))
    }
    const check = () => {
      if (getReady()) open()
    }
    const unwatch = watchReady(check)
    check()
    // "html" is also what the page says before it has looked for WebGL: half a second to say otherwise.
    const none = mode === "html" && !first.current.film ? setTimeout(open, 500) : 0
    const giveUp = setTimeout(() => setPhase("open"), WAIT)
    return () => {
      unwatch()
      clearTimeout(timer)
      clearTimeout(none)
      clearTimeout(giveUp)
    }
  }, [phase, by, mode])

  useEffect(() => {
    if (phase !== "open") return
    const done = setTimeout(() => setPhase("over"), overAfter(by))
    return () => clearTimeout(done)
  }, [phase, by])

  if (phase === "over") return null
  const [x, y] = arrive?.from || [0.5, 0.5]
  const [tx, ty] = arrive?.portrait || [0.5, 0.5]
  const word = String(arrive?.word || site.name)
  const { size, length } = wordSize(word)
  const letters = { x: 800, y: 450, fontSize: size, textLength: length, lengthAdjust: "spacing" }
  return (
    <div
      className={`journey-arrival${by ? ` journey-arrival--${by}` : ""}`}
      data-phase={phase}
      aria-hidden="true"
      style={by ? { "--journey-arrival-wide-x": `${x * 100}%`, "--journey-arrival-wide-y": `${y * 100}%`, "--journey-arrival-tall-x": `${tx * 100}%`, "--journey-arrival-tall-y": `${ty * 100}%` } : undefined}
    >
      <div className="journey-arrival__sheet" />
      {by === "type" && (
        <svg className="journey-arrival__type" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" focusable="false">
          <defs>
            {/* The night with the word cut out of it: shut (white) while it waits, a hole once it opens. */}
            <mask id="journey-arrival-letters" maskUnits="userSpaceOnUse" x="-3200" y="-4000" width="8000" height="8900">
              <rect x="-3200" y="-4000" width="8000" height="8900" fill="#fff" />
              <text className="journey-arrival__letters" {...letters}>{word}</text>
            </mask>
          </defs>
          <rect className="journey-arrival__night" x="-3200" y="-4000" width="8000" height="8900" mask="url(#journey-arrival-letters)" />
          <text className="journey-arrival__ink" {...letters}>{word}</text>
        </svg>
      )}
      {by && by !== "type" && (
        <div className="journey-arrival__sign">
          <svg className="journey-arrival__ring" viewBox="0 0 100 100" focusable="false">
            <circle cx="50" cy="50" r="47" pathLength="1" />
          </svg>
          <Mark className="journey-arrival__mark" />
        </div>
      )}
    </div>
  )
}
