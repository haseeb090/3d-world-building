// The forms of the product kit, as geometry: a can, a bottle, a jar, a tube, a pouch, a card, a
// box and three devices, each built from the measures in shapes.js (millimetres, from real
// packs). Products.js draws them; the playground and a site's tests load them as they are.
//
//   makeForm(form, options) -> { shape, parts }
//
// `form` is a name ("can", "bottle", "jar", "tube", "pouch", "card", "box", "phone", "tablet",
// "laptop", or "device" with `options.kind`), or a turned form of the owner's own:
// { profile: [[radius, height], ...], band: [low, high], printable?, lid?, cap?, liquid? } in mm.
// A box takes `options.size` [w, h, d] in mm; a turned form `options.wrap` [w, h] in mm, the
// printed size of its label (else it lies as the form's own `label`; Products.js lays it again
// from the picture's shape once that has loaded).
//
// A part is { name, geometry, role, finish, away, ... }:
//   role     what it is: "body", "label", "lid", "cap", "tab", "mouth", "liquid", "screen", "glass", "seal"
//   finish   the finish it has unless the product says otherwise (finish.js)
//   away     [x, y, z] mm: where it goes when the thing comes apart (`apart` 1)
//   tip      { pivot, axis, angle }: and how far it tips as it goes, about its own `pivot` (mm)
//   open     { pivot, axis, angle, lift, folded }: how it moves as the thing opens (`open` 0 to
//            1): turned `folded + angle * open` radians about `axis` through `pivot`, and
//            raised by `lift * open` (mm). A laptop's lid is built standing and `folded` shut.
//   wrap     { radius, band, arc, fit }: a label round a turned form (all or `arc` of the way
//            round, as shapes.js fitLabel lays it), which can be peeled flat
//   face, parent, hinge   a box's faces: each hinged on its parent's edge (see box below)
//   facing   [x, y, z]: which way a flat label faces (a screen, a card), for layers set over it
//
// The label's UVs run 0 to 1 round (from its left edge; all the way round the seam is at the back,
// so the middle of the picture is at the front) and 0 to 1 up, so a flat picture drops straight on. A pouch and a card carry
// their front on the left half of the picture and their back on the right; a box carries its
// net; a screen its screenshot.
//
// Uses three.js for geometry only, so it loads in Node.
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { boxFlaps, fitLabel, shapeOf, wallOf, widestAt } from "./shapes.js"

const TURN = Math.PI * 2
const v2 = (list) => list.map(([r, y]) => new THREE.Vector2(r, y))
// A profile turned about the vertical. The seam (u = 0) is at the back, so u = 0.5 faces +z.
const lathe = (profile, segments = 96) => new THREE.LatheGeometry(v2(profile), segments, Math.PI, TURN)

// A rounded rectangle, centred, as a three.js Shape.
function rounded(w, h, r, x = 0, y = 0) {
  const shape = new THREE.Shape()
  const left = x - w / 2
  const bottom = y - h / 2
  shape.moveTo(left + r, bottom)
  shape.lineTo(left + w - r, bottom)
  shape.quadraticCurveTo(left + w, bottom, left + w, bottom + r)
  shape.lineTo(left + w, bottom + h - r)
  shape.quadraticCurveTo(left + w, bottom + h, left + w - r, bottom + h)
  shape.lineTo(left + r, bottom + h)
  shape.quadraticCurveTo(left, bottom + h, left, bottom + h - r)
  shape.lineTo(left, bottom + r)
  shape.quadraticCurveTo(left, bottom, left + r, bottom)
  return shape
}

// UVs worked out again from position: u across [x0, x1], v up [y0, y1], each into [u0, u1].
function planarUv(geometry, [x0, x1], [y0, y1], [u0, u1] = [0, 1], [v0, v1] = [0, 1], flip = false) {
  const points = geometry.attributes.position
  const uv = new Float32Array(points.count * 2)
  for (let index = 0; index < points.count; index++) {
    let u = (points.getX(index) - x0) / (x1 - x0)
    if (flip) u = 1 - u
    uv[index * 2] = u0 + (u1 - u0) * u
    uv[index * 2 + 1] = v0 + (v1 - v0) * ((points.getY(index) - y0) / (y1 - y0))
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
  return geometry
}

// A surface from a function of (u, v), both 0..1, with its own UVs and outward normals.
function sheet(columns, rows, at, { reverse = false } = {}) {
  const geometry = new THREE.BufferGeometry()
  const points = []
  const uvs = []
  const index = []
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const u = column / columns
      const v = row / rows
      points.push(...at(u, v))
      uvs.push(u, v)
    }
  }
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const a = row * (columns + 1) + column
      const b = a + 1
      const c = a + columns + 1
      const d = c + 1
      if (reverse) index.push(a, c, b, b, c, d)
      else index.push(a, b, c, b, d, c)
    }
  }
  geometry.setIndex(index)
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
  geometry.computeVertexNormals()
  return geometry
}

const merge = (list) => {
  const flat = list.map((geometry) => (geometry.index ? geometry.toNonIndexed() : geometry))
  for (const geometry of flat) for (const name of Object.keys(geometry.attributes)) if (!["position", "normal", "uv"].includes(name)) geometry.deleteAttribute(name)
  return mergeGeometries(flat, false)
}

// ---------------------------------------------------------------- turned forms
// The label of a turned form as a fit lays it (shapes.js fitLabel): the profile between the
// band's foot and top, just proud of the wall (so a can's print runs down the base's curve and up
// onto the neck), `arc` of the way round centred on the front. Finely divided round, so it can be
// peeled. Its v runs with height, not along the profile, so the picture is not bunched where the
// profile's points crowd.
export function labelGeometry(shape, { band: [low, high], arc = 1 }) {
  const heights = [...new Set([low, ...shape.profile.map(([, y]) => y).filter((y) => y > low && y < high), high])].sort((a, b) => a - b)
  const geometry = new THREE.LatheGeometry(v2(heights.map((y) => [widestAt(shape.profile, y) + 0.15, y])), Math.max(24, Math.round(192 * arc)), Math.PI + Math.PI * (1 - arc), TURN * arc)
  const points = geometry.attributes.position
  const uv = geometry.attributes.uv
  for (let index = 0; index < points.count; index++) uv.setY(index, (points.getY(index) - low) / (high - low))
  return geometry
}

function turned(shape, options) {
  const fit = fitLabel(shape, { wrap: options.wrap })
  const radius = wallOf(shape, fit.band) + 0.15
  const height = shape.size[1]
  const parts = [
    { name: "body", geometry: lathe(shape.profile), role: "body", finish: shape.liquid ? "glass" : "aluminium", away: [0, 0, 0] },
    { name: "label", geometry: labelGeometry(shape, fit), role: "label", finish: shape.liquid ? "paper" : { kind: "gloss", metal: 0.4 }, away: [0, 0, 0], wrap: { radius, band: fit.band, arc: fit.arc, fit } },
  ]
  if (shape.liquid) parts.unshift({ name: "liquid", geometry: lathe(shape.liquid, 48), role: "liquid", finish: "liquid", away: [0, 0, 0] })
  if (shape.lid) {
    // Apart, the lid rises well clear and tips toward the eye, so its top and tab are seen.
    const lifted = { away: [0, height * 0.62, height * 0.08], tip: { pivot: [0, shape.lid[shape.lid.length - 1][1], 0], axis: [1, 0, 0], angle: 0.85 } }
    parts.push({ name: "lid", geometry: lathe(shape.lid, 96), role: "lid", finish: "aluminium", ...lifted })
    // The pull tab: riveted at the middle of the lid, its ring toward the back. Opening lifts the
    // ring and presses it flat again, the mouth open by then.
    const top = shape.lid[shape.lid.length - 1][1] + 0.05
    const tab = rounded(11, 20, 5.2, 0, 4)
    const hole = rounded(7, 7.5, 3.4, 0, 9.2)
    tab.holes.push(hole)
    const geometry = new THREE.ExtrudeGeometry(tab, { depth: 0.5, bevelEnabled: false, curveSegments: 6 }).rotateX(-Math.PI / 2).translate(0, top, 0)
    const rivet = new THREE.CylinderGeometry(1.6, 1.8, 0.7, 12).translate(0, top + 0.35, 0)
    parts.push({ name: "tab", geometry: merge([geometry, rivet]), role: "tab", finish: "aluminium", ...lifted, open: { pivot: [0, top, 0], axis: [1, 0, 0], angle: 0.75, back: true } })
    // The mouth: the oval the tab's nose pushes in, in front of it. Shut, it lies a hair under
    // the lid and is not seen; half way open it comes through, dark as the inside of a can.
    const panel = shape.lid.filter(([r]) => r <= 24).reverse()
    const lidAt = (r) => {
      const next = Math.max(1, panel.findIndex(([edge]) => edge >= r))
      const [[r0, y0], [r1, y1]] = [panel[next - 1], panel[next]]
      return y0 + ((y1 - y0) * (r - r0)) / (r1 - r0)
    }
    const rim = []
    for (let step = 0; step < 28; step++) rim.push([9 * Math.cos((step / 28) * TURN), 13.5 + 8 * Math.sin((step / 28) * TURN)])
    const mouth = new THREE.BufferGeometry()
    mouth.setAttribute("position", new THREE.Float32BufferAttribute([[0, 13.5], ...rim].flatMap(([x, z]) => [x, lidAt(Math.hypot(x, z)) - 0.3, z]), 3))
    mouth.setIndex(rim.flatMap((_, step) => [0, ((step + 1) % 28) + 1, step + 1]))
    mouth.computeVertexNormals()
    parts.push({ name: "mouth", geometry: mouth, role: "mouth", finish: "dark", ...lifted, open: { pivot: [0, 0, 0], axis: [1, 0, 0], angle: 0, lift: [0, 1, 0], from: 0.15 } })
  }
  if (shape.cap) {
    const top = shape.cap[shape.cap.length - 1][1]
    // A crown cap pops up and tips; a jar's lid unscrews and rises. Both gold lacquered metal
    // unless the product's finish says (`cap`).
    const crown = shape.liquid && shape.size[1] > 150
    parts.push({
      name: "cap", geometry: lathe(shape.cap, 48), role: "cap", finish: { kind: "aluminium", color: "#c9a24c" }, away: [0, height * 0.3, 0],
      open: crown ? { pivot: [0, top, 6], axis: [1, 0, 0], angle: -0.55, lift: [0, 16, 0] } : { pivot: [0, top, 0], axis: [0, 1, 0], angle: -1.6, lift: [0, 13, 0] },
    })
  }
  return parts
}

// ---------------------------------------------------------------- a tube, standing on its cap
function tube(shape) {
  const { radius: R, cap, crimp, band } = shape
  const across = (y, theta, grow = 1) => {
    // Round at the shoulder, pressed flat toward the crimp: half-width and half-depth.
    const s = THREE.MathUtils.smoothstep(y, cap + 6, crimp[0]) ** 1.15
    const a = R * (1 + (Math.PI / 2 - 1) * s) * grow
    const b = R * (1 - 0.96 * s) * grow
    return [a * Math.sin(theta), y, b * Math.cos(theta)]
  }
  const surface = (y0, y1, grow) => sheet(96, 40, (u, v) => across(y0 + (y1 - y0) * v, Math.PI + u * TURN, grow))
  const shoulder = lathe([[R, cap], [R, cap + 0.01]], 48)
  const capGeometry = merge([lathe([[0, 0.6], [R - 1.2, 0], [R, 1.4], [R, cap - 1], [R - 1.5, cap]], 48), new THREE.CylinderGeometry(R - 1.5, R - 1.5, 0.2, 48).translate(0, cap, 0)])
  const seal = new THREE.BoxGeometry(R * Math.PI, crimp[1] - crimp[0], 1.4).translate(0, (crimp[0] + crimp[1]) / 2, 0)
  return [
    { name: "body", geometry: merge([surface(cap, crimp[0], 1), shoulder]), role: "body", finish: { kind: "plastic", color: "#f3f4f1" }, away: [0, 26, 0] },
    { name: "label", geometry: surface(band[0], band[1], 1.004), role: "label", finish: { kind: "gloss" }, away: [0, 26, 0] },
    { name: "seal", geometry: seal, role: "seal", finish: { kind: "plastic", color: "#f3f4f1" }, away: [0, 26, 0] },
    { name: "cap", geometry: capGeometry, role: "cap", finish: { kind: "plastic", color: "#2c3034" }, away: [0, -8, 0] },
  ]
}

// ---------------------------------------------------------------- a stand-up pouch
function pouch(shape) {
  const [W, H] = shape.size
  const { gusset, seal } = shape
  // How far the face stands out from the middle, at a point across (x) and up (y).
  const depth = (x, y) => {
    const across = 1 - (2 * x / W) ** 2
    const fill = (1 - THREE.MathUtils.smoothstep(y, 0, H - seal)) ** 0.75
    return (gusset / 2) * fill * Math.max(0, across) ** (0.5 + 0.4 * (y / H))
  }
  const face = (side) => sheet(28, 44, (u, v) => {
    const x = -W / 2 + u * W
    const y = v * H
    return [x, y, side * depth(x, y)]
  }, { reverse: side < 0 })
  const front = face(1)
  const back = face(-1)
  planarUv(front, [-W / 2, W / 2], [0, H], [0, 0.5])
  planarUv(back, [-W / 2, W / 2], [0, H], [0.5, 1], [0, 1], true)
  // The base: the gusset opened into an oval.
  const base = new THREE.CircleGeometry(1, 40).rotateX(Math.PI / 2).scale(W / 2, 1, gusset / 2)
  return [
    { name: "label", geometry: merge([front, back]), role: "label", finish: { kind: "matte" }, away: [0, 0, 0], facing: [0, 0, 1] },
    { name: "body", geometry: base, role: "body", finish: { kind: "plastic", color: "#e9ebe6" }, away: [0, 0, 0] },
  ]
}

// ---------------------------------------------------------------- a card on its long edge
function card(shape) {
  const [W, H, D] = shape.size
  const outline = rounded(W, H, shape.corner, 0, H / 2)
  const body = new THREE.ExtrudeGeometry(outline, { depth: D, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -D / 2)
  const front = planarUv(new THREE.ShapeGeometry(outline, 6).translate(0, 0, D / 2 + 0.02), [-W / 2, W / 2], [0, H], [0, 0.5])
  const back = planarUv(new THREE.ShapeGeometry(outline, 6).rotateY(Math.PI).translate(0, 0, -D / 2 - 0.02), [-W / 2, W / 2], [0, H], [0.5, 1], [0, 1], true)
  return [
    { name: "body", geometry: body, role: "body", finish: "card", away: [0, 0, 0] },
    { name: "label", geometry: merge([front, back]), role: "label", finish: { kind: "matte" }, away: [0, 0, 0], facing: [0, 0, 1] },
  ]
}

// ---------------------------------------------------------------- a box, as a folding carton
// Six printed panels and the flaps a real carton has, each built flat in its own frame, its hinge
// at the origin, and stood up by turning it `folded` radians about its hinge's axis. Unfolded
// (`peel` 1) every turn is undone and the box lies as the sheet a printer cuts, in the plane of
// its front. The front is the root; the right side hangs on its right edge, the back on the right
// side, the left side on the front's left edge, the top on the back's top edge (so it opens like
// a lid, `open`), the bottom on the front's bottom edge.
//
// The net, as one picture (UVs from its bottom left), is laid out:
//                         | top    |
//   | left | front | right | back   |
//          | bottom |
// so it is 2w + 2d across and h + 2d up. A box may instead take a picture a face.
//
// The flaps are plain board, outside the picture (shapes.js boxFlaps): a tuck on the top and one
// on the bottom, a dust flap under each end of both, and the glue flap that joins the sheet into
// a tube. Shut, they lie inside; opening the top lifts its tuck out and stands the dust flaps up
// (`open.from`: where on the way open a flap starts to move). Every panel has the board's
// thickness behind it, so a cut edge shows the board.
//
// `options.bag`: an inner bag stands inside (true, or a finish), and rises a little out of the
// open top. It is not there once the carton is unfolded.

// A sheet of board cut to `outline` (in the face's own plane): its outer side at z = 0, its
// thickness behind.
const boardOf = (outline, thick) => new THREE.ExtrudeGeometry(outline, { depth: thick, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -thick)

// A flap `w` along its hinge from `x0` and `l` out from it (up, or down the face), its two free
// corners cut back.
function flapOutline(x0, w, l, cut, down = false) {
  const s = down ? -1 : 1
  const shape = new THREE.Shape()
  shape.moveTo(x0, 0)
  shape.lineTo(x0 + w, 0)
  shape.lineTo(x0 + w, s * (l - cut))
  shape.quadraticCurveTo(x0 + w, s * l, x0 + w - cut, s * l)
  shape.lineTo(x0 + cut, s * l)
  shape.quadraticCurveTo(x0, s * l, x0, s * (l - cut))
  shape.lineTo(x0, 0)
  return shape
}

// What is behind a printed panel: its inner side and its four cut edges (a slab without its front).
function behind(x0, x1, y0, y1, thick) {
  // Held a hair inside the panel's own edges: at a crease the next panel's print covers the
  // board's edge, as it does on a real carton, and the two never lie in one plane.
  const in_ = 0.2
  const slab = new THREE.BoxGeometry(x1 - x0 - 2 * in_, y1 - y0 - 2 * in_, thick).translate((x0 + x1) / 2, (y0 + y1) / 2, -thick / 2).toNonIndexed()
  // A box's sides come in the order +x, -x, +y, -y, +z, -z, six corners each: the fifth is left out.
  const keep = (name, size) => {
    const from = slab.attributes[name].array
    const list = new Float32Array(30 * size)
    list.set(from.subarray(0, 24 * size))
    list.set(from.subarray(30 * size, 36 * size), 24 * size)
    return new THREE.BufferAttribute(list, size)
  }
  const made = new THREE.BufferGeometry()
  made.setAttribute("position", keep("position", 3))
  made.setAttribute("normal", keep("normal", 3))
  made.setAttribute("uv", keep("uv", 2))
  return made
}

// An inner bag: a pouch a little smaller than the carton, pinched flat toward its top and folded
// over once, gently creased, as a bag of tea or coffee stands in its box.
function bagOf(W, H, D) {
  const [w, h, d] = [W - 7, H - 12, D - 7]
  const bag = new THREE.BoxGeometry(w, h, d, 10, 18, 6).translate(0, h / 2 + 1.5, 0)
  const at = bag.attributes.position
  for (let index = 0; index < at.count; index++) {
    const [x, y, z] = [at.getX(index), at.getY(index), at.getZ(index)]
    const up = THREE.MathUtils.smoothstep(y, h * 0.58, h * 0.97)
    // Pinched to a seam along x, the seam leaning back a touch; soft folds run down from it.
    const fold = Math.sin(x * 0.55) * Math.sin(y * 0.21 + x * 0.08) * 0.9 * (0.25 + up)
    at.setXYZ(index, x * (1 + 0.03 * up), y, z * (1 - 0.9 * up) - 2.5 * up + (Math.abs(z) > d * 0.3 ? Math.sign(z) * fold : 0))
  }
  // The fold at its top: a flat strip turned over the seam.
  const seal = new THREE.BoxGeometry(w * 1.03, 9, 1.6, 6, 2, 1).translate(0, h - 2, -2.5 + 1.4)
  const made = merge([bag, seal])
  made.computeVertexNormals()
  return made
}

function box(shape, options = {}) {
  const [W, H, D] = shape.size
  const across = 2 * W + 2 * D
  const up = H + 2 * D
  const { tuck, dust, glue, board } = boxFlaps(shape.size)
  // Each panel: its own flat rectangle [x0, x1] x [y0, y1], where that lies in the net, and its hinge.
  const FACES = [
    { face: "front", rect: [-W / 2, W / 2, 0, H], net: [D + W / 2, D], parent: null, hinge: { at: [0, 0, D / 2], axis: [0, 1, 0], folded: 0 } },
    { face: "right", rect: [0, D, 0, H], net: [D + W, D], parent: "front", hinge: { at: [W / 2, 0, 0], axis: [0, 1, 0], folded: Math.PI / 2 } },
    { face: "back", rect: [0, W, 0, H], net: [2 * D + W, D], parent: "right", hinge: { at: [D, 0, 0], axis: [0, 1, 0], folded: Math.PI / 2 } },
    { face: "left", rect: [-D, 0, 0, H], net: [D, D], parent: "front", hinge: { at: [-W / 2, 0, 0], axis: [0, 1, 0], folded: -Math.PI / 2 } },
    { face: "top", rect: [0, W, 0, D], net: [2 * D + W, D + H], parent: "back", hinge: { at: [0, H, 0], axis: [1, 0, 0], folded: -Math.PI / 2 } },
    { face: "bottom", rect: [-W / 2, W / 2, -D, 0], net: [D + W / 2, D], parent: "front", hinge: { at: [0, 0, 0], axis: [1, 0, 0], folded: Math.PI / 2 } },
  ]
  const parts = []
  for (const { face, rect, net, parent, hinge } of FACES) {
    const [x0, x1, y0, y1] = rect
    const plane = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 1, 1).translate((x0 + x1) / 2, (y0 + y1) / 2, 0)
    const where = [(net[0] + x0) / across, (net[0] + x1) / across, (net[1] + y0) / up, (net[1] + y1) / up]
    planarUv(plane, [x0, x1], [y0, y1], [where[0], where[1]], [where[2], where[3]])
    // Where each corner is on the panel (-1 to 1 each way) and the panel's half size, mm: the
    // finish rounds the board over at a fold or a cut edge by them (finish.js creasePatch).
    const corners = plane.attributes.position
    const edge = new Float32Array(corners.count * 2)
    const half = new Float32Array(corners.count * 2)
    for (let index = 0; index < corners.count; index++) {
      edge.set([Math.sign(corners.getX(index) - (x0 + x1) / 2), Math.sign(corners.getY(index) - (y0 + y1) / 2)], index * 2)
      half.set([(x1 - x0) / 2, (y1 - y0) / 2], index * 2)
    }
    plane.setAttribute("aEdge", new THREE.BufferAttribute(edge, 2))
    plane.setAttribute("aHalf", new THREE.BufferAttribute(half, 2))
    const common = { face, parent, hinge, net: where, away: [0, 0, 24] }
    parts.push({ name: face, geometry: plane, role: "label", finish: { kind: "matte" }, facing: [0, 0, 1], ...common })
    parts.push({ name: `${face}-inside`, geometry: behind(x0, x1, y0, y1, board), role: "body", finish: "card", ...common })
  }
  // The top is the lid: opening turns it up and back from its hinge.
  for (const part of parts) if (part.face === "top") part.open = { angle: 1.9 }
  // The flaps. A flap's hinge stands a little inside its panel's edge, as board folded behind board does.
  const seam = new THREE.Shape()
  seam.moveTo(0, 0)
  seam.lineTo(glue, glue * 0.8)
  seam.lineTo(glue, H - glue * 0.8)
  seam.lineTo(0, H)
  seam.lineTo(0, 0)
  const inward = -Math.PI / 2
  const FLAPS = [
    { face: "tuck", parent: "top", outline: flapOutline(1.5, W - 3, tuck, tuck * 0.45), hinge: { at: [0, D - 0.9, 0], axis: [1, 0, 0], folded: inward }, open: { angle: 0.45, from: 0.12 } },
    { face: "dust-left", parent: "left", outline: flapOutline(-D + 2, D - 4, dust, dust * 0.5), hinge: { at: [0, H - 1, 0], axis: [1, 0, 0], folded: inward }, open: { angle: 2.0, from: 0.4 } },
    { face: "dust-right", parent: "right", outline: flapOutline(2, D - 4, dust, dust * 0.5), hinge: { at: [0, H - 1, 0], axis: [1, 0, 0], folded: inward }, open: { angle: 2.0, from: 0.4 } },
    { face: "tuck-bottom", parent: "bottom", outline: flapOutline(-W / 2 + 1.5, W - 3, tuck, tuck * 0.45, true), hinge: { at: [0, -D + 0.9, 0], axis: [1, 0, 0], folded: -inward } },
    { face: "dust-left-bottom", parent: "left", outline: flapOutline(-D + 2, D - 4, dust, dust * 0.5, true), hinge: { at: [0, 1, 0], axis: [1, 0, 0], folded: -inward } },
    { face: "dust-right-bottom", parent: "right", outline: flapOutline(2, D - 4, dust, dust * 0.5, true), hinge: { at: [0, 1, 0], axis: [1, 0, 0], folded: -inward } },
    { face: "glue", parent: "back", outline: seam, hinge: { at: [W - 0.9, 0, 0], axis: [0, 1, 0], folded: Math.PI / 2 } },
  ]
  for (const { face, parent, outline, hinge, open } of FLAPS) {
    parts.push({ name: face, geometry: boardOf(outline, board), role: "body", finish: "card", face, parent, hinge, open, away: [0, 0, 0] })
  }
  if (options.bag) {
    parts.push({
      name: "bag", geometry: bagOf(W, H, D), role: "body", finish: options.bag === true ? { kind: "plastic", color: "#cfc7b4", gloss: 0.55, metal: 0.55 } : options.bag,
      away: [0, 60, 0], open: { pivot: [0, 0, 0], axis: [1, 0, 0], angle: 0, lift: [0, Math.min(26, H * 0.18), 0], from: 0.55 }, sheet: false,
    })
  }
  return parts
}

// ---------------------------------------------------------------- devices
function slab(shape) {
  const [W, H, D] = shape.size
  const r = shape.corner
  const bevel = Math.min(1, D / 6)
  const outline = rounded(W - 2 * bevel, H - 2 * bevel, r - bevel, 0, H / 2)
  const body = new THREE.ExtrudeGeometry(outline, { depth: D - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -D / 2 + bevel)
  // The glass and the screen stand a little proud of the body, far enough apart to keep clear
  // in the depth buffer when the thing is small and far off.
  const glass = new THREE.ShapeGeometry(rounded(W - 0.6, H - 0.6, r - 0.3, 0, H / 2), 8).translate(0, 0, D / 2 + 0.12)
  const [sw, sh] = shape.label
  const screenShape = rounded(sw, sh, Math.max(1, r - shape.bezel), 0, H / 2)
  const screen = planarUv(new THREE.ShapeGeometry(screenShape, 8).translate(0, 0, D / 2 + 0.3), [-sw / 2, sw / 2], [H / 2 - sh / 2, H / 2 + sh / 2])
  const camera = new THREE.ExtrudeGeometry(rounded(W * 0.36, W * 0.36, W * 0.09, -W / 2 + W * 0.24, H - W * 0.24), { depth: 1.2, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -D / 2 - 1.2)
  return [
    // Apart, the three stand clear of each other by about twice the body's depth: read from a
    // three-quarter view as body, glass and screen, not as one slab.
    { name: "body", geometry: merge([body, camera]), role: "body", finish: "aluminium", away: [0, 0, -14] },
    { name: "glass", geometry: glass, role: "glass", finish: "dark", away: [0, 0, 4] },
    { name: "screen", geometry: screen, role: "screen", finish: "screen", away: [0, 0, 20], facing: [0, 0, 1] },
  ]
}

function laptop(shape) {
  const [W, , D] = shape.size
  const { base: B, lid: L, corner: r } = shape
  const [sw, sh] = shape.label
  // The base: a slab in plan, the keyboard sunk into it, the trackpad in front.
  const base = new THREE.ExtrudeGeometry(rounded(W, D, r), { depth: B, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2)
  const well = new THREE.PlaneGeometry(W - 34, 112).rotateX(-Math.PI / 2).translate(0, B + 0.05, -D / 2 + 70)
  const keys = []
  for (let row = 0; row < 6; row++) {
    for (let column = 0; column < 15; column++) {
      const wide = row === 5 && column > 4 && column < 10
      if (row === 5 && column > 5 && column < 10) continue
      const key = new THREE.BoxGeometry(wide ? 84 : 15.4, 0.7, 15.4).translate(-W / 2 + 26 + column * 17.6 + (wide ? 34 : 0), B + 0.35, -D / 2 + 22 + row * 17.6)
      keys.push(key)
    }
  }
  const pad = new THREE.PlaneGeometry(118, 72).rotateX(-Math.PI / 2).translate(0, B + 0.04, D / 2 - 48)
  // The lid, built upright in its hinge's frame: its foot on the hinge, the screen facing +z.
  const lid = new THREE.ExtrudeGeometry(rounded(W, D, r, 0, D / 2), { depth: L, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -L)
  const bezel = new THREE.ShapeGeometry(rounded(W - 1, D - 1, r - 0.5, 0, D / 2), 8).translate(0, 0, 0.2)
  const screen = planarUv(new THREE.ShapeGeometry(rounded(sw, sh, 2, 0, D / 2 + 4), 4).translate(0, 0, 0.5), [-sw / 2, sw / 2], [D / 2 + 4 - sh / 2, D / 2 + 4 + sh / 2])
  // Closed, the lid lies over the base (a quarter turn about its hinge); open, it stands 110
  // degrees up from there.
  const open = { pivot: [0, B, -D / 2], axis: [1, 0, 0], folded: Math.PI / 2, angle: -1.92 }
  const onLid = (geometry) => geometry.translate(0, B, -D / 2)
  return [
    { name: "base", geometry: base, role: "body", finish: "aluminium", away: [0, -10, 0] },
    { name: "keys", geometry: merge([well, ...keys]), role: "keys", finish: "dark", away: [0, 0, 0] },
    { name: "pad", geometry: pad, role: "glass", finish: { kind: "plastic", color: "#b9bdc2", metal: 0.6, gloss: 0.5 }, away: [0, 0, 0] },
    { name: "lid", geometry: onLid(lid), role: "lid", finish: "aluminium", away: [0, 0, -14], open },
    { name: "bezel", geometry: onLid(bezel), role: "glass", finish: "dark", away: [0, 0, -4], open },
    { name: "screen", geometry: onLid(screen), role: "screen", finish: "screen", away: [0, 0, 10], open, facing: [0, 0, 1] },
  ]
}

const BUILD = { turned, tube, pouch, card, box, phone: slab, tablet: slab, laptop }

// The geometry is made once a form and size, however many products use it.
const made = new Map()
export function makeForm(form, options = {}) {
  const shape = shapeOf(form, options)
  if (!shape) throw new Error(`no form called ${form}`)
  const key = typeof form === "string" ? `${form}:${options.kind || ""}:${options.size || ""}:${options.wrap || ""}:${options.bag ? JSON.stringify(options.bag) : ""}` : null
  if (key && made.has(key)) return made.get(key)
  const parts = BUILD[shape.kind](shape, options)
  for (const part of parts) {
    part.geometry.computeBoundingSphere()
    if (!part.geometry.attributes.normal) part.geometry.computeVertexNormals()
  }
  const result = { shape, parts }
  if (key) made.set(key, result)
  return result
}

// How many vertices a form takes, all its parts together: a test holds it to a budget.
export const formVertices = (form, options) => makeForm(form, options).parts.reduce((sum, part) => sum + part.geometry.attributes.position.count, 0)
