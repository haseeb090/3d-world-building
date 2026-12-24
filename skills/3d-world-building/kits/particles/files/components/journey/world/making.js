// When the shapes of a cloud are made (Particles.js). One is a tenth of a second's work or so, and
// on a laptop three or four times that, so the page does not wait for them all: the one on show and
// the one it goes into come first, and then the rest, in the order the scroll meets them, in the
// time there is between two pictures. One that is met before its turn is finished at once.
//
// Runs in Node, for the tests.
import { atOnce, reorder, untangle, wind } from "./grains.js"

// The order to make `total` shapes in, for a page that shows the one at `at` and uses those from
// `first` to `last`: from it on up the list, from it back down, and then the other pages'.
export function inTurn(total, at, first, last) {
  const up = []
  const down = []
  const rest = []
  for (let k = 0; k < total; k++) (k < first || k > last ? rest : k < at ? down : up).push(k)
  return [...up, ...down.reverse(), ...rest]
}

// One that is wound or opened out of the shape before it keeps grain for grain with that one: it is
// dealt alike and shares its turn. Each names the first of its kin.
export function kinOf(shapes) {
  const kin = []
  shapes.forEach(({ by }, at) => kin.push(at && (by === "wind" || by === "open") ? kin[at - 1] : at))
  return kin
}

// Makes them, each in pieces, several at once if need be. `grains(at)` makes one as it comes
// (grains.js); `done(at, shape)`, in pieces as well, hands it on to be shown, its places last, and is
// asked again if those have changed since. `made` has what can be shown.
export function makerOf(shapes, count, grains, done) {
  const kin = kinOf(shapes)
  const made = []
  const laid = []
  const jobs = []
  const deals = new Map()
  function* make(at) {
    const own = yield* grains(at)
    if (!deals.has(kin[at])) {
      // Dealt so that its threads run on from those of a shape beside it that is there already.
      const beside = made[at - 1] ?? made[at + 1]
      const takes = beside && (yield* untangle(beside, own, count))
      if (!deals.has(kin[at])) deals.set(kin[at], takes) // one of its kin may have been met meanwhile
    }
    const takes = deals.get(kin[at])
    if (takes) yield* reorder(own, takes, count)
    // A galaxy can be told how to wind itself up only once there is something to wind into: the later
    // of the two sees to it.
    laid[at] = own
    const rope = shapes[at].by === "wind" ? at : at + 1
    if (shapes[rope]?.by === "wind" && laid[rope - 1] && laid[rope]) {
      yield* wind(laid[rope - 1], shapes[rope - 1], laid[rope], shapes[rope], count)
      if (made[rope - 1]) yield* done(rope - 1, made[rope - 1])
    }
    yield* done(at, own)
    made[at] = own
  }
  const job = (at) => (jobs[at] ??= make(at))
  return { made, step: (at) => job(at).next(), finish: (at) => atOnce(job(at)) }
}
