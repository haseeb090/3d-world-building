"use client"

import { useEffect, useRef } from "react"
import { asset } from "../journey/asset"
import { drawProduct } from "../journey/product/wrap"
import { SHAPES } from "../journey/world/shapes"

// Where the browser gives no WebGL: the product kit's own 2D picture (product/wrap.js), the one
// a site made by the skill draws then, turning slowly in the page's box. It turns with a drag
// and with the arrow keys while the box has focus; reduced motion holds the turn.
export default function Flat({ product, frame, still }) {
  const canvas = useRef(null)
  useEffect(() => {
    const element = canvas.current
    const box = frame.current
    const context = element.getContext("2d")
    const image = new Image()
    const shape = SHAPES[product.form]
    let turn = -0.35
    let frameId = 0
    let last = 0
    let held = null
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const { width, height } = element.getBoundingClientRect()
      element.width = Math.round(width * dpr)
      element.height = Math.round(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.clearRect(0, 0, width, height)
      // As tall as fits three quarters of the box, and no wider than that either.
      const tall = Math.min(height * 0.74, (width * 0.74 * shape.size[1]) / Math.max(shape.size[0], shape.size[2]))
      drawProduct(context, product, { cx: width / 2, foot: height / 2 + tall / 2, height: tall }, { turn }, { now: image.complete && image.naturalWidth ? image : null }, { cold: product.cold })
    }
    const step = (now) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0
      last = now
      if (!held) turn += dt * 0.32
      draw()
      frameId = requestAnimationFrame(step)
    }
    const down = (event) => {
      held = event.clientX
      box.setPointerCapture?.(event.pointerId)
    }
    const move = (event) => {
      if (held === null) return
      turn += (event.clientX - held) * 0.011
      held = event.clientX
      if (still) draw()
    }
    const up = () => {
      held = null
    }
    const key = (event) => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return
      event.preventDefault()
      turn += event.key === "ArrowLeft" ? -0.4 : 0.4
      draw()
    }
    image.src = asset(product.label)
    image.decode().then(draw, () => {})
    if (still) draw()
    else frameId = requestAnimationFrame(step)
    const watcher = new ResizeObserver(draw)
    watcher.observe(element)
    box.addEventListener("pointerdown", down)
    box.addEventListener("pointermove", move)
    box.addEventListener("pointerup", up)
    box.addEventListener("pointercancel", up)
    box.addEventListener("keydown", key)
    return () => {
      cancelAnimationFrame(frameId)
      watcher.disconnect()
      box.removeEventListener("pointerdown", down)
      box.removeEventListener("pointermove", move)
      box.removeEventListener("pointerup", up)
      box.removeEventListener("pointercancel", up)
      box.removeEventListener("keydown", key)
    }
  }, [product, frame, still])
  return <canvas ref={canvas} className="play-flat" aria-hidden="true" />
}
