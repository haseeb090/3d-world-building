import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { createBuilder } from "../world/build.js"
import { brazed } from "./brazed.js"
import { SCREW } from "./drive.js"
import { CHROME, DOWN, STEEL, TOP, both, leaning } from "./frame.js"
import { CLAMP, chainstay, steer } from "./measure.js"
import { rod } from "./wheels.js"

// What the rider holds: the stem, two kinds of bar with their levers, and the cables that run from
// them. The leather is wound on and stitched along its edge.
const HIDE = "#8c4f24"
export const LEATHER = { color: HIDE, is: "leather", size: 0.32, rough: 0.46, bump: 0.55, dark: 0.74, light: 1.08 }
export const THREAD = { color: "#efe2c4", rough: 0.8 }
const HOUSING = { color: "#1a1714", rough: 0.42 }

export function stem() {
  const b = createBuilder({ edge: 0.0006 })
  b.add(brazed([
    { points: [steer(0.545), steer(0.6055)], radius: 0.0111 },
    { points: [steer(0.6055), CLAMP], radius: (u) => [0.0132 - 0.0024 * u, 0.0122 - 0.0012 * u] },
    { points: [[CLAMP[0], CLAMP[1], -0.0208], [CLAMP[0], CLAMP[1], 0.0208]], radius: 0.0176, side: [1, 0, 0], caps: 0.0012, open: 0.0132 },
    { points: [[CLAMP[0] - 0.014, CLAMP[1] - 0.0165, -0.0105], [CLAMP[0] - 0.014, CLAMP[1] - 0.0165, 0.0105]], radius: 0.0068, side: [1, 0, 0], caps: 0.0008 },
  ], { fillet: 0.011 }).skin, { color: "#dcdfdf", metal: 1, rough: 0.13 })
  b.lathe([[0.0132, 0.022], [0.0132, -0.022]], { at: CLAMP, turn: [Math.PI / 2, 0, 0], sides: 36, ...STEEL })
  b.round(0.0042, 0.0262, { at: [CLAMP[0] - 0.014, CLAMP[1] - 0.0165, -0.0131], turn: [Math.PI / 2, 0, 0], sides: 20, edge: 0.0008, ...STEEL })
  leaning(b, steer(0.6055), () => b.lathe([[0.0086, 0.0085], [0.0086, 0.0132], [0.0078, 0.0142], [0.0044, 0.0142], [0.004, 0.0112], [0.00001, 0.0112]], { sides: 32, edge: 0.0004, ...CHROME }))
  // The part of it that goes down inside, cut aslant where its wedge pulls up.
  leaning(b, steer(0.4625), () => b.lathe([[0.00001, 0], [0.0098, 0], [0.0111, 0.0014], [0.0111, 0.092]], { sides: 28, edge: 0.0005, color: "#cfd3d4", metal: 1, rough: 0.2 }))
  // The bearings the fork turns in, above the head tube and below it.
  leaning(b, steer(0), () => {
    b.lathe([[0.0115, 0.529], [0.02, 0.529], [0.0211, 0.532], [0.0211, 0.5385], [0.0192, 0.5396], [0.0192, 0.5403], [0.0202, 0.5412], [0.0202, 0.5456], [0.018, 0.5466], [0.018, 0.5474], [0.019, 0.5481], [0.019, 0.5532], [0.0166, 0.5556], [0.0113, 0.556]], { sides: 32, edge: 0.0006, ...CHROME })
    for (let index = 0; index < 28; index++) b.box(0.0011, 0.0038, 0.0008, { at: [Math.cos((index / 28) * Math.PI * 2) * 0.0203, 0.5415, Math.sin((index / 28) * Math.PI * 2) * 0.0203], turn: -(index / 28) * Math.PI * 2, edge: 0, ...CHROME })
  })
  return b.geometry()
}
// The lower bearing goes with the fork.
export function race() {
  const b = createBuilder()
  leaning(b, steer(0), () => b.lathe([[0.0172, 0.3664], [0.0196, 0.3664], [0.0205, 0.3682], [0.0205, 0.3702], [0.0194, 0.3712], [0.0194, 0.372], [0.0211, 0.373], [0.0211, 0.3786], [0.0198, 0.3802], [0.0172, 0.3802]], { sides: 32, edge: 0.0006, ...CHROME }))
  return b.geometry()
}

// A line of places with their directions, for what is wound round it or laid on it.
function line(points) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), false, "centripetal")
  curve.arcLengthDivisions = 400
  const steps = 240
  const { normals, binormals, tangents } = curve.computeFrenetFrames(steps, false)
  const long = curve.getLength()
  return {
    curve, long,
    // The place `far` metres along, `turn` round and `r` out.
    at(far, turn, r) {
      const u = Math.min(1, Math.max(0, far / long))
      const frame = Math.round(u * steps)
      const up = normals[frame].clone().multiplyScalar(Math.cos(turn)).addScaledVector(binormals[frame], Math.sin(turn))
      return { place: curve.getPointAt(u).addScaledVector(up, r), up, way: tangents[frame] }
    },
  }
}
const BASIS = new THREE.Matrix4()
// One stitch of thread: at a place, lying along `way`, on a surface that faces `up`.
const SHORT = new THREE.SphereGeometry(0.5, 5, 3)
export function stitch(place, way, up, long = 0.0032) {
  const x = way.clone().addScaledVector(up, -way.dot(up)).normalize()
  return SHORT.clone().scale(long, 0.0009, 0.00105).applyMatrix4(BASIS.makeBasis(x, up, x.clone().cross(up)).setPosition(place))
}
// Leather wound along a bar: each turn lies over the last, and is stitched along its edge.
function wound(b, path, from, to, r) {
  const wide = 0.021
  const turns = (to - from) / wide
  const [per, lap] = [22, [[0, 0.0001], [0.03, 0.0011], [0.09, 0.00135], [0.5, 0.0008], [0.92, 0.0002], [1, 0]]]
  const rows = []
  for (let step = -per; step <= turns * per; step++) {
    const turn = step / per
    rows.push(lap.map(([across, tall]) => path.at(Math.min(to, Math.max(from, from + (turn + across) * wide)), turn * Math.PI * 2, r + tall).place.toArray()))
  }
  b.skin(rows, { fine: 1, ...LEATHER })
  const gap = 0.0052
  const count = Math.floor((turns * Math.hypot(Math.PI * 2 * r, wide)) / gap)
  b.add(mergeGeometries(Array.from({ length: count }, (_, index) => {
    const turn = ((index + 0.5) / count) * (turns - 0.2)
    const spot = (extra) => path.at(from + (turn + extra + 0.17) * wide, (turn + extra) * Math.PI * 2, r + 0.00145)
    const [here, next] = [spot(0), spot(0.01)]
    return stitch(here.place, next.place.sub(here.place), here.up)
  })), THREAD)
}

const place = ([x, y, z], side = 1) => [CLAMP[0] + x, CLAMP[1] + y, z * side]
const DROP = [[0, 0, 0], [0, 0, 0.06], [0, 0, 0.12], [0.008, -0.0005, 0.156], [0.033, -0.003, 0.189], [0.058, -0.009, 0.2025], [0.0775, -0.032, 0.2065], [0.0775, -0.064, 0.2085], [0.061, -0.0945, 0.2105], [0.032, -0.1165, 0.212], [-0.006, -0.1262, 0.2135], [-0.055, -0.131, 0.215]]
const HOOD = [0.1085, 0.0335, 0.2052] // where the cable leaves the lever

export function dropBar() {
  const b = createBuilder({ edge: 0.0006 })
  const bar = { ...CHROME, rough: 0.12 }
  b.tube([0, 0.02, 0.045].map((z) => place([0, 0, z])), 0.0131, { sides: 28, steps: 2, ...bar })
  const path = line(DROP.map((point) => place(point)))
  b.tube([0.04, 0.09].map((z) => place([0, 0, z])), 0.0118, { sides: 24, steps: 1, ...bar })
  b.lathe([[0.0118, 0], [0.0138, 0.0004], [0.0138, 0.0022], [0.0118, 0.0026]], { at: place([0, 0, 0.045]), turn: [Math.PI / 2, 0, 0], sides: 32, ...bar })
  wound(b, path, 0.082, path.long - 0.001, 0.0132)
  // Whipped with thread where it starts, and stopped with a plug where it ends.
  b.lathe([[0.0138, -0.0045], [0.0152, -0.004], [0.0152, 0.004], [0.0138, 0.0045]], { at: place([0, 0, 0.0835]), turn: [Math.PI / 2, 0, 0], sides: 32, ...THREAD, is: "knurl", size: 0.12, bump: 0.6 })
  const end = path.at(path.long, 0, 0)
  b.group({ at: end.place.toArray(), turn: [0, 0, Math.atan2(-end.way.x, end.way.y)] }, () => b.lathe([[0.0142, -0.001], [0.0152, 0.0006], [0.0148, 0.0026], [0.0118, 0.0046], [0.00001, 0.0056]], { sides: 32, ...CHROME }))
  // The lever: its rubber hood over the bar's shoulder, the blade down in front of the bend.
  const z = 0.2045
  b.add(brazed([
    { points: [place([0.05, -0.0075, z - 0.003]), place([0.079, -0.001, z]), place([0.104, 0.011, z])], radius: (u) => [0.017 - 0.0024 * u, 0.0166 - 0.004 * u], caps: 0.004 },
    { points: [place([0.1015, 0.004, z]), place([0.109, 0.03, z])], radius: (u) => [0.0128 - 0.0022 * u, 0.0114 - 0.0014 * u], caps: 0.005 },
    { points: [place([0.0745, -0.024, z + 0.0015]), place([0.083, -0.004, z])], radius: [0.0178, 0.0152], caps: 0.003 },
  ], { fillet: 0.014, sides: 28 }).skin, { color: "#2a1d15", is: "rubber", size: 0.3, rough: 0.6, bump: 0.35 })
  b.add(brazed([{ points: [[0.1, -0.004], [0.1145, -0.014], [0.1195, -0.04], [0.1145, -0.074], [0.1025, -0.104], [0.0945, -0.124], [0.0955, -0.137]].map(([x, y]) => place([x, y, z + 0.0005])), radius: (u) => [0.0036 - 0.0014 * u, 0.0072 + 0.0026 * Math.sin(Math.PI * Math.min(1, u * 1.05)) - 0.001 * u], square: 4, caps: 0.0012 }], { sides: 28 }).skin, { ...CHROME, rough: 0.12 })
  const pin = place([0.1005, -0.0035, z - 0.0145])
  b.round(0.0032, 0.029, { at: pin, turn: [Math.PI / 2, 0, 0], sides: 18, ...STEEL })
  ferrule(b, place(HOOD), [-0.12, 1, -0.1])
  return both(b.geometry())
}
// The metal end of a cable's housing.
const FROM = new THREE.Vector3(0, 1, 0)
const WAY = new THREE.Vector3()
const TURN = new THREE.Quaternion()
const EULER = new THREE.Euler()
function ferrule(b, at, way) {
  const { x, y, z } = EULER.setFromQuaternion(TURN.setFromUnitVectors(FROM, WAY.set(...way).normalize()), "YXZ")
  b.lathe([[0.00001, -0.004], [0.0036, -0.004], [0.0036, 0.007], [0.0026, 0.0078]], { at, turn: [x, y, z], sides: 18, edge: 0.0004, ...CHROME })
}

const FLAT = [[0, 0, 0], [0, 0, 0.05], [-0.0015, 0.0008, 0.1], [-0.0075, 0.003, 0.17], [-0.0165, 0.0055, 0.235], [-0.0245, 0.0078, 0.292]]
const NIPPLE = [0.0265, -0.0045, 0.107]
export function flatBar() {
  const b = createBuilder({ edge: 0.0006 })
  const bar = { ...CHROME, rough: 0.12 }
  const points = FLAT.map((point) => place(point))
  const path = line(points)
  b.tube(points, (u) => 0.0131 - 0.0019 * Math.min(1, Math.max(0, (u - 0.13) / 0.1)), { sides: 28, steps: 48, ...bar })
  // Grips: leather sewn round the bar, fuller in the palm, between two metal rings.
  const [from, to] = [path.long - 0.128, path.long - 0.004]
  const rows = Array.from({ length: 33 }, (_, step) => {
    const u = step / 32
    const r = 0.0148 + 0.0018 * Math.sin(Math.PI * u) ** 0.7
    return Array.from({ length: 30 }, (_, point) => path.at(from + (to - from) * u, (point / 30) * Math.PI * 2, r).place.toArray())
  })
  b.skin(rows, { closed: true, fine: 1, ...LEATHER })
  b.add(mergeGeometries(Array.from({ length: 48 }, (_, index) => {
    const u = 0.03 + ((index >> 1) / 24) * 0.97
    const here = path.at(from + (to - from) * u, 0.9 + (index % 2 ? 0.17 : -0.17), 0.0149 + 0.0018 * Math.sin(Math.PI * u) ** 0.7)
    return stitch(here.place, here.way, here.up)
  })), THREAD)
  const plug = [[0.0112, 0], [0.0162, 0], [0.0162, 0.0042], [0.0148, 0.0066], [0.0102, 0.0079], [0.0094, 0.0071], [0.005, 0.0079], [0.00001, 0.0082]]
  for (const [far, turned] of [[from - 0.005, [[0.0112, 0], [0.0162, 0], [0.0162, 0.006], [0.0112, 0.006]]], [to - 0.001, plug]]) {
    const ring = path.at(far, 0, 0)
    const { x, y, z } = EULER.setFromQuaternion(TURN.setFromUnitVectors(FROM, ring.way), "YXZ")
    b.lathe(turned, { at: ring.place.toArray(), turn: [x, y, z], sides: 36, edge: 0.0008, ...CHROME })
  }
  // The lever: a clamp round the bar, a perch in front of it, and the blade along the grip.
  const at = path.at(path.long - 0.151, 0, 0)
  const spin = EULER.setFromQuaternion(TURN.setFromUnitVectors(FROM, at.way), "YXZ")
  b.lathe([[0.0112, -0.0065], [0.0148, -0.0065], [0.0148, 0.0065], [0.0112, 0.0065]], { at: at.place.toArray(), turn: [spin.x, spin.y, spin.z], sides: 32, edge: 0.0008, ...CHROME })
  b.add(brazed([
    { points: [place([0.0085, -0.001, 0.1425]), place([0.0265, -0.0045, 0.139])], radius: [0.0068, 0.0062], caps: 0.001 },
    { points: [place([0.0265, -0.0045, 0.118]), place([0.0265, -0.0045, 0.146])], radius: 0.0062, side: [1, 0, 0], caps: 0.001 },
  ], { fillet: 0.007, sides: 26 }).skin, { ...CHROME, rough: 0.14 })
  b.add(brazed([{ points: [[0.0275, -0.0045, 0.14], [0.039, -0.0065, 0.157], [0.0415, -0.0085, 0.18], [0.0345, -0.01, 0.21], [0.0265, -0.0105, 0.238], [0.026, -0.0105, 0.254]].map((point) => place(point)), radius: (u) => [0.0058 - 0.0008 * u + (u > 0.94 ? 0.001 : 0), 0.0034 - 0.0006 * u + (u > 0.94 ? 0.002 : 0)], side: [1, 0, 0.0001], caps: 0.0014 }], { sides: 26 }).skin, { ...CHROME, rough: 0.12 })
  ferrule(b, place([NIPPLE[0], NIPPLE[1], NIPPLE[2] + 0.006]), [0.1, 0.05, -1])
  b.tube([0, 0.02, 0.045].map((z) => place([0, 0, z])), 0.0131, { sides: 28, steps: 2, ...bar })
  return both(b.geometry())
}

// Where each brake takes its cable, and the way the cable comes into it.
export const PULLS = { front: { at: [0.4446, 0.7325, 0.024] }, rear: { at: [-0.2305, 0.7185, 0.024] } }
// The cables of one bar: housing in long curves from the levers, the rear brake's on under the top
// tube, and the gears' down the frame from a lever of their own.
export function cables(kind) {
  const b = createBuilder({ edge: 0.0004 })
  const drop = kind === "drop"
  const start = (side) => (drop ? [place(HOOD, side), place([0.1035, 0.066, 0.2], side)] : [place(NIPPLE, side), place([0.029, -0.0035, 0.085], side)])
  const [fx, fy, fz] = PULLS.front.at
  const over = drop ? [[0.548, 1.026, -0.158], [0.522, 1.033, -0.098], [0.5025, 0.99, -0.045], [0.4915, 0.905, -0.008]] : [[0.5015, 0.898, -0.048], [0.5065, 0.878, -0.01]]
  const front = [...start(-1), ...over, [0.473, 0.81, 0.018], [fx + 0.0085, fy + 0.032, fz], [fx, fy, fz]]
  const [rx, ry, rz] = PULLS.rear.at
  const eyes = [0.075, 0.27, 0.465].map((far) => [TOP[0][0] - far, TOP[0][1] - 0.0176, 0])
  const round = drop ? [[0.538, 1.03, 0.158], [0.487, 1.043, 0.11], [0.433, 0.998, 0.071], [0.3985, 0.915, 0.045]] : [[0.497, 0.9, 0.055], [0.462, 0.876, 0.0385], [0.42, 0.873, 0.036]]
  const rear = [...start(1), ...round, [0.374, 0.838, 0.032], [0.352, 0.8, 0.0165], ...eyes, [-0.112, 0.788, 0.0135], [-0.152, 0.7925, 0.0245], [-0.192, 0.791, 0.0305], [rx + 0.0055, ry + 0.038, rz + 0.004], [rx, ry, rz]]
  for (const points of [front, rear]) b.tube(points, 0.0025, { sides: 8, steps: points.length * 9, ...HOUSING })
  return b.geometry()
}
export function gearCable() {
  const b = createBuilder({ edge: 0.0004 })
  // A lever on the down tube's chain side, where the hand falls from the bars.
  const [dx, dy] = [(DOWN[1][0] - DOWN[0][0]) / 0.6148, (DOWN[1][1] - DOWN[0][1]) / 0.6148]
  const down = (far, z, off = 0) => [DOWN[0][0] + dx * far - dy * off, DOWN[0][1] + dy * far + dx * off, z]
  b.lathe([[0.0092, 0.013], [0.0092, 0.0205], [0.0108, 0.0212], [0.0108, 0.0262], [0.0092, 0.0275], [0.0068, 0.0278], [0.0064, 0.0292], [0.0048, 0.0296], [0.00001, 0.0298]], { at: [...down(0.115, 0).slice(0, 2), 0], turn: [Math.PI / 2, 0, 0], sides: 32, edge: 0.0004, ...CHROME })
  b.add(brazed([{ points: [down(0.118, 0.0238), down(0.1, 0.0242), down(0.077, 0.0262, 0.0015), down(0.058, 0.0295, 0.003)], radius: (u) => [0.0046 - 0.0012 * Math.sin(Math.PI * Math.min(1, u * 1.35)) + 0.0014 * u * u, 0.0023 - 0.0005 * u], square: 4, caps: 0.0008 }], { sides: 26 }).skin, { ...CHROME, rough: 0.14 })
  const wire = { color: "#8d9396", metal: 1, rough: 0.4 }
  const under = chainstay(0.05, 0)
  b.tube([down(0.127, 0.0205, 0.007), down(0.2, 0.0185, 0.0045), down(0.45, 0.0165, 0.001)], 0.0007, { sides: 6, steps: 20, ...wire })
  rod(b, down(0.45, 0.0165, 0.001), [0.017, 0.2505, 0.0135], 0.0007, wire)
  b.tube([[0.017, 0.2505, 0.0135], [0.003, 0.2465, 0.0145], [-0.014, 0.2505, 0.018], [under[0], under[1] - 0.0145, 0.0262]], 0.0007, { sides: 6, steps: 14, ...wire })
  const stop = chainstay(0.335)
  const far = [stop[0], stop[1] - 0.0128, 0.0605]
  rod(b, [under[0], under[1] - 0.0145, 0.0262], far, 0.0007, wire)
  b.lathe([[0.00001, -0.007], [0.0037, -0.007], [0.0041, 0.004], [0.0028, 0.005]], { at: far, turn: [0, 0.13, Math.PI / 2], sides: 18, edge: 0.0004, ...CHROME })
  b.tube([far, [far[0] - 0.034, far[1] + 0.0025, 0.0735], [-0.421, 0.3215, 0.0912], [-0.462, 0.3275, 0.0935], [-0.503, 0.3235, 0.0895], [-0.5245, 0.3015, 0.0845], [-0.5115, 0.279, 0.08], [-0.485, 0.2722, 0.0775], [SCREW[0] - 0.02, SCREW[1] - 0.0035, 0.077]], 0.0023, { sides: 8, steps: 70, ...HOUSING })
  return b.geometry()
}
