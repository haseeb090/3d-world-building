"use client"

import { useEffect, useRef } from "react"
import { showing } from "./figures"
import "./effects.css"

// A block of the page (copy, a picture, a card) that opens through a shape the first time it
// comes into view, once, and is plain content from then on.
//
//   <Reveal by="iris" delay={120}>...</Reveal>     by: wipe (the default), iris, blinds, rise, curtain
//                                                   delay: ms after it comes into view
//
// Nothing is hidden that the visitor is already looking at, nor for a visitor who asks for
// reduced motion.

// The blocks still shut, and what each does when it comes into view. They are measured as the
// page scrolls, a frame at a time, and only while one is waiting: a block shut by its own clip
// is not there for an IntersectionObserver, which would never say it had come into view.
const waiting = new Map()
let asked = 0

function look() {
  asked = 0
  for (const [block, show] of waiting) {
    if (showing(block.getBoundingClientRect(), window.innerWidth, window.innerHeight) < 0.25) continue
    waiting.delete(block)
    show()
  }
  if (!waiting.size) listen(false)
}

const ask = () => {
  asked ||= requestAnimationFrame(look)
}

function listen(on) {
  const set = on ? "addEventListener" : "removeEventListener"
  // Captured, so a block that scrolls inside a box of its own is seen too.
  window[set]("scroll", ask, { capture: true, passive: true })
  window[set]("resize", ask)
}

function watch(block, show) {
  if (!waiting.size) listen(true)
  waiting.set(block, show)
  ask()
  return () => {
    if (waiting.delete(block) && !waiting.size) listen(false)
  }
}

export default function Reveal({ by = "wipe", delay = 0, className = "", children }) {
  const ref = useRef(null)
  useEffect(() => {
    const block = ref.current
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const rect = block.getBoundingClientRect()
    // A tenth on screen already, it stays as it is. Nor is a block armed that is too tall ever to
    // be a quarter in view, which would leave it shut for good.
    if (showing(rect, window.innerWidth, window.innerHeight) >= 0.1 || rect.height * 0.25 > window.innerHeight * 0.92) return
    let timer = 0
    const done = (event) => {
      if (event && (event.target !== block || event.propertyName !== "clip-path")) return
      clearTimeout(timer)
      block.removeEventListener("transitionend", done)
      delete block.dataset.armed
      delete block.dataset.shown
    }
    block.dataset.armed = ""
    const unwatch = watch(block, () => {
      block.dataset.shown = ""
      block.addEventListener("transitionend", done)
      timer = setTimeout(done, 1600 + delay)
    })
    return () => {
      unwatch()
      done()
    }
  }, [delay])
  return (
    <div ref={ref} className={`journey-reveal ${className}`.trim()} data-journey-reveal={by} style={{ "--reveal-delay": `${delay}ms` }}>
      {children}
    </div>
  )
}
