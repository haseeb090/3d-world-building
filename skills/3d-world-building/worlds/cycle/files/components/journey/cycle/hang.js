// Where a part is while the bicycle comes apart: off square to what holds it, then round in a curve to
// where it hangs, turning as it goes. `apart` 0 to 1 is the whole bicycle's, and each part has its own
// stretch of it (`when`), so that they leave one after another and land in the order a mechanic
// would put them on. `gone` 0 to 1 takes a pair of bars right out of the picture; `upright` is for a
// window that is taller than it is wide.
const ease = (u) => u * u * (3 - 2 * u)
const flight = ([from, to], apart) => ease(Math.min(1, Math.max(0, (apart - from) / (to - from))))

export function hangs({ middle, off, to: wide, tall, turn, when }, { apart, gone, seconds, upright }, place, spin, euler) {
  const to = upright ? tall : wide
  const u = flight(when, apart)
  const g = gone * gone
  // The curve's own middle point lies straight off the part's seat.
  const lead = 2 * u * (1 - u) * 0.34 + gone * (1 - gone) * 0.4
  // What hangs in the air is never quite still.
  const drift = u * 0.006
  const beat = seconds * 0.7 + middle[0] * 9 + middle[1] * 5
  place.set(
    middle[0] + off[0] * lead + (to[0] - middle[0]) * u * u + g * 0.7,
    middle[1] + off[1] * lead + (to[1] - middle[1]) * u * u + g * 1.1 + Math.sin(beat) * drift,
    middle[2] + off[2] * lead + (to[2] - middle[2]) * u * u + g * 0.3
  )
  spin.setFromEuler(euler.set(turn[0] * u * u + Math.sin(beat * 0.8) * drift * 2, turn[1] * u * u + g * 0.9 + Math.cos(beat * 0.6) * drift * 3, turn[2] * u * u, "YXZ"))
  return u
}
