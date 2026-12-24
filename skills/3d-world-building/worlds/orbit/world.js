// A station in orbit, in metres. The planet is below (-y) and is not here: it is drawn by its own shader
// (planet.js), and Orbit.js brings it, the stars and all that turns. This file is the hardware.
//
// The modules lie along z with the docking ring at the +z end; the truss runs along x above them; the wings turn
// about the truss's own line (AXLE). Plain data, with three.js used only for geometry, so the tests load it in Node.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { SURFACES } from "./surface.js"
import { STUFF } from "./surfaces.js"

const TAU = Math.PI * 2

// ---------------------------------------------------------------- what it is made of
// Four stuffs of its own, beside the ones every world has: a stitched blanket, crumpled foil, riveted sheet, and the
// ribbed face of a radiator.
Object.assign(SURFACES, {
  quilt: { span: 1.7, rough: 0.7, vary: 0.14, bump: 1, dark: 0.62, light: 1.06 },
  foil: { span: 1.2, rough: 0.36, vary: 0.2, bump: 1, dark: 0.62, light: 1.16, metal: 0.78 },
  plating: { span: 2.4, rough: 0.46, vary: 0.2, bump: 1, dark: 0.42, light: 1.06 },
  ribbed: { span: 0.8, rough: 0.4, vary: 0.12, bump: 1, dark: 0.72, light: 1.02 },
})
Object.assign(STUFF, {
  quilt: [0.03, `
    vec2 q = p * 4.0, f = fract(q), own = hash(mod(floor(q), vec2(4)), 2.0), m = min(f, 1.0 - f);
    float side = step(m.x, m.y), run = mix(p.x, p.y, side), e = min(m.x, m.y), puff = smoothstep(0.0, 0.36, e);
    float fold = ridged(p * 6.0 + 0.3 * gn(p * 5.0, vec2(5), 5.0), vec2(6), 4, 3.0), pull = mix(vn(p * vec2(64, 7), vec2(64, 7), 7.0), vn(p * vec2(7, 64), vec2(7, 64), 8.0), side);
    float stitch = (1.0 - smoothstep(0.006, 0.02, e)) * step(0.45, fract(run * 80.0));
    h = 0.62 * puff + 0.34 * (fold - 0.4) * (0.35 + 0.65 * puff) + 0.26 * (1.0 - puff) * pull - 0.2 * stitch;
    t = 0.52 + 0.4 * puff + 0.16 * (own.x - 0.5) + 0.22 * (fold - 0.45) - 0.35 * stitch; r = 0.5 + 0.5 * (fold - 0.45);`],
  foil: [0.062, `
    vec2 w = p + 0.03 * vec2(gn(p * 4.0, vec2(4), 6.0), gn(p * 4.0, vec2(4), 7.0));
    vec4 a = cells(w * 5.0, vec2(5), 1.0, 1.0), b = cells(w * 11.0, vec2(11), 1.0, 2.0), c = cells(w * 25.0, vec2(25), 1.0, 3.0);
    h = 0.34 * a.x + 0.34 * b.x + 0.2 * c.x + 0.3 * gn(p * 3.0, vec2(3), 4.0); t = 0.55 + 0.4 * (a.z - 0.5) + 0.5 * (b.x - 0.4); r = 0.4 + 0.5 * (b.z - 0.5) + 0.2 * c.x;`],
  plating: [0.0016, `
    vec2 g = vec2(4, 3), q = p * g, id = mod(floor(q), g), f = fract(q), own = hash(id, 2.0), d = min(f, 1.0 - f) / g, dots = (fract(p * 60.0) - 0.5) / 60.0;
    float seam = 1.0 - smoothstep(0.0006, 0.0019, min(d.x, d.y));
    float far = min(length(vec2(d.x - 0.0085, dots.y)), length(vec2(dots.x, d.y - 0.0085))), rivet = 1.0 - smoothstep(0.0018, 0.0034, far);
    float broad = fbm(p * 3.0, vec2(3), 5, 3.0), streak = fbm(p * vec2(4, 26), vec2(4, 26), 4, 5.0);
    h = 0.5 + 0.34 * rivet - 0.5 * seam + 0.1 * (broad - 0.5); t = 0.84 + 0.2 * (own.x - 0.5) + 0.34 * (broad - 0.5) + 0.2 * (streak - 0.5) - 0.7 * seam - 0.1 * rivet; r = 0.5 + 0.5 * (own.y - 0.5) + 0.5 * (streak - 0.5);`],
  ribbed: [0.0035, `
    float tube = 0.5 + 0.5 * cos(p.x * TAU * 22.0), broad = fbm(p * vec2(3, 5), vec2(3, 5), 4, 3.0);
    h = 0.6 * pow(tube, 0.6) + 0.2 * broad; t = 0.62 + 0.34 * pow(tube, 0.35) + 0.3 * (broad - 0.5); r = 0.5 + 0.6 * (broad - 0.5);`],
})

const QUILT = { color: "#e3e0d6", is: "quilt" }
const GREYQUILT = { color: "#a9aeb0", is: "quilt" }
const PLATE = { color: "#dcdedd", is: "plating" }
const PAINT = { color: "#e6e6e1", is: "painted" }
const ALLOY = { color: "#aeb3b8", is: "brushed", rough: 0.4 }
const STEEL = { color: "#c5cace", is: "polished", rough: 0.22 }
const TITAN = { color: "#6c7075", is: "brushed", rough: 0.42 }
// For what is long, thin and far from the camera: in white or polished metal the sunlit side of it, a third of a dot
// wide, breaks into dashes that crawl as the view moves. Matt through and through: seen along its length against the
// sun, anything smooth shines.
const DULL = { color: "#80868c", rough: 1 }
const GOLD = { color: "#dc9e34", is: "foil" }
const SILVER = { color: "#cdd1d4", is: "foil", rough: 0.3 }
const GILT = { color: "#c79a43", metal: 1, rough: 0.34 }
const BLACK = { color: "#17191c", rough: 0.55 }
const UNDER = { color: "#0c0d0f", rough: 0.8 }
const CABLE = { color: "#d9d7cf", rough: 0.7 }
const WARM = "#ffd9a0"

const random = seeded(23)
const ink = new THREE.Color()
const between = (low, high) => low + (high - low) * random()
const tint = (made, spread = 0.07) => ({ ...made, color: `#${ink.set(made.color).multiplyScalar(1 + between(-spread, spread * 0.4)).getHexString()}` })
// How much larger a pattern is drawn so that a whole number of repeats goes round a barrel.
const fits = (r, name) => (TAU * r) / (SURFACES[name].span * Math.max(1, Math.round((TAU * r) / SURFACES[name].span)))

// ---------------------------------------------------------------- the ways things are placed
const LIE = [Math.PI / 2, 0, 0] // made upright, laid along +z
const lie = (z) => ({ at: [0, 0, z], turn: LIE })
const alongX = (x, y = 0, z = 0) => ({ at: [x, y, z], turn: [0, 0, -Math.PI / 2] })
// On the side of a barrel that lies along z: `round` it from the top toward +x. Up is then out from it.
const on = (b, z, round, r, make) => b.group({ at: [Math.sin(round) * r, Math.cos(round) * r, z], turn: [0, 0, -round] }, make)
const bar = (b, from, to, radius, made = ALLOY, sides = 6) => b.tube([from, to], radius, { sides, steps: 1, ...made })
const band = (b, r, from, to, thick, made = ALLOY, sides = 56) => b.lathe([[r - 0.03, from], [r + thick - 0.012, from], [r + thick, from + 0.012], [r + thick, to - 0.012], [r + thick - 0.012, to], [r - 0.03, to]], { sides, edge: 0, ...made })
const bolts = (b, count, r, y, size, made = STEEL, from = 0) => {
  for (let index = 0; index < count; index++) {
    const a = from + (index / count) * TAU
    b.cylinder(size, size, size * 0.9, { at: [Math.cos(a) * r, y, Math.sin(a) * r], sides: 6, edge: 0, ...made })
  }
}

// A handrail: two feet and a bar.
const rail = (b, long, across = false, made = GILT) => b.group({ turn: across ? Math.PI / 2 : 0 }, () => {
  const end = long / 2
  b.tube([[0, 0, -end], [0, 0.08, -end + 0.03], [0, 0.1, -end + 0.1], [0, 0.1, 0], [0, 0.1, end - 0.1], [0, 0.08, end - 0.03], [0, 0, end]], 0.019, { sides: 6, steps: 14, ...made })
  for (const side of [-1, 1]) b.box(0.07, 0.022, 0.1, { at: [0, 0, side * end], ...ALLOY, edge: 0 })
})

// Curved sheets round a barrel, each with its own tone and a dark gap between one and the next.
function cladding(b, { from, to, r, around, along, skip, made = PLATE, gap = 0.034 }) {
  const [wide, long] = [TAU / around, (to - from) / along]
  for (let i = 0; i < around; i++) for (let j = 0; j < along; j++) {
    if (skip?.(i, j)) continue
    const [a0, a1, z0, z1] = [i * wide + gap / 2 / r, (i + 1) * wide - gap / 2 / r, from + j * long + gap / 2, from + (j + 1) * long - gap / 2]
    const lip = 0.016
    const rounds = [[a0, 0], [a0 + lip / r, 1], [a0 + (lip * 2.2) / r, 1], [a0 + (a1 - a0) * 0.35, 1], [a0 + (a1 - a0) * 0.65, 1], [a1 - (lip * 2.2) / r, 1], [a1 - lip / r, 1], [a1, 0]]
    const lengths = [[z0, 0], [z0 + lip, 1], [z0 + lip * 2.2, 1], [z1 - lip * 2.2, 1], [z1 - lip, 1], [z1, 0]]
    const lift = between(0, 0.008)
    b.skin(rounds.map(([a, up]) => lengths.map(([z, flat]) => {
      const R = r + (up && flat ? 0.026 + lift : 0)
      return [Math.sin(a) * R, Math.cos(a) * R, z]
    })), { fine: 1, flip: true, ...tint(made), size: 0.72 })
  }
}

// A barrel in a stitched blanket, held down by belts, swelling a little between them.
function blanketed(b, { from, to, r, bays, made = QUILT }) {
  const profile = []
  const long = (to - from) / bays
  for (let bay = 0; bay < bays; bay++) for (let step = bay ? 1 : 0; step <= 6; step++) profile.push([r + 0.055 * Math.sqrt(Math.sin((step / 6) * Math.PI)), (bay + step / 6) * long])
  b.group(lie(from), () => {
    b.lathe(profile, { sides: 64, ...made, size: fits(r, "quilt") })
    for (let bay = 0; bay <= bays; bay++) band(b, r - 0.02, bay * long - 0.035, bay * long + 0.035, 0.05, { ...SILVER, rough: 0.36 }, 64)
  })
}

// A round window: a deep rim, bolts, and a lit room a hand's breadth behind it.
const porthole = (b, r = 0.2) => {
  b.lathe([[r, -0.02], [r, 0.05], [r + 0.03, 0.075], [r + 0.09, 0.075], [r + 0.11, 0.045], [r + 0.11, -0.02]], { sides: 28, edge: 0, ...ALLOY })
  bolts(b, 12, r + 0.066, 0.072, 0.011)
  b.lathe([[r, 0.05], [r * 0.97, -0.06]].reverse(), { sides: 28, ...BLACK })
  b.lathe([[r, 0.004], [r * 0.6, 0.004], [0.0001, 0.004]], { sides: 28, color: WARM, rough: 0.12, glow: 0.85, paint: (x, _, z) => (x + 0.35 * z > -0.02 ? "#ffd7a0" : "#7d5a34") })
}

// A box of equipment in its blanket, with a cover plate, a cable and a rail.
const locker = (b, w, h, d, made) => {
  b.cushion(w, h, d, { puff: 0.16, sides: 20, ...tint(made, 0.1) })
  b.box(w * 0.55, 0.02, d * 0.5, { at: [0, h - 0.012, 0], ...tint(ALLOY), edge: 0.006 })
}
// A lamp on a bracket, looking the way its group's +z does.
const lamp = (b, size = 0.1, light = "#fff2dc") => {
  b.box(size * 0.5, size * 1.4, size * 0.5, { ...ALLOY, edge: 0.01 })
  b.group({ at: [0, size * 1.7, -size * 0.8], turn: LIE }, () => {
    b.lathe([[0.0001, 0], [size * 0.7, 0], [size, size * 0.5], [size, size * 1.7], [size * 0.86, size * 1.7], [size * 0.8, size * 1.3]], { sides: 24, edge: 0.008, ...PAINT })
    b.lathe([[size * 0.82, size * 1.32], [0.0001, size * 1.32]], { sides: 24, color: light, glow: 3.2, rough: 0.3 })
  })
}

// ---------------------------------------------------------------- the modules
export const AXLE = [0, 4.6, 0] // the line the wings turn about lies along x through this
const R = 2.1
const b = createBuilder({ edge: 0.014 })

// Between two barrels: a narrow neck, its rings bolted face to face.
const neck = (from, to) => b.group(lie(from), () => {
  const long = to - from
  b.lathe([[1.22, 0], [1.22, long]], { sides: 48, ...GREYQUILT, size: fits(1.22, "quilt") * 0.5 })
  for (const y of [0.03, long * 0.5, long - 0.03]) band(b, 1.24, y - 0.05, y + 0.05, 0.1, ALLOY)
  bolts(b, 32, 1.3, long * 0.5 + 0.04, 0.022)
})
// The end of a barrel, drawn in to a neck.
const shoulder = (z, out, made = PLATE) => b.group({ at: [0, 0, z], turn: [out * (Math.PI / 2), 0, 0] }, () => {
  b.lathe([[R - 0.03, -0.02], [R + 0.03, 0.02], [R + 0.03, 0.12], [R - 0.06, 0.2], [1.36, 0.62], [1.2, 0.64]], { sides: 64, edge: 0.03, ...made, size: fits(R, "plating") * 0.5 })
  for (let index = 0; index < 16; index++) {
    const a = (index / 16) * TAU
    b.group({ turn: a }, () => b.box(0.05, 0.05, 0.8, { at: [0, 0.4, 1.7], turn: [0.52, 0, 0], ...ALLOY }))
  }
})

// The middle one, with a way out on every side.
b.group(lie(-2.3), () => b.cylinder(R - 0.03, R - 0.03, 4.6, { sides: 56, ...UNDER }))
cladding(b, { from: -2.3, to: 2.3, r: R, around: 16, along: 3 })
// The long one ahead of it.
b.group(lie(3.4), () => b.cylinder(R - 0.03, R - 0.03, 7.1, { sides: 56, ...UNDER }))
cladding(b, { from: 3.4, to: 10.5, r: R, around: 14, along: 5 })
shoulder(2.3, 1)
shoulder(-2.3, -1)
shoulder(3.4, -1)
neck(2.85, 2.95)
// Behind: the older end, in blankets.
blanketed(b, { from: -7.6, to: -3.4, r: R, bays: 3 })
shoulder(-3.4, 1, QUILT)
neck(-3.0, -2.75)
b.group({ at: [0, 0, -7.6], turn: [-Math.PI / 2, 0, 0] }, () => {
  b.lathe([[R + 0.02, 0], [R + 0.02, 0.14], [1.52, 1.05], [1.5, 1.2]], { sides: 64, edge: 0.03, ...GREYQUILT, size: fits(R, "quilt") })
  band(b, R + 0.01, -0.05, 0.1, 0.06, GILT)
})
blanketed(b, { from: -12.4, to: -8.75, r: 1.46, bays: 3, made: { color: "#d6d3c8", is: "quilt" } })
b.group(lie(-8.8), () => b.lathe([[1.5, -0.35], [1.55, -0.32], [1.55, 0.02], [1.5, 0.05]], { sides: 64, ...GOLD }))
b.group({ at: [0, 0, -12.4], turn: [-Math.PI / 2, 0, 0] }, () => {
  b.lathe([[1.5, 0], [1.5, 0.12], [1.32, 0.3], [0.9, 0.34], [0.0001, 0.34]], { sides: 56, edge: 0.03, ...ALLOY })
  for (const side of [-1, 1]) {
    b.lathe([[0.16, 0.3], [0.13, 0.5], [0.2, 0.72], [0.33, 1.05], [0.35, 1.05], [0.21, 0.7], [0.15, 0.5]], { at: [side * 0.62, 0, 0], sides: 36, ...TITAN, rough: 0.3 })
    b.lathe([[0.33, 1.04], [0.2, 0.72], [0.12, 0.52], [0.0001, 0.5]].reverse(), { at: [side * 0.62, 0, 0], sides: 36, ...BLACK })
  }
  bolts(b, 36, 1.41, 0.24, 0.024)
})

// To the left the airlock in gold, to the right a store in white blankets.
b.group({ turn: -Math.PI / 2 }, () => {
  // Everything here is made along +z, and so lies toward -x.
  b.group(lie(1.9), () => {
    b.lathe([[1.3, 0], [1.3, 0.75]], { sides: 48, ...GREYQUILT, size: 0.6 })
    for (const y of [0.2, 0.5, 0.75]) band(b, 1.31, y - 0.05, y + 0.05, 0.1)
    bolts(b, 32, 1.37, 0.55, 0.022)
    b.lathe([[1.2, 0.72], [1.78, 1.0], [1.9, 1.2], [1.92, 3.3], [1.8, 3.5], [1.16, 3.75]], { sides: 64, edge: 0.08, ...GOLD, size: fits(1.9, "foil") })
    for (const y of [1.25, 2.25, 3.25]) band(b, 1.9, y - 0.04, y + 0.04, 0.07, ALLOY)
    b.lathe([[1.14, 3.7], [1.14, 5.5]], { sides: 48, ...UNDER })
    band(b, 1.14, 5.4, 5.62, 0.1)
    b.lathe([[1.12, 5.5], [0.86, 5.56], [0.84, 5.46], [0.0001, 5.46]], { sides: 48, edge: 0.02, ...PAINT })
    for (let spoke = 0; spoke < 8; spoke++) b.group({ turn: (spoke / 8) * TAU }, () => b.box(0.07, 0.06, 0.62, { at: [0, 5.46, 0.44], ...ALLOY }))
    b.round(0.17, 0.12, { at: [0, 5.46, 0], ...STEEL })
    bolts(b, 24, 0.98, 5.53, 0.024)
  })
  cladding(b, { from: 5.65, to: 7.28, r: 1.14, around: 10, along: 2 })
  for (const [z, round] of [[6.4, 0.5], [6.4, -0.6], [6.4, 1.9], [3.9, 0.25], [4.3, -1.1]]) on(b, z, round, z > 5 ? 1.17 : 1.92, () => rail(b, 1.1))
})
b.group({ turn: Math.PI / 2 }, () => {
  b.group(lie(1.9), () => {
    b.lathe([[1.3, 0], [1.3, 0.75]], { sides: 48, ...GREYQUILT, size: 0.6 })
    for (const y of [0.2, 0.5, 0.75]) band(b, 1.31, y - 0.05, y + 0.05, 0.1)
    bolts(b, 32, 1.37, 0.55, 0.022)
  })
  b.group({ at: [0, 0, 3.15], turn: [-Math.PI / 2, 0, 0] }, () => b.lathe([[1.98, -0.02], [1.98, 0.08], [1.3, 0.5], [1.2, 0.5]], { sides: 64, edge: 0.03, ...PLATE, size: 0.5 }))
  blanketed(b, { from: 3.15, to: 8.1, r: 1.95, bays: 4, made: { color: "#ebe9e2", is: "quilt" } })
  b.group(lie(8.1), () => {
    b.lathe([[1.99, 0], [1.99, 0.1], [1.35, 0.62], [1.32, 0.72], [0.9, 0.74], [0.86, 0.66], [0.0001, 0.66]], { sides: 64, edge: 0.03, ...PLATE, size: 0.5 })
    band(b, 1.32, 0.6, 0.78, 0.1, STEEL)
    bolts(b, 28, 1.12, 0.73, 0.024)
    for (let spoke = 0; spoke < 6; spoke++) b.group({ turn: (spoke / 6) * TAU }, () => b.box(0.08, 0.05, 0.6, { at: [0, 0.66, 0.5], ...ALLOY }))
  })
  for (const [z, round] of [[4.3, 0.35], [6.2, 0.35], [5.2, -0.8], [7.1, 1.4], [5.0, 2.2]]) on(b, z, round, 1.98, () => rail(b, 1.2))
})

// What is bolted to their sides: rails, windows, lockers, cable runs, small antennas.
const SPINE = [[4.5, 0.42], [6.3, 0.42], [8.1, 0.42], [9.7, 0.42], [4.5, -0.42], [6.3, -0.42], [8.1, -0.42], [9.7, -0.42], [5.3, 1.35], [7.6, 1.35], [9.5, 1.35], [5.3, -1.35], [7.6, -1.35], [9.5, -1.35], [6.4, 2.3], [8.8, 2.3], [6.4, -2.3], [8.8, -2.3], [5.0, 2.85], [7.2, 2.85], [9.4, 2.85]]
for (const [z, round] of SPINE) on(b, z, round, R + 0.03, () => rail(b, between(1.0, 1.4)))
for (const [z, round] of [[6.9, 0], [9.9, 0.9], [9.9, -0.9], [9.9, 2.6], [-1.2, 0.75], [1.2, -0.75], [1.4, 0.75]]) on(b, z, round, R + 0.03, () => rail(b, 0.9, true))
for (const [z, round] of [[5.4, 1.78], [6.35, 1.78], [7.3, 1.78], [5.4, -1.78], [6.35, -1.78], [7.3, -1.78], [8.3, -1.78]]) on(b, z, round, R + 0.02, () => porthole(b, 0.21))
for (const [z, round] of [[-4.1, 1.25], [-5.4, 1.25], [-4.1, -1.25], [-5.4, -1.25], [-9.6, 1.4], [-9.6, -1.4]]) on(b, z, round, z < -8 ? 1.5 : R + 0.03, () => porthole(b, 0.17))
for (const [z, round, w, h, d, made] of [[4.2, 0.0, 0.9, 0.34, 0.7, QUILT], [8.8, 0.02, 0.8, 0.26, 1.0, GOLD], [5.6, 0.9, 0.7, 0.3, 0.8, SILVER], [-4.6, 0.1, 1.0, 0.42, 1.3, GOLD], [-6.6, 0.55, 0.7, 0.36, 0.8, SILVER], [-6.4, -0.5, 0.9, 0.3, 0.9, QUILT], [-10.4, 0.2, 0.7, 0.3, 1.0, GOLD], [-5.2, 2.5, 0.8, 0.34, 1.1, GOLD], [-5.0, -2.4, 0.9, 0.36, 0.9, QUILT], [7.0, 3.0, 0.8, 0.28, 1.1, SILVER], [9.2, -2.75, 0.6, 0.3, 0.7, GOLD], [0.2, 0.7, 0.8, 0.3, 0.9, QUILT], [0.1, -0.7, 0.7, 0.36, 0.8, GOLD]]) {
  on(b, z, round, R * (z < -8 ? 0.7 : 1) + 0.02, () => locker(b, w, h, d, made))
}
// Cables, clamped down as they go.
const run = (points, radius, made = CABLE) => {
  const placed = points.map(([z, round, r]) => [Math.sin(round) * r, Math.cos(round) * r, z])
  b.tube(placed, radius, { sides: 6, steps: points.length * 6, ...made })
}
for (const [round, radius, made] of [[0.2, 0.03, CABLE], [0.235, 0.022, BLACK], [-0.21, 0.034, CABLE], [1.62, 0.026, CABLE], [-1.6, 0.03, CABLE], [2.62, 0.028, CABLE], [-2.6, 0.026, BLACK]]) {
  run([[3.6, round, R + 0.06], [5.0, round + 0.02, R + 0.07], [6.4, round - 0.015, R + 0.065], [7.7, round + 0.02, R + 0.07], [9.0, round, R + 0.065], [10.3, round + 0.03, R + 0.06], [10.85, round, 1.75]], radius, made)
  for (const z of [4.4, 5.8, 7.2, 8.6, 10.0]) on(b, z, round, R + 0.03, () => b.box(0.16, 0.07, 0.05, { ...ALLOY, edge: 0 }))
}
for (const [round, radius] of [[0.32, 0.035], [-0.3, 0.03], [2.0, 0.03], [-2.05, 0.034]]) run([[-3.3, round, R + 0.07], [-4.6, round + 0.05, R + 0.1], [-6.0, round - 0.02, R + 0.1], [-7.4, round, R + 0.09], [-8.3, round, 1.78], [-9.4, round + 0.05, 1.56], [-11.8, round, 1.56]], radius)

// ---------------------------------------------------------------- the docking end
// Seen close to. Made upright, out of the ring being up, and laid along +z.
export const DOCK = 12.32 // where its face stands
b.group(lie(10.5), () => {
  b.lathe([[R - 0.03, -0.02], [R + 0.03, 0.02], [R + 0.03, 0.1], [1.42, 0.62], [1.36, 0.66], [1.3, 0.66]], { sides: 72, edge: 0.03, ...PLATE, size: fits(R, "plating") * 0.5 })
  for (let rib = 0; rib < 20; rib++) b.group({ turn: (rib / 20) * TAU }, () => b.box(0.045, 0.06, 0.72, { at: [0, 0.36, 1.76], turn: [0.72, 0, 0], ...ALLOY }))
  b.lathe([[1.24, 0.6], [1.24, 1.5]], { sides: 64, color: "#d9d6cc", is: "quilt", size: fits(1.24, "quilt") * 0.5 })
  band(b, 1.25, 0.62, 0.76, 0.12, ALLOY, 72)
  band(b, 1.25, 1.0, 1.06, 0.06, SILVER, 72)
  bolts(b, 40, 1.33, 0.755, 0.02)
  b.lathe([[1.25, 1.38], [1.4, 1.5], [1.44, 1.56], [1.44, 1.72], [1.41, 1.75]], { sides: 96, edge: 0.012, ...ALLOY, rough: 0.34 })
})
b.group(lie(DOCK), () => {
  // The face: machined rings, two black seals, and the way in.
  b.lathe([[1.41, -0.075], [1.33, -0.075], [1.325, -0.03], [1.21, -0.03], [1.205, 0.012], [1.1, 0.012], [1.095, 0.03], [0.93, 0.03], [0.925, 0.0], [0.84, 0.0], [0.82, -0.02]], { sides: 128, edge: 0.004, color: "#c9cdcf", is: "brushed", metal: 0.45, rough: 0.34, size: 0.6 })
  for (const r of [0.965, 1.055]) b.lathe([[r - 0.016, 0.028], [r - 0.011, 0.043], [r, 0.049], [r + 0.011, 0.043], [r + 0.016, 0.028]].reverse(), { sides: 128, color: "#0d0e10", rough: 0.42 })
  bolts(b, 48, 1.29, -0.03, 0.016)
  bolts(b, 24, 1.365, -0.075, 0.02, STEEL, 0.06)
  // Twelve latches, each a hook in its own slot.
  for (let latch = 0; latch < 12; latch++) b.group({ turn: ((latch + 0.5) / 12) * TAU }, () => {
    b.box(0.17, 0.03, 0.1, { at: [0, -0.012, 1.155], color: "#0b0c0d", rough: 0.6, edge: 0.004 })
    b.box(0.05, 0.075, 0.03, { at: [-0.02, 0.01, 1.17], ...STEEL, edge: 0.008 })
    b.box(0.05, 0.022, 0.07, { at: [-0.02, 0.068, 1.15], ...STEEL, edge: 0.007 })
    b.cylinder(0.018, 0.018, 0.13, { at: [0.075, 0.024, 1.155], turn: [0, 0, Math.PI / 2], sides: 10, ...GILT })
  })
  // Two pins and two sockets that bring the last centimetre true.
  for (let pin = 0; pin < 4; pin++) {
    const a = 0.4 + (pin / 4) * TAU
    const at = [Math.cos(a) * 1.01, 0.03, Math.sin(a) * 1.01]
    if (pin % 2) b.lathe([[0.034, 0], [0.034, 0.05], [0.02, 0.1], [0.0001, 0.112]], { at, sides: 20, edge: 0.004, ...STEEL })
    else b.lathe([[0.045, 0], [0.045, 0.014], [0.03, 0.016], [0.026, -0.03]], { at, sides: 20, ...GILT })
  }
  // The tunnel, and the hatch at the end of it.
  b.lathe([[0.82, -1.0], [0.82, -0.02]].reverse(), { sides: 72, color: "#cfd0cc", is: "painted" })
  for (const y of [-0.24, -0.52, -0.8]) b.lathe([[0.82, y - 0.03], [0.795, y - 0.02], [0.795, y + 0.02], [0.82, y + 0.03]].reverse(), { sides: 72, ...ALLOY })
  b.lathe([[0.82, -0.98], [0.74, -0.97], [0.72, -0.9], [0.55, -0.86], [0.2, -0.85], [0.19, -0.87]].reverse(), { sides: 72, edge: 0.012, ...PAINT, flip: true })
  b.lathe([[0.0001, -0.9], [0.8, -0.96]].reverse(), { sides: 48, ...PAINT })
  for (let rib = 0; rib < 8; rib++) b.group({ turn: (rib / 8) * TAU }, () => b.box(0.045, 0.05, 0.44, { at: [0, -0.875, 0.45], turn: [0.06, 0, 0], ...ALLOY }))
  b.lathe([[0.2, -0.86], [0.2, -0.8], [0.165, -0.79], [0.15, -0.86]].reverse(), { sides: 40, ...STEEL, edge: 0.008 })
  b.lathe([[0.0001, -0.84], [0.155, -0.84]].reverse(), { sides: 32, color: WARM, glow: 0.9, rough: 0.1 })
  b.tube(Array.from({ length: 24 }, (_, step) => [Math.cos((step / 24) * TAU) * 0.36, -0.76, Math.sin((step / 24) * TAU) * 0.36]), 0.016, { closed: true, steps: 48, sides: 8, ...GILT })
  for (let post = 0; post < 4; post++) bar(b, [Math.cos(post * 1.571) * 0.36, -0.86, Math.sin(post * 1.571) * 0.36], [Math.cos(post * 1.571) * 0.36, -0.76, Math.sin(post * 1.571) * 0.36], 0.013, GILT)
  // Sleeves the catching ring slides in.
  for (let rod = 0; rod < 6; rod++) {
    const a = ((rod + 0.5) / 6) * TAU
    b.lathe([[0.042, -0.3], [0.042, 0.02], [0.052, 0.03], [0.052, 0.06], [0.03, 0.06]], { at: [Math.cos(a) * 0.77, 0, Math.sin(a) * 0.77], sides: 18, edge: 0.005, ...TITAN })
  }
  // Round the outside: lamps, a target to steer by, bundles of cable.
  for (const a of [0.7, 2.44, 3.84, 5.58]) b.group({ turn: a }, () => b.group({ at: [0, -0.32, 1.48], turn: [-Math.PI / 2, 0, 0] }, () => {
    b.box(0.2, 0.05, 0.26, { ...PAINT, edge: 0.012 })
    b.group({ turn: Math.PI }, () => lamp(b, 0.062))
  }))
  for (const a of [0.2, 1.75, 3.35, 4.9]) b.group({ turn: a }, () => {
    b.box(0.2, 0.2, 0.09, { at: [0, -0.62, 1.31], ...tint(GOLD), edge: 0.02 })
    b.tube([[0.06, -0.45, 1.36], [0.09, -0.3, 1.46], [0.13, -0.16, 1.5], [0.2, -0.1, 1.45]], 0.017, { sides: 7, steps: 14, ...CABLE })
    b.tube([[0.02, -0.45, 1.36], [0.03, -0.28, 1.49], [0.05, -0.14, 1.52], [0.09, -0.09, 1.45]], 0.014, { sides: 7, steps: 14, ...BLACK })
  })
})
for (const round of [0, 1.05, -1.05, 2.1, -2.1, Math.PI]) on(b, 11.55, round, 1.28, () => rail(b, 0.7))
b.group({ at: [0, 1.62, DOCK - 0.25] }, () => {
  b.box(0.06, 0.24, 0.06, { at: [0, -0.2, 0], ...ALLOY })
  b.group({ at: [0, 0.16, 0], turn: LIE }, () => {
    b.round(0.15, 0.03, { sides: 40, color: "#e8e8e2", rough: 0.6 })
    b.box(0.24, 0.006, 0.02, { at: [0, 0.03, 0], ...BLACK, edge: 0 })
    b.box(0.02, 0.006, 0.24, { at: [0, 0.03, 0], ...BLACK, edge: 0 })
    b.cylinder(0.012, 0.012, 0.16, { at: [0, 0.03, 0], sides: 10, ...BLACK })
    b.round(0.05, 0.012, { at: [0, 0.19, 0], sides: 24, color: "#e8e8e2", rough: 0.6 })
  })
})

// The ring that reaches out and catches: it slides on six rods, and carries three petals. Orbit.js moves it.
export const CATCH = { at: [0, 0, DOCK], out: 0.36 }
{
  const c = createBuilder({ edge: 0.008 })
  c.group({ turn: LIE }, () => {
    c.lathe([[0.7, 0.07], [0.695, 0.1], [0.7, 0.15], [0.73, 0.165], [0.81, 0.165], [0.84, 0.15], [0.845, 0.1], [0.84, 0.07], [0.7, 0.07]].reverse(), { sides: 96, edge: 0.006, color: "#b9bfc4", is: "brushed", rough: 0.26, size: 0.5 })
    bolts(c, 36, 0.775, 0.163, 0.012)
    for (let rod = 0; rod < 6; rod++) {
      const a = ((rod + 0.5) / 6) * TAU
      c.cylinder(0.024, 0.024, 0.66, { at: [Math.cos(a) * 0.77, -0.56, Math.sin(a) * 0.77], sides: 14, ...STEEL, rough: 0.14 })
      c.round(0.045, 0.03, { at: [Math.cos(a) * 0.77, 0.045, Math.sin(a) * 0.77], sides: 18, ...GILT })
    }
    for (let petal = 0; petal < 3; petal++) c.group({ turn: (petal / 3) * TAU + 0.2 }, () => {
      // A curved plate leaning in over the way through, wide at its foot, with a folded rim.
      const rows = []
      for (let up = 0; up <= 8; up++) {
        const v = up / 8, half = 0.5 * (1 - v) ** 0.75 + 0.115 * v, r = 0.79 - 0.2 * v ** 1.35, y = 0.16 + 0.37 * v
        rows.push(Array.from({ length: 11 }, (_, side) => {
          const u = (side / 10) * 2 - 1
          const fold = Math.max(0, Math.abs(u) - 0.86) * 0.12
          return [Math.sin(u * half) * (r + fold), y, Math.cos(u * half) * (r + fold)]
        }))
      }
      c.skin(rows, { thick: 0.018, fine: [2, 1], color: "#dfe1df", is: "painted", rough: 0.36 })
      // Stiffeners behind it, the latch at its tip, and a worn strip where the other ring slides.
      for (const u of [-0.45, 0, 0.45]) c.tube(rows.map((_, up) => { const v = up / 8, half = 0.5 * (1 - v) ** 0.75 + 0.115 * v, r = 0.808 - 0.2 * v ** 1.35; return [Math.sin(u * half) * r, 0.16 + 0.36 * v, Math.cos(u * half) * r] }), 0.011, { sides: 6, steps: 12, ...ALLOY })
      c.box(0.1, 0.07, 0.03, { at: [0, 0.47, 0.605], turn: [-0.5, 0, 0], ...GILT, edge: 0.008 })
      c.box(0.34, 0.05, 0.05, { at: [0, 0.14, 0.8], ...ALLOY })
      for (const side of [-1, 1]) c.cylinder(0.02, 0.02, 0.07, { at: [side * 0.2, 0.17, 0.8], turn: [0, 0, Math.PI / 2], sides: 12, ...STEEL })
    })
  })
  CATCH.geometry = c.geometry()
}

// ---------------------------------------------------------------- the lookout
// Under the middle module: six windows in a ring and a round one in the floor, their shutters open like petals.
export const LOOKOUT = [0, -3.2, 0]
b.group({ at: [0, -R + 0.05, 0], turn: [Math.PI, 0, 0] }, () => {
  b.lathe([[1.46, 0], [1.46, 0.3], [1.42, 0.34], [1.2, 0.36], [1.2, 0.3]], { sides: 64, edge: 0.02, ...PLATE, size: 0.5 })
  bolts(b, 36, 1.34, 0.35, 0.02)
  // The room, as one sees it from below: a lit hatch in the ceiling, consoles round it, screens on the wall.
  b.lathe([[1.19, 0.36], [1.19, 0.2], [1.12, 0.12], [0.5, 0.12]], { sides: 48, color: "#c9c1b0", rough: 0.8, glow: 0.08 })
  b.lathe([[0.57, 0.12], [0.55, 0.18], [0.48, 0.18], [0.44, 0.13], [0.44, 0.07]], { sides: 48, ...ALLOY })
  bolts(b, 24, 0.515, 0.18, 0.012)
  b.lathe([[0.44, 0.08], [0.0001, 0.08]], { sides: 40, color: "#ffe2b4", glow: 1.1, rough: 0.6 })
  for (const turn of [0, Math.PI / 2]) b.group({ turn }, () => b.box(0.05, 0.03, 0.88, { at: [0, 0.085, 0], ...TITAN }))
  b.round(0.12, 0.05, { at: [0, 0.085, 0], sides: 24, ...ALLOY })
  for (let rack = 0; rack < 10; rack++) b.group({ turn: (rack / 10) * TAU + 0.2 }, () => {
    const screen = rack % 3 === 0
    b.box(0.44, 0.09, 0.4, { at: [0, 0.11, 0.84], ...tint({ color: rack % 2 ? "#77787a" : "#a39f94", rough: 0.6 }, 0.16), edge: 0.012 })
    b.box(0.36, 0.012, 0.13, { at: [0, 0.196, 0.93], color: "#1b1e22", rough: 0.35, edge: 0.004 })
    for (let line = 0; line < 3; line++) b.box(0.34, 0.01, 0.014, { at: [0, 0.196, 0.72 + line * 0.045], ...tint(ALLOY, 0.2), edge: 0 })
    for (let light = 0; light < 8; light++) if ((light * 7 + rack * 5) % 3) b.box(0.017, 0.008, 0.017, { at: [-0.14 + (light % 4) * 0.093, 0.207, light < 4 ? 0.9 : 0.955], color: ["#ffb04a", "#8fe08a", "#ffe9c4", "#8fc8ff"][(light + rack) % 4], glow: 2.4, edge: 0 })
    if (!screen) return b.box(0.34, 0.15, 0.05, { at: [0, 0.2, 1.13], ...tint(QUILT, 0.2), edge: 0.014 })
    b.group({ at: [0, 0.2, 0.99], turn: [-0.24, 0, 0] }, () => {
      b.box(0.4, 0.25, 0.02, { ...BLACK, edge: 0.006 })
      b.box(0.36, 0.2, 0.006, { at: [0, 0.025, -0.013], color: "#5f9fcc", glow: 0.7, rough: 0.3, edge: 0 })
      for (let line = 0; line < 4; line++) b.box(0.12 + 0.05 * ((line * 3) % 4), 0.012, 0.004, { at: [-0.05, 0.06 + line * 0.036, -0.017], color: "#eaf6ff", glow: 1.3, edge: 0 })
    })
  })
  for (const [r, y, made] of [[1.14, 0.3, CABLE], [1.1, 0.24, BLACK]]) b.tube(Array.from({ length: 24 }, (_, step) => [Math.cos((step / 24) * TAU) * r, y + 0.02 * Math.sin(step * 2.3), Math.sin((step / 24) * TAU) * r]), 0.014, { closed: true, steps: 72, sides: 6, ...made })
  // The frame, six-sided.
  const [low, high] = [{ r: 1.22, y: 0.36 }, { r: 0.66, y: 1.02 }]
  const point = ({ r, y }, side) => [Math.sin((side / 6) * TAU) * r, y, Math.cos((side / 6) * TAU) * r]
  for (let side = 0; side < 6; side++) {
    bar(b, point(low, side), point(high, side), 0.062, PAINT, 10)
    bar(b, point(low, side), point(low, side + 1), 0.055, PAINT, 10)
    bar(b, point(high, side), point(high, side + 1), 0.055, PAINT, 10)
    b.ball(0.066, { at: point(high, side), detail: 2, ...PAINT })
    b.group({ turn: ((side + 0.5) / 6) * TAU }, () => {
      // An inner frame a little inside the outer, and the bolts between.
      const near = 1.22 * Math.cos(Math.PI / 6), top = 0.66 * Math.cos(Math.PI / 6)
      for (const across of [-1, 1]) bar(b, [across * 0.5, 0.42, near - 0.05], [across * 0.25, 0.96, top + 0.0], 0.022, TITAN)
      bar(b, [-0.5, 0.42, near - 0.05], [0.5, 0.42, near - 0.05], 0.022, TITAN)
      bar(b, [-0.25, 0.96, top], [0.25, 0.96, top], 0.022, TITAN)
      // Its shutter, swung up and out on a hinge.
      b.group({ at: [0, 0.4, 1.17], turn: [0.62, 0, 0] }, () => {
        const plate = [[-0.56, 0.06], [0.56, 0.06], [0.34, 0.86], [-0.34, 0.86]]
        b.extrude(plate, 0.05, { at: [0, 0.02, 0], ...PAINT, color: "#d3d5d3", edge: 0.014 })
        b.extrude(plate.map(([x, z]) => [x * 0.8, 0.46 + (z - 0.46) * 0.78]), 0.03, { at: [0, 0.07, 0], ...PAINT, color: "#b9bdbf", edge: 0.014 })
        for (const [z, half] of [[0.32, 0.36], [0.58, 0.28]]) b.box(half * 2, 0.035, 0.05, { at: [0, 0.1, z], ...ALLOY })
        b.box(0.05, 0.04, 0.6, { at: [0, 0.1, 0.45], ...ALLOY })
        b.cylinder(0.035, 0.035, 1.0, { at: [0.5, 0.03, 0.02], turn: [0, 0, Math.PI / 2], sides: 12, ...ALLOY })
        bar(b, [0.3, 0.0, 0.5], [0.2, -0.16, 0.1], 0.016, STEEL)
      })
    })
  }
  b.lathe([[0.4, 0.98], [0.4, 1.06], [0.44, 1.09], [0.6, 1.09], [0.66, 1.04], [0.66, 0.98]], { sides: 48, edge: 0.012, ...PAINT })
  bolts(b, 18, 0.52, 1.088, 0.014)
  b.group({ at: [0.0, 1.08, 0.62], turn: [0.35, 0, 0] }, () => {
    b.round(0.46, 0.05, { at: [0, 0, 0.46], sides: 40, ...PAINT, color: "#d3d5d3", edge: 0.014 })
    b.box(0.3, 0.06, 0.1, { at: [0, -0.01, 0], ...ALLOY })
  })
})

// ---------------------------------------------------------------- the truss
const HALF = 1.05
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
function truss(b, from, to, bays, { half = HALF, y = AXLE[1], thin = 1, made = PAINT } = {}) {
  const step = (to - from) / bays
  const at = (x, corner) => [x, y + corners[corner % 4][0] * half, corners[corner % 4][1] * half]
  for (let corner = 0; corner < 4; corner++) {
    const [, cy, cz] = at(0, corner)
    b.box(to - from, 0.13 * thin, 0.13 * thin, { at: [(from + to) / 2, cy - 0.065 * thin, cz], ...made, edge: 0.018 })
    for (let bay = 0; bay <= bays; bay++) {
      const x = from + bay * step
      bar(b, at(x, corner), at(x, corner + 1), 0.045 * thin, made, 8)
      b.box(0.24 * thin, 0.22 * thin, 0.22 * thin, { at: [x, cy - 0.11 * thin, cz], ...ALLOY, edge: 0.02 })
      if (bay < bays) bar(b, at(x + (bay + corner) % 2 * step, corner), at(x + ((bay + corner + 1) % 2) * step, corner + 1), 0.036 * thin, made, 8)
    }
  }
}
truss(b, -10.8, 10.8, 10)
// What it carries: equipment in blankets, pipes, trays, a rail for a cart.
for (let bay = 0; bay < 10; bay++) {
  const x = -10.8 + (bay + 0.5) * 2.16
  if (Math.abs(x) < 1.2) continue
  const y = AXLE[1]
  const kind = [GOLD, QUILT, SILVER, QUILT, GOLD, GREYQUILT][(bay * 5 + 2) % 6]
  b.group({ at: [x, y - 0.72, 0.1] }, () => b.cushion(1.55, 1.15, 1.35, { puff: 0.14, sides: 24, ...tint(kind, 0.1) }))
  b.group({ at: [x + 0.2, y + HALF - 0.02, -0.35] }, () => locker(b, 1.1, 0.34, 0.8, [QUILT, GOLD, SILVER][bay % 3]))
  // A finned plate on the sunward face, a cover on the other.
  b.group({ at: [x, y - 0.55, HALF + 0.05], turn: LIE }, () => {
    b.box(1.5, 0.06, 1.1, { at: [0, 0, -0.55], ...tint(PAINT), edge: 0.012 })
    if (bay % 2) for (let fin = 0; fin < 13; fin++) b.box(0.02, 0.09, 0.98, { at: [-0.66 + fin * 0.11, 0.05, -0.55], ...ALLOY, edge: 0 })
    else b.box(1.2, 0.02, 0.8, { at: [0, 0.055, -0.55], ...tint(GOLD), edge: 0.008 })
  })
  b.box(1.7, 1.5, 0.05, { at: [x, y - 0.75, -HALF - 0.09], ...tint(bay % 2 ? { color: "#eef0f0", is: "ribbed" } : PLATE), size: 0.7, edge: 0.012 })
}
for (const [y, z, r, made] of [[AXLE[1] + HALF + 0.12, 0.55, 0.05, SILVER], [AXLE[1] + HALF + 0.12, 0.7, 0.05, SILVER], [AXLE[1] + HALF + 0.1, 0.84, 0.035, CABLE], [AXLE[1] - HALF - 0.1, 0.6, 0.05, SILVER], [AXLE[1] - HALF - 0.1, 0.45, 0.034, CABLE], [AXLE[1] - HALF - 0.1, -0.6, 0.045, CABLE]]) {
  b.tube(Array.from({ length: 21 }, (_, step) => [-10.6 + step * 1.06, y + 0.012 * Math.sin(step * 1.9), z + 0.014 * Math.sin(step * 2.7)]), r, { sides: 7, steps: 60, ...made })
  for (let clamp = 0; clamp < 20; clamp++) b.box(0.06, r * 2.8, r * 3, { at: [-10.4 + clamp * 1.09, y - r * 1.4, z], ...ALLOY, edge: 0 })
}
for (const y of [AXLE[1] + 0.78, AXLE[1] - 0.9]) {
  b.box(21.4, 0.07, 0.09, { at: [0, y, HALF + 0.24], ...ALLOY, edge: 0.012 })
  for (let foot = 0; foot < 14; foot++) b.box(0.09, 0.1, 0.2, { at: [-10.2 + foot * 1.57, y - 0.02, HALF + 0.14], ...ALLOY })
}
for (let index = 0; index < 9; index++) b.group({ at: [-9.4 + index * 2.35, AXLE[1] + HALF + 0.1, -0.95] }, () => rail(b, 1.2, true))

// What it stands on: a tower from the middle module, and struts.
b.group({ at: [0, R - 0.1, 0] }, () => {
  b.lathe([[1.3, 0], [1.3, 0.4], [1.02, 0.5], [1.02, 1.5]], { sides: 48, edge: 0.02, ...PLATE, size: 0.5 })
  band(b, 1.03, 0.9, 0.98, 0.08, SILVER, 48)
  bolts(b, 28, 1.16, 0.44, 0.022)
})
for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
  bar(b, [x * 1.35, 1.5, z * 1.3], [x * 2.16, AXLE[1] - HALF, z * HALF], 0.07, PAINT, 10)
  bar(b, [x * 1.35, 1.5, z * 1.3], [x * 0.2, AXLE[1] - HALF, z * HALF], 0.055, PAINT, 10)
  b.box(0.34, 0.16, 0.34, { at: [x * 1.35, 1.42, z * 1.3], turn: 0.6, ...ALLOY })
}

// The joint at each end that the wings turn on: a toothed ring between two drums.
for (const side of [-1, 1]) b.group({ scale: [side, 1, 1] }, () => b.group(alongX(10.8, AXLE[1]), () => {
  b.lathe([[0.0001, 0], [1.1, 0], [1.42, 0.12], [1.42, 0.42], [1.3, 0.46], [1.3, 0.5]], { sides: 72, edge: 0.02, ...PAINT })
  bolts(b, 40, 1.424, 0.27, 0.03, ALLOY)
  for (let trundle = 0; trundle < 12; trundle++) b.group({ turn: (trundle / 12) * TAU }, () => b.box(0.24, 0.3, 0.16, { at: [0, 0.12, 1.47], ...tint(GOLD), edge: 0.02 }))
}))

// ---------------------------------------------------------------- radiators
// White panels folded out like a screen, two to a side, reaching back from the truss.
for (const side of [-1, 1]) for (const [slot, reach] of [[4.0, 7], [7.5, 8]]) {
  b.group({ at: [side * slot, AXLE[1] - 0.35, -HALF - 0.1], turn: [-0.16, Math.PI, 0] }, () => {
    b.box(3.0, 0.5, 0.5, { at: [0, -0.25, 0.1], ...tint(PAINT) })
    b.cylinder(0.12, 0.12, 3.2, { at: [1.6, 0, 0.38], turn: [0, 0, Math.PI / 2], sides: 16, ...STEEL })
    for (let panel = 0; panel < reach; panel++) {
      const z = 0.5 + panel * 1.86, lean = (panel % 2 ? -1 : 1) * 0.085
      b.group({ at: [0, 0, z + 0.93], turn: [lean, 0, 0] }, () => {
        b.box(3.12, 0.05, 1.74, { at: [0, -0.025, 0], ...tint({ color: "#eef0f0", is: "ribbed" }, 0.045), edge: 0.012, grain: "z" })
        for (const edge of [-1, 1]) b.box(0.07, 0.08, 1.78, { at: [edge * 1.57, -0.04, 0], ...ALLOY })
        for (const across of [-0.78, 0, 0.78]) b.box(0.035, 0.066, 1.72, { at: [across, -0.033, 0], ...tint(PAINT), edge: 0.006 })
      })
      b.cylinder(0.045, 0.045, 3.24, { at: [1.62, (panel % 2 ? 1 : -1) * 0.075, z + 1.86], turn: [0, 0, Math.PI / 2], sides: 10, ...ALLOY })
    }
    // The scissors that push it out.
    for (let panel = 0; panel < reach; panel++) for (const lean of [-1, 1]) bar(b, [lean * 0.35, -0.12, 0.5 + panel * 1.86], [-lean * 0.35, -0.12, 2.36 + panel * 1.86], 0.028, ALLOY)
  })
}

// ---------------------------------------------------------------- what listens and points
const dish = (r, made = PAINT) => {
  const profile = Array.from({ length: 9 }, (_, step) => [Math.max(0.0001, (step / 8) * r), (step / 8) ** 2 * r * 0.36])
  b.lathe(profile, { sides: 56, ...made })
  b.lathe(profile.map(([x, y]) => [x, y + 0.02]).reverse(), { sides: 56, ...made, color: "#f2f2ee" })
  b.lathe([[r - 0.005, r * 0.36 - 0.012], [r + 0.02, r * 0.36], [r + 0.02, r * 0.36 + 0.03], [r - 0.005, r * 0.36 + 0.034]], { sides: 56, ...ALLOY })
  for (let leg = 0; leg < 3; leg++) bar(b, [Math.cos(leg * 2.094) * r * 0.8, r * 0.24, Math.sin(leg * 2.094) * r * 0.8], [0, r * 0.82, 0], 0.012 + r * 0.008, ALLOY)
  b.lathe([[0.0001, r * 0.74], [r * 0.07, r * 0.76], [r * 0.09, r * 0.9], [0.0001, r * 0.94]], { sides: 20, ...GILT })
}
for (const [x, z, high, lean, spin, r] of [[2.0, -0.4, 2.3, 0.7, 0.8, 0.95], [-3.1, 0.3, 1.5, 0.9, -1.2, 0.62]]) b.group({ at: [x, AXLE[1] + HALF, z] }, () => {
  b.cylinder(0.05, 0.075, high, { sides: 12, ...PAINT })
  b.box(0.22, 0.22, 0.22, { at: [0, high, 0], ...tint(GOLD) })
  b.group({ at: [0, high + 0.2, 0], turn: [lean, spin, 0] }, () => b.group({ at: [0, 0.12, 0] }, () => dish(r)))
})
for (const [at, long, turn] of [[[-0.6, AXLE[1] + HALF, 0.6], 2.6, [0.1, 0, 0.12]], [[8.9, AXLE[1] + HALF, 0.7], 1.7, [0.2, 0, -0.1]], [[0.5, 1.9, -9.8], 1.6, [-0.3, 0, -0.25]], [[-0.5, 1.4, -11.6], 1.9, [-0.5, 0, 0.3]], [[1.3, -1.6, 9.8], 1.1, [Math.PI - 0.2, 0, 0.3]]]) b.group({ at, turn }, () => {
  b.lathe([[0.06, 0], [0.05, 0.1], [0.022, 0.16], [0.012, long]], { sides: 10, ...PAINT })
  b.ball(0.03, { at: [0, long, 0], detail: 1, ...GILT })
})

// The arm: two long booms and three joints, reaching out over the docking end.
{
  const joint = (at, r = 0.2) => b.group({ at }, () => {
    b.cylinder(r, r, r * 2.6, { at: [r * 1.3, 0, 0], turn: [0, 0, Math.PI / 2], sides: 28, ...PAINT })
    for (const end of [-1, 1]) b.group({ at: [end * r * 1.3, 0, 0], turn: [0, 0, (-end * Math.PI) / 2] }, () => b.round(r * 1.06, 0.05, { sides: 28, ...ALLOY }))
  })
  const [foot, elbow, wrist, hand] = [[1.5, 2.0, 3.0], [2.6, 5.4, 8.6], [2.9, 3.1, 14.6], [2.55, 2.35, 15.3]]
  b.group({ at: [1.25, 1.62, 3.0], turn: [0, 0, -0.68] }, () => { b.cylinder(0.3, 0.36, 0.34, { sides: 32, ...ALLOY }); band(b, 0.3, 0.1, 0.18, 0.06, GILT, 32) })
  joint(foot, 0.21); joint(elbow, 0.22); joint(wrist, 0.18); joint(hand, 0.15)
  for (const [from, to, r] of [[foot, elbow, 0.15], [elbow, wrist, 0.145], [wrist, hand, 0.11]]) {
    b.tube([from, to], r, { sides: 20, steps: 1, color: "#ecebe5", is: "quilt", size: 0.36 })
    for (const share of [0.1, 0.36, 0.64, 0.9]) {
      const mix = (p) => from.map((value, axis) => value + (to[axis] - value) * p)
      b.tube([mix(share - 0.008), mix(share + 0.008)], r + 0.014, { sides: 20, steps: 1, ...SILVER, rough: 0.34 })
    }
    b.tube([from, to].map((p) => [p[0] + r * 0.8, p[1] + r * 0.75, p[2]]), 0.018, { sides: 6, steps: 1, ...BLACK })
  }
  b.group({ at: hand, turn: [2.5, 0.2, 0] }, () => {
    b.lathe([[0.15, 0], [0.17, 0.1], [0.17, 0.42], [0.13, 0.46], [0.12, 0.36], [0.0001, 0.34]], { sides: 32, edge: 0.012, ...PAINT })
    for (let finger = 0; finger < 3; finger++) b.group({ turn: (finger / 3) * TAU }, () => b.box(0.05, 0.16, 0.03, { at: [0, 0.4, 0.14], ...STEEL }))
    b.group({ at: [0.2, 0.1, 0] }, () => lamp(b, 0.05))
  })
}

// Lights to be seen by (a lens in a collar, bright only at its heart: all of one brightness it is a hole in the
// picture), and lights to work by.
for (const [at, turn, heart, lens] of [
  [[-10.6, AXLE[1] - HALF - 0.09, HALF], Math.PI, "#ff6a4e", "#8a1408"],
  [[10.6, AXLE[1] - HALF - 0.09, HALF], Math.PI, "#7dffb4", "#0c6a38"],
  [[0, -R, 9.6], Math.PI, "#ffffff", "#5d6b7c"],
  [[0, 1.53, -12.0], 0, "#ffffff", "#5d6b7c"],
]) b.group({ at, turn: [turn, 0, 0] }, () => {
  b.lathe([[0.1, -0.03], [0.1, 0.03], [0.07, 0.055], [0.056, 0.05], [0.054, 0.03]], { sides: 32, edge: 0.006, ...ALLOY })
  b.lathe([[0.054, 0.034], [0.052, 0.064], [0.042, 0.084], [0.024, 0.098], [0.0001, 0.102]], { sides: 32, color: heart, glow: 2.4, rough: 0.16, paint: (x, y) => (y > 0.09 ? heart : lens) })
})
for (const [x, z, turn] of [[-6.4, HALF + 0.3, 0], [6.4, HALF + 0.3, 0], [-2.4, HALF + 0.3, 0.3], [2.4, HALF + 0.3, -0.3]]) b.group({ at: [x, AXLE[1] - HALF - 0.05, z], turn: [Math.PI - 0.7, turn, 0] }, () => lamp(b, 0.12))

export const BUILT = b.geometry()

// ---------------------------------------------------------------- the wings
// Four, two to a side, on a truss that turns as one thing about the axle. As made (turned by 0) they lie level and
// their cells look down. The cells are drawn by a material of their own (Orbit.js): BLANKETS say where they lie.
export const WING = { from: 2.15, long: 15.6, wide: 3.9, gap: 0.62, x: 15.4 }
export const BLANKETS = []
{
  const w = createBuilder({ edge: 0.014 })
  const { from, long, wide, gap, x } = WING
  for (const side of [-1, 1]) w.group({ scale: [side, 1, 1] }, () => {
    w.group(alongX(11.34), () => {
      w.lathe([[1.28, 0], [1.38, 0.02], [1.38, 0.34], [1.1, 0.5], [0.0001, 0.5]], { sides: 72, edge: 0.02, ...PAINT })
      bolts(w, 32, 1.2, 0.44, 0.03, STEEL)
    })
    truss(w, 11.8, 19.4, 4, { half: 0.8, y: 0, thin: 0.9, made: DULL })
    for (const [at, size, made] of [[12.7, [1.3, 1.1, 1.2], GOLD], [14.2, [1.2, 1.2, 1.2], QUILT], [16.9, [1.3, 1.1, 1.2], SILVER], [18.4, [1.2, 1.2, 1.2], GOLD]]) w.cushion(...size, { at: [at, -size[1] / 2, 0], puff: 0.14, sides: 22, ...tint(made, 0.1) })
    for (const y of [-0.92, 0.92]) w.tube([[11.9, y, 0.3], [15.0, y, 0.32], [19.2, y, 0.3]], 0.04, { sides: 7, steps: 10, ...DULL, color: "#474c52" })

    for (const way of [-1, 1]) w.group({ at: [x, 0, 0], turn: way > 0 ? 0 : Math.PI }, () => {
      // The gimbal, and the canister the mast came out of.
      w.box(1.5, 0.5, 0.5, { at: [0, -0.25, 0.95], ...tint(PAINT) })
      w.group({ at: [0, 0, 1.0], turn: LIE }, () => {
        w.lathe([[0.52, 0], [0.55, 0.03], [0.55, 1.05], [0.5, 1.12], [0.4, 1.12]], { sides: 40, edge: 0.012, ...SILVER })
        for (const y of [0.2, 0.55, 0.9]) band(w, 0.55, y - 0.03, y + 0.03, 0.03, ALLOY, 40)
      })
      // The mast: four rods, frames, and wires across.
      const end = from + long
      const rod = 0.3, bays = 22, step = (end - 1.9) / bays
      const post = [[-rod, -rod], [rod, -rod], [rod, rod], [-rod, rod]]
      for (let corner = 0; corner < 4; corner++) {
        const [cx, cy] = post[corner], [nx, ny] = post[(corner + 1) % 4]
        w.box(0.045, 0.045, end - 1.9, { at: [cx, cy - 0.022, (end + 1.9) / 2], ...DULL, color: "#a9adb0", edge: 0.01 })
        for (let bay = 0; bay <= bays; bay++) {
          const z = 1.9 + bay * step
          const made = { ...DULL, color: "#5c6268" }
          bar(w, [cx, cy, z], [nx, ny, z], 0.018, made, 5)
          if (bay < bays) bar(w, [(bay + corner) % 2 ? cx : nx, (bay + corner) % 2 ? cy : ny, z], [(bay + corner) % 2 ? nx : cx, (bay + corner) % 2 ? ny : cy, z + step], 0.012, made, 5)
        }
      }
      for (const lay of [-1, 1]) {
        const cx = lay * (gap + wide / 2)
        // The box each blanket was folded in, at its foot, and the bar that drew it out.
        w.box(wide + 0.16, 0.26, 0.34, { at: [cx, -0.13, from - 0.24], ...tint(PAINT), edge: 0.02 })
        w.box(wide * 0.9, 0.05, 0.2, { at: [cx, 0.125, from - 0.24], ...tint(GOLD), edge: 0.01 })
        w.box(wide + 0.16, 0.2, 0.26, { at: [cx, -0.1, end + 0.14], ...tint(PAINT), edge: 0.02 })
        for (let latch = 0; latch < 5; latch++) w.box(0.16, 0.12, 0.12, { at: [cx - wide * 0.4 + latch * wide * 0.2, -0.06, end + 0.32], ...ALLOY })
        for (const wire of [-wide / 2 - 0.02, wide / 2 + 0.02]) bar(w, [cx + wire, -0.02, from], [cx + wire, -0.02, end], 0.022, DULL, 6)
        BLANKETS.push({ x: side * (x + cx * way), z: [way * from, way * end], wide })
      }
      w.box(gap * 2 + wide * 2 + 0.1, 0.12, 0.12, { at: [0, -0.06, end + 0.14], ...ALLOY })
      w.box(gap * 2 + 0.3, 0.18, 0.18, { at: [0, -0.09, from - 0.24], ...ALLOY })
      w.box(0.5, 0.5, 0.3, { at: [0, -0.25, end + 0.1], ...tint(GOLD), edge: 0.02 })
    })
  })
  WING.geometry = w.geometry()
}

// Lamps that spill on what is near them. They burn day and night; only at night do they show.
// (The first two are stopped by what stands before them: SETTING.lampShade.)
export const LAMPS = [
  { at: [LOOKOUT[0], -2.5, 0], color: "#ffcf94", power: 5, reach: 7 },
  { at: [0, 2.1, DOCK + 1.6], color: "#ffe9c8", power: 7, reach: 9 },
  { at: [-2.4, 3.0, 2.0], color: "#fff0d8", power: 12, reach: 9 },
  { at: [3.0, 3.0, 2.0], color: "#fff0d8", power: 6, reach: 9 },
]

export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const ASSETS = []
export const SETTING = {
  sun: 1,
  ambient: 1,
  fog: 0,
  shadow: [25, 25],
  sunAt: 60,
  bias: [-0.0004, 0.03],
  near: 0.12,
  floor: 0,
  shade: 1.05,
  shadeBox: [-12, -4.6, -14, 12, 7.4, 14],
  rim: 0,
  bounce: 0.8,
  lampShade: 2,
  soft: 1.1,
  picture: { contrast: 1.05, colour: 1.04, vignette: 0.12, bloom: 0.6, corners: 0.8, shafts: 0 },
}
