// A camera lens on black glass, at thirty-three times life: a barrel two metres across. It is here
// as an example of a product shown from the inside (the moving kit): its rings turn, its iris opens
// and shuts on nine blades that each turn on a pin, and the whole of it draws apart along its own
// line, from the front ring to the mount, with a beam of light going through.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. The lens lies
// along z with its front toward +z, its middle line at AXIS, just clear of the black glass at y = 0.
// Every part is made standing up, the front of the lens at the top, and then laid down (LIE).
import * as THREE from "three"
import { createBuilder } from "./build.js"
import { write } from "./letters.js"

const TAU = Math.PI * 2

// What it is made of. Black that is never quite black, so that its edges can catch the light.
const BLACK = { color: "#15171a", rough: 0.4 }
const MATT = { color: "#0b0c0d", rough: 0.72 } // the insides, where no light may be thrown back
const SILVER = { color: "#c9ccce", is: "brushed", size: 5, rough: 0.3 }
const STEEL = { color: "#d3d5d6", metal: 1, rough: 0.16 }
const BRASS = { color: "#c69a4a", metal: 1, rough: 0.2 }
const BLADE = { color: "#565a61", is: "brushed", size: 4, rough: 0.34 }
const WHITE = { color: "#f0ede4", rough: 0.6 }
const AMBER = { color: "#ff9a2a", rough: 0.5 }

export const AXIS = [0, 1.04, 0]
const LIE = [Math.PI / 2, 0, 0]

export const MOVING = []
const part = (id, away, make, more = {}) => {
  const b = createBuilder({ edge: 0.008 })
  make(b)
  MOVING.push({ id, geometry: b.geometry(), at: AXIS, turn: LIE, set: "lens", away: [0, away, 0], ...more })
}
// A ring with walls: its outside from the back to the front, and its bore.
const ring = (b, outside, bore, options) => {
  const [first, last] = [outside[0], outside[outside.length - 1]]
  const profile = [[bore, first[1]], ...outside, [bore, last[1]]]
  b.lathe([...profile, profile[0]], { sides: 128, edge: 0.01, ...options })
}
// What stands on the side of the barrel, facing out: `round` it by an angle from the top.
const onSide = (b, radius, height, round, make) => b.group({ turn: Math.PI + round }, () => b.group({ at: [0, height, radius], turn: [Math.PI / 2, 0, 0] }, make))
const cut = (b, words, radius, height, round, options) => write(b, words, { size: 0.085, weight: 0.12, deep: 0.003, space: 0.2, round: radius, at: [0, height, 0], turn: Math.PI + round, ...options })

// ---------------------------------------------------------------- how far each part is drawn
// Metres along the lens, front (+) and back (-), when it is all the way apart.
export const AWAY = { front: 3.75, first: 3.1, second: 2.42, iris: 1.75, third: 1.2, thread: -0.05, body: -1.95, fourth: -3.05, fifth: -3.25, mount: -3.6 }

// ---------------------------------------------------------------- the front
part("front", AWAY.front, (b) => {
  ring(b, [[0.965, 0.84], [0.985, 0.86], [0.985, 1.0], [0.97, 1.08], [0.945, 1.08]], 0.9, BLACK)
  // The thread a filter screws into.
  const thread = []
  for (let turn = 0; turn <= 9; turn++) thread.push([0.925 - (turn % 2) * 0.014, 1.066 - turn * 0.014])
  b.lathe(thread, { sides: 128, ...BLACK, rough: 0.3 })
  // The name ring, sloping in to the glass, and the words round it.
  ring(b, [[0.925, 0.86], [0.925, 0.935], [0.775, 0.875]], 0.76, { ...BLACK, rough: 0.5 })
  for (const [words, turn] of [["APERTURE  50 mm  1:1.4", 0], ["EXAMPLE  LENS", Math.PI]]) {
    write(b, words, { at: [0, 0.893, 0], turn, size: 0.066, weight: 0.12, deep: 0.004, space: 0.34, ring: 0.82, lean: 0.4, ...WHITE })
  }
  // A bare brass line at the shoulder.
  b.lathe([[0.9855, 0.988], [0.992, 0.992], [0.992, 1.002], [0.9835, 1.006]], { sides: 128, ...BRASS })
})

// ---------------------------------------------------------------- the glass
// A piece of glass turned about the line of the lens: its rim, and how far the middle of each face
// stands beyond it (front and back, in metres; below 0 it is hollow).
const lensShape = (radius, [back, front], [behind, ahead]) => {
  const steps = 18
  const face = (edge, bulge) => Array.from({ length: steps + 1 }, (_, step) => {
    const r = Math.max(0.0001, (radius - 0.012) * Math.sin((step / steps) * (Math.PI / 2)))
    return [r, edge + bulge * (1 - (r / radius) ** 2)]
  })
  return [...face(back, -behind), [radius, back + 0.012], [radius, front - 0.012], ...face(front, ahead).reverse()]
}
// The colours the coating on each face gives back. Its reflections are drawn over the glass, so
// that glass behind glass still shows in them.
const COATS = {
  first: ["#0f4d43", "#5a3208"], second: ["#6b3c07", "#0d3d49"], third: ["#0b4a3c", "#51250a"], fourth: ["#664209", "#0b3f45"], fifth: ["#0c4438", "#5a3a08"],
}
const LENSES = {
  first: [0.75, [0.72, 0.8], [-0.03, 0.17]],
  second: [0.62, [0.42, 0.5], [-0.09, 0.15]],
  third: [0.56, [-0.16, -0.1], [0.1, 0.08]],
  fourth: [0.6, [-0.46, -0.4], [0.12, 0.05]],
  fifth: [0.54, [-0.82, -0.76], [0.03, 0.12]],
}
for (const [id, [radius, edges, bulges]] of Object.entries(LENSES)) {
  const away = AWAY[id]
  part(`glass-${id}`, away, (b) => b.lathe(lensShape(radius, edges, bulges), { sides: 96, color: "#ffffff" }), {
    glass: { color: "#e9f5ee", deep: 2.4, thick: 0.34, bend: 1.52, rough: 0.01, depthWrite: false },
    shadow: false,
  })
  part(`coat-${id}`, away, (b) => {
    const profile = lensShape(radius, edges, bulges)
    const half = 19
    // The front face, and the back one turned to be seen through the front.
    b.lathe(profile.slice(half + 2), { sides: 96, color: COATS[id][0], metal: 1, rough: 0.03 })
    b.lathe(profile.slice(0, half).reverse(), { sides: 96, color: COATS[id][1], metal: 1, rough: 0.05 })
  }, { finish: { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }, shadow: false })
  // The cell each is held in, and a brass line round it.
  if (id !== "first") part(`cell-${id}`, away, (b) => {
    ring(b, [[radius + 0.05, edges[0] - 0.03], [radius + 0.05, edges[1] + 0.03]], radius - 0.004, BLACK)
    ring(b, [[radius + 0.056, edges[1] - 0.012], [radius + 0.056, edges[1] + 0.012]], radius + 0.03, BRASS)
  })
  else part("cell-first", away, (b) => {
    ring(b, [[0.81, 0.69], [0.81, 0.83]], radius - 0.004, BLACK)
    ring(b, [[0.816, 0.7], [0.816, 0.73]], 0.79, BRASS)
  })
}

// ---------------------------------------------------------------- the iris
// Nine blades. Each is a strip bent to the round of the open lens; it turns on a pin at one end,
// and its other end swings in. Every blade rises a little along its length, so that each lies over
// the next all the way round.
export const IRIS = { blades: 9, open: 0.52, pin: 0.64, wide: 0.28, at: 0.12 }
// How far a blade has turned for a hole of a radius.
export const bladeTurn = (radius) => -2 * Math.asin((IRIS.open - radius) / (2 * IRIS.pin))
for (let blade = 0; blade < IRIS.blades; blade++) {
  const from = (blade / IRIS.blades) * TAU
  const pin = [Math.cos(from) * IRIS.pin, IRIS.at, Math.sin(from) * IRIS.pin]
  part(`blade${blade}`, AWAY.iris, (b) => {
    const rows = []
    for (let step = 0; step <= 40; step++) {
      const along = -0.12 + (step / 40) * 2.72
      const y = IRIS.at + 0.018 - along * 0.018
      // Its ends are rounded off.
      const end = Math.min(1, Math.min(step, 40 - step) / 3)
      const [near, far] = [IRIS.open + 0.02 * (1 - end), IRIS.open + IRIS.wide * (0.72 + 0.28 * Math.sin(end * (Math.PI / 2)))]
      rows.push([near, near + 0.012, (near + far) / 2, far].map((r) => [Math.cos(from + along) * r, y, Math.sin(from + along) * r]))
    }
    b.skin(rows, { thick: 0.007, fine: 1, ...BLADE })
    b.round(0.022, 0.03, { at: [pin[0], pin[1] + 0.005, pin[2]], sides: 16, ...BRASS })
  }, { pivot: pin })
}
part("iris-ring", AWAY.iris, (b) => {
  // The plate the pins stand in, behind the blades, and the ring that turns them, before.
  ring(b, [[0.84, IRIS.at - 0.075], [0.84, IRIS.at - 0.045]], IRIS.open + 0.012, { ...BLACK, rough: 0.5 })
  ring(b, [[0.84, IRIS.at + 0.055], [0.84, IRIS.at + 0.085]], IRIS.open + 0.045, { ...BLACK, rough: 0.36 })
  ring(b, [[0.852, IRIS.at - 0.045], [0.852, IRIS.at + 0.055]], 0.825, BRASS)
  for (let blade = 0; blade < IRIS.blades; blade++) {
    const a = ((blade + 0.5) / IRIS.blades) * TAU
    b.round(0.02, 0.012, { at: [Math.cos(a) * 0.76, IRIS.at + 0.082, Math.sin(a) * 0.76], sides: 20, ...STEEL })
    b.box(0.03, 0.003, 0.005, { at: [Math.cos(a) * 0.76, IRIS.at + 0.0935, Math.sin(a) * 0.76], turn: a * 3, color: "#1b1c1e", edge: 0 })
  }
})

// ---------------------------------------------------------------- the thread it focuses by
// Brass, eight threads running side by side.
part("thread", AWAY.thread, (b) => {
  const [low, high, around, starts] = [-0.34, 0.52, 256, 16]
  const rows = []
  for (let step = 0; step <= 44; step++) {
    const y = low + ((high - low) * step) / 44
    rows.push(Array.from({ length: around }, (_, side) => {
      const a = (side / around) * TAU
      const at = (side / around) * starts + y * 5
      const tooth = Math.abs((at - Math.floor(at)) * 2 - 1)
      const r = 0.868 + 0.026 * Math.min(1, Math.max(0, tooth * 1.8 - 0.4))
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }))
  }
  b.skin(rows, { closed: true, fine: 1, ...BRASS })
  ring(b, [[0.9, low - 0.05], [0.9, low]], 0.8, BRASS)
  ring(b, [[0.885, high], [0.885, high + 0.05]], 0.8, BRASS)
  b.lathe([[0.8, high + 0.02], [0.8, low - 0.02]], { sides: 96, ...BRASS, rough: 0.3 })
})

// ---------------------------------------------------------------- the barrel
// The ring that focuses: fluted for the fingers, its distances cut in the band behind the flutes.
const flutes = (radius, depth, count) => Array.from({ length: count * 8 }, (_, index) => {
  const a = (index / (count * 8)) * TAU
  const r = radius - depth * Math.pow(0.5 - 0.5 * Math.cos(a * count), 3)
  return [Math.cos(a) * r, Math.sin(a) * r]
})
const bore = (radius, count = 96) => Array.from({ length: count }, (_, index) => [Math.cos((index / count) * TAU) * radius, Math.sin((index / count) * TAU) * radius])
export const FOCUS = ["0.5", "0.7", "1", "1.5", "2", "3", "5", "10"]
part("focus", AWAY.body, (b) => {
  ring(b, [[0.962, -0.02], [0.962, 0.235]], 0.905, BLACK)
  for (const [low, high] of [[0.25, 0.5], [0.525, 0.775]]) b.extrude(flutes(1.004, 0.04, 60), high - low, { at: [0, low, 0], holes: [bore(0.92)], ...BLACK, rough: 0.34, edge: 0.01 })
  b.lathe([[0.95, 0.49], [0.95, 0.535]], { sides: 128, ...MATT })
  ring(b, [[0.982, 0.235], [0.982, 0.25]], 0.93, STEEL)
  ring(b, [[0.982, 0.778], [0.982, 0.83]], 0.905, BLACK)
  FOCUS.forEach((metres, index) => {
    const round = -0.95 + index * 0.27
    cut(b, metres, 0.9625, 0.12, round, WHITE)
    cut(b, String(Math.round(Number(metres) * 3.28)), 0.9625, 0.025, round, { size: 0.06, ...AMBER })
  })
  cut(b, "m", 0.9625, 0.12, 1.25, WHITE)
  cut(b, "ft", 0.9625, 0.025, 1.25, { size: 0.06, ...AMBER })
})

// The ring that sets the iris: bright, notched, its stops cut in black.
export const STOPS = ["1.4", "2", "2.8", "4", "5.6", "8", "11", "16"]
part("stops", AWAY.body, (b) => {
  const teeth = Array.from({ length: 72 * 4 }, (_, index) => {
    const a = (index / (72 * 4)) * TAU
    return [Math.cos(a) * (index % 4 < 2 ? 0.985 : 0.962), Math.sin(a) * (index % 4 < 2 ? 0.985 : 0.962)]
  })
  b.extrude(teeth, 0.16, { at: [0, -0.71, 0], holes: [bore(0.9)], ...SILVER, edge: 0.007 })
  ring(b, [[0.968, -0.55], [0.968, -0.33]], 0.9, SILVER)
  STOPS.forEach((stop, index) => cut(b, stop, 0.9685, -0.49, -0.77 + index * 0.22, { color: "#111214", rough: 0.7 }))
})

part("body", AWAY.body, (b) => {
  // The band both rings are read against, with a bright line each side.
  ring(b, [[0.956, -0.305], [0.956, -0.04]], 0.9, BLACK)
  ring(b, [[0.972, -0.325], [0.972, -0.305]], 0.9, STEEL)
  ring(b, [[0.968, -0.038], [0.968, -0.024]], 0.9, STEEL)
  // The mark, and how much is sharp either side of it at each stop.
  onSide(b, 0.957, -0.17, 0, () => b.round(0.026, 0.008, { sides: 28, ...AMBER, edge: 0.003 }))
  b.group({ turn: Math.PI }, () => b.box(0.012, 0.075, 0.004, { at: [0, -0.125, 0.957], ...WHITE, edge: 0 }))
  for (const [stop, round] of [["4", 0.13], ["8", 0.25], ["16", 0.44]]) {
    for (const side of [-1, 1]) {
      cut(b, stop, 0.9565, -0.235, side * round, { size: 0.055, ...WHITE })
      b.group({ turn: Math.PI + side * round }, () => b.box(0.008, 0.075, 0.004, { at: [0, -0.125, 0.9565], ...WHITE, edge: 0 }))
    }
  }
  // Behind the stops it draws in to the mount.
  ring(b, [[0.86, -1.0], [0.94, -0.86], [0.955, -0.725]], 0.8, BLACK)
  for (const round of [0.6, 0.6 + TAU / 3, 0.6 + (2 * TAU) / 3]) {
    onSide(b, 0.944, -0.79, round, () => {
      b.round(0.026, 0.008, { sides: 24, ...STEEL, edge: 0.003 })
      b.box(0.04, 0.002, 0.007, { at: [0, 0.0075, 0], color: "#16181a", edge: 0 })
    })
  }
  // Inside, ridged and matt, so that no light is thrown about.
  const ridges = []
  for (let step = 0; step <= 40; step++) ridges.push([0.9 - (step % 2) * 0.02, 0.8 - step * 0.045])
  b.lathe(ridges, { sides: 96, ...MATT })
})

// The mount: three lugs that lock it to the camera, and the black throat behind the last glass.
part("mount", AWAY.mount, (b) => {
  ring(b, [[0.905, -1.07], [0.905, -1.005]], 0.68, STEEL)
  ring(b, [[0.77, -1.2], [0.77, -1.07]], 0.68, STEEL)
  const lug = (from, to) => Array.from({ length: 25 }, (_, step) => from + ((to - from) * step) / 24)
  for (const start of [0.2, 0.2 + TAU / 3, 0.2 + (2 * TAU) / 3]) {
    const arc = lug(start, start + 1.05)
    b.extrude([...arc.map((a) => [Math.cos(a) * 0.835, Math.sin(a) * 0.835]), ...arc.reverse().map((a) => [Math.cos(a) * 0.76, Math.sin(a) * 0.76])], 0.045, { at: [0, -1.19, 0], ...STEEL, edge: 0.008 })
  }
  for (let screw = 0; screw < 5; screw++) {
    const a = 0.5 + (screw / 5) * TAU
    b.group({ at: [Math.cos(a) * 0.85, -1.071, Math.sin(a) * 0.85], turn: [Math.PI, 0, 0] }, () => {
      b.round(0.03, 0.006, { sides: 24, color: "#8f9294", metal: 1, rough: 0.3, edge: 0.002 })
      b.box(0.044, 0.002, 0.007, { at: [0, 0.0055, 0], turn: a * 2, color: "#17181a", edge: 0 })
    })
  }
  const throat = []
  for (let step = 0; step <= 12; step++) throat.push([0.68 - (step % 2) * 0.016, -0.94 - step * 0.02])
  b.lathe(throat, { sides: 96, ...MATT })
  onSide(b, 0.906, -1.035, 0, () => b.round(0.022, 0.012, { sides: 24, color: "#ff9a2a", rough: 0.22, edge: 0.008 }))
  // The light behind the lens while it is whole: what the iris lets by.
  const pool = new THREE.Color()
  b.lathe([[0.69, -1.17], [0.45, -1.17], [0.25, -1.17], [0.0001, -1.17]], {
    sides: 48, color: "#fff0d2", rough: 1, glow: 1.5,
    paint: (x, _, z) => `#${pool.set("#fff3dc").lerp(new THREE.Color("#7a3d0c"), Math.min(1, Math.hypot(x, z) / 0.62)).multiplyScalar(1 - 0.7 * Math.min(1, Math.hypot(x, z) / 0.68)).getHexString()}`,
  })
})

// ---------------------------------------------------------------- where it lies
const b = createBuilder({ edge: 0.02 })
b.box(90, 0.5, 90, { at: [0, -0.5, 0], color: "#060707", rough: 0.09, edge: 0 })
// A wall a long way behind it, with a pool of light on it for the black barrel to stand against.
b.lathe([[21, 16], [21, 0]], { sides: 64, color: "#2c5c57", rough: 1 })
export const BUILT = b.geometry()
export const MIRROR = { y: 0, strength: 1, scale: 0.75, reach: 0.02 }

// Notes are pinned to these: the middle of each part when the lens is apart.
export const POINTS = {
  glass: [0, AXIS[1] + 0.75, 0.8 + AWAY.first],
  iris: [0, AXIS[1] + 0.84, IRIS.at + AWAY.iris],
  thread: [0, AXIS[1] + 0.89, 0.3 + AWAY.thread],
  middle: [0, AXIS[1], 0.97],
}

// Lit as a photographer lights black: not the thing but its edges. A wide soft light overhead lies
// along the top of the barrel, a tall strip either side draws its flanks, and a square one before it
// is what the glass gives back.
export const PANELS = [
  { at: [0.4, 6.8, 0.4], to: [0, 1, 0], size: [3.4, 9], color: "#fff3e2", power: 2.1 },
  { at: [-6.4, 2.6, 3.2], to: [0, 1, 0], size: [1.3, 6.4], color: "#ffe9cf", power: 4.2 },
  { at: [6.2, 2.4, -3.4], to: [0, 1, 0], size: [1.5, 6.4], color: "#dff0ee", power: 4.2 },
  { at: [3.0, 4.4, 8.6], to: [0, 1, 0.8], size: [2.8, 2.8], color: "#fff2dd", power: 3.4 },
  { at: [-0.6, 1.9, 11], to: [0, 1, 0], size: [9, 4], color: "#ffe8cf", power: 0.55 },
  // Low and to the right: what the blades give back to a visitor in among the parts.
  { at: [7.6, 1.2, 8.4], to: [0, 1, 2], size: [3.4, 5], color: "#ffe3c2", power: 1.5 },
]
export const LAMPS = [
  { at: [-3.6, 6.2, 4.4], aim: [3.4, -5.2, -4.0], wide: 0.62, soft: 0.95, color: "#ffe9cc", power: 90, reach: 30, shadow: true },
  { at: [3, 9, -7], aim: [3.4, -7.2, -14], wide: 0.7, soft: 1, color: "#d8efe9", power: 470, reach: 60 },
]

// The light that goes through it, seen in the air while the lens is apart: wide as the front glass,
// narrower at every piece it passes, and down to a point where the film would be.
const seen = { color: "#ffe2ad", when: "day" }
const y = AXIS[1]
export const BEAMS = [
  { from: [0, y, AWAY.first + 0.8], to: [0, y, 13], width: [1.42, 1.42], strength: 0.045, fade: 2.2, ...seen },
  { from: [0, y, AWAY.first + 0.8], to: [0, y, AWAY.iris + IRIS.at], width: [1.42, 0.94], strength: 0.05, fade: 0.2, ...seen },
  { from: [0, y, AWAY.iris + IRIS.at], to: [0, y, -6.2], width: [0.94, 0.02], strength: 0.085, fade: 0.1, ...seen },
]

// A dark room and a thing two metres across: shadows are worked out round the lens alone, and the
// camera may come within a hand of it.
export const SETTING = {
  sun: 0, ambient: 0.35, fog: 4, shadow: [5, 12], sunAt: 9, bias: [-0.0003, 0.012], near: 0.05, sunY: 1.1, evenFog: true,
  shadeBox: [-1.7, -0.4, -4.6, 1.7, 2.5, 5.8], bounce: 1, rim: 0,
  picture: { exposure: 1.15, contrast: 1.08, colour: 1.05, bloom: 0.5, reach: 0.25, corners: 0.6, vignette: 0.2 },
}
export const AIR = [{ kind: "dust", count: 160, box: [6, 3.4, 14], band: [0.3, 3.4], size: 0.006, drift: 0.05, fall: -0.002, color: "#ffe6bd", glow: 0.3, opacity: 0.45, shy: 0.1 }]
export const EVERYTHING = 4
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
