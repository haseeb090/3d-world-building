// Ground that is not flat: hills, valleys, a river bed, a garden's mounds, a beach. A terrain is
// a height for every point and a colour for every point, both written as plain functions by the
// world file, laid out as one mesh. `heightAt` is the same function, so the camera's rail and
// everything set down on the ground can ask how high the ground is where they stand.
import * as THREE from "three"
import { surfaceOf } from "./surface.js"

// Smooth noise in two dimensions from a seed, between 0 and 1: the same hills on every load.
export function createNoise(seed = 1) {
  const hash = (x, z) => {
    let value = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(seed, 1274126177)
    value = Math.imul(value ^ (value >>> 13), 1274126177)
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296
  }
  const ease = (value) => value * value * (3 - 2 * value)
  const noise = (x, z) => {
    const x0 = Math.floor(x)
    const z0 = Math.floor(z)
    const u = ease(x - x0)
    const v = ease(z - z0)
    const near = hash(x0, z0) + (hash(x0 + 1, z0) - hash(x0, z0)) * u
    const far = hash(x0, z0 + 1) + (hash(x0 + 1, z0 + 1) - hash(x0, z0 + 1)) * u
    return near + (far - near) * v
  }
  // Several sizes of it laid over one another: `octaves` 1 is rolling, 5 is craggy.
  noise.layered = (x, z, octaves = 4) => {
    let sum = 0
    let weight = 0
    for (let octave = 0, scale = 1, share = 1; octave < octaves; octave++, scale *= 2.03, share *= 0.5) {
      sum += noise(x * scale + octave * 17.1, z * scale - octave * 9.7) * share
      weight += share
    }
    return sum / weight
  }
  return noise
}

export const smoothstep = (edge0, edge1, value) => {
  const u = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return u * u * (3 - 2 * u)
}

// Where a mesh's lines run: [[at, apart], ...] says how far apart they are at a few places, and
// between two of them that changes evenly. Fine where the visitor walks, coarse on the hills.
export function lines(places) {
  const list = [places[0][0]]
  for (let index = 1; index < places.length; index++) {
    const [from, near] = places[index - 1]
    const [to, far] = places[index]
    const mean = Math.abs(far - near) < 1e-6 ? near : (far - near) / Math.log(far / near)
    const steps = Math.max(1, Math.round((to - from) / mean))
    const widths = Array.from({ length: steps }, (_, step) => near * (far / near) ** ((step + 0.5) / steps))
    const share = (to - from) / widths.reduce((sum, width) => sum + width, 0)
    let at = from
    for (const width of widths) list.push((at += width * share))
    list[list.length - 1] = to
  }
  return list
}
const evenly = (middle, side, cell) => {
  const steps = Math.max(2, Math.round(side / cell))
  return Array.from({ length: steps + 1 }, (_, step) => middle - side / 2 + (side * step) / steps)
}
// Which gap of a list of lines a place falls in.
const gapAt = (list, value) => {
  let low = 0
  let high = list.length - 2
  while (low < high) {
    const middle = (low + high + 1) >> 1
    if (list[middle] <= value) low = middle
    else high = middle - 1
  }
  return low
}

// `height(x, z)` in metres. `paint(x, z, y, steep)` gives "#rrggbb": `steep` is 0 on the level
// and about 1 on a 45 degree slope, so rock can show where the ground is too steep for grass.
// `centre` and `size` are in metres; `cell` is how far apart the mesh's points are. Or say where
// it is fine and where it is not, with `x` and `z` as places for `lines` (above), and `along`, a
// function of z, for the x that the fine part follows: a river, a road.
// `is` is what the ground is made of (surface.js: "turf", "sand", "snow", "soil"...), `steep` what
// shows where it is steeper than `from` (a slope of 1 is 45 degrees), such as "rock", and `trod`
// what shows where `paint` says it is worn: it then gives ["#rrggbb", how worn, 0 to 1].
//
// It gives back `lieAt(x, z)`, how high the mesh itself is there: what is set down by the thousand
// stands on it exactly, and asking it is far quicker than asking `height`.
export function createTerrain({ centre = [0, 0], size = [400, 400], cell = 5, x: across, z: down, along = () => 0, height, paint, is, steep: bare, trod, from = 0.7, scale = 1 }) {
  const xs = across ? lines(across) : evenly(centre[0], size[0], cell)
  const zs = down ? lines(down) : evenly(centre[1], size[1], cell)
  const [columns, rows] = [xs.length, zs.length]
  const off = zs.map(along)
  const count = columns * rows
  const places = new Float32Array(count * 3)
  const colours = new Float32Array(count * 3)
  const shares = new Float32Array(count * 2)
  const colour = new THREE.Color()
  for (let row = 0, index = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++, index++) {
      const x = xs[column] + off[row]
      const z = zs[row]
      const y = height(x, z)
      places.set([x, y, z], index * 3)
      const steep = Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2
      const [hue, worn = 0] = [paint(x, z, y, steep)].flat()
      shares.set([worn, smoothstep(from * 0.75, from * 1.25, steep)], index * 2)
      colour.set(hue)
      colours.set([colour.r, colour.g, colour.b], index * 3)
    }
  }
  const corners = new Uint32Array((columns - 1) * (rows - 1) * 6)
  for (let row = 0, at = 0; row < rows - 1; row++) {
    for (let column = 0; column < columns - 1; column++, at += 6) {
      const here = row * columns + column
      corners.set([here, here + columns, here + 1, here + 1, here + columns, here + columns + 1], at)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.BufferAttribute(places, 3))
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3))
  geometry.setIndex(new THREE.BufferAttribute(corners, 1))
  let ground = null
  if (is) {
    const made = surfaceOf({ is, size: scale })
    ground = [trod, bare].map((name) => {
      const over = name ? surfaceOf({ is: name, size: scale }) : null
      return over ? new THREE.Vector4(over.layer, made.span / over.span, over.dark, over.light) : new THREE.Vector4()
    })
    const byte = (value) => Math.min(255, Math.round(value))
    const fill = (name, four) => {
      const array = new Uint8Array(count * 4)
      for (let index = 0; index < count; index++) array.set(four, index * 4)
      geometry.setAttribute(name, new THREE.BufferAttribute(array, 4))
    }
    fill("aSurf", [made.layer, byte(made.rough * 255), 0, 64])
    fill("aTone", [byte(made.dark * 100), byte(made.light * 100), 0, byte(made.vary * 200)])
    const uv = new Float32Array(count * 2)
    for (let index = 0; index < count; index++) uv.set([places[index * 3] / made.span, places[index * 3 + 2] / made.span], index * 2)
    geometry.setAttribute("aUv", new THREE.BufferAttribute(uv, 2))
    geometry.setAttribute("aGround", new THREE.BufferAttribute(shares, 2))
  }
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()

  // Where a place falls on the mesh: the point its square starts from, and how far across it.
  const placed = (x, z) => {
    const row = gapAt(zs, z)
    const v = Math.min(1, Math.max(0, (z - zs[row]) / (zs[row + 1] - zs[row])))
    const own = x - (off[row] + (off[row + 1] - off[row]) * v)
    const column = gapAt(xs, own)
    return [row * columns + column, Math.min(1, Math.max(0, (own - xs[column]) / (xs[column + 1] - xs[column]))), v]
  }
  const lieAt = (x, z) => {
    const [at, u, v] = placed(x, z)
    const y = (index) => places[index * 3 + 1]
    // Each square is two triangles, and the line between them runs from its far left to its near right.
    if (u + v <= 1) return y(at) + (y(at + 1) - y(at)) * u + (y(at + columns) - y(at)) * v
    return y(at + columns + 1) + (y(at + columns) - y(at + columns + 1)) * (1 - u) + (y(at + 1) - y(at + columns + 1)) * (1 - v)
  }
  // The ground's own colour at a place, [r, g, b] in linear light: what it gives the light that
  // comes off it (bounce.js), and what grows on it.
  const colourAt = (x, z) => {
    const [at, u, v] = placed(x, z)
    const near = (at + Math.round(u) + Math.round(v) * columns) * 3
    return [colours[near], colours[near + 1], colours[near + 2]]
  }
  return { geometry, heightAt: height, lieAt, colourAt, ground, grid: { columns, rows, places } }
}
