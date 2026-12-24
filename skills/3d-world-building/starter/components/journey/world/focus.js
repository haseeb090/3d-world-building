// The lens a journey may give (`lens: { focus: [[t, metres or [x, y, z]]], blur: [[t, 0..3]] }`):
// what it is focused on and how soft the rest is, at a point on the ride. Picture.js draws it. Focus
// is how far along the view the sharp plane stands, or a point in the world that stands in it. Blur
// 1 is a camera held at arm's length from its subject, 3 one that is nearly touching it.
// Plain JavaScript, so the tests can hold it.

const ease = (u) => u * u * (3 - 2 * u)

// A value read off [t, value] stops, eased into and out of each, held before the first and after
// the last. `mix(a, b, u)` joins two values.
export function read(stops, t, mix) {
  if (!stops?.length) return undefined
  if (t <= stops[0][0]) return stops[0][1]
  for (let index = 1; index < stops.length; index++) {
    const [t1, v1] = stops[index]
    if (t > t1) continue
    const [t0, v0] = stops[index - 1]
    return mix(v0, v1, ease((t - t0) / Math.max(t1 - t0, 1e-6)))
  }
  return stops[stops.length - 1][1]
}

// Focus and blur at `t`. A focus stop is metres from the camera, or a point in the world, whose
// distance `measure(point)` says (the camera's, as it stands). Focus is pulled in dioptres (one
// over the distance), as a lens's ring turns: an even pull from near to far, not one that
// rushes across the near metres and crawls through the far ones.
export function lensAt(lens, t, measure = () => 10) {
  if (!lens) return { focus: 10, blur: 0 }
  const metres = (value) => Math.max(0.05, typeof value === "number" ? value : measure(value))
  const focus = read(lens.focus, t, (a, b, u) => 1 / (1 / metres(a) + (1 / metres(b) - 1 / metres(a)) * u))
  const blur = read(lens.blur, t, (a, b, u) => a + (b - a) * u)
  return { focus: focus === undefined ? 10 : metres(focus), blur: Math.min(3, Math.max(0, blur ?? 0)) }
}

// Whether the lens's pass is drawn at all: not where the blur is nothing, on a machine drawing
// the lighter picture (`lite` from the start, `light` found out while running), or for a visitor
// who asks for reduced motion. Each of those is the picture as the starter draws it.
export const lensOn = (blur, { lite, light, still }) => blur > 0.002 && !lite && !light && !still

// The largest blur, in px of the canvas, at blur 1: a share of its height, so a phone and a
// large screen look alike.
export const BLUR_SHARE = 0.012
