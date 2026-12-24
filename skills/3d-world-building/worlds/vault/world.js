// A strongroom, for a secrets manager: a bare room of concrete and steel, a round door three metres
// across in its end wall, and behind it a bright gallery lined with brass boxes. It is here as an
// example of one great thing that opens (door.js, Vault.js), and of light told as the story: nearly
// dark with a line of warm light round the door, and then the light coming out.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres; the
// visitor stands at z = 8 looking along -z, the wall with the door in it is at z = 0, the floor at
// y = 0, and the gallery behind has a floor of its own a step up.
import { InstancedBufferAttribute } from "three"
import { createBuilder, seeded } from "./build.js"
import { CENTRE, DEEP, HINGE } from "./door.js"

const TAU = Math.PI * 2
const random = seeded(24)

const CONCRETE = { color: "#93938f", is: "concrete", rough: 0.78 }
const STONE = { color: "#e8e1cd", is: "plaster", size: 1.4, rough: 0.62, bump: 0.5 }
const FLOOR = { color: "#a5a19a", is: "concrete", size: 1.5, rough: 0.1, vary: 0.1, bump: 0.05, dark: 0.86, light: 1.06 }
const BLUED = { color: "#3a4a5b", is: "brushed", size: 2, rough: 0.34 }
const GUN = { color: "#46525e", metal: 1, rough: 0.33 }
const BRASS = { color: "#d3af6c", is: "brushed", size: 1.8, rough: 0.26 }

const [CX, CY] = CENTRE
const b = createBuilder({ edge: 0.006 })
const ring = (radius, from, to, steps = 40) => Array.from({ length: steps + 1 }, (_, i) => { const a = from + ((to - from) * i) / steps; return [CX + Math.cos(a) * radius, CY + Math.sin(a) * radius] })
// A sheet of wall from an [x, y] outline, its face toward the visitor at z.
const sheet = (outline, z, thick, options) => b.extrude(outline.map(([x, y]) => [x, -y]), thick, { ...options, holes: (options.holes || []).map((hole) => hole.map(([x, y]) => [x, -y])), at: [0, 0, z - thick], turn: [Math.PI / 2, 0, 0] })
const hole = (x, y, radius = 0.021, sides = 14) => Array.from({ length: sides }, (_, i) => [x + Math.cos((i / sides) * TAU) * radius, y + Math.sin((i / sides) * TAU) * radius])

// ---- The room: concrete cast in panels, the holes of its ties left showing.
export const ROOM = { wide: 5.4, deep: 10, high: 5, face: -0.04 }
const OPEN = 1.99 // the round hole the frame sits in
const JOIN = 4.4 // the height of the upper joint
const REVEAL = 2.72 // where two upright channels of steel part the wall
const GAP = 0.045
{
  const { face, wide, high } = ROOM
  const ties = (x0, x1, y0, y1) => [0.22, 0.78].flatMap((u) => [0.16, 0.84].map((v) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v])).filter(([x, y]) => Math.hypot(x - CX, y - CY) > OPEN + 0.12).map(([x, y]) => hole(x, y))
  const low = Math.acos(CY / OPEN) // where the hole's edge meets the floor
  for (const side of [1, -1]) {
    const put = (outline, holes) => sheet((side > 0 ? outline : [...outline].reverse()).map(([x, y]) => [x * side, y]), face, 0.3, { ...CONCRETE, edge: 0.012, holes: holes.map((one) => one.map(([x, y]) => [x * side, y])) })
    const inner = REVEAL - GAP
    put([[OPEN, CY], [inner, CY], [inner, JOIN], [0, JOIN], ...ring(OPEN, Math.PI / 2, 0).slice(0, -1)], ties(0, inner, CY, JOIN))
    put([[inner, CY], ...ring(OPEN, 0, -Math.PI / 2 + low), [inner, 0]], ties(0, inner, 0, CY))
    put([[0, JOIN], [inner, JOIN], [inner, high], [0, high]], [])
    for (const [y0, y1] of [[0, CY], [CY, JOIN], [JOIN, high]]) put([[REVEAL + GAP, y0], [wide, y0], [wide, y1], [REVEAL + GAP, y1]], y1 - y0 > 1 ? ties(REVEAL + GAP, wide, y0, y1) : [])
    // The reveal's cheeks and back, of steel.
    b.box(0.012, high, 0.2, { at: [side * (inner - 0.006), 0, face - 0.12], edge: 0, ...BLUED })
    b.box(0.012, high, 0.2, { at: [side * (REVEAL + GAP + 0.006), 0, face - 0.12], edge: 0, ...BLUED })
    // A steel foot along the wall.
    for (const [from, to] of [[1.02, inner], [REVEAL + GAP, wide]]) b.box(to - from, 0.11, 0.024, { at: [(side * (from + to)) / 2, 0, face + 0.012], edge: 0.004, color: "#5a6168", is: "brushed", size: 2, rough: 0.5 })
    // The room's sides.
    for (let bay = 0; bay < 4; bay++) for (const [y0, y1] of [[0, CY], [CY, JOIN], [JOIN, high]]) {
      b.group({ at: [side * wide, 0, face + bay * 2.51], turn: side > 0 ? -Math.PI / 2 : Math.PI / 2 }, () => {
        const holes = y1 - y0 > 1 ? [0.5, 2.0].flatMap((x) => [0.16, 0.84].map((v) => hole(x, y0 + (y1 - y0) * v))) : []
        const flip = side > 0 ? 1 : -1
        b.extrude([[0, y0], [2.505, y0], [2.505, y1], [0, y1]].map(([x, y]) => [x * flip, -y]), 0.3, { at: [0, 0, -0.3], turn: [Math.PI / 2, 0, 0], holes: holes.map((one) => one.map(([x, y]) => [x * flip, -y])), edge: 0.012, ...CONCRETE })
      })
    }
  }
  // Behind the panels, so that no light finds its way through a joint.
  sheet([[-wide - 0.4, 0], [wide + 0.4, 0], [wide + 0.4, high], [-wide - 0.4, high]], face - 0.31, 0.12, { color: "#2a2b2c", rough: 0.9, edge: 0, holes: [ring(OPEN - 0.02, 0, TAU, 72).slice(0, -1)] })
  b.box(wide * 2 + 0.8, high, 0.3, { at: [0, 0, ROOM.deep + 0.15], ...CONCRETE })
  for (const side of [1, -1]) b.box(0.1, high, ROOM.deep + 0.4, { at: [side * (wide + 0.38), 0, ROOM.deep / 2], edge: 0, color: "#2a2b2c", rough: 0.9 })
  b.box(wide * 2 + 0.8, 0.3, ROOM.deep + 0.4, { at: [0, high, ROOM.deep / 2 - 0.1], ...CONCRETE })
  for (const z of [2.45, 4.96, 7.47]) b.box(wide * 2, 0.34, 0.3, { at: [0, high - 0.34, z], edge: 0.014, ...CONCRETE })
}

// ---- The floor: ground and polished, thin brass between its slabs, and the line the door's edge
// draws across it, let into the floor in brass as an architect draws a door.
export const SWING = 1.9 // how far the door swings, in radians
{
  b.box(ROOM.wide * 2 + 0.8, 0.2, ROOM.deep + 0.8, { at: [0, -0.2, ROOM.deep / 2 - 0.36], edge: 0, ...FLOOR })
  const strip = { ...BRASS, rough: 0.3, edge: 0 }
  for (const x of [-REVEAL, 0, REVEAL]) b.box(0.007, 0.002, ROOM.deep, { at: [x, -0.0004, ROOM.deep / 2], ...strip })
  for (const z of [2.45, 4.96, 7.47]) b.box(ROOM.wide * 2, 0.002, 0.007, { at: [0, -0.0004, z], ...strip })
  const [hx, hz] = HINGE
  const far = Math.hypot(hx + 1.5, hz)
  const start = Math.atan2(hz, hx + 1.5)
  const line = (radius, wide) => {
    const steps = 90
    const at = (r, i) => { const a = -start + ((SWING + 0.06) * i) / steps; return [hx - Math.cos(a) * r, hz + Math.sin(a) * r] }
    const outline = [...Array.from({ length: steps + 1 }, (_, i) => at(radius, i)), ...Array.from({ length: steps + 1 }, (_, i) => at(radius - wide, steps - i))].filter(([, z]) => z > 0.03)
    b.extrude(outline, 0.0022, { at: [0, -0.0004, 0], ...BRASS, rough: 0.24, edge: 0 })
  }
  line(far, 0.014)
  // The stop it comes to rest on: a brass post with a rubber face.
  const a = SWING - start + 0.1
  b.group({ at: [hx - Math.cos(a) * (far - 1.3), 0, hz + Math.sin(a) * (far - 1.3)], turn: Math.PI - a }, () => {
    b.lathe([[0.0001, 0], [0.1, 0], [0.1, 0.012], [0.05, 0.03], [0.045, 0.2], [0.05, 0.215], [0.05, 0.3], [0.04, 0.315], [0.0001, 0.315]], { sides: 40, edge: 0.004, ...BRASS })
  })
}

// ---- What the hinge is held by: a plate on the wall and three knuckles.
{
  const [hx, hz] = HINGE
  b.group({ at: [CX, CY, 0] }, () => {
    b.box(0.5, 2.2, 0.06, { at: [hx + 0.17, -1.1, ROOM.face + 0.02], edge: 0.012, ...GUN })
    for (const [from, to] of [[-0.94, -0.695], [-0.405, 0.405], [0.695, 0.94]]) {
      b.lathe([[0.0001, from], [0.15, from], [0.15, to], [0.0001, to]], { at: [hx, 0, hz], sides: 56, edge: 0.012, color: "#a9b1b8", metal: 1, rough: 0.24 })
      b.box(0.17, to - from - 0.03, hz, { at: [hx + 0.045, from + 0.015, hz / 2], edge: 0.014, ...GUN })
      b.box(0.36, (to - from) * 0.55, 0.05, { at: [hx + 0.17, from + (to - from) * 0.225, 0.06], edge: 0.014, ...GUN })
    }
    // Brass washers where one turns on the next, and a cap at each end.
    for (const y of [-0.695, -0.425, 0.405, 0.675]) b.round(0.142, 0.02, { at: [hx, y, hz], sides: 56, edge: 0.004, ...BRASS })
    for (const side of [1, -1]) b.lathe([[0.0001, 0], [0.13, 0], [0.13, 0.022], [0.095, 0.05], [0.04, 0.066], [0.0001, 0.068]], { at: [hx, side * 0.938, hz], turn: side > 0 ? 0 : [Math.PI, 0, 0], sides: 56, edge: 0.004, ...BRASS })
    for (const x of [hx - 0.0, hx + 0.34]) for (const y of [-1.02, -0.55, 0.55, 1.02]) if (x > hx || Math.abs(y) > 1) b.lathe([[0.0001, 0], [0.034, 0], [0.034, 0.024], [0.0001, 0.024]], { at: [x, y, ROOM.face + 0.05], turn: [Math.PI / 2, 0, 0], sides: 6, flat: true, ...BLUED })
  })
}

// ---- The gallery behind: ivory stone, a ledge along each side, brass boxes above it, and a ceiling
// that is one long light (left open here: Vault.js hangs the glass in it).
export const GALLERY = { wide: 1.9, floor: 0.62, high: 3.62, from: -0.76, to: -10.5, ledge: 1.23, light: 1.75, bays: 11 }
export const NICHE = { at: [-GALLERY.wide, GALLERY.ledge, -3.6], wide: 0.45, high: 0.3, deep: 0.56 } // where the box that opens stands: its near lower corner
export const DRAWN = 0.44 // how far it slides out
{
  const { wide, floor, high, from, to, ledge, light, bays } = GALLERY
  const long = from - to
  const mid = (from + to) / 2
  const DARK = { edge: 0, color: "#23282e", metal: 1, rough: 0.5 }
  // Polished marble: three courses of blue-grey slabs with a line of brass between them, and an ivory
  // one along each ledge. The ledges' fronts and the ceiling's bars keep to the same bays.
  const MARBLE = { color: "#e9e4d6", is: "marble", with: "#b9af9a", size: 0.8, rough: 0.1 }
  const SLATE = { is: "marble", with: "#506276", size: 0.9, rough: 0.16 }
  const bay = long / bays
  const course = 0.89
  const line = { ...BRASS, rough: 0.2, edge: 0 }
  b.box(wide * 2 + 0.4, 0.2, long, { at: [0, floor - 0.21, mid], edge: 0, color: "#8d887b", rough: 0.8 })
  for (let i = 0; i < bays; i++) for (let j = -1; j <= 1; j++) b.box(course, 0.01, bay, { at: [j * course, floor - 0.01, from - (i + 0.5) * bay], edge: 0, ...SLATE, color: (i + j) % 2 ? "#4a5b6f" : "#3e4e60" })
  for (const side of [1, -1]) {
    b.box(0.26, 0.01, long, { at: [side * (course * 1.5 + 0.13), floor - 0.01, mid], edge: 0, ...MARBLE })
    for (const x of [course / 2, course * 1.5]) b.box(0.009, 0.0022, long, { at: [side * x, floor - 0.0006, mid], ...line })
    b.box(0.335, 0.09, long, { at: [side * (wide - 0.1675), floor, mid], edge: 0.008, ...SLATE, color: "#3d4f63" })
    for (let i = 0; i < bays; i++) b.box(0.32, ledge - floor - 0.14, bay - 0.004, { at: [side * (wide - 0.16), floor + 0.09, from - (i + 0.5) * bay], edge: 0.005, ...MARBLE, rough: 0.2 })
    b.box(0.42, 0.05, long, { at: [side * (wide - 0.21), ledge - 0.05, mid], edge: 0.012, ...MARBLE, rough: 0.16 })
    b.box(0.012, 0.012, long, { at: [side * (wide - 0.322), ledge - 0.075, mid], edge: 0.002, ...BRASS })
    for (const x of [course / 2, light - 0.03]) b.box(x > 1 ? 0.06 : 0.026, 0.06, long, { at: [side * x, high + 0.07, mid], edge: 0, ...BRASS })
    b.box(wide - light + 0.8, 0.3, long, { at: [side * ((wide + light) / 2 + 0.4), high, mid], edge: 0.01, ...STONE })
    b.box(0.09, high - 3.27, long, { at: [side * (wide - 0.045), 3.27, mid], edge: 0.012, ...STONE })
  }
  for (let i = 0; i <= bays; i++) b.box(light * 2, 0.06, 0.026, { at: [0, high + 0.07, from - i * bay], edge: 0, ...BRASS })
  // The steel the boxes stand in, with the one that opens left out of it.
  const { at: [, ny, nz], wide: nw, high: nh, deep } = NICHE
  const back = (x, z0, z1, y0, y1) => b.box(0.1, y1 - y0, z0 - z1, { at: [x, y0, (z0 + z1) / 2], ...DARK })
  back(wide + 0.05, from, to, ledge, 3.3)
  back(-wide - 0.05, from, nz, ledge, 3.3)
  back(-wide - 0.05, nz - nw, to, ledge, 3.3)
  back(-wide - 0.05, nz, nz - nw, ny + nh, 3.3)
  // (Two of them at the end, where the sun comes from: one alone is too near what it shades, and lets
  // sparks of light in along the boxes' tops.)
  for (const z of [to - 0.05, to - 0.3]) b.box(wide * 2 + 1.5, high - floor, 0.1, { at: [0, floor, z], ...DARK })
  b.box(3.15, 0.09, 0.115, { at: [0, floor, to + 0.0575], edge: 0.008, ...SLATE, color: "#3d4f63" })
  for (const x of [-1.05, 0, 1.05]) b.box(1.046, ledge - floor - 0.14, 0.1, { at: [x, floor + 0.09, to + 0.05], edge: 0.005, ...MARBLE, rough: 0.2 })
  b.box(3.15, 0.05, 0.12, { at: [0, ledge - 0.05, to + 0.06], edge: 0.012, ...MARBLE, rough: 0.16 })
  b.box(wide * 2, high - 3.27, 0.09, { at: [0, 3.27, to + 0.045], edge: 0.01, ...STONE })
  // The hole it slides out of.
  const cx = -wide - deep / 2
  b.box(0.04, nh, nw, { at: [-wide - deep, ny, nz - nw / 2], ...DARK })
  for (const y of [ny - 0.02, ny + nh]) b.box(deep, 0.02, nw, { at: [cx, y, nz - nw / 2], ...DARK })
  for (const z of [nz + 0.01, nz - nw - 0.01]) b.box(deep, nh, 0.02, { at: [cx, ny, z], ...DARK })
  // The wall the door's frame goes through, seen from inside.
  sheet([[-wide - 0.2, floor], [wide + 0.2, floor], [wide + 0.2, high + 0.2], [-wide - 0.2, high + 0.2]], from + 0.14, 0.14, { ...STONE, edge: 0.004, holes: [ring(1.24, 0, TAU, 72).slice(0, -1)] })
  for (const side of [1, -1]) b.box(0.1, high, long, { at: [side * (wide + 0.75), 0, mid], edge: 0, color: "#2a2b2c", rough: 0.9 })
}

export const BUILT = b.geometry()

// ---- The boxes, in three sizes: one of each made once and set down by the hundred. Each front is
// a plate of satin brass with its rim eased and a line cut round it, two locks, a hinge and a small
// blue plate for its number. What tells one from the next is fronts.js's: the number, the wear, the
// keyholes.
const LEAF = { color: "#ebd09c", is: "brushed", size: 0.7, rough: 0.26, dark: 0.93, light: 1.04 }
const TRIM = { color: "#e6cd98", metal: 1, rough: 0.15 }
const LOCK = { color: "#dfe2e4", metal: 1, rough: 0.14 }
const PLATE = { color: "#1d3147", metal: 0, rough: 0.12 }
// A plate facing -x, its middle at the origin of y and z, turned in steps of [how far in from its
// rim, how far out].
const plate = (f, w, h, steps, part) => f.skin(steps.map(([inset, out]) => {
  const [y, z] = [h / 2 - inset, w / 2 - inset]
  return [[-out, -y, -z], [-out, -y, z], [-out, y, z], [-out, y, -z]]
}), { closed: true, caps: true, flat: true, fine: 1, wrap: null, ...part })
// Where things are on a front: half its size, its plate (middle and half size), its two locks (how
// far across each, how far up, how big).
const laid = (w, h) => {
  const [W, H, tall] = [w - 0.008, h - 0.008, h > 0.16]
  return {
    tall,
    half: [W / 2, H / 2],
    plate: [tall ? 0 : W * 0.2, tall ? H * 0.2 : 0, Math.min(0.13, W * 0.34) / 2, Math.min(0.045, H * 0.32) / 2],
    locks: [...(tall ? [-W * 0.13, W * 0.13, -H * 0.16] : [-W * 0.32, -W * 0.17, 0]), Math.min(0.021, H * 0.15)],
  }
}
const front = (f, w, h, fine = false) => {
  const { tall, half, plate: [pz, py, pw, ph], locks: [one, two, ly, r] } = laid(w, h)
  const [W, H] = half.map((side) => side * 2)
  const line = Math.min(0.02, H * 0.13)
  plate(f, W, H, [[0, -0.02], [0, 0.011], [0.0045, 0.0155], [line, 0.0155], [line + 0.0022, 0.012], [line + 0.0044, 0.0155], [H * 0.42, 0.0156]], LEAF)
  const flat = (x, y, z, r, deep, part, sides = 16) => f.lathe([[r, 0], [r, deep * 0.7], [r * 0.88, deep], [0.0001, deep]], { at: [x, y, z], turn: [0, 0, Math.PI / 2], sides, ...part })
  for (const z of [one, two]) {
    if (fine) flat(-0.0155, ly, z, r * 1.5, 0.004, TRIM, 32)
    flat(fine ? -0.019 : -0.0155, ly, z, r, 0.009, LOCK, fine ? 32 : h > 0.25 ? 24 : tall ? 14 : 11)
  }
  f.group({ at: [-0.0155, py, pz] }, () => {
    plate(f, pw * 2, ph * 2, [[0, 0], [0, 0.0025], [0.0015, 0.004], [0.004, 0.004]], TRIM)
    plate(f, pw * 2 - 0.008, ph * 2 - 0.008, [[0, 0.003], [0.0012, 0.0048], [0.003, 0.0048]], PLATE)
  })
  // The hinge, down the side away from the door.
  for (const y of [-H * 0.29, H * 0.29]) {
    const at = [-0.0135, y - H * 0.13, -W / 2 + 0.007]
    if (fine) f.cylinder(0.0065, 0.0065, H * 0.26, { at, sides: 20, ...TRIM })
    else f.lathe([[0.0065, 0], [0.0065, H * 0.26]], { at, sides: 6, ...TRIM })
  }
}
const box = (w, h) => {
  const f = createBuilder({ edge: 0.003 })
  front(f, w, h)
  return f.geometry()
}
const TINTS = ["#ffffff", "#f6efe2", "#fffaf0", "#ebe2d2", "#fffdf6", "#f1e6d0", "#e4dac8"]
const SIZES = [[0.45, 0.3], [0.3, 0.2], [0.3, 0.14]]
export const FRONTS = SIZES.map(([w, h]) => laid(w, h))
const ROWS = [0, 0, 1, 1, 1, 2, 2, 2, 2, 2, 2] // from the ledge up
const CAUGHT = { 376: 2, 379: 1 } // the keyholes that catch the light, by the number of their box
const spots = SIZES.map(() => [])
// What a box has of its own (fronts.js): its number, where its grain falls, its age, a lit keyhole.
const own = (number, age = random() ** 2.2) => [number, random(), age, CAUGHT[number] || 0]
export const DRAWER = own(397, 0.12)
{
  const { wide, ledge, from, to } = GALLERY
  const { at: [, ny, nz] } = NICHE
  // Numbered along each row, from the top one down, as such a wall is.
  const along = (put, length, first) => {
    let y = ledge
    let last = first + ROWS.reduce((sum, kind) => sum + Math.round(length / SIZES[kind][0]), 0)
    for (const kind of ROWS) {
      const [w, h] = SIZES[kind]
      const count = Math.round(length / w)
      last -= count
      for (let i = 0; i < count; i++) put(kind, y + h / 2, (i + 0.5) * w, last + i)
      y += h
    }
  }
  // No two hang quite true, so each gives back a little of its own of the room.
  const its = (number) => ({ tint: TINTS[Math.floor(random() * TINTS.length)], own: own(number) })
  const lean = () => (random() - 0.5) * 0.03
  const z0 = from - 0.14
  const long = Math.floor((z0 - to - 0.05) / 0.9) * 0.9
  for (const side of [1, -1]) along((kind, y, off, number) => {
    const z = z0 - off
    if (side < 0 && y < ny + 0.3 && z < nz && z > nz - 0.45) return
    spots[kind].push({ at: [side * wide, y, z], turn: (side > 0 ? 0 : Math.PI) + lean(), ...its(number) })
  }, long, side < 0 ? 101 : 501)
  along((kind, y, off, number) => spots[kind].push({ at: [off - 1.8, y, to + 0.004], turn: Math.PI / 2 + lean(), ...its(number) }), 3.6, 860)
}
export const SCATTER = SIZES.map(([w, h], kind) => {
  const geometry = box(w, h)
  geometry.setAttribute("aOwn", new InstancedBufferAttribute(new Float32Array(spots[kind].flatMap((spot) => spot.own)), 4))
  return { geometry, spots: spots[kind], afloat: true, shadow: false }
})

// ---- What moves by the kit: the box that opens, a drawer lined in blue velvet. (The door, and the
// key that stands in the drawer, are Vault.js's.)
export const MOVING = []
{
  const { at: [x, y, z], wide, high, deep } = NICHE
  const f = createBuilder({ edge: 0.002 })
  f.group({ turn: Math.PI }, () => {
    front(f, wide, high, true)
    const [w, h, d, side] = [wide - 0.03, high * 0.72, deep - 0.06, 0.008]
    const low = -high / 2 + 0.012
    const VELVET = { color: "#1c3f80", is: "velvet", size: 0.5, rough: 0.95 }
    for (const way of [1, -1]) f.box(d, h, side, { at: [0.015 + d / 2, low, way * (w / 2 - side / 2)], ...TRIM, rough: 0.24 })
    f.box(side, h, w, { at: [0.015 + d, low, 0], ...TRIM, rough: 0.24 })
    f.box(d, 0.01, w, { at: [0.015 + d / 2, low, 0], ...TRIM })
    // Its lining, and the cushion the key stands on.
    for (const way of [1, -1]) f.box(d - 0.012, h - 0.016, 0.012, { at: [0.018 + d / 2, low + 0.008, way * (w / 2 - side - 0.006)], ...VELVET })
    f.box(0.012, h - 0.016, w - 0.03, { at: [d, low + 0.008, 0], ...VELVET })
    f.box(d - 0.02, 0.09, w - 0.03, { at: [0.02 + d / 2, low + 0.01, 0], edge: 0.024, ...VELVET })
    f.lathe([[0.0155, 0], [0.0155, 0.01], [0.027, 0.01], [0.031, 0.006], [0.031, 0]], { at: [0.24, low + 0.098, 0], sides: 40, ...TRIM })
  })
  MOVING.push({ id: "drawer", geometry: f.geometry(), at: [x, y + high / 2 + 0.004, z - wide / 2] })
}
// Where the key stands once the drawer is out: its tip, held up level with the drawer's rim.
export const KEY = [NICHE.at[0] - 0.24 + DRAWN, NICHE.at[1] + 0.21, NICHE.at[2] - NICHE.wide / 2]
export const POINTS = { door: CENTRE, key: [KEY[0], KEY[1] + 0.18, KEY[2]] }

// ---- The light. By night, with the door shut: two tall cool lights each side of whoever stands before the door, given
// back by the steel as spokes that run round it; a wide dim one behind them; a slot in the ceiling
// that washes the wall. One lamp with a shadow gives it relief, and one from the hinge's side
// draws its edge. The light behind the door is the scene's sun, let through the round opening when
// the door is out of its way; what each panel comes to by then is its `day` (Vault.js).
export const PANELS = [
  { at: [-3.5, 3.3, 6.2], to: [0, 1.97, 0], size: [0.9, 3.4], color: "#c4d8ee", power: 2.7, day: ["#cfe0f0", 1.9] },
  { at: [4.3, 2.0, 4.6], to: [0, 1.97, 0], size: [0.5, 3.8], color: "#8fb4da", power: 2.2, day: ["#a9c6e6", 1.4] },
  { at: [0, 4.1, 1.5], to: [0, 2.4, 0], size: [8, 0.4], color: "#a9c0da", power: 2, day: ["#c9d6e4", 1.2] },
  { at: [0.4, 2.7, 9.8], to: [0, 1.97, 0], size: [6.5, 3], color: "#7f97b0", power: 0.3, day: ["#b9c8d6", 0.4] },
  // By day only: the opening, and the gallery's ceiling.
  { at: [0, 1.97, 0.75], to: [0, 1.97, 6], size: [2.3, 2.3], power: 0, day: ["#fff7e0", 1.4] },
  { at: [0, 3.3, -5.6], to: [0, 0, -5.6], size: [2.8, 8.6], power: 0, day: ["#fff8e4", 5] },
]
// Once the visitor has gone through the door the lights are set again, as they would be for the next
// shot: what the brass of the wall with the drawer in it gives back, and the key's own reflection.
export const INSIDE = [
  { at: [1.5, 2.5, -4.1], to: [-1.9, 2.1, -3.6], size: [1.1, 1.5], color: "#fffae6", power: 3.2 },
  { at: [0.6, 1.0, -6.4], to: [-1.5, 1.4, -3.8], size: [0.5, 1.4], color: "#fff5da", power: 1.6 },
  { at: [KEY[0], KEY[1] + 0.22, KEY[2]], to: [-1.9, KEY[1] + 0.22, KEY[2]], size: [0.07, 0.42], color: "#fff0c6", power: 0.7 },
  { at: [0, -5, 0], power: 0 },
  { at: [0, -5, 0], power: 0 },
  { at: [0, 3.3, -5.6], to: [0, 0, -5.6], size: [2.8, 8.6], power: 0, day: ["#fff8e4", 5] },
]
// And for the works in the door's back, looked at by night: cool from one side, warm from the other,
// the ceiling turned low, and a lamp near by whose shadows part one wheel from the next.
export const WORKS = [
  { at: [-1.6, 1.95, -4.4], to: [0, 1.97, -0.7], size: [0.9, 2.6], color: "#c4d8ee", power: 2.1 },
  { at: [1.6, 1.8, -3.2], to: [0, 1.97, -0.7], size: [0.5, 2.4], color: "#fff5dc", power: 1.5 },
  { at: [0, 3.5, -2.9], to: [0, 1.6, -0.7], size: [2.6, 0.5], color: "#a9c4e2", power: 1.8 },
  { at: [0, 2.4, -9], to: [0, 1.97, 0], size: [5, 3.6], color: "#93a8bd", power: 0.7 },
  { at: [0, 0.7, -4.6], to: [0, 1.9, -0.7], size: [2.6, 0.8], color: "#d9b98a", power: 0.9 },
  // The lit wall round the door, as the brass each side of it finds it.
  { at: [0, 2.1, -0.82], to: [0, 2.1, -6], size: [3.8, 2.9], color: "#f2e8c8", power: 0.55 },
]
export const WORKS_LAMP = { at: [0.15, 4.7, -2.8], aim: [-0.15, -2.9, 2.1], wide: 0.62, color: "#fff6de", power: 72 }
export const LAMPS = [
  { at: [-2.6, 4.45, 4.1], aim: [2.7, -2.5, -4.1], wide: 0.95, soft: 1, color: "#cbdcee", power: 28, reach: 16, shadow: true },
  { at: [5.0, 4.2, 2.2], aim: [-3.2, -2.3, -2.0], wide: 0.75, soft: 1, color: "#a9c3e0", power: 20, reach: 10 },
]
// Once the door is open the second of them goes to the floor before it: what the gallery's light
// comes to there, far wider than the sun behind it reaches, and none of it on the wall round the
// opening.
export const FLOOD = { at: [-1.0, 3.6, 2.6], aim: [0.4, -3.6, 1.8], wide: 1, color: "#fff4d6", power: 95 }
// The same light seen in the air, from the opening down to its pool on the floor.
export const BEAMS = [{ through: [0, CY, 0.1], width: 2.3, length: 5, strength: 0.2, fade: 0.8, color: "#fff4d4", when: "night" }]
export const MIRROR = { y: 0, strength: 1, scale: 0.75, reach: 0.02 }
export const SETTING = {
  sun: 1, sunAt: 8, ambient: 1, fog: 2, evenFog: true, sunHaze: 0.4,
  shadow: [7.5, 7.5], bias: [-0.0004, 0.012], near: 0.05, soft: 1.6,
  shadeBox: [-5.75, -0.1, -10.65, 5.75, 5.35, 10.35],
  bounce: 1, rim: 0,
  picture: { exposure: 1, contrast: 1.1, colour: 1.05, bloom: 0.42, reach: 0.22, corners: 0.6, vignette: 0.2, shafts: 0.12 },
}
export const AIR = [{ kind: "dust", count: 220, box: [6, 3.6, 9], band: [0.2, 3.8], size: 0.006, drift: 0.05, fall: -0.002, color: "#ffe8c6", glow: 0.2, opacity: 0.4, shy: 0.1 }]
export const EVERYTHING = 4
export const TERRAIN = null
export const WATER = []
export const ASSETS = []
export { CENTRE, DEEP, HINGE }
