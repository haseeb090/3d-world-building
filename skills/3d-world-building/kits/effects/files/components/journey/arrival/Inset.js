"use client"

import { useEffect } from "react"
import { getRide } from "../store"
import { insetAt } from "./arrive"
import "./arrival.css"

// A scene that draws in from the screen's edges as the page goes on. A journey that gives
//
//   inset: [[at("hero", 0), 0], [at("more", 0.3), 0.05]]
//
// has the scene whole at the first stop and, by the second, in a window with rounded corners a
// twentieth of the screen's shorter side in from every edge, the theme's night round it
// (eased between stops, held before the first and after the last). Notes are placed by the
// scene, not by its window: keep the inset small, a twentieth or so, and they stay inside it.
export default function Inset({ journey }) {
  const stops = journey?.inset
  useEffect(() => {
    const backdrop = document.querySelector(".journey-backdrop")
    if (!stops || !backdrop) return
    let frame = 0
    let last = -1
    const tick = () => {
      const now = Math.round(insetAt(stops, getRide().t) * 1000) / 1000
      if (now !== last) backdrop.style.setProperty("--journey-inset", String((last = now)))
      frame = requestAnimationFrame(tick)
    }
    backdrop.dataset.journeyInset = ""
    tick()
    return () => {
      cancelAnimationFrame(frame)
      delete backdrop.dataset.journeyInset
      backdrop.style.removeProperty("--journey-inset")
    }
  }, [stops])
  return null
}
