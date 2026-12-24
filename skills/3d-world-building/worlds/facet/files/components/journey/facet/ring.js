// The ring: a slim platinum band with a row of small stones let into it, and a head whose eight
// claws rise from the band and turn over the edge of the stone. One unit is a centimetre. The ring
// stands on its own middle: its finger looks along z, its stone up y.
import { createBuilder } from "../world/build"

const { cos, sin, PI, max, min } = Math
export const PLATINUM = { color: "#e9e7e2", metal: 1, rough: 0.13 }
const ease = (from, to, value) => {
  const x = min(1, max(0, (value - from) / (to - from)))
  return x * x * (3 - 2 * x)
}

export const INNER = 0.86
// The stone the head is made for: half its width, how much longer it is than wide, where its girdle lies.
export const HEAD = { half: 0.46, across: 1.07, square: 2.9, girdle: 1.5 }
// The small stones: each a radius, a gap, and the stretch of the band they fill, from the top.
export const PAVE = { radius: 0.062, step: 0.1295, from: 0.2, count: 9 }

// How thick and how wide the band is, going round from the top.
const thick = (a) => 0.125 + 0.035 * ease(2.6, 0.7, a)
const half = (a) => 0.088 + 0.014 * ease(2.6, 0.7, a)
const outer = (a) => INNER + thick(a)
const FROM = PAVE.from - 0.09
const seat = Array.from({ length: PAVE.count }, (_, index) => PAVE.from + index * PAVE.step)
const TO = seat.at(-1) + 0.085

// One place on the band, \`a\` from the top (either way round), as a frame: out from the finger, and along.
const spot = (a, r, z = 0) => [sin(a) * r, cos(a) * r, z]

export const SEATS = [-1, 1].flatMap((side) => seat.map((a) => ({ at: spot(a * side, outer(a) - 0.012), turn: -a * side })))

function band(b) {
  const rows = []
  const steps = 420
  for (let step = 0; step <= steps; step++) {
    const round = (step / steps) * PI * 2
    const a = min(round, PI * 2 - round)
    const [w, r] = [half(a), outer(a)]
    const cut = ease(FROM - 0.03, FROM, a) * (1 - ease(TO, TO + 0.05, a))
    const dome = 0.022 * (1 - cut)
    const wall = w - 0.026 // where the rail beside the small stones ends
    const over = (z) => r + dome * (1 - (z / w) ** 2)
    const deep = 0.055 * cut
    const e = 0.009
    // Across the outside, down the side, across the finger's side, and up.
    const right = [[wall - e, over(wall - e) - deep], [wall, over(wall) - deep * 0.92], [wall + 0.002, over(wall) - e * 0.6 * cut], [wall + 0.005, over(wall)], [(wall + w) / 2, over((wall + w) / 2)], [w - e, over(w - e)], [w - e * 0.3, over(w) - e * 0.3], [w, over(w) - e], ...[0.2, 0.4, 0.6, 0.8].map((share) => [w + 0.02 * sin(share * PI), over(w) - e + (INNER + 0.024 - over(w) + e) * share]), [w, INNER + 0.024], [w - 0.006, INNER + 0.008], [w - 0.024, INNER]]
    const flat = [0.66, 0.33].map((share) => [share * wall, over(share * wall) - deep])
    const inside = [0.6, 0.3].map((share) => [share * w, INNER - 0.004])
    const section = [[0, over(0) - deep], ...flat.slice().reverse(), ...right, ...inside, [0, INNER - 0.005]]
    const whole = [...section, ...section.slice(1, -1).reverse().map(([z, high]) => [-z, high])]
    rows.push(whole.map(([z, high]) => [sin(round) * high, cos(round) * high, z]))
  }
  b.skin(rows, { closed: true, fine: 1, ...PLATINUM })
  // The beads that hold the small stones, two at each meeting, raised from the rails.
  for (const side of [-1, 1]) {
    for (let index = 0; index <= PAVE.count; index++) {
      const a = PAVE.from + (index - 0.5) * PAVE.step
      for (const z of [-1, 1]) b.ball(0.0195, { at: spot(a * side, outer(a) + 0.004, z * (half(a) - 0.041)), detail: 2, scale: [1, 1, 1], ...PLATINUM })
    }
  }
}

const outline = (turn, share = 1, off = 0) => {
  const { half: h, across, square } = HEAD
  const r = (Math.abs(cos(turn)) ** square + Math.abs(sin(turn)) ** square) ** (-1 / square)
  const [x, z] = [r * cos(turn) * h * share, r * sin(turn) * across * h * share]
  const far = Math.hypot(x, z)
  return [x * (1 + off / far), z * (1 + off / far)]
}
function gallery(b, share, y, radius, square = 1) {
  b.tube(Array.from({ length: 48 }, (_, step) => {
    const [x, z] = outline((step / 48) * PI * 2, share)
    return [x * square, y, z * square]
  }), radius, { closed: true, steps: 192, sides: 14, ...PLATINUM })
}

const g = createBuilder()
band(g)
// The head's two rails, and the seat it stands on.
gallery(g, 0.36, 1.115, 0.026)
gallery(g, 0.7, 1.31, 0.021)
export const METAL = g.geometry()
// The rails again, in the stone's own measure: how wide and how high each is (stone.js).
export const RAILS = [0.7, (1.31 - HEAD.girdle) / HEAD.half, 0.36, (1.115 - HEAD.girdle) / HEAD.half]

// One corner's pair of claws, for the corner toward +x +z. It opens about its foot (CLAW).
const CORNER = Math.atan2(HEAD.across, 1)
export const CLAW = { foot: [cos(CORNER) * 0.17, 1.12, sin(CORNER) * 0.17], axis: [sin(CORNER), 0, -cos(CORNER)] }
const c = createBuilder()
for (const side of [-1, 1]) {
  const path = [[0.045, 0.985, 0.013], [0.165, 1.1, 0.018], [0.262, 1.205, 0.03], [0.375, 1.325, 0.044], [0.485, 1.43, 0.055], [0.546, 1.5, 0.06], [0.546, 1.556, 0.06], [0.51, 1.59, 0.058], [0.478, 1.601, 0.056]]
    .map(([r, y, off]) => [cos(CORNER) * r - sin(CORNER) * off * side, y, sin(CORNER) * r + cos(CORNER) * off * side])
  c.tube(path, (t) => 0.03 + 0.008 * ease(0.2, 0.62, t) - 0.006 * ease(0.7, 0.95, t), { steps: 72, sides: 24, ...PLATINUM })
  c.ball(0.032, { at: path.at(-1), detail: 5, ...PLATINUM })
}
export const CLAWS = c.geometry()
