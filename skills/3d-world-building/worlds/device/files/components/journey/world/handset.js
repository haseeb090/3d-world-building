// The phone itself, past the plain slab the kit draws: a machined frame with its seams, buttons and
// lenses, and what is inside once it comes apart. In millimetres, as the kit's forms are: the foot
// at y = 0, the screen facing +z. The kit keeps the screen, and all that shows on it; its slab and
// its dark plate are put out of sight (Coast.js), and these stand in their place.
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { createBuilder, seeded } from "./build.js"
import { glowHead } from "./glow.js"

const [W, H] = [71.5, 146.7]
const EYE = H - 27 // how high its camera stands: in the middle, in one round bed

// ---------------------------------------------------------------- shapes
// Round a rectangle with round corners, from the foot of its right side: each point with the way
// out there. `cuts` are places along a side (from its middle, side by side) that get a point.
function ring(w, h, r, fine = 8, cuts = []) {
  const [a, b] = [w / 2 - r, h / 2 - r]
  const points = []
  for (const [side, [mx, my, dx, dy, half]] of [[a + r, 0, 0, 1, b], [0, b + r, -1, 0, a], [-a - r, 0, 0, -1, b], [0, -b - r, 1, 0, a]].entries()) {
    const [nx, ny] = [dy, -dx]
    for (const along of [-half, ...(cuts[side] || []), half]) points.push({ x: mx + dx * along, y: my + dy * along, nx, ny, seam: (cuts[side] || []).indexOf(along) % 2 === 0 })
    for (let k = 1; k < fine; k++) {
      const turn = ((k / fine) * Math.PI) / 2
      const [ox, oy] = [nx * Math.cos(turn) + dx * Math.sin(turn), ny * Math.cos(turn) + dy * Math.sin(turn)]
      points.push({ x: mx + dx * half + (ox - nx) * r, y: my + dy * half + (oy - ny) * r, nx: ox, ny: oy })
    }
  }
  return points
}

// A section drawn along such a ring: [out, z] points, smooth along its length. Only the steps of
// the ring that `keep` takes are drawn.
function band(points, section, keep = () => true) {
  const [places, facing] = [[], []]
  const ways = section.map((_, at) => {
    let [out, up] = [0, 0]
    for (const step of [at - 1, at]) {
      if (!section[step] || !section[step + 1]) continue
      const [da, db] = [section[step + 1][0] - section[step][0], section[step + 1][1] - section[step][1]]
      const long = Math.hypot(da, db)
      out -= db / long
      up += da / long
    }
    return [out / Math.hypot(out, up), up / Math.hypot(out, up)]
  })
  const put = (point, row) => {
    const [out, z] = section[row]
    places.push(point.x + point.nx * out, point.y + point.ny * out, z)
    facing.push(point.nx * ways[row][0], point.ny * ways[row][0], ways[row][1])
  }
  points.forEach((point, index) => {
    if (!keep(point)) return
    const next = points[(index + 1) % points.length]
    for (let row = 0; row < section.length - 1; row++) for (const [one, down] of [[point, 0], [point, 1], [next, 0], [next, 0], [point, 1], [next, 1]]) put(one, row + down)
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(places, 3))
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(facing, 3))
  return geometry
}
const face = (points, z, back = false) => {
  const flat = new THREE.ShapeGeometry(new THREE.Shape(points.map(({ x, y }) => new THREE.Vector2(x, y))))
  if (back) flat.rotateY(Math.PI)
  return flat.translate(0, 0, z)
}
const quarter = (e, z, down) => Array.from({ length: 5 }, (_, k) => {
  const turn = ((down ? 4 - k : k) / 4) * (Math.PI / 2)
  return [e * Math.sin(turn) - e, z + (down ? -1 : 1) * (e * Math.cos(turn) - e)]
})

// A plate with round corners and an eased edge, from z0 to z1.
export function plate(w, h, r, [z0, z1], edge = 0.2, fine = 6) {
  const e = Math.min(edge, (z1 - z0) * 0.49)
  const round = ring(w, h, r, fine)
  const inner = ring(w - 2 * e, h - 2 * e, Math.max(0.05, r - e), fine)
  return [face(inner, z1), band(round, [...quarter(e, z1), ...quarter(e, z0, true)]), face(inner, z0, true)]
}

// ---------------------------------------------------------------- what it is made of
const STEEL = { color: "#a9b8c1", metal: 1, rough: 0.3 }
const BRIGHT = { color: "#d5e0e6", metal: 1, rough: 0.12 }
const SEAM = { color: "#55626b", metal: 0, rough: 0.5 }
const INK = { color: "#2b4a5b", metal: 0.65, rough: 0.36 }
const BLACK = { color: "#04070a", metal: 0, rough: 0.3 }
const TRAY = { color: "#4a5963", metal: 1, rough: 0.62 }
const COPPER = { color: "#d58a3a", metal: 1, rough: 0.3 }
const BOARD = { color: "#0a3440", metal: 0, rough: 0.42 }
const CAN = { color: "#c2ccd2", metal: 1, rough: 0.28 }
const FLEX = { color: "#c47a1c", metal: 0.2, rough: 0.42 }
const GOLD = { color: "#e0b050", metal: 1, rough: 0.25 }

function builder() {
  const b = createBuilder()
  // Placed by its middle, on the phone's own face.
  const lay = (x, y, w, h, r, deep, look, edge, fine) => plate(w, h, r, deep, edge, fine).forEach((part) => b.add(part, { ...look, at: [x, y, 0] }))
  // A turned part whose foot stands at z, facing the back (-1) or the front (1).
  const turned = (x, y, z, way, profile, look, more = {}) => b.lathe(profile, { sides: 48, ...look, ...more, at: [x, y, z], turn: [way * (Math.PI / 2), 0, 0] })
  const screw = (x, y, z) => {
    turned(x, y, z, 1, [[1.5, 0], [1.5, 0.5], [0.001, 0.5]], CAN, { sides: 18, edge: 0.12 })
    turned(x, y, z + 0.505, 1, [[0.62, 0], [0.001, 0]].reverse(), BLACK, { sides: 5 })
  }
  return { b, lay, turned, screw }
}

function frame() {
  const { b, lay, turned, screw } = builder()
  const at = [0, H / 2, 0]
  // The band, with the plastic seams its aerials need.
  const long = H / 2 - 17
  const seams = [[-long - 0.45, -long + 0.45, long - 0.45, long + 0.45], [17.55, 18.45], [-long - 0.45, -long + 0.45, long - 0.45, long + 0.45], [17.55, 18.45]]
  const round = ring(W, H, 10, 14, seams)
  const [metal, plastic] = [({ seam }) => !seam, ({ seam }) => seam]
  const lips = [[[-0.85, 3.72], [-0.42, 3.72]], [[-0.42, 3.72], [0, 3.3]], [[0, -3.3], [-0.42, -3.72]], [[-0.42, -3.72], [-0.85, -3.72]]]
  const side = [[0, 3.3], [0.05, 2.2], [0.07, 0], [0.05, -2.2], [0, -3.3]]
  for (const section of lips) b.add(band(round, section, metal), { ...BRIGHT, at })
  b.add(band(round, side, metal), { ...STEEL, at })
  for (const section of [...lips, side]) b.add(band(round, section, plastic), { ...SEAM, at })
  // Its inside, seen once the rest has come out of it.
  b.add(band(round, [[-1.7, -2.6], [-1.7, 3.1]]), { ...TRAY, at })
  b.add(band(round, [[-1.7, 3.1], [-0.85, 3.1], [-0.85, 3.72]]), { ...TRAY, at })

  // Buttons, each standing in a thin dark gap.
  const button = (way, y, tall) => {
    for (const [w, h, deep, look, edge] of [[3.7, tall + 0.7, [0, 0.1], BLACK, 0.02], [3, tall, [0, 0.78], STEEL, 0.28]]) {
      for (const part of plate(w, h, w / 2, deep, edge, 8)) b.add(part.rotateY((way * Math.PI) / 2), { ...look, at: [way * (W / 2 + 0.02), y, 0] })
    }
  }
  button(1, 97, 17)
  button(-1, 120, 7)
  button(-1, 105.5, 11)
  button(-1, 91.5, 11)

  // The back: one satin sheet, and a turned ring let into it that holds the camera: the lens in the
  // middle, and the small things round it at the four points, as on a compass.
  lay(0, H / 2, W - 1.7, H - 1.7, 9.15, [-4.02, -3.3], INK, 0.32, 12)
  turned(0, EYE, -3.95, -1, [[20, 0], [20, 0.9], [19.5, 1.4], [18.7, 1.4], [18.4, 1.1], [18.4, 0.3]], BRIGHT, { edge: 0.12, sides: 112 })
  turned(0, EYE, -3.95, -1, [[18.4, 0.95], [10.4, 0.95]], { color: "#101d27", metal: 0.5, rough: 0.2 }, { sides: 96 })
  const lens = (x, y, z, r, sides) => {
    const by = (list) => list.map(([out, up]) => [out * r, up * r])
    turned(x, y, z, -1, by([[1, 0], [1, 0.14], [0.96, 0.18], [0.92, 0.18], [0.88, 0.14], [0.85, 0.14], [0.81, 0.19], [0.75, 0.19], [0.71, 0.14], [0.71, 0.02]]), BRIGHT, { edge: 0.1, sides })
    turned(x, y, z, -1, by([[0.71, 0.13], [0.63, 0.1], [0.62, 0.07], [0.53, 0.06], [0.52, 0.03], [0.44, 0.025], [0.43, 0.005], [0.0001, 0.005]]), { color: "#070c11", metal: 0.4, rough: 0.3 }, { sides })
    turned(x, y, z, -1, by([[0.42, 0], [0.38, 0.045], [0.29, 0.08], [0.17, 0.1], [0.0001, 0.106]]), { color: "#0d3f55", metal: 0.85, rough: 0.05 }, { sides })
  }
  lens(0, EYE, -4.9, 10.6, 96)
  for (const way of [-1, 1]) lens(way * 14.5, EYE, -4.88, 3.2, 40)
  turned(0, EYE + 14.5, -4.88, -1, [[2, 0], [2, 0.2], [1.7, 0.28], [0.001, 0.28]], { color: "#cdd3c4", metal: 0, rough: 0.35 }, { sides: 32 })
  turned(0, EYE - 14.5, -4.88, -1, [[1.1, 0.05], [0.001, 0.05]], BLACK, { sides: 24 })

  // The tray the rest is screwed to: the charging coil lies in it, and the magnets round that.
  lay(0, H / 2, W - 3.2, H - 3.2, 8.4, [-3.2, -2.6], TRAY, 0.05, 10)
  for (let turn = 0; turn < 13; turn++) b.add(new THREE.TorusGeometry(8.5 + turn * 1.05, 0.44, 5, 72), { ...COPPER, at: [-4, 62, -2.3] })
  for (let k = 0; k < 20; k++) {
    const angle = (k / 20) * Math.PI * 2
    if (k > 13 && k < 16) continue
    plate(3, 6.6, 0.4, [-2.6, -1.7], 0.15, 2).forEach((part) => b.add(part.rotateZ(angle), { ...CAN, at: [-4 + Math.cos(angle) * 26, 62 + Math.sin(angle) * 26, 0] }))
  }
  for (const x of [-30.6, 30.6]) lay(x, 66, 2, 74, 0.6, [-2.6, -2.45], FLEX, 0.03, 2)
  for (const [x, y] of [[-29.5, 9], [0, 7], [29.5, 9], [-30, 112], [30, 104], [-29.5, 137], [29.5, 137], [-30, 26], [30, 26]]) {
    turned(x, y, -2.6, 1, [[2.3, 0], [2.3, 2.2], [0.001, 2.2]], TRAY, { sides: 22, edge: 0.2 })
    screw(x, y, -0.4)
  }
  turned(0, EYE, -2.6, 1, [[19.4, 0], [19.4, 0.9], [18.9, 1.2], [17.6, 1.2], [17.2, 0.9], [17.2, 0]], { ...TRAY, rough: 0.35 }, { sides: 72, edge: 0.15 })
  return b.geometry()
}

// What runs it: the cell, the board with its cans and chips, and the cameras.
function works() {
  const { b, lay, turned, screw } = builder()
  const random = seeded(77)
  lay(-12.5, 57.5, 39, 92, 2.6, [-2, 2.2], { color: "#93a2ab", metal: 1, rough: 0.42 }, 0.9, 6)
  lay(-12.5, 57.5, 33.5, 86, 1.6, [2.1, 2.42], { color: "#a9b6be", metal: 1, rough: 0.36 }, 0.14, 5)
  lay(-12.5, 98.4, 26, 3.6, 0.5, [2.3, 2.5], BLACK, 0.05, 2)
  for (const x of [-22, -4]) lay(x, 9.8, 6, 7, 1, [1, 1.3], { color: "#dfe7e6", metal: 0, rough: 0.6 }, 0.06, 3)

  // The board runs up the right side and round the camera.
  lay(20.5, 62, 23, 82, 1.6, [-1.4, -0.4], BOARD, 0.06, 3)
  for (const x of [-24.8, 24.8]) lay(x, 122, 14, 37, 1.6, [-1.4, -0.4], BOARD, 0.06, 3)
  const can = (x, y, w, h, tall = 1.5) => {
    lay(x, y, w, h, 0.9, [-0.45, tall], CAN, 0.28, 4)
    lay(x, y, w - 2.6, h - 2.6, 0.5, [tall - 0.05, tall + 0.1], { ...CAN, rough: 0.36 }, 0.05, 2)
  }
  can(20.5, 90, 19, 20)
  can(20.5, 67.6, 19, 17.5, 1.3)
  can(17, 35.6, 12, 16, 1.4)
  can(-24.8, 129, 11.4, 16.4, 1.4)
  can(24.8, 114.6, 11.4, 14.6, 1.4)
  const chip = (x, y, w, h, tall = 0.7) => lay(x, y, w, h, 0.3, [-0.45, tall], { color: "#10171c", metal: 0, rough: 0.34 }, 0.12, 2)
  chip(19, 51, 12.5, 9.5)
  chip(28, 51, 3.4, 8, 0.4)
  chip(28, 34, 4.4, 10, 0.5)
  chip(-24.8, 111.4, 9.4, 7)
  chip(24.8, 127.8, 9, 7, 0.5)
  for (let k = 0; k < 90; k++) {
    // The small parts: in rows, as a machine sets them down.
    const [x, y] = k < 52 ? [10.6 + Math.round(random() * 13) * 1.5, 23.5 + Math.round(random() * 13) * 1.7] : [(k % 2 ? 1 : -1) * (19.2 + Math.round(random() * 7) * 1.6), random() > 0.5 ? 105.3 : 139.1]
    const long = random() > 0.5
    lay(x, y, long ? 1.25 : 0.7, long ? 0.7 : 1.25, 0.08, [-0.42, 0.05 + 0.3 * random()], random() > 0.72 ? GOLD : { color: random() > 0.45 ? "#b8a98c" : "#232b30", metal: 0, rough: 0.5 }, 0.05, 1)
  }
  for (let k = 0; k < 9; k++) lay(10.4, 74 + k * 2.6, 1, 1.5, 0.1, [-0.42, -0.3], GOLD, 0.02, 1)
  for (const [x, y] of [[29.6, 100.4], [11.6, 23.4], [29.6, 23.4], [-29.4, 118], [29.4, 135]]) screw(x, y, -0.4)

  // The camera, in a round frame of its own.
  turned(0, EYE, -2, 1, [[16.6, 0], [16.6, 1.1], [16.2, 1.4], [0.001, 1.4]], { ...CAN, rough: 0.4 }, { sides: 72, edge: 0.15 })
  for (const [x, wide] of [[0, 18.5], [-12.9, 5.6], [12.9, 5.6]]) {
    lay(x, EYE, wide, wide, wide * 0.12, [-0.7, 2.3], { color: "#1a2329", metal: 0.6, rough: 0.36 }, 0.5, 5)
    lay(x, EYE, wide * 0.7, wide * 0.7, wide * 0.08, [2.25, 2.5], CAN, 0.1, 4)
  }
  // Ribbons: from the cell to the board, and from the board to the cameras.
  const ribbon = (x, wide, path) => b.skin(path.map(([y, z]) => [[x - wide / 2, y, z], [x + wide / 2, y, z]]), { ...FLEX, thick: 0.18, fine: [6, 1] })
  ribbon(-22, 9, [[100, 2.3], [103.8, 3], [106.6, 1.8], [108.6, 0.7]])
  ribbon(13, 6, [[99.4, 1.5], [103.4, 2.9], [108, 2.2], [112.6, 0.2]])
  ribbon(25, 5, [[17, -0.8], [20, 0.9], [24, 0.8], [27.4, 0.3]])

  // At the foot: the motor that makes it knock, and the loudspeaker.
  lay(-19, 8.6, 24, 7.2, 1.2, [-2, 1.6], CAN, 0.4, 4)
  lay(20.5, 12, 23, 13.6, 2, [-2, 1.9], { color: "#141c21", metal: 0, rough: 0.5 }, 0.5, 4)
  for (let k = 0; k < 7; k++) lay(13.5 + k * 2.4, 12, 1, 7.4, 0.5, [1.86, 1.96], BLACK, 0.02, 3)
  turned(0, 9, -2, 1, [[3.4, 0], [3.4, 3.4], [2.9, 3.8], [0.001, 3.8]], { color: "#1a2329", metal: 0.4, rough: 0.4 }, { sides: 30 })
  return b.geometry()
}

// The back of the display, its black margin, and the small lens that looks out through it.
function display() {
  const { b, lay, turned } = builder()
  lay(0, H / 2, 66.4, 141.6, 7.4, [3.0, 4.1], BLACK, 0.2, 10)
  lay(0, H / 2, 65, 140, 6.8, [2.4, 3.05], { ...CAN, rough: 0.4 }, 0.12, 8)
  lay(6, 30, 38, 22, 1.4, [1.7, 2.45], BOARD, 0.1, 3)
  b.skin([[8, 2.5], [4.6, 1.2], [6, -0.8], [13, -1.2], [21, 1.6]].map(([y, z]) => [[-6, y, z], [14, y, z]]), { ...FLEX, thick: 0.16, fine: [6, 1] })
  turned(0, H - 6.6, 4.24, 1, [[0.001, 0], [1.95, 0]].reverse(), { color: "#010203", metal: 0, rough: 0.2 }, { sides: 32 })
  turned(0, H - 6.6, 4.26, 1, [[0.95, 0], [0.7, 0.05], [0.001, 0.08]], { color: "#0b3346", metal: 0.6, rough: 0.08 }, { sides: 24 })
  return b.geometry()
}

// The front glass: its black border, and the clear sheet over all of it with a rounded edge.
function border() {
  const { b } = builder()
  const shape = new THREE.Shape(ring(W - 1.8, H - 1.8, 9.1, 14).map(({ x, y }) => new THREE.Vector2(x, y)))
  shape.holes.push(new THREE.Path(ring(64.4, 139.6, 6.45, 12).map(({ x, y }) => new THREE.Vector2(x, y))))
  b.add(new THREE.ShapeGeometry(shape), { ...BLACK, color: "#010203", at: [0, H / 2, 4.15] })
  return b.geometry()
}
function sheet() {
  const { b } = builder()
  const e = 1.3
  const curve = Array.from({ length: 8 }, (_, k) => {
    const turn = (k / 7) * (Math.PI / 2)
    return [e * Math.sin(turn) - e, 4.52 + 0.75 * (Math.cos(turn) - 1)]
  })
  const [outer, inner] = [ring(W - 1.72, H - 1.72, 9.14, 14), ring(W - 1.72 - 2 * e, H - 1.72 - 2 * e, 9.14 - e, 14)]
  const at = [0, H / 2, 0]
  b.add(face(inner, 4.52), { at, rough: 0.05 })
  b.add(band(outer, curve), { at, rough: 0.05 })
  b.add(band(outer, [[0, 3.77], [-0.12, 3.62]]), { at, rough: 0.05 })
  return b.geometry()
}

// Hung alone, a clear sheet is known by its bright edge and by the light lying across it.
function gleam() {
  const [outer, inner] = [ring(W - 1.72, H - 1.72, 9.14, 14), ring(W - 3, H - 3, 8.5, 14)]
  const made = mergeGeometries([band(outer, [[-0.5, 4.4], [0, 3.9], [0, 3.6], [-0.3, 3.3]]).deleteAttribute("uv"), face(inner, 4.5).toNonIndexed().deleteAttribute("uv")])
  return new THREE.Mesh(made.translate(0, H / 2, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uShown: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vOn;
      void main() {
        vOn = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vOn;
      uniform float uShown;
      void main() {
        float across = vOn.x * 0.92 + (vOn.y - 73.0) * 0.39;
        float bands = smoothstep(-22.0, -15.0, across) * (1.0 - smoothstep(2.0, 20.0, across)) + 0.6 * smoothstep(25.0, 26.5, across) * (1.0 - smoothstep(29.0, 34.0, across));
        float rim = step(vOn.z, 4.45);
        vec3 light = mix(vec3(0.05, 0.085, 0.1) * bands * (0.35 + 0.65 * smoothstep(10.0, 140.0, vOn.y)), vec3(0.32, 0.5, 0.54) * (0.45 + 0.55 * smoothstep(20.0, 140.0, vOn.y)), rim);
        gl_FragColor = vec4(light * uShown, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
}

// ---------------------------------------------------------------- put together
// How far each part goes from its place when the phone comes apart (mm, toward the visitor), and
// how late it starts: the glass lifts first, the frame is left where it stood.
const APART = { glass: [60, 0], display: [34, 0.1], works: [4, 0.2], frame: [-29, 0.3] }
const ease = (t) => t * t * (3 - 2 * t)
export const away = (part, apart) => APART[part][0] * ease(Math.min(1, Math.max(0, (apart * 1.3 - APART[part][1]) / 1)))

// The engine's metal knows the sky as three soft colours. Here it gives back the sky of the hour
// as it is drawn, the light on the horizon with it (glow.js); below the horizon, the same in water.
// `boxes` is how much of the soft boxes set round the phone (world.js PANELS) still shows in it, and
// `soft` how rough they find it at the least: hard white shapes belong in a studio, not out here.
export function bySky(material, glow, count, { boxes = 1, soft = 0 } = {}) {
  const { onBeforeCompile: own, customProgramCacheKey: key } = material
  material.onBeforeCompile = (shader, gl) => {
    own.call(material, shader, gl)
    Object.assign(shader.uniforms, glow.uniforms)
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n  varying vec3 vPlace;").replace("#include <project_vertex>", "#include <project_vertex>\n  vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n  varying vec3 vPlace;\n${glowHead(count)}`)
      .replace("vec3 journeyPanels(vec3 at, vec3 way, float rough) {", `vec3 boxesSeen(vec3 at, vec3 way, float rough);
  vec3 journeyPanels(vec3 at, vec3 way, float rough) { return ${boxes > 0 ? `boxesSeen(at, way, max(rough, ${soft.toFixed(2)})) * ${boxes.toFixed(2)}` : "vec3(0.0)"}; }
  vec3 boxesSeen(vec3 at, vec3 way, float rough) {`)
      .replace("#include <aomap_fragment>", `reflectedLight.directSpecular *= ${boxes > 0.2 ? "1.0" : "0.1"};
  #include <aomap_fragment>`)
      .replace("#include <opaque_fragment>", `
  vec3 metalOut = inverseTransformDirection(normal, viewMatrix);
  vec3 metalEye = normalize(vPlace - cameraPosition);
  vec3 metalWay = reflect(metalEye, metalOut);
  vec3 metalGives = mix(vec3(0.04), diffuseColor.rgb, metalnessFactor);
  metalGives += (max(vec3(1.0 - roughnessFactor), metalGives) - metalGives) * pow(1.0 - clamp(-dot(metalOut, metalEye), 0.0, 1.0), 5.0);
  outgoingLight += skySeen(metalWay, roughnessFactor) * metalGives * mix(0.35, 1.0, smoothstep(-0.06, 0.06, metalWay.y)) * smoothstep(-1.0, -0.2, metalWay.y);
  #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => `${key.call(material)}-sky-${boxes}-${soft}`
  material.needsUpdate = true
  return material
}

export function createHandset(createMaterial, glow, count) {
  const group = new THREE.Group()
  const solid = bySky(createMaterial("matte", {}), glow, count)
  // Clear glass, drawn as only what it gives back.
  const clear = bySky(createMaterial("matte", { vertexColors: false, color: "#000000", transparent: true, opacity: 0, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), glow, count, { boxes: 0.4, soft: 0.3 })
  const parts = { frame: [frame()], works: [works()], display: [display()], glass: [border(), sheet()] }
  const layers = Object.entries(parts).map(([name, [body, skin]]) => {
    const layer = new THREE.Group()
    const mesh = new THREE.Mesh(body, solid)
    mesh.castShadow = mesh.receiveShadow = name !== "glass"
    layer.add(mesh)
    if (skin) {
      const over = new THREE.Mesh(skin, clear)
      over.renderOrder = 3
      layer.add(over)
    }
    group.add(layer)
    return [name, layer]
  })
  const layer = Object.fromEntries(layers)
  const shine = gleam()
  shine.renderOrder = 4
  layer.glass.add(shine)
  return {
    group,
    // `apart` from 0 to 1. Together, nothing of the inside can be seen, and it is not drawn.
    part(apart) {
      for (const [name, layer] of layers) layer.position.z = away(name, apart)
      layer.works.visible = shine.visible = apart > 0.001
      shine.material.uniforms.uShown.value = Math.min(1, apart * 1.6)
    },
  }
}
