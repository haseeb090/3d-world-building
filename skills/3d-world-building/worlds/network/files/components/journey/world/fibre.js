// Strands of glass fibre, by the thousand, in one geometry.
//
// A bundle follows a middle line. Its strands lie in seven cords, one in the middle and six round
// it, that turn about one another as a rope's do; where the bundle is told to open, the cords part and
// the strands in each part a little too, and they close again further on. It may end at given points
// (the ferrules of a hub) or in a fan, every strand of it dividing toward small lamps set evenly over
// part of a ball, as the seeds of a dandelion are.
//
// A strand is drawn as a flat ribbon that always faces the eye (Forest.js), two triangles to a
// step, and shaded as the round rod it stands for. Plain data and three.js's curves: the tests load it.
import * as THREE from "three"
import { seeded } from "./build.js"

const TAU = Math.PI * 2
const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const mix = (a, b, u) => a + (b - a) * u
const ease = (u) => {
  const x = Math.min(1, Math.max(0, u))
  return x * x * (3 - 2 * x)
}
const bell = (x, [at, much, wide]) => much * Math.exp(-(((x - at) / wide) ** 2))

// A strand's place in its fan: how far from the middle, and how far round.
const seat = (index, strands, cap) => [Math.acos(1 - ((index + 0.5) / strands) * (1 - Math.cos(cap))), index * GOLDEN]

// The middle line as evenly spaced points, each with a frame that is carried along without spinning.
export function spine(points, pace) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), false, "centripetal")
  curve.arcLengthDivisions = 160
  const long = curve.getLength()
  const steps = Math.max(4, Math.ceil(long / pace))
  const { tangents, normals, binormals } = curve.computeFrenetFrames(steps)
  return { long, steps, at: curve.getSpacedPoints(steps), tangents, normals, binormals }
}

// Places for a bundle that has its trunk to itself: every seat of every cord.
export const filled = (strands) => ({ places: Array.from({ length: strands }, (_, index) => [index % 7, Math.floor(index / 7)]), of: Math.ceil(strands / 7) })

//   points   the middle line, [x, y, z] each
//   radius   the bundle's, in metres; `strand` that of one strand
//   places   [[cord, seat], ...], one for each strand: which cord it is in, and which seat of the
//            `of` a cord has. Bundles that share a trunk share its seats, and none runs through another
//   pace     metres from one point of a strand to the next
//   twist    how fast the cords turn about one another, in radians a metre
//   open     [[metres along, how far, over how many metres], ...]: where it parts
//   gather   { at, radius, over }: where those draw together as a bundle of their own
//   starts, ends   [[at, way], ...]: the points its strands begin or end at, one each, and the way they go
//   fan      { radius, cap, droop, each, lamp }: how far the lamps stand out, over how much of a ball
//            (radians), how far they hang, how many to a strand, how large
//   carry    how much of the message its strands take, 0 to 1; `from`, the metres before its first point
export function bundle({ points, radius, places, of, strand = 0.011, pace = 0.14, twist = 0.55, open = [], gather = null, starts = null, ends = null, reach = 0.55, fan = null, carry = 0, from = 0, seed = 1, stray = 0.05 }) {
  const random = seeded(seed)
  const line = spine(points, pace)
  const count = line.steps + 1
  const made = []
  const spread = Array.from({ length: count }, (_, step) => open.reduce((sum, one) => sum + bell((step / line.steps) * line.long, one), 0))
  const strands = places.length
  places.forEach(([cord, nth], index) => {
    // Set as a sunflower sets its seeds.
    const [rho, turn] = [Math.sqrt((nth + 0.5) / of) * 0.285, nth * GOLDEN + cord]
    const [cx, cy] = cord ? [Math.cos((cord / 6) * TAU) * 0.64, Math.sin((cord / 6) * TAU) * 0.64] : [0, 0]
    // Where it will stand in the fan is where it stands in the bundle before it: none cross.
    const [tilt, round] = seat(index, strands, fan?.cap ?? 1)
    // A few wander off by themselves and come back.
    const astray = random() < stray ? [random() * line.long, radius * (0.5 + random() * 0.6), 0.4 + random() * 0.7] : null
    const one = { at: new Float32Array(count * 3), out: new Float32Array(count * 4), radius: strand * (0.8 + random() * 0.4), seed: random(), carry: carry * (0.06 + 0.94 * random() ** 2.6), from, pace: line.long / line.steps }
    for (let step = 0; step < count; step++) {
      const along = step * one.pace
      const wide = 1 + spread[step]
      const turned = twist * along
      const own = turn - twist * 1.7 * along
      let x = (cx * Math.cos(turned) - cy * Math.sin(turned)) * wide + Math.cos(own) * rho * (1 + spread[step] * 0.55)
      let y = (cx * Math.sin(turned) + cy * Math.cos(turned)) * wide + Math.sin(own) * rho * (1 + spread[step] * 0.55)
      // They wander, but as hair does, each with those beside it: how far follows from the place.
      const loose = 0.06 + 0.09 * spread[step]
      const [p, q] = [x * 2.1 + y * 1.3, y * 2.3 - x * 1.1]
      x += (Math.sin(along + p) + Math.sin(along * 2.3 + q * 2) * 0.4) * loose
      y += (Math.cos(along * 1.1 + q) + Math.cos(along * 2.1 + p * 2) * 0.4) * loose
      let body = wide * 1.02
      if (gather) {
        const w = ease((along - gather.at) / gather.over)
        const narrow = gather.radius / radius
        const share = fan ? (tilt / fan.cap) ** 0.8 : 1
        x = mix(x, Math.cos(round + turned) * share * narrow, w)
        y = mix(y, Math.sin(round + turned) * share * narrow, w)
        body = mix(body, narrow, w)
      }
      // The strand's place in the bundle, 1 at its skin, and how many strands deep the bundle is.
      const depth = (strands * strand) / (radius * body)
      if (astray) {
        const off = bell(along, astray) / radius
        x += Math.cos(turn) * off
        y += Math.sin(turn) * off
      }
      const [middle, right, up] = [line.at[step], line.normals[step], line.binormals[step]]
      for (let axis = 0; axis < 3; axis++) {
        const key = "xyz"[axis]
        const away = right[key] * x + up[key] * y
        one.at[step * 3 + axis] = middle[key] + away * radius
        one.out[step * 4 + axis] = Math.min(1, Math.max(-1, away / body))
      }
      one.out[step * 4 + 3] = Math.min(1, depth / 12)
    }
    made.push(one)
  })
  if (starts) meet(made, starts, reach, 0)
  if (ends) meet(made, ends, reach, line.long)
  return fan ? spray(made, line, { fan, pace, twist, from, carry, random }) : { strands: made, lamps: [], long: line.long }
}

// Brings each strand to a point of its own, `where` metres along: whichever of them leaves the fewest
// crossing one another.
function meet(strands, points, reach, where) {
  const { pace, at } = strands[0]
  const last = at.length / 3 - 1
  const spot = ([at, way], step, axis) => at[axis] + way[axis] * (step * pace - where)
  const half = Math.min(last, Math.max(0, Math.round((where + (where ? -0.5 : 0.5) * reach) / pace)))
  const far = (index, point) => [0, 1, 2].reduce((sum, axis) => sum + (strands[index].at[half * 3 + axis] - spot(points[point], half, axis)) ** 2, 0)
  const own = strands.map((_, index) => index)
  for (let better = true; better;) {
    better = false
    for (let a = 0; a < own.length; a++) for (let b = a + 1; b < own.length; b++) {
      if (far(a, own[b]) + far(b, own[a]) > far(a, own[a]) + far(b, own[b]) - 1e-9) continue
      ;[own[a], own[b], better] = [own[b], own[a], true]
    }
  }
  strands.forEach((one, index) => {
    for (let step = 0; step <= last; step++) {
      const near = 1 - ease(Math.abs(step * pace - where) / reach)
      for (let axis = 0; axis < 3 && near > 0; axis++) one.at[step * 3 + axis] = mix(one.at[step * 3 + axis], spot(points[own[index]], step, axis), near)
    }
  })
}

// The fan: every strand goes on from its last point along a curve to each of its lamps.
function spray(trunk, line, { fan, pace, twist, from, carry, random }) {
  const out = { strands: [], lamps: [], long: line.long }
  const ahead = line.tangents[line.steps]
  const [right, up] = [line.normals[line.steps], line.binormals[line.steps]]
  const spot = new THREE.Vector3()
  const each = fan.each || 1
  // Each strand has its own small patch of the ball, and its lamps stand evenly in that.
  const patch = each > 1 ? 1.05 * Math.sqrt((1 - Math.cos(fan.cap)) / trunk.length) : 0
  trunk.forEach((one, index) => {
    const [tilt, round] = seat(index, trunk.length, fan.cap)
    const count = one.at.length / 3
    const base = new THREE.Vector3().fromArray(one.at, (count - 1) * 3)
    const main = new THREE.Vector3().addScaledVector(ahead, Math.cos(tilt)).addScaledVector(right, Math.sin(tilt) * Math.cos(round + twist * line.long)).addScaledVector(up, Math.sin(tilt) * Math.sin(round + twist * line.long))
    const one1 = new THREE.Vector3(0.31, 0.9, -0.28).cross(main).normalize()
    const one2 = new THREE.Vector3().crossVectors(main, one1)
    const spun = random() * TAU
    for (let lamp = 0; lamp < each; lamp++) {
      const way = main.clone().addScaledVector(one1, Math.cos(spun + (lamp / each) * TAU) * patch).addScaledVector(one2, Math.sin(spun + (lamp / each) * TAU) * patch).normalize()
      const far = fan.radius * (0.78 + 0.34 * random())
      const tip = line.at[line.steps].clone().addScaledVector(way, far)
      tip.y -= (fan.droop || 0) * far * (1 - way.y * 0.6)
      const hang = way.clone()
      hang.y -= (fan.droop || 0) * 1.6
      hang.normalize()
      const curve = new THREE.CubicBezierCurve3(base, base.clone().addScaledVector(ahead, far * 0.34), tip.clone().addScaledVector(hang, -far * 0.36), tip)
      curve.arcLengthDivisions = 8
      const length = curve.getLength()
      const steps = Math.max(5, Math.ceil(length / (pace * 0.8)))
      const before = lamp ? 0 : count - 1
      const longer = { ...one, at: new Float32Array((before + steps + 1) * 3), out: new Float32Array((before + steps + 1) * 4), radius: one.radius * (lamp ? 0.8 : 1), seed: lamp ? random() : one.seed, from: lamp ? from + line.long : from, bend: before, paces: [one.pace, length / steps] }
      if (!lamp) {
        longer.at.set(one.at)
        longer.out.set(one.out)
      }
      for (let step = 0; step <= steps; step++) {
        const u = step / steps
        curve.getPoint(u, spot).toArray(longer.at, (before + step) * 3)
        way.toArray(longer.out, (before + step) * 4)
        longer.out[(before + step) * 4 + 3] = one.out[(count - 1) * 4 + 3] * (1 - ease(u * 2.2))
      }
      out.strands.push(longer)
      out.lamps.push({ at: tip.toArray(), way: hang.toArray(), radius: (fan.lamp || 0.024) * (0.8 + 0.4 * random()), from: from + line.long + length, seed: random(), carry })
    }
  })
  return out
}

// Every strand of every bundle, in one geometry of ribbons:
//   position  a point on the strand
//   aWay      which way the strand runs there, and which edge of the ribbon this is (-1 or 1)
//   aOut      where it lies in its bundle, 1 at the skin, and how deep in strands the bundle is
//   aLine     metres along, the strand's radius, a number of its own, how much of the message it takes
export function knit(bundles) {
  const strands = bundles.flatMap((one) => one.strands)
  const points = strands.reduce((sum, one) => sum + one.at.length / 3, 0)
  const [position, way, outward, line] = [new Float32Array(points * 6), new Int8Array(points * 8), new Int8Array(points * 8), new Float32Array(points * 8)]
  const index = new Uint32Array((points - strands.length) * 6)
  const ahead = new THREE.Vector3()
  let [vertex, corner] = [0, 0]
  for (const { at, out, radius, seed, carry, from, pace, bend = Infinity, paces } of strands) {
    const count = at.length / 3
    let along = from
    for (let step = 0; step < count; step++) {
      const [before, after] = [Math.max(0, step - 1) * 3, Math.min(count - 1, step + 1) * 3]
      ahead.set(at[after] - at[before], at[after + 1] - at[before + 1], at[after + 2] - at[before + 2]).normalize()
      // (Written out one by one: there are hundreds of thousands of these.)
      for (let side = -1; side <= 1; side += 2) {
        const [three, four] = [vertex * 3, vertex * 4]
        for (let axis = 0; axis < 3; axis++) position[three + axis] = at[step * 3 + axis]
        for (let axis = 0; axis < 4; axis++) outward[four + axis] = out[step * 4 + axis] * 127
        way[four] = ahead.x * 127
        way[four + 1] = ahead.y * 127
        way[four + 2] = ahead.z * 127
        way[four + 3] = side * 127
        line[four] = along
        line[four + 1] = radius
        line[four + 2] = seed
        line[four + 3] = carry
        vertex++
      }
      along += paces ? paces[step < bend ? 0 : 1] : pace
      if (step === count - 1) continue
      const a = vertex - 2
      index[corner++] = a
      index[corner++] = a + 1
      index[corner++] = a + 2
      index[corner++] = a + 2
      index[corner++] = a + 1
      index[corner++] = a + 3
    }
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.BufferAttribute(position, 3))
  built.setAttribute("aWay", new THREE.BufferAttribute(way, 4, true))
  built.setAttribute("aOut", new THREE.BufferAttribute(outward, 4, true))
  built.setAttribute("aLine", new THREE.BufferAttribute(line, 4))
  built.setIndex(new THREE.BufferAttribute(index, 1))
  return built
}

// The lamps at the ends, as one set of squares that face the eye: Forest.js draws a small glass
// globe in a brass cap on each.
export function lampsOf(bundles) {
  const lamps = bundles.flatMap((one) => one.lamps)
  const built = new THREE.InstancedBufferGeometry()
  built.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
  built.setIndex([0, 1, 2, 0, 2, 3])
  built.setAttribute("aAt", new THREE.InstancedBufferAttribute(new Float32Array(lamps.flatMap(({ at, radius }) => [...at, radius])), 4))
  built.setAttribute("aHang", new THREE.InstancedBufferAttribute(new Float32Array(lamps.flatMap(({ way }) => way)), 3))
  built.setAttribute("aLine", new THREE.InstancedBufferAttribute(new Float32Array(lamps.flatMap(({ from, seed, carry }) => [from, seed, carry])), 3))
  built.instanceCount = lamps.length
  return built
}
