// Plants, no finer than they are seen. A tree across a valley has as many leaves as one beside the path,
// each a small part of a dot: they cost as much to draw, and they glitter as the view moves. So the
// further off a plant stands, the fewer of its leaves are drawn and the wider each of them is, by as much
// as keeps its crown as full. (Wider and never longer: its outline is the ends of its leaves.) It goes by
// degrees: a leaf has narrowed to nothing before it is left out, so nothing is seen to change. A mirror and
// the shadows, which show less, are drawn with fewer again.
//
// It is done for every plant (`aSway`: flora.js, or your own) there are enough of to matter. Its leaves are
// found from its triangles, whichever way it was made: whatever hangs together and is small beside the whole.
import * as THREE from "three"

const LEAF = 1.2 // dots across, on average, under which a leaf goes in with its neighbours
const BLADE = 0.4 // the same for a blade of grass, which is seen from closer
const LIMB = 0.4 // and under which a twig is left out
const LEAST = 0.22 // the share of its leaves that a plant always keeps
const UNIT = 32768 // of a metre: how finely a leaf's size is written beside its turn to go

export const THIN = {
  eye: { value: new THREE.Vector3() }, // where the visitor is
  // Metres one dot of the picture covers, a metre off; the least it covers; and how many times wider than
  // it grew every leaf is drawn at the least (1: as it is).
  dot: { value: new THREE.Vector3(0.001, 0, 1) },
  cast: { value: new THREE.Vector3(0.001, 0, 2) }, // the same for the sun's shadows
  reach: 1e6, // and how far off anything still throws one into them
}

// (Sixteen numbers a point are all a shader may read, and these would be one too many: what the wind, the
// shade at its foot and its own light ask of a plant's point go in one.)
const PLANT = ["aSway", "aRise", "aGlow"]
export const THINNING = /* glsl */ `
  attribute vec4 aLeaf;
  attribute vec3 aPlant;
${PLANT.map((name, index) => `  #define ${name} aPlant.${"xyz"[index]}`).join("\n")}
  uniform vec3 uEye;
  uniform vec3 uDot;
  vec3 journeyThin(vec3 point, vec3 stands, float size) {
    float fine = floor(aLeaf.w) * ${(1 / UNIT).toFixed(9)} * size;
    if (fine <= 0.0) return point;
    float far = max(distance(uEye, stands) * uDot.x, uDot.y) / fine;
    float turn = fract(aLeaf.w);
    if (turn < 0.99) far = max(far, uDot.z);
    float share = max(${LEAST.toFixed(2)}, 1.0 / max(far, 0.0001));
    float left = clamp((share - turn) / (0.2 * share), 0.0, 1.0);
    return aLeaf.xyz + (point - aLeaf.xyz) * left * clamp(far * 1.07, 1.0, ${(1 / LEAST).toFixed(2)});
  }
`

// Into a vertex shader, before anything else is done to the point.
export const thinning = (vertex) => PLANT.reduce((code, name) => code.replace(`attribute float ${name};`, ""), vertex)
  .replace("#include <common>", `#include <common>\n${THINNING}`)
  .replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed = journeyThin(transformed, instanceMatrix[3].xyz, length(instanceMatrix[1].xyz));")

// What casts the shadow of a plant that is drawn so.
export function createThinDepth() {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uEye: THIN.eye, uDot: THIN.cast })
    shader.vertexShader = thinning(shader.vertexShader)
  }
  material.customProgramCacheKey = () => "journey-thin-depth"
  return material
}

// How many of a plant's triangles are wanted where a dot covers so many metres of it, and each leaf is drawn
// at least so many times wider. `gone` says of each, in the order they are drawn, how many metres a dot
// covers when it has narrowed to nothing, and `turn` its turn to go. (Twigs too thin to show among leaves
// that are drawn wider come after them, and go with them.)
export function wanted({ gone, turn, last }, dot, least = 1) {
  let [low, high] = [0, gone.length]
  while (low < high) {
    const middle = (low + high) >> 1
    if (gone[middle] > dot) low = middle + 1
    else high = middle
  }
  const times = Math.floor(least * 4) / 4
  if (times <= 1) return low
  if (!last.has(times)) {
    let end = gone.length
    while (end && turn[end - 1] >= 1 / times) end -= 1
    last.set(times, end)
  }
  return Math.min(low, last.get(times))
}

// Finds a plant's leaves, tells each of its points where on the leaf's midrib it narrows to and when
// (`aLeaf`), and puts what stays longest first, so that the rest can be left off the end.
export function leavesOf(geometry) {
  if (geometry.userData.leaves) return geometry.userData.leaves
  const at = geometry.attributes.position.array
  const corners = at.length / 3
  // Corners at one place are one point...
  const size = 2 ** Math.ceil(Math.log2(corners * 2))
  const table = new Int32Array(size).fill(-1)
  const parent = new Int32Array(corners)
  const bits = new Int32Array(at.buffer, at.byteOffset, at.length)
  for (let index = 0; index < corners; index++) {
    let key = Math.imul(bits[index * 3], 73856093) ^ Math.imul(bits[index * 3 + 1], 19349663) ^ Math.imul(bits[index * 3 + 2], 83492791)
    key = Math.imul(key ^ (key >>> 15), 0x2c1b3c6d)
    let slot = (key ^ (key >>> 13)) & (size - 1)
    while (table[slot] >= 0 && !(at[table[slot] * 3] === at[index * 3] && at[table[slot] * 3 + 1] === at[index * 3 + 1] && at[table[slot] * 3 + 2] === at[index * 3 + 2])) slot = (slot + 1) & (size - 1)
    if (table[slot] < 0) table[slot] = index
    parent[index] = table[slot]
  }
  // ...and triangles that share one are one piece.
  const root = (index) => {
    while (parent[index] !== index) index = parent[index] = parent[parent[index]]
    return index
  }
  for (let corner = 0; corner < corners; corner += 3) {
    parent[root(corner + 1)] = root(corner)
    parent[root(corner + 2)] = root(corner)
  }
  const pieces = new Map()
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  for (let corner = 0; corner < corners; corner += 3) {
    const of = root(corner)
    if (!pieces.has(of)) pieces.set(of, { faces: [], area: 0, faced: new THREE.Vector3(), middle: [0, 0, 0], long: 0, tip: 0 })
    const piece = pieces.get(of)
    piece.faces.push(corner)
    a.fromArray(at, corner * 3)
    b.fromArray(at, corner * 3 + 3).sub(a)
    c.fromArray(at, corner * 3 + 6).sub(a)
    piece.area += b.cross(c).length() / 2
    piece.faced.addScaledVector(b, 0.5)
    for (let k = 0; k < 9; k++) piece.middle[k % 3] += at[corner * 3 + k]
  }
  const each = (piece, use) => piece.faces.forEach((corner) => [0, 1, 2].forEach((k) => use(corner + k)))
  geometry.computeBoundingBox()
  const box = geometry.boundingBox
  const tall = Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z)
  const list = [...pieces.values()]
  const usual = { leaf: [0, 0, 0], blade: [0, 0, 0] } // of either kind: how much of it, how long, how wide
  for (const piece of list) {
    piece.middle = piece.middle.map((sum) => sum / piece.faces.length / 3)
    each(piece, (corner) => {
      const long = 2 * Math.hypot(at[corner * 3] - piece.middle[0], at[corner * 3 + 1] - piece.middle[1], at[corner * 3 + 2] - piece.middle[2])
      if (long > piece.long) Object.assign(piece, { long, tip: corner })
    })
    // A leaf faces one way; a twig is a tube, whose faces look every way and come to nothing between them.
    const leaf = piece.faced.length() > 0.35 * piece.area
    piece.blade = leaf && piece.long > 0.45 * tall
    piece.wide = piece.area / Math.max(piece.long, 1e-6) / (leaf ? 1 : Math.PI)
    piece.of = leaf && usual[piece.blade ? "blade" : "leaf"]
    if (leaf) [1, piece.long, piece.wide].forEach((value, k) => { piece.of[k] += piece.area * value })
  }
  const long = (usual.leaf[1] + usual.blade[1]) / (usual.leaf[0] + usual.blade[0])
  list.forEach((piece, index) => {
    // What is small beside the leaves (a seed on a blade of grass, a spray along a bough) goes as a twig does,
    // and none of its kind makes up for it.
    const alone = !piece.of || piece.long < 0.25 * long
    // Leaves of about a size go together, or a picture that is to have half of them would find the half it
    // is to leave out among the rest.
    const mean = alone ? 0 : piece.of[2] / piece.of[0]
    const fine = alone ? piece.wide / LIMB : (mean * 4 ** Math.round(Math.log2(piece.wide / mean) / 2)) / (piece.blade ? BLADE : LEAF)
    // Spread evenly over the plant, and not by the golden ratio: leaves go round a stem by that one, and the
    // first to go would be all of one side.
    const turn = alone ? 0.998 : 0.002 + 0.996 * ((index * 0.569840291 + 0.31) % 1)
    piece.written = Math.fround(Math.min(UNIT - 1, Math.max(1, Math.floor(fine * UNIT))) + turn)
    piece.gone = piece.written % 1 < LEAST ? Infinity : Math.floor(piece.written) / UNIT / (piece.written % 1)
  })
  list.sort((one, two) => two.gone - one.gone)
  const leaf = new Float32Array(corners * 4)
  const from = new Int32Array(corners)
  const [gone, turn] = [new Float32Array(corners / 3), new Float32Array(corners / 3)]
  let next = 0
  for (const piece of list) {
    each(piece, (corner) => {
      from[next] = corner
      const here = [at[corner * 3], at[corner * 3 + 1], at[corner * 3 + 2]]
      let middle
      if (piece.blade) {
        // A blade is bent: its middle here is half way to the point across from this one.
        let [least, across] = [(3 * piece.area) / piece.long, here]
        each(piece, (other) => {
          const there = [at[other * 3], at[other * 3 + 1], at[other * 3 + 2]]
          const off = Math.hypot(there[0] - here[0], there[1] - here[1], there[2] - here[2])
          if (off > 1e-6 && off < least) [least, across] = [off, there]
        })
        middle = here.map((value, axis) => (value + across[axis]) / 2)
      } else {
        const way = piece.middle.map((value, axis) => ((at[piece.tip * 3 + axis] - value) * 2) / piece.long)
        const along = way.reduce((sum, value, axis) => sum + value * (here[axis] - piece.middle[axis]), 0)
        middle = piece.middle.map((value, axis) => value + way[axis] * along)
      }
      leaf.set([...middle, piece.written], next * 4)
      gone[Math.floor(next / 3)] = piece.gone
      turn[Math.floor(next / 3)] = piece.written % 1
      next += 1
    })
  }
  for (const [name, { array, itemSize, normalized }] of Object.entries(geometry.attributes)) {
    const moved = new array.constructor(array.length)
    for (let index = 0; index < corners; index++) for (let k = 0; k < itemSize; k++) moved[index * itemSize + k] = array[from[index] * itemSize + k]
    geometry.setAttribute(name, new THREE.BufferAttribute(moved, itemSize, normalized))
  }
  geometry.setAttribute("aLeaf", new THREE.BufferAttribute(leaf, 4))
  const plant = new Float32Array(corners * 3)
  PLANT.forEach((name, k) => geometry.attributes[name]?.array.forEach((value, index) => { plant[index * 3 + k] = value }))
  geometry.setAttribute("aPlant", new THREE.BufferAttribute(plant, 3))
  return (geometry.userData.leaves = { gone, turn, last: new Map() })
}
