// Moves: what the parts of a world that move (MOVING, in world.js) do along a ride, written so
// a journey reads as what happens. Each helper returns pose stops, [t, pose, ease?], for the
// journey's `poses` (world/pose.js reads them):
//
//   poses: {
//     lid: hinge(at("hero", 0.05), at("hero", 0.5), -1.8),       // opens on its hinge
//     drawer: slide(at("open", 0.2), at("open", 0.7), [0, 0, 0.8]),
//     fan: spin(at("hero", 0), at("end", 1), 3),                 // three turns, at an even pace
//     watch: apart(at("apart", 0.1), at("apart", 0.5)),           // a whole set comes apart
//     ...train(GEARS, [[at("face", 0), 0], [at("apart", 1), -0.25, "linear"]]),
//   }
//
// A part's pose is measured from where the world puts it: `at` is how far it has moved, `turn`
// how far it has turned (radians, about its own up, or [x, y, z]), `scale` how much it has
// grown. A set's track gives one number, `apart` (0 together, 1 apart), and every part of that
// set moves along its own `away`. Two moves at once on one part go in two tracks: its own, and
// its set's. `track()` joins moves made one after another into one track.
//
// Also here, so the scene and the tests pose a part the same way: partMatrix and clockTurn.
// Plain JavaScript with three.js for maths only, so the tests load it in Node.
import * as THREE from "three"

const TURN = Math.PI * 2
const AXES = { x: 0, y: 1, z: 2 }
const about = (axis, angle) => {
  const turn = [0, 0, 0]
  if (!(axis in AXES)) throw new Error(`no axis called ${axis}: x, y or z`)
  turn[AXES[axis]] = angle
  return turn
}

// Turns on a hinge from `from` to `angle` radians between t0 and t1, about the part's own x (a
// lid hinged along its back edge), y (a door) or z (a lid hinged at its side). The part's origin
// must be its hinge (or `pivot` names the hinge in its own coordinates).
export function hinge(t0, t1, angle, { axis = "x", from = 0, ease } = {}) {
  return [[t0, { turn: about(axis, from) }], [t1, { turn: about(axis, angle) }, ease].filter((entry) => entry !== undefined)]
}

// Moves by `by` [x, y, z] metres from `from` between t0 and t1: a drawer, a slider, a stopper.
export function slide(t0, t1, by, { from = [0, 0, 0], ease } = {}) {
  return [[t0, { at: from }], [t1, { at: by }, ease].filter((entry) => entry !== undefined)]
}

// So many turns between t0 and t1 at an even pace, about the part's own up unless `axis` says
// otherwise. `from` is the turns it has already made. A negative count turns clockwise seen
// from above.
export function spin(t0, t1, turns, { from = 0, axis = "y" } = {}) {
  return [[t0, { turn: about(axis, from * TURN) }], [t1, { turn: about(axis, (from + turns) * TURN) }, "linear"]]
}

// A set comes apart between t0 and t1 (`amount` 1 is all the way), or back together with
// apart(t0, t1, 0, { from: 1 }).
export function apart(t0, t1, amount = 1, { from = 0, ease } = {}) {
  return [[t0, { apart: from }], [t1, { apart: amount }, ease].filter((entry) => entry !== undefined)]
}

// Moves made one after another, joined into one track in order of time. Two stops at the same
// moment become one (the later one's names win).
export function track(...moves) {
  const stops = moves.flat().map(([t, pose, ease]) => [t, { ...pose }, ease])
  stops.sort((a, b) => a[0] - b[0])
  const joined = []
  for (const stop of stops) {
    const last = joined[joined.length - 1]
    if (last && Math.abs(last[0] - stop[0]) < 1e-9) {
      Object.assign(last[1], stop[1])
      if (stop[2]) last[2] = stop[2]
    } else joined.push(stop)
  }
  return joined.map((stop) => (stop[2] ? stop : stop.slice(0, 2)))
}

// How fast each gear of a train turns against the first, from its teeth. A gear is
//   { id, teeth, pinion }   its pinion is driven by the wheel of the last gear before it that
//                           has teeth: it turns the other way, teeth / pinion times as fast
//   { id, on, times }       turns with another (`on`: its id), `times` as fast and the same way:
//                           a hand on a wheel's arbor (times 1), the hour hand (1 / 12)
export function ratios(gears) {
  const speed = {}
  let driver = null
  for (const gear of gears) {
    if (gear.on !== undefined) {
      if (!(gear.on in speed)) throw new Error(`${gear.id} turns on ${gear.on}, which is not before it in the train`)
      speed[gear.id] = speed[gear.on] * (gear.times ?? 1)
      continue
    }
    speed[gear.id] = driver ? (-speed[driver.id] * driver.teeth) / gear.pinion : 1
    if (gear.teeth) driver = gear
  }
  return speed
}

// A train of meshed gears turned together: `stops` are [t, turns, ease?] for the first gear (or
// for the gear named `by`: the minute hand, say), and every other turns at its own speed
// (ratios, above). Returns a track for each gear by its id, ready to spread into `poses`.
// "linear" keeps the train at an even pace between two stops.
export function train(gears, stops, { axis = "y", by } = {}) {
  const speed = ratios(gears)
  const per = by === undefined ? 1 : speed[by]
  if (!per) throw new Error(`no gear called ${by} in the train`)
  const turn = (turns, rate) => ({ turn: about(axis, ((turns * rate) / per) * TURN) })
  return Object.fromEntries(Object.entries(speed).map(([id, rate]) => [id, stops.map(([t, turns, ease]) => (ease ? [t, turn(turns, rate), ease] : [t, turn(turns, rate)]))]))
}

// What a part moved by the scene's clock adds to its turn about its own up, at `seconds`:
//   swing   radians either side, swung `rate` times a second (there and back): a balance wheel
//   tick    radians stepped on each time the swing passes its middle, in a quick snap: an escape
//           wheel and the train behind it, stepping with the balance
// Both are numbers of the pose, so a track can bring them in and out. The scene's clock stops
// while the scene holds still and for reduced motion, and so do these.
export function clockTurn(pose, rate = 1, seconds = 0) {
  let angle = 0
  if (pose.swing) angle += pose.swing * Math.sin(seconds * rate * TURN)
  if (pose.tick) {
    const beats = seconds * rate * 2
    const whole = Math.floor(beats)
    const part = Math.min(1, (beats - whole) / 0.12)
    angle += pose.tick * (whole + part * part * (3 - 2 * part))
  }
  return angle
}

const rest = new THREE.Matrix4()
const posed = new THREE.Matrix4()
const shift = new THREE.Vector3()
const unshift = new THREE.Matrix4()
const euler = new THREE.Euler()
const quaternion = new THREE.Quaternion()
const size = new THREE.Vector3()
const turned = (turn, extra = 0) => {
  const [x, y, z] = Array.isArray(turn) ? turn : [0, turn || 0, 0]
  return quaternion.setFromEuler(euler.set(x, y + extra, z, "YXZ"))
}

// Where a part stands, as a matrix: put where the world puts it (`at`, `turn`), then moved by its
// pose about its `pivot`, carried along its `away` by `apart`, and turned `extra` more radians
// about its own up (clockTurn). The scene sets each part's matrix from this; the tests pose its
// points with it.
export function partMatrix(part, pose = {}, amount = 0, extra = 0, out = new THREE.Matrix4()) {
  const at = part.at || [0, 0, 0]
  const pivot = part.pivot || [0, 0, 0]
  const away = part.away || [0, 0, 0]
  const moved = pose.at || [0, 0, 0]
  rest.compose(shift.set(at[0], at[1], at[2]), turned(part.turn), size.set(1, 1, 1))
  const scale = pose.scale ?? 1
  if (Array.isArray(scale)) size.set(scale[0], scale[1], scale[2])
  else size.setScalar(scale)
  posed.compose(
    shift.set(pivot[0] + moved[0] + away[0] * amount, pivot[1] + moved[1] + away[1] * amount, pivot[2] + moved[2] + away[2] * amount),
    turned(pose.turn, extra),
    size
  )
  unshift.makeTranslation(-pivot[0], -pivot[1], -pivot[2])
  return out.multiplyMatrices(rest, posed).multiply(unshift)
}
