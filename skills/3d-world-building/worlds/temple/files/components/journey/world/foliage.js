// Foliage, drawn stroke by stroke on a canvas as the page opens: a cedar's bough hanging, whole
// cedars for the wood in the mist, a maple's spray of leaves, ferns, sword leaves, and mist. Needles are finer than any
// triangle this scene could spend on them, and what is seen of them is their outline.
import * as THREE from "three"
import { seeded } from "./build.js"

const mix = (a, b, u) => a + (b - a) * u
const grey = (value) => {
  const v = Math.round(255 * Math.min(1, Math.max(0, value)))
  return `rgb(${v},${v},${v})`
}

// A bough from the left edge of its box to the right, sagging and turned up at its end, hung on
// both sides with ropes of short needles.
export function drawBough(ctx, x, y, w, h, seed = 1) {
  const random = seeded(seed * 911 + 3)
  const between = (a, b) => mix(a, b, random())
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.lineCap = "round"
  const stem = (u) => [x + w * mix(0.01, 0.94, u), y + h * (0.3 + 0.2 * Math.sin(u * 2.6) - 0.12 * u * u)]
  const rope = (from, angle, long, shade) => {
    // A hanging twig: it sags as it goes, and its needles stand out all along it.
    let [px, py] = from
    let turn = angle
    const steps = Math.max(6, Math.round((long / w) * 190))
    for (let step = 0; step < steps; step++) {
      const u = step / steps
      turn += (Math.PI / 2 - turn) * 0.045
      px += Math.cos(turn) * (long / steps)
      py += Math.sin(turn) * (long / steps)
      const needle = mix(0.05, 0.016, u) * w * between(0.45, 1.25)
      for (const side of [-1, 1]) {
        const out = turn + side * between(0.2, 1.15)
        ctx.strokeStyle = grey(shade * between(0.5, 1.25) * mix(0.7, 1.15, u))
        ctx.lineWidth = w * between(0.0028, 0.0052)
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.quadraticCurveTo(px + Math.cos(out) * needle * 0.6, py + Math.sin(out) * needle * 0.6, px + Math.cos(mix(out, turn, 0.55)) * needle, py + Math.sin(mix(out, turn, 0.55)) * needle)
        ctx.stroke()
      }
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    for (let index = 0; index < 34; index++) {
      const u = (index + random()) / 34
      const from = stem(u)
      const long = h * mix(0.62, 0.16, u) * Math.min(1, 0.35 + u * 3.2) * between(0.55, 1.1)
      const side = random() < 0.66 ? 1 : -1
      const angle = side > 0 ? between(0.25, 1.15) : -between(0.1, 0.7)
      rope(from, angle, long * (side > 0 ? 1 : 0.42), mix(0.42, 0.9, layer / 2) * between(0.8, 1.1))
    }
  }
  ctx.strokeStyle = grey(0.3)
  ctx.beginPath()
  for (let step = 0; step <= 20; step++) ctx[step ? "lineTo" : "moveTo"](...stem(step / 20))
  ctx.lineWidth = w * 0.011
  ctx.stroke()
  ctx.restore()
}

// A whole cedar, from its foot at the bottom of the box to its top: a bare trunk, then boughs, each
// one of `stamps` (canvases a bough was drawn on) set down smaller and paler toward the top.
export function drawCedar(ctx, x, y, w, h, stamps, seed = 1) {
  const random = seeded(seed * 577 + 11)
  const between = (a, b) => mix(a, b, random())
  const middle = x + w / 2
  const clear = between(0.3, 0.4)
  const lean = between(-0.012, 0.012) * w
  const at = (u) => middle + lean * Math.sin(u * 5)
  const trunk = ctx.createLinearGradient(middle - w * 0.05, 0, middle + w * 0.05, 0)
  trunk.addColorStop(0, grey(0.62))
  trunk.addColorStop(0.5, grey(0.4))
  trunk.addColorStop(1, grey(0.26))
  ctx.fillStyle = trunk
  ctx.beginPath()
  const half = (u) => w * 0.062 * (1 - 0.9 * u) + w * 0.035 * Math.exp(-u * 60)
  for (let step = 0; step <= 24; step++) ctx.lineTo(at(step / 24) - half(step / 24), y + h * (1 - step / 24))
  for (let step = 24; step >= 0; step--) ctx.lineTo(at(step / 24) + half(step / 24), y + h * (1 - step / 24))
  ctx.fill()
  const count = 210
  const own = [random() * 9, random() * 9]
  for (let index = 0; index < count; index++) {
    const u = (index + random()) / count
    const up = mix(clear, 0.985, u ** 0.92)
    // Widest a third of the way up its crown and pointed, each side with gaps of its own where
    // boughs were lost.
    const side = random() < 0.5 ? 0 : 1
    const lump = 0.82 + 0.2 * Math.sin(u * 23 + own[side]) + 0.14 * Math.sin(u * 51 + own[side] * 3)
    const long = w * 0.46 * Math.min(1, 0.5 + u * 2.2) * (1 - u) ** 0.66 * lump * between(0.55, 1.15) + w * 0.035
    const droop = mix(0.5, -0.5, u) + between(-0.28, 0.28)
    const stamp = stamps[Math.floor(random() * stamps.length)]
    ctx.save()
    ctx.translate(at(up), y + h * (1 - up))
    ctx.scale(side ? 1 : -1, 1)
    ctx.rotate(droop)
    ctx.filter = `brightness(${mix(0.6, 1.1, u ** 0.8) * between(0.7, 1.25)})`
    const tall = long * between(0.62, 0.95)
    ctx.drawImage(stamp, -long * 0.04, -tall * 0.34, long, tall)
    ctx.restore()
  }
  ctx.filter = "none"
}

// A maple's spray: a twig from the left edge of its box, its side twigs, and leaves of seven points
// lying all along them, the lower ones in shade. `tones` is [in shade, in light, at the tips].
const POINTS = [[-2.35, 0.4], [-1.55, 0.7], [-0.76, 0.93], [0, 1], [0.76, 0.93], [1.55, 0.7], [2.35, 0.4]]
function leafShape(ctx, size) {
  const to = (a, r) => [Math.cos(a) * r * size, Math.sin(a) * r * size]
  ctx.beginPath()
  ctx.moveTo(...to(-2.85, 0.13))
  POINTS.forEach(([a, r], index) => {
    const notch = index < POINTS.length - 1 ? to((a + POINTS[index + 1][0]) / 2, 0.27) : to(2.85, 0.13)
    ctx.quadraticCurveTo(...to(a - 0.17, r * 0.6), ...to(a, r))
    ctx.quadraticCurveTo(...to(a + 0.17, r * 0.6), ...notch)
  })
  ctx.closePath()
}
export function drawMaple(ctx, x, y, w, h, tones, seed = 1) {
  const random = seeded(seed * 389 + 17)
  const between = (a, b) => mix(a, b, random())
  const [shade, light, tip] = tones.map((tone) => new THREE.Color(tone).convertLinearToSRGB().toArray())
  const css = (from, to, u, by) => `rgb(${from.map((value, axis) => Math.round(255 * Math.min(1, mix(value, to[axis], u) * by))).join()})`
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  const stem = (u) => [x + w * 0.93 * u, y + h * (0.5 + 0.045 * Math.sin(u * 4))]
  const twigs = [[stem(0), stem(0.97)]]
  for (let index = 0; index < 14; index++) {
    const u = 0.04 + 0.82 * (index / 14)
    const from = stem(u)
    const turn = (index % 2 ? 1 : -1) * between(0.55, 1.15)
    const long = w * mix(0.5, 0.22, u) * between(0.8, 1.1)
    twigs.push([from, [from[0] + Math.cos(turn) * long, from[1] + Math.sin(turn) * long]])
  }
  ctx.strokeStyle = "#2a1c18"
  ctx.lineCap = "round"
  for (const [from, to] of twigs) {
    ctx.lineWidth = w * 0.0045
    ctx.beginPath()
    ctx.moveTo(...from)
    ctx.lineTo(...to)
    ctx.stroke()
  }
  const count = 150
  for (let index = 0; index < count; index++) {
    const [from, to] = twigs[index % twigs.length]
    const u = between(0.1, 1)
    const size = Math.min(w * between(0.052, 0.08), h * 0.09)
    const over = index / count
    ctx.save()
    ctx.translate(mix(from[0], to[0], u) + between(-0.02, 0.02) * w, mix(from[1], to[1], u) + between(-0.03, 0.03) * h)
    ctx.rotate(Math.atan2(to[1] - from[1], to[0] - from[0]) + between(-1.1, 1.1))
    ctx.scale(1, between(0.55, 1))
    leafShape(ctx, size)
    const bright = mix(0.6, 1.08, over) * between(0.85, 1.1)
    const lit = Math.min(1, Math.max(0, over * 0.75 + between(-0.2, 0.35)))
    const paint = ctx.createRadialGradient(0, 0, 0, 0, 0, size)
    paint.addColorStop(0, css(shade, light, lit * 0.7, bright * 0.86))
    paint.addColorStop(0.55, css(shade, light, lit, bright))
    paint.addColorStop(1, css(light, tip, lit, bright * 1.05))
    ctx.fillStyle = paint
    ctx.fill()
    ctx.strokeStyle = css(shade, light, lit * 0.3, bright * 0.6)
    ctx.lineWidth = Math.max(0.6, size * 0.022)
    ctx.beginPath()
    for (const [a, r] of POINTS) (ctx.moveTo(0, 0), ctx.lineTo(Math.cos(a) * r * size * 0.8, Math.sin(a) * r * size * 0.8))
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
}

// A fern's frond, its foot at the left edge of its box: pairs of leaflets with toothed edges, the
// longest a third of the way along.
export function drawFern(ctx, x, y, w, h, seed = 1) {
  const random = seeded(seed * 271 + 9)
  const between = (a, b) => mix(a, b, random())
  const rib = (u) => [x + w * mix(0.01, 0.98, u), y + h * (0.5 + 0.02 * Math.sin(u * 5 + seed))]
  ctx.lineCap = "round"
  ctx.strokeStyle = "#39401f"
  ctx.lineWidth = h * 0.016
  ctx.beginPath()
  for (let step = 0; step <= 12; step++) ctx[step ? "lineTo" : "moveTo"](...rib(step / 12))
  ctx.stroke()
  const pairs = 32
  for (let index = 0; index < pairs; index++) {
    const u = 0.1 + 0.89 * (index / pairs)
    const long = h * 0.47 * Math.min(1, u * 2.6 + 0.12) * (1 - u) ** 0.62 * between(0.9, 1.06)
    const wide = w * 0.019 * mix(1, 0.6, u)
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(...rib(u))
      ctx.rotate(side * (mix(1.4, 0.9, u) + between(-0.06, 0.06)))
      const half = (v) => wide * (1 - v) ** 0.6
      const teeth = 10
      ctx.beginPath()
      ctx.moveTo(0, 0)
      for (let tooth = 0; tooth < teeth; tooth++) ctx.quadraticCurveTo(long * ((tooth + 0.7) / teeth), -half(tooth / teeth) * 1.3, long * ((tooth + 1) / teeth), -half((tooth + 1) / teeth) * 0.42)
      for (let tooth = teeth; tooth > 0; tooth--) ctx.quadraticCurveTo(long * ((tooth - 0.3) / teeth), half((tooth - 1) / teeth) * 1.3, long * ((tooth - 1) / teeth), half((tooth - 1) / teeth) * 0.42)
      const bright = between(0.8, 1.15) * mix(0.75, 1.1, u)
      const paint = ctx.createLinearGradient(0, 0, long, 0)
      for (const [stop, [r, g, blue]] of [[0, [34, 62, 30]], [0.6, [78, 116, 46]], [1, [142, 160, 72]]]) paint.addColorStop(stop, `rgb(${[r, g, blue].map((value) => Math.round(value * bright)).join()})`)
      ctx.fillStyle = paint
      ctx.fill()
      ctx.restore()
    }
  }
}

// A clump of sword leaves standing in the shallows, fanned out from the foot of its box, some of
// them already turning.
export function drawBlades(ctx, x, y, w, h, seed = 1) {
  const random = seeded(seed * 149 + 21)
  const between = (a, b) => mix(a, b, random())
  for (let index = 0; index < 26; index++) {
    const lean = between(-1, 1)
    const [long, half] = [h * between(0.5, 0.96) * (1 - 0.22 * Math.abs(lean)), w * between(0.011, 0.02)]
    const foot = x + w * (0.5 + lean * 0.12)
    const at = (u) => [foot + w * lean * (0.1 * u + 0.24 * u * u * u), y + h - long * (u - 0.1 * Math.abs(lean) * u ** 4)]
    const bright = mix(0.5, 1.1, index / 26) * between(0.85, 1.1)
    const turned = random() < 0.3
    const paint = ctx.createLinearGradient(0, y + h, 0, y + h - long)
    for (const [stop, tone] of [[0, [24, 44, 26]], [0.55, turned ? [112, 116, 44] : [62, 98, 42]], [1, turned ? [204, 160, 62] : [128, 150, 66]]]) paint.addColorStop(stop, `rgb(${tone.map((value) => Math.round(value * bright)).join()})`)
    ctx.fillStyle = paint
    ctx.beginPath()
    for (let step = 0; step <= 14; step++) ctx.lineTo(at(step / 14)[0] - half * (1 - (step / 14) ** 3), at(step / 14)[1])
    for (let step = 14; step >= 0; step--) ctx.lineTo(at(step / 14)[0] + half * (1 - (step / 14) ** 3), at(step / 14)[1])
    ctx.fill()
  }
}

// A bank of mist: soft puffs, thickest low down, that fade out before the edges of the picture. In
// half floats: a canvas has too few greys for something this soft drawn this large.
export function mistPicture(wide = 128, high = 64) {
  const random = seeded(64)
  const between = (a, b) => mix(a, b, random())
  const puffs = Array.from({ length: 70 }, () => [between(0.1, 0.9) * 2, 0.12 + 0.6 * random() ** 1.7, between(0.1, 0.26), between(0.12, 0.34)])
  const ease = THREE.MathUtils.smoothstep
  const data = new Uint16Array(wide * high)
  for (let row = 0; row < high; row++) for (let column = 0; column < wide; column++) {
    const [u, v] = [(column + 0.5) / wide, (row + 0.5) / high]
    const sum = puffs.reduce((all, [x, y, r, much]) => all + much * Math.exp(-((u * 2 - x) ** 2 + (v - y) ** 2) / (r * r)), 0)
    data[row * wide + column] = THREE.DataUtils.toHalfFloat((1 - Math.exp(-sum)) * ease(u, 0.02, 0.3) * ease(1 - u, 0.02, 0.3) * ease(v, 0.01, 0.16) * ease(1 - v, 0.02, 0.55))
  }
  const picture = new THREE.DataTexture(data, wide, high, THREE.RedFormat, THREE.HalfFloatType)
  Object.assign(picture, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, needsUpdate: true })
  return picture
}

// Where nothing is drawn a canvas holds black, which would ring every leaf: a breath of the
// leaves' own colour is laid under it.
function under(ctx, colour) {
  ctx.globalCompositeOperation = "destination-over"
  ctx.globalAlpha = 0.03
  ctx.fillStyle = colour
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
}

// The pictures the wood is drawn with, each a row of its kind. `make(w, h)` gives a canvas.
const REDS = [["#4a0808", "#b8180f", "#dc3a1c"], ["#6e1209", "#d8401a", "#f07a2c"], ["#96380f", "#e8962a", "#f6c34c"]]
export function drawFoliage(make) {
  const boughs = make(1024, 512)
  const ink = boughs.getContext("2d")
  drawBough(ink, 0, 0, 512, 512, 1)
  drawBough(ink, 512, 0, 512, 512, 2)
  under(ink, "#707070")
  const stamps = [3, 4, 5].map((seed) => {
    const stamp = make(160, 100)
    drawBough(stamp.getContext("2d"), 0, 0, 160, 100, seed)
    return stamp
  })
  const trees = make(1024, 1024)
  const pen = trees.getContext("2d")
  for (let index = 0; index < 4; index++) drawCedar(pen, index * 256, 0, 256, 1024, stamps, index + 1)
  under(pen, "#707070")
  const maples = make(1536, 512)
  const brush = maples.getContext("2d")
  REDS.forEach((tones, index) => drawMaple(brush, index * 512, 0, 512, 512, tones, index + 1))
  under(brush, "#a02a16")
  // The undergrowth: two fronds and a clump of blades, a square each.
  const green = make(1536, 512)
  const nib = green.getContext("2d")
  drawFern(nib, 0, 0, 512, 512, 1)
  drawFern(nib, 512, 0, 512, 512, 2)
  drawBlades(nib, 1024, 0, 512, 512, 1)
  under(nib, "#3f5a28")
  return { boughs, trees, maples, green }
}
export const BOUGHS = 2
export const TREES = 4
export const SPRAYS = 3
export const GREENS = 3
