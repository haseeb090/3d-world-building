// A card that leans toward the pointer (effects/Tilt.js): how far it leans for where the pointer
// is, and the one loop that moves every card on the page. Plain JavaScript, so the tests can
// hold it; the loop only runs in a browser, when a card is pointed at.
import { atRest, springStep } from "../spring.js"

const clamp = (value) => Math.max(-1, Math.min(1, value))

// The lean for a pointer at `x`, `y` (px, as the event gives them) over a card whose box is
// `rect`: degrees about the X axis and about the Y axis, and where the light falls on it, in
// percent from its top left. The edge nearest the pointer goes away from the viewer, as a card
// pressed there would: on the right half the card turns about Y by up to `max`, on the top half
// it tips about X by up to `max`, and a pointer at a corner (or past it) gives `max` exactly.
export function tiltOf(rect, x, y, max) {
  const across = clamp((x - rect.left - rect.width / 2) / (rect.width / 2))
  const up = clamp((rect.top + rect.height / 2 - y) / (rect.height / 2))
  return { x: up * max, y: across * max, sx: (across + 1) * 50, sy: (1 - up) * 50 }
}

// Every card on the page moves on one loop, which runs only while one of them is on its way
// somewhere and stops itself once all are at rest. Each card's three numbers are springs that
// swing a little past their mark and settle.
const moving = new Set()
let frame = 0
let last = 0

export const tilter = (card) => ({ card, x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, lift: { x: 1, v: 0 }, want: { x: 0, y: 0, lift: 1 } })

// Sends a card toward `to` (from tiltOf), or back to rest when `to` is null.
export function aim(tilt, to) {
  const style = tilt.card.style
  tilt.want = to ? { x: to.x, y: to.y, lift: 1.02 } : { x: 0, y: 0, lift: 1 }
  if (to) {
    style.setProperty("--tilt-sx", `${to.sx}%`)
    style.setProperty("--tilt-sy", `${to.sy}%`)
  }
  style.setProperty("--tilt-on", to ? "1" : "0")
  if (!moving.has(tilt)) {
    moving.add(tilt)
    style.willChange = "transform"
  }
  if (!frame) frame = requestAnimationFrame(tick)
}

// A card that is going away: the loop lets it go.
export const letGo = (tilt) => moving.delete(tilt)

function tick(now) {
  const delta = last ? (now - last) / 1000 : 1 / 60
  last = now
  for (const tilt of moving) {
    const { card, want } = tilt
    springStep(tilt.x, want.x, delta, 170, 15)
    springStep(tilt.y, want.y, delta, 170, 15)
    springStep(tilt.lift, want.lift, delta, 170, 15)
    card.style.setProperty("--tilt-x", `${tilt.x.x.toFixed(3)}deg`)
    card.style.setProperty("--tilt-y", `${tilt.y.x.toFixed(3)}deg`)
    card.style.setProperty("--tilt-lift", tilt.lift.x.toFixed(4))
    if (atRest(tilt.x, want.x) && atRest(tilt.y, want.y) && atRest(tilt.lift, want.lift)) {
      moving.delete(tilt)
      card.style.willChange = ""
    }
  }
  frame = moving.size ? requestAnimationFrame(tick) : 0
  if (!frame) last = 0
}
