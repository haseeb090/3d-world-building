"use client"

import { useEffect, useRef } from "react"
import { asset } from "../asset"
import "./product.css"
import { drawProduct } from "./wrap"

// A product drawn as a picture in the page's own copy, with no WebGL: a row of flavours, each
// turning under the pointer. The same drawing as the picture with no WebGL (wrap.js), so it
// costs no more than an image.
//
//   <ProductPicture form="can" label="/product/mint.webp" title="The mint can" cold />
//
// `form` and `label` as in PRODUCTS; `turn` the turn it rests at; `title` what it shows, for a
// screen reader (it is an image). Reduced motion: it holds its turn.
export default function ProductPicture({ form = "can", label, title, turn = -0.35, cold = false, kind, size }) {
  const canvas = useRef(null)
  useEffect(() => {
    const element = canvas.current
    const context = element.getContext("2d")
    const image = new Image()
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const product = { form, kind, size }
    let alive = true
    let at = turn
    let aim = turn
    let frame = 0
    let last = 0
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = element.clientWidth
      const height = element.clientHeight
      if (element.width !== Math.round(width * dpr)) element.width = Math.round(width * dpr)
      if (element.height !== Math.round(height * dpr)) element.height = Math.round(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.clearRect(0, 0, width, height)
      drawProduct(context, product, { cx: width / 2, foot: height * 0.9, height: height * 0.8 }, { turn: at }, { now: image.complete ? image : null }, { cold })
    }
    // Eased toward where the pointer asks, by the time between frames.
    const step = (now) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0
      last = now
      at += (aim - at) * (1 - Math.exp(-dt * 6))
      draw()
      frame = Math.abs(aim - at) > 0.001 ? requestAnimationFrame(step) : 0
      if (!frame) last = 0
    }
    const go = () => {
      if (!frame) frame = requestAnimationFrame(step)
    }
    const move = (event) => {
      const box = element.getBoundingClientRect()
      aim = turn + ((event.clientX - box.left) / box.width - 0.5) * Math.PI * 1.6
      if (still) {
        at = aim
        draw()
      } else go()
    }
    const leave = () => {
      aim = turn
      if (still) {
        at = aim
        draw()
      } else go()
    }
    image.src = asset(label)
    image.decode().then(() => alive && draw(), () => {})
    const watcher = new ResizeObserver(draw)
    watcher.observe(element)
    element.addEventListener("pointermove", move)
    element.addEventListener("pointerleave", leave)
    return () => {
      alive = false
      cancelAnimationFrame(frame)
      watcher.disconnect()
      element.removeEventListener("pointermove", move)
      element.removeEventListener("pointerleave", leave)
    }
  }, [form, label, turn, cold, kind, size])
  return <canvas ref={canvas} className="journey-picture" role="img" aria-label={title} />
}
