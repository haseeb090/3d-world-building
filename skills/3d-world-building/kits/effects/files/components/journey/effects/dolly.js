import { k } from "../journeys/rig.js"

// A dolly zoom: the camera runs straight along its view while the lens widens (or narrows) so a
// subject keeps its size on screen, and the room behind it stretches out (or draws in). Returns
// rail keys for a journey's `camera`, from `t0` to `t1`:
//
//   ...dolly(at("hero", 0.3), at("hall", 0.1), [0, 1.6, 7.4], [1.2, 1.5, 1], 30, 66, [0, 1.5, -10])
//
// `from` is where the camera starts, `subject` the point that keeps its size, `lens0` and `lens1`
// the field of view in degrees at each end, and `toward` the point the view looks at (the
// subject itself where not given). The camera runs from `from` toward that point and stops at
// the depth that keeps the subject's size: wider lens, nearer. A subject off the middle of the
// view keeps its place on screen as well as its size, so it can stand clear of the copy. The
// keys are close together so that the rail's spline, which eases the lens between each pair,
// cannot let the size breathe in between. The view does not turn, but the camera travels: put
// stops either side, not in it.
export function dolly(t0, t1, from, subject, lens0, lens1, toward = subject, steps = 16) {
  const line = toward.map((value, axis) => value - from[axis])
  const length = Math.hypot(...line)
  const axis = line.map((value) => value / length)
  // How deep the subject stands along the view.
  const deep = axis.reduce((sum, value, index) => sum + value * (subject[index] - from[index]), 0)
  const half = (fov) => Math.tan((fov * Math.PI) / 360)
  const keys = []
  for (let step = 0; step <= steps; step++) {
    const u = step / steps
    const fov = lens0 + (lens1 - lens0) * u * u * (3 - 2 * u)
    const walked = deep - (deep * half(lens0)) / half(fov)
    if (walked >= length) throw new Error("dolly: the camera would pass the point it looks toward; look further off")
    keys.push(k(t0 + (t1 - t0) * u, from.map((value, index) => value + axis[index] * walked), toward, fov))
  }
  return keys
}

// How big a subject stands on screen at a depth along the view and a lens: the share of the
// view's height that one metre there takes. A dolly holds it.
export const sizeOnScreen = (distance, fov) => 1 / (2 * distance * Math.tan((fov * Math.PI) / 360))
