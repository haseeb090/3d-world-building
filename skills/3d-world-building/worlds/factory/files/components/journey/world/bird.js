// The one that is up before the shift: a pigeon on the guard rail, which has the hall to itself while it
// is dark, looks about, and goes up to the trusses when the lamps come on. Its parts are drawn with the
// line's panels (Line.js), so it costs no draw of its own. Made facing +x. Metres. Plain three.js.
import * as THREE from "three"
import { createBuilder } from "./build.js"

const TAU = Math.PI * 2
const PLUME = { rough: 0.55, sheen: 0.4 }
// (Paler than most of its kind: it is seen in the dark.)
const [WHITE, PALE, SLATE, DARK] = ["#e6e9e8", "#c3cbd0", "#74828e", "#20272e"]
const NECK = [0.078, 0.2, 0] // where its head turns
const SHOULDER = [0.045, 0.018, 0.034]
const INNER = 0.12 // how long the wing is as far as its wrist

// A body through rings of [x, y, half as wide, half as high], each square to the way the body runs.
const hull = (b, rings, options) => b.skin(rings.map(([x, y, wide, high], i) => {
  const [from, to] = [rings[Math.max(0, i - 1)], rings[Math.min(rings.length - 1, i + 1)]]
  const long = Math.hypot(to[0] - from[0], to[1] - from[1])
  return Array.from({ length: 14 }, (_, k) => {
    const up = Math.sin((k / 14) * TAU) * high
    return [x - ((to[1] - from[1]) / long) * up, y + ((to[0] - from[0]) / long) * up, Math.cos((k / 14) * TAU) * wide]
  })
}), { closed: true, caps: true, fine: [3, 1], ...PLUME, ...options })
const skull = [[-0.018, 0.01, 0.004, 0.004], [-0.012, 0.011, 0.014, 0.015], [0, 0.012, 0.0205, 0.0215], [0.012, 0.012, 0.0185, 0.019], [0.022, 0.01, 0.011, 0.011], [0.027, 0.0085, 0.006, 0.0065], [0.036, 0.006, 0.0035, 0.0035], [0.045, 0.002, 0.0008, 0.0008]]
const face = (b, [x, y]) => {
  b.group({ at: [x, y, 0] }, () => {
    hull(b, skull, { paint: (at) => (at > 0.026 ? "#2a2b2c" : SLATE) })
    for (const side of [-1, 1]) b.ball(0.0036, { at: [0.012, 0.0125, side * 0.0165], color: "#d8780c", rough: 0.2 })
  })
}

// Its parts: standing (with its wings folded), its head, and flying: the body, and each wing in two.
export function birdParts() {
  const made = {}
  const part = (name, make) => { const b = createBuilder(); make(b); made[name] = b.geometry() }
  part("standing", (b) => {
    const breast = (x, y) => (x < -0.165 ? DARK : y > 0.15 ? "#5d7a72" : PALE)
    hull(b, [[-0.2, 0.052, 0.03, 0.004], [-0.15, 0.062, 0.028, 0.007], [-0.1, 0.078, 0.036, 0.026], [-0.055, 0.093, 0.05, 0.043], [-0.01, 0.108, 0.056, 0.052], [0.03, 0.128, 0.052, 0.051], [0.058, 0.153, 0.04, 0.04], [0.072, 0.178, 0.028, 0.029], [0.078, 0.198, 0.0225, 0.023], [0.08, 0.208, 0.02, 0.02]], { paint: breast })
    // Two dark bars lie across each folded wing, and its long feathers are dark.
    const wing = (x, y) => { const at = x + (y - 0.1) * 0.7; return x < -0.135 || (y < 0.128 && ((at > -0.09 && at < -0.07) || (at > -0.05 && at < -0.035))) ? DARK : WHITE }
    for (const side of [-1, 1]) {
      b.skin([
        [0.05, [0.162, 0.018], [0.142, 0.044], [0.116, 0.042]], [0.01, [0.164, 0.016], [0.13, 0.062], [0.084, 0.053]], [-0.05, [0.141, 0.013], [0.111, 0.057], [0.069, 0.044]],
        [-0.11, [0.108, 0.01], [0.09, 0.039], [0.064, 0.031]], [-0.165, [0.077, 0.006], [0.071, 0.02], [0.06, 0.018]], [-0.186, [0.068, 0.006], [0.065, 0.012], [0.06, 0.012]],
      ].map(([x, ...points]) => points.map(([y, z]) => [x, y, z * side])), { thick: 0.003 * side, fine: [5, 5], paint: wing, ...PLUME })
      const leg = { color: "#7a2f1c", rough: 0.5 }
      b.tube([[-0.008, 0.07, side * 0.021], [0.004, 0.034, side * 0.022], [0, 0.003, side * 0.023]], 0.0032, { sides: 6, steps: 6, ...leg })
      for (const way of [-0.45, 0, 0.45, Math.PI]) b.tube([[0, 0.003, side * 0.023], [Math.cos(way) * 0.03, 0.0025, side * 0.023 + Math.sin(way) * 0.03]], 0.0022, { sides: 5, steps: 2, ...leg })
    }
  })
  part("head", (b) => face(b, [0, 0]))
  part("flying", (b) => {
    hull(b, [[-0.2, 0, 0.062, 0.003], [-0.17, 0.002, 0.055, 0.004], [-0.13, 0.004, 0.036, 0.008], [-0.09, 0.004, 0.034, 0.026], [-0.04, 0, 0.046, 0.042], [0.01, -0.002, 0.052, 0.048], [0.055, 0.002, 0.044, 0.042], [0.09, 0.012, 0.03, 0.03], [0.115, 0.02, 0.023, 0.024], [0.128, 0.022, 0.02, 0.02]], { paint: (x) => (x < -0.165 ? DARK : x > 0.07 ? "#5d7a72" : PALE) })
    face(b, [0.128, 0.012])
  })
  // A wing is a thin sheet a little arched: [how far out, its front edge, its back edge] in rows.
  const sheet = (b, side, rows, paint) => b.skin(rows.map(([out, front, back]) => [0, 0.3, 0.65, 1].map((share, i) => [front + (back - front) * share, [0, 0.009, 0.006, -0.002][i], side * out])), { thick: 0.0025 * side, fine: [3, 3], paint, ...PLUME })
  for (const [name, side] of [["Left", -1], ["Right", 1]]) {
    part(`inner${name}`, (b) => sheet(b, side, [[-0.012, 0.03, -0.085], [0.06, 0.042, -0.09], [INNER, 0.05, -0.085]], (x) => (x < -0.066 || (x > -0.045 && x < -0.03) ? DARK : WHITE)))
    part(`outer${name}`, (b) => sheet(b, side, [[-0.004, 0.05, -0.085], [0.06, 0.045, -0.085], [0.125, 0.015, -0.075], [0.18, -0.035, -0.07]], (x, _, z) => (x < -0.02 - Math.abs(z) * 0.1 ? DARK : WHITE)))
  }
  return made
}

// The way it goes, from the rail to the foot of a truss far down the hall.
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }
const LOOKS = [0.2, 1.15, -0.35, 0.5, -1.0, 0.75] // where it turns its head, one after another
const [SECONDS, STANDS] = [4.8, 0.32] // how long the flight takes, and how it stands on the rail

// Sets its parts for this moment. `put(name, matrix)` draws one there, or hides it (null).
export function createBird(from, to) {
  const way = new THREE.CatmullRomCurve3([from, [from[0] + 0.35, from[1] + 0.55, from[2] - 0.7], [from[0], from[1] + 1.7, from[2] - 2.7], [from[0] - 1.3, from[1] + 3.6, from[2] - 8], [to[0] - 0.1, to[1] - 1.5, to[2] + 4.2], [to[0], to[1] + 0.22, to[2] + 0.7], to].map((at) => new THREE.Vector3(...at)))
  const [m, turned, body, wing, at, ahead, up, across] = [...Array.from({ length: 4 }, () => new THREE.Matrix4()), ...Array.from({ length: 4 }, () => new THREE.Vector3())]
  let gone = 0
  return (put, { lit, clock, gap, still }) => {
    const heading = lit ? 1 : -1
    gone = still ? (lit ? 1 : 0) : Math.min(1, Math.max(0, gone + (heading * gap) / SECONDS))
    const flying = gone > 0 && gone < 1
    if (!flying) {
      body.makeRotationY(gone ? -0.5 : STANDS).setPosition(...(gone ? to : from))
      const turn = clock / 1.9
      const [last, next] = [0, 1].map((step) => LOOKS[(Math.floor(turn) + step) % LOOKS.length])
      put("standing", body)
      put("head", m.copy(body).multiply(turned.makeTranslation(...NECK)).multiply(turned.makeRotationY(still ? LOOKS[0] : last + (next - last) * smooth(((turn % 1) - 0.9) / 0.1))))
    }
    const run = smooth(gone)
    way.getPointAt(run, at)
    way.getTangentAt(run, ahead).multiplyScalar(heading)
    // It beats hard to get up, less once it is on its way, and spreads its wings to land.
    const beat = clock * 38
    const strong = 1 - 0.45 * smooth((gone - 0.15) / 0.4)
    ahead.y += 0.5 * (1 - smooth(gone * 5)) + 0.5 * smooth((gone - 0.9) * 10)
    ahead.normalize()
    across.crossVectors(ahead, up.set(0, 1, 0)).normalize()
    body.makeBasis(ahead, up.crossVectors(across, ahead), across).setPosition(at)
    put("flying", flying ? body : null)
    for (const [name, side] of [["Left", -1], ["Right", 1]]) {
      const [near, far] = [0.22 + Math.sin(beat) * 0.95 * strong, -0.12 + Math.sin(beat - 1.0) * 0.6 * strong]
      wing.copy(body).multiply(turned.makeTranslation(SHOULDER[0], SHOULDER[1], side * SHOULDER[2])).multiply(turned.makeRotationX(-side * near))
      put(`inner${name}`, flying ? wing : null)
      put(`outer${name}`, flying ? wing.multiply(turned.makeTranslation(0, 0, side * INNER)).multiply(turned.makeRotationX(-side * far)) : null)
    }
    if (flying) for (const name of ["standing", "head"]) put(name, null)
  }
}
