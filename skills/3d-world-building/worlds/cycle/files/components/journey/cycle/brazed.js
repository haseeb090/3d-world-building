import * as THREE from "three"

// Tubes joined as a frame builder joins them: where two meet, the metal between them is drawn out in
// a smooth fillet, with no seam and no edge. Cranks and brake arms, which are forged, are made the
// same way.
//
//   brazed([{ points, radius, side, square, kind, cuts, caps }], { fillet, sides, fine })
//     points   the line the tube runs along, two or more [x, y, z]
//     radius   metres, or [in the plane, across it], or a function of the way along (0 to 1)
//     side     the way across (z unless it runs that way itself)
//     square   2 a round section, 4 one with flat sides
//     cuts     places along it (0 to 1) that need an edge of their own, where a colour changes
//     kind     a function of the way along: which of the skins that stretch belongs to
//     caps     cuts its ends flat, their edge rounded by so many metres; else they are domes
//     open     how wide a hole goes in at those ends, for something else to pass through
//     less     true for one that is taken away instead: a groove
//     pair     true for one that is drawn on both sides of the bicycle at once, and `twin` for the other
//              of the two, which is there only to be joined to
//   and gives a geometry for each kind.
//
// How: the distance to all the tubes at once is one sum, blended where two are near. Each ring of a
// tube's points is sent out from its middle until that sum says it is on the surface, and a tube keeps
// the part of the surface that it looks at more squarely than the others do: two of them meet half way
// round the fillet.
const P = new THREE.Vector3()
const mix = (a, b, u) => a + (b - a) * u
// Four corners of a cube that make a tetrahedron: enough to feel which way a skin faces.
const CORNERS = [[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]].map((corner) => new THREE.Vector3(...corner))

function lay({ points, radius, side = [0, 0, 1], square = 2, ...rest }) {
  const places = points.map((point) => new THREE.Vector3(...point))
  const line = places.length > 2 ? new THREE.CatmullRomCurve3(places, false, "centripetal") : new THREE.LineCurve3(...places)
  if (places.length > 2) line.arcLengthDivisions = 400
  const long = line.getLength()
  const across = new THREE.Vector3(...side)
  const wide = (u) => {
    const r = typeof radius === "function" ? radius(u) : radius
    return Array.isArray(r) ? r : [r, r]
  }
  const at = (u) => {
    const middle = line.getPointAt(u)
    const way = line.getTangentAt(u)
    const over = across.clone().addScaledVector(way, -across.dot(way)).normalize()
    return { middle, way, over, up: over.clone().cross(way), wide: wide(u) }
  }
  // Short straight lengths, each as six numbers and its three directions.
  const count = places.length > 2 || typeof radius === "function" ? 18 : 1
  const nodes = Array.from({ length: count + 1 }, (_, index) => at(index / count))
  const lengths = nodes.slice(1).map((end, index) => {
    const start = nodes[index]
    const span = end.middle.clone().sub(start.middle)
    const over = start.over.clone().add(end.over).normalize()
    const way = span.clone().normalize()
    over.addScaledVector(way, -over.dot(way)).normalize()
    return { a: start.middle, span, most: span.lengthSq(), over, up: over.clone().cross(way), way, from: start.wide, to: end.wide, first: rest.caps > 0 && !index, last: rest.caps > 0 && index === count - 1 }
  })
  const ball = new THREE.Sphere().setFromPoints(nodes.map(({ middle }) => middle))
  ball.radius += Math.max(...nodes.flatMap((node) => node.wide))
  return { at, long, lengths, square, ball, bent: count > 1, even: typeof radius !== "function", ...rest }
}

// How far a place is from the skin of one tube: below 0 inside it.
const fourth = (v) => v * v * v * v
function away({ lengths, square, caps }, x, y, z) {
  let least = Infinity
  for (const { a, span, most, over, up, way, from, to, first, last } of lengths) {
    // (Plain numbers and no arrays: this is most of the time the bicycle takes to build.)
    const far = ((x - a.x) * span.x + (y - a.y) * span.y + (z - a.z) * span.z) / most
    const u = Math.min(1, Math.max(0, far))
    const on = (first && far < 0) || (last && far > 1) ? far : u
    const qx = x - a.x - span.x * on
    const qy = y - a.y - span.y * on
    const qz = z - a.z - span.z * on
    const one = mix(from[0], to[0], u)
    const two = mix(from[1], to[1], u)
    const thin = Math.min(one, two)
    const m = (qx * up.x + qy * up.y + qz * up.z) / one
    const n = (qx * over.x + qy * over.y + qz * over.z) / two
    const l = (qx * way.x + qy * way.y + qz * way.z) / thin
    let off = ((square === 2 ? Math.sqrt(m * m + n * n + l * l) : Math.sqrt(Math.sqrt(fourth(m) + fourth(n) + fourth(l)))) - 1) * thin
    // An end that is cut flat.
    if (first || last) {
      const past = Math.max(first ? -far : -1, last ? far - 1 : -1) * Math.sqrt(most) - caps
      off = past > 0 && off > 0 ? Math.hypot(off, past) : Math.max(off, past)
    }
    least = Math.min(least, off)
  }
  return least
}
// How squarely a tube's middle looks at a place where the skin faces `normal`: 1 straight at it.
function faces({ lengths }, { x, y, z }, normal) {
  let [least, square] = [Infinity, 0]
  for (const { a, span, most } of lengths) {
    P.set(x - a.x, y - a.y, z - a.z)
    P.addScaledVector(span, -Math.min(1, Math.max(0, P.dot(span) / most)))
    const far = P.length()
    if (far < least) [least, square] = [far, P.dot(normal) / far]
  }
  return square
}
// The part of a tube that lies within `reach` of a place: the rest has no say there.
const within = (tube, { x, y, z }, reach) => ({
  ...tube,
  lengths: tube.lengths.filter(({ a, span, most, from, to }) => {
    const u = Math.min(1, Math.max(0, ((x - a.x) * span.x + (y - a.y) * span.y + (z - a.z) * span.z) / most))
    return Math.hypot(x - a.x - span.x * u, y - a.y - span.y * u, z - a.z - span.z * u) < reach + Math.max(...from, ...to)
  }),
})

export function brazed(given, { fillet = 0.013, sides: most = 28, fine = 0.0045 } = {}) {
  const tubes = given.map(lay)
  const sum = (near, x, y, z) => {
    let all = Infinity
    for (const tube of near) {
      if (tube.less) continue
      const one = away(tube, x, y, z)
      const close = Math.max(fillet - Math.abs(all - one), 0) / fillet
      all = Math.min(all, one) - (close > 0 ? close * close * fillet * 0.25 : 0)
    }
    for (const tube of near) if (tube.less) all = Math.max(all, -away(tube, x, y, z))
    return all
  }
  const out = {}
  for (const tube of tubes) {
    if (tube.less || tube.twin) continue
    const { at, long, pair, cuts = [], kind = () => "skin", caps = 0, open = 0 } = tube
    // A thin tube is round enough with fewer.
    const sides = Math.max(14, Math.round(most * Math.min(1, Math.max(...tube.lengths.flatMap(({ from, to }) => [...from, ...to])) / 0.0145) ** 0.6))
    const reach = (node) => Math.max(...node.wide) * (1 + (fillet * 0.5) / Math.min(...node.wide))
    const nearTo = (node) => tubes.filter((other) => other === tube || (other.ball.distanceToPoint(node.middle) < reach(node) && away(other, ...node.middle.toArray()) < reach(node))).map((other) => within(other, node.middle, reach(node) + fillet))
    // Rows close together where something else is near, and far apart where nothing is.
    const places = new Set([0, 1, ...cuts])
    for (let along = 0; along < long;) {
      const u = along / long
      places.add(u)
      along += nearTo(at(u)).length > 1 ? fine : tube.bent ? Math.min(0.012, long / 24) : 0.03
    }
    const nodes = [...places].sort((a, b) => a - b).filter((u, index, list) => !index || cuts.includes(u) || u === 1 || (u - list[index - 1]) * long > fine * 0.2).map((u) => ({ u, ...at(u) }))
    // An end that is not cut flat is a dome: rows that fan out from its middle until they look straight
    // along the tube. (Most of those lie inside another tube, but a corner of one may show.)
    if (!(caps > 0)) for (const [end, way] of [[nodes[0], -1], [nodes[nodes.length - 1], 1]]) {
      for (const dome of [0.3, 0.6, 0.9, 1.2, 1.4, 1.57]) nodes[way < 0 ? "unshift" : "push"]({ ...end, dome: dome * way })
    }
    // One corner of a row: out from the tube's middle until it is on the skin.
    const corner = (node, near, side) => {
      const turn = (side / sides) * Math.PI * 2
      const most = reach(node)
      const { up, over, middle, wide: [one, two] } = node
      const way = up.clone().multiplyScalar(Math.cos(turn) * one).addScaledVector(over, Math.sin(turn) * two)
      // Its own skin first, along a section that may be flat-sided; then on through the fillet.
      const plain = way.length()
      way.divideScalar(plain)
      if (node.dome) way.multiplyScalar(Math.cos(node.dome)).addScaledVector(node.way, Math.sin(node.dome))
      let far = plain * (Math.abs(Math.cos(turn)) ** tube.square + Math.abs(Math.sin(turn)) ** tube.square) ** (-1 / tube.square)
      let left = 0
      if (near.length > 1 || node.dome) for (let step = 0; step < 40 && far < most; step++) {
        P.copy(middle).addScaledVector(way, far)
        left = sum(near, P.x, P.y, P.z)
        if (Math.abs(left) < 2e-6) break
        far -= left * 0.95
      }
      const place = middle.clone().addScaledVector(way, Math.min(far, most))
      const { x, y, z } = place
      // Alone, a round tube faces away from its own middle: only a joint needs feeling for.
      if (near.length === 1 && tube.square === 2 && !node.dome && tube.even) return { place, normal: up.clone().multiplyScalar(Math.cos(turn) / one).addScaledVector(over, Math.sin(turn) / two).normalize(), inside: false }
      const normal = new THREE.Vector3()
      for (const way of CORNERS) normal.addScaledVector(way, sum(near, x + way.x * 0.0002, y + way.y * 0.0002, z + way.z * 0.0002))
      normal.normalize()
      if (left < -1e-4 || near.length === 1) return { place, normal, inside: left < -1e-4 }
      // (Each goes a little past half way, so that no light comes through between them.)
      const own = faces(tube, place, normal) + 0.1
      return { place, normal, inside: near.some((other) => other.at !== at && !other.less && faces(other, place, normal) > own && away(other, x, y, z) < fillet * 0.5) }
    }
    const rows = nodes.map((node) => {
      const near = nearTo(node)
      return { u: node.u, node, near, ring: Array.from({ length: sides }, (_, side) => corner(node, near, side)) }
    })
    // Between two neighbours, of which only the first is this tube's own: the last place that still is.
    const known = new Map()
    const edge = (row, side, other, otherSide) => {
      const key = `${Math.min(rows.indexOf(row), rows.indexOf(other))} ${Math.min(side, otherSide) % sides} ${row === other}`
      if (known.has(key)) return known.get(key)
      let [low, high, found] = [0, 1, row.ring[side % sides]]
      const [a, b] = [row.node, other.node]
      for (let step = 0; step < 5; step++) {
        const u = (low + high) / 2
        const node = a === b ? a : { middle: a.middle.clone().lerp(b.middle, u), up: a.up, over: a.over, way: a.way, wide: a.wide.map((r, index) => mix(r, b.wide[index], u)), dome: mix(a.dome || 0, b.dome || 0, u) }
        const one = corner(node, row.near, mix(side, otherSide, u))
        if (one.inside) high = u
        else [low, found] = [u, one]
      }
      known.set(key, found)
      return found
    }
    const put = (name, corners) => {
      const { points, normals } = (out[name] ||= { points: [], normals: [] })
      for (const { place, normal } of corners) {
        points.push(place.x, place.y, place.z)
        normals.push(normal.x, normal.y, normal.z)
      }
      if (pair) for (const { place, normal } of [corners[0], corners[2], corners[1]]) {
        points.push(place.x, place.y, -place.z)
        normals.push(normal.x, normal.y, -normal.z)
      }
    }
    for (let row = 1; row < rows.length; row++) {
      const [below, above] = [rows[row - 1], rows[row]]
      const name = kind((below.u + above.u) / 2)
      for (let side = 0; side < sides; side++) {
        const round = [[below, side], [below, side + 1], [above, side + 1], [above, side]].map(([row, at]) => ({ row, at, it: row.ring[at % sides] }))
        // What is another tube's is that one's to draw: the cell is cut along the line where they meet.
        const cell = round.flatMap((one, index) => {
          const next = round[(index + 1) % 4]
          if (one.it.inside === next.it.inside) return one.it.inside ? [] : [one.it]
          return one.it.inside ? [edge(next.row, next.at, one.row, one.at)] : [one.it, edge(one.row, one.at, next.row, next.at)]
        })
        for (let index = 2; index < cell.length; index++) put(name, [cell[0], cell[index - 1], cell[index]])
      }
    }
    if (caps > 0) for (const [row, out1] of [[rows[0], -1], [rows[rows.length - 1], 1]]) {
      const way = row.node.way.clone().multiplyScalar(out1)
      const middle = { place: row.node.middle.clone().addScaledVector(way, caps), normal: way }
      const lip = row.ring.map(({ place, normal }) => {
        const inward = row.node.middle.clone().sub(place).normalize()
        return { place: place.clone().addScaledVector(way, caps).addScaledVector(inward, caps), normal: way, soft: normal.clone().add(way).normalize() }
      })
      const name = kind(row.u)
      row.ring.forEach((edge, side) => {
        const next = (side + 1) % sides
        const [a, b, c, d] = [edge, row.ring[next], { ...lip[next], normal: lip[next].soft }, { ...lip[side], normal: lip[side].soft }]
        const hole = (corner) => ({ place: middle.place.clone().lerp(corner.place, open / middle.place.distanceTo(corner.place)), normal: way })
        const faces = [[a, b, c], [a, c, d], ...(open ? [[lip[side], lip[next], hole(lip[next])], [lip[side], hole(lip[next]), hole(lip[side])]] : [[lip[side], lip[next], middle]])]
        for (const face of faces) put(name, out1 > 0 ? face : face.reverse())
      })
    }
  }
  return Object.fromEntries(Object.entries(out).map(([name, { points, normals }]) => {
    const built = new THREE.BufferGeometry()
    built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
    built.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
    return [name, built]
  }))
}
