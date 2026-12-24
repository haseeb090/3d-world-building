// A new museum of art, by daylight: three rooms on one straight line. A tall hall under deep
// skylights, its title set on the wall and its largest painting beside it; through a doorway as thick
// as an arm is long, a room the sun comes into, where the sculpture stands; and past that the last
// door, black, with one field of coloured light behind it. From the first picture all three are seen
// at once, one inside the other. It is here as the example of the effects kit: a picture of the
// page's own drawn by the scene, a second one under it, a lens that pulls focus, and a change of page
// that is a walk through a door.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. The line of
// the doors is the x axis (z = 0), and the visitor walks along it toward +x; the hall's big wall is
// at x = 8. The paint on the canvases, the piece that hangs and the field of light are drawn by
// world/Works.js, from what is said of them here.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { blade, hollowed, leaves } from "./sculpture.js"

export const HALL = { x: [-5, 8], z: [-7.4, 9.8], soffit: 5, glass: 6.5 }
export const SUN_ROOM = { x: [8.8, 17], z: [-5, 5.4], height: 4.7, glass: 5.7 }
export const DARK_ROOM = { x: [17.8, 27], z: [-5.4, 8.4], height: 4.8 }
export const DOOR = { at: 0, width: 2, head: 3.2 }
export const FIELD = { at: [DARK_ROOM.x[1] + 0.35, 2.4, 0], size: [10.2, 4.3], deep: 0.345 }

// What it is made of.
const PLASTER = { color: "#e6e1d6", is: "plaster", rough: 0.93, bump: 0.35, size: 1.4, dark: 0.96, light: 1.02 }
const CEILING = { ...PLASTER, color: "#ebe8e0" }
const GAP = { color: "#0b0b0c", rough: 1, edge: 0 }
const STEEL = { color: "#17181a", rough: 0.56, is: "painted", bump: 0.2 }
const DARK = { color: "#746c68", is: "plaster", rough: 0.9, bump: 0.35, size: 1.4 }

// ---------------------------------------------------------------- the works on the walls
// `at` is the middle of the face, `turn` the way it looks (0 is +z), `size` in metres.
const facing = { west: -Math.PI / 2, east: Math.PI / 2 }
export const WORKS = [
  { id: "tide", at: [HALL.x[1] - 0.07, 1.98, 3.95], turn: facing.west, size: [4.4, 3.1], tone: "#4a5a86" },
  { id: "north", at: [HALL.x[0] + 0.07, 1.9, 0], turn: facing.east, size: [3.6, 2.6], tone: "#5a627c" },
  { id: "weir", at: [SUN_ROOM.x[1] - 0.07, 1.9, 3.1], turn: facing.west, size: [2.7, 3], tone: "#1f5a55" },
  { id: "kiln", at: [SUN_ROOM.x[0] + 0.07, 1.9, 2.7], turn: facing.east, size: [2.5, 3.1], tone: "#8c2414" },
  { id: "salt", at: [SUN_ROOM.x[0] + 0.07, 1.9, -2.9], turn: facing.east, size: [2.6, 2.6], tone: "#cfcac0" },
]
export const work = (id) => WORKS.find((one) => one.id === id)
// Where one of them is seen from close to: the place on it the eye is let down to (metres from its left
// and from its top), looking up toward its top edge. Finer pictures of it are made for that, the way the
// eye has it: metres to each `side` for every metre ahead, from how `near` to how `far`. One is for the
// eye at its lowest, and one, from further down, for the `way` there and back.
export const CLOSE = { id: "tide", foot: [1.98, 2.02], side: 0.8, near: 0.24, far: 2.02, way: { foot: [1.98, 2.46], side: 0.56, near: 0.84, far: 2.46 } }

const b = createBuilder({ edge: 0 })
const random = seeded(7)
// A box by its two corners.
const block = (x0, y0, z0, x1, y1, z1, options) => b.box(x1 - x0, y1 - y0, z1 - z0, { at: [(x0 + x1) / 2, y0, (z0 + z1) / 2], ...options })

// A wall between two planes, `high` metres up, standing on a dark gap a few centimetres deep. Its
// doorways are cut out of the one piece, so no seam runs up from a door's corner.
const REVEAL = 0.05
const FOOT = 0.004 // what stands on the floor starts a hair above it, or the floor's reflection sees into it from below
function wall(along, [near, far], [from, to], high, { doors = [], stuff = PLASTER, edge = 0.01 } = {}) {
  const outline = [[from, REVEAL]]
  for (const { at, width, head } of doors) outline.push([at - width / 2, REVEAL], [at - width / 2, head], [at + width / 2, head], [at + width / 2, REVEAL])
  outline.push([to, REVEAL], [to, high], [from, high])
  const shape = new THREE.Shape(outline.map(([a, y]) => new THREE.Vector2(a, y)))
  const built = new THREE.ExtrudeGeometry(shape, { depth: far - near - edge * 2, bevelEnabled: true, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 2 }).translate(0, 0, near + edge)
  // Along z: (a, y, d) stands as (d, y, a), which turns its faces inside out unless d runs the other way.
  if (along === "z") built.translate(0, 0, -near - far).rotateY(-Math.PI / 2)
  b.add(built, stuff)
  const edges = [from, ...doors.flatMap(({ at, width, lined }) => [-1, 1].map((side) => at + side * (width / 2 + (lined ? 0 : 0.03)))), to]
  for (let one = 0; one < edges.length; one += 2) {
    if (along === "x") block(edges[one], FOOT, near + 0.03, edges[one + 1], REVEAL, far - 0.03, GAP)
    else block(near + 0.03, FOOT, edges[one], far - 0.03, REVEAL, edges[one + 1], GAP)
  }
}

// Daylight behind frosted glass. The light that comes off things is worked out by cells, and seen
// from far off in large ones, where a thin sheet would hardly be there: so it is some way deep.
const daylight = (x0, z0, x1, z1, y, glow, deep = 1.25) => {
  for (let up = 0; up <= deep; up += 0.25) b.slab(x1 - x0, z1 - z0, { at: [(x0 + x1) / 2, y + up, (z0 + z1) / 2], turn: up ? 0 : [Math.PI, 0, 0], color: "#e9f0fa", glow, rough: 0.6 })
}

// ---------------------------------------------------------------- the hall
const [X0, X1] = HALL.x
const [Z0, Z1] = HALL.z
wall("x", [Z0 - 0.8, Z0], [X0 - 0.8, X1 + 0.8], HALL.glass)
wall("x", [Z1, Z1 + 0.8], [X0 - 0.8, X1 + 0.8], HALL.glass)
const INTO = 0.03 // a wall runs a little way into the one it meets, or its eased edge would draw a line in the corner
wall("z", [X1, X1 + 0.8], [Z0 - INTO, Z1 + INTO], HALL.glass, { doors: [DOOR] })
wall("z", [X0 - 0.8, X0], [Z0 - INTO, Z1 + INTO], HALL.glass)

// The skylights: deep wells, wider at the foot than at the glass, so that their sides catch the
// light on its way down. `lips` is what is left of the ceiling on each side [x-, x+, z-, z+]: none
// where the well stands against a wall, which then runs up past the ceiling into the light.
function well([x0, x1], [z0, z1], lips, lean, foot, glass) {
  const rim = (more) => [x0 + (lips[0] ? lips[0] + more : 0), x1 - (lips[1] ? lips[1] + more : 0), z0 + (lips[2] ? lips[2] + more : 0), z1 - (lips[3] ? lips[3] + more : 0)]
  const ring = ([a, c, d, e], y) => [[a, y, d], [c, y, d], [c, y, e], [a, y, e]]
  const soft = 0.018
  const rings = [ring([x0, x1, z0, z1], foot), ring(rim(-soft), foot), ring(rim(0), foot + soft), ring(rim(lean), glass), ring([x0, x1, z0, z1], glass)]
  const points = []
  for (let level = 0; level < rings.length - 1; level++) {
    for (let side = 0; side < 4; side++) {
      if (!lips[[2, 1, 3, 0][side]]) continue // the wall is there
      const [p, q, r, s] = [rings[level][side], rings[level][(side + 1) % 4], rings[level + 1][(side + 1) % 4], rings[level + 1][side]]
      points.push(...p, ...q, ...r, ...p, ...r, ...s)
    }
  }
  const built = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  built.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((points.length / 3) * 2), 2))
  built.computeVertexNormals()
  b.add(built, CEILING)
}
const BAY = 2.4
const RIB = 0.13 // half of what stands between two wells
const LEAN = 0.24
const lines = (from, to, first) => {
  const at = [from]
  for (let line = first; line < to - 0.5; line += BAY) if (line > from + 0.5) at.push(line)
  return [...at, to]
}
const across = lines(X0, X1, X1 - BAY * 5)
const down = lines(Z0, Z1, -BAY * 2.5)
// One of them is left open to the sky, four wells wide: the sun comes through it onto the title.
export const OPEN = { x: [X1 - BAY * 2, X1], z: [-BAY / 2, BAY * 1.5] }
well(OPEN.x, OPEN.z, [RIB, 0, RIB, RIB], 0, HALL.soffit, HALL.glass)
for (let i = 0; i < across.length - 1; i++) {
  for (let j = 0; j < down.length - 1; j++) {
    const [x, z] = [[across[i], across[i + 1]], [down[j], down[j + 1]]]
    if (x[0] > OPEN.x[0] - 0.1 && z[0] > OPEN.z[0] - 0.1 && z[1] < OPEN.z[1] + 0.1) continue
    well(x, z, [x[0] > X0 + 0.1 ? RIB : 0, x[1] < X1 - 0.1 ? RIB : 0, z[0] > Z0 + 0.1 ? RIB : 0, z[1] < Z1 - 0.1 ? RIB : 0], LEAN, HALL.soffit, HALL.glass)
    const over = (at, edge) => (Math.abs(at - edge) < 0.1 ? 0.5 : 0) // out over the walls, which end where it lies
    daylight(x[0] - over(x[0], X0), z[0] - over(z[0], Z0), x[1] + over(x[1], X1), z[1] + over(z[1], Z1), HALL.glass + 0.005, 2.5)
  }
}
// The wells are only their own sides: what stands between them is made solid, or the sun finds the seams.
const solid = (x0, z0, x1, z1, foot = HALL.soffit) => block(x0, foot + 0.05, z0, x1, foot + 1.6, z1, { color: "#000000", rough: 1 })
for (const x of across.slice(1, -1)) {
  if (x < OPEN.x[0] + 0.1) solid(x - 0.03, Z0, x + 0.03, Z1)
  else solid(x - 0.03, Z0, x + 0.03, OPEN.z[0]), solid(x - 0.03, OPEN.z[1], x + 0.03, Z1)
}
for (const z of down.slice(1, -1)) solid(X0, z - 0.03, z > OPEN.z[0] + 0.1 && z < OPEN.z[1] - 0.1 ? OPEN.x[0] : X1, z + 0.03)

// ---------------------------------------------------------------- the room the sun comes into
{
  const { x: [a, c], z: [d, e], height, glass } = SUN_ROOM
  wall("x", [d - 0.6, d], [a - INTO, c + 0.8], glass)
  wall("x", [e, e + 0.6], [a - INTO, c + 0.8], glass)
  wall("z", [c, c + 0.8], [d - INTO, e + INTO], glass, { doors: [{ ...DOOR, lined: true }] })
  // Its roof is the hall's, lower and wider set. Over the sculpture it is open to the sky, with one
  // slender beam across.
  const [n, o] = [13.6, 1.2]
  well([a, n], [d, o], [0, RIB, 0, RIB], 0, height, glass)
  block((a + n) / 2 - 0.07, glass - 0.45, d, (a + n) / 2 + 0.07, glass, o, { ...CEILING, edge: 0.006 })
  const bays = [[[a, (a + n) / 2], [o, e]], [[(a + n) / 2, n], [o, e]], ...[[d, -1.9], [-1.9, o], [o, e]].map((z) => [[n, c], z])]
  for (const [x, z] of bays) {
    well(x, z, [x[0] > a ? RIB : 0, x[1] < c ? RIB : 0, z[0] > d ? RIB : 0, z[1] < e ? RIB : 0], LEAN, height, glass)
    daylight(x[0] - (x[0] > a ? 0 : 0.5), z[0] - (z[0] > d ? 0 : 0.5), x[1] + (x[1] < c ? 0 : 0.5), z[1] + (z[1] < e ? 0 : 0.5), glass + 0.005, 0.75) // no higher, or it would keep the sun off the sculpture
  }
  solid(n - 0.03, d, n + 0.03, e, height)
  solid(a, o - 0.03, c, o + 0.03, height)
  solid((a + n) / 2 - 0.03, o, (a + n) / 2 + 0.03, e, height)
  solid(n, -1.93, c, -1.87, height)
}

// ---------------------------------------------------------------- the dark room
{
  const { x: [a, c], z: [d, e], height } = DARK_ROOM
  wall("x", [d - 0.6, d], [a - INTO, c + 1.2], height, { stuff: DARK })
  wall("x", [e, e + 0.6], [a - INTO, c + 1.2], height, { stuff: DARK })
  wall("z", [a - 0.6, a], [SUN_ROOM.z[1] + 0.5, e + 0.6], height, { stuff: DARK }) // it is longer than the sun room
  block(a - 0.6, height, d - 0.6, c + 1.2, height + 0.5, e + 0.6, DARK)
  // The wall the field is cut into is all but black: the sides of the opening are lit (Works.js).
  const [w, h] = FIELD.size
  const NIGHT = { ...DARK, color: "#2b2827" }
  const [, y, z] = FIELD.at
  block(c, FOOT, d, c + 0.3, height, z - w / 2, NIGHT)
  block(c, FOOT, z + w / 2, c + 0.3, height, e, NIGHT)
  block(c, FOOT, z - w / 2, c + 0.3, y - h / 2, z + w / 2, NIGHT)
  block(c, y + h / 2, z - w / 2, c + 0.3, height, z + w / 2, NIGHT)
  block(c + 0.9, FOOT, d, c + 1.2, height, e, { ...DARK, color: "#101012" })
  // The back of the sun room's wall is dark on this side, and the door is lined with black steel.
  for (const [z0, z1, y0, y1] of [[d, -DOOR.width / 2, REVEAL, height], [DOOR.width / 2, e, REVEAL, height], [-DOOR.width / 2, DOOR.width / 2, DOOR.head, height]]) block(a, y0, z0, a + 0.012, y1, z1, DARK)
  const plate = 0.014
  const LINING = { color: "#17181a", rough: 0.5 }
  for (const side of [-1, 1]) block(a - 0.83, 0, side * DOOR.width / 2 - (side > 0 ? plate : 0), a + 0.04, DOOR.head, side * DOOR.width / 2 + (side > 0 ? 0 : plate), LINING)
  block(a - 0.83, DOOR.head - plate, -DOOR.width / 2, a + 0.04, DOOR.head, DOOR.width / 2, LINING)
}

// Only the far side of a thing is seen by the sun, so in a corner, where the two walls' near sides
// meet, a line of it would come through: each wall it meets has something black inside.
{
  const core = (x0, z0, x1, z1, high, foot = 0.06) => block(x0, foot, z0, x1, high, z1, { color: "#000000", rough: 1 })
  const cut = (x, [z0, z1], high) => {
    core(x, z0, x + 0.1, -DOOR.width / 2 - 0.1, high)
    core(x, DOOR.width / 2 + 0.1, x + 0.1, z1, high)
    core(x, -DOOR.width / 2 - 0.1, x + 0.1, DOOR.width / 2 + 0.1, high, DOOR.head + 0.1)
  }
  core(X0 - 0.7, Z1 + 0.35, X1 + 0.7, Z1 + 0.45, HALL.glass - 0.1)
  core(X0 - 0.45, Z0 - 0.4, X0 - 0.35, Z1 + 0.4, HALL.glass - 0.1)
  cut(X1 + 0.35, [Z0, Z1], HALL.glass - 0.1)
  core(X1 + 0.5, SUN_ROOM.z[1] + 0.25, SUN_ROOM.x[1] + 0.5, SUN_ROOM.z[1] + 0.35, SUN_ROOM.glass - 0.1)
  cut(SUN_ROOM.x[1] + 0.35, SUN_ROOM.z, SUN_ROOM.glass - 0.1)
  core(DARK_ROOM.x[0], DARK_ROOM.z[1] + 0.25, DARK_ROOM.x[1] + 1.1, DARK_ROOM.z[1] + 0.35, DARK_ROOM.height)
  core(DARK_ROOM.x[0] + 0.1, DARK_ROOM.z[0] - 0.5, DARK_ROOM.x[1] + 1.1, DARK_ROOM.z[1] + 0.5, DARK_ROOM.height + 0.3, DARK_ROOM.height + 0.2)
}

// ---------------------------------------------------------------- the floor
// Wide oak boards, laid along the way the visitor walks, each with a tone of its own.
{
  const WIDE = 0.24
  const oak = new THREE.Color()
  const rows = Math.ceil((Z1 - Z0 + 1.6) / WIDE)
  for (let row = 0; row < rows; row++) {
    const z = Z0 - 0.8 + (row + 0.5) * WIDE
    const end = Math.abs(z) < 5.4 ? DARK_ROOM.x[0] - 0.4 : X1 + 0.8
    let x = X0 - 0.8 - random() * 2.4
    while (x < end) {
      const long = Math.min(2.1 + random() * 1.9, end - x)
      oak.set("#cc9c60").offsetHSL((random() - 0.5) * 0.006, (random() - 0.5) * 0.05, (random() - 0.5) * 0.075)
      b.box(long - 0.003, 0.02, WIDE - 0.003, { at: [x + long / 2, -0.02, z], color: `#${oak.getHexString()}`, is: "wood", rough: 0.36, vary: 0.1, bump: 0.3, dark: 0.74, light: 1.08 })
      x += long
    }
  }
  block(X0 - 0.8, -0.2, Z0 - 0.8, DARK_ROOM.x[0] - 0.4, -0.021, Z1 + 0.8, { color: "#1a120b", rough: 1 })
  block(DARK_ROOM.x[0] - 0.4, -0.2, DARK_ROOM.z[0] - 0.6, DARK_ROOM.x[1] + 1.2, 0, DARK_ROOM.z[1] + 0.6, { color: "#3a393b", is: "concrete", rough: 0.22, bump: 0.2 })
}

// The reflection in the floor looks a little past the foot of each wall, where outside there would be
// only bright sky: so the ground out there is dark, and lies a hair higher than the floor, whose
// reflection sees it from below.
{
  const [near, far, last, beyond] = [X0 - 0.76, X1 + 0.76, DARK_ROOM.x[0] - 0.56, DARK_ROOM.x[1] + 1.16]
  for (const [x0, z0, x1, z1] of [
    [-60, -60, near, 60], [beyond, -60, 90, 60], [near, -60, far, Z0 - 0.76], [near, Z1 + 0.76, far, 60],
    [far, -60, beyond, SUN_ROOM.z[0] - 0.56], [far, SUN_ROOM.z[1] + 0.56, last, 60], [last, DARK_ROOM.z[1] + 0.56, beyond, 60],
  ]) block(x0, 0.006, z0, x1, 0.026, z1, GAP)
}

// ---------------------------------------------------------------- what stands in the hall
// The bench: staves of pale oak on two frames of black steel.
export const BENCH = [5.3, 0, 4.25]
b.group({ at: BENCH }, () => {
  for (let stave = -2; stave <= 2; stave++) b.box(0.092, 0.055, 2.6, { at: [stave * 0.102, 0.39, 0], color: ["#cba673", "#c9a26d", "#d0ab78", "#c69f6b", "#cda874"][stave + 2], is: "wood", rough: 0.44, dark: 0.8, light: 1.06, edge: 0.006 })
  for (const z of [-0.95, 0.95]) {
    b.box(0.5, 0.012, 0.07, { at: [0, 0, z], ...STEEL, edge: 0.002 })
    b.box(0.5, 0.012, 0.07, { at: [0, 0.378, z], ...STEEL, edge: 0.002 })
    for (const x of [-0.244, 0.244]) b.box(0.012, 0.39, 0.07, { at: [x, 0, z], ...STEEL, edge: 0.002 })
  }
  b.box(0.05, 0.03, 1.9, { at: [0, 0.35, 0], ...STEEL, edge: 0.003 })
})
// Someone has been drawing Tide, and left the book open on it.
export const BOOK = { at: [BENCH[0] - 0.03, 0.445, 3.74], turn: facing.west + 0.22, study: { at: [-0.112, 0.0246, -0.03], size: [0.17, 0.12] } }
b.group(BOOK, () => {
  b.box(0.47, 0.006, 0.315, { color: "#141416", rough: 0.8, is: "linen", edge: 0.002 })
  for (const side of [-1, 1]) b.box(0.222, 0.017, 0.3, { at: [side * 0.112, 0.007, 0], color: "#f0ebdf", rough: 0.95, edge: 0.004 })
  b.cylinder(0.0036, 0.0036, 0.165, { at: [0.05, 0.0282, 0.05], turn: [0, 0.6, -Math.PI / 2], color: "#d8401a", rough: 0.4, sides: 6 })
  for (const [z, long] of [[-0.09, 0.14], [-0.075, 0.12], [-0.06, 0.145], [-0.045, 0.06]]) b.box(long, 0.0004, 0.0016, { at: [0.035 + long / 2, 0.0241, z], color: "#4a4a4e", rough: 1, edge: 0 })
})
// Another, black all through, in the dark room: a place to sit and wait for the colour to change.
b.group({ at: [24.1, 0, -0.9] }, () => {
  const OAK = { color: "#2a211b", is: "wood", rough: 0.5, dark: 0.8, light: 1.1 }
  b.box(0.46, 0.07, 2.2, { at: [0, 0.36, 0], ...OAK, edge: 0.006 })
  for (const z of [-0.8, 0.8]) b.box(0.4, 0.36, 0.06, { at: [0, 0, z], ...OAK, edge: 0.004 })
})
// The canvases themselves, on their stretchers: what the light sees of them.
for (const { at, turn, size: [w, h], tone } of WORKS) b.group({ at: [at[0], at[1] - h / 2, at[2]], turn }, () => b.box(w, h, 0.045, { at: [0, 0, -0.0235], color: tone, rough: 0.8, edge: 0.004 }))

// A small printed label beside each of the others. Tide's is the page's own.
for (const [id, side] of [["north", -1], ["weir", -1], ["kiln", 1], ["salt", -1]]) {
  const { at, turn, size: [w] } = work(id)
  b.group({ at: [at[0], 1.12, at[2]], turn }, () => b.group({ at: [side * (w / 2 + 0.2), 0, -0.068] }, () => {
    b.box(0.15, 0.1, 0.006, { color: "#f4f1ea", rough: 0.9, edge: 0.001 })
    for (const [y, long, high] of [[0.074, 0.05, 0.006], [0.056, 0.11, 0.0025], [0.047, 0.1, 0.0025], [0.038, 0.115, 0.0025], [0.029, 0.07, 0.0025]]) b.box(long, high, 0.0006, { at: [long / 2 - 0.062, y, 0.0033], color: "#2a2a2c", rough: 1, edge: 0 })
  }))
}

// ---------------------------------------------------------------- the sculpture, in the sun
export const BRONZE = [12.0, 0, -3.1]
export const STONE = [14.3, 0, -3.1]
b.group({ at: BRONZE, turn: 0.06 }, () => {
  b.box(0.42, 0.03, 0.42, GAP)
  b.box(0.5, 0.86, 0.5, { at: [0, 0.03, 0], ...PLASTER, color: "#e9e5db", edge: 0.004 })
  b.cylinder(0.13, 0.13, 0.03, { at: [0, 0.89, 0], ...STEEL, edge: 0.003, sides: 40 })
  for (const { geometry, colours } of leaves()) b.add(geometry, { at: [0, 0.915, 0], turn: 2.2, colours, is: "cast", metal: 1, rough: 0.32, bump: 0.3, wrap: { u: 1.5, v: 0.8, ends: true } })
})
b.group({ at: STONE, turn: -0.25 }, () => {
  b.box(1.04, 0.03, 0.72, GAP)
  b.box(1.12, 0.36, 0.8, { at: [0, 0.03, 0], ...PLASTER, color: "#e9e5db", edge: 0.004 })
  const { geometry, colours } = hollowed()
  b.add(geometry, { at: [-0.04, 0.388, 0], colours, is: "marble", with: "#b8a98d", rough: 0.5, bump: 0.5, size: 0.8, wrap: { u: 2.4, v: 1.3, ends: true } })
})
// Three blades on one wire: how high each hangs, how large it is, and how it turns (Works.js).
export const HANGS = { at: [13.25, 0, -2.7], blades: [{ y: 3.08, size: 1, from: 0.35, pace: 0.05 }, { y: 2.67, size: 0.74, from: 1.5, pace: -0.075 }, { y: 2.34, size: 0.52, from: 2.5, pace: 0.11 }] }
b.cylinder(0.0022, 0.0022, SUN_ROOM.glass - 2.34, { at: [HANGS.at[0], 2.34, HANGS.at[2]], color: "#17181a", rough: 0.5, sides: 6 })

export const BUILT = b.geometry()

const h = createBuilder()
{
  const { geometry, colours } = blade()
  h.add(geometry, { colours, rough: 0.38, is: "painted", bump: 0.15, through: 0.35, wrap: { u: 1.8, v: 0.24, ends: true } })
}
export const BLADE = h.geometry()

// The title, on the wall: just where the page's own stands (.journey-panel--hero h1 in app/site.css), so that the
// one is seen to become the other. In another typeface, or at another size, both have to be placed again.
export const ASSETS = [
  { text: "Come", at: [X1 - 0.006, 3.556, -4.153], turn: facing.west, width: 5.227, color: "#17181b", weight: 500, px: 420 },
  { text: "closer", at: [X1 - 0.006, 2.078, -3.837], turn: facing.west, width: 5.114, color: "#17181b", weight: 500, px: 420 },
]
export const MIRROR = { y: 0, strength: 1, scale: 0.6, reach: 0.02 }
export const PANELS = [{ at: [FIELD.at[0] - 0.3, FIELD.at[1], FIELD.at[2]], to: [0, FIELD.at[1], FIELD.at[2]], size: FIELD.size, color: "#ff4a14", power: 3 }]
export const SETTING = {
  sun: 1, ambient: 1, fog: 0, shadow: [11.5, 11.5], soft: 1.2, sunAt: 40, bias: [-0.0001, 0.012], near: 0.05, sunY: 0.5, shade: 0.45,
  shadeBox: [X0 - 0.9, -0.3, Z0 - 0.9, DARK_ROOM.x[1] + 1.3, 8, Z1 + 0.9], bounce: 1.7, rim: 0,
  clouds: { cover: 0.56, tall: 0.3, size: 0.32, drift: 0.6, soft: 0.7 }, // small, for they are seen straight overhead
  picture: { exposure: 1.18, contrast: 1.08, colour: 1.06, bloom: 0.3, reach: 0.4, corners: 0.4, vignette: 0.12 },
}
export const EVERYTHING = 4
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const LAMPS = []
