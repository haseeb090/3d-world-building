import { createBuilder } from "../world/build.js"
import { brazed } from "./brazed.js"
import { CHROME, DARK, HANGER, STEEL, plate } from "./frame.js"
import { BOTTOM, CRANK, LINE, REAR } from "./measure.js"
import { DRIVEN, PITCH, lying, pitchRadius, toothed } from "./wheels.js"

// What makes it go: the cranks and their ring, the chain, and the mechanism that moves the chain from
// one cog to the next.
const TAU = Math.PI * 2
export const RING = 46
export const COG_TURN = RING / DRIVEN // turns of the wheel for each of the cranks'
const JOCKEY = 11 // teeth on each of the mechanism's two small wheels
const POLISHED = { is: "polished", size: 0.22, color: "#e0e3e3", rough: 0.15, vary: 0.2, bump: 0.6, dark: 0.86, light: 1.04 }

// The chain's way round, as a belt runs: over the ring, back under the lower small wheel, round the
// upper one the other way, up behind the cog and forward again. Measured in links: a link lies along
// a straight, and takes up one tooth of a wheel.
const UPPER = [-0.4012, 0.2655]
function belt(swing) {
  const lower = [UPPER[0] + Math.sin(swing) * 0.0585, UPPER[1] - Math.cos(swing) * 0.0585]
  const wheels = [[BOTTOM, RING, -1], [lower, JOCKEY, -1], [UPPER, JOCKEY, 1], [REAR, DRIVEN, -1]].map(([at, teeth, way]) => ({ at, teeth, way, r: pitchRadius(teeth) }))
  const lines = wheels.map((one, index) => {
    const two = wheels[(index + 1) % 4]
    const [dx, dy] = [two.at[0] - one.at[0], two.at[1] - one.at[1]]
    const gap = two.way * two.r - one.way * one.r
    const long = Math.sqrt(dx * dx + dy * dy - gap * gap)
    const turn = Math.atan2(dy, dx) - Math.atan2(gap, long)
    return { long, turn, from: [one.at[0] + one.way * one.r * Math.sin(turn), one.at[1] - one.way * one.r * Math.cos(turn)] }
  })
  let links = 0
  const parts = wheels.flatMap((wheel, index) => {
    // Where on the wheel the chain comes to it, and where it leaves.
    const angle = (turn) => turn - (wheel.way * Math.PI) / 2
    const on = angle(lines[(index + 3) % 4].turn)
    const sweep = (((wheel.way * (angle(lines[index].turn) - on)) % TAU) + TAU) % TAU
    const arc = { ...wheel, on, start: links }
    links += (sweep * wheel.teeth) / TAU
    const straight = { ...lines[index], start: links }
    links += straight.long / PITCH
    return [arc, straight]
  })
  return { parts, links, lower }
}
// The small wheels hang on an arm that swings until the chain is taut: here, to a whole number of
// links, and an even one, since narrow links and wide ones take turns.
function taut() {
  const goal = Math.round(belt(0.35).links / 2) * 2
  let [low, high] = [-0.5, 1.3]
  const rising = belt(high).links > belt(low).links
  for (let step = 0; step < 50; step++) {
    const middle = (low + high) / 2
    if (belt(middle).links > goal === rising) high = middle
    else low = middle
  }
  return { ...belt(low), links: goal, swing: low }
}
export const CHAIN = taut()

// Where the chain is, so many links on from where it comes to the ring.
export function onChain(link, out = {}) {
  const at = ((link % CHAIN.links) + CHAIN.links) % CHAIN.links
  let part = CHAIN.parts[0]
  for (const one of CHAIN.parts) if (one.start <= at) part = one
  const far = at - part.start
  if (part.teeth) {
    const turn = part.on + (part.way * far * TAU) / part.teeth
    out.x = part.at[0] + Math.cos(turn) * part.r
    out.y = part.at[1] + Math.sin(turn) * part.r
  } else {
    out.x = part.from[0] + Math.cos(part.turn) * far * PITCH
    out.y = part.from[1] + Math.sin(part.turn) * far * PITCH
  }
  return out
}
// How far each toothed wheel is turned for a roller to sit between two of its teeth.
const [ringPhase, lowerPhase, upperPhase, cogPhase] = CHAIN.parts.filter((part) => part.teeth).map((part) => part.on + (part.way * (Math.ceil(part.start) - part.start) * TAU) / part.teeth)
export { cogPhase }

// One link, lying along x: the wide kind with its pins, or the narrow kind with its rollers.
export function link(wide) {
  const b = createBuilder()
  const [r, waist] = [0.0042, 0.00295]
  const outline = Array.from({ length: 28 }, (_, index) => {
    const turn = (index / 28) * TAU
    const end = Math.cos(turn) >= 0 ? 1 : -1
    // Two round ends and a narrower middle.
    const round = Math.min(1, Math.abs(Math.cos(turn)) * 1.9)
    return [end * PITCH * 0.5 * round ** 0.7 + Math.cos(turn) * r * round, Math.sin(turn) * (Math.abs(Math.sin(turn)) > 0.94 ? waist : r)]
  })
  for (const side of [1, -1]) plate(b, outline, 0.0009, { at: [0, 0, side * (wide ? 0.00245 : 0.0015)], edge: 0.00016, color: wide ? "#d3dade" : "#7f868a", metal: 1, rough: wide ? 0.22 : 0.3 })
  for (const end of [1, -1]) {
    if (wide) b.lathe([[0.00001, -0.0031], [0.0014, -0.0031], [0.0018, -0.0028], [0.0018, 0.0028], [0.0014, 0.0031], [0.00001, 0.0031]], { at: [(end * PITCH) / 2, 0, 0], ...lying, sides: 12, color: "#d9dbdb", metal: 1, rough: 0.2 })
    else b.cylinder(0.00385, 0.00385, 0.0021, { at: [(end * PITCH) / 2, 0, -0.00105], ...lying, sides: 14, color: "#9b9e9e", metal: 1, rough: 0.3 })
  }
  return b.geometry()
}

const POLES = [36, 108, 180, 252, 324].map((degrees) => (degrees * Math.PI) / 180)
// An arm is forged in one with its boss, and on the chain side with the five that hold the ring. It
// points forward, about the cranks' axle.
function arm(b, side) {
  const boss = { points: [[0, 0, 0.0402 * side], [0, 0, 0.066 * side]], radius: 0.0186, side: [1, 0, 0], caps: 0.0016 }
  const eye = { points: [[CRANK, 0, 0.057 * side], [CRANK, 0, 0.0715 * side]], radius: 0.0132, side: [1, 0, 0], caps: 0.0014 }
  const long = { points: [[0, 0, 0.0562 * side], [CRANK, 0, 0.0642 * side]], radius: (u) => [0.0146 - 0.0042 * Math.min(1, u * 1.6), 0.0066 - 0.0008 * u], square: 4 }
  const groove = { points: [[0.033, 0, 0.0672 * side], [0.146, 0, 0.0733 * side]], radius: 0.0055, less: true }
  const poles = side < 0 ? [] : POLES.map((turn) => ({ points: [[Math.cos(turn) * 0.012, Math.sin(turn) * 0.012, 0.0455], [Math.cos(turn) * 0.04, Math.sin(turn) * 0.04, 0.0412], [Math.cos(turn) * 0.0705, Math.sin(turn) * 0.0705, 0.0398]], radius: (u) => [0.0088 - 0.0024 * u, 0.0032 - 0.0006 * u], square: 4, caps: 0.0012 }))
  b.add(brazed([boss, long, eye, ...poles, groove], { fillet: 0.009, sides: 30, fine: 0.004 }).skin, POLISHED)
  b.lathe([[0.0128, 0.064], [0.0128, 0.0705], [0.0116, 0.0716], [0.0056, 0.0716], [0.0052, 0.0695], [0.00001, 0.0695]], { turn: [(Math.PI / 2) * side, 0, 0], sides: 40, edge: 0.0004, ...CHROME })
}
export function leftCrank() {
  const b = createBuilder()
  b.group({ turn: [0, 0, Math.PI] }, () => arm(b, -1))
  return b.geometry()
}
export function rightCrank() {
  const b = createBuilder()
  arm(b, 1)
  for (const pole of POLES) b.group({ at: [Math.cos(pole) * 0.065, Math.sin(pole) * 0.065, LINE + 0.0012], ...lying }, () => {
    b.lathe([[0.00001, 0.0012], [0.0026, 0.0012], [0.0028, 0.0024], [0.0044, 0.0026], [0.0051, 0.0018], [0.0051, 0]].reverse(), { sides: 22, ...CHROME })
  })
  return b.geometry()
}
// The ring: a band of teeth, let in toward its middle at each of the five arms.
export function ring() {
  const b = createBuilder()
  const turned = (list) => list.map(([x, y]) => [x * Math.cos(ringPhase) - y * Math.sin(ringPhase), x * Math.sin(ringPhase) + y * Math.cos(ringPhase)])
  const inner = Array.from({ length: 140 }, (_, index) => {
    const turn = (index / 140) * TAU
    const off = Math.min(...POLES.map((pole) => Math.abs(Math.atan2(Math.sin(turn - pole), Math.cos(turn - pole)))))
    const tab = 1 - Math.min(1, Math.max(0, (off * 0.07 - 0.0075) / 0.0075))
    const far = 0.0795 - 0.0215 * tab * tab * (3 - 2 * tab)
    return [Math.cos(turn) * far, -Math.sin(turn) * far]
  })
  plate(b, turned(toothed(RING, { tall: 0.0034, blunt: 0.0012 })), 0.0019, { holes: [inner], at: [0, 0, LINE], edge: 0.0003, ...POLISHED, rough: 0.2 })
  const rib = Array.from({ length: 96 }, (_, index) => [Math.cos((index / 96) * TAU) * 0.0868, Math.sin((index / 96) * TAU) * 0.0868])
  plate(b, rib, 0.0034, { holes: [inner], at: [0, 0, LINE], edge: 0.0005, ...POLISHED, rough: 0.16 })
  return b.geometry()
}

// A pedal, out along z from the end of its crank: a barrel, and a cage with toothed edges.
export function pedal() {
  const b = createBuilder({ edge: 0.0008 })
  b.lathe([[0.0062, -0.004], [0.0062, 0.004], [0.0092, 0.0055], [0.0098, 0.014], [0.0082, 0.022], [0.0074, 0.05], [0.0086, 0.074], [0.0112, 0.084], [0.0112, 0.094], [0.0095, 0.0965], [0.00001, 0.097]], { ...lying, sides: 32, ...POLISHED })
  for (const z of [0.0135, 0.0845]) b.box(0.0625, 0.0135, 0.0036, { at: [0, -0.00675, z], ...POLISHED })
  // The cage: a strip with teeth above and below, cut away between.
  const teeth = Array.from({ length: 19 }, (_, index) => [0.0095 + index * 0.0044, 0.0128 + (index % 2 ? 0 : 0.0026)])
  const strip = [...teeth, ...teeth.map(([z, y]) => [z, -y]).reverse()]
  const slot = (from, to) => [[from, 0.0058], [to, 0.0058], [to + 0.0018, 0], [to, -0.0058], [from, -0.0058], [from - 0.0018, 0]]
  for (const x of [0.031, -0.031]) b.extrude(strip.map(([z, y]) => [z, -y]), 0.0022, { holes: [slot(0.02, 0.036), slot(0.043, 0.055), slot(0.062, 0.078)].map((hole) => hole.map(([z, y]) => [z, -y])), edge: 0.0004, at: [x + 0.0011, 0, 0], turn: [Math.PI / 2, -Math.PI / 2, 0], ...POLISHED, rough: 0.2 })
  return b.geometry()
}

// The gear mechanism: a knuckle on the frame, two links that keep the lower one square to it as they
// swing, the cage and its two small wheels, and the screw the cable comes in through.
export function mechanism() {
  const b = createBuilder({ edge: 0.0005 })
  const low = [UPPER[0] - 0.002, UPPER[1] + 0.004]
  const mid = [(HANGER[0] + low[0]) / 2 - 0.012, (HANGER[1] + low[1]) / 2 - 0.004]
  b.add(brazed([
    { points: [[...HANGER, 0.0692], [...HANGER, 0.0835]], radius: 0.0112, side: [1, 0, 0], caps: 0.0014 },
    { points: [[...HANGER, 0.077], [HANGER[0] - 0.012, HANGER[1] - 0.012, 0.079]], radius: [0.0082, 0.0062] },
    { points: [[HANGER[0] - 0.012, HANGER[1] - 0.012, 0.0795], [...mid, 0.0755], [low[0] - 0.003, low[1] - 0.001, 0.0665]], radius: [0.0088, 0.0036], square: 4 },
    { points: [[...low, 0.0535], [...low, 0.0725]], radius: 0.0118, side: [1, 0, 0], caps: 0.0016 },
  ], { fillet: 0.006, sides: 28, fine: 0.0024 }).skin, POLISHED)
  b.lathe([[0.00001, 0.0848], [0.0026, 0.0848], [0.0032, 0.0862], [0.0066, 0.0862], [0.0074, 0.0848], [0.0074, 0.083]].reverse(), { at: [...HANGER, 0], ...lying, sides: 26, ...CHROME })
  b.lathe([[0.00001, 0.0736], [0.0022, 0.0736], [0.0028, 0.0748], [0.0054, 0.0748], [0.0062, 0.0736], [0.0062, 0.072]].reverse(), { at: [...low, 0], ...lying, sides: 24, ...CHROME })
  // The cage: a plate on either side of the small wheels.
  const { lower } = CHAIN
  const way = Math.atan2(lower[1] - UPPER[1], lower[0] - UPPER[0])
  const cage = Array.from({ length: 60 }, (_, index) => {
    const turn = (index / 60) * TAU
    const end = Math.cos(turn)
    const r = 0.0098
    const across = Math.sin(turn) * (r - 0.0032 * (1 - Math.abs(end)) ** 0.8)
    const down = 0.02925 + Math.sign(end) * 0.02925 * Math.min(1, Math.abs(end) * 2.2) + end * r * Math.min(1, Math.abs(end) * 1.6)
    return [UPPER[0] + Math.cos(way) * down - Math.sin(way) * across, UPPER[1] + Math.sin(way) * down + Math.cos(way) * across]
  })
  for (const [z, thick] of [[LINE + 0.0064, 0.0017], [LINE - 0.0062, 0.0015]]) plate(b, cage, thick, { at: [0, 0, z], edge: 0.0004, ...POLISHED })
  for (const [x, y] of [UPPER, lower]) b.lathe([[0.00001, LINE - 0.0078], [0.0042, LINE - 0.0078], [0.0042, LINE + 0.0084], [0.0034, LINE + 0.0092], [0.0018, LINE + 0.0092], [0.0016, LINE + 0.008], [0.00001, LINE + 0.008]], { at: [x, y, 0], ...lying, sides: 18, ...CHROME })
  // Where the cable comes in, from behind.
  b.group({ at: [...SCREW, 0.077], turn: [0, 0, SCREW_TURN] }, () => {
    b.lathe([[0.00001, 0], [0.0044, 0], [0.0044, 0.009], [0.0033, 0.0095], [0.0033, 0.013], [0.0048, 0.0135], [0.0048, 0.021], [0.0038, 0.022], [0.00001, 0.022]], { sides: 20, edge: 0.0005, is: "knurl", size: 0.2, ...CHROME, metal: 1 })
  })
  return b.geometry()
}
export const SCREW = [HANGER[0] - 0.011, HANGER[1] - 0.0275]
const SCREW_TURN = 1.75 // backward, and a little down: the cable's last curve comes round into it

// One of the mechanism's small wheels, and where each stands and how far round.
export function jockey() {
  const b = createBuilder()
  const hole = (turn) => Array.from({ length: 10 }, (_, index) => [Math.cos(turn) * 0.0118 + Math.cos((index / 10) * TAU) * 0.0034, Math.sin(turn) * 0.0118 + Math.sin((index / 10) * TAU) * 0.0034])
  plate(b, toothed(JOCKEY, { tall: 0.0024, blunt: 0.0009 }), 0.0021, { edge: 0.0003, holes: Array.from({ length: 5 }, (_, index) => hole((index / 5) * TAU)), ...DARK, rough: 0.5 })
  b.lathe([[0.004, -0.0032], [0.0072, -0.0032], [0.0072, 0.0032], [0.004, 0.0032]], { ...lying, sides: 24, ...STEEL })
  return b.geometry()
}
export const JOCKEYS = [{ at: [...UPPER, LINE], turn: upperPhase, way: 1 }, { at: [...CHAIN.lower, LINE], turn: lowerPhase, way: -1 }]
