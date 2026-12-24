// Poses: where a thing stands at each moment of a ride. The camera has its rail; a world's own
// moving things (a product that turns, a lid on its hinge, parts that come apart) each have a
// track, which the journey gives and the scene reads on every picture:
//
//   poses: {
//     can: [
//       [at("hero", 0), { at: [0, 1, 0], turn: 0 }],
//       [at("turn", 0.8), { turn: Math.PI * 2 }],          // says only what changes
//       [at("swap", 0.5), { turn: Math.PI * 6, variant: "mint" }, "linear"],
//     ],
//   }
//
// A track is a list of [t, pose] stops in order of t, in the journey's own beats. A pose is plain
// numbers and lists of numbers under whatever names the thing reads: `at` [x, y, z], `turn`
// (radians about the vertical, or [x, y, z]), `scale`, `open` and `apart` (0 to 1), and any
// other. A name a stop leaves out keeps the value it last had. Between two stops every number
// eases, gently away and gently home, and the thing holds before the first stop and after the
// last. A third entry changes how a stop is come to: "linear" runs at an even pace (a steady
// spin through several stops), "in" and "out" are each half of the ease, and "spring" goes a
// little past the stop and settles back on it (a lid that drops shut, a part that lands). A
// value that is not a number (variant: "mint") changes at the middle of the move, where a spin
// hides it.
//
// A turn is plain radians and is never wrapped, so 0 to Math.PI * 4 is two full turns.
//
// Plain JavaScript with no imports, so the tests load it in Node.

const EASE = {
  smooth: (x) => x * x * (3 - 2 * x),
  linear: (x) => x,
  in: (x) => x * x,
  out: (x) => 1 - (1 - x) * (1 - x),
  // A tenth past at two fifths of the way, back within a hundredth by four fifths, home at 1.
  spring: (x) => 1 - Math.exp(-6 * x) * Math.cos(2.5 * Math.PI * x),
}

const isList = Array.isArray
// A turn may be given as one number in one stop and three in the next: both are read as three.
const asTurn = (value) => (isList(value) ? value : [0, value, 0])

// Makes a track ready to read. `rest` is the pose the thing has where the journey gives it no
// track, or a stop leaves a name out. Returns read(t, out): the pose at t, written into `out`
// (the same object can be handed back in on every picture, so nothing is made to be thrown away).
export function poseTrack(stops = [], rest = {}) {
  let last = { ...rest }
  const filled = stops.map(([t, pose, ease = "smooth"]) => {
    last = { ...last, ...pose }
    return { t, pose: last, ease: EASE[ease] || EASE.smooth }
  })
  // A name first given part-way along holds that first value from the start.
  const names = [...new Set(filled.flatMap((stop) => Object.keys(stop.pose)))]
  for (const name of names) {
    const first = filled.find((stop) => stop.pose[name] !== undefined)?.pose[name]
    for (const stop of filled) if (stop.pose[name] === undefined) stop.pose[name] = first
  }
  const mixed = new Set(names.filter((name) => filled.some((stop) => isList(stop.pose[name])) && filled.some((stop) => typeof stop.pose[name] === "number")))
  const write = (out, name, from, to, x) => {
    if (mixed.has(name)) {
      from = asTurn(from)
      to = asTurn(to)
    }
    if (typeof from === "number" && typeof to === "number") out[name] = from + (to - from) * x
    else if (isList(from) && isList(to)) {
      const list = isList(out[name]) && out[name].length === from.length ? out[name] : (out[name] = new Array(from.length))
      for (let index = 0; index < from.length; index++) list[index] = from[index] + (to[index] - from[index]) * x
    } else out[name] = x < 0.5 ? from : to
  }
  return function read(t, out = {}) {
    if (!filled.length) {
      for (const name of Object.keys(rest)) write(out, name, rest[name], rest[name], 0)
      return out
    }
    let index = 0
    while (index < filled.length - 1 && t >= filled[index + 1].t) index += 1
    const from = filled[index]
    const to = t < from.t ? from : filled[Math.min(index + 1, filled.length - 1)]
    const span = to.t - from.t
    const x = span > 0 ? to.ease(Math.min(1, Math.max(0, (t - from.t) / span))) : 0
    for (const name of names) write(out, name, from.pose[name], to.pose[name], x)
    return out
  }
}

// Puts a pose on a three.js object: its place, its turn (the same order of turning the builder
// uses, so a thing posed and a thing built agree) and its size. Names it does not know are the
// thing's own to read.
export function applyPose(object, pose) {
  if (pose.at) object.position.set(pose.at[0], pose.at[1], pose.at[2])
  if (pose.turn !== undefined) {
    const [x, y, z] = asTurn(pose.turn)
    object.rotation.set(x, y, z, "YXZ")
  }
  if (pose.scale !== undefined) {
    if (isList(pose.scale)) object.scale.set(pose.scale[0], pose.scale[1], pose.scale[2])
    else object.scale.setScalar(pose.scale)
  }
  return object
}

// What is wrong with a track, in words, for the tests: an empty list when it is sound. `last` is
// how many beats the journey has.
export function checkTrack(stops, last) {
  const wrong = []
  if (!isList(stops) || !stops.length) return ["a track is a list of [t, pose] stops"]
  stops.forEach(([t, pose, ease], index) => {
    if (!Number.isFinite(t) || t < 0 || t > last) wrong.push(`stop ${index} is off the timeline`)
    if (index && !(t > stops[index - 1][0])) wrong.push(`stop ${index} does not come after the one before`)
    if (ease !== undefined && !EASE[ease]) wrong.push(`stop ${index}: no ease called ${ease}`)
    if (!pose || typeof pose !== "object") return wrong.push(`stop ${index} has no pose`)
    for (const [name, value] of Object.entries(pose)) {
      const numbers = isList(value) ? value : typeof value === "number" ? [value] : []
      if (!numbers.every(Number.isFinite)) wrong.push(`stop ${index}: ${name} is not a real number`)
    }
  })
  return wrong
}
