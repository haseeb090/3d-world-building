// A spring: how a thing that has been pushed comes to rest, a little past its mark and back.
// What answers the visitor's hand is moved by one (a product that leans to the pointer and
// settles after a knock, a card that tilts, a lens that opens): it never snaps and never
// drifts, and a push in the middle of a move is taken up from where the thing is.
//
//   const lean = { x: 0, v: 0 }                  where it is, and how fast it is going
//   springStep(lean, wanted, delta)              each picture: moves it toward `wanted`
//   lean.v += 4                                  a knock: a push, and the spring does the rest
//
// `stiffness` is how hard it pulls (170 is brisk, 60 slow) and `damping` how soon it settles
// (26 at stiffness 170 just does not overshoot; 14 swings past twice). Plain JavaScript with
// no imports, so the tests and the page's own scripts load it.
export function springStep(state, target, delta, stiffness = 170, damping = 18) {
  // Small steps of its own, so a long gap between two pictures cannot throw it.
  let left = Math.min(Math.max(delta, 0), 0.1)
  while (left > 1e-6) {
    const step = Math.min(left, 1 / 120)
    state.v += ((target - state.x) * stiffness - state.v * damping) * step
    state.x += state.v * step
    left -= step
  }
  // Put to rest outright once the move is too small to see, so nothing keeps the scene drawing.
  if (Math.abs(target - state.x) < 1e-4 && Math.abs(state.v) < 1e-3) {
    state.x = target
    state.v = 0
  }
  return state.x
}

export const atRest = (state, target) => state.x === target && state.v === 0
