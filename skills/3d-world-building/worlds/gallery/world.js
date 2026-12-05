// A small gallery: a long hall under a skylight, six framed works on its walls, a piece on a
// plinth, a bench, and through a doorway at the far end a second room with one long work of its
// own. It is here as the example of the effects kit: the works hang in the world as pictures
// (ASSETS), and the same pictures are shown again in the page, where the scene draws them so
// they ripple (effects/Picture.js). Every work is an SVG written by hand in public/works/.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up. The visitor comes in at the +z end and walks toward -z.
import { createBuilder } from "./build.js"

// The world's own colours: white walls, a floor of limed oak (pale and greyed: a honey oak lit
// warm from above came out apricot, and took the colour from the works), and the dark steel of
// the fittings. The works bring the colour.
const PAINT = {
  wall: "#f4f0e8", skirting: "#d9d3c8", ceiling: "#f6f2ea", well: "#e8e2d6",
  oak: "#cbc3b4", steel: "#2b2d31", frame: "#1d1e21", frameOak: "#b5a58b", mat: "#f7f4ee",
  plinth: "#f3efe7", cobalt: "#2f55d4", saffron: "#f0b429", track: "#34363b", lamp: "#fff3dc",
}

// The oak's tones, a few per cent apart.
const OAK = [PAINT.oak, "#c6beaf", "#d0c8b9", "#c3bbab"]

// The hall: 9 m across (x), 18 m long (z), 4.4 m high. The room beyond: 8 by 8.
const HALF = 4.5
const NEAR = 8
const FAR = -10
const HIGH = 4.4
const BEYOND = -18
const INNER = HALF - 0.1 // the face of a side wall

// The places the journeys name.
export const DOOR = { x: 0, z: FAR, width: 2.0, head: 3.0 }
export const PLINTH = { x: 1.2, z: 1.0, top: 1.0 }
export const SCULPTURE = [PLINTH.x, PLINTH.top + 0.55, PLINTH.z] // the middle of the ring
export const BENCH = { x: 1.6, z: -3.5 }
export const EVERYTHING = 3.9

// The works: which picture, where on which wall, how wide. Height comes from the picture.
// x is the face of the wall; `face` is the way the picture looks.
const WEST = { x: -INNER, face: 1 }
const EAST = { x: INNER, face: -1 }
export const WORKS = {
  fields: { file: "fields", wall: WEST, z: 4.2, width: 1.2, ratio: 1.25 },
  bands: { file: "bands", wall: WEST, z: -0.2, width: 1.5, ratio: 0.8 },
  orbits: { file: "orbits", wall: WEST, z: -4.6, width: 1.2, ratio: 1.25 },
  squares: { file: "squares", wall: EAST, z: 4.4, width: 1.3, ratio: 1 },
  horizon: { file: "horizon", wall: EAST, z: 0, width: 1.2, ratio: 1.25 },
  cutouts: { file: "cutouts", wall: EAST, z: -4.6, width: 1.2, ratio: 1.25 },
}
export const MERIDIAN = { file: "meridian", at: [0, 1.75, BEYOND + 0.1 + 0.045], width: 4.0, ratio: 0.4 }
const HUNG = 1.6 // the middle of every work, from the floor

// Where a work's middle is, a little off the wall: what a journey looks at.
export const workAt = (name) => {
  const work = WORKS[name]
  return [work.wall.x + work.wall.face * 0.05, HUNG, work.z]
}

const b = createBuilder()

// ---------------------------------------------------------------- the hall
// Oak boards 14 cm wide running the length of the room. Boards of one floor differ a little,
// and not in turn: each takes one of four close tones (a few per cent apart), picked by a
// fixed scramble of its number so the floor is the same on every load.
b.box(HALF * 2, 0.1, NEAR - BEYOND, { at: [0, -0.1, (NEAR + BEYOND) / 2], color: PAINT.oak })
const BOARD = 0.14
for (let index = 0, x = -HALF + BOARD / 2; x < HALF; index++, x += BOARD) {
  const tone = OAK[Math.floor(((Math.abs(Math.sin(index * 12.9898) * 43758.5453) % 1) * OAK.length))]
  if (tone !== PAINT.oak) b.slab(BOARD, NEAR - BEYOND, { at: [x, 0.003, (NEAR + BEYOND) / 2], color: tone })
}
b.wall([-HALF, NEAR], [HALF, NEAR], HIGH, { color: PAINT.wall })
b.wall([HALF, NEAR], [HALF, FAR], HIGH, { color: PAINT.wall })
b.wall([-HALF, FAR], [-HALF, NEAR], HIGH, { color: PAINT.wall })
// The end wall, with the doorway through to the room beyond.
b.wall([HALF, FAR], [-HALF, FAR], HIGH, { color: PAINT.wall, openings: [{ at: HALF - DOOR.width / 2, width: DOOR.width, head: DOOR.head }] })
// An oak casing round the doorway, on the hall's side.
b.box(0.12, DOOR.head + 0.12, 0.04, { at: [DOOR.x - DOOR.width / 2 - 0.06, 0, FAR + 0.12], color: PAINT.frameOak })
b.box(0.12, DOOR.head + 0.12, 0.04, { at: [DOOR.x + DOOR.width / 2 + 0.06, 0, FAR + 0.12], color: PAINT.frameOak })
b.box(DOOR.width + 0.24, 0.12, 0.04, { at: [DOOR.x, DOOR.head, FAR + 0.12], color: PAINT.frameOak })
// The wall text beside the doorway, as a gallery sets it in vinyl: a title and a paragraph. They
// are rules and not letters, which is what a paragraph is from across a room: a grey block with
// a ragged right edge.
b.box(0.62, 0.07, 0.006, { at: [2.06, 1.86, FAR + 0.103], color: PAINT.frame })
;[0.86, 0.9, 0.8, 0.88, 0.74, 0.9, 0.84, 0.52].forEach((width, line) => b.box(width, 0.022, 0.006, { at: [1.75 + width / 2, 1.72 - line * 0.065, FAR + 0.103], color: PAINT.steel }))
// A shadow gap of skirting round the floor.
for (const x of [-INNER + 0.01, INNER - 0.01]) b.box(0.02, 0.09, NEAR - FAR - 0.2, { at: [x, 0, (NEAR + FAR) / 2], color: PAINT.skirting })

// The ceiling, with a long slot down the middle open to the sky, a light well round it, and
// thin steel bars across it.
const SLOT = 0.9 // half its width
const SLOT_ENDS = [6, -8]
for (const side of [-1, 1]) b.box(HALF - SLOT + 0.1, 0.15, NEAR - FAR, { at: [side * (SLOT + (HALF - SLOT) / 2), HIGH, (NEAR + FAR) / 2], color: PAINT.ceiling })
b.box(SLOT * 2, 0.15, NEAR - SLOT_ENDS[0], { at: [0, HIGH, (NEAR + SLOT_ENDS[0]) / 2], color: PAINT.ceiling })
b.box(SLOT * 2, 0.15, SLOT_ENDS[1] - FAR, { at: [0, HIGH, (SLOT_ENDS[1] + FAR) / 2], color: PAINT.ceiling })
for (const side of [-1, 1]) b.box(0.06, 0.8, SLOT_ENDS[0] - SLOT_ENDS[1], { at: [side * SLOT, HIGH + 0.15, (SLOT_ENDS[0] + SLOT_ENDS[1]) / 2], color: PAINT.well })
for (const z of SLOT_ENDS) b.box(SLOT * 2, 0.8, 0.06, { at: [0, HIGH + 0.15, z], color: PAINT.well })
for (let z = SLOT_ENDS[1] + 1.4; z < SLOT_ENDS[0]; z += 1.4) b.box(SLOT * 2, 0.05, 0.05, { at: [0, HIGH + 0.9, z], color: PAINT.steel })

// Lighting track along each side of the ceiling, a lamp over each work.
for (const side of [-1, 1]) {
  b.box(0.05, 0.04, NEAR - FAR - 2, { at: [side * 2.9, HIGH - 0.04, (NEAR + FAR) / 2], color: PAINT.track })
  for (const work of Object.values(WORKS).filter((each) => Math.sign(each.wall.x) === side)) {
    b.cylinder(0.012, 0.012, 0.22, { at: [side * 2.9, HIGH - 0.26, work.z], color: PAINT.track, sides: 6 })
    b.cylinder(0.05, 0.06, 0.16, { at: [side * 2.95, HIGH - 0.4, work.z], turn: [0, 0, side * 0.7], color: PAINT.track, sides: 12 })
    b.cylinder(0.045, 0.045, 0.01, { at: [side * 3.0, HIGH - 0.45, work.z], turn: [0, 0, side * 0.7], color: PAINT.lamp, sides: 12, glow: 0.8 })
  }
}

// ---------------------------------------------------------------- the works' frames
// Each work hangs in a frame a little proud of the wall, on a mat; its picture is drawn on
// the mat (ASSETS, below).
const frame = (centre, width, height, along, face, color) => {
  const [x, y, z] = centre
  const depth = 0.05
  const rim = 0.045
  // `along` is the wall's direction (z for the side walls, x for the end walls).
  const piece = (u, v, w, h) => {
    const at = along === "z" ? [x + face * depth / 2, y + v - h / 2, z + u] : [x + u, y + v - h / 2, z + face * depth / 2]
    const size = along === "z" ? [depth, h, w] : [w, h, depth]
    b.box(...size, { at, color })
  }
  piece(0, height / 2 + rim / 2, width + rim * 2, rim)
  piece(0, -height / 2 - rim / 2, width + rim * 2, rim)
  piece(-width / 2 - rim / 2, 0, rim, height)
  piece(width / 2 + rim / 2, 0, rim, height)
  // The mat: a white margin round the picture, set in the frame.
  const mat = along === "z" ? [0.03, height, width] : [width, height, 0.03]
  b.box(...mat, { at: along === "z" ? [x + face * 0.015, y - height / 2, z] : [x, y - height / 2, z + face * 0.015], color: PAINT.mat })
}
export const MARGIN = 0.12 // the mat shows this much round each picture
for (const [name, work] of Object.entries(WORKS)) {
  const height = work.width * work.ratio
  frame([work.wall.x, HUNG, work.z], work.width + MARGIN * 2, height + MARGIN * 2, "z", work.wall.face, name === "squares" || name === "horizon" ? PAINT.frameOak : PAINT.frame)
}

// ---------------------------------------------------------------- the plinth and its piece
// A white plinth, and on it a ring of blue steel standing on edge with a yellow ball at rest
// in its foot.
b.box(0.7, PLINTH.top, 0.7, { at: [PLINTH.x, 0, PLINTH.z], color: PAINT.plinth })
b.box(0.34, 0.03, 0.2, { at: [PLINTH.x, PLINTH.top, PLINTH.z], color: PAINT.steel })
const RING = 0.46
const ring = []
for (let step = 0; step < 16; step++) {
  const angle = (step / 16) * Math.PI * 2
  ring.push([Math.sin(angle) * RING, Math.cos(angle) * RING, 0])
}
b.group({ at: [PLINTH.x, PLINTH.top + 0.03 + 0.07 + RING, PLINTH.z], turn: 0.5 }, () => {
  b.tube(ring, 0.07, { color: PAINT.cobalt, sides: 14, closed: true })
})
b.ball(0.15, { at: [PLINTH.x, PLINTH.top + 0.03 + 0.07 + 0.15 + 0.06, PLINTH.z], color: PAINT.saffron, detail: 3 })

// ---------------------------------------------------------------- the bench
// Oak on dark steel, set along the room.
b.group({ at: [BENCH.x, 0, BENCH.z] }, () => {
  b.box(0.48, 0.07, 2.4, { at: [0, 0.4, 0], color: PAINT.oak })
  for (const z of [-0.95, 0.95]) {
    for (const x of [-0.19, 0.19]) b.box(0.04, 0.4, 0.04, { at: [x, 0, z], color: PAINT.steel })
    b.box(0.42, 0.04, 0.04, { at: [0, 0.36, z], color: PAINT.steel })
  }
})

// ---------------------------------------------------------------- the room beyond
// Narrower than the hall, the same height, with a square skylight of its own over the long
// work on its far wall, and a low bench in front of it.
const ROOM = 4
const BENCH_BEYOND = -16.3 // in front of the long work, far enough in to stand whole in the room's views
// A lamp on a short track, toward the side wall the skylight leaves in shade, so that wall reads
// as white in soft shade, not grey.
const LAMP_BEYOND = [-2.3, HIGH - 0.5, -15.2] // clear of the skylight's opening
b.wall([ROOM, FAR], [ROOM, BEYOND], HIGH, { color: PAINT.wall })
b.wall([ROOM, BEYOND], [-ROOM, BEYOND], HIGH, { color: PAINT.wall })
b.wall([-ROOM, BEYOND], [-ROOM, FAR], HIGH, { color: PAINT.wall })
const OPEN = [-1.3, 1.3, -15.6, -12.4] // the skylight: x from, to; z from, to
b.box(ROOM * 2, 0.15, OPEN[2] - BEYOND, { at: [0, HIGH, (BEYOND + OPEN[2]) / 2], color: PAINT.ceiling })
b.box(ROOM * 2, 0.15, FAR - OPEN[3], { at: [0, HIGH, (OPEN[3] + FAR) / 2], color: PAINT.ceiling })
for (const side of [-1, 1]) b.box(ROOM - OPEN[1], 0.15, OPEN[3] - OPEN[2], { at: [side * (OPEN[1] + (ROOM - OPEN[1]) / 2), HIGH, (OPEN[2] + OPEN[3]) / 2], color: PAINT.ceiling })
for (const x of [OPEN[0], OPEN[1]]) b.box(0.06, 0.8, OPEN[3] - OPEN[2], { at: [x, HIGH + 0.15, (OPEN[2] + OPEN[3]) / 2], color: PAINT.well })
for (const z of [OPEN[2], OPEN[3]]) b.box(OPEN[1] - OPEN[0], 0.8, 0.06, { at: [0, HIGH + 0.15, z], color: PAINT.well })
frame([0, MERIDIAN.at[1], BEYOND + 0.1], MERIDIAN.width + MARGIN * 2, MERIDIAN.width * MERIDIAN.ratio + MARGIN * 2, "x", 1, PAINT.frame)
b.group({ at: [0, 0, BENCH_BEYOND] }, () => {
  b.box(2.0, 0.08, 0.5, { at: [0, 0.38, 0], color: PAINT.oak })
  for (const x of [-0.8, 0.8]) b.box(0.08, 0.38, 0.44, { at: [x, 0, 0], color: PAINT.steel })
})

b.box(0.05, 0.04, 2.4, { at: [LAMP_BEYOND[0], HIGH - 0.04, LAMP_BEYOND[2] - 0.4], color: PAINT.track })
b.cylinder(0.012, 0.012, 0.22, { at: [LAMP_BEYOND[0], HIGH - 0.26, LAMP_BEYOND[2]], color: PAINT.track, sides: 6 })
b.cylinder(0.05, 0.06, 0.16, { at: [LAMP_BEYOND[0] - 0.05, HIGH - 0.4, LAMP_BEYOND[2]], turn: [0, 0, -0.7], color: PAINT.track, sides: 12 })

export const BUILT = b.geometry()

// The works themselves, drawn on their mats.
export const ASSETS = [
  ...Object.values(WORKS).map((work) => ({ image: `/works/${work.file}.svg`, at: [work.wall.x + work.wall.face * 0.045, HUNG, work.z], turn: (work.wall.face * Math.PI) / 2, width: work.width, px: 1024 })),
  { image: `/works/${MERIDIAN.file}.svg`, at: MERIDIAN.at, turn: 0, width: MERIDIAN.width, px: 1600 },
]

// A lamp over each work, warm against the daylight from above.
export const LAMPS = [
  ...Object.values(WORKS).map((work) => ({ at: [Math.sign(work.wall.x) * 3.1, HIGH - 0.5, work.z], color: PAINT.lamp, power: 3, reach: 5 })),
  { at: LAMP_BEYOND, color: PAINT.lamp, power: 5, reach: 7 },
]

// A room lit from above: the sun stands high over the skylights, the air is clear, shadows are
// worked out over the room, and the camera may stand close to things.
// The walls stand upright under a sun from above, so most of their light is the room's own:
// enough of it that white walls read white, with the floor a tone below them.
export const SETTING = { sun: 0.8, ambient: 1.85, fog: 0, shadow: [12, 16], sunAt: 40, bias: [-0.0003, 0.02], near: 0.05, sunY: 1.6 }

// Dust turning in the light from the skylight.
export const AIR = [{ kind: "dust", count: 160, box: [8, 4, 18], band: [0.3, 4.2], size: 0.02, drift: 0.12, fall: -0.01, color: "#fff6e4", shy: 0.1 }]

export const TERRAIN = null
export const SCATTER = []
export const WATER = []
