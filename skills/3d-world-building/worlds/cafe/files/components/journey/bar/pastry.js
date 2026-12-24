// What was baked: croissants with their layers showing, canelés, lemon tarts. One of each is made,
// in metres, and stood about by Bar.js as copies. A point's colour is how long the oven had it.
import * as THREE from "three"
import { createBuilder, seeded } from "../world/build.js"

const TAU = Math.PI * 2
const smooth = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
// From raw to burnt.
const BAKE = [[0, "#f1dcaa"], [0.25, "#e3b767"], [0.5, "#c78a35"], [0.72, "#93591c"], [0.88, "#55300f"], [1, "#291407"]].map(([at, colour]) => [at, new THREE.Color(colour)])
const baked = (u) => {
  const at = Math.min(0.999, Math.max(0, u))
  const next = BAKE.findIndex(([stop]) => stop > at)
  const [[a, from], [b, to]] = [BAKE[next - 1], BAKE[next]]
  return from.clone().lerp(to, (at - a) / (b - a))
}

// A croissant is a triangle of dough rolled up: its edge runs round it as a screw, out from the
// middle to either horn, and each turn of it lies a step below the last.
export function croissant({ seed = 1, turns = 2.3, thick = 0.034, bend = 1.02, round = 0.077 } = {}) {
  const random = seeded(seed * 53)
  const waves = Array.from({ length: 6 }, () => [1 + random() * 4, random() * TAU, 0.5 + random()])
  const wave = (a, b) => waves.reduce((sum, [f, phase, by], k) => sum + by * Math.sin(a * f + b * (k % 3 + 1) + phase), 0) / 6
  // Where along one turn the rows of points lie: close together at its lip.
  const ROWS = [0, 0.06, 0.16, 0.3, 0.46, 0.62, 0.76, 0.87, 0.94, 0.98, 1]
  const SIDES = 44
  const points = []
  const colours = []
  const uvs = []
  const index = []
  for (const way of [-1, 1]) {
    const from = points.length / 3
    let rows = 0
    for (let turn = 0; turn < turns + 1; turn++) {
      for (const f of ROWS) {
        const s = turn + f
        for (let side = 0; side <= SIDES; side++) {
          const a = (side / SIDES) * TAU
          // (Its seam is underneath: a = 0 is down.)
          const u = Math.min(1, Math.max(0, (s - side / SIDES + 0.12 * Math.sin(a) * way) / (turns + 0.02)))
          const swell = Math.max(0, 1 - u ** 2.3) ** 0.78
          const wide = thick * swell + 0.0048 * (1 - u ** 6)
          const lip = smooth(0.8, 1, f)
          const step = (0.0062 * swell + 0.0013) * (0.8 + 0.6 * wave(s * 2, a))
          const puff = Math.sin(Math.PI * Math.min(1, f * 1.02)) ** 0.7
          let r = wide * 0.93 + step * (f ** 0.7 - 0.5 - 0.34 * lip ** 3) + 0.0034 * puff * swell + 0.0024 * swell * wave(s * 3.1 + 2, a * 2)
          if (u >= 1) r = 0.0004
          const down = -Math.cos(a)
          // It sat on a tray: flat below.
          const [across, up] = [Math.sin(a) * r * 1.06, Math.max(down * r, -thick * 0.66 * swell - 0.003)]
          const b = way * u * bend
          const out = round - across
          points.push(Math.sin(b) * out, up - 0.0035 * u * u, round - Math.cos(b) * out)
          // Brownest where it stands up: the lips and the crown; pale in the folds and beneath.
          const crown = smooth(-0.75, 0.85, up / Math.max(0.004, r))
          const fold = smooth(0.0, 0.2, f)
          let bake = 0.2 + 0.4 * crown * (0.35 + 0.65 * fold) + 0.24 * smooth(0.5, 0.95, f) * crown + 0.2 * wave(s * 2.2, a * 2) + 0.16 * u ** 3
          if (f >= 0.98) bake -= 0.05
          if (f === 0) bake = 0.12 + 0.1 * crown
          const colour = baked(bake)
          colours.push(colour.r, colour.g, colour.b)
          uvs.push(s, side / SIDES)
        }
        rows += 1
      }
    }
    for (let row = 0; row < rows - 1; row++) for (let side = 0; side < SIDES; side++) {
      const a = from + row * (SIDES + 1) + side
      const list = [a, a + 1, a + SIDES + 2, a, a + SIDES + 2, a + SIDES + 1]
      index.push(...(way < 0 ? list : [list[0], list[2], list[1], list[3], list[5], list[4]]))
    }
  }
  return finish(points, colours, uvs, index)
}

// Points and triangles made one geometry, those that have no size left out.
function finish(points, colours, uvs, index) {
  const at = (k) => new THREE.Vector3().fromArray(points, k * 3)
  const kept = []
  for (let k = 0; k < index.length; k += 3) {
    const [a, b, c] = [at(index[k]), at(index[k + 1]), at(index[k + 2])]
    if (b.sub(a).cross(c.sub(a)).lengthSq() > 1e-18) kept.push(index[k], index[k + 1], index[k + 2])
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  built.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3))
  built.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
  built.setIndex(kept)
  built.computeVertexNormals()
  return built
}

// A canelé: custard baked in a fluted copper mould until its sugar is nearly black.
export function canele() {
  const [ROWS, SIDES, RIBS] = [16, 90, 10]
  const points = []
  const colours = []
  const uvs = []
  const index = []
  for (let row = 0; row <= ROWS; row++) {
    const v = row / ROWS
    // Up the side, over the shoulder, and into the hollow of its top.
    const [r, y] = v < 0.62 ? [0.0268 - 0.0042 * (v / 0.62) + 0.0012 * Math.sin((v / 0.62) * Math.PI), 0.046 * (v / 0.62)] : v < 0.8 ? [0.0226 - 0.0062 * smooth(0.62, 0.8, v), 0.046 + 0.0042 * Math.sin(((v - 0.62) / 0.18) * Math.PI * 0.62)] : [0.0164 * (1 - (v - 0.8) / 0.2), 0.0499 - 0.0058 * smooth(0.8, 0.97, v)]
    const flute = v < 0.62 ? 1 : 1 - smooth(0.62, 0.83, v)
    for (let side = 0; side <= SIDES; side++) {
      const a = (side / SIDES) * TAU
      const rib = Math.abs(Math.cos((a * RIBS) / 2)) ** 0.7
      const wide = r * (1 - 0.115 * flute * (1 - rib))
      points.push(Math.sin(a) * wide, y - (v > 0.62 && v < 0.83 ? 0.0012 * (1 - rib) : 0), Math.cos(a) * wide)
      const blister = 0.05 * Math.sin(a * 17 + v * 40) * Math.sin(v * 60 - a * 5)
      const colour = baked(0.86 + 0.12 * (1 - rib) * flute - 0.1 * rib * flute * smooth(0.05, 0.4, v) + (v > 0.8 ? 0.06 : 0) + blister)
      colours.push(colour.r, colour.g, colour.b)
      uvs.push(side / SIDES * 3, v * 2)
    }
  }
  for (let row = 0; row < ROWS; row++) for (let side = 0; side < SIDES; side++) {
    const a = row * (SIDES + 1) + side
    index.push(a, a + 1, a + SIDES + 2, a, a + SIDES + 2, a + SIDES + 1)
  }
  return finish(points, colours, uvs, index)
}

// A lemon tart: a short crust with a pinched rim, curd, and three peaks of toasted meringue.
export function tart() {
  const b = createBuilder({ edge: 0.0006 })
  const PINCH = 22
  const [ROWS, SIDES] = [9, 110]
  const crust = [[0.0285, 0.0], [0.0312, 0.0015], [0.0352, 0.0125], [0.0368, 0.0168], [0.0366, 0.0186], [0.0352, 0.0193], [0.0337, 0.0184], [0.0328, 0.016], [0.0326, 0.0125], [0.032, 0.011]]
  const rows = crust.map(([r, y], row) => Array.from({ length: SIDES }, (_, side) => {
    const a = (side / SIDES) * TAU
    const pinch = Math.abs(Math.cos((a * PINCH) / 2)) ** 0.8 - 0.5
    const by = row > 0 && row <= ROWS ? 0.0017 * pinch * smooth(0, 3, row) : 0
    return [Math.sin(a) * (r + by), y + (row > 2 ? by * 0.3 : 0), Math.cos(a) * (r + by)]
  }))
  b.skin(rows, { closed: true, fine: 1, rough: 0.6, paint: (x, y, z) => baked(0.3 + 0.26 * smooth(0.008, 0.0185, y) + 0.05 * Math.sin(Math.atan2(x, z) * 31)) })
  b.lathe([[0.0333, 0.0146], [0.0322, 0.0156], [0.028, 0.0163], [0.0001, 0.0168]], { sides: 64, color: "#eeb40f", rough: 0.07 })
  const kiss = [[0.0074, 0], [0.0086, 0.0018], [0.0084, 0.0042], [0.0064, 0.0068], [0.0042, 0.0088], [0.0026, 0.0108], [0.0014, 0.0132], [0.0004, 0.0148], [0.0001, 0.015]]
  const toast = new THREE.Color("#a8621c")
  const white = new THREE.Color("#fbf3dc")
  ;[[-0.013, 0.004, 1.05], [-0.006, -0.0135, 0.92], [0.0025, 0.002, 0.8]].forEach(([x, z, scale], index) => {
    b.lathe(kiss, { at: [x, 0.0162, z], turn: [0.1 * Math.sin(index * 2), index, 0.1 * Math.cos(index * 3)], scale, sides: 20, rough: 0.48, paint: (px, y, pz) => white.clone().lerp(toast, smooth(0.0075, 0.0148, y + 0.0022 * Math.sin(Math.atan2(px, pz) * 2 + index)) * 0.9) })
  })
  for (let crumb = 0; crumb < 16; crumb++) {
    const [a, r] = [0.6 + 1.5 * ((crumb * 0.618) % 1), 0.014 + 0.014 * ((crumb * 0.37) % 1)]
    b.box(0.0019, 0.0014, 0.0024, { edge: 0, at: [Math.sin(a) * r, 0.0166, Math.cos(a) * r], turn: [crumb, crumb * 1.7, 0.4], color: ["#7f9c2f", "#a9bd4f", "#5f7f25"][crumb % 3], rough: 0.7 })
  }
  return b.geometry()
}
