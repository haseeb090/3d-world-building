// The scissors: every shape of the theatre, cut in SVG. A drawing() is one sheet of paper. Pieces
// are laid on it in order, each with its colour and the way it leans, so that a fold has a side in
// the light and a side out of it, whichever way the light comes from; paper.cjs presses it.
const f = (value) => Math.round(value * 10) / 10
const RAD = Math.PI / 180
const mixed = (from, to, k) => "#" + [1, 3, 5].map((at) => Math.round(parseInt(from.slice(at, at + 2), 16) * (1 - k) + parseInt(to.slice(at, at + 2), 16) * k).toString(16).padStart(2, "0")).join("")
const random = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647

// ------------------------------------------------------------------ one sheet
function drawing(left, top, w, h) {
  const pieces = []
  const holes = []
  const scores = []
  const lamps = []
  let m = [1, 0, 0, 1, 0, 0]
  const times = (p, q) => [p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1], p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3], p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5]]
  const place = () => (m.join() === "1,0,0,1,0,0" ? "" : ` transform="matrix(${m.map((value) => Math.round(value * 1e4) / 1e4).join(" ")})"`)
  const leaning = ([x, y]) => {
    const size = Math.hypot(m[0], m[1]) || 1
    const [nx, ny] = [(m[0] * x + m[2] * y) / size, (m[1] * x + m[3] * y) / size]
    return `rgb(${[nx, ny].map((value) => Math.round(Math.min(255, Math.max(0, 128 + value * 100)))).join()},128)`
  }
  const b = {
    // Everything cut inside `make` is set down at x, y, turned (degrees) and sized; flip mirrors it.
    at({ x = 0, y = 0, turn = 0, size = 1, wide = 1, flip = false }, make) {
      const before = m
      const [c, s] = [Math.cos(turn * RAD) * size, Math.sin(turn * RAD) * size]
      const k = (flip ? -1 : 1) * wide
      m = times(before, [c * k, s * k, -s, c, x, y])
      make(b)
      m = before
      return b
    },
    // A piece: its outline, its paper, how it leans; `to` leans it another way at the far end of `along`.
    piece(d, fill, lean = [0, 0], { to, along, fillTo, stroke = 0 } = {}) {
      pieces.push({ d, fill, fillTo, lean: leaning(lean), to: to && leaning(to), along, stroke, place: place() })
      return b
    },
    hole(d) {
      holes.push(`<path d="${d}"${place()}/>`)
      return b
    },
    // A line pressed into the sheet (deep below 0) or raised from it.
    score(d, wide = 2, deep = -1) {
      const grey = Math.round(128 + 127 * Math.max(-1, Math.min(1, deep)))
      scores.push(`<path d="${d}" fill="none" stroke="rgb(${grey},${grey},${grey})" stroke-width="${wide}" stroke-linecap="round"${place()}/>`)
      return b
    },
    // A window cut through, with a lamp behind it (its light: `lamp` of the leaf).
    lamp(d, level = 1) {
      const grey = Math.round(255 * level)
      lamps.push(`<path d="${d}" fill="rgb(${grey},${grey},${grey})"${place()}/>`)
      return b
    },
    svg() {
      const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${left} ${top} ${w} ${h}">`
      const mask = holes.length ? `<mask id="cut" maskUnits="userSpaceOnUse" x="${left}" y="${top}" width="${w}" height="${h}"><rect x="${left}" y="${top}" width="${w}" height="${h}" fill="#fff"/>${holes.join("")}</mask>` : ""
      const layer = (paint) => {
        const defs = []
        const body = pieces.map((piece) => {
          const [one, two] = paint(piece)
          let fill = one
          if (two && piece.along) {
            const id = "g" + defs.length
            const [x1, y1, x2, y2] = piece.along
            defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"><stop offset="0" stop-color="${one}"/><stop offset="1" stop-color="${two}"/></linearGradient>`)
            fill = `url(#${id})`
          }
          return `<path d="${piece.d}" fill="${piece.stroke ? "none" : fill}"${piece.stroke ? ` stroke="${fill}" stroke-width="${piece.stroke}" stroke-linecap="round" stroke-linejoin="round"` : ""}${piece.place}/>`
        }).join("")
        return `${open}<defs>${mask}${defs.join("")}</defs><g${holes.length ? ' mask="url(#cut)"' : ""}>${body}</g></svg>`
      }
      return {
        colour: layer((piece) => [piece.fill, piece.fillTo]),
        tilt: layer((piece) => [piece.lean, piece.to]),
        score: scores.length ? `${open}<rect x="${left}" y="${top}" width="${w}" height="${h}" fill="rgb(128,128,128)"/>${scores.join("")}</svg>` : null,
        lamp: lamps.length ? `${open}<rect x="${left}" y="${top}" width="${w}" height="${h}" fill="#000"/>${lamps.join("")}</svg>` : null,
      }
    },
  }
  return b
}

// ------------------------------------------------------------------ lines
// A smooth line through points (Catmull-Rom as cubics); closed for a ring.
function smooth(points, closed = false) {
  const n = points.length
  const p = (k) => (closed ? points[(k + n) % n] : points[Math.min(n - 1, Math.max(0, k))])
  let d = `M${f(points[0][0])} ${f(points[0][1])}`
  for (let k = 0; k < (closed ? n : n - 1); k++) {
    const [a, b, c, e] = [p(k - 1), p(k), p(k + 1), p(k + 2)]
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`
  }
  return closed ? d + "Z" : d
}
const lines = (points) => "M" + points.map(([x, y]) => `${f(x)} ${f(y)}`).join("L") + "Z"
const disc = (x, y, r, ry = r) => `M${f(x - r)} ${f(y)}A${f(r)} ${f(ry)} 0 1 1 ${f(x + r)} ${f(y)}A${f(r)} ${f(ry)} 0 1 1 ${f(x - r)} ${f(y)}Z`
const box = (x, y, w, h) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`

// A stem, a branch, an antler: a line that thins from w0 to w1 across.
function limb(points, w0, w1, power = 1) {
  const fine = []
  const n = points.length
  for (let k = 0; k < n - 1; k++) for (let s = 0; s < 5; s++) {
    const t = s / 5
    const [a, b, c, e] = [points[Math.max(0, k - 1)], points[k], points[k + 1], points[Math.min(n - 1, k + 2)]]
    fine.push([0, 1].map((i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - e[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + e[i]) * t ** 3)))
  }
  fine.push(points[n - 1])
  const side = (sign) => fine.map(([x, y], k) => {
    const [p, q] = [fine[Math.max(0, k - 1)], fine[Math.min(fine.length - 1, k + 1)]]
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]]
    const size = Math.hypot(dx, dy) || 1
    const half = (w0 + (w1 - w0) * (k / (fine.length - 1)) ** power) / 2
    return [x - (dy / size) * half * sign, y + (dx / size) * half * sign]
  })
  return smooth([...side(1), ...side(-1).reverse()], true)
}

// ------------------------------------------------------------------ what grows
// A leaf from 0, 0 along x: two halves folded along the rib, slits for its veins.
function leaf(b, length, width, paper, { bend = 0, veins = 0, fold = 0.42, curl = 0.25 } = {}) {
  const half = (side) => `M0 0C${f(length * 0.16)} ${f(side * width * 1.02 + bend * 0.4)} ${f(length * 0.6)} ${f(side * width * 1.06 + bend)} ${f(length)} ${f(bend * 0.6)}C${f(length * 0.66)} ${f(bend * 0.95)} ${f(length * 0.33)} ${f(bend * 0.7)} 0 0Z`
  b.piece(half(-1), paper, [-curl * 0.4, -fold], { to: [curl, -fold * 0.8], along: [0, 0, length, 0] })
  b.piece(half(1), mixed(paper, "#000000", 0.12), [-curl * 0.4, fold], { to: [curl, fold * 0.8], along: [0, 0, length, 0] })
  for (let k = 0; k < veins; k++) {
    const t = 0.16 + (0.62 * (k + 0.5)) / veins
    const x = t * length
    const y = bend * (t < 0.5 ? t * 1.5 : 0.75 + (t - 0.5) * 0.2)
    const reach = width * 0.72 * Math.sin(Math.PI * Math.min(0.94, t * 0.86 + 0.2))
    for (const side of [-1, 1]) {
      const [ex, ey] = [x + reach * 0.85 + length * 0.035, y + side * reach]
      const thick = Math.max(0.9, width * 0.028)
      b.hole(`M${f(x + length * 0.03)} ${f(y + side * width * 0.07)}Q${f((x + ex) / 2 + thick + length * 0.02)} ${f((y + ey) / 2 - side * thick)} ${f(ex)} ${f(ey)}Q${f((x + ex) / 2 - thick + length * 0.02)} ${f((y + ey) / 2 + side * thick)} ${f(x + length * 0.03)} ${f(y + side * width * 0.07)}Z`)
    }
  }
}

// A bough along points, with leaves in turn on either side of it and one at its tip.
function bough(b, points, { stem = 7, paper, wood, leaves = 9, size = 90, width = 0.24, spread = 52, veins = 5, seed = 3, droop = 8, berries = 0 }) {
  const next = random(seed)
  const n = points.length - 1
  const along = (t) => {
    const k = Math.min(n - 1, Math.floor(t * n))
    const u = t * n - k
    const [p, q] = [points[k], points[k + 1]]
    return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, Math.atan2(q[1] - p[1], q[0] - p[0]) / RAD]
  }
  const set = Array.from({ length: leaves }, (_, k) => {
    const t = 0.14 + (0.86 * k) / leaves
    return { t, side: k % 2 ? 1 : -1, long: size * (0.72 + 0.4 * Math.sin(Math.PI * (0.25 + 0.7 * t))) * (0.86 + next() * 0.28), turn: spread * (1 - t * 0.45) + (next() - 0.5) * 16, tone: (next() - 0.5) * 0.22 }
  })
  const lay = ({ t, side, long, turn, tone }) => {
    const [x, y, way] = along(t)
    b.at({ x, y, turn: way + side * turn }, () => leaf(b, long, long * width, tone < 0 ? mixed(paper, "#000000", -tone) : mixed(paper, "#ffffff", tone * 0.6), { bend: side * droop * (0.6 + next() * 0.8), veins }))
  }
  set.filter((_, k) => k % 2).forEach(lay)
  b.piece(limb(points, stem, stem * 0.3), wood, [0, -0.2])
  set.filter((_, k) => !(k % 2)).forEach(lay)
  const [x, y, way] = along(0.999)
  b.at({ x, y, turn: way }, () => leaf(b, size * 0.92, size * width * 0.95, paper, { veins }))
  for (let k = 0; k < berries; k++) {
    const [bx, by] = along(0.3 + 0.5 * next())
    const [ox, oy] = [(next() - 0.5) * 46, 14 + next() * 40]
    b.piece(limb([[bx, by], [bx + ox * 0.5, by + oy * 0.6], [bx + ox, by + oy]], 2, 1.2), wood)
    berry(b, bx + ox, by + oy, 7 + next() * 3)
  }
}
function berry(b, x, y, r, paper = "#d8391f") {
  b.piece(disc(x, y, r), mixed(paper, "#000000", 0.12), [0.35, 0.35])
  b.piece(disc(x - r * 0.12, y - r * 0.12, r * 0.74), paper, [-0.25, -0.3])
}

// A frond of fern from 0, 0 along x, curling over at its tip.
function fern(b, length, paper, { bend, seed }) {
  const pairs = 17
  const next = random(seed)
  const spine = (t) => [length * t, bend * t * t]
  const points = Array.from({ length: 9 }, (_, k) => spine(k / 8))
  for (let k = pairs; k >= 0; k--) {
    const t = 0.1 + (0.9 * k) / pairs
    const [x, y] = spine(t)
    const way = Math.atan2(2 * bend * t, length) / RAD
    const long = length * 0.24 * Math.sin(Math.PI * (0.14 + 0.86 * t) ** 0.8) ** 0.8 * (0.92 + next() * 0.16) + 3
    for (const side of [-1, 1]) b.at({ x, y, turn: way + side * (64 - t * 22) }, () => leaf(b, long, long * 0.19 + 1.6, side < 0 ? paper : mixed(paper, "#000000", 0.1), { bend: side * long * 0.12, fold: 0.34 }))
  }
  b.piece(limb(points, Math.max(3, length * 0.022), 1), mixed(paper, "#000000", 0.18), [0, -0.2])
}

// Grass: blades from a foot line, taller toward the middle of each tuft.
function grass(b, x, y, { height = 60, blades = 9, wide = 60, paper, seed = 9, lean = 0 }) {
  const next = random(seed)
  for (let k = 0; k < blades; k++) {
    const u = (k + 0.5) / blades - 0.5
    const [foot, tall] = [x + u * wide + (next() - 0.5) * 6, height * (0.55 + 0.45 * Math.cos(u * 2.6)) * (0.75 + next() * 0.5)]
    const tip = foot + u * tall * 0.9 + lean * tall + (next() - 0.5) * tall * 0.35
    const base = 2.2 + tall * 0.036
    b.piece(`M${f(foot - base)} ${f(y + 6)}Q${f(foot - base * 0.7 + (tip - foot) * 0.12)} ${f(y - tall * 0.6)} ${f(tip)} ${f(y - tall)}Q${f(foot + base * 1.1 + (tip - foot) * 0.2)} ${f(y - tall * 0.5)} ${f(foot + base)} ${f(y + 6)}Z`, mixed(paper, next() > 0.5 ? "#000000" : "#ffffff", next() * 0.12), [(next() - 0.5) * 0.7, 0])
  }
}
// Rushes with their brown heads.
function reeds(b, x, y, { height = 150, count = 5, wide = 60, paper, seed = 4 }) {
  const next = random(seed)
  for (let k = 0; k < count; k++) {
    const foot = x + ((k + 0.5) / count - 0.5) * wide + (next() - 0.5) * 8
    const tall = height * (0.7 + next() * 0.4)
    const tip = foot + (next() - 0.4) * tall * 0.22
    b.piece(limb([[foot, y + 6], [foot + (tip - foot) * 0.3, y - tall * 0.5], [tip, y - tall]], 4, 1.6), paper, [0.2, 0])
    b.at({ x: tip - (tip - foot) * 0.09, y: y - tall * 0.86, turn: Math.atan2(tip - foot, tall) / RAD }, () => {
      b.piece(`M-4.6 ${f(tall * 0.1)}C-6 0 -5 ${f(-tall * 0.12)} 0 ${f(-tall * 0.13)}C5 ${f(-tall * 0.12)} 6 0 4.6 ${f(tall * 0.1)}Z`, "#6b4a22", [-0.4, 0], { to: [0.4, 0], along: [-5, 0, 5, 0] })
    })
  }
  grass(b, x, y, { height: height * 0.62, blades: count * 2, wide: wide * 1.3, paper, seed: seed + 11 })
}

// A fir in tiers, each folded down the middle with a ragged hem.
function pine(b, x, y, height, paper, { seed = 1, tiers = 6 } = {}) {
  const next = random(seed * 97 + 13)
  const half = height * 0.2
  b.piece(box(x - height * 0.018, y - height * 0.14, height * 0.036, height * 0.16), "#3a2c1c", [0.2, 0])
  for (let k = 0; k < tiers; k++) {
    const t = k / tiers
    const base = y - height * (0.07 + 0.93 * t * 0.94)
    const tip = k === tiers - 1 ? y - height : base - height * (0.98 / tiers) * 1.75
    const reach = half * (1 - t) ** 0.86 * (0.92 + next() * 0.16) + height * 0.02
    const teeth = Math.max(2, Math.round(5 - t * 3))
    const tone = mixed(paper, k % 2 ? "#ffffff" : "#000000", 0.05)
    for (const side of [-1, 1]) {
      const hem = []
      for (let q = teeth; q >= 0; q--) {
        const u = q / teeth
        hem.push([x + side * reach * u, base + reach * 0.16 * u * (1 + 0.4 * u)])
        if (q) hem.push([x + side * reach * (u - 0.45 / teeth), base - reach * 0.1 + reach * 0.13 * u])
      }
      b.piece(lines([[x, tip], ...hem, [x, base - 1]]), side < 0 ? tone : mixed(tone, "#000000", 0.1), [side * 0.42, 0.12])
    }
  }
}

// A broad tree: a trunk that forks and forks again, a leaf at every end.
function tree(b, x, y, height, paper, { seed = 2, wood = "#4a3a26", wide = 1, leafSize = 0.085, forks = 5 } = {}) {
  const next = random(seed * 131 + 7)
  const ends = []
  const stems = []
  const grow = (px, py, way, long, thick, depth) => {
    const [ex, ey] = [px + Math.cos(way) * long * wide, py + Math.sin(way) * long]
    const [mx, my] = [(px + ex) / 2 + (next() - 0.5) * long * 0.22, (py + ey) / 2 + (next() - 0.5) * long * 0.12]
    stems.push(limb([[px, py], [mx, my], [ex, ey]], thick, thick * 0.62))
    if (depth < 3) for (let k = 0; k < 2; k++) ends.push([ex + (next() - 0.5) * long * 0.9, ey + (next() - 0.5) * long * 0.8, way + (next() - 0.5) * 2.4])
    if (!depth) return
    const count = depth > 3 ? 3 : 2 + (next() > 0.55 ? 1 : 0)
    for (let k = 0; k < count; k++) grow(ex, ey, way + ((k + 0.5) / count - 0.5) * 1.65 + (next() - 0.5) * 0.3, long * (0.7 + next() * 0.14), thick * 0.62, depth - 1)
  }
  grow(x, y, -Math.PI / 2 + (next() - 0.5) * 0.12, height * 0.27, height * 0.055, forks)
  const size = height * leafSize
  const laid = ends.map(([ex, ey, way], k) => ({ ex, ey, turn: way / RAD, tone: next(), big: size * (0.75 + next() * 0.6), k }))
  const put = ({ ex, ey, turn, tone, big }) => b.at({ x: ex, y: ey, turn }, () => leaf(b, big, big * 0.36, tone < 0.5 ? mixed(paper, "#000000", (0.5 - tone) * 0.34) : mixed(paper, "#fff6c8", (tone - 0.5) * 0.3), { fold: 0.4, curl: 0.1 }))
  laid.filter(({ k }) => k % 3 === 0).forEach(put)
  for (const d of stems) b.piece(d, wood, [-0.15, 0])
  laid.filter(({ k }) => k % 3).forEach(put)
}

module.exports = { drawing, smooth, lines, disc, box, limb, leaf, bough, fern, grass, reeds, pine, tree, mixed, random, f }
