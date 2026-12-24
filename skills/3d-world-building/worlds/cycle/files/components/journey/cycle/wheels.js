import * as THREE from "three"
import { createBuilder } from "../world/build.js"
import { CHROME, DARK, STEEL } from "./frame.js"
import { LINE, RIM } from "./measure.js"

// A wheel, about its own axle: rim, 28 spokes laced across three others, their nipples, the hub, the
// quick-release and the valve. The spokes hold the hub between them, so half pull each way round.
const TAU = Math.PI * 2
const SPOKES = 28
const BED = 0.2985 // where the nipples stand out of the rim
export const lying = { turn: [Math.PI / 2, 0, 0] } // a turned part's axis, laid along z
const ALLOY = { color: "#dadedd", metal: 1, rough: 0.2 }

// Each spoke as its line from the flange to the rim. `flange` is how far out each side's flange stands
// and how wide the ring of its holes is.
export function spokes({ flange }) {
  return Array.from({ length: SPOKES }, (_, index) => {
    const side = index % 2 ? -1 : 1
    const [out, wide] = flange[index % 2]
    const pair = index >> 1
    const pull = pair % 2 ? -1 : 1
    // Every other one goes in from the far side of the flange, so that where two cross, one passes
    // outside the other.
    const face = pair % 2 ? 1 : -1
    const from = (pair / (SPOKES / 2)) * TAU + (index % 2 ? TAU / SPOKES : 0)
    const to = from + pull * TAU * (3 / (SPOKES / 2))
    const z = side * out + face * 0.0026
    return { hub: [Math.cos(from) * wide, Math.sin(from) * wide, z], rim: [Math.cos(to) * BED, Math.sin(to) * BED, side * 0.0022], head: [Math.cos(from) * wide, Math.sin(from) * wide, side * out - face * 0.0024] }
  })
}

const A = new THREE.Vector3()
const B = new THREE.Vector3()
const Y = new THREE.Vector3(0, 1, 0)
const Q = new THREE.Quaternion()
// A straight rod from one place to another.
export function rod(b, from, to, radius, options = {}) {
  A.fromArray(from)
  B.fromArray(to).sub(A)
  const long = B.length()
  const built = new THREE.CylinderGeometry(options.end ?? radius, radius, long, options.sides || 7, 1, true).translate(0, long / 2, 0)
  built.applyQuaternion(Q.setFromUnitVectors(Y, B.divideScalar(long))).translate(...from)
  b.add(built, options)
}

const HUBS = {
  front: { flange: [[0.0345, 0.0192], [0.0345, 0.0192]], half: 0.05 },
  rear: { flange: [[0.0172, 0.0222], [0.0355, 0.0222]], half: 0.065 },
}

// What is the same in both wheels: the rim and the valve. Built once.
let kept = null
function hoop() {
  if (kept) return kept
  const b = createBuilder({ edge: 0.0004 })
  // The rim: a hollow box in section, its sides turned flat where the brakes bear.
  const [w, e] = [0.0112, 0.0009]
  b.lathe([[0.2978, -0.003], [0.3005, -0.0082], [0.3045, -0.0104], [0.3058, -w], [RIM - e, -w], [RIM, -w + e], [RIM, -0.0096], [0.3108, -0.0094], [0.3108, 0.0094], [RIM, 0.0096], [RIM, w - e], [RIM - e, w], [0.3058, w], [0.3045, 0.0104], [0.3005, 0.0082], [0.2978, 0.003], [0.2978, -0.003]], { ...lying, sides: 96, ...ALLOY })
  const track = [[0.3148, w + 0.0001], [0.3066, w + 0.0001]]
  for (const list of [track, track.map(([r, z]) => [r, -z]).reverse()]) b.lathe(list, { ...lying, sides: 96, is: "brushed", size: 0.12, color: "#c3c8c9", rough: 0.3 })
  // The valve, at the foot of the wheel, where a photographer turns it.
  b.group({ at: [0, -0.2982, 0] }, () => {
    b.lathe([[0.0024, 0], [0.0024, 0.0275], [0.0018, 0.0285], [0.0018, 0.0335], [0.0011, 0.0342], [0.0011, 0.0375], [0.0017, 0.0378], [0.0017, 0.0402], [0.0008, 0.0412], [0.00001, 0.0412]], { sides: 14, edge: 0.0002, ...CHROME })
    b.lathe([[0.0024, 0.0004], [0.0044, 0.0004], [0.0044, 0.0024], [0.0024, 0.0024]], { sides: 16, edge: 0.0004, ...CHROME })
  })
  return (kept = b.geometry())
}

function build(kind, thick) {
  const { flange, half } = HUBS[kind]
  const b = createBuilder({ edge: 0.0004 })
  const lacing = spokes({ flange })
  for (const { hub, rim, head } of lacing) {
    const middle = hub.map((value, axis) => value + (rim[axis] - value) * 0.5)
    rod(b, hub, middle, thick, { color: "#ccd0d1", metal: 1, rough: 0.24 })
    rod(b, middle, rim, thick, { color: "#ccd0d1", metal: 1, rough: 0.24 })
    if (thick > 0.0012) continue
    // Its bend through the flange, and its head on the far side.
    rod(b, head, hub, thick * 1.05, { color: "#ccd0d1", metal: 1, rough: 0.24 })
    b.ball(0.002, { at: head, scale: [1, 1, 0.6], detail: 0, ...STEEL })
    const seat = rim.map((value, axis) => value + ((hub[axis] - value) * 0.0125) / 0.29)
    rod(b, rim, seat, 0.0021, { end: 0.0017, sides: 8, color: "#d8dadb", metal: 1, rough: 0.22 })
  }
  if (thick > 0.0012) return b
  b.keep(hoop())
  // The hub, turned from one piece, and the axle's ends.
  const [[one, wide], [two]] = flange
  const body = [[0.0052, -half], [0.0085, -half], [0.0085, -half + 0.004], [0.0125, -half + 0.0055], [0.0142, -two - 0.0075], [0.0142, -two - 0.0035], [wide + 0.0042, -two - 0.0017], [wide + 0.0042, -two + 0.0017], [0.0152, -two + 0.0045], [0.0108, -two + 0.013], [0.0108, one - 0.013], [0.0152, one - 0.0045], [wide + 0.0042, one - 0.0017], [wide + 0.0042, one + 0.0017], [0.0142, one + 0.0035]]
  const right = kind === "front" ? [[0.0142, one + 0.0075], [0.0125, half - 0.0055], [0.0085, half - 0.004], [0.0085, half], [0.0052, half]] : [[0.0165, one + 0.0035], [0.0165, 0.0635], [0.0085, 0.0637], [0.0085, half], [0.0052, half]]
  b.lathe([...body, ...right], { ...lying, sides: 26, edge: 0.0009, ...ALLOY, rough: 0.14 })
  // The quick-release: a nut on the chain side, a cam and its lever on the other.
  const out = half + 0.0058
  b.lathe([[0.0024, out - 0.001], [0.0092, out - 0.001], [0.0092, out + 0.004], [0.0082, out + 0.0095], [0.0045, out + 0.0125], [0.00001, out + 0.013]], { ...lying, sides: 32, edge: 0.0008, ...CHROME })
  b.group({ at: [0, 0, -out], turn: [-Math.PI / 2, 0, 0] }, () => {
    b.lathe([[0.0024, -0.001], [0.0092, -0.001], [0.0092, 0.005], [0.0078, 0.0085], [0.0078, 0.0165], [0.0062, 0.0185], [0.00001, 0.0185]], { sides: 32, edge: 0.0008, ...CHROME })
  })
  const lever = [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.82, 0.91, 0.97, 1].map((u) => {
    const end = Math.sqrt(1 - Math.max(0, (u - 0.86) / 0.142) ** 2)
    const half1 = (0.0044 + 0.0024 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.08))) * end
    return Array.from({ length: 10 }, (_, side) => {
      const turn = (side / 10) * TAU
      return [Math.cos(turn) * half1 - 0.004 * u, 0.004 + u * 0.05, -out - 0.0125 - 0.006 * Math.sin(u * 2.2) + Math.sin(turn) * 0.0017 * end]
    })
  })
  b.skin(lever, { closed: true, caps: true, fine: 1, ...CHROME })
  return b
}

// The wheel to look at, and one with stouter spokes to cast its shadow: a wire two millimetres
// through is finer than the shadow's own grain.
export const wheel = (kind) => build(kind, 0.0012).geometry()
export const wheelShade = () => build("front", 0.0021).geometry()

// The tyre: a dark tread over cloth walls, whose colour is chosen (`aDye`: how far round, and 1 for
// the walls, 0 for what stays as it is).
export function tyre() {
  const [middle, r] = [0.3252, 0.0149]
  const section = (from, to, count, puff = 0) => Array.from({ length: count + 1 }, (_, step) => {
    const turn = from + ((to - from) * step) / count
    return [middle + Math.cos(turn) * (r + puff), Math.sin(turn) * (r + puff)]
  })
  const edge = 1.16 // how far round the tread comes
  const b = createBuilder()
  const wall = (side) => b.lathe((side > 0 ? [...section(edge, 2.2, 6), [0.3135, 0.0098]] : [[0.3135, -0.0098], ...section(-2.2, -edge, 6)]), { ...lying, sides: 96, is: "twill", size: 0.16, color: "#ffffff", with: "#f6f2ea", bump: 0.22, dark: 0.86, light: 1.05, rough: 0.78, sheen: 0 })
  wall(1)
  wall(-1)
  const walls = b.vertices
  b.lathe([[middle + Math.cos(edge) * r, -Math.sin(edge) * r], ...section(-edge, edge, 14, 0.0007), [middle + Math.cos(edge) * r, Math.sin(edge) * r]], { ...lying, sides: 96, is: "knurl", size: 0.42, ...DARK, color: "#1b1b1c", bump: 0.7, dark: 0.7, light: 1.1, rough: 0.72 })
  const built = b.geometry()
  const { array, count } = built.attributes.position
  built.setAttribute("aDye", new THREE.BufferAttribute(Float32Array.from({ length: count * 2 }, (_, at) => {
    const point = at >> 1
    if (at % 2) return point < walls ? 1 : 0
    return Math.abs(Math.atan2(array[point * 3], -array[point * 3 + 1])) / Math.PI
  }), 2))
  return built
}

// The outline of a gear's teeth for a chain of half-inch pitch: a seat for each roller, and between
// them a tooth.
export const PITCH = 0.0127
export const pitchRadius = (teeth) => PITCH / (2 * Math.sin(Math.PI / teeth))
export function toothed(teeth, { tall = 0.0033, blunt = 0.0013, fine = 5 } = {}) {
  const r = pitchRadius(teeth)
  return Array.from({ length: teeth }, (_, tooth) => {
    const at = (tooth / teeth) * TAU
    const seat1 = Array.from({ length: fine + 1 }, (_, step) => {
      const turn = at + Math.PI + (step / fine - 0.5) * 2.1
      return [Math.cos(at) * r + Math.cos(turn) * 0.00397, Math.sin(at) * r + Math.sin(turn) * 0.00397]
    }).reverse()
    const middle = at + Math.PI / teeth
    const point = [-1, 1].map((side) => {
      const turn = middle + (side * blunt) / r
      return [Math.cos(turn) * (r + tall), Math.sin(turn) * (r + tall)]
    })
    return [...seat1, ...point]
  }).flat()
}
export const COGS = [11, 12, 13, 14, 15, 17, 19, 21, 23, 25, 28]
export const DRIVEN = 17 // the cog the chain is on
const APART = 0.00374
export const cogAt = (teeth) => LINE + (COGS.indexOf(DRIVEN) - COGS.indexOf(teeth)) * APART
const round = (radius, count = 48) => Array.from({ length: count }, (_, index) => [Math.cos((index / count) * TAU) * radius, Math.sin((index / count) * TAU) * radius])

// The eleven cogs, a turned spacer between each two, and the ring that locks them on.
export function cassette(phase = 0) {
  const b = createBuilder({ edge: 0.0002 })
  for (const teeth of COGS) {
    const turned = (list) => list.map(([x, y]) => {
      const turn = teeth === DRIVEN ? phase : teeth
      return [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)]
    })
    const outline = turned(toothed(teeth, { fine: teeth === DRIVEN ? 5 : 3 })).map(([x, y]) => [x, -y])
    const wide = pitchRadius(teeth) - 0.0105
    // The large ones are cut away between their teeth and their middles.
    const windows = teeth > 19 ? Array.from({ length: 7 }, (_, index) => {
      const at = (index / 7) * TAU
      const span = 0.31
      const arc = (radius, from, to) => Array.from({ length: 6 }, (_, step) => at + from + ((to - from) * step) / 5).map((turn) => [Math.cos(turn) * radius, Math.sin(turn) * radius])
      return [...arc(wide, -span, span), ...arc(0.0225, span * 0.8, -span * 0.8)]
    }) : []
    // Under its teeth each lies in the shade of the next.
    const root = pitchRadius(teeth) - 0.0046
    b.extrude(outline, 0.0016, { holes: [round(root)], at: [0, 0, cogAt(teeth) - 0.0008], ...lying, color: "#aab1b4", metal: 1, rough: 0.22 })
    b.extrude(round(root + 0.0001), 0.0012, { holes: [round(0.0168), ...windows], at: [0, 0, cogAt(teeth) - 0.0006], ...lying, edge: 0, color: "#5a6164", metal: 1, rough: 0.35 })
    if (teeth !== 11) b.lathe([[0.017, 0], [0.0182, 0], [0.0182, APART - 0.0017], [0.017, APART - 0.0017]], { at: [0, 0, cogAt(teeth) + 0.0009], ...lying, sides: 32, ...DARK })
  }
  const end = cogAt(11) + 0.0008
  b.lathe([[0.0095, end], [0.0168, end], [0.0168, end + 0.0014], [0.0155, end + 0.0021], [0.0095, end + 0.0021], [0.0095, end]], { ...lying, sides: 40, edge: 0.0003, ...CHROME })
  return b.geometry()
}
