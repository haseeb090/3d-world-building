// The bottle in numbers, at about twenty times life: two metres to the top of its stopper. The light
// is traced through it (glass.js), so its glass is told by the planes it is cut to, each
// [x, y, z, w]: which way the face looks, and how far off the middle it lies. The mesh is cut from the
// same planes. Metres, y up from its foot. Plain data, so the tests can load it in Node.
import * as THREE from "three"

// Eight sides: which way each looks, and how far out it stands.
const octagon = (wide, deep, corner) => [[1, 0, wide], [-1, 0, wide], [0, 1, deep], [0, -1, deep], ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [x * Math.SQRT1_2, z * Math.SQRT1_2, (wide + deep) * Math.SQRT1_2 - corner])]
// A belt of faces round them: `inset` metres in at height `y`, and running in by `run` over `rise`.
const belt = (sides, inset, y, run, rise) => {
  const long = Math.hypot(run, rise)
  return sides.map(([x, z, far]) => [(x * rise) / long, run / long, (z * rise) / long, ((far - inset) * rise + y * run) / long])
}

const body = octagon(0.62, 0.44, 0.125)
export const BODY = {
  height: 1.46,
  // The chamfer at its foot, its sides, two steps of shoulder, its top and its base.
  faces: [...belt(body, 0, 0.07, -0.05, 0.07), ...belt(body, 0, 0, 0, 1), ...belt(body, 0, 1.2, 0.08, 0.15), ...belt(body, 0.08, 1.35, 0.13, 0.11), [0, 1, 0, 1.46], [0, -1, 0, 0]],
  // The room inside it: an oval well with a rounded floor over a thick base, and a rounded roof.
  hollow: { wide: 0.47, deep: 0.3, floor: 0.4, sag: 0.11, roof: 1.14, dome: 0.2 },
  level: 1.05, // how high the scent stands in it
}
const head = octagon(0.335, 0.27, 0.075)
export const HEAD = {
  height: 0.55,
  at: 1.67, // over the foot of the bottle, when it is home
  faces: [...belt(head, 0, 0.2, -0.13, 0.2), ...belt(head, 0, 0, 0, 1), ...belt(head, 0, 0.4, 0.06, 0.08), ...belt(head, 0.06, 0.48, 0.1, 0.07), [0, 1, 0, 0.55], [0, -1, 0, 0]],
}
export const COLLAR = { from: 1.455, to: 1.655, radius: 0.19, mouth: 0.12 }
export const PLUG = 0.46 // how far the ground plug reaches down from the stopper
// The drop that gathers under the plug: its outline as it hangs, going down from the glass it holds to;
// and once it is let go, how big a ball it is, and how far under the glass its middle was.
export const DRIP = {
  hangs: [[0.047, 0.014], [0.036, -0.003], [0.0265, -0.017], [0.0205, -0.030], [0.0185, -0.041], [0.0215, -0.054], [0.0295, -0.067], [0.0375, -0.081], [0.0415, -0.097], [0.0400, -0.113], [0.0325, -0.127], [0.0190, -0.1365], [0.00001, -0.1395]],
  round: 0.041, middle: 0.099,
}
// Where it hangs, over the foot of the bottle: from the low side of the plug's end, however the stopper
// is held.
export function dripAt({ at, turn }) {
  const lean = turn[2]
  return [at[0] + Math.sin(lean) * PLUG - lean * 0.035, HEAD.at + at[1] - Math.cos(lean) * PLUG, at[2]]
}

// Where it stands: in the water, its foot on the sand, or on the flat stone, whose top is `dry`
// metres over the water (still.js).
export const STANDS = {
  water: { at: [0, -0.17, 0], turn: 0.12 },
  stone: { at: [18.9, 0.32, -0.75], turn: -0.14, dry: 0.32 },
}

// The solid some planes shut in: each face is a wide sheet, cut by all the others.
export function solid({ faces }) {
  const points = []
  const normals = []
  for (const face of faces) {
    const out = new THREE.Vector3(...face)
    const one = new THREE.Vector3(Math.abs(out.y) > 0.9 ? 1 : 0, Math.abs(out.y) > 0.9 ? 0 : 1, 0).cross(out).normalize()
    const two = out.clone().cross(one)
    const middle = out.clone().multiplyScalar(face[3])
    let sheet = [[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([u, v]) => middle.clone().addScaledVector(one, u).addScaledVector(two, v))
    for (const other of faces) {
      if (other === face) continue
      const side = (point) => other[0] * point.x + other[1] * point.y + other[2] * point.z - other[3]
      sheet = sheet.flatMap((point, index) => {
        const next = sheet[(index + 1) % sheet.length]
        const [a, b] = [side(point), side(next)]
        const kept = a <= 1e-9 ? [point] : []
        if ((a < -1e-9 && b > 1e-9) || (a > 1e-9 && b < -1e-9)) kept.push(point.clone().lerp(next, a / (a - b)))
        return kept
      })
    }
    for (let corner = 1; corner < sheet.length - 1; corner++) {
      for (const point of [sheet[0], sheet[corner], sheet[corner + 1]]) {
        points.push(...point.toArray())
        normals.push(face[0], face[1], face[2])
      }
    }
  }
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  built.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
  return built
}
