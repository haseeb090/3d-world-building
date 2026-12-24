// A pocket watch on a watchmaker's bench, at forty times life: a case two metres across, gear
// teeth a few centimetres long. It is here as an example of parts that move (the moving kit):
// everything that stays put is one geometry (BUILT), and everything that hinges, turns or comes
// apart is a part of its own (MOVING), posed by the journeys. The lid opens on its hinge; under
// the crystal the dial, the hands and the movement (two plates, a train of wheels with real
// teeth, the escapement and the balance wheel) each lift away along the watch's axis.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Units are
// metres of the world (a fortieth of a metre of the real watch), y up, the leather of the bench
// at y = 0. The watch lies face up at the origin with twelve o'clock toward -z.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"

// The world's own colours. Brass and gilt warm against blued steel and a white enamel dial, on
// dark green leather: the lamp is the only warm light, so the metals carry the colour.
const PAINT = {
  brass: "#c4a058", brassLight: "#e6cd8a", brassDark: "#8a6c33", engraved: "#f1d792",
  gilt: "#d4b066", giltLight: "#ecd391", giltDark: "#a7843f",
  steel: "#b9bec5", steelDark: "#7a8089",
  blued: "#1f3f99", bluedDeep: "#13286a",
  ruby: "#8e1427",
  enamel: "#f2f1ec", sunk: "#e2e1db", mark: "#16171b",
  glass: "#000000",
  // The thread is waxed olive, a shade off the leather: a pale thread draws a dashed line
  // through whatever copy stands over the pad.
  leather: ["#163126", "#1b3b2e", "#11281f"], stitch: "#7f7b4c", leatherEdge: "#0c1d16",
  bench: "#2a1b12", benchEdge: "#1c120c", cabinet: "#2e2018", drawer: "#3a281d", pull: "#b88f47",
  card: "#ece7da", string: "#cfc4a6", ink: "#262a33",
  handle: "#22324f", knurl: "#9fa4ab",
}

const TAU = Math.PI * 2
const random = seeded(20261204)
const tone = new THREE.Color()
const mixed = (from, to, amount) => tone.set(from).lerp(new THREE.Color(to), Math.min(1, Math.max(0, amount))).getHex()
const fract = (value) => value - Math.floor(value)

// ---------------------------------------------------------------- the watch's measures
// Heights inside the watch, from the leather up. Each layer clears the one below it.
const H = {
  floor: 0.07, // the inside of the case back
  lower: [0.08, 0.115], // the lower plate
  levels: [0.13, 0.175, 0.22], // the three heights the wheels turn at
  balance: 0.245,
  upper: [0.285, 0.315], // the upper plate, and the balance cock on it to 0.335
  dial: [0.345, 0.36],
  hour: 0.368,
  minute: 0.381,
  crystal: 0.395,
  bezel: 0.445, // the top of the case, where the lid shuts
}
export const WATCH = { at: [0, 0, 0], radius: 1, movement: 0.86, top: H.bezel, dial: H.dial[1] }

// Where each arbor stands, seen from above ([x, z]), and its wheel. Two wheels that mesh stand
// their pitch radii apart: the centre wheel's teeth and the third wheel's pinion, and so on down
// the train to the escape wheel, which the pallets let go a tooth at a time.
const AT = {
  centre: [0, 0], barrel: [-0.12, -0.42], third: [0.36, 0.17], fourth: [0, 0.4],
  escape: [-0.3, 0.58], pallet: [-0.394, 0.426], balance: [-0.52, 0.22],
}
const apartBy = (a, b) => Math.hypot(AT[a][0] - AT[b][0], AT[a][1] - AT[b][1])
// The gears in the order they drive one another, with what turns on their arbors: the minute
// hand rides the centre wheel, the hour hand turns once to its twelve, the seconds hand rides the
// fourth wheel. The journeys turn the whole train with moves.js `train`.
export const TRAIN = [
  { id: "barrel", teeth: 66 },
  { id: "centre", teeth: 60, pinion: 11 },
  { id: "minute", on: "centre" },
  { id: "hour", on: "centre", times: 1 / 12 },
  { id: "third", teeth: 56, pinion: 12 },
  { id: "fourth", teeth: 48, pinion: 10 },
  { id: "seconds", on: "fourth" },
  { id: "escape", teeth: 15, pinion: 8 },
]
const of = Object.fromEntries(TRAIN.map((gear) => [gear.id, gear]))
// Pitch radii from the distances between arbors: a wheel and the pinion it drives share them in
// proportion to their teeth.
const pitch = {}
const pinionPitch = {}
const meshes = [["barrel", "centre"], ["centre", "third"], ["third", "fourth"], ["fourth", "escape"]]
for (const [driver, driven] of meshes) {
  const span = apartBy(driver, driven)
  const total = of[driver].teeth + of[driven].pinion
  pitch[driver] = (span * of[driver].teeth) / total
  pinionPitch[driven] = (span * of[driven].pinion) / total
}
pitch.escape = 0.112
// Each wheel is set turned so a tooth points at the pinion it drives, and each pinion is cut
// turned so a gap faces the wheel that drives it: the teeth sit between one another, and stay so
// as the train turns at its ratios.
const toward = (from, to) => Math.atan2(AT[to][0] - AT[from][0], -(AT[to][1] - AT[from][1]))
const REST = { escape: 0.1 }
const PINION = {}
for (const [driver, driven] of meshes) REST[driver] = -toward(driver, driven)
for (const [driver, driven] of meshes) PINION[driven] = toward(driven, driver) + REST[driven] - (0.5 * TAU) / of[driven].pinion
// Exported so the tests can hold the meshing: where two gears meet, their pitch circles touch.
export const GEARING = { AT, pitch, pinionPitch, meshes, REST, PINION }

// ---------------------------------------------------------------- shapes for metalwork
// An angle measured clockwise from twelve o'clock, as on a dial, to a point [x, z].
const polar = (radius, angle, centre = [0, 0]) => [centre[0] + radius * Math.sin(angle), centre[1] - radius * Math.cos(angle)]
const circle = (radius, count = 48, centre = [0, 0]) => Array.from({ length: count }, (_, index) => polar(radius, (index / count) * TAU, centre))

// The outline of a toothed wheel: rounded teeth on its pitch circle, or an escape wheel's long
// leaning teeth with a flat club at each tip.
function gearOutline(teeth, radius, { tip = 1, root = 1.25, club = false, turn = 0 } = {}) {
  const module = (2 * radius) / teeth
  const outer = radius + module * tip
  const inner = radius - module * root
  const step = TAU / teeth
  const points = []
  for (let index = 0; index < teeth; index++) {
    const c = index * step + turn
    if (club) {
      const deep = radius - module * 3
      points.push(polar(deep, c - 0.46 * step), polar(deep + (outer - deep) * 0.25, c - 0.36 * step), polar(outer, c - 0.04 * step), polar(outer - module * 0.25, c + 0.14 * step), polar(deep + (outer - deep) * 0.6, c + 0.18 * step), polar(deep, c + 0.28 * step))
    } else {
      points.push(
        polar(inner, c - 0.5 * step), polar(inner, c - 0.27 * step), polar(radius, c - 0.23 * step), polar(radius + module * 0.6 * tip, c - 0.16 * step),
        polar(outer, c - 0.05 * step), polar(outer, c + 0.05 * step), polar(radius + module * 0.6 * tip, c + 0.16 * step), polar(radius, c + 0.23 * step), polar(inner, c + 0.27 * step)
      )
    }
  }
  return points
}

// The openings between a wheel's spokes (its crossings): each spoke keeps its width from the hub
// to the rim.
function spokeHoles(rim, hub, spokes, width, turn = 0) {
  const holes = []
  const half = (radius) => Math.asin(Math.min(0.95, width / 2 / radius))
  for (let index = 0; index < spokes; index++) {
    const a0 = turn + (index / spokes) * TAU
    const a1 = turn + ((index + 1) / spokes) * TAU
    const hole = []
    for (let k = 0; k <= 14; k++) hole.push(polar(rim, a0 + half(rim) + ((a1 - a0 - 2 * half(rim)) * k) / 14))
    for (let k = 6; k >= 0; k--) hole.push(polar(hub, a0 + half(hub) + ((a1 - a0 - 2 * half(hub)) * k) / 6))
    holes.push(hole)
  }
  return holes
}

// A flat piece cut from sheet: an outline of [x, z] points with holes, `height` thick from y = 0,
// its edges eased by a small bevel that catches the light.
function cut(outline, holes, height, bevel = 0.003) {
  const point = ([x, z]) => new THREE.Vector2(x, -z)
  const shape = new THREE.Shape(outline.map(point))
  for (const hole of holes) shape.holes.push(new THREE.Path(hole.map(point)))
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.0005, height - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 1 })
  return geometry.rotateX(-Math.PI / 2).translate(0, bevel, 0)
}

// A flat ring standing `height` from its base: a rim, a chaton, a line on the dial. Four turned
// faces, so its edges stay crisp.
function ring(b, inner, outer, height, options = {}) {
  const sides = options.sides || 96
  const y = options.y || 0
  const put = { ...options, sides, at: [options.at?.[0] || 0, (options.at?.[1] || 0) + y, options.at?.[2] || 0] }
  b.lathe([[outer, 0], [outer, height]], put)
  b.lathe([[outer, height], [inner, height]], put)
  if (inner > 0) b.lathe([[inner, height], [inner, 0]], put)
  b.lathe([[inner, 0], [outer, 0]], put)
}

// A fine sheet laid on a flat face, divided small enough to carry a pattern point by point
// (`paint`), and trimmed to the face: Geneva stripes on a plate, perlage, a dial's snailing.
function sheet(width, depth, across, down, keep) {
  const sheet = new THREE.PlaneGeometry(width, depth, across, down).rotateX(-Math.PI / 2).toNonIndexed()
  const from = sheet.attributes.position.array
  const kept = []
  for (let at = 0; at < from.length; at += 9) {
    if (keep(from[at], from[at + 2]) && keep(from[at + 3], from[at + 5]) && keep(from[at + 6], from[at + 8])) kept.push(...from.slice(at, at + 9))
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(kept, 3))
  geometry.computeVertexNormals()
  return geometry
}

// Small things the movement is dressed with.
const jewel = (b, [x, z], y) => {
  ring(b, 0.024, 0.05, 0.006, { at: [x, y, z], color: PAINT.giltLight, sides: 28 })
  b.ball(0.026, { at: [x, y - 0.012, z], color: PAINT.ruby, detail: 2 })
}
const screw = (b, [x, z], y, turn = 0) => {
  b.cylinder(0.036, 0.038, 0.012, { at: [x, y, z], color: PAINT.blued, sides: 18 })
  b.box(0.062, 0.006, 0.009, { at: [x, y + 0.008, z], turn, color: PAINT.bluedDeep })
}

// ---------------------------------------------------------------- the parts that move
const parts = []
const part = (id, make, { made: stuff, ...settings } = {}) => {
  const b = createBuilder({ made: stuff, edge: 0.004 })
  make(b)
  parts.push({ id, geometry: b.geometry(), ...settings })
}
// What things are made of (surface.js). Polished brass gives back the light panels below; gilt
// plates and wheels are brushed and softer; the blued steel is near a mirror; the enamel is
// glossy but not metal. Each part's builder starts from one of these.
const BRASS = { is: "polished", rough: 0.16, size: 1.6 }
const GILT = { metal: 1, rough: 0.3 }
const BLUED = { metal: 1, rough: 0.14 }
const ENAMEL = { rough: 0.13 }
const CRYSTAL = { color: "#eef6f2", thick: 0.03, bend: 1.25, deep: 3, rough: 0.01 }
// How far each layer goes when the watch is all the way apart: up its own axis.
// The hands stay near the dial, so from the ride's height they are seen against its white and
// read as hands; lifted far they are a line against the dark wall.
const LIFT = { lower: 0.25, train: 0.75, upper: 1.35, dial: 1.95, hands: 2.13, crystal: 2.72 }
const lifted = (by) => ({ set: "watch", away: [0, by, 0] })
// The balance and everything it lets go swing and step by the clock on the second page.
export const BEAT = 0.8 // swings a second

// The case: a back domed to sit on the leather, a band, a bezel stepped in to hold the crystal,
// and inside, a darker floor the movement sits on. The pendant at twelve: a neck, a knurled
// crown and the bow, lying back on the leather. A knuckle of the hinge.
part("case", (b) => {
  const profile = [
    [0, 0], [0.3, 0.004], [0.55, 0.016], [0.74, 0.033], [0.87, 0.053], [0.94, 0.07], [0.972, 0.09], [0.99, 0.125], [0.999, 0.17],
    [1.0, 0.25], [0.998, 0.32], [0.99, 0.365], [0.975, 0.395], [0.955, 0.41], [0.952, 0.425], [0.944, 0.44], [0.93, H.bezel],
    [0.912, 0.442], [0.903, 0.43], [0.9, H.crystal], [0.885, H.crystal], [0.876, 0.385], [0.876, 0.09], [0.86, H.floor], [0.4, H.floor], [0, H.floor],
  ]
  b.lathe(profile, {
    sides: 128,
    paint: (x, y, z) => {
      const r = Math.hypot(x, z)
      if (r < 0.88 && y < H.crystal - 0.002) return mixed(PAINT.brassDark, PAINT.brass, 0.25)
      // A fine line turned round the band.
      return Math.abs(y - 0.25) < 0.012 && r > 0.99 ? PAINT.brassLight : PAINT.brass
    },
  })
  // The pendant: a neck from the band, a collar, the crown with its knurled edge, a domed end.
  const pendant = (radius, length, from, color, sides = 24) => b.cylinder(radius, radius, length, { at: [0, 0.25, -from], turn: [-Math.PI / 2, 0, 0], color, sides })
  pendant(0.085, 0.16, 0.97, PAINT.brass)
  b.lathe([[0.13, 0], [0.135, 0.02], [0.12, 0.05], [0.095, 0.07], [0, 0.07]], { at: [0, 0.25, -1.1], turn: [-Math.PI / 2, 0, 0], color: PAINT.brass, sides: 32 })
  b.add(cut(gearOutline(32, 0.15, { tip: 0.6, root: 0.6 }), [], 0.15, 0.004).rotateX(-Math.PI / 2), { at: [0, 0.25, -1.16], color: PAINT.brass })
  b.lathe([[0.15, 0], [0.14, 0.03], [0.1, 0.055], [0, 0.065]], { at: [0, 0.25, -1.31], turn: [-Math.PI / 2, 0, 0], color: PAINT.brassLight, sides: 32 })
  // The bow passes through the neck and lies back on the leather.
  b.add(new THREE.TorusGeometry(0.42, 0.04, 12, 64).rotateX(Math.PI / 2).translate(0, 0, -0.42), { at: [0, 0.25, -0.98], turn: [-0.27, 0, 0], color: PAINT.brass })
  // The hinge's middle knuckle, on the case.
  b.cylinder(0.036, 0.036, 0.16, { at: [0.08, H.bezel, -0.985], turn: [0, 0, Math.PI / 2], color: PAINT.brass, sides: 16 })
  b.box(0.16, 0.05, 0.06, { at: [0, H.bezel - 0.05, -0.965], color: PAINT.brass })
}, { made: BRASS })

// The lid: a dome turned on a hinge at twelve, built about that hinge (its origin), so it only
// has to be turned to open. Outside, engine turning: rays from a plain centre, then a band of
// waved rings. Inside, plain metal with words engraved on it (text in the world).
export const LID = { hinge: [0, H.bezel + 0.002, -1.0], open: -1.86 }
part("lid", (b) => {
  const outside = []
  for (let step = 0; step <= 40; step++) {
    const r = 1.0 - step / 40
    const y = r > 0.56 ? 0.01 + 0.125 * (1 - ((r - 0.56) / 0.44) ** 2) : 0.135 - 0.003 * (r / 0.56) ** 2
    outside.push([Math.max(0, r * 1.004), step === 0 ? -0.004 : y])
  }
  outside[0] = [1.004, -0.004]
  b.lathe(outside, {
    at: [0, 0, 1.0],
    sides: 192,
    paint: (x, y, z) => {
      const r = Math.hypot(x, z)
      const a = Math.atan2(x, -z)
      let light = 0.5
      if (r < 0.2) light = 0.62
      else if (r < 0.58) light = 0.5 + 0.42 * Math.cos(a * 36) * Math.min(1, (r - 0.2) / 0.06)
      else if (r < 0.64) light = 0.72
      else if (r < 0.93) light = 0.5 + 0.42 * Math.cos(r * 130 + 2.6 * Math.cos(a * 24))
      else light = 0.6
      return mixed(PAINT.brassDark, PAINT.brassLight, light)
    },
  })
  // Inside, from the middle out to the lip it shuts on.
  const inside = []
  for (let step = 0; step <= 24; step++) {
    const r = (step / 24) * 0.955
    inside.push([r, r > 0.56 ? 0.105 * (1 - ((r - 0.56) / 0.44) ** 2) - 0.003 : 0.102])
  }
  inside.push([0.955, -0.004], [1.004, -0.004])
  b.lathe(inside, { at: [0, 0, 1.0], sides: 128, color: mixed(PAINT.brass, PAINT.brassLight, 0.3) })
  // Its two knuckles either side of the case's, and the lifting tab at six.
  for (const x of [-0.17, 0.33]) b.cylinder(0.036, 0.036, 0.15, { at: [x, 0, 0.015], turn: [0, 0, Math.PI / 2], color: PAINT.brass, sides: 16 })
  b.box(0.12, 0.03, 0.09, { at: [0, -0.004, 2.03], color: PAINT.brass })
}, {
  at: LID.hinge,
  // Engine-turned: the cut lines spread the light, where a mirror lid would show it as one white spot.
  made: { metal: 1, rough: 0.27 },
  text: [{ text: "your words,\nengraved here", at: [0, 0.096, 1.0], turn: [Math.PI / 2, 0, 0], width: 0.95, color: PAINT.engraved, font: "display", italic: true }],
})

// The crystal: a shallow glass dome, outer face and inner, held by the bezel. It casts nothing.
part("crystal", (b) => {
  b.lathe([[0.902, H.crystal], [0.9, 0.42], [0.86, 0.437], [0.72, 0.451], [0.45, 0.459], [0, 0.462]], { color: PAINT.glass, sides: 96 })
  b.lathe([[0, 0.454], [0.45, 0.451], [0.72, 0.443], [0.86, 0.43], [0.892, 0.412], [0.895, H.crystal]], { color: PAINT.glass, sides: 96 })
}, { glass: CRYSTAL, shadow: false, ...lifted(LIFT.crystal) })

// The dial: white enamel with its hours as marks, a railway minute track, and a sunk seconds
// dial at six, snailed in fine rings.
const SECONDS = { at: AT.fourth, radius: 0.19 }
part("dial", (b) => {
  const top = H.dial[1]
  b.cylinder(0.884, 0.884, H.dial[1] - H.dial[0], { at: [0, H.dial[0], 0], color: PAINT.enamel, sides: 128 })
  // The minute track: two fine circles, sixty ticks between them.
  ring(b, 0.836, 0.843, 0.0016, { y: top, color: PAINT.mark, sides: 128 })
  ring(b, 0.776, 0.781, 0.0016, { y: top, color: PAINT.mark, sides: 128 })
  for (let minute = 0; minute < 60; minute++) {
    const a = (minute / 60) * TAU
    const [x, z] = polar(0.809, a)
    b.box(minute % 5 ? 0.0055 : 0.011, 0.0016, 0.06, { at: [x, top, z], turn: Math.PI - a, color: PAINT.mark })
  }
  // The hours: a lozenge at each, two at twelve.
  const lozenge = [[0, -0.085], [0.024, 0], [0, 0.085], [-0.024, 0]]
  for (let hour = 0; hour < 12; hour++) {
    const a = (hour / 12) * TAU
    for (const side of hour ? [0] : [-0.034, 0.034]) {
      const [x, z] = polar(0.675, a)
      b.add(cut(lozenge, [], 0.0022, 0), { at: [x + side * Math.cos(a), top, z + side * Math.sin(a)], turn: Math.PI - a, color: PAINT.mark })
    }
  }
  // The seconds dial, sunk a little and snailed: its fine rings catch the light differently.
  const [sx, sz] = SECONDS.at
  b.add(new THREE.RingGeometry(0.005, SECONDS.radius, 96, 24).rotateX(-Math.PI / 2), {
    at: [sx, top + 0.0008, sz],
    paint: (x, y, z) => mixed(PAINT.sunk, PAINT.enamel, 0.5 + 0.5 * Math.cos(Math.hypot(x, z) * 150)),
  })
  ring(b, SECONDS.radius - 0.004, SECONDS.radius, 0.0016, { at: [sx, top, sz], color: PAINT.mark, sides: 72 })
  ring(b, 0.131, 0.134, 0.0016, { at: [sx, top, sz], color: PAINT.mark, sides: 72 })
  for (let second = 0; second < 60; second++) {
    const a = (second / 60) * TAU
    const [x, z] = polar(second % 5 ? 0.158 : 0.152, a, SECONDS.at)
    b.box(second % 5 ? 0.003 : 0.006, 0.0016, second % 5 ? 0.024 : 0.036, { at: [x, top, z], turn: Math.PI - a, color: PAINT.mark })
  }
}, { made: ENAMEL, ...lifted(LIFT.dial) })

// The hands, in blued steel, each built pointing at twelve about its own arbor: a hollow ring
// near the tip of the hour and minute hands, a fine needle for the seconds.
const hand = (b, length, width, ring0, y, boss) => {
  const thick = 0.007
  const shaft = [[-width / 2, 0.06], [width / 2, 0.06], [width * 0.28, -ring0 + 0.03], [-width * 0.28, -ring0 + 0.03]]
  b.add(cut(shaft, [], thick, 0), { at: [0, y, 0], color: PAINT.blued })
  ring(b, 0.03, 0.05, thick, { at: [0, y, -ring0], color: PAINT.blued, sides: 40 })
  const tip = [[-width * 0.28, -ring0 - 0.045], [width * 0.28, -ring0 - 0.045], [0, -length]]
  b.add(cut(tip, [], thick, 0), { at: [0, y, 0], color: PAINT.blued })
  b.cylinder(boss, boss, thick + 0.004, { at: [0, y - 0.002, 0], color: PAINT.blued, sides: 28 })
}
// Ten past ten, as watches are shown: the journeys turn the hands on from here.
const TIME = { hour: -((10 + 8 / 60) / 12) * TAU, minute: -(8 / 60) * TAU, seconds: -(37 / 60) * TAU }
part("hour", (b) => {
  hand(b, 0.5, 0.05, 0.38, H.hour, 0.05)
  b.cylinder(0.028, 0.028, H.hour - H.dial[1], { at: [0, H.dial[1], 0], color: PAINT.giltDark, sides: 16 })
}, { turn: TIME.hour, made: BLUED, ...lifted(LIFT.hands) })
part("minute", (b) => {
  hand(b, 0.76, 0.04, 0.6, H.minute, 0.04)
  b.lathe([[0.026, 0], [0.024, 0.008], [0.012, 0.014], [0, 0.015]], { at: [0, H.minute + 0.007, 0], color: PAINT.blued, sides: 24 })
}, { turn: TIME.minute, made: BLUED, ...lifted(LIFT.hands) })
part("seconds", (b) => {
  b.add(cut([[-0.006, 0.055], [0.006, 0.055], [0.0025, -0.17], [-0.0025, -0.17]], [], 0.005, 0), { at: [0, H.hour - 0.003, 0], color: PAINT.blued })
  b.cylinder(0.016, 0.016, 0.009, { at: [0, H.hour - 0.005, 0], color: PAINT.blued, sides: 20 })
}, { at: [SECONDS.at[0], 0, SECONDS.at[1]], turn: TIME.seconds, made: BLUED, ...lifted(LIFT.hands) })

// The upper plate: a gilt disc with a round opening for the balance, dressed with Geneva stripes,
// jewels in gold settings where the arbors run, blued screws, and the balance cock reaching over
// the opening to hold the balance's top pivot.
const OPENING = { at: AT.balance, radius: 0.252 }
part("upper", (b) => {
  const [y0, y1] = H.upper
  b.add(cut(circle(WATCH.movement, 160), [circle(OPENING.radius, 72, OPENING.at)], y1 - y0, 0.004), { at: [0, y0, 0], color: mixed(PAINT.gilt, PAINT.giltLight, 0.35) })
  const inside = (x, z) => Math.hypot(x, z) < WATCH.movement - 0.012 && Math.hypot(x - OPENING.at[0], z - OPENING.at[1]) > OPENING.radius + 0.012
  b.add(sheet(1.74, 1.74, 96, 48, inside), {
    at: [0, y1 + 0.0008, 0],
    paint: (x) => {
      const band = fract(x / 0.145 + 0.3)
      return mixed(PAINT.giltDark, PAINT.giltLight, 0.25 + 0.75 * Math.pow(Math.sin(band * Math.PI), 0.7) * (0.55 + 0.45 * band))
    },
  })
  for (const id of ["centre", "third", "fourth", "escape", "pallet", "barrel"]) jewel(b, AT[id], y1)
  for (const [r, a] of [[0.79, 0.5], [0.79, 2.3], [0.62, 3.3], [0.79, 5.0], [0.4, 5.6]]) screw(b, polar(r, a), y1, a * 2)
  // The balance cock, from the plate out over the opening to the balance's pivot.
  const [bx, bz] = AT.balance
  const toward = Math.atan2(-bx, bz) // clockwise from twelve, from the balance to the centre
  const away = polar(OPENING.radius + 0.16, toward + Math.PI * 0, AT.balance)
  const across = [Math.cos(toward), Math.sin(toward)]
  const arm = [
    [away[0] - across[0] * 0.09, away[1] - across[1] * 0.09], [away[0] + across[0] * 0.09, away[1] + across[1] * 0.09],
    [bx + across[0] * 0.04, bz + across[1] * 0.04], [bx - across[0] * 0.04, bz - across[1] * 0.04],
  ]
  b.add(cut(arm, [], 0.022, 0.003), { at: [0, y1, 0], color: PAINT.giltLight })
  b.cylinder(0.075, 0.075, 0.022, { at: [bx, y1, bz], color: PAINT.giltLight, sides: 40 })
  jewel(b, AT.balance, y1 + 0.022)
  screw(b, away, y1 + 0.022, 0.7)
}, { made: GILT, ...lifted(LIFT.upper) })

// The lower plate: the movement's floor, in perlage (overlapping spots of circular graining),
// with three pillars that carry the upper plate and a jewel under each arbor.
part("lower", (b) => {
  const [y0, y1] = H.lower
  b.cylinder(WATCH.movement, WATCH.movement, y1 - y0, { at: [0, y0, 0], color: PAINT.gilt, sides: 128 })
  b.add(sheet(1.74, 1.74, 92, 92, (x, z) => Math.hypot(x, z) < WATCH.movement - 0.01), {
    at: [0, y1 + 0.0008, 0],
    paint: (x, y, z) => {
      const s = 0.15
      const row = Math.round(z / (s * 0.866))
      const cx = Math.round(x / s - (row % 2) * 0.5) + (row % 2) * 0.5
      const d = Math.hypot(x - cx * s, z - row * s * 0.866) / (s * 0.62)
      return mixed(PAINT.giltDark, PAINT.giltLight, 0.35 + 0.55 * Math.cos(Math.min(d, 1) * 9) * (1 - Math.min(d, 1) * 0.5))
    },
  })
  for (const a of [1.05, 2.8, 5.24]) b.cylinder(0.04, 0.045, H.upper[0] - y1, { at: [...polar(0.8, a)].flatMap((v, i) => (i ? [y1, v] : [v])), color: PAINT.brass, sides: 18 })
  for (const id of ["centre", "third", "fourth", "escape", "pallet", "balance", "barrel"]) jewel(b, AT[id], y1)
}, { made: GILT, ...lifted(LIFT.lower) })

// A wheel with its pinion and arbor, built about its own arbor. The wheel is gilt brass with
// crossings; the pinion and arbor are steel.
function gear(b, { teeth, radius, level, pinion, pinionRadius, pinionLevel, pinionTurn = 0, spokes = 5, club = false, colour = PAINT.gilt }) {
  const module = (2 * radius) / teeth
  const rim = radius - module * (club ? 3.4 : 1.25) - Math.max(0.018, radius * 0.08)
  const hub = Math.min(Math.max(0.05, radius * 0.17), rim * 0.6)
  b.add(cut(gearOutline(teeth, radius, { club }), spokes ? spokeHoles(rim, hub, spokes, Math.max(0.018, radius * 0.075), 0.3) : [], 0.022), { at: [0, level, 0], color: colour })
  b.cylinder(hub * 0.72, hub * 0.72, 0.012, { at: [0, level + 0.02, 0], color: PAINT.giltDark, sides: 24 })
  if (pinion) b.add(cut(gearOutline(pinion, pinionRadius, { tip: 0.9, root: 1.3, turn: pinionTurn }), [], 0.05, 0.002), { at: [0, pinionLevel - 0.014, 0], color: PAINT.steel })
  b.cylinder(0.013, 0.013, H.upper[0] - H.lower[1], { at: [0, H.lower[1], 0], color: PAINT.steel, sides: 10 })
}
const L = H.levels
const train = (id, make, extra = {}) => part(id, make, { at: [AT[id][0], 0, AT[id][1]], turn: REST[id] || 0, made: GILT, ...lifted(LIFT.train), ...extra })
// The barrel: the drum that holds the mainspring, its teeth round its foot, a steel ratchet wheel
// on its cover.
train("barrel", (b) => {
  b.lathe([[0, 0.12], [0.338, 0.12], [0.342, 0.125], [0.342, 0.192], [0.336, 0.197], [0, 0.197]], { color: PAINT.gilt, sides: 72 })
  b.add(cut(gearOutline(of.barrel.teeth, pitch.barrel), [circle(0.3, 48)], 0.022), { at: [0, L[0], 0], color: PAINT.gilt })
  const ratchet = []
  for (let index = 0; index < 30; index++) {
    const a = (index / 30) * TAU
    ratchet.push(polar(0.135, a), polar(0.16, a + (0.8 / 30) * TAU))
  }
  b.add(cut(ratchet, [circle(0.03, 16)], 0.014, 0.002), { at: [0, 0.197, 0], color: PAINT.steel })
  for (let index = 0; index < 3; index++) b.box(0.07, 0.004, 0.012, { at: [...polar(0.08, (index / 3) * TAU)].flatMap((v, i) => (i ? [0.211, v] : [v])), turn: (index / 3) * TAU, color: PAINT.steelDark })
  b.cylinder(0.02, 0.02, H.upper[0] - H.lower[1], { at: [0, H.lower[1], 0], color: PAINT.steel, sides: 12 })
})
train("centre", (b) => gear(b, { teeth: of.centre.teeth, radius: pitch.centre, level: L[2], pinion: of.centre.pinion, pinionRadius: pinionPitch.centre, pinionTurn: PINION.centre, pinionLevel: L[0] }))
train("third", (b) => gear(b, { teeth: of.third.teeth, radius: pitch.third, level: L[1], pinion: of.third.pinion, pinionRadius: pinionPitch.third, pinionTurn: PINION.third, pinionLevel: L[2] }))
train("fourth", (b) => gear(b, { teeth: of.fourth.teeth, radius: pitch.fourth, level: L[0], pinion: of.fourth.pinion, pinionRadius: pinionPitch.fourth, pinionTurn: PINION.fourth, pinionLevel: L[1] }), { rate: BEAT })
train("escape", (b) => gear(b, { teeth: of.escape.teeth, radius: pitch.escape, level: L[1], pinion: of.escape.pinion, pinionRadius: pinionPitch.escape, pinionTurn: PINION.escape, pinionLevel: L[0], spokes: 4, club: true, colour: PAINT.steel }), { rate: BEAT })
// The pallet fork, built along +x from its arbor toward the balance: two red pallet stones that
// catch the escape wheel's teeth behind it, and the fork that the balance's pin knocks to and fro.
const forkTurn = Math.atan2(-(AT.balance[1] - AT.pallet[1]), AT.balance[0] - AT.pallet[0])
train("pallet", (b) => {
  const y = L[1] + 0.003
  b.add(cut([[-0.03, -0.016], [0.17, -0.009], [0.17, 0.009], [-0.03, 0.016]], [], 0.012, 0.002), { at: [0, y, 0], color: PAINT.steel })
  b.add(cut([[0.165, -0.03], [0.215, -0.03], [0.215, -0.012], [0.18, -0.008], [0.18, 0.008], [0.215, 0.012], [0.215, 0.03], [0.165, 0.03]], [], 0.012, 0.002), { at: [0, y, 0], color: PAINT.steel })
  b.add(cut([[-0.06, -0.12], [-0.03, -0.12], [-0.02, 0], [-0.03, 0.12], [-0.06, 0.12], [-0.045, 0]], [], 0.012, 0.002), { at: [0, y, 0], color: PAINT.steel })
  for (const side of [-1, 1]) b.box(0.05, 0.016, 0.018, { at: [-0.085, y - 0.002, side * 0.112], turn: side * 0.5, color: PAINT.ruby })
  b.cylinder(0.011, 0.011, H.upper[0] - H.lower[1], { at: [0, H.lower[1], 0], color: PAINT.steel, sides: 10 })
}, { turn: forkTurn, rate: BEAT })
// The balance: a gold rim on three arms with timing screws round it, the blued hairspring coiled
// under it, and the roller with its pin below that, level with the fork.
train("balance", (b) => {
  const y = H.balance
  ring(b, 0.19, 0.222, 0.022, { y, color: PAINT.giltLight, sides: 72 })
  for (let index = 0; index < 3; index++) {
    const a = (index / 3) * TAU + 0.4
    const [x, z] = polar(0.1, a)
    b.box(0.028, 0.012, 0.2, { at: [x, y + 0.005, z], turn: Math.PI - a, color: PAINT.giltLight })
  }
  for (let index = 0; index < 16; index++) {
    const a = (index / 16) * TAU + 0.2
    const [x, z] = polar(0.226, a)
    b.cylinder(0.011, 0.011, 0.02, { at: [x, y + 0.011, z], turn: [Math.PI / 2, Math.PI - a, 0], color: PAINT.brassLight, sides: 10 })
  }
  b.cylinder(0.034, 0.034, 0.03, { at: [0, y - 0.004, 0], color: PAINT.giltDark, sides: 20 })
  const coil = []
  for (let step = 0; step <= 150; step++) {
    const u = step / 150
    const a = u * TAU * 7.5
    coil.push([...polar(0.04 + 0.13 * u, a)].flatMap((v, i) => (i ? [y - 0.012, v] : [v])))
  }
  b.tube(coil, 0.0045, { color: PAINT.blued, sides: 5 })
  b.cylinder(0.042, 0.042, 0.01, { at: [0, L[1] + 0.003, 0], color: PAINT.steel, sides: 24 })
  b.cylinder(0.007, 0.007, 0.022, { at: [0.033, L[1] - 0.002, 0], color: PAINT.ruby, sides: 8 })
  b.cylinder(0.012, 0.012, H.upper[1] + 0.02 - H.lower[1], { at: [0, H.lower[1], 0], color: PAINT.steel, sides: 10 })
}, { rate: BEAT })

export const MOVING = parts
// The places the journeys name, in the world's metres.
export const POINTS = {
  dial: [0, H.dial[1], 0],
  balance: [AT.balance[0], H.balance + LIFT.train, AT.balance[1]],
  escape: [AT.escape[0], L[1] + LIFT.train, AT.escape[1]],
  train: [AT.third[0], L[1] + LIFT.train, AT.third[1]],
  upper: [0.2, H.upper[1] + LIFT.upper, -0.35],
  lid: [0, LID.hinge[1] + Math.sin(-LID.open), LID.hinge[2] + Math.cos(LID.open)],
}

// ---------------------------------------------------------------- the bench
// Everything here is forty times life, and so is the grain of what it is made of (`size`).
const b = createBuilder({ edge: 0.02 })
// The bench top, oiled walnut, and on it a pad of green leather with a stitched edge.
b.box(44, 0.5, 30, { at: [0, -0.56, -2], color: PAINT.bench, is: "wood", size: 11, rough: 0.34, bump: 0.5, grain: "x" })
const PAD = { x: [-7.8, 6.2], z: [-3.8, 3.6] }
b.box(PAD.x[1] - PAD.x[0], 0.06, PAD.z[1] - PAD.z[0], { at: [(PAD.x[0] + PAD.x[1]) / 2, -0.06, (PAD.z[0] + PAD.z[1]) / 2], color: PAINT.leather[1], is: "leather", size: 11, rough: 0.46, edge: 0.025 })
const stitches = (from, to) => {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  const turn = -Math.atan2(to[1] - from[1], to[0] - from[0])
  for (let along = 0.1; along < length - 0.05; along += 0.19) {
    const u = along / length
    b.cushion(0.13, 0.026, 0.03, { at: [from[0] + (to[0] - from[0]) * u, -0.008, from[1] + (to[1] - from[1]) * u], turn: turn + 0.12, color: PAINT.stitch, sides: 8, rough: 0.8 })
  }
}
const inset = 0.22
stitches([PAD.x[0] + inset, PAD.z[0] + inset], [PAD.x[1] - inset, PAD.z[0] + inset])
stitches([PAD.x[1] - inset, PAD.z[0] + inset], [PAD.x[1] - inset, PAD.z[1] - inset])
stitches([PAD.x[1] - inset, PAD.z[1] - inset], [PAD.x[0] + inset, PAD.z[1] - inset])
stitches([PAD.x[0] + inset, PAD.z[1] - inset], [PAD.x[0] + inset, PAD.z[0] + inset])

// Behind the bench, a cabinet of small drawers with brass pulls, out of the lamp's reach, in a
// dark wall.
const BACK = -12.5
b.box(120, 40, 1, { at: [0, -8, BACK - 1.6], color: PAINT.benchEdge, rough: 0.9 })
b.box(30, 16, 1.2, { at: [0, -0.3, BACK - 0.6], color: PAINT.cabinet, is: "wood", size: 9, rough: 0.4 })
for (let row = 0; row < 7; row++) {
  for (let column = 0; column < 12; column++) {
    const x = -12.1 + column * 2.2
    const y = 0.4 + row * 1.6
    b.box(2.0, 1.4, 0.3, { at: [x, y, BACK + 0.15], color: mixed(PAINT.drawer, PAINT.cabinet, random() * 0.5), is: "wood", size: 7, rough: 0.36, edge: 0.05, grain: "x" })
    b.lathe([[0.001, 0.26], [0.1, 0.24], [0.15, 0.17], [0.12, 0.08], [0.06, 0.05], [0.06, 0], [0.001, 0]], { at: [x, y + 0.7, BACK + 0.3], turn: [Math.PI / 2, 0, 0], color: PAINT.pull, is: "polished", rough: 0.24, sides: 24 })
  }
}

// The tools of the work, set down around the watch.
// Tweezers, their points toward the watch.
b.group({ at: [-4.3, 0, 2.6], turn: 0.25 }, () => {
  for (const side of [-1, 1]) {
    b.add(cut([[0, 0], [0, side * 0.07], [2.4, side * 0.17], [5.2, side * 0.02], [5.2, side * 0.008], [2.4, side * 0.1]], [], 0.045, 0.006), { color: PAINT.steel, is: "brushed", size: 3 })
  }
  b.box(0.5, 0.07, 0.16, { at: [0.25, 0, 0], color: PAINT.steelDark, metal: 1, rough: 0.3 })
})
// A screwdriver lying along the front of the pad, its blade toward the tweezers: a blued handle,
// a knurled grip, a fine blade. The back of the pad is kept clear, because the first page's
// words stand over it.
b.group({ at: [3.3, 0.11, 2.85], turn: Math.PI - 0.1 }, () => {
  b.round(0.11, 2.8, { turn: [0, 0, -Math.PI / 2], color: PAINT.handle, metal: 1, rough: 0.22, edge: 0.03 })
  b.cylinder(0.12, 0.12, 0.9, { at: [-0.9, 0, 0], turn: [0, 0, -Math.PI / 2], color: PAINT.knurl, sides: 40, is: "knurl", size: 5, metal: 1 })
  b.cylinder(0.03, 0.02, 1.4, { at: [2.8, 0, 0], turn: [0, 0, -Math.PI / 2], color: PAINT.steel, sides: 16, metal: 1, rough: 0.2 })
})
// The ticket that goes with a watch in for repair, tied to the bow: the visitor's next step.
export const TICKET = { at: [2.12, 0.006, 1.4], turn: -0.42, size: [1.7, 1.05] }
b.group({ at: TICKET.at, turn: TICKET.turn }, () => {
  b.box(TICKET.size[0], 0.012, TICKET.size[1], { at: [0, -0.006, 0], color: PAINT.card, is: "paper", size: 5, edge: 0.004 })
  ring(b, 0.035, 0.07, 0.012, { at: [-TICKET.size[0] / 2 + 0.14, 0, 0], color: PAINT.brass, sides: 32, metal: 1, rough: 0.25 })
})
const tie = new THREE.Vector3(-TICKET.size[0] / 2 + 0.14, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), TICKET.turn).add(new THREE.Vector3(...TICKET.at))
b.tube([[tie.x, 0.012, tie.z], [tie.x - 0.2, 0.03, tie.z - 0.6], [1.25, 0.03, -0.8], [0.7, 0.06, -1.5], [0.43, 0.14, -1.42]], 0.014, { color: PAINT.string, sides: 8, is: "linen", size: 3 })

export const BUILT = b.geometry()
export const EVERYTHING = 4

// The room is dark and the watch is lit as a photographer lights one: a wide soft light up and
// behind, which the polished metal, the enamel and the crystal give back; a tall narrow one down
// the right side, which draws the line along the case; and a warm lamp from the left.
export const PANELS = [
  { at: [1.2, 8.4, -7.6], to: [0, 0.6, 0], size: [11, 6.4], color: "#fff8ee", power: 1.5 },
  { at: [7.4, 3.4, 0.4], to: [0, 0.4, 0], size: [1.3, 7], color: "#fff4e4", power: 5 },
  { at: [-6.4, 2.6, 3.4], to: [0, 0.4, 0], size: [2.2, 4.2], color: "#fff0da", power: 2.6 },
  { at: [0.6, 1.4, 9], to: [0, 0.3, 0], size: [9, 1.6], color: "#fff6ea", power: 0.9 },
]
export const LAMPS = [{ at: [-3.4, 6.4, 2.2], aim: [3.4, -6.2, -2.2], wide: 0.66, soft: 0.9, color: "#fff1dd", power: 168, reach: 30, shadow: true }]
// The ticket's words, in the page's own type (world/Assets.js draws them), at a weight whose thin strokes
// hold at this size.
export const ASSETS = [
  { text: "cleaned, oiled\nand put back together", at: [TICKET.at[0] + 0.06, TICKET.at[1] + 0.009, TICKET.at[2]], turn: [-Math.PI / 2, TICKET.turn, 0], width: 1.25, color: PAINT.ink, font: "body", weight: 600, italic: true },
]
// A room at night lit by one lamp: the sun is brought to within a few metres and kept low, shadows
// are worked out over the bench alone, and the camera may come close to the parts.
export const SETTING = {
  sun: 0.12, ambient: 0.4, fog: 14, shadow: [6, 10], sunAt: 7, bias: [-0.0003, 0.015], near: 0.05, sunY: 1.15, evenFog: true,
  shadeBox: [-5, -0.7, -4.6, 6.6, 3.6, 4.4], bounce: 1, rim: 0,
  picture: { exposure: 1.12, contrast: 1.08, colour: 1.04, bloom: 0.55, reach: 0.22, corners: 0.7, vignette: 0.26 },
}
// Dust turning slowly in the lamplight.
export const AIR = [{ kind: "dust", count: 140, box: [7, 4, 7], band: [0.2, 4.5], size: 0.007, drift: 0.05, fall: -0.002, color: "#ffe2b4", glow: 0.3, opacity: 0.5, shy: 0.1 }]
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
