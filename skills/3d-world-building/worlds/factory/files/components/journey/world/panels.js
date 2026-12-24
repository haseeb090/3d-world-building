// What the works makes: a car's door and its front wing, pressed from one sheet and polished. Each
// is a surface worked out point by point, with its creases, its openings and the hem turned back
// along every edge, since the shape of a polished thing is only ever seen in what it gives back.
//
// Each is made facing +z, standing on y = 0, its middle at x = 0, at one of three levels of care: 2
// close by, 1 close by on a phone, 0 far off. Metres. Plain three.js.
import * as THREE from "three"
import { createBuilder } from "./build.js"

const STEEL = { color: "#d3d8da", metal: 1, rough: 0.1 }
const HEM = { ...STEEL, rough: 0.34 } // where it was folded it is dull, and gives no hard line of light
const smooth = (from, to, x) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t) }
const lerp = (a, b, t) => a + (b - a) * t
// Where the lines of a grid run: evenly from place to place, and close together either side of each
// crease, so that the light turns over it in a centimetre and not over a hand's breadth.
const lines = (from, to, many, creases = [], tight = 0.007) => {
  const all = Array.from({ length: many + 1 }, (_, i) => lerp(from, to, i / many)).filter((x) => creases.every((at) => Math.abs(x - at) > tight * 1.8))
  return [...all, ...creases.flatMap((at) => [at - tight, at + tight])].sort((a, b) => a - b)
}

// Triangles over a grid of points, each facing as the surface itself does there.
function sheet(point, us, vs, step = 0.003) {
  const [positions, normals] = [[], []]
  const [a, c, d, e] = Array.from({ length: 4 }, () => new THREE.Vector3())
  const placed = vs.map((v) => us.map((u) => {
    const at = new THREE.Vector3(...point(u, v))
    a.set(...point(Math.max(us[0], u - step), v))
    c.set(...point(Math.min(us[us.length - 1], u + step), v)).sub(a)
    d.set(...point(u, Math.max(vs[0], v - step)))
    e.set(...point(u, Math.min(vs[vs.length - 1], v + step))).sub(d)
    return [at, c.cross(e).normalize().clone()]
  }))
  for (let j = 0; j + 1 < vs.length; j++) for (let i = 0; i + 1 < us.length; i++) for (const [di, dj] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
    const [at, normal] = placed[j + dj][i + di]
    positions.push(at.x, at.y, at.z)
    normals.push(normal.x, normal.y, normal.z)
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  built.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
  return built
}

// The edge of a pressing, turned back on itself: `edge(s)` is a point of it and `out(s)` the way out of
// the panel there (across the edge, in the sheet).
function hem(edge, out, steps, deep = 0.016, round = 0.007) {
  const turn = steps > 12 ? [0, 0.4, 0.8, 1.2, Math.PI / 2] : [0, Math.PI / 2]
  const rows = Array.from({ length: steps + 1 }, (_, i) => {
    const at = new THREE.Vector3(...edge(i / steps))
    const way = new THREE.Vector3(...out(i / steps)).normalize()
    const up = new THREE.Vector3(0, 0, 1).addScaledVector(way, -way.z).normalize()
    const row = turn.map((a) => [at.clone().addScaledVector(way, Math.sin(a) * round).addScaledVector(up, (Math.cos(a) - 1) * round), way.clone().multiplyScalar(Math.sin(a)).addScaledVector(up, Math.cos(a))])
    const last = row[row.length - 1]
    row.push([last[0].clone().addScaledVector(up, -deep), last[1]])
    return row
  })
  const [positions, normals] = [[], []]
  for (let i = 0; i < steps; i++) for (let j = 0; j < turn.length; j++) {
    const square = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]]
    const face = square[1][0].clone().sub(square[0][0]).cross(square[3][0].clone().sub(square[0][0]))
    const order = face.dot(square[0][1].clone().add(square[2][1])) > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]
    for (const corner of order) {
      positions.push(...square[corner][0].toArray())
      normals.push(...square[corner][1].toArray())
    }
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3))
  built.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
  return built
}

// ---------------------------------------------------------------- the door
const DOOR = { left: -0.6, right: 0.58, belt: 0.74, top: 1.24 }
export function door(care = 2) {
  const b = createBuilder()
  const by = (...levels) => levels[care]
  const { belt } = DOOR
  // Its two sides, and its corners taken off at the foot.
  const foot = (y, r) => (y < r ? r - Math.sqrt(Math.max(0, r * r - (r - y) ** 2)) : 0)
  const left = (y) => DOOR.left + 0.035 * (y / belt) ** 2 + foot(y, 0.07)
  const right = (y) => DOOR.right + 0.045 * Math.sin((y / belt) * 2.4) - foot(y, 0.11)
  // Three folds run along it: one low, one at the shoulder, both climbing toward the back.
  const low = (x) => 0.2 + 0.05 * (x + 0.6)
  const high = (x) => 0.545 + 0.045 * (x + 0.6)
  const front = (x, y) => {
    const [y1, y2] = [low(x), high(x)]
    let z = -0.05 * (x + 0.04) ** 2 * 2.2
    if (y < y1) z += -0.062 * ((y1 - y) / y1) ** 1.35
    else if (y < y2) z += 0.034 * Math.sin(((y - y1) / (y2 - y1)) * Math.PI * 0.82)
    else z += 0.034 * Math.sin(Math.PI * 0.82) - 0.3 * (y - y2) - 0.12 * (y - y2) ** 2
    return z
  }
  const across = lines(0, 1, by(9, 18, 34))
  // Rows are counted 0 to 1 below the low fold, 1 to 2 up to the shoulder, 2 to 3 to the belt.
  const at = (s, r) => {
    const x0 = lerp(DOOR.left, DOOR.right, s)
    const y = r < 1 ? r * low(x0) : r < 2 ? lerp(low(x0), high(x0), r - 1) : lerp(high(x0), belt, r - 2)
    const x = lerp(left(y), right(y), s)
    return [x, y, front(x, y)]
  }
  const rows = care ? [...lines(0, 0.3, by(0, 4, 7)), ...lines(0.35, 3, by(0, 20, 34), [1, 2], 0.024)] : lines(0, 3, 9, [1, 2], 0.03)
  b.add(sheet(at, across, rows), STEEL)
  if (care) {
    // The opening its handle will go in, and the lock's: cut through, with the edge drawn round.
    const [x, y] = [0.4, high(0.4) + 0.075]
    const [sx, sy] = [front(x + 0.05, y) - front(x - 0.05, y), front(x, y + 0.02) - front(x, y - 0.02)].map((rise, i) => rise / [0.1, 0.04][i])
    b.group({ at: [x, y, front(x, y)], turn: [Math.atan(sy / Math.hypot(sx, 1)), -Math.atan(sx), 0] }, () => {
      const slot = Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return [Math.cos(a) * 0.017 + Math.sign(Math.cos(a)) * 0.058, Math.sin(a) * 0.017] })
      const hole = { turn: [Math.PI / 2, 0, 0], color: "#050607", rough: 0.9 }
      b.extrude(slot, 0.0015, hole)
      b.tube(slot.map(([u, v]) => [u, v, 0.001]), 0.0035, { closed: true, sides: by(0, 5, 8), steps: by(0, 40, 64), ...HEM })
      b.round(0.011, 0.0015, { ...hole, at: [0.108, 0, 0], sides: 20 })
      b.lathe([[0.011, 0], [0.0145, 0.0015], [0.0145, 0], [0.011, 0]], { at: [0.108, 0, 0], turn: hole.turn, sides: 20, ...HEM })
    })
  }
  const many = by(8, 20, 40)
  b.add(hem((s) => at(s, 0), () => [0, -1, 0], many), HEM)
  b.add(hem((s) => at(0, s * 3), () => [-1, 0, 0], many), HEM)
  b.add(hem((s) => at(1, s * 3), () => [1, 0, 0], many), HEM)
  b.add(hem((s) => at(s, 3), () => [0, 1, 0], many), HEM)

  // The frame of the window: up the raked pillar, along under the roof, and down the back.
  const outer = new THREE.CatmullRomCurve3([[left(belt), belt], [-0.47, 0.86], [-0.33, 1.015], [-0.15, 1.15], [0.06, 1.215], [0.28, DOOR.top], [0.46, 1.215], [0.545, 1.1], [0.59, 0.92], [right(belt), belt]].map(([x, y]) => new THREE.Vector3(x, y, 0)))
  const inner = new THREE.CatmullRomCurve3([[left(belt) + 0.115, belt], [-0.365, 0.87], [-0.245, 0.995], [-0.09, 1.1], [0.09, 1.152], [0.27, 1.17], [0.405, 1.15], [0.462, 1.06], [0.494, 0.91], [right(belt) - 0.085, belt]].map(([x, y]) => new THREE.Vector3(x, y, 0)))
  const [from, to] = [new THREE.Vector3(), new THREE.Vector3()]
  const frame = (s, t) => {
    outer.getPoint(s, from)
    inner.getPoint(s, to)
    const x = lerp(from.x, to.x, t)
    const y = lerp(from.y, to.y, t)
    // A groove runs round it, where the seal will lie.
    return [x, y, front(Math.min(x, 0.3), Math.min(y, belt)) - 0.34 * (y - belt) - 0.007 * smooth(0.45, 0.75, t)]
  }
  const round = by(12, 36, 64)
  b.add(sheet((t, s) => frame(s, t), lines(0, 1, by(2, 8, 14)), lines(0, 1, round), 0.004), STEEL)
  const way = (s, sign) => { outer.getPoint(s, from); inner.getPoint(s, to); return [(from.x - to.x) * sign, (from.y - to.y) * sign, 0] }
  b.add(hem((s) => frame(s, 0), (s) => way(s, 1), round), HEM)
  b.add(hem((s) => frame(s, 1), (s) => way(s, -1), round, 0.03), HEM)
  return b.geometry()
}

// ---------------------------------------------------------------- the wing
export function wing(care = 2) {
  const b = createBuilder()
  const by = (...levels) => levels[care]
  const lift = 0.36 // its foot stands this far under the wheel's middle
  const arch = (s) => { const a = lerp(Math.PI * 1.04, -0.62, s); return [Math.cos(a) * 0.37 - 0.02, Math.sin(a) * 0.37] }
  const edge = new THREE.CatmullRomCurve3([[-0.62, -0.03], [-0.67, 0.12], [-0.655, 0.27], [-0.56, 0.4], [-0.36, 0.49], [-0.1, 0.55], [0.18, 0.6], [0.44, 0.64], [0.6, 0.63], [0.635, 0.5], [0.61, 0.26], [0.59, 0], [0.57, -0.2], [0.53, -0.35], [0.4, -0.355]].map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal")
  const out = new THREE.Vector3()
  const face = (x, y) => {
    const d = Math.max(0, Math.hypot(x + 0.02, y) - 0.37)
    const shoulder = 0.36 + 0.09 * x // the fold that runs on into the door's
    let z = -0.1 * Math.max(0, -x - 0.12) ** 1.6 * 2.4 - 0.012 * x
    z += 0.034 * Math.exp(-((d / 0.045) ** 2)) // the lip round the wheel
    z -= y > shoulder ? 0.5 * (y - shoulder) + 0.9 * (y - shoulder) ** 2 : 0.075 * (shoulder - y) ** 2
    return z
  }
  const at = (s, t) => {
    const [ax, ay] = arch(s)
    edge.getPoint(s, out)
    const [x, y] = [lerp(ax, out.x, t), lerp(ay, out.y, t)]
    return [x, y + lift, face(x, y)]
  }
  const round = by(12, 44, 84)
  b.add(sheet((t, s) => at(s, t), care ? [...lines(0, 0.4, by(0, 7, 12)), ...lines(0.44, 1, by(0, 8, 16))] : lines(0, 1, 7), lines(0, 1, by(20, round, round)), 0.004), STEEL)
  const way = (s, sign) => { const [x0, y0] = at(s, 0); const [x1, y1] = at(s, 1); return [(x1 - x0) * sign, (y1 - y0) * sign, 0] }
  b.add(hem((s) => at(s, 0), (s) => way(s, -1), round, 0.024), HEM)
  b.add(hem((s) => at(s, 1), (s) => way(s, 1), round), HEM)
  b.add(hem((t) => at(0, t), () => [0, -1, 0], care ? 14 : 4), HEM)
  b.add(hem((t) => at(1, t), () => [-0.3, -1, 0], care ? 14 : 4), HEM)
  return b.geometry()
}
