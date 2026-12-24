// The seven kinds, built petal by petal (plant.js). Each is a whole stem in centimetres: the point
// where a hand would hold it is its origin, its head `rise` above that, its stalk running on below to
// where it is cut (the shop hides what stands in a bucket, and petal.js cuts it at the water's floor).
//
//   make(kind, variant)   the geometry, in the scene's measure
//   KINDS[kind]           how high its head stands, how wide it is, how many ways it is made
import { seeded } from "../world/build.js"
import { along, blend, clamp, createPlant, hex, mix, outline, smooth } from "./plant.js"

const { PI, sin, cos, abs } = Math
const TAU = PI * 2
const GOLD = PI * (3 - Math.sqrt(5))
const BELOW = 31 // cm of stalk under the hand

// What each colour is: no pink and no peach, so orange is a true orange and white leans to green.
const C = {
  white: hex("#fbfbf6"), cream: hex("#f1efd6"), greenish: hex("#cddb96"), eye: hex("#7f9a35"),
  yellow: hex("#f7c912"), lemon: hex("#fbe04a"), amber: hex("#ee9f08"), lime: hex("#b4bf3f"),
  blue: hex("#3a68dc"), sky: hex("#86b0f6"), deep: hex("#2447b8"), teal: hex("#3f86a8"),
  orange: hex("#f8980e"), flame: hex("#f27e06"), gold: hex("#fdc826"),
  stalk: hex("#789c45"), pale: hex("#9db563"), leaf: hex("#55873a"), leafdeep: hex("#386a31"), tulipleaf: hex("#64966b"),
  gum: hex("#86ab9c"), gumback: hex("#abc6b8"), gumedge: hex("#668a70"), twig: hex("#8b8560"),
  fern: hex("#4c7f3a"), fernlight: hex("#7fa552"), rachis: hex("#808844"),
}
const flat = (tint) => () => tint
const vary = (random, tint, by) => {
  const lift = 1 + (random() - 0.5) * by
  return tint.map((value) => value * lift)
}

// ---------------------------------------------------------------- stalks and small leaves
// The stalk, from the cut to the head, and the frame its head stands in. `bend` is how far (cm) the head
// is carried off to one side, `nod` how far (radians) it hangs over.
function stalk(b, { rise, bend = 0, nod = 0, thick, tint, top = tint, sides = 6 }) {
  const at = (y) => bend * smooth(0, 1, clamp(y / rise)) * clamp(y / rise)
  const points = [-BELOW, -BELOW * 0.5, 0, rise * 0.33, rise * 0.66, rise * 0.88, rise].map((y) => [at(y), y, 0])
  b.stalk(points, (u) => thick * mix(1.12, 0.86, u), { sides, steps: 14, tint: (u) => blend(tint, top, smooth(0.6, 1, u)) })
  const lean = Math.atan2(at(rise) - at(rise * 0.88), rise * 0.12)
  return { at: [at(rise), rise, 0], turn: [0, 0, -lean - nod], along: (y) => [at(y), y, 0] }
}

// A long leaf that goes out toward `turn` (radians about the stem): `path` is its spine from foot to tip,
// as [out, up], `wide(u)` its half width; it is folded a little up its middle.
function blade(b, { at = [0, 0, 0], turn = 0, path, wide, tint, fold = 0.35, skin = "leaf", through = 0.35, rough = 0.5, cells = [10, 4], wave = 0, seed = 0, twist = 0 }) {
  const [c, s] = [cos(turn), sin(turn)]
  const [outs, ups] = [path.map((point) => point[0]), path.map((point) => point[1])]
  b.sheet(cells, (u, v) => {
    const [out, up] = [along(outs, u), along(ups, u)]
    const [ahead, back] = [Math.min(1, u + 0.02), Math.max(0, u - 0.02)]
    const [dx, dy] = [along(outs, ahead) - along(outs, back), along(ups, ahead) - along(ups, back)]
    const long = Math.hypot(dx, dy) || 1
    const w = wide(u) * v
    const lean = twist * u
    // Across the leaf, and up off its face.
    const across = w * cos(lean)
    const lift = w * sin(lean) + abs(w) * fold + wave * sin(u * 8 + seed) * v * wide(u)
    const reach = out - (dy / long) * lift
    return [at[0] + c * reach - s * across, at[1] + up + (dx / long) * lift, at[2] + s * reach + c * across]
  }, { skin, through, rough, tint, rim: 0.4 })
}

// A leaf cut into fingers, as a buttercup's is, on a stalk of its own.
function cutLeaf(b, random, { at, turn, long = 5, fingers = 7, tint = C.leaf }) {
  b.group({ at, turn }, () => {
    b.stalk([[0, 0, 0], [long * 0.2, long * 0.12, 0], [long * 0.42, long * 0.16, 0]], () => 0.07, { sides: 4, steps: 3, tint: flat(C.stalk) })
    for (let i = 0; i < fingers; i++) {
      const lean = ((i + 0.5) / fingers - 0.5) * 2.7
      const far = long * (0.66 - 0.13 * abs(lean)) * mix(0.85, 1.15, random())
      const own = vary(random, tint, 0.25)
      const droop = mix(0.1, 0.26, random())
      blade(b, {
        at: [long * 0.4, long * 0.155, 0], turn: lean, path: [[0, 0], [far * 0.35, far * 0.07], [far * 0.72, far * 0.02], [far, -far * droop]],
        wide: (u) => far * 0.15 * along([0.3, 0.72, 1, 0.92, 0.55, 0.06], u), tint: (u) => blend(own, C.fernlight, u * 0.3), cells: [6, 2], fold: 0.4, through: 0.4,
      })
    }
  })
}

// ---------------------------------------------------------------- white ranunculus
// Rings of thin cupped petals, one inside the other: the inner ones close over the heart, the outer ones
// open, and it is the sixty fine edges that say what it is.
const CUP = outline([0.34, 0.72, 0.94, 1, 0.97, 0.9], 0.26, 3)
function ranunculus(b, random, wide) {
  const RINGS = wide > 0.6 ? 14 : 12
  // The open ones are the ones looked at from close to: cells enough that no edge of theirs is a row of straights.
  const [near, far] = wide > 0.6 ? [7, 9] : [4, 6]
  for (let ring = 0; ring < RINGS; ring++) {
    const f = ring / (RINGS - 1)
    const rim = mix(0.2, mix(2.5, 3.55, wide), f ** 0.98)
    const sweep = mix(2.66, mix(1.95, 1.5, wide), f ** 1.35)
    const size = rim / sin(sweep)
    const top = mix(3.5, mix(2.9, 1.75, wide), f ** 1.6) + 0.45 * sin(PI * f)
    const count = 3 + Math.round(f * 4.4)
    const half = (PI / count) * 1.7
    const open = f > 0.78 ? ((f - 0.78) / 0.22) * wide : 0
    for (let i = 0; i < count; i++) {
      const round = (i / count) * TAU + ring * GOLD + (random() - 0.5) * 0.25
      const [own, up, tip, slip, seed] = [mix(0.97, 1.03, random()), mix(0.95, 1.05, random()), sweep * mix(0.95, 1.05, random()), (random() - 0.5) * 0.1, random() * TAU]
      const flare = open * mix(0.1, 0.75, random())
      const shade = vary(random, C.white, 0.04)
      const heart = (1 - f) ** 2.6
      b.sheet(f < 0.3 ? [5, near] : [6, far], (u, v) => {
        const [s, w] = CUP(u, v)
        const a = s * tip
        const ruffle = 0.045 * f * s ** 3 * (sin(v * 4.4 + seed) + 0.5 * sin(v * 7.6 + seed * 2))
        // Each leans over the next, so that they lie like the blades of a fan and never cross.
        const r = 0.24 + 0.55 * f + size * own * sin(a) * (1 + 0.045 * v) + 0.1 * v * f + ruffle + flare * s ** 5
        const y = -0.62 * f + ((top * up + 0.62 * f) * (1 - cos(a))) / (1 - cos(tip)) - flare * 0.5 * s ** 6 + ruffle * 0.7
        const turn = round + w * half + slip * s
        return [r * cos(turn), y, r * sin(turn)]
      }, {
        skin: "ranunculus", through: 0.6, rough: 0.6, rim: 0.4,
        tint: (u) => blend(blend(shade, C.greenish, heart * 0.8 + 0.02), C.greenish, 0.5 * (1 - smooth(0, 0.45, u))),
      })
    }
  }
  b.group({ at: [0, 1.9, 0] }, () => b.ball([0.4, 0.95], { tint: flat(C.eye), rough: 0.8 }))
  // The green under it.
  b.group({ at: [0, -0.45, 0] }, () => b.ball([0.95, 0.34], { sides: 9, rings: 4, tint: flat(C.stalk) }))
  for (let i = 0; i < 5; i++) blade(b, { at: [0, -0.62, 0], turn: (i / 5) * TAU + 0.4, path: [[0.3, 0], [1.2, 0.05], [1.9, 0.3], [2.4, -0.1]], wide: (u) => 0.55 * along([0.6, 1, 0.85, 0.1], u), tint: flat(C.pale), cells: [5, 2] })
}

// ---------------------------------------------------------------- yellow tulip
// Six waxy petals, three inside three, each a tall cup with a rib up its back and a pointed tip.
function tulip(b, random, wide) {
  for (const inner of [1, 0]) {
    for (let i = 0; i < 3; i++) {
      const round = (i / 3) * TAU + inner * (PI / 3) + (random() - 0.5) * 0.14
      const by = inner ? 0.9 : 1
      const tall = mix(6.3, 6.9, random()) * (inner ? 1 : 0.985)
      const [seed, loose] = [random() * TAU, (random() - 0.35) * 0.3]
      const out = [0.32, 1.5, 2.28, mix(2.32, 2.62, wide), mix(1.95, 2.85, wide), mix(1.25, 2.95, wide) + loose].map((r) => r * by)
      const up = [0, 0.1, 0.32, 0.56, 0.79, 1].map((y) => y * tall)
      const own = vary(random, inner ? C.yellow : blend(C.yellow, C.lemon, 0.3), 0.08)
      b.sheet([13, 10], (u, v) => {
        // The tip is a rounded point; toward it the rows draw up into an arch.
        const s = u * (1 - 0.16 * abs(v) ** 1.6)
        const r = along(out, s)
        const y = along(up, s)
        const half = 2.55 * Math.pow(sin(PI * clamp(0.045 + 0.955 * s ** 0.74)), 0.62) + 0.05
        const turn = (v * half) / (Math.max(r, 1.2) * 1.02)
        const rib = 0.1 * Math.exp(-((v / 0.11) ** 2)) * (1 - 0.7 * s)
        const edge = 0.1 * s * s * sin(v * 3.3 + seed) * abs(v)
        const reach = r + rib + edge + (inner ? 0 : 0.07) - 0.16 * abs(v) ** 3 * (1 - s)
        return [reach * cos(round + turn), y, reach * sin(round + turn)]
      }, {
        skin: "tulip", through: 0.55, rough: 0.4, rim: 0.4,
        tint: (u, v) => blend(blend(blend(own, C.amber, 0.12 * (1 - u) * (1 - abs(v))), C.lime, 0.75 * (1 - smooth(0.02, 0.24, u))), C.lemon, 0.7 * smooth(0.5, 1, Math.max(abs(v), u * 0.9))),
      })
    }
  }
  // The green club in the middle, and what stands round it.
  b.stalk([[0, 0, 0], [0, 1.2, 0], [0, 2.3, 0]], (u) => mix(0.34, 0.42, u), { tint: flat(C.pale), steps: 4 })
  for (let i = 0; i < 6; i++) {
    const turn = (i / 6) * TAU
    b.stalk([[0.4 * cos(turn), 0.2, 0.4 * sin(turn)], [0.75 * cos(turn), 1.2, 0.75 * sin(turn)], [0.8 * cos(turn), 2.4, 0.8 * sin(turn)]], (u) => (u > 0.45 ? 0.15 : 0.07), { sides: 4, steps: 4, tint: (u) => (u > 0.45 ? C.amber : C.lemon) })
  }
}

// ---------------------------------------------------------------- blue delphinium
// One floret: five round petals, five smaller within, and a white tuft at the heart.
const SEPAL = outline([0.3, 0.76, 1, 1.02, 0.9], 0.44, 2.4)
function floret(b, random, size, tone) {
  const tilt = random() * TAU
  const blue = blend(blend(C.blue, C.sky, tone), C.deep, random() * 0.2)
  for (const inner of [0, 1]) {
    const by = inner ? 0.62 : 1
    for (let i = 0; i < 5; i++) {
      const turn = (i / 5) * TAU + tilt + inner * (PI / 5) + (random() - 0.5) * 0.14
      const [c, s] = [cos(turn), sin(turn)]
      const [lift, cup, seed] = [mix(0.1, 0.34, random()) + inner * 0.34, mix(0.12, 0.3, random()), random() * TAU]
      b.sheet(inner ? [3, 2] : [4, 4], (u, v) => {
        const [far, side] = SEPAL(u, v)
        const reach = (0.14 + 2.0 * far) * size * by
        const over = side * 1.02 * size * by
        const up = size * (lift * far * far * 1.3 + cup * v * v * sin(PI * u) + 0.09 * sin(v * 3.4 + seed) * u * u + inner * 0.16)
        return [c * reach - s * over, up, s * reach + c * over]
      }, { skin: "delphinium", through: 0.5, rough: 0.52, rim: 0.7, tint: (u) => blend(blend(blue, C.sky, 0.5 * smooth(0.5, 0, u)), C.sky, inner * 0.3) })
    }
  }
  // The bee, as growers call it: a small white tuft in the middle.
  b.group({ at: [0, 0.3 * size, 0] }, () => b.ball([0.3 * size, 0.44 * size], { sides: 5, rings: 3, skin: "ranunculus", through: 0.3, tint: (up) => blend(C.greenish, C.white, up) }))
  for (let i = 0; i < 5; i++) {
    const turn = (i / 5) * TAU + tilt + random() * 0.4
    const [c, s, far] = [cos(turn), sin(turn), size * mix(0.5, 0.72, random())]
    b.sheet([2, 2], (u, v) => {
      const out = 0.12 * size + far * u * (1 - 0.25 * v * v)
      const side = v * 0.24 * size * along([0.6, 1, 0.9, 0.5], u)
      return [c * out - s * side, (0.2 + 0.75 * sin(u * 2.1)) * size * 0.75, s * out + c * side]
    }, { skin: "ranunculus", through: 0.4, tint: (u) => blend(C.cream, C.white, u) })
  }
}
function delphinium(b, random, wide) {
  const COUNT = wide > 0.5 ? 30 : 24
  const tall = wide > 0.5 ? 22 : 18
  b.stalk([[0, -0.5, 0], [0.1, tall * 0.5, 0.1], [0, tall + 3.5, 0]], (u) => mix(0.3, 0.1, u), { tint: flat(blend(C.stalk, C.teal, 0.25)), steps: 8, sides: 5 })
  for (let i = 0; i < COUNT; i++) {
    const f = i / (COUNT - 1)
    const turn = i * GOLD + (random() - 0.5) * 0.25
    const up = tall * f ** 0.94 + (random() - 0.5) * 0.5
    const size = mix(1.08, 0.56, f ** 1.5) * mix(0.93, 1.07, random())
    const out = mix(2.0, 0.75, f ** 1.3)
    const [c, s] = [cos(turn), sin(turn)]
    const at = [c * out, up + 0.55, s * out]
    b.stalk([[0, up - 0.5, 0], [c * out * 0.55, up - 0.1, s * out * 0.55], [at[0] - c * 0.1, at[1] - 0.05, at[2] - s * 0.1]], () => 0.09, { sides: 3, steps: 2, tint: flat(C.stalk) })
    b.group({ at, to: [c, mix(0.22, 0.5, f) + (random() - 0.5) * 0.2, s] }, () => floret(b, random, size, mix(0.12, 0.5, random()) * (1 - f * 0.4)))
  }
  // What has still to open, up at the tip.
  for (let i = 0; i < 13; i++) {
    const f = i / 12
    const turn = (COUNT + i) * GOLD
    const up = tall + 0.35 + 3.4 * f
    const out = mix(0.85, 0.12, f)
    const size = mix(0.5, 0.2, f)
    b.group({ at: [cos(turn) * out, up, sin(turn) * out], to: [cos(turn), 1.1 + f, sin(turn)] }, () => b.ball([size * 0.72, size], { sides: 5, rings: 4, skin: "delphinium", tint: (u) => blend(blend(C.blue, C.pale, f * 0.8), C.pale, 0.6 * (1 - u)) }))
  }
}

// ---------------------------------------------------------------- white daisy, yellow heart
const RAY = outline([0.5, 0.82, 0.97, 1, 0.92], 0.17, 2.6)
function daisyHead(b, random, size, droop) {
  const RAYS = 12
  for (const under of [1, 0]) {
    for (let i = 0; i < RAYS; i++) {
      const turn = ((i + under * 0.5) / RAYS) * TAU + (random() - 0.5) * 0.12
      const [c, s] = [cos(turn), sin(turn)]
      const far = size * mix(2.15, 2.5, random()) * (under ? 1.02 : 0.96)
      const [fall, twist, wide] = [droop * mix(0.5, 1.6, random()) + under * 0.1, (random() - 0.5) * 0.5, size * mix(0.44, 0.52, random())]
      const own = vary(random, C.white, 0.04)
      b.sheet([5, 4], (u, v) => {
        const [along1, side] = RAY(u, v)
        const reach = size * 0.62 + far * along1 * (1 - 0.018 * cos(v * PI * 3) * u)
        const over = side * wide
        const up = size * (0.1 + 0.42 * u - (0.72 + fall) * u * u - 0.11 * (1 - v * v) * sin(PI * u) + twist * v * u * 0.3 - under * 0.07)
        return [c * reach - s * over, up, s * reach + c * over]
      }, { skin: "daisy", through: 0.5, rough: 0.6, rim: 0.6, tint: (u) => blend(own, C.greenish, 0.4 * (1 - smooth(0, 0.22, u))) })
    }
  }
  // The heart: small flowers packed in spirals, the middle ones still shut and greener.
  b.group({ at: [0, 0.02 * size, 0] }, () => {
    b.ball([0.92 * size, 0.5 * size], {
      sides: 18, rings: 10, rough: 0.8, through: 0.1, skin: "heart", above: true,
      shape: (up) => 1 - 0.16 * smooth(0.84, 1, up),
      tint: (up) => blend(blend(C.amber, C.yellow, smooth(0.5, 0.72, up)), C.lime, 0.5 * smooth(0.86, 1, up)),
    })
  })
  // The green cup it sits in.
  b.group({ at: [0, -0.14 * size, 0] }, () => b.ball([0.84 * size, 0.36 * size], { sides: 9, rings: 4, tint: flat(C.leaf) }))
}
function daisy(b, random, rise) {
  // A spray: one flower at the top and two on side stalks below it.
  daisyHead(b, random, 1, 0.1)
  for (const [turn, from, out, size] of [[0.5, 6.5, 4.1, 0.9], [3.4, 10.5, 4.6, 0.82]]) {
    const [c, s] = [cos(turn), sin(turn)]
    const at = [c * out, -from + mix(5.6, 7.4, random()), s * out]
    b.stalk([[0, -from, 0], [c * out * 0.45, -from + 2.2, s * out * 0.45], [at[0] - c * 0.1, at[1] - 1.6, at[2] - s * 0.1], at], () => 0.13, { tint: flat(C.leaf), sides: 5, steps: 6 })
    b.group({ at, to: [c * 0.42, 1, s * 0.42] }, () => daisyHead(b, random, size, 0.16))
  }
  for (let i = 0; i < 5; i++) {
    const y = -3.5 - i * 2.1
    if (y < -rise + 3) break
    const long = mix(2.8, 4.4, random())
    blade(b, { at: [0, y, 0], turn: i * GOLD + 1, path: [[0, 0], [long * 0.45, long * 0.36], [long, long * 0.42]], wide: (u) => 0.5 * along([0.3, 0.8, 1, 0.8, 0.1], u) * (1 + 0.36 * cos(u * PI * 8)), tint: flat(C.leaf), cells: [16, 2] })
  }
}

// ---------------------------------------------------------------- orange poppy
// Four broad petals of crumpled tissue in a bowl, a ring of gold threads and a green barrel.
const TISSUE = outline([0.62, 0.8, 0.96, 1.02, 0.96], 0.26, 3)
function poppy(b, random, wide) {
  for (const [i, inner] of [[0, 0], [2, 0], [1, 1], [3, 1]]) {
    const round = (i / 4) * TAU + (random() - 0.5) * 0.25
    const [p, q, r2] = [random() * TAU, random() * TAU, random() * TAU]
    const far = (inner ? 4.2 : 4.7) * mix(0.95, 1.06, random())
    const lift = mix(3.8, 1.9, wide) * mix(0.9, 1.14, random())
    const half = mix(1.06, 1.2, random())
    const own = vary(random, C.orange, 0.1)
    b.sheet([14, 20], (u, v) => {
      const [s, w] = TISSUE(u, v)
      const turn = round + w * half
      // The creases it was folded in rise from its foot and part toward the rim, which waves.
      const warp = 0.9 * sin(s * 3.1 + p) + 0.5 * sin(v * 3 + q)
      const fold = ((1 - 2 * abs(sin(v * 4.6 + warp))) * 0.2 + (1 - 2 * abs(sin(s * 6.5 + v * 2.1 + q))) * 0.11) * (1 - 0.72 * s * s)
      const ruffle = smooth(0.5, 1, u) * (0.3 * sin(v * 5.2 + p) + 0.17 * sin(v * 8.8 + q) + 0.07 * sin(v * 14 + r2))
      const bowl = sin(s * mix(1.35, 1.6, wide))
      const reach = 0.3 + far * (0.12 * s + 0.88 * bowl * mix(0.84, 1, wide)) + (fold * 0.5 + ruffle * 0.4) * s
      const up = lift * (0.22 * s + 0.78 * s * s) + (fold + ruffle * 0.75) * s ** 0.8 * (0.5 + 0.5 * s) + inner * 0.16
      return [reach * cos(turn), up, reach * sin(turn)]
    }, {
      skin: "poppy", through: 0.72, rough: 0.55, rim: 0.4,
      tint: (u, v) => blend(blend(blend(own, C.flame, 0.35 * smooth(0.1, 0.5, u) * (1 - smooth(0.5, 0.95, u))), C.gold, 0.9 * (1 - smooth(0.03, 0.26, u))), C.gold, 0.16 * smooth(0.85, 1, Math.max(u, abs(v)))),
    })
  }
  b.stalk([[0, 0, 0], [0, 0.5, 0], [0, 1.15, 0]], (u) => mix(0.36, 0.56, u), { sides: 9, steps: 3, tint: flat(blend(C.pale, C.greenish, 0.4)) })
  b.group({ at: [0, 1.15, 0] }, () => b.ball([0.66, 0.16], { sides: 12, rings: 4, shape: (up, turn) => 1 + 0.12 * cos(turn * 6), tint: (up, turn) => blend(C.gold, C.eye, 0.5 + 0.5 * cos(turn * 6)) }))
  for (let i = 0; i < 44; i++) {
    const turn = i * GOLD
    const ring = (i % 3) / 2
    const out = mix(0.95, 1.75, ring) * mix(0.9, 1.1, random())
    const up = mix(1.4, 0.85, ring) + (random() - 0.5) * 0.3
    const [c, s] = [cos(turn), sin(turn)]
    b.stalk([[c * 0.35, 0.15, s * 0.35], [c * out * 0.7, up * 0.6, s * out * 0.7], [c * out, up, s * out]], () => 0.03, { sides: 3, steps: 2, tint: flat(C.lemon) })
    b.group({ at: [c * out, up, s * out], turn: [random() * 2, turn, 0] }, () => b.ball([0.11, 0.19], { sides: 4, rings: 2, tint: flat(random() < 0.5 ? C.gold : C.lemon) }))
  }
}

// ---------------------------------------------------------------- eucalyptus
// Round leaves in pairs along a twig, each pair across the last, grey-blue and powdery.
function eucalyptus(b, random, { rise, bend }) {
  const lean = (y) => bend * (Math.max(0, y) / rise) ** 2
  b.stalk([-BELOW, -10, 0, rise * 0.4, rise * 0.75, rise].map((y) => [lean(y), y, 0]), (u) => mix(0.27, 0.07, u), { sides: 5, steps: 14, skin: "twig", rough: 0.8, tint: (u) => blend(C.twig, C.gum, smooth(0.5, 1, u)) })
  const PAIRS = 15
  for (let pair = 0; pair < PAIRS; pair++) {
    const f = pair / (PAIRS - 1)
    const y = mix(3.5, rise, f ** 0.92)
    const size = mix(2.35, 0.9, f ** 1.25) * mix(0.9, 1.08, random())
    const turn = pair * (PI / 2) + (random() - 0.5) * 0.5
    for (const side of [0, 1]) {
      const round = turn + side * PI + (random() - 0.5) * 0.3
      const [c, s] = [cos(round), sin(round)]
      const up = mix(0.35, 1.1, f) + (random() - 0.5) * 0.35
      const [cup, wave, seed] = [mix(0.1, 0.34, random()), random() * 0.1, random() * TAU]
      const own = vary(random, blend(C.gum, C.gumback, random() * 0.5), 0.18)
      // The leaf's own frame: out along its stalk and across it.
      const long = Math.hypot(1, up)
      const out = [c / long, up / long, s / long]
      const over = [-s, 0, c]
      const face = [-out[1] * c, Math.hypot(out[0], out[2]), -out[1] * s]
      b.stalk([[lean(y), y, 0], [lean(y) + out[0] * 0.3, y + out[1] * 0.3, out[2] * 0.3], [lean(y) + out[0] * 0.55, y + out[1] * 0.55, out[2] * 0.55]], () => 0.07, { sides: 3, steps: 2, tint: flat(C.twig) })
      b.sheet([8, 4], (t, v) => {
        const u = (1 - cos(PI * t)) / 2 // evenly round its edge
        const reach = 0.5 + size * 2 * u
        const w = v * size * 1.08 * sin(PI * clamp(t, 0.03, 0.995))
        const h = cup * (w * w) / size + wave * size * sin(u * 5 + v * 3 + seed) - 0.12 * size * (u - 0.2) ** 2
        return [lean(y) + out[0] * reach + over[0] * w + face[0] * h, y + out[1] * reach + face[1] * h, out[2] * reach + over[2] * w + face[2] * h]
      }, { skin: "eucalyptus", through: 0.3, rough: 0.74, rim: 0, tint: (u, v) => blend(own, C.gumedge, 0.5 * smooth(0.8, 1, Math.max(abs(v), abs(2 * u - 1)))) })
    }
  }
}

// ---------------------------------------------------------------- fern
// One frond: a rib that arches over, and along it leaves in pairs, each cut nearly to its own rib.
function fern(b, random, { rise, bend }) {
  const FOOT = 5
  const spine = (u) => {
    const s = FOOT + (rise - FOOT) * u
    return [bend * u ** 2.1, s - bend * 0.42 * u ** 3, 0]
  }
  b.stalk([[0, -BELOW, 0], [0, -12, 0], [0, 0, 0], ...[0, 0.25, 0.5, 0.75, 1].map(spine)], (u) => mix(0.2, 0.05, u), { sides: 5, steps: 18, tint: flat(C.rachis) })
  const PAIRS = 27
  for (let pair = 0; pair < PAIRS; pair++) {
    const f = (pair + 0.5) / PAIRS
    const long = 7.6 * along([0.72, 1, 0.96, 0.8, 0.58, 0.33, 0.06], f) + 0.3
    const [x, y] = spine(f)
    const [x1, y1] = spine(Math.min(1, f + 0.02))
    const size = Math.hypot(x1 - x, y1 - y)
    const way = [(x1 - x) / size, (y1 - y) / size, 0]
    const up = [-way[1], way[0], 0] // the frond's face
    for (const side of [-1, 1]) {
      const slope = mix(0.18, 0.62, f) + (random() - 0.5) * 0.08
      const droop = mix(0.12, 0.26, random())
      const own = vary(random, blend(C.fern, C.fernlight, 0.15 + 0.5 * f * random()), 0.16)
      const lobes = Math.max(3, Math.round(long * 1.15))
      const half = 0.56 * Math.pow(long / 7.6, 0.6) + 0.1
      b.sheet([lobes * 3, 2], (u, v) => {
        const reach = long * u
        // Each lobe is round, and the cut between two goes nearly to the rib.
        const cut = Math.pow(abs(sin(u * lobes * PI)), 0.6)
        const w = v * half * along([0.62, 1, 0.98, 0.84, 0.58, 0.16], u) * (0.66 + 0.34 * cut)
        const a = reach * slope + w + 0.12 * reach * u // along the rib: it sweeps toward the tip
        const h = -droop * reach * u * 0.55 + abs(w) * 0.34
        const z = side * reach * (1 - 0.12 * u)
        return [x + way[0] * a + up[0] * h, y + way[1] * a + up[1] * h, z]
      }, { skin: "fern", through: 0.5, rough: 0.56, tint: (u) => blend(own, C.fernlight, 0.4 * u) })
    }
  }
}

// ---------------------------------------------------------------- the seven
// `rise`: cm from the hand to the head's foot. `middle`: to where the eye finds the head. `head`: how much
// room round it (cm) it wants for itself. `ways`: how many different ones are made. `blooms`: for each way,
// what is on the stem, as [its middle from the stem's own line, how far up, and across; how wide it reaches, and
// how high to either side of its middle], cm, measured off the finished flowers.
export const KINDS = {
  ranunculus: { rise: 21, middle: 22.5, head: 3.3, ways: 3, blooms: [[[0.9, 21.9, 0, 4.2, 2.3]], [[-0.5, 22, 0, 3.8, 2.2]], [[1.5, 21.9, 0, 3.1, 2]]] },
  tulip: { rise: 19, middle: 22.5, head: 2.6, ways: 3, blooms: [[[1.4, 21.7, 0, 2.5, 3.6]], [[-2.8, 21.6, 0, 2.3, 3.5]], [[2.5, 21.9, 0, 3, 3.8]]] },
  delphinium: {
    rise: 13, middle: 22, head: 3.1, ways: 2,
    blooms: [[[0.5, 16.9, 0, 2.9, 2.8], [1, 22.4, 0, 2.6, 2.7], [1.2, 28.1, 0, 2.2, 2.8], [1.6, 34, 0, 1.6, 4]], [[-1.2, 16.8, 0, 2.9, 2.6], [-1.4, 22, 0, 2.5, 2.5], [-1.9, 26.8, 0, 2, 2.2], [-2.2, 31.1, 0, 1.4, 3.3]]],
  },
  daisy: { rise: 23, middle: 22, head: 4.6, ways: 2, blooms: [[[0.7, 23.1, 0, 2.8, 0.9], [4.3, 23, 1.9, 2.5, 1.1], [-4.2, 19.3, -1.1, 2.4, 0.9]], [[-1.2, 23, 0, 2.8, 0.9], [2.3, 22.7, 1.9, 2.5, 1.1], [-5.4, 18.8, -1.1, 2.4, 1]]] },
  poppy: { rise: 23, middle: 24, head: 4.2, ways: 3, blooms: [[[1.8, 23.9, 0, 4.8, 1.8]], [[-2.2, 23.8, 0, 4.8, 1.8]], [[0.8, 24, 0, 3.9, 1.9]]] },
  eucalyptus: { rise: 27, middle: 20, head: 3, ways: 2 },
  fern: { rise: 30, middle: 20, head: 3, ways: 2 },
}

// One petal that has come off: white, to be tinted as its kind is (TINTS).
export const TINTS = { ranunculus: "#fbfbf6", tulip: "#f7c912", poppy: "#f8980e", daisy: "#fbfbf6", delphinium: "#3a68dc" }
export function loosePetal() {
  const b = createPlant()
  b.sheet([10, 8], (u, v) => {
    const [s, w] = CUP(u, v)
    return [(s - 0.5) * 2.9, 0.1 + 0.5 * (s - 0.5) ** 2 + 0.42 * w * w + 0.05 * sin(v * 5 + u * 3), w * 1.3]
  }, { skin: "ranunculus", through: 0.6, rough: 0.6, rim: 0.7, tint: () => [0.97, 0.97, 0.93] })
  return b.done()
}

const MAKERS = {
  ranunculus(b, random, way) {
    const { rise } = KINDS.ranunculus
    const wide = [1, 0.72, 0.3][way]
    const top = stalk(b, { rise, bend: [0.8, -0.6, 1.4][way], nod: [0.05, 0.16, 0.02][way], thick: 0.2, tint: C.stalk, top: C.pale })
    b.group({ at: top.at, turn: top.turn, scale: [1, 0.95, 0.86][way] }, () => ranunculus(b, random, wide))
    cutLeaf(b, random, { at: top.along(rise * 0.56), turn: [0, 0.6 + way * 2, 0.5], long: 5.2 })
    if (way !== 2) cutLeaf(b, random, { at: top.along(rise * 0.72), turn: [0, 3.4 + way, 0.75], long: 4.2, fingers: 5 })
  },
  tulip(b, random, way) {
    const { rise } = KINDS.tulip
    const top = stalk(b, { rise, bend: [1.2, -2.6, 2.0][way], nod: [0, 0.1, 0.05][way], thick: 0.3, tint: blend(C.tulipleaf, C.stalk, 0.5), top: C.pale })
    b.group({ at: top.at, turn: top.turn, scale: [1, 0.96, 1.02][way] }, () => tulip(b, random, [0.18, 0, 0.62][way]))
    for (let i = 0; i < 2; i++) {
      const from = rise * (0.02 + 0.2 * i)
      const long = mix(10.5, 14, random())
      const over = mix(3.2, 5.6, random())
      const own = vary(random, C.tulipleaf, 0.15)
      blade(b, {
        at: top.along(from), turn: 0.8 + way * 1.7 + i * 2.7, path: [[0.2, 0], [1.1, long * 0.3], [2.4, long * 0.66], [over, long * 0.94]],
        wide: (u) => 1.55 * along([0.5, 0.92, 1, 0.86, 0.5, 0.04], u), tint: (u, v) => blend(own, C.pale, 0.25 * abs(v)),
        cells: [14, 6], fold: 0.42, wave: 0.18, seed: way + i, twist: (random() - 0.5) * 0.9, through: 0.4, rough: 0.46, skin: "blade",
      })
    }
  },
  delphinium(b, random, way) {
    const { rise } = KINDS.delphinium
    const top = stalk(b, { rise, bend: [0.5, -0.8][way], thick: 0.32, tint: C.stalk })
    b.group({ at: top.at, turn: top.turn }, () => delphinium(b, random, way ? 0 : 1))
    cutLeaf(b, random, { at: top.along(rise * 0.6), turn: [0, 1 + way * 2.4, 0.42], long: 6.4, fingers: 7, tint: C.leafdeep })
  },
  daisy(b, random, way) {
    const { rise } = KINDS.daisy
    const top = stalk(b, { rise, bend: [0.8, -1.2][way], nod: [0.12, 0.05][way], thick: 0.16, tint: C.leaf, sides: 5 })
    b.group({ at: top.at, turn: top.turn }, () => daisy(b, random, rise))
  },
  poppy(b, random, way) {
    const { rise } = KINDS.poppy
    const top = stalk(b, { rise, bend: [1.6, -2.4, 0.8][way], nod: [0.12, 0.34, 0][way], thick: 0.17, tint: blend(C.stalk, C.twig, 0.4), sides: 5 })
    b.group({ at: top.at, turn: top.turn, scale: [1, 0.96, 0.86][way] }, () => poppy(b, random, [0.75, 1, 0.25][way]))
  },
  eucalyptus(b, random, way) {
    eucalyptus(b, random, { rise: KINDS.eucalyptus.rise, bend: [3.4, 6.2][way] })
  },
  fern(b, random, way) {
    fern(b, random, { rise: KINDS.fern.rise, bend: [8, 12][way] })
  },
}

export function make(kind, way = 0) {
  const b = createPlant()
  MAKERS[kind](b, seeded(1009 * (Object.keys(KINDS).indexOf(kind) + 1) + way * 37), way)
  return b.done({ cell: { fern: 0.6, eucalyptus: 0.8, delphinium: 0.55 }[kind] || 0.45, deep: { fern: 0.3, eucalyptus: 0.4 }[kind] || 0.5 })
}
