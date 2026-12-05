// A desk at evening: a walnut top under a lamp, the things a person works with, and the window
// behind it going blue. It is here as an example of a small world, where the visitor is small
// among the objects. It differs from a room in one way that matters: the scale. The engine works
// in metres, and its near plane, its shadow range and its dust are set for things a metre or
// more away, so a tabletop built at life size has a camera that clips the pencils. This one is
// built at ten times life (a mug is a metre tall, a pencil nearly two), which lets the camera
// stand among the things on the desk as it would among the tables of a cafe.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Units are
// metres of the world (a tenth of a metre of the real desk), y up, the top of the desk at y = 0.
// The window is in the wall behind the desk (-z); whoever sits here sits at its front edge (+z).
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { createNoise } from "./terrain.js"

// The world's own colours: they belong to the place. The theme changes only the light on them.
const PAINT = {
  walnut: ["#7b5236", "#664229", "#8a5f3f", "#573722"], grainDark: "#3f2716", seam: "#2c1a10", edge: "#4a2f1e",
  floor: "#2a211b", wall: "#535a63", trim: "#d8cfbf", brass: "#b8893d", brassDark: "#8a6630",
  shade: "#c0924a", shadeIn: "#f7e6c4", bulb: "#fff1d0",
  paper: "#f2e9d7", rule: "#b9c1cb", ink: "#33416a", cloth: "#284262", ribbon: "#8c2f27",
  pen: "#151a26", nib: "#d1aa54",
  pencils: ["#d8a535", "#2f5b45", "#c4956a", "#a8392f", "#23262b"], wood: "#d9b48a", lead: "#2b2b2e", ferrule: "#b9b2a4", eraser: "#c98272",
  cup: "#3b5a4a", mug: "#e4d9c6", mugRim: "#6b4a34", coffee: "#3a2216",
  alloy: "#a9adb2", alloyDark: "#7d8187", key: "#2a2c31", bezel: "#121419", screen: "#2b4566", line: "#cfdced", lineDim: "#7f97b4",
  pot: "#b4643e", potDark: "#94502f", soil: "#33251b", leaf: ["#4f7f45", "#5f9150", "#41703c"], stem: "#5d7d3c",
  books: ["#7d2f28", "#c39036", "#3e5a7a", "#2f5240", "#d9cdb4", "#262a31"], pages: "#efe4cc", gilt: "#d8bd7c",
  lens: "#b9c4c9", frame: "#2b2420",
  street: "#3a404a", facade: ["#7f90b0", "#8c94ae", "#7489a8", "#9196aa", "#8492b0"], dark: "#2b3340", lit: "#ffd99e", litCool: "#d8e6ff",
  roof: "#4a515c", lamp: "#ffd79a",
}

const random = seeded(20261129)
const between = (low, high) => low + (high - low) * random()
const noise = createNoise(7)
const fract = (value) => value - Math.floor(value)
const tone = new THREE.Color()
const mixed = (from, to, amount) => tone.set(from).lerp(new THREE.Color(to), Math.min(1, Math.max(0, amount))).getHex()

// The desk: 1.6 m by 0.8 m of the real thing, against the wall under the window.
export const DESK = { x: 8, z: 4 }
const WALL = -4.05 // the face of the wall behind the desk
const FLOOR = -7.5 // a desk stands 75 cm high
// The places the journeys name.
export const NOTEBOOK = { at: [-0.4, 0, 1.75], turn: -0.08, top: 0.19 }
export const LAPTOP = { at: [2.7, 0, -1.65], turn: -0.2 }
export const MUG = { at: [3.35, 0, 1.95] }
export const CUP = { at: [-3.9, 0, -2.45] }
export const PLANT = { at: [5.15, 0, -2.7] }
export const STACK = { at: [5.95, 0, 0.95] }
export const SHELF = { from: 6.15, to: 7.85, z: WALL }
export const WINDOW = { from: -6.1, to: 4.9, sill: 1.1, head: 16.5 }
export const EVERYTHING = 3.9

const b = createBuilder()

// ---------------------------------------------------------------- the desk
// The top is four boards of walnut, their grain worked out point by point: broad bands of lighter
// and darker wood that wander along the board, fine dark lines through them, a seam between
// boards. The grain runs the length of the desk, so the sheet is finely divided across it only.
b.box(DESK.x * 2, 0.4, DESK.z * 2, { at: [0, -0.403, 0], color: PAINT.edge })
b.add(new THREE.PlaneGeometry(DESK.x * 2, DESK.z * 2, 32, 160).rotateX(-Math.PI / 2), {
  paint(x, y, z) {
    const board = Math.min(3, Math.floor((z + DESK.z) / 2))
    const across = z + DESK.z - board * 2
    if (across < 0.03 || across > 1.97) return PAINT.seam
    const wander = 0.3 * Math.sin(x * 0.17 + board * 2.1) + 0.12 * Math.sin(x * 0.43 + board * 5.3) + 0.5 * (noise.layered(x * 0.07 + board * 9, board * 3, 2) - 0.5)
    const ring = (across + wander) * 2.4 + board * 0.37
    const band = 0.5 + 0.5 * Math.sin(ring * Math.PI * 2 * 0.31 + noise.layered(x * 0.11, board + 0.5, 2) * 3)
    const base = mixed(PAINT.walnut[board % 4], PAINT.walnut[(board + 1) % 4], band * 0.7)
    const line = Math.abs(fract(ring) - 0.5) * 2
    return line > 0.86 ? mixed(base, PAINT.grainDark, (line - 0.86) * 5) : base
  },
})
// Legs and the apron under the top, only ever seen at the edges of the view.
for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.7, -FLOOR - 0.4, 0.7, { at: [sx * (DESK.x - 0.6), FLOOR, sz * (DESK.z - 0.55)], color: PAINT.edge })
b.box(DESK.x * 2 - 1.4, 1.1, 0.25, { at: [0, -1.5, DESK.z - 0.4], color: PAINT.edge })
b.box(5.2, 0.9, 0.08, { at: [-3.6, -1.4, DESK.z - 0.25], color: PAINT.walnut[1] })
b.ball(0.12, { at: [-3.6, -0.95, DESK.z - 0.16], color: PAINT.brass, detail: 1 })

// ---------------------------------------------------------------- the room
b.box(62, 0.1, 42, { at: [0, FLOOR - 0.1, 14], color: PAINT.floor })
b.wall([-34, WALL - 1], [34, WALL - 1], 30, {
  thick: 2, base: FLOOR, color: PAINT.wall,
  openings: [{ at: 34 + WINDOW.from, width: WINDOW.to - WINDOW.from, sill: WINDOW.sill - FLOOR, head: WINDOW.head - FLOOR }],
})
b.wall([-30, WALL - 2], [-30, 34], 30, { thick: 1, base: FLOOR, color: PAINT.wall })
b.wall([30, 34], [30, WALL - 2], 30, { thick: 1, base: FLOOR, color: PAINT.wall })
// The window: a sill, a casing round the opening, and a sash of twelve panes. There is no glass:
// the sky of the hour shows through.
const across = WINDOW.to - WINDOW.from
const middle = (WINDOW.from + WINDOW.to) / 2
const tall = WINDOW.head - WINDOW.sill
b.box(across + 1.0, 0.26, 2.3, { at: [middle, WINDOW.sill - 0.24, WALL - 1 + 0.05], color: PAINT.trim })
b.box(across + 1.2, 0.5, 0.12, { at: [middle, WINDOW.head, WALL + 0.06], color: PAINT.trim })
for (const x of [WINDOW.from - 0.3, WINDOW.to + 0.3]) b.box(0.6, tall + 0.5, 0.12, { at: [x, WINDOW.sill - 0.0, WALL + 0.06], color: PAINT.trim })
b.group({ at: [middle, WINDOW.sill, WALL - 1.2] }, () => {
  for (const x of [-across / 2 + 0.15, across / 2 - 0.15]) b.box(0.3, tall, 0.5, { at: [x, 0, 0], color: PAINT.trim })
  b.box(across, 0.3, 0.5, { at: [0, 0, 0], color: PAINT.trim })
  b.box(across, 0.3, 0.5, { at: [0, tall - 0.3, 0], color: PAINT.trim })
  b.box(across, 0.36, 0.62, { at: [0, tall / 2 - 0.18, 0], color: PAINT.trim })
  for (const y of [tall / 4, (tall * 3) / 4]) b.box(across, 0.14, 0.34, { at: [0, y - 0.07, 0], color: PAINT.trim })
  for (const x of [-across / 6, across / 6]) b.box(0.14, tall, 0.34, { at: [x, 0, 0], color: PAINT.trim })
})

// ---------------------------------------------------------------- the evening outside
// The room is three floors up, so the roofs across the street sit low in the window and the sky
// of the hour fills the rest: dark fronts with a few windows lit, and a city further off that the
// air turns to a line of silhouettes on the horizon.
const STREET = FLOOR - 95
b.box(420, 0.2, 260, { at: [0, STREET - 0.2, -160], color: PAINT.street })
const houses = (near, far, low, high, lit) => {
  for (let x = -220, house = 0; x < 220; house++) {
    const width = between(46, 72)
    const tall = between(low, high)
    const front = near - between(0, far)
    b.box(width - 1, tall, 40, { at: [x + width / 2, STREET, front - 20], color: PAINT.facade[house % PAINT.facade.length] })
    b.box(width + 1, 3, 3, { at: [x + width / 2, STREET + tall - 3, front + 1.5], color: PAINT.roof })
    if (random() < 0.6) b.box(5, 12, 5, { at: [x + between(8, width - 8), STREET + tall, front - 10], color: PAINT.roof })
    for (let storey = 0; storey < Math.floor((tall - 14) / 22); storey++) {
      for (let along = 8; along < width - 10; along += 15) {
        const on = random() < lit
        b.box(7, 11, 0.6, { at: [x + along + 3.5, STREET + 14 + storey * 22, front + 0.3], color: on ? (random() < 0.75 ? PAINT.lit : PAINT.litCool) : PAINT.dark, glow: on ? 1 : 0 })
      }
    }
    x += width
  }
}
houses(-175, 14, 64, 100, 0.42)
// Further off, taller and fewer lit: the air makes them a skyline.
for (let x = -900; x < 900;) {
  const width = between(40, 110)
  const tall = between(110, 210)
  b.box(width, tall, 60, { at: [x + width / 2, STREET, -620 - between(0, 120)], color: PAINT.facade[Math.floor(random() * PAINT.facade.length)] })
  x += width + between(0, 30)
}
for (const x of [-20, 70]) {
  b.cylinder(0.5, 0.7, 40, { at: [x, STREET, -112], color: PAINT.roof, sides: 6 })
  b.ball(1.1, { at: [x, STREET + 40.5, -112], color: PAINT.lamp, glow: 1 })
}

// ---------------------------------------------------------------- the lamp
// A lamp with a jointed arm, standing to the left so the writing hand throws no shadow: a heavy
// base, a lower arm on two rods, an elbow, an upper arm reaching out, and a shade turned down on
// the notebook. It is built in a plane of its own (reaching along +x) and turned to face its page.
export const LAMP = { base: [-5.4, 0, 0.95] }
const reach = Math.hypot(NOTEBOOK.at[0] - LAMP.base[0], NOTEBOOK.at[2] - LAMP.base[2])
const facing = -Math.atan2(NOTEBOOK.at[2] - LAMP.base[2], NOTEBOOK.at[0] - LAMP.base[0])
const ELBOW = [-0.7, 6.1]
const HEAD = [3.0, 5.9]
const tilt = Math.atan2(reach + 0.3 - HEAD[0], HEAD[1])
// A rod from one point of the arm's plane to another, a pair of them either side of the plane.
const rod = (from, to, radius, apart, color) => {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  const lean = Math.atan2(-(to[0] - from[0]), to[1] - from[1])
  for (const side of apart ? [-apart, apart] : [0]) b.cylinder(radius, radius, length, { at: [from[0], from[1], side], turn: [0, 0, lean], color, sides: 8 })
}
const hub = (at, radius, width, color) => b.cylinder(radius, radius, width, { at: [at[0], at[1], -width / 2], turn: [Math.PI / 2, 0, 0], color, sides: 14 })
// The outside of the shade from its rim up to its neck, and the cream inside, a little within it.
const SHADE = [[0.82, 0], [0.8, 0.04], [0.69, 0.2], [0.52, 0.43], [0.4, 0.64], [0.33, 0.82], [0.24, 0.93], [0.14, 0.99], [0.12, 1.16], [0, 1.18]]
const INSIDE = [[0, 0.95], ...SHADE.slice(0, 7).map(([r, y]) => [r - 0.03, y + 0.01]).reverse()]
b.group({ at: LAMP.base, turn: facing }, () => {
  b.lathe([[0, 0], [1.05, 0], [1.1, 0.05], [1.08, 0.2], [0.96, 0.3], [0.56, 0.36], [0.24, 0.4], [0, 0.4]], { color: PAINT.brass, sides: 28 })
  b.cylinder(0.13, 0.15, 0.62, { at: [0, 0.38, 0], color: PAINT.brassDark, sides: 12 })
  hub([0, 1.0], 0.17, 0.46, PAINT.brassDark)
  rod([0, 1.0], ELBOW, 0.045, 0.13, PAINT.brass)
  hub(ELBOW, 0.18, 0.44, PAINT.brassDark)
  rod(ELBOW, HEAD, 0.042, 0.11, PAINT.brass)
  rod([ELBOW[0], ELBOW[1]], [ELBOW[0] - 0.75, ELBOW[1] + 0.06], 0.07, 0, PAINT.brassDark)
  b.ball(0.2, { at: [ELBOW[0] - 0.8, ELBOW[1] + 0.06, 0], color: PAINT.brassDark, detail: 1 })
  hub(HEAD, 0.12, 0.34, PAINT.brassDark)
  b.group({ at: [HEAD[0], HEAD[1], 0], turn: [0, 0, tilt] }, () => {
    b.lathe(SHADE, { at: [0, -1.18, 0], color: PAINT.shade, sides: 28 })
    b.lathe(INSIDE, { at: [0, -1.18, 0], color: PAINT.shadeIn, sides: 28, glow: 0.55 })
    b.ball(0.22, { at: [0, -0.7, 0], color: PAINT.bulb, detail: 2, glow: 1 })
  })
})
// Where its light comes from: just inside the rim of the shade, worked out the way the builder
// places the shade.
const placed = (at, turn) => new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, "YXZ")), new THREE.Vector3(1, 1, 1))
LAMP.light = new THREE.Vector3(0, -0.98, 0).applyMatrix4(placed(LAMP.base, [0, facing, 0]).multiply(placed([HEAD[0], HEAD[1], 0], [0, 0, tilt]))).toArray()
LAMP.head = new THREE.Vector3(0, -0.55, 0).applyMatrix4(placed(LAMP.base, [0, facing, 0]).multiply(placed([HEAD[0], HEAD[1], 0], [0, 0, tilt]))).toArray()
// Its flex, off the back of the desk.
b.tube([[LAMP.base[0] - 1.0, 0.05, LAMP.base[2] - 0.3], [-6.9, 0.05, -0.6], [-7.0, 0.05, -2.2], [-6.5, 0.05, -3.5], [-6.4, 0.03, -3.92], [-6.4, -0.8, -3.98]], 0.05, { color: "#1c1d20", sides: 6 })

// ---------------------------------------------------------------- the notebook
// Open, under the lamp: a cloth cover, two blocks of pages that rise from the gutter, ruled
// lines, a page and a half of writing, and a pen across the empty page. The writing is put down
// word by word as the visitor arrives (`b.at`), and the empty page is the visitor's next step.
const RISE = 0.6
const pageTop = (u) => 0.05 + 0.14 * (1 - (1 - Math.min(u / RISE, 1)) ** 3)
const pageBlock = (side) => {
  const outline = []
  for (let step = 0; step <= 14; step++) {
    const u = 0.02 + ((RISE + 0.1) * step) / 14
    outline.push([u, pageTop(u)])
  }
  outline.push([1.78, 0.19], [1.8, 0.175], [1.8, 0.04], [0.02, 0.04])
  const shape = new THREE.Shape(outline.map(([u, y]) => new THREE.Vector2(u * side, y)))
  return new THREE.ExtrudeGeometry(shape, { depth: 2.5, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -1.25)
}
b.group({ at: NOTEBOOK.at, turn: NOTEBOOK.turn }, () => {
  b.box(3.78, 0.04, 2.64, { color: PAINT.cloth })
  b.box(0.18, 0.05, 2.64, { at: [0, -0.003, 0], color: PAINT.cloth })
  for (const side of [-1, 1]) b.add(pageBlock(side), { color: PAINT.paper })
  // A ribbon from under the foot of the gutter.
  b.box(0.09, 0.006, 0.7, { at: [0.2, 0, 1.62], turn: 0.18, color: PAINT.ribbon })
  // Ruled lines across the flat of both pages.
  for (let line = 0; line < 13; line++) {
    const z = -1.0 + line * 0.17
    for (const side of [-1, 1]) b.slab(1.08, 0.012, { at: [side * 1.19, NOTEBOOK.top + 0.004, z], color: PAINT.rule })
  }
  // The writing: words along the lines of the left page, and four lines over the top of the right.
  const write = (side, lines, start) => {
    let moment = start
    for (let line = 0; line < lines; line++) {
      const z = -1.0 + line * 0.17 - 0.045
      const end = line === lines - 1 ? 0.55 : 1.0
      for (let x = 0.68; x < 0.68 + end;) {
        const word = between(0.09, 0.3)
        if (x + word > 1.72) break
        b.at(moment)
        b.add(new THREE.PlaneGeometry(word, between(0.022, 0.03)).rotateX(-Math.PI / 2).translate(word / 2, 0, 0), { at: [side < 0 ? -1.72 + (x - 0.68) : x, NOTEBOOK.top + 0.007, z + between(-0.006, 0.006)], color: PAINT.ink })
        moment += 0.006
        x += word + between(0.04, 0.07)
      }
    }
    b.at()
    return moment
  }
  write(1, 4, write(-1, 11, 3.08))
  // The pen across the empty page: barrel, cap and clip, and a gold nib.
  b.group({ at: [1.05, NOTEBOOK.top + 0.07, 0.32], turn: 0.65 }, () => {
    const along = (radius, length, x, options) => b.cylinder(radius, radius, length, { at: [x, 0, 0], turn: [0, 0, -Math.PI / 2], sides: 14, ...options })
    along(0.062, 0.74, -0.72, { color: PAINT.pen })
    along(0.07, 0.62, -0.02, { color: PAINT.pen })
    along(0.073, 0.05, -0.04, { color: PAINT.nib })
    b.box(0.5, 0.03, 0.025, { at: [0.05, 0.065, 0], color: PAINT.nib })
    b.cylinder(0.062, 0.025, 0.2, { at: [-0.72, 0, 0], turn: [0, 0, Math.PI / 2], color: PAINT.pen, sides: 12 })
    b.ball(0.07, { at: [0.6, 0, 0], scale: [0.6, 1, 1], color: PAINT.pen, detail: 1 })
  })
})

// ---------------------------------------------------------------- pencils
// A pencil, built lying along +x from its own middle: a painted hexagonal body, the cut wood, the
// lead, a metal band and an eraser.
const pencil = (color, length = 1.75) => {
  const along = (top, bottom, h, x, options) => b.cylinder(top, bottom, h, { at: [x, 0, 0], turn: [0, 0, -Math.PI / 2], ...options })
  along(0.036, 0.036, length - 0.4, -length / 2 + 0.2, { color, sides: 6 })
  along(0.01, 0.036, 0.17, length / 2 - 0.2, { color: PAINT.wood, sides: 12 })
  along(0.002, 0.01, 0.03, length / 2 - 0.03, { color: PAINT.lead, sides: 8 })
  along(0.037, 0.037, 0.12, -length / 2 + 0.08, { color: PAINT.ferrule, sides: 12 })
  along(0.034, 0.034, 0.08, -length / 2, { color: PAINT.eraser, sides: 12 })
}
// Standing in a cup, each leaning its own way, and one lying by the notebook.
b.group({ at: CUP.at }, () => {
  b.lathe([[0, 0], [0.4, 0], [0.42, 0.04], [0.42, 1.0], [0.4, 1.03], [0.37, 1.0], [0.37, 0.1], [0, 0.1]], { color: PAINT.cup, sides: 24 })
  for (const [index, angle] of [0.3, 1.5, 2.6, 3.7, 4.9].entries()) {
    const lean = 0.26 + 0.07 * (index % 3)
    const length = 1.75 + (index % 3) * 0.12
    b.group({ at: [-Math.sin(angle) * 0.26, 0.1, -Math.cos(angle) * 0.26], turn: [lean, angle, 0] }, () => {
      b.group({ at: [0, length / 2, 0], turn: [0, 0, Math.PI / 2] }, () => pencil(PAINT.pencils[index], length))
    })
  }
})
b.group({ at: [-2.95, 0.036, 3.45], turn: 0.42 }, () => pencil(PAINT.pencils[0], 1.6))

// ---------------------------------------------------------------- the mug
b.group({ at: MUG.at, turn: -2.4 }, () => {
  b.lathe([[0, 0], [0.39, 0], [0.42, 0.04], [0.42, 0.92], [0.41, 0.95], [0.38, 0.95], [0.37, 0.92], [0.37, 0.1], [0, 0.1]], {
    sides: 28, paint: (x, y) => (y > 0.9 ? PAINT.mugRim : PAINT.mug),
  })
  b.cylinder(0.374, 0.374, 0.01, { at: [0, 0.72, 0], color: PAINT.coffee, sides: 28 })
  b.add(new THREE.TorusGeometry(0.25, 0.055, 8, 18, Math.PI).rotateZ(-Math.PI / 2), { at: [0.4, 0.5, 0], color: PAINT.mug })
})

// ---------------------------------------------------------------- the laptop
// Open, its screen lit: a page of lines on a dark ground. The keys are set down by the dozen
// (SCATTER, below).
const LID = 0.29
b.group({ at: LAPTOP.at, turn: LAPTOP.turn }, () => {
  b.box(3.1, 0.09, 2.15, { color: PAINT.alloy })
  b.slab(1.3, 0.7, { at: [0, 0.093, 0.62], color: "#b9bdc2" })
  b.box(2.86, 0.006, 1.02, { at: [0, 0.09, -0.48], color: PAINT.alloyDark })
  b.group({ at: [0, 0.09, -1.05], turn: [-LID, 0, 0] }, () => {
    b.box(3.1, 2.05, 0.05, { at: [0, 0, 0], color: PAINT.alloy })
    b.box(3.0, 1.95, 0.01, { at: [0, 0.05, 0.03], color: PAINT.bezel })
    b.box(2.76, 1.66, 0.01, { at: [0, 0.18, 0.038], color: PAINT.screen, glow: 0.85 })
    // What is on it: a title, a column of lines, and a pale panel to one side.
    b.box(1.0, 0.07, 0.004, { at: [-0.68, 1.58, 0.047], color: PAINT.line, glow: 1 })
    for (let line = 0; line < 11; line++) b.box(line % 4 === 3 ? 0.9 : between(1.25, 1.55), 0.035, 0.004, { at: [-0.45 - (line % 4 === 3 ? 0.32 : 0), 1.4 - line * 0.1, 0.047], color: PAINT.lineDim, glow: 1 })
    b.box(0.68, 0.9, 0.004, { at: [0.88, 0.5, 0.047], color: PAINT.lineDim, glow: 0.8 })
  })
})
// The middle of the screen, a little in front of it: for the notes and the screen's own light.
LAPTOP.screen = new THREE.Vector3(0, 1.0, 0.3).applyMatrix4(placed(LAPTOP.at, [0, LAPTOP.turn, 0]).multiply(placed([0, 0.09, -1.05], [-LID, 0, 0]))).toArray()

// ---------------------------------------------------------------- books
// A stack of four on the right, each a little turned, with reading glasses set down open on top.
let stacked = 0
for (const [index, [w, t, d, turn]] of [[2.6, 0.34, 1.9, 0.08], [2.35, 0.42, 1.72, -0.07], [2.2, 0.26, 1.6, 0.15], [1.9, 0.3, 1.38, -0.04]].entries()) {
  b.group({ at: [STACK.at[0], stacked, STACK.at[2]], turn }, () => {
    const cover = PAINT.books[[0, 2, 3, 1][index]]
    b.box(w, 0.035, d, { color: cover })
    b.box(w, 0.035, d, { at: [0, t - 0.035, 0], color: cover })
    b.box(0.05, t, d, { at: [-w / 2 + 0.025, 0, 0], color: cover })
    b.box(w - 0.08, t - 0.07, d - 0.07, { at: [0.0, 0.035, 0], color: PAINT.pages })
    b.box(0.058, 0.04, d + 0.008, { at: [-w / 2 + 0.025, t * 0.3, 0], color: PAINT.gilt })
  })
  stacked += t
}
STACK.top = stacked
b.group({ at: [STACK.at[0] + 0.05, stacked + 0.022, STACK.at[2] + 0.1], turn: 0.25 }, () => {
  for (const x of [-0.3, 0.3]) b.add(new THREE.TorusGeometry(0.25, 0.022, 6, 28).rotateX(Math.PI / 2), { at: [x, 0, 0], scale: [1, 1, 0.82], color: PAINT.frame })
  for (const x of [-0.3, 0.3]) b.cylinder(0.235, 0.235, 0.008, { at: [x, -0.004, 0], scale: [1, 1, 0.82], color: PAINT.lens, sides: 24 })
  b.add(new THREE.TorusGeometry(0.06, 0.018, 6, 10, Math.PI), { at: [0, 0, -0.05], turn: [-Math.PI / 2, 0, 0], color: PAINT.frame })
  for (const x of [-0.52, 0.52]) b.box(0.03, 0.03, 0.9, { at: [x * 0.97, -0.022, -0.36], turn: x < 0 ? 0.1 : -0.1, color: PAINT.frame })
})
// Brass bookends against the wall, to the right of the window; the books between them are
// scattered (SCATTER).
for (const x of [SHELF.from - 0.02, SHELF.to + 0.02]) {
  b.box(0.06, 1.9, 1.5, { at: [x, 0, WALL + 0.85], color: PAINT.brass })
  b.box(0.7, 0.012, 1.5, { at: [x + (x < 7 ? 0.35 : -0.35), 0, WALL + 0.85], color: PAINT.brass })
}

// ---------------------------------------------------------------- the plant
// A pilea in a clay pot on a saucer: round leaves held out on thin stems.
b.group({ at: PLANT.at }, () => {
  b.cylinder(0.78, 0.72, 0.08, { color: PAINT.potDark, sides: 28 })
  b.lathe([[0, 0], [0.5, 0], [0.56, 0.06], [0.68, 0.85], [0.74, 0.88], [0.74, 1.0], [0.66, 1.0], [0.62, 0.92], [0, 0.92]], { at: [0, 0.08, 0], color: PAINT.pot, sides: 28 })
  b.cylinder(0.63, 0.63, 0.02, { at: [0, 0.92, 0], color: PAINT.soil, sides: 24 })
  b.tube([[0, 0.9, 0], [0.05, 1.6, 0.02], [0.02, 2.2, -0.04]], 0.05, { color: PAINT.stem, sides: 6 })
  for (let leaf = 0; leaf < 15; leaf++) {
    const around = leaf * 2.4 + between(-0.3, 0.3)
    const from = 1.1 + (leaf / 15) * 1.0
    const out = between(0.6, 1.25) * (1 - leaf / 30)
    const up = between(0.15, 0.7)
    const end = [Math.sin(around) * out, from + up, Math.cos(around) * out]
    const mid = [Math.sin(around) * out * 0.45, from + up * 0.9, Math.cos(around) * out * 0.45]
    b.tube([[0.03 * Math.sin(around), from, 0.03 * Math.cos(around)], mid, end], 0.016, { color: PAINT.stem, sides: 4 })
    const size = between(0.24, 0.4) * (1.1 - leaf / 40)
    b.cylinder(size, size, 0.014, { at: [end[0], end[1] + 0.005, end[2]], turn: [between(0.35, 0.8), around, 0], color: PAINT.leaf[leaf % 3], sides: 14 })
  }
})

export const BUILT = b.geometry()

// ---------------------------------------------------------------- set down by the dozen
// Keys: one cap built once, set down sixty-odd times in rows on the laptop.
const keycap = (() => {
  const k = createBuilder()
  k.box(0.17, 0.028, 0.16, { color: PAINT.key })
  return k.geometry()
})()
const keys = []
const yaw = new THREE.Matrix4().makeRotationY(LAPTOP.turn)
const onLaptop = (x, z) => new THREE.Vector3(x, 0.09, z).applyMatrix4(yaw).add(new THREE.Vector3(...LAPTOP.at)).toArray()
for (let row = 0; row < 5; row++) {
  const z = -0.88 + row * 0.2
  for (let column = 0; column < 13; column++) {
    if (row === 4 && column > 3 && column < 9) continue
    keys.push({ at: onLaptop(-1.32 + column * 0.205 + (row % 2) * 0.05, z), turn: LAPTOP.turn, scale: [1, 1, row === 0 ? 0.6 : 1] })
  }
}
keys.push({ at: onLaptop(-0.04, -0.08), turn: LAPTOP.turn, scale: [5.4, 1, 1] })

// Books standing between the bookends: a cover (boards and spine, tinted for each book) and its
// pages, built once each and set down with the same spots.
const coverOf = (() => {
  const k = createBuilder()
  for (const x of [-0.46, 0.46]) k.box(0.08, 1, 1, { at: [x, 0, 0], color: "#ffffff" })
  k.box(1, 1, 0.05, { at: [0, 0, 0.475], color: "#ffffff" })
  k.box(0.9, 0.08, 0.06, { at: [0, 0.78, 0.475], color: "#efe2c0" })
  k.box(0.9, 0.03, 0.06, { at: [0, 0.16, 0.475], color: "#efe2c0" })
  return k.geometry()
})()
const pagesOf = (() => {
  const k = createBuilder()
  k.box(0.84, 0.95, 0.94, { at: [0, 0.025, -0.02], color: PAINT.pages })
  return k.geometry()
})()
const upright = []
for (let x = SHELF.from + 0.05; ;) {
  const thick = between(0.2, 0.34)
  if (x + thick > SHELF.to - 0.04) break
  const deep = between(1.45, 1.75)
  upright.push({ at: [x + thick / 2, 0.012, WALL + 0.06 + deep / 2], turn: between(-0.02, 0.02), scale: [thick, between(2.0, 2.7), deep], tint: PAINT.books[upright.length % PAINT.books.length] })
  x += thick + 0.012
}
SHELF.count = upright.length

// Loose sheets of paper to the left of the notebook, one on another, each with a few typed lines.
const sheet = (() => {
  const k = createBuilder()
  k.box(2.1, 0.008, 2.97, { color: "#ffffff" })
  for (let line = 0; line < 16; line++) k.slab(line % 6 === 5 ? 0.9 : 1.6, 0.03, { at: [line % 6 === 5 ? -0.35 : 0, 0.0105, -1.05 + line * 0.13], color: "#8b8f97" })
  return k.geometry()
})()
const sheets = [
  { at: [-3.0, 0, -0.95], turn: 0.5, tint: "#f3ecdf" },
  { at: [-2.35, 0.012, -1.6], turn: -0.22, tint: "#fbf7ef" },
  { at: [-3.45, 0.024, -1.45], turn: 1.15, tint: "#f7f1e6" },
]

export const SCATTER = [
  { geometry: keycap, spots: keys },
  { geometry: coverOf, spots: upright },
  { geometry: pagesOf, spots: upright.map((spot) => ({ ...spot, tint: "#ffffff" })) },
  { geometry: sheet, spots: sheets },
]

// The lamp's light in the air: a cone from the rim of its shade down to the desk, the way the
// shade is turned.
const thrown = LAMP.light.map((value, axis) => value - LAMP.head[axis])
const drop = (LAMP.light[1] + 0.3) / (-thrown[1] / Math.hypot(...thrown))
export const BEAMS = [
  { from: LAMP.light, to: LAMP.light.map((value, axis) => value + (thrown[axis] / Math.hypot(...thrown)) * drop), width: [1.5, 1.5 + drop * 1.15], color: "#ffd39a", strength: 0.1 },
]

// The lamp is the light that counts: one real light just inside its shade. The scene's sun is
// the rest of its light: warm, high and from the lamp's side (the theme), so the things on the
// desk cast shadows away from it. The screen gives a little light of its own.
export const LAMPS = [
  { at: LAMP.light, color: "#ffd39a", power: 85, reach: 32 },
  { at: [LAPTOP.screen[0] + 0.1, LAPTOP.screen[1] - 0.2, LAPTOP.screen[2] + 0.9], color: "#a9c2e6", power: 1.2, reach: 5 },
]

// A small world at ten times life: clear air, shadows worked out over the desk, little offset
// for them, and a camera that can come close to the page. The sun is brought down to within a
// few metres of what the camera looks at (`sunAt`), and its shadows are worked out only below
// that: everything on the desk casts, and the lamp's head, standing above it, throws no shadow
// of its own light across the page.
export const ASSETS = []
export const SETTING = { sun: 0.4, ambient: 0.6, fog: 1.5, shadow: [9, 15], sunAt: 4.8, bias: [-0.0003, 0.02], near: 0.05 }

// Dust turning in the lamplight, held between the desk and the top of the window.
export const AIR = [{ kind: "dust", count: 200, box: [18, 9, 18], band: [0.25, 9], size: 0.012, drift: 0.14, fall: -0.006, color: "#ffe2b4", glow: 0.35, opacity: 0.6, shy: 0.1 }]

// A world file names all eight things the scene takes. A desk has no terrain and no water.
export const TERRAIN = null
export const WATER = []
