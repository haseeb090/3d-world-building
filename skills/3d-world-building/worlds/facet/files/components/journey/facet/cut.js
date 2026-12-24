// How a stone is cut. Every facet is a plane, found as a cutter finds it: from the points where the
// facets meet. So they meet exactly, and the same list of planes is the solid that is drawn, the
// one the light is followed through (stone.js) and the one that throws it on the table.
//
// A stone lies in its own measure: its girdle at y = 0, its table up, half its width 1.
const { cos, sin, abs, hypot, PI } = Math
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => a.map((value) => value / hypot(...a))
const mix = (a, b, x) => a.map((value, axis) => value + (b[axis] - value) * x)

// The plane through three points, facing away from the middle of the stone.
function plane(kind, a, b, c) {
  let face = unit(cross(sub(b, a), sub(c, a)))
  if (dot(face, a) < 0) face = face.map((value) => -value)
  return { kind, face, far: dot(face, a) }
}
// Where three planes meet.
function meet(one, two, three) {
  const [a, b, c] = [one, two, three].map(({ face }) => face)
  const [bc, ca, ab] = [cross(b, c), cross(c, a), cross(a, b)]
  return [0, 1, 2].map((axis) => (one.far * bc[axis] + two.far * ca[axis] + three.far * ab[axis]) / dot(a, bc))
}

// A brilliant on any rounded outline.
//   across   how much longer it is than wide      square   2 is round, 3 a cushion, 6 nearly square
//   table    its share of the width               crown, girdle, pavilion   how high each stands
//   star     how far down the crown the stars reach    lower   how far down the pavilion its halves do
export function brilliant({ across = 1, square = 2, table = 0.56, crown = 0.3, girdle = 0.035, pavilion = 0.9, star = 0.5, lower = 0.76, culet = 0.03 } = {}) {
  const outline = (turn) => {
    const r = (abs(cos(turn)) ** square + abs(sin(turn)) ** square) ** (-1 / square)
    return [r * cos(turn), r * sin(turn) * across]
  }
  // The way the outline faces there.
  const outward = ([x, z]) => unit([Math.sign(x) * abs(x) ** (square - 1), 0, (Math.sign(z) * abs(z / across) ** (square - 1)) / across])
  const at = (turn, y, share = 1) => [outline(turn)[0] * share, y, outline(turn)[1] * share]
  const round = Array.from({ length: 8 }, (_, k) => k)
  const top = girdle + crown
  const planes = [{ kind: "table", face: [0, 1, 0], far: top }, { kind: "culet", face: [0, -1, 0], far: girdle + pavilion * (1 - culet) }]
  const level = (y) => ({ face: [0, 1, 0], far: y })
  // The eight mains above and below lie along the outline where they touch the girdle.
  const mains = (kind, y, up) => round.map((k) => {
    const turn = (k * PI) / 4 + 1e-6
    const [touch, n] = [at(turn, y), outward(outline(turn))]
    return plane(kind, touch, [touch[0] - n[2], y, touch[2] + n[0]], up ? at(turn, top, table) : [0, -girdle - pavilion, 0])
  })
  const crowns = mains("crown", girdle, true)
  const pavilions = mains("pavilion", -girdle, false)
  round.forEach((k) => {
    const [here, half, next] = [0, 0.5, 1].map((step) => ((k + step) * PI) / 4 + 1e-6)
    // Down the line where two mains meet.
    const [one, two] = [crowns[k], crowns[(k + 1) % 8]]
    const tip = mix(meet(one, two, level(top)), meet(one, two, level(girdle)), star)
    planes.push(plane("star", at(here, top, table), at(next, top, table), tip))
    const [three, four] = [pavilions[k], pavilions[(k + 1) % 8]]
    const foot = mix(meet(three, four, level(-girdle)), [0, -girdle - pavilion, 0], lower)
    for (const [a, b] of [[here, half], [half, next]]) {
      planes.push(plane("upper", at(a, girdle), at(b, girdle), tip), plane("lower", at(a, -girdle), at(b, -girdle), foot), plane("girdle", at(a, girdle), at(b, girdle), at(a, -girdle)))
    }
  })
  return [...planes, ...crowns, ...pavilions]
}

// Every facet has its likes across the stone, left for right and back for front: one of each such four
// (or two, or one) stands for all of them.
export function fours(planes) {
  const kept = new Map()
  for (const { face: [x, y, z], far } of planes) {
    const face = [abs(x), y, abs(z)]
    const key = [...face, far].map((value) => value.toFixed(3)).join()
    if (!kept.has(key)) kept.set(key, { face, far })
  }
  return [...kept.values()]
}

// The faces of the solid those planes shut in: each a flat polygon, turning left seen from outside.
export function facets(planes) {
  return planes.map((own) => {
    const { face, far } = own
    const side = unit(cross(abs(face[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], face))
    const up = cross(face, side)
    let points = [[-9, -9], [9, -9], [9, 9], [-9, 9]].map(([x, y]) => [0, 1, 2].map((axis) => face[axis] * far + side[axis] * x + up[axis] * y))
    for (const other of planes) {
      if (other === own) continue
      const off = points.map((point) => dot(other.face, point) - other.far)
      points = points.flatMap((point, index) => {
        const next = (index + 1) % points.length
        const kept = off[index] <= 1e-7 ? [point] : []
        return off[index] <= 1e-7 !== off[next] <= 1e-7 ? [...kept, mix(point, points[next], off[index] / (off[index] - off[next]))] : kept
      })
    }
    // Corners that several planes share come out many times over.
    points = points.filter((point, index) => hypot(...sub(point, points[(index + 1) % points.length])) > 1e-5)
    return { ...own, points }
  })
}

export const STONE = brilliant({ across: 1.07, square: 2.9, table: 0.54, crown: 0.32, girdle: 0.03, pavilion: 0.92 })
export const MELEE = brilliant({ table: 0.57, crown: 0.3, pavilion: 0.86 })
