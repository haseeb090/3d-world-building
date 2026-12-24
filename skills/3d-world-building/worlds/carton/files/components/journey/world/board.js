// The example's own board, laid over the kit's folding box (forms.js): thicker, foil on its inside and
// raw board at every cut edge, a round window with leaves behind it, and the name raised in foil. It
// changes the parts the kit has made for this size of box and keeps, so the kit draws them as its own;
// its closed bag becomes an open one, the top rolled down and the tea showing.
// An owner's own picture goes on the kit's box as it is: this window and this name are Wrenfold's.
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { createBuilder, seeded } from "./build.js"
import { makeForm } from "./forms.js"
import { NAME } from "./name.js"

const THICK = 1.3 // mm
const UNDER = 0.2 // how far under the print the board's own face lies: in one plane the two would flicker
const RAW = [0, 224, 0, 0] // aSurf: no pattern, rough, no metal
const FOIL = [0, 122, 127, 0] // laid smooth: what the clear lines of the print show
// Whole tea as it lies dry: near black, some brown, a few golden tips.
export const LEAF = ["#3b2a1c", "#241a13", "#4b3521", "#1d1713", "#33241a", "#6d4d28", "#2a1e16"]

// Foil on the faces of a sheet of board: smooth under the print, pressed with small diamonds inside; bare
// board on its edges.
function faced(geometry) {
  const b = createBuilder()
  b.add(geometry, { is: "knurl", size: 920, bump: 0.3, rough: 0.46, metal: 1 })
  const made = b.geometry()
  const { normal, aSurf } = made.attributes
  for (let k = 0; k < normal.count; k++) if (normal.getZ(k) > -0.5) aSurf.array.set(normal.getZ(k) > 0.5 ? FOIL : RAW, k * 4)
  return made
}

// The inner bag, brown paper that has been crumpled, its top rolled down, and the tea in it to the brim.
function openBag(W, H, D) {
  const b = createBuilder()
  const random = seeded(5)
  const [hw, hd] = [W / 2 - 4.4, D / 2 - 4.4]
  const paper = { color: "#806b42", is: "paper", size: 40, rough: 0.7 }
  // Round the mouth: a rectangle with full corners, soft and never quite straight.
  const ring = Array.from({ length: 180 }, (_, k) => {
    const a = (k / 180) * Math.PI * 2
    const [c, s] = [Math.cos(a), Math.sin(a)]
    return { a, x: hw * Math.sign(c) * Math.abs(c) ** 0.36, z: hd * Math.sign(s) * Math.abs(s) ** 0.36, out: [Math.sign(c) * Math.abs(c) ** 1.6, Math.sign(s) * Math.abs(s) ** 1.6] }
  })
  const roll = [[-9, -136], [-9.5, -96], [-9, -62], [-5.6, -46], [-2.6, -34], [-2.2, -15], [-1.5, -6], [-0.5, -1.6], [0.7, -0.2], [2.0, -1.4], [2.5, -4.6], [2.2, -10], [1.7, -15.5]]
  // Creases run any way across it, each a sharp fold.
  const folds = Array.from({ length: 13 }, () => [2 + 17 * random(), (random() - 0.5) * 0.3, random() * 6.283, 0.2 + 0.5 * random()])
  b.skin(roll.map(([off, down], i) => ring.map(({ a, x, z, out }) => {
    const along = i < 8 ? down : -down - 4 // the roll has the other side of the paper out
    const soft = folds.reduce((sum, [many, lean, from, deep]) => sum + deep * (Math.abs(((a * Math.round(many)) / Math.PI + along * lean + from) % 2 - 1) - 0.5), 0) + 0.32 * Math.sin(a * 7 + i * 0.8)
    return [x + out[0] * (off + soft), H - 3 + down + 1.5 * Math.sin(a * 2 + 0.7) + 0.5 * Math.sin(a * 5 + i * 0.4), z + out[1] * (off + soft)]
  })), { closed: true, thick: 0.4, fine: [3, 1], ...paper })
  b.box(hw * 2 - 18, 2, hd * 2 - 18, { at: [0, 1.2, 0], ...paper })
  b.box(hw * 2 - 4, 4, hd * 2 - 4, { at: [0, H - 27, 0], color: "#120d09", rough: 1 })
  for (let k = 0; k < 250; k++) {
    // Each inside the paper whichever way it lies.
    const [long, way] = [13 + random() * 12, random() * 6.283]
    const [x, z] = [(random() * 2 - 1) * (hw - 3 - (long / 2) * Math.abs(Math.cos(way))), (random() * 2 - 1) * (hd - 3 - (long / 2) * Math.abs(Math.sin(way)))]
    twisted(b, { at: [x, H - 21 + 8 * (k / 250) + 5 * (1 - (x / hw) ** 2) * (1 - (z / hd) ** 2), z], turn: [(random() - 0.5) * 0.9, way, (random() - 0.5) * 0.9], long, wide: 2 + random() * 1.1, twist: 2 + random() * 2, bend: random() * 0.4 - 0.15, seed: k + 400, color: LEAF[k % LEAF.length], rough: 0.4 })
  }
  const made = b.geometry()
  made.userData.tea = "bag"
  return made
}

// A dry leaf as it is rolled: a thin strip twisted along its length and bent.
export function twisted(b, { at, turn, long, wide, twist = 3, bend = 0.3, seed = 1, ...more }) {
  const random = seeded(seed)
  const [a0, a1, a2] = [random() * 6, random() * 6, random() * 6]
  const steps = 11
  const rows = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const s = (t - 0.5) * long
    const thick = wide * (0.24 + 0.76 * Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.92)) ** 0.7) * (1 + 0.22 * Math.sin(t * 17 + a0))
    const turned = twist * t * Math.PI + 0.4 * Math.sin(t * 9 + a1)
    const [y, z] = [bend * long * (0.25 - (t - 0.5) ** 2) * 1.6 + wide * 0.5 * Math.sin(t * 8 + a2), wide * 0.9 * Math.sin(t * 6 + a1)]
    // Across: a folded strip, broad one way and thin the other, its edges rolled in.
    rows.push(Array.from({ length: 6 }, (_, k) => {
      const a = (k / 6) * Math.PI * 2
      const [u, v] = [Math.cos(a) * thick * 0.62, Math.sin(a) * thick * (k % 2 ? 0.36 : 0.26)]
      return [s, y + u * Math.sin(turned) + v * Math.cos(turned), z + u * Math.cos(turned) - v * Math.sin(turned)]
    }))
  }
  b.skin(rows, { closed: true, caps: true, at, turn, fine: 1, ...more })
}

export function heavyBoard(size, bag, hole) {
  const { parts } = makeForm("box", { size, bag })
  if (parts.some((part) => part.name === "name")) return
  const [W, H] = size
  for (const part of parts) {
    if (part.role !== "body") continue
    if (part.name === "bag") {
      Object.assign(part, { geometry: openBag(...size), open: { ...part.open, lift: [0, 5, 0] } })
      continue
    }
    if (part.name === "front-inside") {
      const front = new THREE.Shape([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]].map(([x, y]) => new THREE.Vector2(x, y)))
      front.holes.push(new THREE.Path().absarc(hole.x - W / 2, H - hole.y, hole.r, 0, Math.PI * 2, true))
      part.geometry = new THREE.ExtrudeGeometry(front, { depth: THICK - UNDER, bevelEnabled: false, curveSegments: 48 }).translate(0, 0, -THICK)
    } else {
      part.geometry = part.geometry.clone().scale(1, 1, THICK / 0.5)
      if (part.name.endsWith("-inside")) {
        part.geometry.computeBoundingBox()
        const { min, max } = part.geometry.boundingBox
        const under = new THREE.PlaneGeometry(max.x - min.x, max.y - min.y).translate((min.x + max.x) / 2, (min.y + max.y) / 2, -UNDER).toNonIndexed()
        part.geometry = mergeGeometries([part.geometry, under])
        // A flap begins under the edge of its panel's print.
      } else part.geometry.translate(0, 0, -1.5 * UNDER)
    }
    part.geometry = faced(part.geometry)
    part.geometry.computeBoundingSphere()
  }
  const front = parts.find((part) => part.name === "front")
  const hung = { face: "front", parent: null, hinge: front.hinge, away: front.away, role: "body" }
  // The letters: each outline a shape, those inside another its holes.
  const loops = NAME.map((list) => Array.from({ length: list.length / 2 }, (_, k) => new THREE.Vector2(list[k * 2] / 100 - W / 2, H - list[k * 2 + 1] / 100)))
  const within = (inner, outer) => {
    let odd = false
    const [{ x, y }] = inner
    for (let i = 0, j = outer.length - 1; i < outer.length; j = i++) if (outer[i].y > y !== outer[j].y > y && x < ((outer[j].x - outer[i].x) * (y - outer[i].y)) / (outer[j].y - outer[i].y) + outer[i].x) odd = !odd
    return odd
  }
  const holes = loops.filter((loop) => loops.some((other) => other !== loop && within(loop, other)))
  const letters = loops.filter((loop) => !holes.includes(loop)).map((loop) => {
    const shape = new THREE.Shape(loop)
    shape.holes = holes.filter((inner) => within(inner, loop)).map((inner) => new THREE.Path(inner))
    return shape
  })
  const name = new THREE.ExtrudeGeometry(letters, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.05, bevelOffset: -0.05, bevelSegments: 1, curveSegments: 1 })
  parts.push({ ...hung, name: "name", geometry: name, finish: "aluminium" })
  // What shows in the window: leaves packed against a sheet of clear film, the dark of the heap behind.
  const b = createBuilder()
  const random = seeded(23)
  b.cylinder(hole.r * 1.5, hole.r * 1.5, 0.4, { at: [hole.x - W / 2, H - hole.y, -9], turn: [Math.PI / 2, 0, 0], color: "#1a1a1a", rough: 0.9 })
  for (let k = 0; k < 260; k++) {
    const [a, r] = [random() * Math.PI * 2, hole.r * 1.12 * Math.sqrt(random())]
    twisted(b, { at: [hole.x - W / 2 + Math.cos(a) * r, H - hole.y + Math.sin(a) * r, -2.4 - 4.6 * (k / 260) - random() * 1.2], turn: [0, 0, random() * Math.PI, "ZYX"], long: 9 + random() * 9, wide: 1.6 + random() * 1.1, twist: 2 + random() * 3, bend: random() * 0.24 - 0.12, seed: k + 2, color: LEAF[k % LEAF.length], rough: 0.36 })
  }
  const leaves = b.geometry()
  // Shoot.js draws them in their own colours, tinted by the blend.
  leaves.userData.tea = "window"
  parts.push({ ...hung, name: "leaves", geometry: leaves, finish: "matte" })
  // From behind, the print over the window would show its plain back. This disc faces that way only, and
  // Shoot.js gives it the light of the cloth, so it is seen as the hole it covers.
  const behind = new THREE.CircleGeometry(hole.r + 0.2, 48).rotateY(Math.PI).translate(hole.x - W / 2, H - hole.y, -0.3)
  behind.userData.tea = "behind"
  parts.push({ ...hung, name: "behind", geometry: behind, finish: "matte" })
}
