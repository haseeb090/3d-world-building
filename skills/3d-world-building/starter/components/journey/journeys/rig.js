// What every journey is written with: camera keys, bearings, and a timeline of its own beats.

// A camera key: when (in the journey's beats), where the camera is, what it looks at, its lens.
export const k = (t, pos, look, fov = 48) => ({ t, pos, look, fov })

// A bearing: degrees right of straight ahead (straight ahead is -z, the way the home journey
// travels), degrees above level, and how far off the look point sits.
export function bearing(yaw, pitch, reach = 60) {
  const a = (yaw * Math.PI) / 180
  const b = (pitch * Math.PI) / 180
  return [Math.sin(a) * Math.cos(b) * reach, Math.sin(b) * reach, -Math.cos(a) * Math.cos(b) * reach]
}

// A key that holds a bearing: two of these with the same bearing make a dwell that does not turn.
export const rail = (t, pos, toward, fov = 48) => k(t, pos, [pos[0] + toward[0], pos[1] + toward[1], pos[2] + toward[2]], fov)

// The view from one point toward another, as `rail` wants it.
export const toward = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]

// A stop: two keys with the one view, the camera drifting from `from` to `to` while the visitor
// reads. One for the middle of each beat, where the page rests.
export const stop = (from, to, target, fov, t0, t1) => {
  const view = toward(from, target)
  return [rail(t0, from, view, fov), rail(t1, to, view, fov)]
}

// A phone's stop on one thing (a product on its stage): the camera `far` in front of `subject`
// (its middle, [x, y, z]; in front is +z) and `lift` above it, tilted down so the subject stands
// at height `n` of the screen (0 the middle, 1 the top). 0.2 to 0.35 clears a sheet docked over
// the lower half. For `cameraPortrait`.
export const phoneStop = (subject, far, n, lift, t0, t1, fov = 44) => {
  const [x, y, z] = subject
  const tilt = Math.atan(lift / far) + Math.atan(n * Math.tan((fov / 2) * (Math.PI / 180)))
  return stop([x - 0.08 * far, y + lift, z + far], [x - 0.08 * (far - 0.2), y + lift, z + far - 0.2], [x, y + lift - far * Math.tan(tilt), z], fov, t0, t1)
}

// A journey's own clock: at(key, fraction) is the start of that beat plus a fraction of it.
export function timeline(beats) {
  const index = Object.fromEntries(beats.map((entry, order) => [entry.key, order]))
  return (key, fraction = 0) => {
    if (!(key in index)) throw new Error(`no beat called ${key}`)
    return index[key] + fraction
  }
}

// Where a rail rests: from the first key of each stop (two keys with one bearing) to the second, as
// [from, to]. A key belongs to one stop: the way from a stop to the next is no rest, whatever it faces.
export function rests(rail) {
  const held = []
  for (let index = 1; index < rail.length; index++) {
    const key = rail[index - 1]
    const next = rail[index]
    if (![0, 1, 2].every((axis) => Math.abs(key.look[axis] - key.pos[axis] - (next.look[axis] - next.pos[axis])) < 1e-6)) continue
    held.push([key.t, next.t])
    index += 1
  }
  return held
}

// When each beat's words are up, [from, to] on the ride's clock: while the camera rests there, so that
// they are gone before it leaves. Where it never rests they stay for the whole beat, and the opening's,
// which rise with the page, go as soon as the visitor sets off. A journey may time a beat's own:
// `words: { hero: [0, 0.6] }`, in parts of the beat.
export function reading({ beats, words = {} }, rail = []) {
  const held = rests(rail)
  return beats.map(({ key }, index) => {
    if (words[key]) return words[key].map((part) => index + part)
    if (!index) return [0, beats.length > 1 ? 0.3 : 1]
    const here = held.filter(([from, to]) => Math.floor((from + to) / 2) === index)
    if (!here.length) return [index, index + 1]
    return [here[0][0] - 0.05, index === beats.length - 1 ? beats.length : here.at(-1)[1]]
  })
}

// A value read off a list of [t, value] stops.
export function ramp(stops, t) {
  if (t <= stops[0][0]) return stops[0][1]
  for (let index = 1; index < stops.length; index++) {
    if (t <= stops[index][0]) {
      const [t0, v0] = stops[index - 1]
      const [t1, v1] = stops[index]
      return v0 + (v1 - v0) * ((t - t0) / (t1 - t0))
    }
  }
  return stops[stops.length - 1][1]
}
