// What stands about on wheels: the baker's van, and a bicycle.
//
// The van is a small round-shouldered thing of no maker's, two colours with a bright strip between
// them, and beaded all over with rain. It stands on y = 0 with its nose toward +z. Its body is one formula, so the glass, the shut lines, the trim and the drops can all
// be laid exactly on it.
import * as THREE from "three"
import { seeded } from "./build.js"
import { write } from "./letters.js"

const mix = (a, b, t) => a + (b - a) * t
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

const [TAIL, NOSE, BELT, SILL] = [-2.02, 2.04, 1.06, 0.3]
const WHEELS = [-1.18, 1.3]
const [TYRE, ARCH] = [0.315, 0.4]
// How high it stands along its length: the load space, the screen, the bonnet, the nose.
const topAt = (z) => mix(mix(1.93, 1.9, ease(-1.9, 0.3, z)) - 0.05 * ease(-1.5, TAIL, z), mix(1.03, 0.8, ease(1.35, NOSE, z)), ease(0.72, 1.24, z)) - 0.1 * ease(1.86, NOSE, z)
const wideAt = (z) => 0.85 - 0.05 * ease(-1.75, TAIL, z) - 0.05 * ease(0.9, 1.8, z) - 0.16 * ease(1.76, NOSE, z) ** 1.6
const sillAt = (z) => WHEELS.reduce((up, wheel) => Math.max(up, Math.abs(z - wheel) < ARCH ? TYRE + Math.sqrt(ARCH * ARCH - (z - wheel) ** 2) : 0), SILL + 0.1 * ease(1.75, NOSE, z))
const shoulder = (z) => mix(0.3, 0.2, ease(0.8, 1.3, z))
// How far out its side is at a height.
export function sideAt(y, z) {
  const [w, top, round] = [wideAt(z), topAt(z), shoulder(z)]
  const lean = w - Math.max(0, y - BELT) * 0.075 - Math.max(0, BELT - y) ** 2 * 0.07
  const over = Math.max(0, (y - (top - round)) / round)
  return lean * Math.max(0, 1 - Math.min(1, over) ** 2.7) ** (1 / 2.7)
}
const facing = (y, z) => {
  const e = 0.01
  const dy = (sideAt(y + e, z) - sideAt(y - e, z)) / (2 * e)
  const dz = (sideAt(y, z + e) - sideAt(y, z - e)) / (2 * e)
  return new THREE.Vector3(1, -dy, -dz).normalize()
}
// A point `off` metres clear of the side.
const on = (side, y, z, off = 0) => {
  const n = facing(y, z)
  return [side * (sideAt(y, z) + n.x * off), y + n.y * off, z + n.z * off]
}

export function van(b, { low = "#0d5350", high = "#ddd5bd", name = "bread" } = {}) {
  const chrome = { is: "polished", color: "#cdd3d2", rough: 0.12 }
  const paint = { rough: 0.13, is: "painted", bump: 0.3 }
  // The body, as rings along its length: close together round the wheels and at either end.
  const places = [TAIL, TAIL + 0.03, TAIL + 0.1, TAIL + 0.22, -1.7, 0, 0.3, 0.6, 0.72, 0.8, 0.88, 0.96, 1.04, 1.12, 1.2, 1.28, 1.8, 1.88, 1.94, 1.99, 2.02, NOSE]
  for (const wheel of WHEELS) for (let step = 0; step <= 16; step++) places.push(wheel + (ARCH + 0.001) * Math.cos((step / 16) * Math.PI))
  places.sort((p, q) => p - q)
  const ring = (z) => {
    const [from, top, round] = [sillAt(z), topAt(z), shoulder(z)]
    const half = [0, 0.03, 0.2, 0.42, 0.62, 0.8, 0.94, 1].map((u) => mix(from, Math.min(BELT, top - round), u))
    if (top - round > BELT + 0.02) half.push(...[0.03, 0.3, 0.6, 0.85].map((u) => mix(BELT, top - round, u)))
    else half.push(...[0.02, 0.05, 0.08, 0.11].map((u) => top - round + u * 0.1))
    half.push(...[0.2, 0.4, 0.58, 0.72, 0.83, 0.91, 0.96, 0.988].map((u) => top - round + u * round))
    const end = 1 - 0.5 * ease(0.03, 0, z - TAIL) - 0.35 * ease(NOSE - 0.03, NOSE, z)
    const right = half.map((y) => [sideAt(y, z) * end, y, z])
    return [[0, from, z], ...right, [0, top, z], ...right.slice().reverse().map(([x, y]) => [-x, y, z])]
  }
  b.skin(places.map(ring), { closed: true, caps: true, fine: 1, ...paint, paint: (x, y) => (y > BELT - 0.005 ? high : low) })
  for (const side of [-1, 1]) {
    const line = (points, r, options, off = 0.002) => b.tube(points.map(([y, z]) => on(side, y, z, off)), r, { steps: points.length * 3, sides: 5, ...options })
    const run = (y, from, to, count = 9) => Array.from({ length: count }, (_, step) => [y, mix(from, to, step / (count - 1))])
    const rise = (z, from, to, count = 8) => Array.from({ length: count }, (_, step) => [mix(from, to, step / (count - 1)), z])
    line(run(BELT, TAIL + 0.12, 1.85, 16), 0.011, chrome, 0.004)
    line(run(0.47, -0.74, 0.86), 0.009, chrome, 0.004)
    // Where the door shuts, and the load space ends.
    const seam = { color: "#04100f", rough: 0.8 }
    line([...rise(1.02, 0.42, 1.0), ...rise(0.98, 1.1, 1.3, 3), ...rise(0.72, 1.62, 1.68, 2), ...run(1.71, 0.6, 0.22, 4), ...rise(0.13, 1.62, 0.4)], 0.0042, seam)
    line(rise(-0.12, 0.42, 1.74), 0.0036, seam)
    line([...run(1.72, -1.72, -0.2, 6)], 0.0036, seam)
    for (const wheel of WHEELS) b.tube(Array.from({ length: 19 }, (_, step) => { const a = (step / 18) * Math.PI; const [y, z] = [TYRE + Math.sin(a) * (ARCH + 0.006), wheel + Math.cos(a) * (ARCH + 0.006)]; return on(side, Math.max(y, 0.32), z, 0.004) }), 0.014, { steps: 50, sides: 8, ...paint, color: low })
    // The window in the door: glass, and the rubber round it.
    const window = [[1.13, 0.2], [1.13, 0.92], [1.2, 0.94], [1.42, 0.82], [1.6, 0.7], [1.64, 0.62], [1.64, 0.26], [1.6, 0.2]]
    const smooth = new THREE.CatmullRomCurve3(window.map(([y, z]) => new THREE.Vector3(0, y, z)), true, "catmullrom", 0.12).getPoints(56).slice(0, -1)
    b.tube(smooth.map(({ y, z }) => on(side, y, z, 0.003)), 0.012, { closed: true, steps: 70, sides: 5, color: "#0b0e0f", rough: 0.5 })
    const middle = [1.38, 0.52]
    b.skin([1, 0.66, 0.33, 0.001].map((r) => smooth.filter((_, index) => index % 2 === 0).map(({ y, z }) => on(side, mix(middle[0], y, r), mix(middle[1], z, r), 0.004))), { closed: true, fine: 1, color: "#05090a", rough: 0.07, flip: side < 0 })
    b.tube([on(side, 0.96, 0.3, 0.012), on(side, 0.965, 0.33, 0.03), on(side, 0.965, 0.42, 0.03), on(side, 0.96, 0.45, 0.012)], 0.0085, { ...chrome, steps: 16 })
    // A mirror on its stalk.
    const [mx, my, mz] = on(side, 1.12, 1.0, 0)
    b.tube([[mx, my, mz], [mx + side * 0.1, my + 0.07, mz + 0.03], [mx + side * 0.16, my + 0.13, mz + 0.01]], 0.006, { ...chrome, steps: 10 })
    b.round(0.058, 0.022, { at: [mx + side * 0.18, my + 0.16, mz + 0.01], turn: [Math.PI / 2, 0, 0], ...chrome, sides: 24 })
    // Wheels: tyre, painted disc, bright cap.
    for (const wheel of WHEELS) b.group({ at: [side * 0.66, TYRE, wheel], turn: [0, 0, -side * Math.PI / 2] }, () => {
      b.lathe([[0.2, 0], [0.275, 0.004], [0.305, 0.03], [0.315, 0.07], [0.305, 0.115], [0.275, 0.145], [0.215, 0.15], [0.2, 0.135], [0.2, 0]], { sides: 40, is: "rubber", color: "#141618", rough: 0.5 })
      b.lathe([[0.205, 0.128], [0.195, 0.14], [0.18, 0.122], [0.14, 0.112], [0.1, 0.13], [0.001, 0.135]], { sides: 40, is: "painted", color: high, rough: 0.2 })
      b.lathe([[0.105, 0.12], [0.1, 0.138], [0.075, 0.152], [0.03, 0.16], [0.001, 0.161]], { sides: 32, ...chrome })
    })
    // Lamp, bezel, and the small amber one under it.
    b.group({ at: [side * 0.545, 0.77, 1.9], turn: [Math.PI / 2, 0, -side * 0.16] }, () => {
      b.lathe([[0.075, -0.1], [0.125, -0.06], [0.128, 0.03], [0.116, 0.052], [0.1, 0.046], [0.098, 0.03]], { sides: 36, ...chrome })
      b.lathe([[0.1, 0.028], [0.085, 0.05], [0.05, 0.064], [0.001, 0.07]], { sides: 36, color: "#a9b6b4", rough: 0.04, metal: 0.55 })
    })
    b.round(0.034, 0.02, { at: [side * 0.6, 0.56, 1.965], turn: [Math.PI / 2, 0, 0], color: "#b4610f", rough: 0.1, sides: 20 })
    // The name, painted on the side of the load space.
    const flat = facing(1.38, -0.95)
    b.group({ at: on(side, 1.32, -0.95, 0.002), turn: [-Math.atan2(flat.y, flat.x), side * Math.PI / 2, 0] }, () => write(b, name.toUpperCase(), { size: 0.24, weight: 0.17, deep: 0.0015, color: low, rough: 0.2, space: 0.3 }))
  }
  // The windscreen, in two halves, and its wipers. Where the front of the body is, at a height and
  // so far to one side, is felt for between the roof and the nose.
  const front = (x, up, off = 0.006) => {
    const y = mix(1.14, 1.76, up)
    let [inside, outside] = [0.4, 1.6]
    for (let step = 0; step < 30; step++) {
      const z = (inside + outside) / 2
      if (sideAt(y, z) > Math.abs(x)) inside = z
      else outside = z
    }
    return [x, y + off * 0.5, inside + off]
  }
  for (const side of [-1, 1]) {
    // Rounded at its corners, as pressed steel is.
    const across = (up) => mix(0.66, 0.56, up) - 0.1 * Math.max(0, Math.abs(up - 0.5) * 2 - 0.72) ** 2 / 0.08
    const rows = Array.from({ length: 9 }, (_, row) => row / 8).map((up) => Array.from({ length: 9 }, (_, step) => front(side * mix(0.024, across(up), step / 8), up)))
    b.skin(rows, { fine: 1, color: "#04080a", rough: 0.07, flip: side > 0 })
    const rim = [...rows[0], ...rows.slice(1, 8).map((row) => row[8]), ...rows[8].slice().reverse(), ...rows.slice(1, 8).reverse().map((row) => row[0])]
    b.tube(rim, 0.012, { closed: true, steps: 120, sides: 6, color: "#0b0e0f", rough: 0.5 })
    b.tube([front(side * 0.1, -0.04, 0.02), front(side * 0.26, 0.24, 0.024), front(side * 0.4, 0.62, 0.02)], 0.0045, { ...chrome, steps: 14, sides: 5 })
  }
  // A bright strip from the mouth up to the glass, and out along the shoulders to the lamps; a gutter
  // over the screen, and the seam of the bonnet.
  const nose = (x, y, off) => {
    let [inside, outside] = [0.4, NOSE + 0.02]
    for (let step = 0; step < 30; step++) {
      const z = (inside + outside) / 2
      if (sideAt(y, z) > Math.abs(x)) inside = z
      else outside = z
    }
    return [x, y, inside + off]
  }
  b.tube([1.06, 1.0, 0.95, 0.9, 0.86, 0.82].map((y) => nose(0, y, 0.004)), 0.009, { ...chrome, steps: 20, sides: 6 })
  for (const side of [-1, 1]) {
    b.tube([[0.02, 0.86], [0.1, 0.885], [0.2, 0.9], [0.32, 0.905], [0.45, 0.905]].map(([x, y]) => nose(side * x, y, 0.004)), 0.007, { ...chrome, steps: 24, sides: 6 })
    b.tube([[0.5, 1.085], [0.36, 1.07], [0.2, 1.062], [0.04, 1.06]].map(([x, y]) => nose(side * x, y, 0.001)), 0.0036, { color: "#04100f", rough: 0.8, steps: 20, sides: 5 })
    b.tube([[0, 1.86], [0.3, 1.855], [0.5, 1.83], [0.62, 1.78], [0.69, 1.7]].map(([x, y]) => nose(side * x, y, 0.006)), 0.0085, { ...paint, color: high, steps: 24, sides: 6 })
  }
  // The mouth, its bars, the bumper and a blank plate.
  b.group({ at: [0, 0.6, NOSE - 0.012] }, () => {
    b.cushion(0.62, 0.24, 0.05, { at: [0, -0.02, -0.018], puff: 0.3, color: "#050808", rough: 0.6 })
    for (let bar = 0; bar < 5; bar++) b.tube([[-0.27 + 0.02 * Math.abs(bar - 2), 0.02 + bar * 0.043, 0.005], [0, 0.02 + bar * 0.043, 0.02], [0.27 - 0.02 * Math.abs(bar - 2), 0.02 + bar * 0.043, 0.005]], 0.008, { ...chrome, steps: 14 })
  })
  for (const [z, wide] of [[NOSE + 0.07, 0.74], [TAIL - 0.07, 0.76]]) {
    const out = Math.sign(z)
    b.skin([-0.05, -0.02, 0.02, 0.05].map((up, row) => [-wide, -wide * 0.96, -wide * 0.6, 0, wide * 0.6, wide * 0.96, wide].map((x, step) => [x, 0.44 + up, z - out * ([0.16, 0.05, 0.012, 0, 0.012, 0.05, 0.16][step] + (row % 3 ? 0 : 0.012))])), { fine: 3, thick: 0.01, flip: out > 0, ...chrome })
    b.box(0.46, 0.11, 0.012, { at: [0, 0.45, z + out * 0.012], color: "#cfc9b4", rough: 0.35, edge: 0.003 })
  }
  return b
}

// Where the rain has beaded on it: places for a scatter of drops, each turned to lie on the paint.
export function beads(count, seed = 5) {
  const random = seeded(seed)
  const spots = []
  const up = new THREE.Vector3(0, 1, 0)
  const turn = new THREE.Quaternion()
  const angle = new THREE.Euler()
  while (spots.length < count) {
    const z = mix(TAIL + 0.1, NOSE - 0.1, random())
    const y = mix(sillAt(z) + 0.05, topAt(z) - 0.002, random() ** 0.62)
    const side = random() < 0.5 ? -1 : 1
    const n = facing(y, z)
    if (![n.x, n.y, n.z].every(Number.isFinite)) continue
    n.x *= side
    const [x, py, pz] = on(side, y, z, 0)
    angle.setFromQuaternion(turn.setFromUnitVectors(up, n))
    const size = 0.0028 + 0.0075 * random() ** 3
    spots.push({ at: [x, py, pz], turn: [angle.x, angle.y, angle.z], scale: [size, size * 0.62, size * (1 + random() * 0.5)] })
  }
  return spots
}

// A bicycle with a basket, seen from its side: it stands along x, its front wheel toward +x.
export function bicycle(b, { color = "#1c5a55" } = {}) {
  const paint = { is: "painted", color, rough: 0.16, sides: 8 }
  const steel = { is: "polished", color: "#c3c9c8", sides: 6 }
  const [R, back, front] = [0.335, [-0.52, 0.335], [0.53, 0.335]]
  const pipe = (points, r, options) => b.tube(points.map(([x, y, z = 0]) => [x, y, z]), r, { steps: points.length * 4, ...options })
  for (const [x, y] of [back, front]) b.group({ at: [x, y, 0] }, () => {
    b.add(new THREE.TorusGeometry(R - 0.016, 0.017, 8, 48), { color: "#101213", rough: 0.45 })
    b.add(new THREE.TorusGeometry(R - 0.036, 0.008, 6, 48), { ...steel })
    b.cylinder(0.02, 0.02, 0.09, { at: [0, 0, -0.045], turn: [Math.PI / 2, 0, 0], ...steel })
    for (let spoke = 0; spoke < 28; spoke++) {
      const a = (spoke / 28) * Math.PI * 2
      const lean = spoke % 4 < 2 ? 0.22 : -0.22
      const hub = spoke % 2 ? 0.03 : -0.03
      b.tube([[Math.cos(a + lean) * 0.018, Math.sin(a + lean) * 0.018, hub], [Math.cos(a) * (R - 0.04), Math.sin(a) * (R - 0.04), 0]], 0.0013, { color: "#aab2b0", metal: 1, rough: 0.3, steps: 1, sides: 3 })
    }
  })
  const [seat, crank, head, neck] = [[-0.2, 0.8], [-0.08, 0.3], [0.33, 0.86], [0.38, 0.68]]
  pipe([crank, seat], 0.015, paint)
  pipe([crank, [0.12, 0.42], neck], 0.018, paint)
  pipe([[-0.16, 0.62], [0.1, 0.62], [0.35, 0.79]], 0.014, paint)
  pipe([[0.31, 0.93], neck], 0.02, paint)
  for (const z of [-0.055, 0.055]) {
    pipe([[neck[0], neck[1], z * 0.6], [0.43, 0.52, z], [0.47, 0.42, z], [front[0], front[1], z]], 0.011, paint)
    pipe([[seat[0] + 0.01, 0.74, z * 0.4], [back[0], back[1], z]], 0.009, paint)
    pipe([[crank[0], crank[1], z * 0.6], [back[0], back[1], z]], 0.01, paint)
  }
  // Mudguards, the chain's case, pedals.
  for (const [[x, y], from, to] of [[back, 0.1, 2.9], [front, 0.75, 2.75]]) b.skin(Array.from({ length: 15 }, (_, step) => { const a = from + ((to - from) * step) / 14; return [-0.024, -0.012, 0.012, 0.024].map((z) => [x + Math.cos(a) * (R + 0.022 - Math.abs(z) * 0.35), y + Math.sin(a) * (R + 0.022 - Math.abs(z) * 0.35), z]) }), { fine: 1, thick: 0.002, ...paint })
  b.extrude([[-0.46, -0.05], [0.0, -0.09], [0.07, -0.05], [0.09, 0], [0.07, 0.05], [0.0, 0.09], [-0.46, 0.05], [-0.5, 0]], 0.02, { at: [-0.08, 0.3, 0.075], turn: [Math.PI / 2, 0, -0.08], edge: 0.004, ...paint })
  for (const side of [-1, 1]) {
    pipe([[crank[0], crank[1], side * 0.07], [crank[0] + side * 0.12, crank[1] - side * 0.11, side * 0.1]], 0.008, steel)
    b.box(0.09, 0.02, 0.07, { at: [crank[0] + side * 0.12, crank[1] - side * 0.11 - 0.01, side * 0.14], color: "#15181a", rough: 0.5, edge: 0.004 })
  }
  // Saddle, bars, lamp and basket.
  pipe([seat, [-0.225, 0.9]], 0.012, steel)
  b.skin([[-0.36, 0.09, 0.93], [-0.32, 0.1, 0.945], [-0.22, 0.055, 0.94], [-0.12, 0.022, 0.935], [-0.07, 0.014, 0.925]].map(([x, w, y]) => [[x, y - 0.035, -w], [x, y, -w * 0.8], [x, y + 0.008, 0], [x, y, w * 0.8], [x, y - 0.035, w]]), { fine: 3, thick: 0.012, flip: true, is: "leather", color: "#6d4322", rough: 0.4 })
  pipe([[0.31, 0.92], [0.3, 1.03], [0.34, 1.06]], 0.011, steel)
  pipe([[0.14, 1.03, -0.27], [0.24, 1.05, -0.24], [0.35, 1.06, -0.12], [0.35, 1.06, 0], [0.35, 1.06, 0.12], [0.24, 1.05, 0.24], [0.14, 1.03, 0.27]], 0.011, { ...steel, steps: 36 })
  for (const z of [-0.265, 0.265]) pipe([[0.12, 1.025, z * 1.03], [0.2, 1.042, z * 0.98]], 0.016, { is: "leather", color: "#4e2f18", rough: 0.5 })
  b.lathe([[0.001, -0.05], [0.03, -0.045], [0.042, -0.01], [0.044, 0.02], [0.001, 0.024]], { at: [0.45, 0.83, 0], turn: [0, 0, -Math.PI / 2], ...steel, sides: 18 })
  for (const up of [0, 0.045, 0.09, 0.135, 0.18]) {
    const [w, d] = [0.13 + up * 0.2, 0.17 + up * 0.22]
    b.tube([[-w, up, -d], [w, up, -d], [w, up, d], [-w, up, d]], 0.0045, { at: [0.52, 0.86, 0], closed: true, steps: 32, sides: 5, is: "linen", sheen: 0, color: "#9a7440", rough: 0.7 })
  }
  for (let rod = 0; rod < 22; rod++) {
    const a = (rod / 22) * Math.PI * 2
    const [cx, cz] = [Math.sign(Math.cos(a)) * Math.min(1, Math.abs(Math.cos(a)) * 1.3), Math.sign(Math.sin(a)) * Math.min(1, Math.abs(Math.sin(a)) * 1.3)]
    b.tube([[0.52 + cx * 0.12, 0.86, cz * 0.16], [0.52 + cx * 0.158, 1.045, cz * 0.2]], 0.003, { steps: 1, sides: 4, color: "#9a7440", rough: 0.7 })
  }
}
