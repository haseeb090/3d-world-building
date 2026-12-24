// Where every stem stands: in its bucket, and in the hand-tied bunch. Plain numbers in, plain numbers out.
//
// A hand-tied bunch is a spiral: each stem leans out from the point where the hand holds it and passes that
// point a little to one side, all of them the same way round. So their heads make a dome, their feet splay
// below, and the bunch stands by itself. Whatever is chosen, the heads are given room by pushing each
// other apart, so three kinds make as full a dome as five do, only smaller.
//
// A place for a stem is { at, tilt, way, turn, slide }: the point it passes (cm from the hand), how far it
// leans (radians) and which way (radians about the upright), how it is turned about itself, and how far it
// is drawn up (or let down) along itself.
import { seeded } from "../world/build.js"
import { KINDS } from "./flowers.js"
import { clamp } from "./plant.js"

const GOLD = Math.PI * (3 - Math.sqrt(5))

// What a choice brings.
export const BRINGS = { ranunculus: 5, tulip: 5, delphinium: 4, daisy: 4, poppy: 5 }
// Always there: the leaves round it.
export const GREENS = { eucalyptus: 5, fern: 4 }
// Every stem that can be in the bunch. `kind`, which of its kind it is, and which way it was made.
export const STEMS = Object.entries({ ...GREENS, ...BRINGS }).flatMap(([kind, count]) => Array.from({ length: count }, (_, index) => ({ kind, index, way: index % KINDS[kind].ways })))

// Where the greens go: which way (radians from the right hand round by the front), how far out for the size
// of the bunch, and how far up (cm).
const AROUND = {
  fern: [[-2.2, 0.72, -0.5], [-0.95, 0.72, -0.5], [-2.85, 1.05, -5], [-0.3, 1.05, -5]],
  eucalyptus: [[-1.6, 0.5, 3], [0.25, 1.2, -4], [2.9, 1.2, -4], [0.95, 1.22, -9], [2.2, 1.22, -9]],
}

// How far from the hand the middle of the heads is (cm): the dome. And how far the whole of it is tipped toward
// the visitor (radians), as a florist holds one out: the flowers in front look at them.
const DOME = 20.5
const TIPPED = 0.13

// Heads on a flat disc, each pushed off those it lies over until all have room: [{ x, y, r }], moved in
// place. `within` is the disc they keep to.
export function settle(heads, within, rounds = 120) {
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < heads.length; i++) {
      for (let j = i + 1; j < heads.length; j++) {
        const [a, b] = [heads[i], heads[j]]
        const [dx, dy] = [b.x - a.x || 0.01, b.y - a.y]
        const apart = Math.hypot(dx, dy)
        const over = (a.r + b.r - apart) / 2
        if (over <= 0) continue
        const by = (over * 0.5) / apart
        a.x -= dx * by
        a.y -= dy * by
        b.x += dx * by
        b.y += dy * by
      }
    }
    for (const head of heads) {
      const out = Math.hypot(head.x, head.y)
      const most = Math.max(0.1, within - head.r * 0.45)
      if (out > most) {
        head.x *= most / out
        head.y *= most / out
      }
    }
  }
  return heads
}

// Each stem's own way out, for the whole of the five kinds: the heads of one kind are kept apart.
const HOMES = (() => {
  const flowers = STEMS.filter((stem) => stem.kind in BRINGS)
  const seats = flowers.map((_, index) => {
    const out = Math.sqrt((index + 0.5) / flowers.length)
    return { x: out * Math.cos(index * GOLD), y: out * Math.sin(index * GOLD) }
  })
  const homes = new Map()
  // The widest first, and each where it is farthest from its own kind; the tall ones at the back.
  const likes = { delphinium: ({ y }) => -1.4 * Math.max(0, y + 0.3), ranunculus: ({ y }) => 0.25 * y, poppy: ({ y }) => 0.2 * y }
  for (const kind of ["poppy", "delphinium", "ranunculus", "daisy", "tulip"]) {
    const mine = []
    for (const stem of flowers.filter((one) => one.kind === kind)) {
      const far = (seat) => Math.min(1.1, ...mine.map((other) => Math.hypot(seat.x - other.x, seat.y - other.y)))
      const good = (seat) => far(seat) + (likes[kind]?.(seat) || 0)
      const best = seats.reduce((a, b) => (good(b) > good(a) + 1e-9 ? b : a))
      seats.splice(seats.indexOf(best), 1)
      mine.push(best)
      homes.set(stem, best)
    }
  }
  return homes
})()

// Where a stem's blooms are (cm), and which way it goes. `lean` is the way it leans times how far: [x, z].
function blooms({ kind, way, lean: [x, z], at, turn, slide }) {
  const tilt = Math.hypot(x, z)
  const [cw, sw] = tilt > 1e-6 ? [x / tilt, z / tilt] : [1, 0]
  const [ct, st] = [Math.cos(tilt), Math.sin(tilt)]
  return {
    line: [cw * st, ct, sw * st],
    heads: KINDS[kind].blooms[way].map(([aside, up, across, r, h]) => {
      // In the stem's own frame: outward, up it, and across.
      const [out, over, high] = [aside * Math.cos(turn) + across * Math.sin(turn), across * Math.cos(turn) - aside * Math.sin(turn), up + slide]
      const far = out * ct + high * st
      return [at[0] + cw * far - sw * over, at[1] + high * ct - out * st, at[2] + sw * far + cw * over, r, h, high]
    }),
  }
}

const ROOM = 1.05 // of the room their sizes ask for: a little air
const SQUARE = 4 // 2 would make balls of them, and a rim reaches past a ball: these are nearer drums
const SLIDE = 1.5 // cm a stem may be drawn up or let down, to pass over its neighbour or under it

// How far two blooms are in one another (`deep`: 0 where they touch or stand clear, 1 where they are one), and
// how far they would have to go to be clear, `aside` or `over` (below 0 where the second is the lower). They
// are wider than they are high, so how far apart they are is told along the stems and across them.
function within(a, b, line) {
  const off = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const along = off[0] * line[0] + off[1] * line[1] + off[2] * line[2]
  const beside = off.map((value, axis) => value - along * line[axis])
  const [apart, wide, tall] = [Math.hypot(...beside), (a[3] + b[3]) * ROOM, (a[4] + b[4]) * ROOM]
  const [x, y] = [(apart / wide) ** SQUARE, (Math.abs(along) / tall) ** SQUARE]
  const deep = Math.max(0, 1 - (x + y) ** (1 / SQUARE))
  if (!deep) return { deep }
  return { deep, aside: wide * (1 - y) ** (1 / SQUARE) - apart, over: (tall * (1 - x) ** (1 / SQUARE) - Math.abs(along)) * (along < 0 ? -1 : 1), apart, beside }
}
const between = (a, b) => {
  const sum = [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
  const long = Math.hypot(...sum)
  return sum.map((value) => value / long)
}

// The deepest any bloom is in one of another stem's.
export function deepest(stems) {
  const seen = stems.map(blooms)
  let most = 0
  seen.forEach((one, i) => seen.slice(i + 1).forEach((two) => {
    const line = between(one.line, two.line)
    for (const a of one.heads) for (const b of two.heads) most = Math.max(most, within(a, b, line).deep)
  }))
  return most
}

// Stems leant apart, or slid one over the other where that is the less way, until none of their blooms is in
// another, each about the point it passes; `closer` draws them together meanwhile round `about`, less and less,
// so they end as close as they can stand, and none leans further than `most`. A stem is { kind, way, lean, at, turn, slide }
// and `seat`, if where it passes goes with how it leans. Changed in place.
export function clear(stems, { rounds = 100, closer = 0, about = [0, 0], most = 1.2 } = {}) {
  const owner = stems.flatMap(({ kind, way }, index) => KINDS[kind].blooms[way].map(() => index))
  const reach = stems.flatMap(({ kind, way }) => KINDS[kind].blooms[way].map(([, , , r, h]) => Math.max(r, h)))
  const level = stems.map(({ slide }) => slide)
  for (let round = 0; round < rounds; round++) {
    for (const stem of stems) {
      const drawn = closer * Math.max(0, 1 - (1.5 * round) / rounds)
      const held = Math.min(1, most / Math.max(Math.hypot(...stem.lean), 0.001))
      stem.lean = stem.lean.map((value, axis) => (value + (about[axis] - value) * drawn) * held)
      if (stem.seat) stem.at = stem.seat(stem.lean)
    }
    const seen = stems.map(blooms)
    const heads = seen.flatMap((stem) => stem.heads)
    const moves = stems.map(() => [0, 0, 0])
    let touched = false
    for (let i = 0; i < heads.length; i++) {
      const a = heads[i]
      for (let j = i + 1; j < heads.length; j++) {
        const b = heads[j]
        const near = reach[i] + reach[j]
        if (owner[i] === owner[j] || (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2 > near * near) continue
        const { deep, aside, over, apart, beside } = within(a, b, between(seen[owner[i]].line, seen[owner[j]].line))
        if (deep < 0.002) continue
        touched = true
        const share = Math.abs(over) / Math.max(Math.abs(over) + aside, 0.001)
        const by = (aside * 0.42 * share) / Math.max(apart, 0.001)
        const [x, z] = apart > 0.001 ? [beside[0] * by, beside[2] * by] : [aside * 0.2, 0]
        const up = over * 0.42 * (1 - share)
        moves[owner[i]][0] -= x / a[5]
        moves[owner[i]][1] -= z / a[5]
        moves[owner[i]][2] -= up
        moves[owner[j]][0] += x / b[5]
        moves[owner[j]][1] += z / b[5]
        moves[owner[j]][2] += up
      }
    }
    if (!touched && !closer) break
    stems.forEach((stem, index) => {
      stem.lean = stem.lean.map((value, axis) => value + clamp(moves[index][axis], -0.05, 0.05))
      stem.slide = clamp(stem.slide + clamp(moves[index][2], -0.4, 0.4), level[index] - SLIDE, level[index] + SLIDE)
    })
  }
  for (const stem of stems) if (stem.seat) stem.at = stem.seat(stem.lean)
  return stems
}

// Which way round a stem is turned, so that it bends the way it leans.
const bent = ({ kind, way }) => (KINDS[kind].blooms[way].reduce((sum, [aside]) => sum + aside, 0) < 0 ? Math.PI : 0)

// The bunch, for what is chosen (a Set of kinds): `places`, a Map from each stem in it to its place, and
// `wide`, how far its outermost head leans (radians).
export function arrange(chosen) {
  const random = seeded(77)
  const jitter = new Map(STEMS.map((stem) => [stem, [random(), random(), random()]]))
  const flowers = STEMS.filter((stem) => chosen.has(stem.kind))
  const reach = Math.max(6.5, Math.sqrt(flowers.reduce((sum, { kind }) => sum + KINDS[kind].head ** 2, 0)))
  const stems = clear(flowers.map((stem) => {
    const { x, y } = HOMES.get(stem)
    const [a, b] = jitter.get(stem)
    // The outer ones sit lower, so it is round; and a spire stands with its foot well down among them.
    const far = DOME - 2.2 * (x * x + y * y) + (b - 0.5) * 2 - (stem.kind === "delphinium" ? 3.4 : 0)
    return { stem, ...stem, lean: [(x * reach) / DOME, (y * reach) / DOME + TIPPED], turn: bent(stem) + (a - 0.5) * 1.1, slide: far - KINDS[stem.kind].middle, seat: (lean) => beside(Math.hypot(...lean), Math.atan2(lean[1], lean[0])) }
  }), { rounds: 160, closer: 0.024, about: [0, TIPPED] })
  const places = new Map()
  let wide = 0.3
  for (const { stem, lean, at, turn, slide } of stems) {
    const tilt = Math.hypot(...lean)
    places.set(stem, { at, tilt, way: Math.atan2(lean[1], lean[0]), turn, slide })
    wide = Math.max(wide, tilt + (KINDS[stem.kind].head * 0.3) / DOME)
  }
  // The greens: fern in a fan behind the heads, eucalyptus out at the sides and low in front.
  for (const stem of STEMS.filter(({ kind }) => kind in GREENS)) {
    const [a, b] = jitter.get(stem)
    const [way, out, slide] = AROUND[stem.kind][stem.index]
    const tilt = Math.min(1.05, wide * out)
    const round = way + (a - 0.5) * 0.2
    places.set(stem, { at: beside(tilt, round), tilt, way: round, turn: (b - 0.5) * 0.6, slide })
  }
  return { places, wide, stems }
}

// Past the hand a little to one side, by how far it leans: the spiral.
function beside(tilt, way) {
  const by = 0.5 + Math.min(1, tilt * 1.8) * 1.1
  return [-Math.sin(way) * by, 0, Math.cos(way) * by]
}

// Stems stood in a bucket: `count` of a kind with their feet together at its floor and their necks spread
// round its rim (`rim` cm across the middle of it, `tall` cm up). `lean` is how much further those at
// the front come forward, to be seen, and `tier` how much lower (cm) they are than the middle ones, as those
// behind are higher. The places are from the middle of the floor.
export function stand({ kind, count, rim, tall, rise = 14, lean = 0.2, tier = 3, seed = 1 }) {
  const random = seeded(seed * 131 + count)
  const { head, middle, ways } = KINDS[kind]
  const within = Math.max(rim * 0.6, Math.sqrt((count * head * head) / 0.92))
  const heads = settle(Array.from({ length: count }, (_, index) => {
    const out = Math.sqrt((index + 0.5) / count) * within
    const way = index * GOLD + seed
    return { index, r: head, x: out * Math.cos(way), y: out * Math.sin(way) }
  }), within, 60)
  const length = tall + rise
  return heads.map(({ index, x, y }) => {
    const [a, b, c] = [random(), random(), random()]
    // Where the head is wanted, and the point at the rim the stem rests on.
    const forward = y + lean * length * (0.55 + 0.45 * (y / within))
    const out = Math.hypot(x, forward)
    const way = Math.atan2(forward, x)
    const near = Math.min(1, (rim * 0.86) / Math.max(out, 0.01))
    const neck = Math.min(out * near, (out * tall) / length + rim * 0.35)
    const tilt = Math.atan2(out - neck, length - tall)
    return {
      kind, way: index % ways,
      place: { at: [Math.cos(way) * neck, tall, Math.sin(way) * neck], tilt, way, turn: (a - 0.5) * 1.6, slide: length - tall - middle + (b - 0.5) * 2.2 - (y / within) * tier + c },
    }
  })
}

// Every bucket's stems, clear of one another and of the next bucket's: [{ kind, way, pot, place }], places in
// cm from the middle of the scene. `pots` are the world's (world.js POTS), in metres of `cm` each.
export function shelf(pots, cm) {
  const all = pots.flatMap((pot, index) => {
    const [rim, foot, tall] = [pot.rim / cm, pot.foot / cm, pot.tall / cm]
    // It rests on the rim, the nearer its edge the more it leans, so that its foot is still inside.
    const seat = ([x, z]) => {
      const tilt = Math.hypot(x, z) || 0.001
      const out = Math.min(rim * 0.86, Math.max(rim * Math.min(0.55, tilt * 2.2), Math.tan(tilt) * tall - foot * 0.7)) / tilt
      return [pot.at[0] / cm + x * out, pot.at[1] / cm + tall, pot.at[2] / cm + z * out]
    }
    return stand({ ...pot, rim, tall, seed: index + 2 }).map(({ kind, way, place }) => {
      const lean = [place.tilt * Math.cos(place.way), place.tilt * Math.sin(place.way)]
      // Leaves may cross as they like, and stand where they were put.
      if (!KINDS[kind].blooms) return { kind, way, pot, lean, at: place.at.map((value, axis) => value + pot.at[axis] / cm), turn: place.turn, slide: place.slide }
      return { kind, way, pot, lean, seat, at: seat(lean), turn: bent({ kind, way }) + place.turn * 0.6, slide: place.slide }
    })
  })
  // The step at the back and the counter before it are too far apart to meet.
  for (const row of [true, false]) clear(all.filter(({ kind, pot }) => KINDS[kind].blooms && pot.at[1] > 0 === row), { rounds: 80, most: 0.62 })
  return all.map(({ kind, way, pot, lean, at, turn, slide }) => ({ kind, way, pot, place: { at, turn, slide, tilt: Math.hypot(...lean), way: Math.atan2(lean[1], lean[0]) } }))
}
