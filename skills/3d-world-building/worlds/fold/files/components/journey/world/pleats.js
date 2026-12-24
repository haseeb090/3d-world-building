// One sheet of paper, folded into a lampshade. Worked out as geometry, and never stretched.
//
// The sheet is a strip of flat panels with a crease between each and the next. The creases lean a
// little, and every panel has a second, softer crease from its lower left corner to its upper
// right. That is the whole design: fold the strip into pleats, roll it up, and because the creases
// lean, the ring can only close with a twist. At every moment each panel is two flat triangles
// whose sides are as long as they were on the table (pleats.test.mjs measures them).
//
// Plain arithmetic with no imports, so the world file and the tests can use it too.

// The shade it ends as. Everything about the flat sheet follows from this.
export const SHADE = { pleats: 12, outer: 0.86, inner: 0.665, twist: -1, height: 2.6 }
export const PANELS = SHADE.pleats * 2
const PHI = Math.PI / SHADE.pleats // from one crease to the next, once it is a ring
export const THICK = 0.007
export const TAB = 0.3 // of a panel: what is tucked in behind where the ends meet
const END = 0.95 // where the last panel is cut, just short of the crease it closes on

// The sheet that folds into it: panels `wide` by `high`, their creases `lean` metres off upright.
export const SHEET = (() => {
  const { outer, inner, twist, height } = SHADE
  const half = Math.sin(twist / 2) ** 2
  // The inner creases lean less far, being nearer the middle, so they stand out by this at each end.
  const over = (height - Math.sqrt(height ** 2 + 4 * half * (outer ** 2 - inner ** 2))) / 2
  const wide = Math.sqrt((outer - inner) ** 2 + 4 * outer * inner * Math.sin(PHI / 2) ** 2 + over ** 2)
  const crease = Math.sqrt(4 * outer ** 2 * half + height ** 2)
  const corner = Math.sqrt(outer ** 2 + inner ** 2 - 2 * outer * inner * Math.cos(PHI + twist) + (height - over) ** 2)
  const lean = (corner ** 2 - wide ** 2 - crease ** 2) / (2 * wide)
  return { wide, lean, crease, corner, high: Math.sqrt(crease ** 2 - lean ** 2), long: wide * PANELS }
})()
const { wide: W, lean: S, crease: C, corner: K, high: H } = SHEET
const FLAT = 0.012 // radians: scored and not yet folded
const SHARP = 1.08 // how far each panel is turned up in a pressed pleat
const deep = (turn) => W * (H / C) * Math.sin(turn)

// ---------------------------------------------------------------- the ring
// With `phi` from crease to crease and pleats `depth` deep there is one way for the panels to
// stand. Four lengths have to come out right (a panel's edge, an outer crease, an inner one, the
// corner to corner one) and four numbers say how it stands: `pitch` between creases, how far the
// inner creases stand `over`, how far the top is `drawn` along, and how `tall` it is.
export function ringOf(phi, depth) {
  const k = 2 * Math.sin(phi / 2)
  const pitch = Math.sqrt(W * W - depth * depth)
  const x = [pitch, 0, (W * S) / pitch, 0]
  x[3] = Math.sqrt(C * C - x[2] ** 2)
  const miss = ([p, o, d, h]) => {
    const bend = k / p // 1 / the ring's radius
    const [out, into] = [d * (1 + (depth * bend) / 2), d * (1 - (depth * bend) / 2)]
    const cos = Math.sqrt(Math.max(0, 1 - ((d * bend) / 2) ** 2))
    return [
      depth ** 2 + p ** 2 * (1 - ((depth * bend) / 2) ** 2) + o ** 2 - W ** 2,
      out ** 2 + h ** 2 - C ** 2,
      into ** 2 + (h - 2 * o) ** 2 - C ** 2,
      depth ** 2 + (1 - ((depth * bend) / 2) ** 2) * (p * cos + d * Math.cos(phi / 2)) ** 2 + (h - o) ** 2 - K ** 2,
    ]
  }
  // Newton's method: from the strip lying straight it is home in a few steps.
  for (let step = 0; step < 12; step++) {
    const off = miss(x)
    if (Math.max(...off.map(Math.abs)) < 1e-12) break
    const rows = off.map((value) => [0, 0, 0, 0, -value])
    for (let at = 0; at < 4; at++) {
      const moved = x.slice()
      moved[at] += 1e-6
      miss(moved).forEach((value, row) => (rows[row][at] = (value - off[row]) / 1e-6))
    }
    for (let at = 0; at < 4; at++) {
      let best = at
      for (let row = at + 1; row < 4; row++) if (Math.abs(rows[row][at]) > Math.abs(rows[best][at])) best = row
      ;[rows[at], rows[best]] = [rows[best], rows[at]]
      for (let row = 0; row < 4; row++) {
        if (row === at) continue
        const share = rows[row][at] / rows[at][at]
        for (let column = at; column < 5; column++) rows[row][column] -= share * rows[at][column]
      }
    }
    for (let at = 0; at < 4; at++) x[at] += rows[at][4] / rows[at][at]
  }
  const [p, over, drawn, tall] = x
  const middle = p / k
  return { over, tall, outer: middle + depth / 2, inner: middle - depth / 2, twist: 2 * Math.asin((drawn * k) / (2 * p)) }
}

// ---------------------------------------------------------------- where every crease is
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const mix = (a, b, x) => a + (b - a) * x

// How the sheet stands. `pleat` 0 flat to 1 pressed, one pleat after another from its left end;
// `tip` 0 lying to 1 standing on its lower edge; `roll` 0 a straight strip to 1 a closed ring;
// `move` 0 where it lies to 1 round its stand; `lift` metres above its seat; `turn` round the
// stand; `curl` how far its free corner is lifted.
export const REST = { pleat: 0, tip: 0, roll: 0, move: 0, lift: 0, turn: 0, curl: 1 }

// Writes both ends of every crease, in the world: [x, y, z] of the foot and of the head, one crease
// after another, the first of them the edge of the tab. `lies` is where the middle of the
// flat sheet is, `stands` the foot of the finished shade on the line of its stand.
export function creasesAt({ pleat, tip, roll, move, lift, turn }, { lies, stands }, out = new Float64Array((PANELS + 2) * 6)) {
  const lines = PANELS + 2
  let tall
  if (pleat < 1) {
    // One pleat after another: along the strip (n) and up (y), the creases all still parallel.
    const turned = (panel) => {
      const from = (Math.max(0, panel >> 1) / SHADE.pleats) * 0.62
      return mix(FLAT, SHARP, ease((pleat - from) / 0.38))
    }
    let along = 0
    const n = new Float64Array(lines)
    for (let line = 0; line < lines; line++) {
      n[line] = along
      along += W * (H / C) * Math.cos(turned(line - 1))
    }
    const down = (W * S) / C // each panel also steps this far along the crease
    const [vn, ve] = [n[lines - 1] - n[1], PANELS * down]
    const length = Math.hypot(vn, ve)
    const middle = SHADE.pleats + 1
    tall = (C * vn) / length
    for (let line = 0; line < lines; line++) {
      const [pn, pe] = [n[line] - n[middle], (line - middle) * down]
      const up = line % 2 ? 0 : deep(turned(line - 1 - (line === lines - 1 ? 1 : 0)))
      for (let end = 0; end < 2; end++) {
        const e = pe + (end - 0.5) * C
        out.set([(pn * vn + e * ve) / length, (-pn * ve + e * vn) / length, up], (line * 2 + end) * 3)
      }
    }
  } else {
    const ring = ringOf(Math.max(1e-5, PHI * roll), mix(deep(SHARP), SHADE.outer - SHADE.inner, ease(roll * 1.3)))
    tall = ring.tall
    for (let line = 0; line < lines; line++) {
      const odd = line % 2 === 0 // (the tab's edge comes before the first crease)
      const radius = odd ? ring.outer : ring.inner
      for (let end = 0; end < 2; end++) {
        const round = (line - 1 - SHADE.pleats) * Math.max(1e-5, PHI * roll) + (end - 0.5) * ring.twist
        const height = odd ? (end ? tall : 0) : end ? tall - ring.over : ring.over
        out.set([radius * Math.sin(round), height - tall / 2, radius - ring.inner - 2 * radius * Math.sin(round / 2) ** 2], (line * 2 + end) * 3)
      }
    }
  }
  // From the strip's own measure (along, up it, out of it) into the world: it tips up on its near
  // edge, and is carried round to where it stands.
  const angle = (tip * Math.PI) / 2
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)]
  const near = lies[2] + tall / 2
  // It comes to the stand from the front and closes behind it, never nearer than it ends.
  const front = SHADE.inner + 2.4 * (1 - roll) ** 2
  const x0 = mix(lies[0], stands[0], move)
  const y0 = mix(lies[1] + THICK / 2 + (tall / 2) * sin, stands[1] + tall / 2 + lift, move)
  const z0 = mix(near - (tall / 2) * cos, stands[2] + front, move)
  const [st, ct] = [Math.sin(turn), Math.cos(turn)]
  for (let at = 0; at < lines * 6; at += 3) {
    const [x, up, away] = [out[at], out[at + 1], out[at + 2]]
    const px = x0 + x
    const pz = z0 - up * cos + away * sin
    if (turn) {
      const [dx, dz] = [px - stands[0], pz - stands[2]]
      out[at] = stands[0] + dx * ct + dz * st
      out[at + 2] = stands[2] - dx * st + dz * ct
    } else {
      out[at] = px
      out[at + 2] = pz
    }
    out[at + 1] = y0 + up * sin + away * cos
  }
  return out
}

// ---------------------------------------------------------------- the paper itself
// Both of its sides and the thickness between them, as triangles. `sheet` says of each point: how
// far across its panel (0 to 1), how far up (0 to 1), which panel, and which side (1 the side that
// is up on the table and out on the shade, -1 the other, 0 the cut edge). `flat` is where it is on
// the flat sheet, in metres.
const FREE = 5 // the panels at the free end are drawn finely enough to bend
export function createPaper(fineness = 12) {
  const recipes = []
  // Which way the two sides are set apart at a point: square to its half of its panel; on a crease,
  // so that both halves that meet there keep their thickness; and at a corner of the sheet, so that
  // the two cut edges that meet there do. (A half is numbered by its panel, the tab first: the
  // lower one even, the upper one after it.)
  const ways = new Map()
  const wayAt = (panel, a, v, high) => {
    const [low, up] = [panel * 2 + 2, panel * 2 + 3]
    let pair = a === v ? [low, up] : high ? [up, up] : [low, low]
    if (a === 0 || a === 1) pair = v === 0 ? [low, low + a * 4 - 2] : v === 1 ? [up, up + a * 4 - 2] : a ? [low, up + 2] : [up, low - 2]
    const key = pair.join()
    if (!ways.has(key)) ways.set(key, { pair, way: new Float64Array(3) })
    return ways.get(key).way
  }
  const put = (panel, a, v, side, high, off) => recipes.push({ panel, a, v, side, high, off, way: wayAt(panel, a, v, high) })
  // A triangle, on both sides of the paper; and a stretch of cut edge between them.
  const tri = (panel, corners, high) => {
    for (const side of [1, -1]) for (const [a, v] of side < 0 ? [...corners].reverse() : corners) put(panel, a, v, side, high)
  }
  const rim = (panel, p, q, high) => {
    for (const [[a, v], off] of [[p, 1], [q, -1], [q, 1], [p, 1], [p, -1], [q, -1]]) put(panel, a, v, 0, high, off)
  }
  // The tab: a strip of a panel, its corners cut away so that they do not show. It has its piece of
  // the soft crease too, or it would not lie flat behind the other end; and next to its own crease
  // the narrow strip in which it steps down to go under.
  const [foot, bend, head] = [TAB / 2, 1 - TAB, 1 - TAB / 2].map((v) => [1 - TAB, v])
  const [foot1, bend1, head1] = [(1 - END) / 2, END, (1 + END) / 2].map((v) => [END, v])
  for (const corners of [[foot, foot1, bend1], [foot, bend1, bend], [foot1, [1, 0], [1, 1 - END]], [foot1, [1, 1 - END], bend1], [[1, 1 - END], [1, END], bend1], [bend1, [1, END], [1, 1]]]) tri(-1, corners, false)
  for (const corners of [[bend, bend1, head1], [bend, head1, head], [bend1, [1, 1], head1]]) tri(-1, corners, true)
  for (const [p, q] of [[foot, foot1], [foot1, [1, 0]], [bend, foot]]) rim(-1, p, q, false)
  for (const [p, q] of [[[1, 1], head1], [head1, head], [head, bend]]) rim(-1, p, q, true)
  // A panel is in as few pieces as will do: a narrow one along each edge, since at its corners its two
  // sides cannot be set apart as they are everywhere else.
  const few = [0, 1 - END, END, 1]
  const steps = [0, 1 - END, ...Array.from({ length: fineness - 1 }, (_, step) => (step + 1) / fineness), END, 1]
  for (let panel = 0; panel < PANELS; panel++) {
    const last = panel === PANELS - 1
    const ups = panel >= PANELS - FREE ? steps : few
    const along = last ? steps.slice(0, -1) : ups
    // (A point on one side only of a crease leaves a crack, and the light shows through it.)
    const beside = panel === PANELS - FREE - 1 ? steps : ups
    for (let i = 0; i < along.length - 1; i++) {
      const [a0, a1] = [along[i], along[i + 1]]
      for (let j = 0; j < ups.length - 1; j++) {
        const [v0, v1] = [ups[j], ups[j + 1]]
        const edge = a1 === 1 ? beside.filter((v) => v >= v0 && v <= v1) : [v0, v1]
        for (let step = 1; step < edge.length; step++) tri(panel, [[a0, v0], [a1, edge[step - 1]], [a1, edge[step]]], i < j)
        tri(panel, [[a0, v0], [a1, v1], [a0, v1]], i <= j)
      }
      // The cut edges: along the foot and the head, and down the end.
      rim(panel, [a0, 0], [a1, 0], false)
      rim(panel, [a1, 1], [a0, 1], true)
    }
    if (last) for (let j = 0; j < ups.length - 1; j++) rim(panel, [END, ups[j]], [END, ups[j + 1]], ups[j] >= END)
  }
  const count = recipes.length
  const position = new Float32Array(count * 3)
  const normal = new Float32Array(count * 3)
  // The way the panels beyond the left crease, the right crease and the corner to corner one face.
  const [left, right, other] = [0, 1, 2].map(() => new Float32Array(count * 3))
  const sheet = new Float32Array(count * 4)
  const flat = new Float32Array(count * 2)
  recipes.forEach(({ panel, a, v, side }, at) => {
    sheet.set([a, v, panel, side], at * 4)
    flat.set([(panel + a) * W + v * S, v * H], at * 2)
  })

  const lines = PANELS + 2
  const across = (out, a, b, c) => {
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const long = Math.hypot(x, y, z) || 1
    out[0] = x / long
    out[1] = y / long
    out[2] = z / long
    return out
  }
  const faces = Array.from({ length: (PANELS + 1) * 2 }, () => new Float64Array(3))
  const corner = Array.from({ length: lines * 2 }, () => new Float64Array(3))
  const ends = new Float64Array(lines * 6)
  const cut = new Float64Array(3)
  // From where two faces meet, the way that comes out one step from both of them.
  const halfway = (out, a, b) => {
    const share = 1 / (1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2])
    for (let part = 0; part < 3; part++) out[part] = (a[part] + b[part]) * share
  }

  // Puts the paper where a pose has it. `sway` lifts the free corner a little more or less.
  function set(pose, places, sway = 0) {
    creasesAt(pose, places, ends)
    for (let at = 0; at < lines * 2; at++) corner[at].set(ends.subarray(at * 3, at * 3 + 3))
    for (let panel = 0; panel <= PANELS; panel++) {
      const [b0, t0, b1, t1] = [corner[panel * 2], corner[panel * 2 + 1], corner[panel * 2 + 2], corner[panel * 2 + 3]]
      across(faces[panel * 2], b0, b1, t1)
      across(faces[panel * 2 + 1], b0, t1, t0)
    }
    for (const { pair: [one, two], way } of ways.values()) halfway(way, faces[one], faces[two])
    // Once the ring is closed the last panel has the first one across the fold from it.
    const shut = ease((pose.roll - 0.85) / 0.15)
    // The tab goes in behind the other end, and lies against it: a slit would show the light.
    const tuck = pose.roll * THICK * 0.97
    const lifted = pose.curl > 0.001 ? 0.62 * pose.curl * (1 + sway) : 0
    recipes.forEach(({ panel, a, v, side, high, off, way }, at) => {
      const first = panel * 2 + 2
      const s = ((side || off) * THICK) / 2 - (panel < 0 && a < 1 ? tuck : 0)
      const own = faces[first + (high ? 1 : 0)]
      const slot = at * 3
      for (let part = 0; part < 3; part++) {
        const on = (which, share) => share * corner[first + which][part]
        position[slot + part] = (high ? on(0, 1 - v) + on(1, v - a) + on(3, a) : on(0, 1 - a) + on(2, a - v) + on(3, v)) + s * way[part]
        const facing = side || 1
        normal[slot + part] = own[part] * facing
        left[slot + part] = (panel < 0 ? own : faces[first - 2])[part] * facing
        right[slot + part] = (panel < PANELS - 1 ? faces[first + 3][part] : mix(own[part], faces[3][part], shut)) * facing
        other[slot + part] = faces[first + (high ? 0 : 1)][part] * facing
      }
      // The corner that will not lie down: bent round, not stretched.
      if (lifted) {
        const [ux, uz] = [0.78, 0.626]
        const beyond = (flat[at * 2] - SHEET.long) * ux - flat[at * 2 + 1] * uz + 1.15
        if (beyond > 0) {
          const round = 1.15 / lifted
          const bend = beyond / round
          const along = round * Math.sin(bend) - beyond
          position[slot] += ux * along
          position[slot + 1] += round * (1 - Math.cos(bend))
          position[slot + 2] += uz * along
          for (const list of [normal, left, right, other]) {
            const [x, y, z] = [list[slot], list[slot + 1], list[slot + 2]]
            const flatWay = x * ux + z * uz
            const [s1, c1] = [Math.sin(bend), Math.cos(bend)]
            const turned = flatWay * c1 - y * s1
            list[slot] = x + (turned - flatWay) * ux
            list[slot + 1] = y * c1 + flatWay * s1
            list[slot + 2] = z + (turned - flatWay) * uz
          }
        }
      }
    })
    // The cut edges face the way they were cut.
    for (let at = 0; at < count; at += 6) {
      if (recipes[at].side) continue
      const point = (vertex) => [0, 1, 2].map((part) => position[(at + vertex) * 3 + part])
      across(cut, point(0), point(1), point(2))
      for (let vertex = 0; vertex < 6; vertex++) for (const list of [normal, left, right, other]) list.set(cut, (at + vertex) * 3)
    }
  }
  return { count, position, normal, left, right, other, sheet, flat, set }
}
