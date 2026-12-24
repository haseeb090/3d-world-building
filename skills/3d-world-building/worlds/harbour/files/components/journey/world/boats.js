// The boats: open and decked, pointed at both ends, planked strake by strake with every strake
// lapped over the one under it. A boat lies along x with her bow toward +x and floats at y = 0.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { GLASS, PAINT, TAU, anchor, clamp, coil, creel, fender, fishBox, float, heap, iron, lantern, lifebuoy, mix, painted, rope, timber, wood } from "./gear.js"
import { write } from "./letters.js"
import { createNoise, smoothstep } from "./terrain.js"

const noise = createNoise(77)

// The shape of a hull. `u` runs from the stern (0) to the bow (1), `v` from the keel (0) to the
// rail (1): `at(u, v)` is the point there on the side toward +z.
function hullOf({ long, beam, draws, free, bow, stern, fullest = 0.46 }) {
  const plan = (u) => (u < fullest ? (1 - ((fullest - u) / fullest) ** 2.5) ** 0.66 : (1 - ((u - fullest) / (1 - fullest)) ** 2.15) ** 0.88)
  const rail = (u) => free + bow * Math.max(0, (u - 0.38) / 0.62) ** 2.1 + stern * Math.max(0, (0.38 - u) / 0.38) ** 2
  const keel = (u) => -draws + draws * 0.72 * Math.max(0, (u - 0.7) / 0.3) ** 2.3 + draws * 0.22 * Math.max(0, (0.12 - u) / 0.12) ** 2
  const at = (u, v) => {
    const wide = plan(clamp(u))
    const round = (1 - (1 - v) ** 2.5) ** 0.62
    const sharp = v ** (u > fullest ? 1.45 : 1.12)
    return [mix(-long * (0.42 + 0.08 * v ** 0.8), long * (0.385 + 0.115 * v ** 0.72), u), mix(keel(u), rail(u), v), 0.05 + (beam / 2 - 0.05) * wide * mix(sharp, round, wide ** 1.25)]
  }
  const up = (u, y) => (y - keel(u)) / (rail(u) - keel(u)) // the v at which the side stands at a height
  const out = (u, v) => {
    const e = 0.004
    const [a, c, d, f] = [at(clamp(u - e), v), at(clamp(u + e), v), at(u, clamp(v - e)), at(u, clamp(v + e))].map((point) => new THREE.Vector3(...point))
    const way = f.sub(d).cross(c.sub(a)).normalize()
    return way.z < 0 ? way.negate() : way
  }
  return { at, up, out, rail, keel, long, beam }
}

// Her planking on both sides. `bands` colour it from the keel up, each to a height (`to`, metres)
// or for good; `sheer` is the colour of the topmost strake.
function plank(b, hull, { strakes = 11, bands, sheer, lap = 0.022, steps = 34, top = 1 }) {
  const edge = (index) => (index / strakes) ** 1.3 * top
  for (const side of [1, -1]) {
    for (let strake = 0; strake < strakes; strake++) {
      const [low, high] = [edge(strake), edge(strake + 1)]
      // (At stem and stern the laps are planed away to nothing, so that the planks end fair.)
      const lift = (u, v, off = lap * smoothstep(0, 0.09, u) * smoothstep(1, 0.91, u) * (1 - (v - low) / (high - low)) + 0.002) => {
        const [x, y, z] = hull.at(u, v)
        const way = hull.out(u, v)
        return [x + way.x * off, y + way.y * off, (z + way.z * off) * side]
      }
      const stations = Array.from({ length: steps + 1 }, (_, step) => step / steps)
      const own = sheer && strake === strakes - 1 ? [{ to: Infinity, ...sheer }] : bands
      let from = -Infinity
      for (const { to, ...paint } of own) {
        const cut = stations.map((u) => [clamp(from === -Infinity ? low : hull.up(u, from), low, high), clamp(to === Infinity ? high : hull.up(u, to), low, high)])
        from = to
        if (!cut.some(([one, two]) => two - one > 1e-4)) continue
        b.skin(cut.map(([one, two], step) => [lift(stations[step], one), lift(stations[step], Math.max(two, one + 1e-5))]), { fine: 1, flip: side < 0, ...painted("#ffffff"), ...paint })
      }
      // The underside of the lap, which is the dark line between two strakes.
      if (strake) b.skin(stations.map((u) => [lift(u, low, 0), lift(u, low)]), { fine: 1, flip: side < 0, ...painted("#0d0d0c") })
    }
  }
}

// Everything built, with her planks marked (`aWorn`: 1 at the keel to 2 at the rail) for the wear
// they get (marks.js), and how many points they are: the first of the list, and all that is wet.
function launch(b, planks, hull) {
  const geometry = b.geometry()
  const points = geometry.attributes.position
  const wet = planks.attributes.position.count
  const worn = new Float32Array(points.count)
  for (let index = 0; index < wet; index++) worn[index] = 1 + clamp(hull.up(clamp(points.getX(index) / hull.long + 0.5), points.getY(index)))
  geometry.setAttribute("aWorn", new THREE.BufferAttribute(worn, 1))
  return { geometry, wet, hull }
}

// One pane in its frame, facing +z, its middle on the origin: `w` by `h`.
function light(b, w, h, { frame = PAINT.varnish, wide = 0.05, deep = 0.05 } = {}) {
  const part = { ...wood(frame, { rough: 0.4 }), edge: 0.006 }
  b.add(new THREE.PlaneGeometry(w, h), { at: [0, 0, 0.004], ...GLASS })
  for (const side of [-1, 1]) {
    b.box(wide, h + wide * 2, deep, { at: [side * (w / 2 + wide / 2), -h / 2 - wide, 0.012], ...part, grain: "y" })
    b.box(w, wide, deep, { at: [0, side > 0 ? h / 2 : -h / 2 - wide, 0.012], ...part })
  }
}

// The house she is steered from: boarded below, glazed above, a cambered roof over it.
function wheelhouse(b, { l = 1.7, w = 1.42, h = 1.98, wall = PAINT.white, trim = PAINT.varnish, roof = PAINT.sea, seed = 1 }) {
  const random = seeded(seed)
  const [sill, head] = [1.0, 1.66]
  const side = (across, lights, door) => {
    const boards = Math.round(across / 0.115)
    for (let board = 0; board < boards; board++) {
      const x = -across / 2 + (board + 0.5) * (across / boards)
      if (door && Math.abs(x - door) < 0.32) continue
      b.box(across / boards - 0.007, sill, 0.03, { at: [x, 0, 0], ...painted(wall), edge: 0.005, grain: "y", dark: 0.84 + 0.1 * random() })
    }
    b.box(across, h - head, 0.034, { at: [0, head, 0], ...painted(wall), edge: 0.005 })
    let from = -across / 2
    for (const [x, wide] of [...lights, [across / 2 + 1, 2]]) {
      if (x - wide / 2 > from + 0.01) b.box(x - wide / 2 - from, head - sill, 0.034, { at: [(from + x - wide / 2) / 2, sill, 0], ...painted(wall), edge: 0.005, grain: "y" })
      from = x + wide / 2
      if (wide < 2) b.group({ at: [x, (sill + head) / 2, 0.012] }, () => light(b, wide - 0.09, head - sill - 0.09, { frame: trim }))
    }
    b.box(across + 0.03, 0.05, 0.06, { at: [0, sill - 0.05, 0.012], ...wood(trim, { rough: 0.4 }), edge: 0.008 })
    if (door) {
      b.box(0.62, head + 0.12, 0.045, { at: [door, 0.04, 0.004], ...wood(trim, { rough: 0.42 }), edge: 0.008, grain: "y" })
      b.box(0.44, 0.62, 0.02, { at: [door, 0.2, 0.024], ...wood(trim, { rough: 0.42, dark: 0.5 }), edge: 0.01, grain: "y" })
      b.ball(0.026, { at: [door + 0.23, 0.92, 0.05], color: PAINT.brass, is: "polished", detail: 2 })
    }
  }
  b.group({ at: [l / 2, 0, 0], turn: Math.PI / 2 }, () => side(w, [[-w * 0.31, w * 0.29], [0, w * 0.29], [w * 0.31, w * 0.29]]))
  b.group({ at: [-l / 2, 0, 0], turn: -Math.PI / 2 }, () => side(w, [[w * 0.27, w * 0.3]], -w * 0.2))
  b.group({ at: [0, 0, w / 2] }, () => side(l, [[-l * 0.2, l * 0.34], [l * 0.24, l * 0.36]]))
  b.group({ at: [0, 0, -w / 2], turn: Math.PI }, () => side(l, [[-l * 0.24, l * 0.36], [l * 0.2, l * 0.34]]))
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.box(0.055, h, 0.055, { at: [(x * l) / 2, 0, (z * w) / 2], ...wood(trim, { rough: 0.4 }), edge: 0.012, grain: "y" })
  // The roof: canvas on boards, painted, with a moulding under its edge.
  const bow = (x, z) => [x, h + 0.02 + 0.085 * (1 - (z / (w / 2 + 0.12)) ** 2) + 0.02 * (1 - (x / (l / 2 + 0.14)) ** 2), z]
  const [out, over] = [l / 2 + 0.14, w / 2 + 0.12]
  b.skin(Array.from({ length: 5 }, (_, row) => Array.from({ length: 9 }, (_, column) => bow(-out + (row / 4) * out * 2, -over + (column / 8) * over * 2))), { thick: 0.045, fine: [1, 1], flip: true, color: roof, is: "leather", size: 3, rough: 0.6, bump: 0.5 })
  timber(b, [...Array.from({ length: 9 }, (_, step) => bow(out, -over + (step / 8) * over * 2)), ...Array.from({ length: 9 }, (_, step) => bow(-out, over - (step / 8) * over * 2)), bow(out, -over)].map(([x, y, z]) => [x, y - 0.035, z]), 0.04, 0.05, wood(trim, { rough: 0.4 }))
  for (const z of [-0.42, 0.42]) {
    b.tube([[-0.55, h + 0.09, z], [-0.5, h + 0.17, z], [0.5, h + 0.17, z], [0.55, h + 0.09, z]], 0.014, { ...wood(trim), steps: 14, sides: 6 })
  }
  // A stove's pipe, a lamp, and the two boards her side lights stand on.
  b.cylinder(0.05, 0.05, 0.62, { at: [-0.55, h + 0.03, 0.28], ...iron(PAINT.black), sides: 12 })
  b.cone(0.11, 0.09, { at: [-0.55, h + 0.68, 0.28], ...iron(PAINT.black), sides: 14 })
  b.group({ at: [0.42, h + 0.1, 0] }, () => lantern(b, { h: 0.27 }))
  for (const [z, color] of [[-0.62, "#5a130f"], [0.62, "#0f4a34"]]) {
    b.box(0.34, 0.17, 0.02, { at: [0.35, h + 0.1, z], ...painted(PAINT.black), edge: 0.004 })
    b.lathe([[0.001, 0], [0.04, 0], [0.045, 0.05], [0.03, 0.09], [0.001, 0.09]], { at: [0.43, h + 0.11, z * 1.06], color, glow: 12, rough: 0.2, sides: 12 })
  }
}

// A small decked fishing boat. Every one is built from these measures and paints, and dressed by
// `more(b, { deck, hull })`, which is handed the builder and how high the deck stands.
export function fishingBoat({ long = 9.4, beam = 3.2, draws = 0.95, free = 0.82, bow = 1.02, stern = 0.42, side, sheer, line = PAINT.white, bottom = PAINT.black, rail = PAINT.varnish, house = {}, sail = PAINT.canvas, mast = 6.1, number, ink = PAINT.white, seed = 1, near = true, more }) {
  const b = createBuilder({ edge: 0.008 })
  const random = seeded(seed)
  const hull = hullOf({ long, beam, draws, free, bow, stern })
  const hulk = createBuilder()
  plank(hulk, hull, { strakes: near ? 12 : 9, steps: near ? 40 : 20, sheer: { color: sheer }, bands: [{ to: -0.05, color: bottom, rough: 0.8 }, { to: 0.09, color: line }, { to: Infinity, color: side }] })
  // The backbone: keel, stem and sternpost, and the rudder hung on it.
  const v = (count, low, high) => Array.from({ length: count }, (_, step) => mix(low, high, step / (count - 1)))
  const push = ([x, y], by) => [x + by, y, 0]
  timber(b, v(12, 0.02, 1.075).map((step) => push(hull.at(1, Math.min(step, 1)).map((n, axis) => (axis === 1 && step > 1 ? n + (step - 1) * 2.1 : n)), 0.05)), 0.17, 0.2, painted(sheer), [0, 0, 1])
  timber(b, v(10, 0.02, 1.05).map((step) => push(hull.at(0, Math.min(step, 1)).map((n, axis) => (axis === 1 && step > 1 ? n + (step - 1) * 1.6 : n)), -0.05)), 0.16, 0.18, painted(sheer), [0, 0, 1])
  timber(hulk, v(14, 0.01, 0.99).map((u) => { const [x, y] = hull.at(u, 0); return [x, y - 0.04, 0] }), 0.13, 0.2, painted(bottom), [0, 0, 1])
  const [sx, sy] = hull.at(0, 0.5)
  hulk.extrude([[-0.52, 0.55], [-0.5, -0.1], [-0.3, -0.72], [-0.02, -0.75], [-0.06, 0.6]], 0.05, { at: [sx - 0.08, sy - 0.05, 0.025], turn: [Math.PI / 2, 0, 0], ...painted(bottom), edge: 0.01 })
  b.box(0.09, 0.95, 0.09, { at: [hull.at(0, 1)[0] - 0.12, hull.rail(0) - 0.72, 0], turn: [0, 0, 0.14], ...wood(PAINT.oak), grain: "y" })

  // Rail, rubbing strake, and the bulwark seen from the deck.
  const us = v(near ? 34 : 18, 0.004, 0.996)
  const depth = (u) => 0.5 + 0.16 * Math.max(0, (u - 0.6) / 0.4)
  const deck = (u) => hull.rail(u) - depth(u)
  for (const z of [1, -1]) {
    const along = (height, off, more = 0) => us.map((u) => { const [x, y, w] = hull.at(u, height); return [x, y + more, (w + off) * z] })
    timber(b, along(1, -0.03, 0.02), 0.17, 0.05, wood(rail, { rough: 0.45 }))
    timber(b, along(0.845, 0.035), 0.075, 0.085, wood(PAINT.bare, { rough: 0.85 }))
    b.skin(us.map((u) => [0.99, 0].map((share) => { const h = mix(hull.up(u, deck(u) - 0.03), 1, share); const [x, y, w] = hull.at(u, h); return [x, y, Math.max(0.01, w - 0.075) * z] })), { fine: 1, flip: z < 0, ...painted(PAINT.cream) })
    if (near) for (let u = 0.07; u < 0.95; u += 0.052) {
      const [head, foot] = [0.985, hull.up(u, deck(u))].map((v) => { const [x, y, w] = hull.at(u, v); return [x, y, Math.max(0.02, w - 0.1) * z] })
      b.tube([head, foot], 0.036, { ...painted(PAINT.cream), steps: 1, sides: 4 })
    }
  }
  const across = v(9, -1, 1)
  b.skin(us.slice(1, -1).map((u) => across.map((share) => { const [x, , w] = hull.at(u, hull.up(u, deck(u))); return [x, deck(u) + 0.045 * (1 - share * share), (w - 0.06) * share] })), { fine: 1, flip: true, color: PAINT.deck, is: "planks", size: 0.55, rough: 0.82 })

  // On deck, from aft: the house, a hatch, the mast, the windlass, her anchor.
  const flat = (x) => deck(clamp(x / long + 0.5))
  const from = house.at ?? -long * 0.2
  b.group({ at: [from, flat(from) + 0.02, 0] }, () => wheelhouse(b, { trim: rail, seed: seed + 9, ...house }))
  b.group({ at: [long * 0.03, flat(long * 0.03) + 0.03, 0] }, () => {
    for (const z of [-1, 1]) b.box(1.24, 0.2, 0.05, { at: [0, 0, z * 0.5], ...painted(side) })
    for (const x of [-1, 1]) b.box(0.05, 0.2, 1.0, { at: [x * 0.6, 0, 0], ...painted(side), grain: "z" })
    for (let board = 0; board < 6; board++) b.box(0.19, 0.035, 1.06, { at: [-0.5 + board * 0.2, 0.2, 0], ...wood(PAINT.weathered), grain: "z" })
  })
  const mx = long * 0.17
  const foot = flat(mx)
  const tip = foot + mast
  b.tube([[mx, foot - 0.05, 0], [mx - 0.02, foot + mast * 0.5, 0], [mx - 0.05, tip, 0]], (u) => 0.095 - 0.045 * u, { ...wood(PAINT.pine, { rough: 0.4 }), steps: 20, sides: 12, caps: true })
  b.round(0.06, 0.05, { at: [mx - 0.05, tip, 0], ...painted(PAINT.white), sides: 16 })
  b.tube([[mx - 0.03, tip - 0.42, 0], [mx - 0.05, tip, 0]], 0.062, { ...painted(PAINT.white), steps: 2, sides: 12 })
  // Standing rigging: a stay to the stem, two shrouds a side set up to the rail, one aft.
  const wire = { ...iron("#4b4a47", { rough: 0.5, metal: 0.6 }), steps: 2, sides: 4 }
  const peak = [mx - 0.05, tip - 0.5, 0]
  const [bx, by] = hull.at(1, 1)
  b.tube([peak, [bx - 0.05, by + 0.08, 0]], 0.009, wire)
  for (const z of [1, -1]) for (const back of [0.1, 0.95]) {
    const u = (mx - back) / long + 0.5
    const [x, y, w] = hull.at(u, 1)
    b.tube([peak, [x, y + 0.26, (w - 0.03) * z]], 0.008, wire)
    b.tube([[x, y + 0.02, (w - 0.03) * z], [x, y + 0.26, (w - 0.03) * z]], 0.016, { ...iron(PAINT.black), steps: 2, sides: 6 })
  }
  // The boom, topped up over the house, with what she has of sail made fast along it.
  const goose = [mx - 0.1, foot + 1.35, 0]
  const end = [mx - long * 0.44, foot + 2.95, 0]
  b.tube([goose, end], (u) => 0.055 - 0.015 * u, { ...wood(PAINT.pine, { rough: 0.4 }), steps: 10, sides: 10, caps: true })
  b.tube([peak, end], 0.007, wire)
  if (sail) {
    const span = (u, y = 0) => goose.map((n, axis) => mix(n, end[axis], u) + (axis === 1 ? y : 0))
    b.skin(v(26, 0.05, 0.93).map((u, row) => Array.from({ length: 12 }, (_, step) => {
      const a = (step / 12) * TAU
      const tied = 1 - 0.32 * Math.max(0, Math.cos(row * (TAU / 5))) ** 4
      const r = 0.125 * tied * (1.05 - 0.35 * u) * (0.62 + 0.85 * noise.layered(row * 0.7 + seed, step * 0.9, 3))
      const [x, y] = span(u, 0.09)
      return [x + Math.sin(a) * r * 0.35, y + Math.sin(a) * r, Math.cos(a) * r * 1.05]
    })), { closed: true, caps: true, fine: [1, 2], color: sail, is: "linen", size: 2, rough: 0.95, sheen: 0, dark: 0.55 })
    for (let tie = 0; tie < 5; tie++) {
      const [x, y] = span(0.05 + ((tie * 5 + 0) / 25) * 0.88, 0.09)
      b.tube(Array.from({ length: 10 }, (_, step) => [x, y + Math.sin((step / 10) * TAU) * 0.125, Math.cos((step / 10) * TAU) * 0.125]), 0.01, { ...rope(PAINT.manila), closed: true, steps: 16, sides: 5 })
    }
  }
  // Running gear: a block at the peak, its falls brought down to the pin rail and made up.
  for (const z of [-0.07, 0.07]) b.tube([[mx - 0.02, tip - 0.55, z], [mx + 0.06, foot + 1.2, z * 1.6]], 0.009, { ...rope(PAINT.manila), steps: 6, sides: 4 })
  b.ball(0.075, { at: [mx, tip - 0.6, 0], scale: [0.7, 1.15, 0.55], ...wood(PAINT.varnish), detail: 2 })
  b.box(0.05, 0.05, 0.42, { at: [mx + 0.09, foot + 1.12, 0], ...wood(PAINT.oak), grain: "z" })
  for (const z of [-0.12, 0.13]) b.tube(Array.from({ length: 26 }, (_, step) => [mx + 0.13 + 0.02 * Math.sin(step * 2.1), foot + 0.98 + 0.17 * Math.cos((step / 5) * TAU), z + 0.05 * Math.sin((step / 5) * TAU)]), 0.011, { ...rope(PAINT.manila), steps: 80, sides: 5 })
  const wx = long * 0.31
  b.group({ at: [wx, flat(wx) + 0.03, 0] }, () => {
    for (const z of [-0.3, 0.3]) b.box(0.13, 0.62, 0.1, { at: [0, 0, z], ...wood(PAINT.oak), grain: "y", edge: 0.015 })
    b.cylinder(0.1, 0.1, 0.5, { at: [0, 0.4, -0.25], turn: [Math.PI / 2, 0, 0], ...wood(PAINT.oak), sides: 10 })
    for (const z of [-0.41, 0.41]) b.lathe([[0.001, -0.08], [0.1, -0.08], [0.06, 0], [0.1, 0.08], [0.001, 0.08]], { at: [0, 0.4, z], turn: [Math.PI / 2, 0, 0], ...iron(PAINT.rust), sides: 14, edge: 0.01 })
    b.tube([[0.03, 0.5, 0.04], [0.5, 0.36, 0.03], [long * 0.13, 0.62, 0.02]], 0.017, { ...iron(PAINT.rust), steps: 10, sides: 5 })
  })
  for (const z of [1, -1]) {
    // A post to make fast to, forward and aft, and a fairlead over the rail.
    for (const u of [0.13, 0.86]) {
      const [x, y, w] = hull.at(u, 1)
      b.cylinder(0.05, 0.055, 0.3, { at: [x, y - 0.06, (w - 0.05) * z], ...iron(), sides: 12 })
      b.round(0.075, 0.04, { at: [x, y + 0.22, (w - 0.05) * z], ...iron(), sides: 14, edge: 0.012 })
    }
  }
  // Her letters on either bow, laid on the planks: they are what a harbour knows a boat by.
  if (number) for (const z of [1, -1]) {
    const letters = createBuilder()
    const size = 0.27
    const span = write(letters, number, { size, weight: 0.2, deep: 0.004, space: 0.3, align: "left", color: ink, is: "wood", bump: 0.3, rough: 0.6, dark: 0.94 })
    const shape = letters.geometry()
    const points = shape.attributes.position
    const start = 0.765
    for (let index = 0; index < points.count; index++) {
      const run = z > 0 ? points.getX(index) : span - points.getX(index)
      const u = start + (run / long) * 1.1
      const h = hull.up(u, hull.rail(u) * 0.5 - 0.1 + points.getY(index))
      const [x, y, w] = hull.at(u, h)
      const way = hull.out(u, h)
      const off = 0.032 + points.getZ(index)
      points.setXYZ(index, x + way.x * off, y + way.y * off, (w + way.z * off) * z)
    }
    shape.computeVertexNormals()
    hulk.keep(shape)
  }
  more?.(b, { deck: flat, hull, random })
  const [planks, all] = [hulk.geometry(), createBuilder()]
  all.keep(planks)
  all.keep(b.geometry())
  return launch(all, planks, hull)
}

// An open boat for one pair of oars.
export function dinghy({ long = 3.9, beam = 1.5, side = PAINT.varnish, sheer = PAINT.white, bottom, seed = 1, near = true, dressed = true } = {}) {
  const [b, hulk] = [createBuilder({ edge: 0.005 }), createBuilder()]
  const hull = hullOf({ long, beam, draws: 0.24, free: 0.36, bow: 0.3, stern: 0.2, fullest: 0.47 })
  const v = (count, low, high) => Array.from({ length: count }, (_, step) => mix(low, high, step / (count - 1)))
  const finish = wood(side, { rough: 0.42 })
  plank(hulk, hull, { strakes: 8, steps: near ? 26 : 14, lap: 0.012, sheer: { color: sheer }, bands: [{ to: 0.0, ...finish, color: bottom || side }, { to: Infinity, ...finish }] })
  const us = v(24, 0.004, 0.996)
  for (const z of [1, -1]) {
    // Inside she is the same planks from behind, with her ribs bent over them.
    b.skin(us.map((u) => v(9, 0.0, 1).map((height) => { const [x, y, w] = hull.at(u, height); return [x, y + 0.012 * (1 - height), Math.max(0, w - 0.012) * z] })), { fine: 1, flip: z > 0, ...wood(side, { rough: 0.6, dark: 0.5 }) })
    for (let u = 0.1; u < 0.93; u += 0.075) b.tube(v(7, 0.02, 0.98).map((height) => { const [x, y, w] = hull.at(u, height); return [x, y + 0.02, Math.max(0, w - 0.02) * z] }), 0.011, { ...wood(PAINT.oak), steps: 10, sides: 5 })
    timber(b, [0, ...us, 1].map((u) => { const [x, y, w] = hull.at(u, 1); return [x, y + 0.004, (w - 0.004) * z] }), 0.05, 0.03, wood(PAINT.oak, { rough: 0.5 }))
  }
  timber(b, v(9, 0, 1.12).map((step) => { const [x, y] = hull.at(1, Math.min(1, step)); return [x + 0.02, y + Math.max(0, step - 1) * 0.6, 0] }), 0.045, 0.08, wood(PAINT.oak, { rough: 0.5 }), [0, 0, 1])
  timber(b, v(9, 0, 1.08).map((step) => { const [x, y] = hull.at(0, Math.min(1, step)); return [x - 0.02, y + Math.max(0, step - 1) * 0.6, 0] }), 0.045, 0.07, wood(PAINT.oak, { rough: 0.5 }), [0, 0, 1])
  // (The keel runs on under the foot of both posts.)
  timber(b, v(14, -0.02, 1.02).map((u) => { const [x, y] = hull.at(clamp(u), 0); return [x + (u - clamp(u)) * long, y - 0.02, 0] }), 0.045, 0.07, wood(PAINT.oak), [0, 0, 1])
  for (const u of [0.16, 0.42, 0.68]) {
    const [x, y] = hull.at(u, hull.up(u, hull.rail(u) - 0.16))
    // (As wide as she is at the narrower of its two edges.)
    const w = Math.min(...[-0.13, 0.13].map((off) => hull.at(u + off / long, hull.up(u + off / long, y - 0.02))[2])) - 0.03
    b.box(0.24, 0.026, w * 2, { at: [x, y, 0], ...wood(PAINT.pine), grain: "z" })
  }
  for (const z of [-0.17, 0, 0.17]) b.box(long * 0.6, 0.014, 0.13, { at: [0, -0.16, z], ...wood(PAINT.weathered) })
  if (dressed) {
    for (const z of [0.24, 0.36]) {
      b.tube([[-0.8, 0.24, z * 0.7], [1.35, 0.3, z * 0.8]], 0.022, { ...wood(PAINT.pine, { rough: 0.5 }), steps: 6, sides: 8, caps: true })
      b.extrude([[-0.36, -0.05], [0.3, -0.075], [0.36, 0], [0.3, 0.075], [-0.36, 0.05]].map(([x, y]) => [-x, y]).reverse(), 0.018, { at: [-1.1, 0.225, z * 0.7], turn: [0, 0.02, 0.02], ...painted(PAINT.white), edge: 0.004 })
    }
    b.group({ at: [1.15, 0.06, -0.05] }, () => coil(b, { radius: 0.17, thick: 0.013, layers: 3, turns: 3, seed: seed + 2, tail: false }))
    b.group({ at: [-0.1, -0.13, -0.18] }, () => { b.lathe([[0.001, 0], [0.1, 0], [0.135, 0.22], [0.125, 0.22], [0.095, 0.02], [0.001, 0.02]], { ...wood(PAINT.pine), sides: 16 }) })
  }
  // A sheet across her at the water's height, which is not seen: it keeps the sea from showing in her.
  const shore = Array.from({ length: 31 }, (_, step) => { const u = step / 30; const [x, , z] = hull.at(u, hull.up(u, 0.05)); return [x, Math.max(0, z - 0.004)] })
  const lid = new THREE.ShapeGeometry(new THREE.Shape([...shore, ...shore.map(([x, z]) => [x, -z]).reverse()].map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, 0.05, 0)
  const [planks, all] = [hulk.geometry(), createBuilder()]
  all.keep(planks)
  all.keep(b.geometry())
  return { ...launch(all, planks, hull), lid }
}

// A mooring buoy: a tarred iron can with a painted top and a ring to take a rope.
export function buoy({ color = PAINT.white } = {}) {
  const b = createBuilder()
  b.lathe([[0.001, -0.32], [0.3, -0.26], [0.4, -0.05], [0.4, 0.04]], { ...painted("#3a201a", { rough: 0.7 }), sides: 24, edge: 0.03 })
  b.lathe([[0.4, 0.04], [0.4, 0.2], [0.3, 0.34], [0.09, 0.4], [0.07, 0.46], [0.001, 0.46]], { ...painted(color, { rough: 0.5 }), sides: 24, edge: 0.03 })
  b.tube(Array.from({ length: 10 }, (_, step) => [Math.sin((step / 10) * TAU) * 0.09, 0.53 + Math.cos((step / 10) * TAU) * 0.09, 0]), 0.018, { ...iron(PAINT.rust), closed: true, steps: 18, sides: 6 })
  const geometry = b.geometry()
  return { geometry, wet: geometry.attributes.position.count }
}

// How each of the big boats is dressed: what her crew left on deck.
export const DRESS = {
  nets(b, { deck, hull }) {
    b.group({ at: [-0.55, deck(-0.55) + 0.24, 0.1] }, () => heap(b, { w: 1.1, d: 1.0, h: 0.42, color: PAINT.teal, seed: 4, cords: 18 }))
    b.group({ at: [2.05, deck(2.05) + 0.03, 0.72], turn: 0.3 }, () => { fishBox(b, {}); b.group({ at: [0.02, 0.27, 0.01], turn: 0.1 }, () => fishBox(b, { color: "#7d6a50" })) })
    b.group({ at: [2.2, deck(2.2) + 0.03, -0.75] }, () => coil(b, { radius: 0.27, layers: 4, seed: 6 }))
    b.group({ at: [-3.35, deck(-3.35) + 0.03, 0.05] }, () => heap(b, { w: 1.15, d: 0.95, h: 0.4, color: PAINT.netrust, seed: 9, cords: 14 }))
    b.group({ at: [-1.88, deck(-1.88) + 1.12, 0.76] }, () => lifebuoy(b))
    b.group({ at: [3.55, deck(3.55) + 0.05, 0.02], turn: -Math.PI / 2 }, () => anchor(b, { long: 0.75 }))
    over(b, hull, [[-2.3, 1], [0.2, 1], [2.4, 1], [-2.3, -1], [-0.5, -1]])
  },
  creels(b, { deck, hull }) {
    for (const [x, y, z, turn] of [[-3.45, 0, 0.25, 0.1], [-3.4, 0, -0.35, 0], [-3.42, 0.39, 0, 0.2], [2.0, 0, 0.55, 1.4], [2.05, 0, -0.55, 1.6], [2.55, 0, 0.1, 1.5], [2.1, 0.39, 0.0, 1.5]]) b.group({ at: [x, deck(x) + 0.05 + y, z], turn }, () => creel(b, {}))
    b.group({ at: [-0.6, deck(-0.6) + 0.27, 0.12] }, () => coil(b, { radius: 0.3, layers: 5, color: PAINT.hemp, seed: 3 }))
    b.group({ at: [0.35, deck(0.35) + 0.27, -0.2] }, () => coil(b, { radius: 0.24, layers: 3, color: PAINT.tarred, seed: 5 }))
    for (const [x, z, color] of [[-2.75, 0.95, PAINT.mustard], [-2.9, 0.72, PAINT.white], [3.2, 0.3, PAINT.mustard]]) b.group({ at: [x, deck(x) + 0.2, z], turn: [0.6, x, 0.9] }, () => float(b, 0.17, color))
    b.group({ at: [3.6, deck(3.6) + 0.05, 0.02], turn: -Math.PI / 2 }, () => anchor(b, { long: 0.7 }))
    over(b, hull, [[-2.5, 1], [0.4, 1], [2.2, 1], [-2.1, -1], [1.0, -1]])
  },
  boxes(b, { deck, hull }) {
    for (const [x, y, z, turn] of [[1.95, 0, 0.45, 0.1], [1.95, 0.27, 0.45, 0.16], [2.0, 0, -0.2, -0.1], [-3.3, 0, 0.3, 1.6], [-3.35, 0, -0.35, 1.5]]) b.group({ at: [x, deck(x) + 0.04 + y, z], turn }, () => fishBox(b, { color: y ? "#76624a" : PAINT.weathered }))
    b.group({ at: [-0.45, deck(-0.45) + 0.24, 0] }, () => heap(b, { w: 1.1, d: 1.0, h: 0.36, color: "#2c3f3b", seed: 14, cords: 12, corks: PAINT.mustard }))
    b.group({ at: [2.75, deck(2.75) + 0.04, 0.1] }, () => coil(b, { radius: 0.25, layers: 4, seed: 16 }))
    over(b, hull, [[-2.0, 1], [1.4, 1], [-1.6, -1], [1.7, -1]])
  },
}
// Fenders hung over the side at places along it: [metres from her middle, which side].
function over(b, hull, places) {
  places.forEach(([x, z], index) => {
    const u = clamp(x / hull.long + 0.5)
    const [px, y, w] = hull.at(u, 1)
    b.group({ at: [px, y + 0.03, (w + 0.11) * z] }, () => fender(b, { drop: 0.3 + 0.05 * (index % 3), long: 0.52, r: 0.09, color: index % 3 ? PAINT.hemp : PAINT.weathered }))
  })
}
