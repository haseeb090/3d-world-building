// The product drawn on a 2D canvas: what the visitor sees where there is no WebGL (Illusion.js),
// and the turning pictures a page can set in its copy (Picture.js). No three.js, so it costs a
// page nothing it does not already carry.
//
// A turned form (a can, a bottle, a jar, a tube) is drawn column by column. A column of the body
// a fraction `across` of the way from its middle to its edge looks at the point of the surface
// at angle asin(across), so it takes the strip of the label lying there (`wrapColumn`): the
// middle of the label is wide, the edges crowd together, and as the turn changes the picture
// really goes round. Its edges bow, as they do for a camera a little above, and a shading of
// the studio's light and one highlight lie over it. A box, a card, a pouch and the devices are
// faces turned in plain perspective-free projection (each face an affine picture).
import { fitFace, fitLabel, frontTurn, glassOf, shapeOf, widestAt } from "../world/shapes.js"

export { widestAt }

const TURN = Math.PI * 2
const fract = (value) => value - Math.floor(value)
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
const smooth = (low, high, x) => {
  const t = clamp((x - low) / (high - low), 0, 1)
  return t * t * (3 - 2 * t)
}

// Where across the label (0 to 1, from the seam) the column of a turned form `across` of the way
// from its middle to its edge (-1 left, 1 right) shows, for a product turned `turn` radians.
export function wrapColumn(across, turn) {
  return fract(0.5 + (Math.asin(clamp(across, -1, 1)) - turn) / TURN)
}

// The outline of a turned form, as its radius at each height: the widest of the profile, the
// lid or the cap there. Sampled `steps` times up, from the foot.
export function outline(shape, steps = 64) {
  const lists = [shape.profile, shape.lid, shape.cap].filter(Boolean)
  const top = shape.size[1]
  const rows = []
  for (let step = 0; step <= steps; step++) {
    const y = (top * step) / steps
    rows.push([Math.max(0, ...lists.map((list) => widestAt(list, y))), y])
  }
  return rows
}

// How the label of a turned form lies (shapes.js fitLabel): from the product's `wrap`, or the
// picture's own shape once it has loaded. Null for any other form.
export function labelFit(product, image) {
  const shape = shapeOf(product.form, product)
  if (shape?.kind !== "turned") return null
  const width = image?.naturalWidth || image?.width
  const height = image?.naturalHeight || image?.height
  return fitLabel(shape, { wrap: product.wrap, aspect: width > 0 && height > 0 ? width / height : null })
}

// An SVG picture drawn once to a canvas: the column-by-column drawing takes a strip of it hundreds
// of times a picture, and a browser draws an SVG afresh for every strip.
const rastered = new WeakMap()
function raster(image) {
  if (!image || typeof document === "undefined" || !/\.svg($|\?)|^data:image\/svg/i.test(image.currentSrc || image.src || "")) return image
  if (rastered.has(image)) return rastered.get(image)
  const width = image.naturalWidth || image.width
  const height = image.naturalHeight || image.height
  if (!(width > 0 && height > 0)) return image
  const canvas = document.createElement("canvas")
  canvas.width = Math.min(2048, Math.max(1024, width))
  canvas.height = Math.max(1, Math.round((canvas.width * height) / width))
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height)
  rastered.set(image, canvas)
  return canvas
}

// A flat form's picture laid as shapes.js fitLabel says, on a canvas of the label's own shape:
// covering its face, cropped from the middle, or whole inside it with the ground round it (the
// product's `ground`, or else the picture's own edge colour; clear edges stay clear, so the pack
// shows through). `face`, a number, lays it instead on one face that is `face` wide to 1 tall (a
// box given a picture a face). The picture itself where it lies as it is. Made once a picture.
const laid = new WeakMap()
export function layFlat(product, image, face = null) {
  const shape = shapeOf(product.form, product)
  const width = image?.naturalWidth || image?.width
  const height = image?.naturalHeight || image?.height
  if (!shape || shape.kind === "turned" || !(width > 0 && height > 0) || typeof document === "undefined") return image
  const fit = face ? { ...fitFace(face, width / height), target: [0, 0, 1, 1] } : fitLabel(shape, { aspect: width / height })
  const whole = fit.target.every((value, index) => value === [0, 0, 1, 1][index])
  if (fit.how === "cover" && whole && fit.crop < 0.005) return image
  const key = `${product.form}|${shape.size}|${face}|${product.ground}`
  const made = laid.get(image) || new Map()
  laid.set(image, made)
  if (made.has(key)) return made.get(key)
  const aspect = face || shape.label[0] / shape.label[1]
  const [u0, v0, u1, v1] = fit.rect
  // As many pixels as the picture has where it lies, within a texture's usual limit.
  let across = Math.max(1024, width / Math.max(u1 - u0, 0.05))
  across = Math.min(across, 4096, 4096 * aspect)
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(across)
  canvas.height = Math.round(across / aspect)
  const context = canvas.getContext("2d")
  context.fillStyle = product.ground || edgeColour(image, width, height)
  context.fillRect(0, 0, canvas.width, canvas.height)
  const [a0, b0, a1, b1] = fit.target
  const [cw, ch] = [canvas.width, canvas.height]
  context.save()
  context.beginPath()
  context.rect(a0 * cw, (1 - b1) * ch, (a1 - a0) * cw, (b1 - b0) * ch)
  context.clip()
  context.drawImage(image, u0 * cw, (1 - v1) * ch, (u1 - u0) * cw, (v1 - v0) * ch)
  context.restore()
  made.set(key, canvas)
  return canvas
}

// The colour round a picture's edge, its clearness kept.
function edgeColour(image, width, height) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 24
  const context = canvas.getContext("2d", { willReadFrequently: true })
  context.drawImage(image, 0, 0, width, height, 0, 0, 24, 24)
  let data
  try {
    data = context.getImageData(0, 0, 24, 24).data
  } catch {
    return "#e9e6df"
  }
  const sum = [0, 0, 0, 0]
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      if (x > 0 && x < 23 && y > 0 && y < 23) continue
      const at = (y * 24 + x) * 4
      const alpha = data[at + 3] / 255
      sum[0] += data[at] * alpha
      sum[1] += data[at + 1] * alpha
      sum[2] += data[at + 2] * alpha
      sum[3] += alpha
    }
  }
  if (sum[3] < 1e-3) return "rgba(0,0,0,0)"
  const [r, g, b] = sum.slice(0, 3).map((value) => Math.round(value / sum[3]))
  return `rgba(${r},${g},${b},${(sum[3] / 92).toFixed(3)})`
}

// A seeded scatter of drops over a turned form: [angle, height mm, size mm], the same on every load.
const DROPS = (() => {
  let state = 9127
  const random = () => ((state = (state * 16807) % 2147483647) - 1) / 2147483646
  return Array.from({ length: 150 }, () => [random() * TURN, random(), 0.4 + random() ** 2 * 1.5])
})()

// The colours of the pack's own materials (finish.js SWATCH): bare metal, glass, plastic.
const METAL = ["#5f656c", "#c7ccd1", "#f4f6f8", "#9aa0a6", "#6c7279"]
const GOLD = ["#6e5520", "#c9a24c", "#f3df9c", "#b38d3c", "#7a5f26"]
const withAlpha = (hex, alpha) => `rgba(${[1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)).join(",")},${alpha})`

// The turn about the vertical of a pose: a number, or the middle of [x, y, z].
const turnOf = (pose) => (Array.isArray(pose.turn) ? pose.turn[1] : pose.turn) || 0

// Draws one product. `view`: { cx, foot, height } in canvas px: the middle of its foot and how
// tall it stands. `pose`: { turn, peel, apart, open }. `art`: { now, next, fade } images (any may
// be missing while they load). `tilt`: how far above the camera stands, 0 to 0.3.
export function drawProduct(context, product, view, pose, art, { tilt = 0.12, cold = false, swatch = null } = {}) {
  const shape = shapeOf(product.form, product)
  if (!shape) return
  art = { ...art, now: raster(art.now), next: raster(art.next), layers: art.layers?.map(raster) }
  // A flat form's picture laid at its own shape, never stretched.
  if (shape.kind !== "turned") art = { ...art, now: layFlat(product, art.now), next: art.next && layFlat(product, art.next) }
  // Each picture of a turned form lies by its own fit: a variant of another shape keeps its shape.
  const fitOf = (image) => (shape.kind === "turned" ? labelFit(product, image) : { band: shape.band, arc: 1 })
  const fit = fitOf(art.now)
  // The label's `front` faces the camera at turn 0 (shapes.js frontTurn), as in 3D.
  if (shape.kind === "turned") pose = { ...pose, turn: turnOf(pose) + frontTurn(product, fit.arc) }
  if (shape.kind === "turned" || shape.kind === "tube") drawTurned(context, shape, view, pose, art, { tilt, cold, swatch, fit, fitNext: art.next ? fitOf(art.next) : fit, glassy: glassOf(product, shape) })
  else drawFaces(context, shape, view, pose, art, { tilt, swatch, body: product.finish?.body?.color })
}

function shadow(context, cx, foot, wide, deep) {
  context.save()
  const fall = context.createRadialGradient(cx, foot, 0, cx, foot, wide)
  fall.addColorStop(0, "rgba(0,0,0,0.42)")
  fall.addColorStop(0.5, "rgba(0,0,0,0.18)")
  fall.addColorStop(1, "rgba(0,0,0,0)")
  context.fillStyle = fall
  context.transform(1, 0, 0, deep / wide, 0, foot - (foot * deep) / wide)
  context.beginPath()
  context.arc(cx, foot, wide, 0, TURN)
  context.fill()
  context.restore()
}

// The studio's light across a round body, -1 to 1: dark at the edges, the key's long bright band
// on the left, the strip light's thin one on the right.
function shading(context, left, right, glass) {
  const fall = context.createLinearGradient(left, 0, right, 0)
  const s = (across) => (across + 1) / 2
  if (glass) {
    fall.addColorStop(0, "rgba(0,0,0,0.38)")
    fall.addColorStop(s(-0.62), "rgba(255,255,255,0.42)")
    fall.addColorStop(s(-0.45), "rgba(255,255,255,0.04)")
    fall.addColorStop(s(0.78), "rgba(0,0,0,0.05)")
    fall.addColorStop(s(0.9), "rgba(255,255,255,0.3)")
    fall.addColorStop(1, "rgba(0,0,0,0.4)")
    return fall
  }
  fall.addColorStop(0, "rgba(0,0,0,0.5)")
  fall.addColorStop(s(-0.82), "rgba(0,0,0,0.12)")
  fall.addColorStop(s(-0.66), "rgba(255,255,255,0.1)")
  fall.addColorStop(s(-0.56), "rgba(255,255,255,0.55)")
  fall.addColorStop(s(-0.44), "rgba(255,255,255,0.08)")
  fall.addColorStop(s(0.1), "rgba(0,0,0,0)")
  fall.addColorStop(s(0.62), "rgba(0,0,0,0.2)")
  fall.addColorStop(s(0.86), "rgba(255,255,255,0.28)")
  fall.addColorStop(s(0.93), "rgba(0,0,0,0.25)")
  fall.addColorStop(1, "rgba(0,0,0,0.55)")
  return fall
}

function drawTurned(context, shape, { cx, foot, height }, pose, art, { tilt, cold, swatch, fit, fitNext, glassy }) {
  const mm = height / shape.size[1]
  const rows = outline(shape)
  const widest = Math.max(...rows.map(([r]) => r)) * mm
  const turn = turnOf(pose)
  const peeled = smooth(0.5, 1, pose.peel || 0)
  const lifted = (pose.apart || 0) * height * 0.35
  const glass = Boolean(glassy)
  shadow(context, cx, foot + widest * tilt * 0.6, widest * 1.5, widest * tilt * 1.4 + 6)
  // The body, without its lid or cap (they are drawn after, and may lift).
  // A tube's cap is at its foot (a number: how tall), so nothing lifts from its top.
  const end = shape.lid || (Array.isArray(shape.cap) ? shape.cap : null)
  const lidFrom = end ? end[0][1] : shape.size[1]
  const body = rows.filter(([, y]) => y <= lidFrom + 0.01)
  const path = new Path2D()
  body.forEach(([r, y], index) => (index ? path.lineTo(cx - r * mm, foot - y * mm) : path.moveTo(cx - r * mm, foot - y * mm)))
  const [topR, topY] = body[body.length - 1]
  path.ellipse(cx, foot - topY * mm, topR * mm, topR * mm * tilt, 0, Math.PI, 0, false)
  for (let index = body.length - 1; index >= 0; index--) path.lineTo(cx + body[index][0] * mm, foot - body[index][1] * mm)
  const baseR = body[0][0] || body[1][0]
  path.ellipse(cx, foot, baseR * mm, baseR * mm * tilt, 0, 0, Math.PI, false)
  path.closePath()
  context.save()
  context.fillStyle = glass ? withAlpha(glassy.glass, glassy.frosted ? 0.6 : glassy.tint === "clear" ? 0.22 : 0.5) : swatch || METAL[1]
  context.fill(path)
  context.clip(path)
  if (glass) {
    const fill = new Path2D()
    const liquid = shape.liquid.filter(([r]) => r > 0)
    liquid.forEach(([r, y], index) => (index ? fill.lineTo(cx - r * mm, foot - y * mm) : fill.moveTo(cx - r * mm, foot - y * mm)))
    for (let index = liquid.length - 1; index >= 0; index--) fill.lineTo(cx + liquid[index][0] * mm, foot - liquid[index][1] * mm)
    context.fillStyle = swatch || withAlpha(glassy.seen, 0.92)
    context.fill(fill)
    // Seen through tinted glass, what it holds takes the glass's colour a little more.
    if (glassy.tint !== "clear" && !glassy.frosted) {
      context.fillStyle = withAlpha(glassy.glass, 0.22)
      context.fill(fill)
    }
  }
  // The label, a column at a time: `arc` of the way round, centred on the front.
  const [low, high] = fit.band
  const arc = fit.arc
  const radius = widestAt(shape.profile, (low + high) / 2) * mm
  const band = (1 - peeled) * 1
  for (const [image, alpha, own] of [[art.now, 1 - (art.next ? art.fade || 0 : 0), fit], [art.next, art.fade || 0, fitNext || fit]]) {
    if (!image || alpha <= 0.01 || band <= 0.01) continue
    context.globalAlpha = alpha * band
    const width = image.naturalWidth || image.width
    const tall = image.naturalHeight || image.height
    const [foot0, top0] = own.band
    for (let x = -Math.floor(radius); x <= Math.ceil(radius); x++) {
      const across = x / radius
      const u = (wrapColumn(across, turn) - 0.5) / own.arc + 0.5
      if (u < 0 || u > 1) continue
      const bow = Math.sqrt(Math.max(0, 1 - across * across)) * radius * tilt
      context.drawImage(image, Math.min(width - 1, u * width), 0, 1, tall, cx + x, foot - top0 * mm + bow, 1.6, (top0 - foot0) * mm)
    }
  }
  context.globalAlpha = 1
  // Drops, where the drink is cold: each set at its own place round the form, so they turn with it.
  if (cold) {
    for (const [angle, up, size] of DROPS) {
      const facing = Math.cos(angle + turn)
      if (facing < 0.15) continue
      const y = low + up * (high - low)
      const r = widestAt(shape.profile, y) * mm
      const x = cx + r * Math.sin(angle + turn)
      const top = foot - y * mm + facing * r * tilt
      const wide = size * mm * facing
      context.fillStyle = "rgba(0,0,0,0.16)"
      context.beginPath()
      context.ellipse(x, top + size * mm * 0.25, wide, size * mm * 1.1, 0, 0, TURN)
      context.fill()
      context.fillStyle = "rgba(255,255,255,0.55)"
      context.beginPath()
      context.ellipse(x - wide * 0.3, top - size * mm * 0.35, wide * 0.35, size * mm * 0.35, 0, 0, TURN)
      context.fill()
    }
  }
  if (typeof shape.cap === "number") {
    // A tube: its cap at the foot, and the flat crimp at the top.
    context.fillStyle = "#2c3034"
    context.fillRect(cx - widest, foot - shape.cap * mm, widest * 2, shape.cap * mm + widest)
    if (shape.crimp) {
      context.fillStyle = "rgba(0,0,0,0.12)"
      context.fillRect(cx - widest, foot - shape.crimp[1] * mm, widest * 2, (shape.crimp[1] - shape.crimp[0]) * mm)
    }
  }
  context.fillStyle = shading(context, cx - widest, cx + widest, glass)
  context.fillRect(cx - widest, foot - shape.size[1] * mm - 20, widest * 2, shape.size[1] * mm + 40)
  context.restore()
  // The lid or cap: an ellipse seen from a little above, lifting with `apart`.
  if (end) {
    const rim = Math.max(...end.map(([r]) => r)) * mm
    const top = foot - shape.size[1] * mm - lifted
    const ring = context.createLinearGradient(cx - rim, 0, cx + rim, 0)
    // A glass form's cap or lid is gold lacquered metal (forms.js); a can's lid bare metal.
    ;(glass ? GOLD : METAL).forEach((colour, index, list) => ring.addColorStop(index / (list.length - 1), colour))
    context.fillStyle = ring
    context.beginPath()
    context.ellipse(cx, top + (shape.size[1] - lidFrom) * mm * 0.5, rim, rim * tilt + (shape.size[1] - lidFrom) * mm * 0.5, 0, 0, TURN)
    context.fill()
    context.fillStyle = "rgba(255,255,255,0.35)"
    context.beginPath()
    context.ellipse(cx, top, rim * 0.92, rim * tilt * 0.92, 0, 0, TURN)
    context.fill()
    if (shape.lid) {
      // The panel, a little sunk, and the tab across it.
      context.fillStyle = "rgba(0,0,0,0.14)"
      context.beginPath()
      context.ellipse(cx, top + rim * tilt * 0.12, rim * 0.84, rim * tilt * 0.8, 0, 0, TURN)
      context.fill()
      context.fillStyle = "rgba(255,255,255,0.5)"
      const tab = 0.36 * rim
      const back = -Math.cos(turn) * rim * tilt * 0.45
      context.beginPath()
      context.ellipse(cx + Math.sin(turn) * rim * 0.3, top + back, tab * 0.55, tab * tilt * 1.3 + 1, 0, 0, TURN)
      context.fill()
    }
  }
  // Peeled: the label stands flat beside the form, at print proportions.
  if (peeled > 0.01 && art.now) {
    const wide = TURN * radius * arc
    const tall = (high - low) * mm
    context.save()
    context.globalAlpha = peeled
    context.fillStyle = "rgba(0,0,0,0.12)"
    const left = cx + widest + 14 * peeled + (1 - peeled) * -wide * 0.3
    context.fillRect(left + 6, foot - tall + 6, wide, tall)
    context.drawImage(art.now, left, foot - tall, wide, tall)
    context.restore()
  }
}

// Faces: each visible face of a box, a card, a pouch or a device, drawn as its picture stretched
// on the parallelogram it makes when turned.
function drawFaces(context, shape, { cx, foot, height }, pose, art, { tilt, swatch, body }) {
  const [W, H, D] = shape.kind === "laptop" ? [shape.size[0], shape.label[1] + 18, shape.base * 3] : shape.size
  const mm = height / H
  const turn = turnOf(pose)
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  // Where a point of the thing (x across, y up, z toward the eye, mm) is drawn.
  const at = (x, y, z) => [cx + (x * c + z * s) * mm, foot - y * mm + (-x * s + z * c) * mm * tilt]
  shadow(context, cx, foot + 4, Math.max(W, D) * mm * 0.75, Math.max(W, D) * mm * tilt + 8)
  const image = art.now
  // A face from corner `o`, along `u` and `v` (three points), with a part of the picture.
  const face = (o, u, v, crop, light, plain = swatch || "#e9e6df") => {
    const [ox, oy] = at(...o)
    const [ux, uy] = at(...u)
    const [vx, vy] = at(...v)
    context.save()
    context.transform(ux - ox, uy - oy, vx - ox, vy - oy, ox, oy)
    if (image && crop) {
      const w = image.naturalWidth || image.width
      const h = image.naturalHeight || image.height
      context.drawImage(image, crop[0] * w, crop[1] * h, crop[2] * w, crop[3] * h, 0, 0, 1, 1)
    } else {
      context.fillStyle = plain
      context.fillRect(0, 0, 1, 1)
    }
    // The light on it, laid over what was drawn only (a net's cut-away corners stay clear).
    if (light) {
      context.globalCompositeOperation = "source-atop"
      context.fillStyle = light > 0 ? `rgba(255,255,255,${light})` : `rgba(0,0,0,${-light})`
      context.fillRect(0, 0, 1, 1)
    }
    context.restore()
  }
  // How much a face with outward normal (nx, 0, nz) faces the eye once turned.
  const facing = (nx, nz) => -nx * s + nz * c
  if (shape.kind === "box") {
    const flat = smooth(0.2, 0.9, pose.peel || 0)
    const across = 2 * W + 2 * D
    const up = H + 2 * D
    // A face's place in the net, as a crop of the picture from its top left.
    const crop = (x, y, w, h) => [x / across, 1 - (y + h) / up, w / across, h / up]
    const faces = [
      { n: [0, 1], o: [-W / 2, H, D / 2], u: [W / 2, H, D / 2], v: [-W / 2, 0, D / 2], crop: crop(D, D, W, H) },
      { n: [1, 0], o: [W / 2, H, D / 2], u: [W / 2, H, -D / 2], v: [W / 2, 0, D / 2], crop: crop(D + W, D, D, H) },
      { n: [0, -1], o: [W / 2, H, -D / 2], u: [-W / 2, H, -D / 2], v: [W / 2, 0, -D / 2], crop: crop(2 * D + W, D, W, H) },
      { n: [-1, 0], o: [-W / 2, H, -D / 2], u: [-W / 2, H, D / 2], v: [-W / 2, 0, -D / 2], crop: crop(0, D, D, H) },
    ]
    if (flat < 1) {
      context.save()
      context.globalAlpha = 1 - flat
      for (const each of faces) {
        const light = facing(each.n[0], each.n[1])
        if (light > 0.001) face(each.o, each.u, each.v, each.crop, (light - 0.75) * 0.5 - (each.n[0] > 0 ? 0.08 : 0))
      }
      // The top is hinged on the back's top edge, as the net folds: its far edge comes to the
      // front. Opened (`open`), it swings up and back as the 3D lid does (forms.js: 1.9 radians),
      // over the dark of the box's inside; past upright its inside is what shows, in its own colour.
      const lid = (pose.open || 0) * 1.9
      const far = [H + D * Math.sin(lid), -D / 2 + D * Math.cos(lid)]
      if (lid > 0.01) {
        const corners = [at(-W / 2, H, D / 2), at(W / 2, H, D / 2), at(W / 2, H, -D / 2), at(-W / 2, H, -D / 2)]
        context.fillStyle = "#2b2822"
        context.beginPath()
        corners.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)))
        context.closePath()
        context.fill()
      }
      // Which side is seen: the turn of its corners on the screen, against the shut lid's.
      const winding = (o, u, v) => Math.sign((u[0] - o[0]) * (v[1] - o[1]) - (u[1] - o[1]) * (v[0] - o[0]))
      const hinge = at(W / 2, H, -D / 2)
      const shown = winding(at(W / 2, far[0], far[1]), at(-W / 2, far[0], far[1]), hinge) === winding(at(W / 2, H, D / 2), at(-W / 2, H, D / 2), hinge)
      face([W / 2, far[0], far[1]], [-W / 2, far[0], far[1]], [W / 2, H, -D / 2], shown ? crop(2 * D + W, D + H, W, D) : null, shown ? 0.12 : -0.08, body)
      context.restore()
    }
    if (flat > 0 && image) {
      // Unfolded: the net, flat in the plane of the front, its front over the front's place and
      // lifted so the bottom flap clears the floor.
      context.save()
      context.globalAlpha = flat
      const left = -W / 2 - D
      face([left, H + 2 * D, D / 2], [left + across, H + 2 * D, D / 2], [left, 0, D / 2], [0, 0, 1, 1], (Math.abs(c) - 0.9) * 0.3)
      context.restore()
    }
    return
  }
  // A slab: its front or its back, with the edge between.
  const front = c >= 0
  const half = front ? [0, 0, 0.5, 1] : [0.5, 0, 0.5, 1]
  const z = (front ? 1 : -1) * Math.max(D, 0.5) / 2
  const x0 = front ? -W / 2 : W / 2
  const paper = shape.kind === "card" || shape.kind === "pouch"
  if (paper) {
    context.fillStyle = swatch || "#e9e6df"
    const corners = [at(-W / 2, H, D / 2), at(W / 2, H, D / 2), at(W / 2, H, -D / 2), at(-W / 2, H, -D / 2)]
    context.beginPath()
    corners.forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)))
    context.closePath()
    context.fill()
  }
  const light = (Math.abs(c) - 0.8) * 0.4
  if (paper) {
    face([x0, H, z], [-x0, H, z], [x0, 0, z], half, light)
    if (shape.kind === "pouch") {
      // The pouch is full: shade its sides away.
      const [lx] = at(-W / 2, H / 2, 0)
      const [rx] = at(W / 2, H / 2, 0)
      context.save()
      const fall = context.createLinearGradient(lx, 0, rx, 0)
      fall.addColorStop(0, "rgba(0,0,0,0.32)")
      fall.addColorStop(0.3, "rgba(255,255,255,0.12)")
      fall.addColorStop(0.7, "rgba(0,0,0,0)")
      fall.addColorStop(1, "rgba(0,0,0,0.3)")
      context.fillStyle = fall
      const [ax, ay] = at(x0, H, z)
      const [bx, by] = at(-x0, H, z)
      const [dx, dy] = at(x0, 0, z)
      context.beginPath()
      context.moveTo(ax, ay)
      context.lineTo(bx, by)
      context.lineTo(bx + dx - ax, by + dy - ay)
      context.lineTo(dx, dy)
      context.fill()
      context.restore()
    }
    return
  }
  // A laptop's base lies in front of its lid (behind it, seen from the back): a slab of metal
  // with the keyboard sunk in it, as deep as the real one.
  const laptopBase = () => {
    const deep = shape.size[2]
    const quad = (x0q, x1q, z0, z1, y, fill) => {
      context.fillStyle = fill
      context.beginPath()
      ;[at(x0q, y, z0), at(x1q, y, z0), at(x1q, y, z1), at(x0q, y, z1)].forEach(([x, y2], index) => (index ? context.lineTo(x, y2) : context.moveTo(x, y2)))
      context.closePath()
      context.fill()
    }
    const back = D / 2
    quad(-W / 2, W / 2, back, back + deep, 0, METAL[2])
    // Its front edge, standing.
    context.fillStyle = METAL[4]
    context.beginPath()
    ;[at(-W / 2, 0, back + deep), at(W / 2, 0, back + deep), at(W / 2, -shape.base, back + deep), at(-W / 2, -shape.base, back + deep)].forEach(([x, y], index) => (index ? context.lineTo(x, y) : context.moveTo(x, y)))
    context.fill()
    quad(-W / 2 + 17, W / 2 - 17, back + 12, back + 12 + 112, 0.01, "#2a2d31")
    quad(-59, 59, back + deep - 84, back + deep - 12, 0.01, METAL[1])
  }
  if (shape.kind === "laptop" && !front) laptopBase()
  // A device is a slab with round corners. In its own millimetres, across and down from the top left of
  // whichever side is seen, at a depth of `to` through it:
  const lay = (to, draw) => {
    const [ox, oy] = at(x0, H, to)
    const [ux, uy] = at(-x0, H, to)
    const [vx, vy] = at(x0, 0, to)
    context.save()
    context.transform((ux - ox) / W, (uy - oy) / W, (vx - ox) / H, (vy - oy) / H, ox, oy)
    draw()
    context.restore()
  }
  const round = (x, y, w, h, r) => {
    context.beginPath()
    if (context.roundRect) context.roundRect(x, y, w, h, r)
    else context.rect(x, y, w, h)
  }
  const metal = body || METAL[3]
  const r = shape.corner || 0
  // Its edge, from the far side to the near one: as much of it shows as it is turned.
  const thick = shape.lid || D
  const steps = Math.max(2, Math.min(24, Math.ceil(thick * mm * (Math.abs(s) + tilt))))
  for (let step = 0; step < steps; step++) {
    lay(z - Math.sign(z) * thick * (1 - step / steps), () => {
      round(0, 0, W, H, r)
      context.fillStyle = metal
      context.fill()
      context.fillStyle = step && step < steps - 1 ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.45)"
      context.fill()
    })
  }
  const sheen = (much) => {
    const across = context.createLinearGradient(0, 0, W, H)
    across.addColorStop(0, `rgba(255,255,255,${much})`)
    across.addColorStop(0.38, `rgba(255,255,255,${much * 0.2})`)
    across.addColorStop(0.42, "rgba(255,255,255,0)")
    across.addColorStop(1, `rgba(0,0,0,${much})`)
    context.fillStyle = across
  }
  if (front) {
    // Dark glass, and the screen set in it.
    const [sw, sh] = shape.label
    const bx = (W - sw) / 2
    const by = (H - sh) / 2
    const inner = Math.max(1, r - (shape.bezel || 0))
    lay(z, () => {
      round(0.5, 0.5, W - 1, H - 1, r)
      context.fillStyle = "#0a0c0f"
      context.fill()
      if (!image) return
      round(bx, by, sw, sh, inner)
      context.clip()
      context.drawImage(image, bx, by, sw, sh)
      context.fillStyle = light > 0 ? `rgba(255,255,255,${light})` : `rgba(0,0,0,${-light})`
      context.fillRect(bx, by, sw, sh)
    })
    // Pictures set over the screen, parted from it in depth by `apart`.
    ;(art.layers || []).forEach((layer, index) => {
      if (!layer) return
      lay(z + (index + 1) * (0.35 + (pose.apart || 0) * 9), () => {
        round(bx, by, sw, sh, inner)
        context.clip()
        context.drawImage(layer, bx, by, sw, sh)
      })
    })
  } else {
    // Its back: a sheet of the body's metal, and a phone's or a tablet's camera in one corner.
    lay(z, () => {
      round(0, 0, W, H, r)
      context.fillStyle = metal
      context.fill()
      sheen(0.3)
      context.fill()
      if (shape.kind === "laptop") return
      const bed = Math.min(26, W * 0.36)
      const [left, top] = [W - bed - bed * 0.34, bed * 0.34]
      round(left, top, bed, bed, bed * 0.26)
      context.fillStyle = "rgba(0,0,0,0.34)"
      context.fill()
      for (const [x, y] of [[0.29, 0.29], [0.71, 0.71]]) {
        for (const [size, fill] of [[0.21, "#050608"], [0.15, "#16202c"], [0.05, "#7d93ab"]]) {
          context.beginPath()
          context.arc(left + bed * (size < 0.1 ? x - 0.05 : x), top + bed * (size < 0.1 ? y - 0.05 : y), bed * size, 0, TURN)
          context.fillStyle = fill
          context.fill()
        }
      }
    })
  }
  if (shape.kind === "laptop" && front) laptopBase()
}
