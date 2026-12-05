"use client"

import { useEffect, useRef } from "react"
import { aim, letGo, tiltOf, tilter } from "./tilts"
import "./effects.css"

// A card of the page (a panel, a figure the scene does not draw, a price) that leans toward the
// mouse in depth and catches the light, and swings back to rest when the mouse leaves.
//
//   <Tilt max={7} className="price-card">...</Tilt>        max: degrees at the card's corners
//   <span data-tilt-depth="1">...</span>                   inside: stands 12px nearer (1, 2 or 3)
//
// The class is on the outer box, which stays flat and gives the depth; what should lean (a
// background, a border, a radius, a shadow) belongs on `.price-card .journey-tilt__card`. Only a
// mouse moves it: a finger, and a visitor who asks for reduced motion, get the card standing still.
export default function Tilt({ max = 7, className = "", children }) {
  const ref = useRef(null)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const box = ref.current
    const tilt = tilter(box.firstElementChild)
    // Measured on the outer box, which does not lean, so the lean does not move what it is read from.
    const onMove = (event) => event.pointerType === "mouse" && aim(tilt, tiltOf(box.getBoundingClientRect(), event.clientX, event.clientY, max))
    const onLeave = (event) => event.pointerType === "mouse" && aim(tilt, null)
    box.addEventListener("pointerenter", onMove)
    box.addEventListener("pointermove", onMove)
    box.addEventListener("pointerleave", onLeave)
    return () => {
      box.removeEventListener("pointerenter", onMove)
      box.removeEventListener("pointermove", onMove)
      box.removeEventListener("pointerleave", onLeave)
      letGo(tilt)
    }
  }, [max])
  return (
    <div ref={ref} className={`journey-tilt ${className}`.trim()} data-journey-tilt="">
      <div className="journey-tilt__card">
        {children}
        <span className="journey-tilt__sheen" aria-hidden="true" />
      </div>
    </div>
  )
}
