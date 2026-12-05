// The page's pictures as the scene draws them (world/Pictures.js): where a figure's box lies in
// the canvas, what part of its image shows, and how its ripples, its wipe and its lens run.
// Plain JavaScript, so the tests can hold it.
import { springStep } from "../spring.js"

// A box of the page (getBoundingClientRect, CSS px) as it lies in a canvas `width` by `height`
// that covers the window: [left, top, width, height] in the canvas's own units, -1 to 1, y up.
export function canvasBox(rect, width, height) {
  return [(rect.left / width) * 2 - 1, 1 - (rect.top / height) * 2, (rect.width / width) * 2, (rect.height / height) * 2]
}

// How much of a box is on screen, 0 to 1 of its area.
export function showing(rect, width, height) {
  const across = Math.max(0, Math.min(rect.left + rect.width, width) - Math.max(rect.left, 0))
  const down = Math.max(0, Math.min(rect.top + rect.height, height) - Math.max(rect.top, 0))
  return rect.width > 0 && rect.height > 0 ? (across * down) / (rect.width * rect.height) : 0
}

// The part of an image `iw` by `ih` that an <img> with `object-fit: cover` shows in a box `bw`
// by `bh`: [x, y, w, h] in the image's own pixels, centred, as the browser crops it.
export function coverCrop(iw, ih, bw, bh) {
  const scale = Math.max(bw / iw, bh / ih)
  const w = bw / scale
  const h = bh / scale
  return [(iw - w) / 2, (ih - h) / 2, w, h]
}

// Ripples. Each drop is a ring that runs out from where it fell and dies away: [x, y] in px of
// the picture (from its top left), the scene's clock when it fell, and how hard, 0 to 1.
export const DROPS = 6 // how many may run at once (the shader's array)
export const RIPPLE = 2.2 // seconds a drop runs before the picture is flat again
export const STEP = 18 // px the pointer travels over a picture between one drop and the next

// Where the next drop goes in the ring of DROPS, and whether the picture still moves at `now`.
export const nextDrop = (count) => count % DROPS
export const rippling = (drops, now) => drops.some((drop) => drop[3] > 0 && now - drop[2] < RIPPLE)

// The wipe a picture arrives with: 0 before it starts, 1 once it has run (WIPE seconds), eased.
export const WIPE = 1.1
export function wiped(age) {
  const u = Math.min(1, Math.max(0, age / WIPE))
  return u * u * (3 - 2 * u)
}

// Lean: a picture bends and stretches with the speed of the scroll, px a second, toward
// -1..1 at LEAN px a second. Eased by `delta` seconds so a wheel's steps do not jolt it, and
// put to rest outright once it is too small to see.
export const LEAN = 2600
export function leanToward(lean, speed, delta) {
  const want = Math.max(-1, Math.min(1, speed / LEAN))
  const next = lean + (want - lean) * (1 - Math.exp(-Math.min(delta, 0.1) * 8))
  return want === 0 && Math.abs(next) < 0.003 ? 0 : next
}

// The lens a picture with a second one under it opens where the pointer is (Picture's `under`).
// Its radius in CSS px: what the page asks for (`lens`), or else 0.28 of the picture's shorter
// side, and never more than 0.45 of that side, so some of the first picture always shows round it.
export function lensRadius(width, height, asked) {
  const side = Math.min(width, height)
  return Math.min(side * 0.45, asked > 0 ? asked : side * 0.28)
}

// The lens's radius is a spring, { x, v }: it opens a touch past its size and settles, and shuts
// the same way. Open, it keeps the picture drawn by the scene; under half a px it is shut.
export const lensStep = (lens, radius, delta) => springStep(lens, radius, delta, 170, 16)
export const lensOpen = (lens) => lens.x > 0.5

// Seconds a tap holds the lens open where it fell, on a screen with no pointer to hover with.
export const LENS_TAP = 2.6
