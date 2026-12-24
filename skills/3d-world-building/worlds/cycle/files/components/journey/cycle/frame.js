import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { createBuilder } from "../world/build.js"
import { brazed } from "./brazed.js"
import { BOTTOM, CHAINSTAY, FORWARD, FRONT, REAR, SEATSTAY, UP, chainstay, seat, seatstay, steer } from "./measure.js"

// The frame and the fork: tubes with their brazed joints, the plates that hold the axles, and the
// small bright things a builder adds. What is painted carries `aDye`: how far the paint has to run
// from the head tube to get there (0 to 1), and which of the two colours it takes (1 the frame's, 2
// its bands). Bicycle.js paints by it.
export const CHROME = { color: "#dfe3e4", metal: 1, rough: 0.13 }
export const STEEL = { color: "#a9adae", metal: 1, rough: 0.3 }
export const DARK = { color: "#17181a", rough: 0.55 }
const along = (stops) => (u) => {
  const next = Math.max(1, stops.findIndex(([at]) => at >= u))
  const [[a, from], [b, to]] = [stops[next - 1], stops[next]]
  const t = Math.min(1, Math.max(0, (u - a) / (b - a)))
  const ease = t * t * (3 - 2 * t)
  return Array.isArray(from) ? from.map((value, index) => value + (to[index] - value) * ease) : from + (to - from) * ease
}
// A tube's end, rounded off over its last few millimetres.
const tip = (radius, long) => (u) => {
  const left = Math.min(1, ((1 - u) * long) / 0.006)
  return radius(u).map((r) => r * Math.sqrt(Math.max(0.02, 1 - (1 - left) ** 2)))
}

const HEAD = [0.38, 0.53]
export const TOP = [steer(0.499), seat(0.5585)]
export const DOWN = [steer(0.43), [...BOTTOM, 0]]
const SEAT = [[...BOTTOM, 0], seat(0.578)]
const STAY = 0.0665 // how far out the plates that hold the rear axle stand
const TIPS = 0.0525 // and the front one's
const coloured = (tube) => ({ kind: () => "paint", ...tube })
// A panel in the second colour between two fine lines of chrome.
const panel = (from, to) => ({ cuts: [from, from + 0.006, to - 0.006, to], kind: (u) => (u > from + 0.006 && u < to - 0.006 ? "band" : u > from && u < to ? "chrome" : "paint") })
const chainAt = [[0, 0.0185], [0.03, 0.0245], [0.085, 0.0293], [0.13, 0.0338], [0.25, 0.0485], [0.39, STAY]]

const FRAME = [
  { points: HEAD.map((up) => steer(up)), radius: along([[0, 0.0189], [0.045, 0.0189], [0.062, 0.0174], [0.938, 0.0174], [0.955, 0.0189], [1, 0.0189]]), cuts: [0.045, 0.062, 0.938, 0.955], caps: 0.0008, open: 0.0145 },
  { points: TOP, radius: 0.0143 },
  { points: DOWN, radius: 0.0159, ...panel(0.285, 0.692) },
  { points: SEAT, radius: 0.0143, ...panel(0.5, 0.706) },
  { points: [[...BOTTOM, -0.034], [...BOTTOM, 0.034]], radius: 0.0203, side: [1, 0, 0], caps: 0.0008 },
  ...[1, -1].flatMap((side) => [
    { pair: side > 0, twin: side < 0, points: chainAt.map(([far, out]) => chainstay(far, out * side)), radius: tip(along([[0, [0.0105, 0.009]], [0.21, [0.0122, 0.0079]], [0.5, [0.011, 0.0098]], [1, [0.0064, 0.0062]]]), 0.39), cuts: [0.735, 0.742, 0.755, 0.762], kind: (u) => (u > 0.762 || (u > 0.742 && u < 0.755) ? "chrome" : u > 0.735 ? "band" : "paint") },
    { pair: side > 0, twin: side < 0, points: [seatstay(SEATSTAY - 0.004, 0.0128 * side), seatstay(0.04, 0.0655 * side)], radius: tip(along([[0, [0.0078, 0.0076]], [0.6, [0.0076, 0.0076]], [1, [0.0058, 0.0056]]]), 0.48), cuts: [0.805, 0.811, 0.822, 0.828], kind: (u) => (u > 0.828 || (u > 0.811 && u < 0.822) ? "chrome" : u > 0.805 ? "band" : "paint") },
  ]),
  // The bridges the rear brake and the wheel's front edge need, between the stays.
  { points: [seatstay(0.363, -0.0325), seatstay(0.363, 0.0325)], radius: 0.0062, side: [1, 0, 0] },
  { points: [seatstay(0.363, -0.007), seatstay(0.363, 0.007)], radius: 0.0088, side: [1, 0, 0] },
  { points: [chainstay(0.058, -0.028), chainstay(0.058, 0.028)], radius: 0.0055, side: [1, 0, 0] },
]
// Straight from the crown, then forward in one easy bend.
const blade = (up, side) => steer(up, 0.045 * Math.max(0, (0.16 - up) / 0.16) ** 2, (0.0292 + (TIPS - 0.0292) * Math.min(1, (0.362 - up) / 0.33)) * side)
const FORK = [
  { points: [steer(0.3545, 0, -0.0272), steer(0.3545, 0, 0.0272)], radius: [0.0116, 0.0146], side: [...FORWARD, 0] },
  { points: [steer(0.352), steer(0.3672)], radius: 0.0172, caps: 0.0008 },
  ...[1, -1].map((side) => ({
    pair: side > 0, twin: side < 0,
    points: [0.3545, 0.3, 0.24, 0.18, 0.14, 0.1, 0.065, 0.03].map((up) => blade(up, side)),
    radius: tip(along([[0, [0.0138, 0.0098]], [0.35, [0.0128, 0.0098]], [1, [0.0066, 0.0064]]]), 0.34),
    cuts: [0.695, 0.703, 0.718, 0.726], kind: (u) => (u > 0.726 || (u > 0.703 && u < 0.718) ? "chrome" : u > 0.695 ? "band" : "paint"),
  })),
]

// How far the paint runs to a place: along whichever tube is nearest, by way of the joints.
const RUNS = [
  [steer(0.45), steer(0.53), 0, 0.08], [steer(0.45), steer(0.38), 0, 0.07], [...TOP, 0.03, 0.585], [...DOWN, 0.03, 0.645],
  [seat(0.5585), seat(0.29), 0.585, 0.853], [seat(0), seat(0.29), 0.645, 0.935], [seat(0.5585), seat(0.6), 0.585, 0.62],
  [chainstay(0), chainstay(CHAINSTAY), 0.645, 1.07], [seatstay(SEATSTAY), seatstay(0), 0.585, 1.07],
  [steer(0.367), steer(0.16), 0.08, 0.6], [steer(0.16), [...FRONT, 0], 0.6, 1.07],
].map(([a, b, from, to]) => ({ a: new THREE.Vector2(a[0], a[1]), way: new THREE.Vector2(b[0] - a[0], b[1] - a[1]), from, to }))
const Q = new THREE.Vector2()
function run(x, y) {
  let least = Infinity
  let far = 0
  for (const { a, way, from, to } of RUNS) {
    Q.set(x - a.x, y - a.y)
    const u = Math.min(1, Math.max(0, Q.dot(way) / way.lengthSq()))
    const off = Q.addScaledVector(way, -u).length()
    if (off < least) [least, far] = [off, from + (to - from) * u]
  }
  return far / 1.07
}
// What takes one of the two colours: which, and how far along the paint's run each point lies.
function dyeable(geometry, which) {
  const b = createBuilder()
  b.add(geometry, { color: "#ffffff", rough: 0.36 })
  const built = b.geometry()
  const { array, count } = built.attributes.position
  built.setAttribute("aDye", new THREE.BufferAttribute(Float32Array.from({ length: count * 2 }, (_, at) => (at % 2 ? which : run(array[(at >> 1) * 3], array[(at >> 1) * 3 + 1]))), 2))
  return built
}
const painted = ({ paint, band }) => mergeGeometries([dyeable(paint, 1), dyeable(band, 2)], false)

// Where the name is lettered on the down tube's panel, a patch on each side of it that reads toward the head
// from the right and away from it from the left: metres from its top, long, and half its turn.
export const NAME = { from: 0.15, long: 0.3, turn: 0.85 }
function patches() {
  const [a, b] = DOWN.map((point) => new THREE.Vector3(...point))
  const way = b.clone().sub(a).normalize()
  const up = new THREE.Vector3(-way.y, way.x, 0).multiplyScalar(way.x < 0 ? -1 : 1)
  const built = new THREE.PlaneGeometry(1, 1, 1, 14).toNonIndexed()
  const { position, normal, uv } = built.attributes
  const both = [1, -1].map((side) => {
    const one = built.clone()
    for (let index = 0; index < position.count; index++) {
      const turn = (uv.getY(index) - 0.5) * 2 * NAME.turn
      const out = up.clone().multiplyScalar(Math.sin(turn)).add(new THREE.Vector3(0, 0, Math.cos(turn) * side))
      const far = NAME.from + NAME.long * (side > 0 ? 1 - uv.getX(index) : uv.getX(index))
      one.attributes.position.setXYZ(index, ...a.clone().addScaledVector(way, far).addScaledVector(out, 0.01605).toArray())
      one.attributes.normal.setXYZ(index, ...out.toArray())
    }
    return one
  })
  const flat = mergeGeometries(both, false)
  const across = flat.attributes.uv // the builder drops it
  return dyeable(flat, 2).setAttribute("uv", across)
}

// What there are two of: one built on the right, and the same seen in a mirror.
export function both(right) {
  const left = right.clone()
  for (const [name, { array, itemSize }] of Object.entries(left.attributes)) {
    if (["position", "normal", "aPivot"].includes(name)) for (let at = 2; at < array.length; at += 3) array[at] *= -1
    // Each of its triangles is turned round, to go on facing outward.
    for (let at = itemSize; at < array.length; at += itemSize * 3) for (let part = at; part < at + itemSize; part++) [array[part], array[part + itemSize]] = [array[part + itemSize], array[part]]
  }
  return mergeGeometries([right, left], false)
}

// A plate of metal cut to an outline of [x, y], standing across the bicycle at `z`.
export const plate = (b, outline, thick, { at: [x, y, z] = [0, 0, 0], ...options }) => b.extrude(outline.map(([px, py]) => [px, -py]), thick, { edge: 0.0006, ...options, at: [x, y, z - thick / 2], turn: [Math.PI / 2, 0, 0] })

// Built upright and then leant back as the head tube and the seat tube are.
export const leaning = (b, at, make) => b.group({ at, turn: [0, 0, Math.atan2(-UP[0], UP[1])] }, make)

// The plate an axle sits in: arms out to the tubes, and the slot it drops from.
function holder(arms, { slot, round = 0.0145 }) {
  const reach = (turn) => {
    const [cx1, cy1] = [Math.cos(turn), Math.sin(turn)]
    let far = round
    for (const [[x, y], wide, end = wide] of arms) {
      const long = Math.hypot(x, y)
      for (let step = 1; step <= 40; step++) {
        const [px, py] = [cx1 * step * 0.0013, cy1 * step * 0.0013]
        const u = Math.min(1, Math.max(0, (px * x + py * y) / long ** 2))
        if (Math.hypot(px - x * u, py - y * u) < wide + (end - wide) * u) far = Math.max(far, step * 0.0013)
      }
    }
    return far
  }
  const soft = Array.from({ length: 96 }, (_, index) => reach((index / 96) * Math.PI * 2))
  // Drawn smooth, then the slot let into it.
  for (let pass = 0; pass < 3; pass++) soft.splice(0, 96, ...soft.map((far, index) => Math.max(far * 0.4, (soft[(index + 95) % 96] + far * 2 + soft[(index + 1) % 96]) / 4)))
  const [way, half] = [slot, 0.0049]
  const out = []
  let cut = false
  soft.forEach((far, index) => {
    const turn = (index / 96) * Math.PI * 2
    const across = far * Math.sin(turn - way)
    if (Math.cos(turn - way) > 0 && Math.abs(across) < half) {
      if (cut) return
      cut = true
      const place = (deep, side) => [Math.cos(way) * deep - Math.sin(way) * side, Math.sin(way) * deep + Math.cos(way) * side]
      out.push(place(far * 0.99, -half), place(0, -half), place(-0.0035, -half * 0.7), place(-half, 0), place(-0.0035, half * 0.7), place(0, half), place(far * 0.99, half))
      return
    }
    out.push([Math.cos(turn) * far, Math.sin(turn) * far])
  })
  return out
}
const by = (from, to) => [to[0] - from[0], to[1] - from[1]]

export const HANGER = [REAR[0] - 0.007, REAR[1] - 0.0295] // where the gear mechanism bolts on

export function frame() {
  const skins = brazed(FRAME.map(coloured), { fillet: 0.0135 })
  const b = createBuilder({ edge: 0.0005 })
  b.add(skins.chrome, CHROME)
  const tubes = [[by(REAR, chainstay(CHAINSTAY - 0.043)), 0.0085, 0.006], [by(REAR, seatstay(0.046)), 0.0085, 0.0055]]
  plate(b, holder([...tubes, [by(REAR, HANGER), 0.0085, 0.0088]], { slot: -1.75 }), 0.0052, { at: [...REAR, STAY], ...CHROME })
  plate(b, holder(tubes, { slot: -1.75 }), 0.0052, { at: [...REAR, -STAY], ...CHROME })
  // The seat tube's collar, slit at the back and drawn up by a bolt.
  leaning(b, seat(0.5705), () => {
    b.lathe([[0.0138, 0], [0.0172, 0], [0.0172, 0.0125], [0.0138, 0.0125], [0.0138, 0]], { sides: 36, edge: 0.0012, ...CHROME })
    b.box(0.011, 0.0112, 0.0052, { at: [-0.0205, 0.0006, 0.0042], edge: 0.0012, ...CHROME })
    b.box(0.011, 0.0112, 0.0052, { at: [-0.0205, 0.0006, -0.0042], edge: 0.0012, ...CHROME })
    b.round(0.0038, 0.0205, { at: [-0.0212, 0.0062, -0.0102], turn: [Math.PI / 2, 0, 0], sides: 20, edge: 0.0008, ...STEEL })
  })
  // Inside the head tube, for when nothing is in it.
  leaning(b, steer(HEAD[0]), () => b.lathe([[0.0145, HEAD[1] - HEAD[0]], [0.0145, 0]], { sides: 32, ...DARK }))
  // The cups the cranks' axle turns in, with their notches, and its two square ends.
  for (const side of [1, -1]) b.group({ at: [...BOTTOM, 0], turn: [(Math.PI / 2) * side, 0, 0] }, () => {
    b.lathe([[0.0074, 0.0335], [0.0212, 0.0335], [0.0212, 0.0372], [0.0195, 0.039], [0.0125, 0.039], [0.0115, 0.0368], [0.0074, 0.0368]], { sides: 32, edge: 0.0008, ...CHROME })
    b.cylinder(0.0074, 0.0074, 0.0435, { sides: 24, ...STEEL })
    b.box(0.0118, 0.0132, 0.0118, { at: [0, 0.043, 0], edge: 0.0012, ...STEEL })
    for (let index = 0; index < 8; index++) b.box(0.003, 0.0006, 0.0052, { at: [Math.cos((index * Math.PI) / 4) * 0.0184, 0.0388, Math.sin((index * Math.PI) / 4) * 0.0184], turn: -(index * Math.PI) / 4, edge: 0, ...DARK })
  })
  // Two bolts for a bottle on the down tube and two on the seat tube.
  const [dx, dy] = [(DOWN[1][0] - DOWN[0][0]) / 0.615, (DOWN[1][1] - DOWN[0][1]) / 0.615]
  const boss = (x, y, turn, off) => b.group({ at: [x, y, 0], turn: [0, 0, turn] }, () => {
    b.lathe([[0.00001, off - 0.002], [0.0058, off - 0.002], [0.0058, off + 0.0012], [0.0044, off + 0.0018], [0.0042, off + 0.0042], [0.0032, off + 0.0052], [0.0018, off + 0.0052], [0.0016, off + 0.0034], [0.00001, off + 0.0034]], { sides: 20, ...CHROME })
  })
  for (const far of [0.3, 0.364]) boss(DOWN[0][0] + dx * far, DOWN[0][1] + dy * far, Math.atan2(dy, dx) + Math.PI, 0.0157)
  for (const up of [0.19, 0.254]) boss(...seat(up).slice(0, 2), Math.atan2(-FORWARD[0], FORWARD[1]), 0.0142)
  // Three small eyes under the top tube that hold the rear brake's cable.
  for (const far of [0.075, 0.27, 0.465]) {
    const [x, y] = [TOP[0][0] + ((TOP[1][0] - TOP[0][0]) * far) / 0.555, TOP[0][1]]
    b.lathe([[0.0027, -0.005], [0.0041, -0.005], [0.0041, 0.005], [0.0027, 0.005], [0.0027, -0.005]], { at: [x, y - 0.0176, 0], turn: [0, 0, Math.PI / 2], sides: 12, edge: 0.0006, ...CHROME })
  }
  return { paint: painted(skins), bright: b.geometry(), name: patches() }
}

export function fork() {
  const skins = brazed(FORK.map(coloured), { fillet: 0.012 })
  const b = createBuilder({ edge: 0.0005 })
  b.add(skins.chrome, CHROME)
  // The tube it is steered by, which goes up through the head tube.
  leaning(b, steer(0.36), () => b.lathe([[0.0127, 0], [0.0127, 0.181], [0.0114, 0.182], [0.0114, 0.15]], { sides: 32, edge: 0.0005, ...STEEL }))
  for (const side of [1, -1]) plate(b, holder([[by(FRONT, blade(0.036, side)), 0.0075, 0.006]], { slot: -1.35, round: 0.0125 }), 0.0052, { at: [...FRONT, TIPS * side], ...CHROME })
  return { paint: painted(skins), bright: b.geometry() }
}
