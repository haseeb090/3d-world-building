"use client"

import { useEffect, useRef } from "react"
import { asset } from "../asset"
import { stepRide } from "../store"
import { poseTrack } from "../world/pose"
import { shapeOf } from "../world/shapes"
import * as world from "../world/world"
import { showVariant } from "./accent"
import { drawProduct, labelFit } from "./wrap"

// Read through a copy, so a name the world does not export is plain undefined.
const WORLD = { ...world }

// The products with no WebGL: a canvas behind the page on which each is drawn in 2D, posed by
// the journey. Nothing else steps the ride here (the scene is not running), so this does, and
// draws only when the picture would change.
//
// Where it stands: in the box the page keeps for it (`stand`) when the journey frames it there;
// otherwise beside the copy on a wide window, and on a phone in the room over the words that are
// up. Several products stand in a row, in the order of their `at` across the world.
export default function IllusionStage({ journey }) {
  const canvas = useRef(null)
  useEffect(() => {
    // A range standing behind the lead (`beside`) is the scene's depth, not the thing itself.
    const products = (WORLD.PRODUCTS || []).filter((product) => !product.beside).sort((a, b) => a.at[0] - b.at[0])
    const element = canvas.current
    if (!products.length || !element) return
    const context = element.getContext("2d")
    const images = new Map()
    const settled = new Set() // the labels that have come, or never will
    let dirty = true
    const urls = new Set(products.flatMap((product) => [...(product.variants?.length ? product.variants.map((variant) => variant.label) : [product.label]), ...(product.layers || [])].filter((label) => typeof label === "string")))
    for (const url of urls) {
      const image = new Image()
      image.src = asset(url)
      image.decode().then(() => images.set(url, image), () => console.warn(`product picture ${url} was left out`)).then(() => {
        settled.add(url)
        dirty = true
      })
    }
    const items = products.map((product) => ({
      product,
      track: poseTrack(journey.poses?.[product.id] || [], { turn: product.turn ?? 0, peel: product.peel ?? 0, apart: product.apart ?? 0, open: product.open ?? 0, scale: 1, variant: product.variant ?? product.variants?.[0]?.id }),
      pose: {},
      shown: null,
      next: null,
      fade: 1,
    }))
    const pictureOf = (product, id) => (product.variants?.find((variant) => variant.id === id) || product.variants?.[0] || product).label
    let last = performance.now()
    let frame = 0
    let drawn = ""
    let foot = 0 // where a phone's room for it ends
    const tick = (now) => {
      frame = requestAnimationFrame(tick)
      const width = window.innerWidth
      const height = window.innerHeight
      const portrait = width < height
      // A slow machine draws this canvas a few times a second: the ride and the fade keep to the
      // clock up to a quarter of a second a picture, so the flavour on show is the stop's.
      const dt = Math.min((now - last) / 1000, 0.25)
      const ride = stepRide(dt, portrait)
      last = now
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (element.width !== Math.round(width * dpr) || element.height !== Math.round(height * dpr)) {
        element.width = Math.round(width * dpr)
        element.height = Math.round(height * dpr)
        dirty = true
      }
      let fading = false
      for (const item of items) {
        item.track(ride.t, item.pose)
        const wanted = item.pose.variant
        if (item.shown === null) item.shown = wanted
        if (wanted !== item.shown && wanted !== item.next) {
          if (item.next) item.shown = item.next
          item.next = wanted
          item.fade = 0
        }
        if (item.next) {
          item.fade = ride.still ? 1 : Math.min(1, item.fade + dt / 0.32)
          fading = true
          if (item.fade >= 1) {
            item.shown = item.next
            item.next = null
          }
        }
        if (item.product.accent) showVariant(item.next && item.fade > 0.5 ? item.next : item.shown)
      }
      // The room it has: beside the copy, or above a phone's words, or the page's own box.
      const top = Math.max(ride.clear[0], 60) + 16
      if (portrait) {
        const free = Math.min(height * 0.62, ...ride.taken.map((line) => line[1]).filter((y) => y > top + 80)) - 24
        foot = foot && !ride.still && Math.abs(free - foot) > 0.5 ? foot + (free - foot) * Math.min(1, dt * 6) : free
      }
      const key = `${ride.t.toFixed(4)}|${width}x${height}|${ride.stand}|${foot.toFixed(1)}`
      if (!dirty && !fading && key === drawn) return
      dirty = false
      drawn = key
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.clearRect(0, 0, width, height)
      // (Words that reach further across than that share the window with it.)
      let area = portrait ? [16, top, width - 16, foot] : [Math.min(Math.max(ride.clear[1], width * 0.4), width * 0.56) + 24, top, width - 64, height - 40]
      const framed = !portrait && ride.stand && journey.stand ? journey.stand.amount(ride.t) : 0
      if (framed > 0) area = area.map((value, index) => value + (ride.stand[index] - value) * framed)
      const [left, upper, right, lower] = area
      // A product the journey has set at no size (`scale` 0) is not on this page.
      const shown = items.filter((item) => !(typeof item.pose.scale === "number" && item.pose.scale < 0.01))
      const tallest = Math.max(...shown.map((item) => item.product.height))
      const room = (right - left) / Math.max(1, shown.length)
      // How wide and tall each is drawn, against its height: its own width, the flat label beside
      // it once peeled, a box's net once unfolded, the lid lifted above it once apart or opened.
      // Every one fits its room, all at one scale, so a laptop beside a phone keeps its size.
      const laid = shown.map((item) => {
        const shape = shapeOf(item.product.form, item.product)
        const [W, H, D] = shape.size
        const peel = item.pose.peel || 0
        const art = { now: images.get(pictureOf(item.product, item.shown)), next: item.next ? images.get(pictureOf(item.product, item.next)) : null, fade: item.fade, layers: (item.product.layers || []).map((url) => images.get(url)) }
        const fit = labelFit(item.product, art.now)
        const sheet = fit ? peel * ((fit.round * fit.arc) / H) : 0
        const net = shape.kind === "box" ? peel : 0
        const across = (W + net * (shape.label[0] - W)) / H + sheet
        const up = (1 + 0.35 * (item.pose.apart || 0)) * (1 + (net * (shape.label[1] - H)) / H) + (shape.kind === "box" ? ((item.pose.open || 0) * D) / H : 0)
        const size = (item.product.height / tallest) * (typeof item.pose.scale === "number" ? item.pose.scale : 1)
        return { item, shape, art, sheet, net, size, limit: Math.min(((lower - upper) * 0.8) / up, (room * 0.86) / across, room * 1.6) }
      })
      const unit = Math.min(...laid.map(({ limit, size }) => limit / size))
      laid.forEach(({ item, shape, art, sheet, net, size }, index) => {
        const [W, H, D] = shape.size
        const tall = unit * size
        // The net lies to the right of the box's own place (the front stays where it was).
        const cx = left + room * (index + 0.5) - (tall * sheet) / 2 - (tall * net * (shape.label[0] - W)) / H / 2 + (tall * net * D) / H
        drawProduct(context, item.product, { cx, foot: lower - (lower - upper) * 0.08, height: tall }, item.pose, art, { cold: item.product.cold })
      })
      // It fades in (product.css) once what is on show has its label on.
      const label = ({ product, shown: id }) => pictureOf(product, id)
      if (shown.every((item) => !urls.has(label(item)) || settled.has(label(item)))) element.dataset.drawn = ""
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [journey])
  return <canvas ref={canvas} className="journey-illusion" aria-hidden="true" />
}
