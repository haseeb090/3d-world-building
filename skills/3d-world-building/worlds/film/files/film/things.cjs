// What stands, runs and flies in the theatre: cut from paper with the tools of cut.cjs.
const { smooth, lines, disc, box, limb, leaf, mixed, random, f } = require("./cut.cjs")

const INK = "#10182a"
const CREAM = "#f2e8cf"
const GOLD = "#d9a441"
const VERMILION = "#cf3a20"

// ------------------------------------------------------------------ the sky's
function moon(b, x, y, r) {
  b.piece(disc(x, y, r), "#fdf5dc", [0, 0], { fillTo: "#dcc998", along: [x - r * 0.55, y - r * 0.7, x + r * 0.6, y + r * 0.75], to: [0, 0] })
  // Its seas: a second and a third paper let into the first.
  const seas = [
    [[-0.52, -0.36], [-0.2, -0.56], [0.06, -0.42], [0.02, -0.14], [-0.22, -0.02], [-0.36, 0.2], [-0.6, 0.1], [-0.68, -0.14]],
    [[0.2, -0.3], [0.46, -0.34], [0.62, -0.1], [0.5, 0.12], [0.28, 0.06], [0.14, -0.12]],
    [[-0.16, 0.34], [0.12, 0.26], [0.34, 0.42], [0.2, 0.62], [-0.08, 0.6]],
  ]
  for (const sea of seas) {
    const at = sea.map(([u, v]) => [x + u * r, y + v * r])
    b.piece(smooth(at, true), "#dccba0", [0, 0], { fillTo: "#cdb988", along: [x - r * 0.5, y - r * 0.6, x + r * 0.5, y + r * 0.6], to: [0, 0] })
    b.score(smooth(at, true), r * 0.024, -0.9)
  }
  for (const [u, v, s] of [[0.36, 0.7, 0.07], [-0.44, 0.56, 0.09], [0.66, 0.34, 0.06], [-0.74, 0.32, 0.045], [0.1, -0.72, 0.06], [-0.05, 0.1, 0.05], [0.42, -0.62, 0.04]]) {
    b.piece(disc(x + u * r, y + v * r, s * r), "#e4d5ab")
    b.score(disc(x + u * r, y + v * r, s * r), r * 0.018, -0.9)
  }
}

// A ring of tissue to hang behind the moon, its edge pierced all round.
function halo(b, out) {
  b.piece(disc(0, 0, out), "#eeeeee")
  const count = Math.round((out * 6.283) / 17)
  for (let q = 0; q < count; q++) b.lamp(disc(Math.cos((q / count) * 6.283) * (out - 13), Math.sin((q / count) * 6.283) * (out - 13), q % 3 ? 1.5 : 2.9), 0.75)
}

// Pleats round a point, as a paper fan has them: `open` degrees of it, the middle one pointing up.
function pleats(b, r, count, papers, { open = 360, steep = 0.5, from = 0, holes = 0 } = {}) {
  const each = open / count
  const half = Math.tan((each * Math.PI) / 360) * 1.02
  for (let k = 0; k < count; k++) b.at({ turn: -90 - open / 2 + each * (k + 0.5) }, () => {
    const side = k % 2 ? 1 : -1
    const [near, far] = [r * (k % 2 ? 0.985 : 0.955), r * (k % 2 ? 0.955 : 0.985)]
    b.piece(lines([[from, -half * from], [near, -half * near], [far, half * far], [from, half * from]]), papers[k % 2], [0, side * steep], papers[2] && { fillTo: papers[2 + (k % 2)], along: [from, 0, r, 0], to: [0, side * steep] })
    if (holes) for (const u of [0.92, 0.8]) b.hole(disc(r * u, 0, Math.min(holes, half * r * u * 0.5) * (u > 0.9 ? 1 : 0.7)))
  })
}
// The sun: two pleated rosettes and a disc, one on the other.
function sun(b, r, turn = 0) {
  b.at({ turn }, () => {
    pleats(b, r, 72, ["#e8a52a", "#c07c18"], { steep: 0.62 })
    b.at({ turn: 3 }, () => pleats(b, r * 0.74, 56, ["#f5c74a", "#dca232"], { steep: 0.55 }))
  })
  b.piece(disc(0, 0, r * 0.45), "#fdefb8", [0, -0.05])
  b.score(disc(0, 0, r * 0.4), 2, -0.7)
}

// A cloud: round heads standing one before the other on a flat foot.
function cloud(b, x, y, wide, tall, paper, seed) {
  const next = random(seed * 311 + 5)
  const heads = []
  for (const [row, count] of [[0, Math.round(wide / tall / 0.62)], [1, Math.round(wide / tall / 0.5)]]) for (let k = 0; k < count; k++) {
    const u = (k + 0.5) / count
    const bell = Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.75
    const r = tall * (row ? 0.17 + 0.17 * bell : 0.2 + 0.26 * bell) * (0.74 + next() * 0.5)
    heads.push([x + (u - 0.5) * (wide - tall * 0.7), y - (row ? r * 0.55 : r * 0.9 + tall * 0.3 * bell * (0.5 + next() * 0.5)), r, row])
  }
  for (const [hx, hy, r, row] of heads) {
    b.piece(`M${f(hx - r)} ${f(y)}V${f(hy)}A${f(r)} ${f(r)} 0 0 1 ${f(hx + r)} ${f(hy)}V${f(y)}Z`, mixed(paper, row ? "#ffffff" : "#000000", row ? 0.07 : 0.03), [0, -0.3], { to: [0, 0.12], along: [0, hy - r, 0, y] })
    b.score(`M${f(hx - r * 0.8)} ${f(hy + r * 0.4)}A${f(r * 0.86)} ${f(r * 0.86)} 0 1 1 ${f(hx + r * 0.8)} ${f(hy + r * 0.4)}`, 1.6, -0.6)
  }
  b.piece(`M${f(x - wide / 2)} ${f(y)}Q${f(x - wide / 2 + tall * 0.05)} ${f(y - tall * 0.16)} ${f(x - wide / 2 + tall * 0.4)} ${f(y - tall * 0.15)}H${f(x + wide / 2 - tall * 0.4)}Q${f(x + wide / 2 - tall * 0.05)} ${f(y - tall * 0.16)} ${f(x + wide / 2)} ${f(y)}Q${f(x)} ${f(y + tall * 0.14)} ${f(x - wide / 2)} ${f(y)}Z`, mixed(paper, "#ffffff", 0.1), [0, 0.1])
}

// Mist: a strip of tissue, its edge torn into long low waves.
function mist(b, x0, x1, y, deep, seed) {
  const next = random(seed * 57 + 3)
  const top = []
  for (let x = x0; x <= x1 + 60; x += 60 + next() * 90) top.push([x, y + (next() - 0.5) * deep * 0.5])
  const foot = top.map(([x], k) => [x, y + deep * (1 + 0.35 * Math.sin(k * 1.9 + seed))]).reverse()
  b.piece(`${smooth(top)}L${smooth(foot).slice(1)}Z`, "#f2ecd4")
}

// ------------------------------------------------------------------ the land
// Folded paper mountains, the tallest behind. From every summit a crease wanders down to the foot,
// and the faces either side of it are folded again: a net of points, each with its height, and
// every triangle between them leans as its corners stand. `snow`: how far down it lies.
function mountains(b, ridge, foot, paper, { seed = 1, snow = 0, cell = 44 } = {}) {
  const next = random(seed * 733 + 11)
  const off = (size) => (next() - 0.5) * size
  const summits = ridge.map((p, k) => ({ p, k })).filter(({ p, k }) => (!k || p[1] < ridge[k - 1][1]) && (k === ridge.length - 1 || p[1] <= ridge[k + 1][1]))
  for (const { p: [sx, sy], k } of summits.sort((one, two) => one.p[1] - two.p[1])) {
    // Down the ridge to the valley, and on at the same slope behind (or over) the neighbour.
    const reach = (step) => {
      const side = [[sx, sy]]
      for (let q = k + step; q >= 0 && q < ridge.length && ridge[q][1] >= side[side.length - 1][1]; q += step) side.push(ridge[q])
      const [ex, ey] = side[side.length - 1]
      side.push([ex + step * (foot - ey) * 1.25, foot])
      return side
    }
    const crease = [[sx, sy]]
    for (let y = sy, way = 1; y < foot; way = -way) {
      y = Math.min(foot, y + cell * (0.75 + next() * 0.5))
      crease.push([crease[crease.length - 1][0] + way * cell * 0.3 + off(cell * 0.7), y])
    }
    for (const sign of [-1, 1]) {
      const side = reach(sign)
      const edge = (y) => {
        for (let q = 1; q < side.length; q++) if (side[q][1] >= y) return side[q - 1][0] + ((side[q][0] - side[q - 1][0]) * (y - side[q - 1][1])) / (side[q][1] - side[q - 1][1] || 1)
        return side[side.length - 1][0]
      }
      b.piece(lines([...side, ...crease.slice().reverse()]), paper, [sign * 0.5, 0])
      const net = crease.map(([cx, cy], row) => {
        const wide = edge(cy) - cx
        const count = row && Math.max(1, Math.round(Math.abs(wide) / (cell * 1.5)))
        return Array.from({ length: count + 1 }, (_, q) => {
          const inside = q && q < count
          const u = count ? q / count : 0
          return [cx + wide * u + (inside ? off(cell * 0.7) : 0), cy + (inside ? off(cell * 0.6) : 0), -Math.abs(wide) * u * 0.42 + off(cell * 0.62)]
        })
      })
      const facet = (one, two, three) => {
        const [[ax, ay, ah], [bx, by, bh], [cx, cy, ch]] = [one, two, three]
        const flat = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if (Math.abs(flat) < 1) return
        const [dx, dy] = [((bh - ah) * (cy - ay) - (ch - ah) * (by - ay)) / flat, ((bx - ax) * (ch - ah) - (cx - ax) * (bh - ah)) / flat]
        const white = snow && (ay + by + cy) / 3 - sy < snow * (0.72 + next() * 0.7)
        const tone = off(0.12)
        b.piece(lines([one, two, three]), white ? mixed(CREAM, "#9fb4c8", 0.12 + tone) : mixed(paper, tone < 0 ? "#000000" : "#ffffff", Math.abs(tone)), [-dx * 1.15, -dy * 0.8])
      }
      for (let row = 1; row < net.length; row++) {
        const [above, below] = [net[row - 1], net[row]]
        for (let i = 0, j = 0; i < above.length - 1 || j < below.length - 1;) {
          if (j === below.length - 1 || (i < above.length - 1 && (i + 1) / (above.length - 1) < (j + 1) / (below.length - 1))) facet(above[i], above[++i], below[j])
          else facet(above[i], below[j], below[++j])
        }
      }
    }
  }
}

// A hill: one sheet with a soft top, and lines pressed along it as a field has.
function hill(b, points, foot, paper, { furrows = 0, gap = 26 } = {}) {
  const [first, last] = [points[0], points[points.length - 1]]
  b.piece(`${smooth(points)}L${f(last[0])} ${f(foot)}L${f(first[0])} ${f(foot)}Z`, paper)
  for (let k = 1; k <= furrows; k++) b.score(smooth(points.map(([x, y], q) => [x, y + gap * k * (1 + 0.22 * Math.sin(q * 1.7 + k)) + k * k * 1.4])), 2.4, -0.7)
}
// Fields: strips of another green laid over a hill, running down from its line, each with furrows.
function fields(b, points, foot, papers, { seed = 1, wide = 150, spread = 0.5, middle = 960 } = {}) {
  const next = random(seed * 41 + 9)
  const [x0, x1] = [points[0][0], points[points.length - 1][0]]
  for (let x = x0, k = 0; x < x1; k++) {
    const across = wide * (0.6 + next() * 0.8)
    const down = (u, v) => [x + across * u + (x + across * u - middle) * spread * v, heightOn(points, Math.min(x1, x + across * u)) + (foot - heightOn(points, Math.min(x1, x + across * u))) * v]
    const top = [0, 0.25, 0.5, 0.75, 1].map((u) => down(u, 0.012))
    b.piece(`${smooth(top)}L${[down(1, 1), down(0, 1)].map((p) => p.map(f).join(" ")).join("L")}Z`, papers[k % papers.length], [(next() - 0.5) * 0.24, (next() - 0.6) * 0.3])
    const rows = next() > 0.35 ? Math.round(across / 13) : 0
    for (let q = 1; q < rows; q++) {
      const [[ax, ay], [bx, by]] = [down(q / rows, 0.03), down(q / rows, 1)]
      b.score(`M${f(ax)} ${f(ay)}L${f(bx)} ${f(by)}`, 1.6, -0.55)
    }
    x += across
  }
}
// A hedge: round bushes along a line.
function hedge(b, points, x0, x1, paper, { seed = 1, size = 9 } = {}) {
  const next = random(seed * 61 + 29)
  for (let x = x0; x < x1; x += size * (0.9 + next() * 0.7)) {
    const r = size * (0.6 + next() * 0.7)
    const y = heightOn(points, x)
    b.piece(`M${f(x - r)} ${f(y + 3)}C${f(x - r * 1.1)} ${f(y - r * 1.5)} ${f(x + r * 1.1)} ${f(y - r * 1.5)} ${f(x + r)} ${f(y + 3)}Z`, mixed(paper, next() > 0.5 ? "#ffffff" : "#000000", next() * 0.12), [(next() - 0.5) * 0.4, -0.3])
  }
}

// A trunk with its bark: long pressed lines that part round the knots.
function trunk(b, points, w0, w1, paper, seed = 1) {
  const next = random(seed * 23 + 71)
  b.piece(limb(points, w0, w1), paper, [-0.4, 0], { to: [0.4, 0], along: [points[0][0] - w0 / 2, 0, points[0][0] + w0 / 2, 0] })
  for (let k = 0; k < 13; k++) {
    const u = (k + 0.5) / 13 - 0.5
    const n = points.length
    const from = next() * 0.5
    const line = Array.from({ length: 7 }, (_, q) => {
      const t = Math.min(0.999, from + (q / 6) * (0.3 + next() * 0.06)) * (n - 1)
      const j = Math.floor(t)
      const width = w0 + (w1 - w0) * (t / (n - 1))
      return [points[j][0] + (points[j + 1][0] - points[j][0]) * (t - j) + u * width * 0.9 + (next() - 0.5) * 5, points[j][1] + (points[j + 1][1] - points[j][1]) * (t - j)]
    })
    b.score(smooth(line), 2.6, -0.8)
  }
}

// Where a hill's line stands at x, for what is set on it.
function heightOn(points, x) {
  const past = points.findIndex((p) => p[0] > x)
  const k = past < 0 ? points.length - 2 : Math.max(0, past - 1)
  const at = (q) => points[Math.max(0, Math.min(points.length - 1, q))]
  const [a, b, c, e] = [at(k - 1), at(k), at(k + 1), at(k + 2)]
  const t = Math.max(0, Math.min(1, (x - b[0]) / (c[0] - b[0] || 1)))
  const [p, q] = [b[1] + (c[1] - a[1]) / 6, c[1] - (e[1] - b[1]) / 6]
  return b[1] * (1 - t) ** 3 + 3 * p * t * (1 - t) ** 2 + 3 * q * t * t * (1 - t) + c[1] * t ** 3
}

// ------------------------------------------------------------------ what is built
// A viaduct from x0 to x1: courses of stone, arches with their ring of wedges, a parapet. `far` is
// its other face, seen through the arches.
function viaduct(b, { x0, x1, deck, foot, arches, pier = 30, paper, far = false, parapet = 17 }) {
  const next = random(54)
  const bay = (x1 - x0) / arches
  const span = (bay - pier) / 2
  const spring = deck + 24 + span
  b.piece(box(x0 - 80, deck - parapet, x1 - x0 + 160, foot - deck + parapet), paper)
  if (!far) {
    // Stones of slightly different paper, laid in courses.
    for (let y = deck + 10, course = 0; y < foot; y += 13, course++) {
      for (let x = x0 - 80 + (course % 2 ? 0 : 14); x < x1 + 80; x += 28) {
        const tone = next()
        if (tone < 0.55) b.piece(box(x + 1, y + 1, 26, 11), tone < 0.3 ? mixed(paper, "#000000", tone * 0.42) : mixed(paper, "#ffffff", (tone - 0.3) * 0.6))
        b.score(`M${f(x)} ${f(y)}v13`, 1.2, -0.55)
      }
      b.score(`M${f(x0 - 80)} ${f(y)}H${f(x1 + 80)}`, 1.3, -0.6)
    }
  }
  for (let k = 0; k < arches; k++) {
    const x = x0 + bay * (k + 0.5)
    const flare = 5
    b.hole(`M${f(x - span + flare)} ${f(foot + 20)}L${f(x - span)} ${f(spring)}A${f(span)} ${f(span)} 0 0 1 ${f(x + span)} ${f(spring)}L${f(x + span - flare)} ${f(foot + 20)}Z`)
    if (far) continue
    // The ring: wedges standing a little proud.
    const wedges = 13
    for (let q = 0; q < wedges; q++) {
      const [a0, a1] = [Math.PI + (Math.PI * q) / wedges, Math.PI + (Math.PI * (q + 1)) / wedges]
      const [r0, r1] = [span - 1, span + 13 + (q === 6 ? 5 : 0)]
      const at = (r, a) => [x + r * Math.cos(a), spring + r * Math.sin(a)]
      const middle = (a0 + a1) / 2
      b.piece(lines([at(r0, a0 + 0.012), at(r1, a0 + 0.012), at(r1, a1 - 0.012), at(r0, a1 - 0.012)]), mixed(paper, q % 2 ? "#ffffff" : "#000000", q % 2 ? 0.16 : 0.07), [Math.cos(middle) * 0.22, Math.sin(middle) * 0.22])
    }
    // Where the arch springs, a band.
    for (const side of [-1, 1]) b.piece(box(x + side * span - (side < 0 ? 12 : -1), spring - 3, 11, 8), mixed(paper, "#ffffff", 0.24), [0, -0.35])
  }
  if (!far) {
    b.piece(box(x0 - 80, deck + 2, x1 - x0 + 160, 6), mixed(paper, "#ffffff", 0.26), [0, -0.5])
    b.piece(box(x0 - 80, deck + 8, x1 - x0 + 160, 4), mixed(paper, "#000000", 0.3), [0, 0.5])
    b.piece(box(x0 - 80, deck - parapet - 3, x1 - x0 + 160, 5), mixed(paper, "#ffffff", 0.3), [0, -0.5])
    for (let x = x0 - 80; x < x1 + 80; x += 15) b.hole(`M${f(x + 4)} ${f(deck - 2)}v${f(-parapet * 0.42)}a3.5 3.5 0 0 1 7 0v${f(parapet * 0.42)}Z`)
  }
}

// The train, standing on y with its nose at x, running to the right.
const TRAIN = { engine: 178, car: 128, gap: 9 }
function train(b, x, y, cars = 4) {
  const wheel = (wx, r) => {
    b.piece(disc(wx, y - r, r), INK)
    b.piece(disc(wx, y - r, r * 0.72), VERMILION, [0, -0.2])
    for (let k = 0; k < 4; k++) b.hole(disc(wx + Math.cos(k * 1.571 + 0.6) * r * 0.42, y - r + Math.sin(k * 1.571 + 0.6) * r * 0.42, r * 0.16))
    b.piece(disc(wx, y - r, r * 0.2), GOLD)
  }
  // Engine and tender.
  const e = x - TRAIN.engine
  b.piece(`M${f(e)} ${f(y - 9)}V${f(y - 40)}L${f(e + 4)} ${f(y - 44)}H${f(e + 44)}L${f(e + 47)} ${f(y - 40)}V${f(y - 9)}Z`, "#1d3a33", [0, 0.1])
  b.piece(`M${f(e + 3)} ${f(y - 43)}Q${f(e + 12)} ${f(y - 54)} ${f(e + 24)} ${f(y - 49)}T${f(e + 43)} ${f(y - 43)}Z`, "#161616", [0, -0.3])
  b.piece(box(e + 2, y - 14, 172, 6), VERMILION, [0, -0.25])
  b.piece(`M${f(e + 54)} ${f(y - 12)}V${f(y - 62)}H${f(e + 88)}V${f(y - 12)}Z`, "#1d3a33")
  b.piece(`M${f(e + 49)} ${f(y - 61)}Q${f(e + 71)} ${f(y - 71)} ${f(e + 94)} ${f(y - 61)}L${f(e + 94)} ${f(y - 58)}H${f(e + 49)}Z`, "#141a1c", [0, -0.4])
  b.lamp(`M${f(e + 61)} ${f(y - 54)}h19v17h-19Z`)
  b.piece(`M${f(e + 86)} ${f(y - 14)}V${f(y - 45)}H${f(e + 163)}Q${f(e + 169)} ${f(y - 45)} ${f(e + 169)} ${f(y - 39)}V${f(y - 14)}Z`, "#23473e", [0, -0.45], { to: [0, 0.5], along: [0, y - 46, 0, y - 14] })
  for (const bx of [100, 120, 141]) b.piece(box(e + bx, y - 45.5, 3, 31), GOLD, [0, -0.4], { to: [0, 0.4], along: [0, y - 46, 0, y - 14] })
  b.piece(`M${f(e + 149)} ${f(y - 44)}L${f(e + 147)} ${f(y - 62)}Q${f(e + 145)} ${f(y - 68)} ${f(e + 141)} ${f(y - 70)}H${f(e + 165)}Q${f(e + 161)} ${f(y - 68)} ${f(e + 159)} ${f(y - 62)}L${f(e + 157)} ${f(y - 44)}Z`, "#141a1c", [-0.4, 0], { to: [0.4, 0], along: [e + 145, 0, e + 161, 0] })
  b.piece(box(e + 141, y - 71.5, 24, 3.4), GOLD, [0, -0.3])
  b.piece(`M${f(e + 112)} ${f(y - 44)}Q${f(e + 112)} ${f(y - 57)} ${f(e + 119)} ${f(y - 57)}Q${f(e + 127)} ${f(y - 57)} ${f(e + 127)} ${f(y - 44)}Z`, GOLD, [-0.4, -0.2], { to: [0.4, -0.2], along: [e + 112, 0, e + 127, 0] })
  b.piece(disc(e + 166, y - 48, 4.6), CREAM)
  b.lamp(disc(e + 167, y - 48, 3.8))
  b.piece(`M${f(e + 164)} ${f(y - 14)}H${f(e + 176)}L${f(e + 181)} ${f(y - 1)}H${f(e + 164)}Z`, VERMILION, [0.3, 0])
  for (const [wx, r] of [[12, 8], [34, 8], [70, 9], [99, 13], [128, 13], [154, 8]]) wheel(e + wx, r)
  b.piece(box(e + 97, y - 15, 34, 3.6), CREAM, [0, -0.3])
  // Carriages: a cream band of windows over vermilion.
  for (let k = 0; k < cars; k++) {
    const c = e - TRAIN.gap - TRAIN.car - k * (TRAIN.car + TRAIN.gap)
    b.piece(box(c - TRAIN.gap - 2, y - 16, TRAIN.gap + 6, 4), INK)
    b.piece(`M${f(c)} ${f(y - 10)}V${f(y - 49)}H${f(c + TRAIN.car)}V${f(y - 10)}Z`, VERMILION, [0, 0.12])
    b.piece(box(c, y - 48, TRAIN.car, 21), CREAM)
    b.piece(box(c, y - 27, TRAIN.car, 1.8), GOLD, [0, -0.4])
    b.piece(`M${f(c - 3)} ${f(y - 48)}Q${f(c + 2)} ${f(y - 58)} ${f(c + 14)} ${f(y - 58)}H${f(c + TRAIN.car - 14)}Q${f(c + TRAIN.car - 2)} ${f(y - 58)} ${f(c + TRAIN.car + 3)} ${f(y - 48)}Z`, "#2a3440", [0, -0.55], { to: [0, -0.1], along: [0, y - 58, 0, y - 47] })
    for (let q = 0; q < 6; q++) {
      const wx = c + 7 + q * 19.6
      const pane = `M${f(wx)} ${f(y - 30)}v-10.5a3 3 0 0 1 3 -3h10a3 3 0 0 1 3 3v10.5Z`
      b.piece(pane, "#e9b24a")
      b.lamp(pane)
      if ((q * 7 + k * 3) % 5 === 1) {
        // Someone at the window.
        const head = `${disc(wx + 8, y - 36.5, 3)}M${f(wx + 2.6)} ${f(y - 30)}q0 -5 5.4 -5t5.4 5Z`
        b.piece(head, "#3a2414")
        b.lamp(head, 0.05)
      }
    }
    for (let q = 0; q < 5; q++) b.score(`M${f(c + 13 + q * 25)} ${f(y - 24)}v13`, 1.1, -0.6)
    b.piece(box(c, y - 12, TRAIN.car, 3), INK)
    for (const wx of [15, 33, TRAIN.car - 33, TRAIN.car - 15]) wheel(c + wx, 7.5)
  }
}

// A cottage with its foot at x, y.
function house(b, x, y, size) {
  const [roof, beam, wall] = ["#a8321d", "#3e2c1e", "#e9dfc6"]
  b.at({ x, y, size }, () => {
    b.piece("M34 -88V-128H48V-76Z", "#8d7258", [0.25, 0])
    b.piece("M31 -130H51V-125H31Z", "#b79f78", [0, -0.4])
    b.piece("M-68 0V-50H-22V0Z", mixed(wall, "#000000", 0.08), [-0.2, 0])
    b.piece("M-24 0V-64L17 -108L58 -64V0Z", wall)
    // Beams, then the roofs over them: courses of shingles, each lapping the next.
    for (const d of ["M-24 -33H58V-30.5H-24Z", "M-24 -65H58V-62H-24Z", "M-24 0V-64H-21V0Z", "M55 0V-64H58V0Z", "M-68 -3H58V0H-68Z", "M-21 -62L-6 -33H-9.5L-21 -56Z", "M55 -62L40 -33H43.5L55 -56Z", "M16 -64V-104H18.5V-64Z"]) b.piece(d, beam, [0, -0.2])
    for (let k = 0; k < 4; k++) b.piece(`M${-77 + k * 3.6} ${-47 - k * 8.2}L${-73.4 + k * 3.6} ${-56.6 - k * 8.2}H-20V${-47 - k * 8.2}Z`, mixed(roof, k % 2 ? "#ffffff" : "#000000", 0.07), [0, -0.42])
    for (const side of [-1, 1]) for (let k = 0; k < 5; k++) {
      const [u, v] = [k / 5, (k + 1.12) / 5]
      const at = (t, out) => [17 + side * (50 * (1 - t)) + side * out * 0.75, -60 - 54 * t - out * 0.7]
      b.piece(lines([at(u, 0), at(v, 0), at(v, 9), at(u, 9)]), mixed(roof, k % 2 ? "#ffffff" : "#000000", 0.08), [side * 0.4, -0.4])
    }
    const window = (wx, wy, w, h) => {
      b.piece(box(wx - 1.8, wy - 1.8, w + 3.6, h + 3.6), beam, [0, -0.3])
      b.piece(box(wx, wy, w, h), "#6d5a3c")
      b.lamp(box(wx, wy, w, h))
      for (const bar of [box(wx + w / 2 - 0.6, wy, 1.2, h), box(wx, wy + h / 2 - 0.6, w, 1.2)]) {
        b.piece(bar, beam)
        b.lamp(bar, 0)
      }
      for (const side of [-1, 1]) b.piece(box(side < 0 ? wx - 6.4 : wx + w + 2, wy - 1, 4.4, h + 2), "#2f5a4a", [side * 0.3, 0])
    }
    window(-11, -24, 12, 14)
    window(36, -24, 12, 14)
    window(11, -88, 12, 13)
    window(-6, -54, 12, 13)
    window(28, -54, 12, 13)
    window(-52, -30, 14, 13)
    b.piece("M9 -2V-20Q17 -28 25 -20V-2Z", "#2f5a4a", [0.1, 0])
    b.piece(disc(21.5, -11, 1.3), GOLD)
  })
}
// Poppies on thin stems.
function poppy(b, x, y, high, r, lean, seed) {
  const next = random(seed * 19 + 3)
  const [hx, hy] = [x + lean * high, y - high]
  b.piece(limb([[x, y + 8], [x + lean * high * 0.3, y - high * 0.55], [hx, hy]], 2.6, 1.6), "#4f6d38", [0.2, 0])
  b.at({ x: hx, y: hy, turn: lean * 40 }, () => {
    b.piece(`M${f(-r)} ${f(-r * 0.5)}Q${f(-r * 0.5)} ${f(-r * 1.25)} 0 ${f(-r * 0.86)}Q${f(r * 0.55)} ${f(-r * 1.3)} ${f(r)} ${f(-r * 0.5)}Q${f(r * 0.8)} ${f(r * 0.5)} 0 ${f(r * 0.6)}Q${f(-r * 0.8)} ${f(r * 0.5)} ${f(-r)} ${f(-r * 0.5)}Z`, mixed(VERMILION, "#000000", 0.24), [0, 0.3])
    for (const side of [-1, 1]) b.piece(`M0 ${f(r * 0.62)}C${f(side * r * 0.9)} ${f(r * 0.6)} ${f(side * r * (1.1 + next() * 0.2))} ${f(-r * 0.2)} ${f(side * r * 0.86)} ${f(-r * 0.62)}Q${f(side * r * 0.4)} ${f(-r * 0.2)} 0 ${f(-r * 0.12)}Z`, VERMILION, [side * 0.4, 0.1])
    b.piece(disc(0, -r * 0.14, r * 0.2), "#1c140e")
  })
}

// ------------------------------------------------------------------ the beasts
// A stag, looking to the right, its hooves on 0, 0, a foreleg lifted: a cut in the old manner, dark
// paper with a sprig let into the flank. `head` turns the neck on the shoulder.
function deer(b, paper, { head = 0 } = {}) {
  const dark = mixed(paper, "#000000", 0.4)
  const light = mixed(paper, "#ffffff", 0.1)
  const horn = "#cdb98c"
  const gold = "#c79a4c"
  const hoof = (x, y, turn) => b.at({ x, y, turn }, () => b.piece("M-9 -13L8 -13L12 0L-11 0Z", "#1c140e"))
  // The far legs, one planted and one lifted.
  b.piece("M-40 -150C-24 -128 -30 -108 -44 -92C-52 -82 -56 -76 -58 -66C-56 -46 -55 -28 -54 -10L-70 -10C-72 -32 -76 -50 -80 -64C-82 -78 -80 -90 -80 -100C-88 -130 -70 -160 -40 -150Z", dark, [-0.2, 0])
  hoof(-61, 0, 0)
  b.piece(limb([[78, -140], [98, -122], [120, -104], [136, -98]], 34, 13), dark, [0.2, -0.2])
  b.piece(limb([[135, -102], [136, -82], [128, -62], [120, -46]], 14, 8), dark, [0.3, 0])
  hoof(117, -36, 24)
  const antler = (tone, dx, turn, lean) => b.at({ x: 116 + dx, y: -300, turn }, () => {
    b.piece(limb([[0, 4], [-10, -22], [-30, -50], [-42, -84], [-36, -118], [-16, -146]], 10.5, 3.4), tone, [lean, -0.15])
    for (const [from, mid, tip, w] of [[[-3, -6], [18, -16], [40, -40], 6.6], [[-14, -28], [8, -42], [24, -70], 5.8], [[-34, -58], [-14, -76], [0, -104], 6.2], [[-42, -88], [-60, -100], [-70, -126], 5.6], [[-38, -112], [-50, -130], [-50, -152], 4.8]]) b.piece(limb([from, mid, tip], w, 1.6), tone, [-lean, -0.15])
  })
  const upper = () => {
    antler(mixed(horn, "#000000", 0.42), 13, 9, 0.35)
    b.piece("M122 -300C128 -320 140 -330 152 -332C154 -316 146 -300 132 -292Z", dark, [0.3, 0])
    // Neck, head and jaw in one cut, folded along the neck.
    b.piece("M20 -196C44 -208 64 -228 82 -262C92 -282 102 -298 116 -306C128 -312 142 -308 152 -299C166 -288 184 -277 197 -268C203 -263 202 -252 194 -249C182 -245 166 -247 154 -245C144 -238 138 -224 134 -206C130 -184 126 -164 116 -146C92 -128 44 -140 20 -196Z", paper, [-0.35, -0.25], { to: [0.4, 0.15], along: [40, -250, 130, -196] })
    // The mane: a second paper, its edge cut in locks.
    const locks = [[150, -244]]
    for (let k = 0; k < 9; k++) {
      const [u, v] = [k / 9, (k + 0.55) / 9]
      const edge = (t) => [146 - 40 * t + 8 * Math.sin(t * 3.1), -238 + 118 * t]
      const [[px, py], [qx, qy]] = [edge(u), edge(v)]
      locks.push([px + 3, py], [qx + 7, qy + 9])
    }
    b.piece(`${lines([...locks, [96, -112], [84, -150], [96, -196], [122, -236]])}`, dark, [0.35, 0.05])
    b.piece("M182 -276C188 -273 194 -270 198 -267C203 -262 201 -252 194 -249C186 -247 180 -248 176 -250C176 -259 178 -268 182 -276Z", "#1c140e", [0.3, 0.1])
    b.piece("M146 -285C151 -290 158 -289 161 -284C156 -281 150 -281 146 -285Z", "#0f0c0a")
    b.score("M142 -290C149 -296 160 -294 166 -287", 1.8, -0.8)
    b.piece("M112 -302C98 -314 82 -318 66 -312C72 -298 92 -290 110 -292Z", paper, [-0.3, -0.4])
    b.piece("M106 -301C95 -308 85 -310 75 -308C82 -300 94 -295 106 -295Z", gold, [-0.2, 0.2])
    antler(horn, 0, 0, -0.35)
  }
  // Body, then haunch and shoulder laid on it, each with its own fold.
  b.piece("M-110 -184C-84 -206 -42 -204 -6 -198C16 -196 34 -202 48 -208C84 -206 116 -180 116 -150C114 -130 102 -116 86 -110C50 -102 2 -102 -34 -112C-52 -118 -66 -122 -78 -116C-104 -126 -122 -150 -110 -184Z", paper, [-0.05, -0.42], { to: [0.05, 0.5], along: [0, -204, 0, -104] })
  b.piece("M-108 -186C-120 -182 -128 -168 -126 -150C-116 -150 -106 -158 -104 -172Z", gold, [-0.4, 0])
  b.piece("M-58 -178C-38 -152 -42 -126 -62 -106C-72 -94 -80 -86 -82 -74C-79 -52 -78 -30 -78 -11L-95 -11C-97 -34 -101 -54 -105 -70C-108 -82 -105 -94 -105 -104C-118 -126 -124 -152 -112 -178C-96 -200 -72 -198 -58 -178Z", light, [-0.42, -0.1], { to: [0.32, 0.12], along: [-112, 0, -52, 0] })
  hoof(-87, 0, 0)
  b.piece("M50 -178C38 -152 42 -124 54 -104C60 -86 63 -70 62 -56C60 -40 60 -24 60 -11L77 -11C78 -28 80 -44 79 -58C82 -76 92 -94 100 -112C112 -136 104 -166 86 -184C72 -194 58 -192 50 -178Z", light, [-0.4, -0.1], { to: [0.4, 0.1], along: [48, 0, 98, 0] })
  hoof(68, 0, 0)
  // The sprig: leaves of a lighter paper let into the flank.
  const stem = [[-38, -128], [-22, -148], [0, -160], [24, -166]]
  b.piece(limb(stem, 3.4, 1.4), gold)
  for (const [x, y, turn, long] of [[-34, -134, -96, 26], [-30, -138, 2, 22], [-18, -151, -84, 27], [-12, -154, 14, 24], [2, -160, -68, 25], [8, -162, 26, 21], [24, -166, -12, 22]]) b.at({ x, y, turn }, () => leaf(b, long, long * 0.25, gold, { fold: 0.45 }))
  b.at({ x: 62, y: -180, turn: head }, () => b.at({ x: -62, y: 180 }, upper))
}

// An owl, seen from the front, its shoulders at 0, 0. spread: wings shut (0) to open (1); beat: how
// far they are raised, -1 to 1.
function owl(b, { spread = 0, beat = 0, tilt = 0 } = {}) {
  const [back, tip, breast] = ["#c2913f", "#7a5426", "#f1e4c4"]
  const ease = spread * spread * (3 - 2 * spread)
  const between = (a, c) => a + (c - a) * ease
  const feather = (x, y, turn, long, wide, paper) => b.at({ x, y, turn }, () => {
    b.piece(`M0 ${f(-wide * 0.3)}C${f(long * 0.4)} ${f(-wide * 0.62)} ${f(long * 0.86)} ${f(-wide * 0.6)} ${f(long)} 0C${f(long * 0.86)} ${f(wide * 0.6)} ${f(long * 0.4)} ${f(wide * 0.62)} 0 ${f(wide * 0.3)}Z`, paper, [-0.1, -0.3], { to: [0.2, 0.3], along: [0, -wide / 2, 0, wide / 2] })
    for (const u of [0.5, 0.68, 0.85]) b.piece(`M${f(long * u)} ${f(-wide * 0.46)}q${f(wide * 0.3)} ${f(wide * 0.46)} 0 ${f(wide * 0.92)}h${f(long * 0.05)}q${f(wide * 0.3)} ${f(-wide * 0.46)} 0 ${f(-wide * 0.92)}Z`, tip)
    b.score(`M2 0H${f(long * 0.94)}`, 1, -0.8)
  })
  const wing = (side) => b.at({ flip: side < 0 }, () => {
    const lift = -beat * 42 * ease
    const arm = between(80, -16 + lift)
    const [ax, ay] = [between(19, 15), -20]
    const long = between(26, 46)
    const [wx, wy] = [ax + long * Math.cos((arm * Math.PI) / 180), ay + long * Math.sin((arm * Math.PI) / 180)]
    const hand = between(98, -4 + lift * 1.35)
    // Flight feathers of the hand, then those of the arm, then the coverts that hide their roots.
    for (let k = 6; k >= 0; k--) feather(wx, wy, between(101 - k * 1.4, hand + 62 - k * 13.5), between(40, 58 + k * 5 - (k > 4 ? (k - 4) * 6 : 0)), 13, mixed(back, k % 2 ? "#ffffff" : "#000000", 0.08))
    for (let k = 0; k < 6; k++) {
      const u = (k + 0.4) / 6
      feather(ax + (wx - ax) * u, ay + (wy - ay) * u, between(90, 96 - u * 26 + lift * 0.8), between(38, 50), 13.5, mixed(back, k % 2 ? "#ffffff" : "#000000", 0.12))
    }
    for (let k = 0; k < 9; k++) {
      const u = k / 8.5
      feather(ax + (wx - ax) * Math.min(1, u * 1.15) - 2, ay + (wy - ay) * Math.min(1, u * 1.15) - 3, between(80, 78 - u * 48 + lift), between(20, 25), 11, mixed(back, "#fff0c8", 0.14 + 0.14 * (k % 2)))
    }
  })
  b.at({ turn: tilt }, () => {
    for (let k = -3; k <= 3; k++) feather(k * 2.4, 34, 90 - k * between(3, 10), 36, 12, mixed(back, k % 2 ? "#ffffff" : "#000000", 0.1))
    if (ease > 0.12) [-1, 1].forEach(wing)
    // The breast: scales of pale paper, each lapping over the one below it.
    b.piece("M0 -34C20 -34 26 -12 23 10C20 32 10 48 0 52C-10 48 -20 32 -23 10C-26 -12 -20 -34 0 -34Z", breast, [-0.3, -0.1], { to: [0.3, 0.1], along: [-24, 0, 24, 0] })
    for (let row = 7; row >= 0; row--) {
      const y = -16 + row * 8
      const n = [4, 5, 5, 5, 4, 4, 3, 2][row]
      for (let k = 0; k < n; k++) {
        const x = (k - (n - 1) / 2) * 8.6
        b.piece(`M${f(x - 5)} ${f(y - 8)}C${f(x - 5.4)} ${f(y + 1)} ${f(x - 2.4)} ${f(y + 5)} ${f(x)} ${f(y + 6)}C${f(x + 2.4)} ${f(y + 5)} ${f(x + 5.4)} ${f(y + 1)} ${f(x + 5)} ${f(y - 8)}Z`, mixed(breast, row % 2 ? "#d9b878" : "#ffffff", 0.16 + 0.1 * (row / 7)), [((k + row) % 2 ? 0.28 : -0.28), 0.18])
        b.piece(`M${f(x - 0.9)} ${f(y - 1)}L${f(x)} ${f(y + 3.6)}L${f(x + 0.9)} ${f(y - 1)}Z`, "#8a5f2c")
      }
    }
    if (ease <= 0.12) [-1, 1].forEach(wing)
    if (ease < 0.7) for (const side of [-1, 1]) for (let k = -1; k <= 1; k++) b.piece(limb([[side * 9, 48], [side * 9 + k * 4, 54], [side * 9 + k * 5, 60]], 3.6, 2), GOLD)
    // Head: a hood of small feathers round the heart of the face.
    b.piece("M0 -63C17 -64 27 -53 26 -39C25 -25 13 -17 0 -16C-13 -17 -25 -25 -26 -39C-27 -53 -17 -64 0 -63Z", mixed(back, "#000000", 0.1), [0, -0.3])
    for (let k = 0; k < 26; k++) {
      const a = (k / 26) * Math.PI * 2
      b.at({ x: Math.cos(a) * 19.5, y: -40 + Math.sin(a) * 18.5, turn: (a * 180) / Math.PI }, () => b.piece("M-3 -3.4Q5 -3 8 0Q5 3 -3 3.4Z", mixed(back, k % 2 ? "#ffffff" : "#000000", k % 2 ? 0.14 : 0.06), [0.1, k % 2 ? 0.3 : -0.3]))
    }
    const heart = "M0 -51C5 -59 20 -57 21 -43C21 -31 9 -25 0 -18C-9 -25 -21 -31 -21 -43C-20 -57 -5 -59 0 -51Z"
    b.piece(heart, "#efe5cc", [-0.12, -0.05], { to: [0.12, 0.05], along: [-20, 0, 20, 0] })
    b.score(heart, 2, -0.9)
    for (const side of [-1, 1]) {
      for (let k = 0; k < 7; k++) {
        const a = -2.5 + k * 0.62
        b.score(`M${f(side * (8.6 + Math.cos(a) * 5.4))} ${f(-41 + Math.sin(a) * 5.4)}L${f(side * (8.6 + Math.cos(a) * 9.6))} ${f(-41 + Math.sin(a) * 9.6)}`, 0.9, -0.6)
      }
      b.at({ x: side * 8.8, y: -41, turn: side * 24 }, () => {
        b.piece(disc(0, 0, 4.9, 4), "#8f6a3c")
        b.piece(disc(0, 0, 3.9, 3.2), "#0d0b0c")
        b.piece(disc(-1, -1.1, 0.8), CREAM)
      })
      b.piece(`M${side * 0.4} -50Q${side * 5} -38 ${side * 1.4} -29L0 -27V-50Z`, "#d8c69c", [side * 0.45, 0])
    }
    b.piece("M-2.3 -34Q0 -36 2.3 -34L0 -25.5Z", "#b98a3c", [0, -0.3])
  })
}

// A bird on the wing, seen from the side and a little below; beat: -1 wings down, 1 wings up.
function bird(b, beat, paper = CREAM) {
  const rise = -beat * 26
  b.piece(`M-4 -2C-14 ${f(rise * 0.7 - 4)} -26 ${f(rise - 3)} -40 ${f(rise * 1.2 + 6)}C-26 ${f(rise * 0.8 + 6)} -10 6 8 4Z`, mixed(paper, "#000000", 0.16), [-0.3, 0.35 * Math.sign(beat || 1)])
  b.piece("M-34 7L-20 2C-8 -4 14 -6 26 -2L38 -1L27 3C12 9 -10 8 -20 5L-32 13Z", paper, [0, -0.2])
  b.piece(`M10 0C4 ${f(rise * 0.8 - 6)} -8 ${f(rise * 1.3 - 6)} -20 ${f(rise * 1.6 + 2)}C-14 ${f(rise * 0.9 + 4)} -6 6 -2 4Z`, paper, [0.25, -0.35 * Math.sign(beat || 1)])
}

// ------------------------------------------------------------------ on the water
// One row of waves: every crest leans over the way it runs, edged with a paler paper (`foam`: how
// much paler), with lines pressed along it.
function waves(b, { x0, x1, y, long, high, foot, paper, seed = 1, phase = 0, run = 1, foam = 0.42, lines = 2 }) {
  const next = random(seed * 91 + 17)
  const crest = (drop, back) => {
    let d = ""
    for (let x = x0 + phase - long; x < x1 + long; x += long) {
      const u = (t) => f(x + long * (run > 0 ? t : 1 - t))
      const v = (t) => f(y + drop - high * t)
      const steps = [[0, 0], [0.2, 0.02, 0.4, 0.3, 0.56, 0.74], [0.62, 0.9, 0.74, 1.06, 0.84, 0.94], [0.76, 0.92, 0.72, 0.72, 0.78, 0.5], [0.83, 0.28, 0.92, 0.06, 1, 0]]
      if (run > 0) {
        if (!d) d = `M${u(0)} ${v(0)}`
        for (const s of steps.slice(1)) d += `C${u(s[0])} ${v(s[1])} ${u(s[2])} ${v(s[3])} ${u(s[4])} ${v(s[5])}`
      } else {
        if (!d) d = `M${u(1)} ${v(0)}`
        for (let k = steps.length - 1; k > 0; k--) {
          const s = steps[k]
          const to = k > 1 ? steps[k - 1].slice(-2) : steps[0]
          d += `C${u(s[2])} ${v(s[3])} ${u(s[0])} ${v(s[1])} ${u(to[0])} ${v(to[1])}`
        }
      }
    }
    return back ? d : `${d}L${f(x1 + long * 2)} ${f(foot)}L${f(x0 - long * 2)} ${f(foot)}Z`
  }
  b.piece(crest(-high * 0.2), mixed(paper, "#dcebe4", foam), [0, -0.4])
  b.piece(crest(0), paper, [0, -0.3], { to: [0, 0.25], along: [0, y - high, 0, y + high * 2.4] })
  for (let q = 0; q < lines; q++) b.score(crest(high * (0.5 + 0.45 * q), true), q ? 1.4 : 1.8, q ? -0.6 : -0.8)
  // Slits where the light gets through.
  return Array.from({ length: Math.ceil((x1 - x0) / long) }, (_, k) => [x0 + k * long + phase + next() * long * 0.5, y + high * (1.15 + next() * 0.7), long * (0.16 + next() * 0.3)])
}
const glint = ([x, y, long]) => {
  const high = Math.max(2.6, long * 0.05)
  return `M${f(x - long)} ${f(y)}Q${f(x)} ${f(y - high)} ${f(x + long)} ${f(y)}Q${f(x)} ${f(y + high)} ${f(x - long)} ${f(y)}Z`
}

// Waves as a fan has them: a row of scales, each with rings pressed into it and its rim pierced.
// `r`: how large; y: the line their middles stand on.
function scales(b, { x0, x1, y, r, foot, paper, shift = 0 }) {
  const step = r * 1.72
  const meet = y - Math.sqrt(r * r - (step * step) / 4)
  const arc = (x, k) => `M${f(x - r * k)} ${f(y)}A${f(r * k)} ${f(r * k)} 0 0 1 ${f(x + r * k)} ${f(y)}`
  const middles = []
  for (let x = x0 - step * (1 - shift); x < x1 + step; x += step) middles.push(x)
  b.piece(`M${f(middles[0] - step / 2)} ${f(foot)}V${f(meet)}${middles.map((x) => `A${f(r)} ${f(r)} 0 0 1 ${f(x + step / 2)} ${f(meet)}`).join("")}V${f(foot)}Z`, paper)
  for (const x of middles) {
    for (const k of [0.8, 0.62, 0.44]) b.score(arc(x, k), r * 0.028, -0.7)
    for (let q = -5; q <= 5; q++) b.hole(disc(x + r * 0.9 * Math.sin(q * 0.19), y - r * 0.9 * Math.cos(q * 0.19), r * (q % 2 ? 0.018 : 0.03)))
  }
}

// A lily's leaf, flat on the water and so seen as a narrow oval: folded from its middle, with the
// notch where its stem is at `turn`.
function pad(b, r, turn, paper) {
  const at = (a, k) => [Math.cos(a) * r * k, Math.sin(a) * r * 0.3 * k]
  const each = 5.8 / 14
  for (let k = 0; k < 14; k++) {
    const a = turn + 0.24 + each * k
    b.piece(lines([[0, 0], at(a, 1), at(a + each / 2, 1.03), at(a + each, 1)]), mixed(paper, k % 2 ? "#ffffff" : "#000000", 0.08), [k % 2 ? 0.3 : -0.3, -0.3])
  }
}
// Its flower, from a bud (open 0) to all its petals (1), its foot on 0, 0.
function lily(b, r, open) {
  const ring = (count, spread, long, wide, paper, fold) => Array.from({ length: count }, (_, k) => (k / (count - 1)) * 2 - 1).sort((p, q) => Math.abs(q) - Math.abs(p))
    .forEach((u) => b.at({ turn: u * spread - 90 }, () => leaf(b, long * (1 - 0.1 * u * u), wide, paper, { fold, curl: 0.2 })))
  ring(4, 16 + 76 * open, r * 0.86, r * 0.17, "#4f7440", 0.4)
  ring(7, 4 + 71 * open, r, r * 0.21, mixed(CREAM, GOLD, 0.2), 0.45)
  ring(6, 3 + 54 * open, r * 0.94, r * 0.21, CREAM, 0.4)
  if (open > 0.25) for (let k = -4; k <= 4; k++) b.piece(limb([[k * r * 0.03, -r * 0.1], [k * r * 0.05, -r * 0.3], [k * r * 0.085, -r * (0.56 - 0.012 * k * k)]], r * 0.07, r * 0.05), k % 2 ? "#e9b13c" : "#d08f22", [0.1 * k, -0.2])
  ring(5, 4 + 76 * open, r * (0.84 - 0.32 * open), r * 0.2, "#fbf4e0", 0.36)
  if (open < 0.5) ring(4, 17 + 60 * open, r * (0.7 - 0.5 * open), r * 0.14, "#5d8449", 0.4)
}

// A small boat under sail, its waterline on 0, 0; it runs to the right.
function boat(b) {
  b.piece("M3 -196V-8H8V-196Z", "#5a4028", [0.3, 0])
  // The mainsail, in seamed cloths, and the jib.
  b.piece("M1 -190C-20 -150 -58 -84 -74 -30C-48 -24 -22 -24 1 -26Z", CREAM, [-0.45, 0.1], { to: [0.2, 0.05], along: [-70, 0, 2, 0] })
  for (const [y, x] of [[-152, -22], [-116, -42], [-80, -58], [-52, -68]]) b.score(`M1 ${y}Q${x * 0.5} ${y + 9} ${x} ${y + 3}`, 1.8, -0.7)
  b.piece("M11 -178C34 -132 58 -76 72 -34C50 -28 28 -28 11 -30Z", mixed(CREAM, GOLD, 0.42), [0.1, 0], { to: [0.5, 0.1], along: [10, 0, 72, 0] })
  b.piece("M5 -198C18 -206 30 -194 46 -200C36 -190 22 -186 5 -188Z", GOLD, [0, -0.4])
  b.piece("M-92 -18C-60 -12 40 -12 98 -26C90 4 72 22 52 26H-58C-76 18 -88 2 -92 -18Z", VERMILION, [0, -0.1], { to: [0, 0.5], along: [0, -20, 0, 26] })
  b.piece("M-92 -18C-60 -12 40 -12 98 -26L97 -19C40 -5 -60 -5 -90 -11Z", CREAM, [0, -0.4])
  for (const y of [3, 13]) b.score(`M-84 ${y}C-40 ${y + 7} 40 ${y + 7} ${88 - y} ${y - 5}`, 1.6, -0.7)
}

// A whale, its middle on 0, 0, swimming to the right; `beat` lifts and drops its tail. Its back is
// pierced with stars, and the light behind the stage shows through them.
function whale(b, paper, beat) {
  const pale = mixed(paper, CREAM, 0.66)
  b.at({ x: -338, y: 2, turn: -beat * 15 }, () => {
    b.piece("M14 -13C-26 -26 -62 -76 -138 -98C-128 -62 -104 -34 -72 -3L14 2Z", paper, [-0.25, -0.4])
    b.piece("M14 13C-22 34 -62 72 -130 92C-122 58 -102 28 -72 -3L14 2Z", mixed(paper, "#000000", 0.14), [-0.25, 0.42])
    for (const k of [-1, 1]) b.score(`M0 ${k * 6}Q-60 ${k * 26} -112 ${k * 72}`, 2, -0.7)
  })
  b.at({ x: 96, y: 74, turn: beat * 9 - 6 }, () => b.piece("M20 -10C32 44 2 124 -66 166C-86 174 -90 160 -80 146C-50 106 -34 52 -24 -4Z", mixed(paper, "#000000", 0.24), [-0.3, 0.2]))
  b.piece("M402 -8C384 -72 300 -114 180 -122C140 -125 100 -122 60 -116C-30 -104 -120 -82 -210 -50C-262 -32 -306 -18 -350 -12L-350 15C-300 16 -250 28 -190 46C-90 86 40 130 170 124C292 118 384 72 402 -8Z", paper, [-0.02, -0.5], { to: [0.02, 0.5], along: [0, -124, 0, 126] })
  b.piece("M-104 -84C-118 -100 -138 -106 -156 -104C-150 -90 -146 -80 -142 -72Z", mixed(paper, "#ffffff", 0.08), [-0.2, -0.5])
  // The throat and belly, in pleats.
  b.piece("M400 -4C322 28 214 34 116 28C24 24 -58 40 -132 68C-40 102 62 128 170 124C290 118 380 74 400 -4Z", pale, [0, 0.05], { to: [0, 0.6], along: [0, 20, 0, 126] })
  for (let k = 1; k < 9; k++) {
    const t = k / 9
    b.score(`M${f(394 - t * 40)} ${f(4 + t * 60)}C${f(300 - t * 40)} ${f(34 + t * 74)} ${f(140 - t * 20)} ${f(34 + t * 82)} ${f(-96 + t * 130)} ${f(60 + t * 58)}`, 2.6, -0.85)
  }
  b.score("M400 -6C360 14 318 20 292 34", 3, -1)
  b.piece(disc(306, 2, 8.5, 7), pale)
  b.piece(disc(307, 2, 5, 4.6), INK)
  b.piece(disc(305.4, 0.4, 1.4), CREAM)
  // The far flipper's twin, laid over the belly.
  b.at({ x: 168, y: 88, turn: -beat * 12 + 8 }, () => {
    b.piece("M24 -14C38 40 10 118 -56 158C-76 168 -82 154 -72 140C-42 102 -30 50 -24 -4Z", paper, [-0.4, -0.05], { to: [0.4, 0.2], along: [-60, 60, 30, 60] })
    b.score("M8 4C10 50 -14 100 -54 132", 2, -0.7)
  })
  // Stars: a few large, joined as if they were a sign, among many small.
  const next = random(4242)
  const top = (x) => (x > 180 ? -122 + ((x - 180) / 222) ** 2 * 100 : -122 + ((180 - x) / 530) ** 1.5 * 112)
  const sign = [[262, -64], [196, -88], [128, -62], [70, -84], [4, -52], [-62, -62], [-128, -32]]
  b.score(`M${sign.map((p) => p.join(" ")).join("L")}`, 1.2, -0.8)
  for (const [x, y] of sign) {
    const r = 7.5
    const star = `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z${disc(x, y, 2.2)}`
    b.lamp(star)
  }
  for (let k = 0; k < 90; k++) {
    const x = -290 + next() * 640
    const y = top(x) + 12 + next() ** 1.3 * (Math.min(8, 20 - Math.abs(x) * 0.05) - top(x) - 24)
    b.lamp(disc(x, y, 0.9 + next() ** 3 * 2), 0.4 + next() * 0.6)
  }
}
// A small fish, folded along its back.
function fish(b, paper, wag, patch) {
  b.at({ x: -24, y: 0, turn: wag * 22 }, () => {
    b.piece("M4 0C-8 -5 -16 -13 -26 -15C-23 -8 -20 -3 -19 0Z", mixed(paper, "#ffffff", 0.16), [-0.2, -0.4])
    b.piece("M4 0C-8 5 -16 13 -26 15C-23 8 -20 3 -19 0Z", mixed(paper, "#000000", 0.12), [-0.2, 0.4])
  })
  b.piece("M4 -9C-2 -18 -12 -19 -18 -17C-14 -12 -12 -8 -12 -5Z", mixed(paper, "#000000", 0.1), [0, -0.5])
  b.piece("M33 0C20 -13 -4 -14 -28 0Z", paper, [0, -0.5])
  b.piece("M33 0C20 13 -4 14 -28 0Z", mixed(paper, CREAM, 0.3), [0, 0.5])
  if (patch) b.piece("M14 -8.4C6 -11 -4 -10 -10 -6.8C-6 -1 6 -2 14 -8.4Z", VERMILION, [0, -0.4])
  b.piece(disc(23, -2, 1.7), INK)
  b.score("M15 -6Q12 0 15 6", 1.2, -0.8)
}
// A lighthouse, its foot on 0, 0.
function lighthouse(b) {
  b.piece("M-15 0L-9 -92H9L15 0Z", CREAM, [-0.45, 0], { to: [0.45, 0], along: [-14, 0, 14, 0] })
  for (const [y, w, high] of [[-26, 13.3, 15], [-60, 11.2, 14]]) b.piece(`M${-w - 0.3} ${y}L${-w + 0.8} ${y - high}H${w - 0.8}L${w + 0.3} ${y}Z`, VERMILION, [-0.45, 0], { to: [0.45, 0], along: [-14, 0, 14, 0] })
  b.piece("M-14 -92H14V-96H-14Z", "#2a3440", [0, -0.4])
  b.piece(box(-7, -112, 14, 16), "#e9b24a")
  b.lamp(box(-7, -112, 14, 16))
  for (const x of [-7.6, -0.6, 6.4]) b.piece(box(x, -112, 1.2, 16), "#2a3440")
  b.piece("M-11 -112Q0 -130 11 -112Z", "#a8321d", [0, -0.4])
  b.lamp(box(-2, -44, 4, 7), 0.8)
}

// Smoke and steam: curls of thin paper, one over the next. A puff: x, y, its radius, how it is turned.
function smoke(b, puffs, paper) {
  for (const [x, y, r, turn] of puffs) {
    if (r < 1) continue
    b.at({ x, y, turn }, () => {
      const lobes = Array.from({ length: 7 }, (_, k) => [Math.cos(k * 0.898) * r * 0.62, Math.sin(k * 0.898) * r * 0.56, r * (0.46 + 0.1 * Math.sin(k * 2.4))])
      for (const [lx, ly, lr] of lobes) b.piece(disc(lx, ly, lr), paper, [(lx / r) * 0.7, (ly / r) * 0.7])
      b.piece(disc(0, 0, r * 0.7), paper, [-0.05, -0.1])
      b.score(`M${f(-r * 0.4)} ${f(r * 0.1)}A${f(r * 0.4)} ${f(r * 0.4)} 0 1 1 ${f(r * 0.1)} ${f(r * 0.36)}A${f(r * 0.24)} ${f(r * 0.24)} 0 1 1 ${f(r * 0.06)} ${f(-r * 0.1)}`, Math.max(1.2, r * 0.07), -0.9)
    })
  }
}

module.exports = { moon, halo, sun, pleats, cloud, mist, mountains, hill, heightOn, fields, hedge, trunk, viaduct, train, house, poppy, deer, owl, bird, waves, glint, scales, pad, lily, boat, whale, fish, lighthouse, smoke, CREAM }
