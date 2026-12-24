// What the place kit works out without a browser: how a scan is stood upright and set down in
// the world, and whether a ride keeps inside the box it may move in. Plain JavaScript, with
// three.js for maths only, so the kit's tests load it in Node.
import * as THREE from "three"

// Which way is up in the file. Apps differ: SPZ is stored y up, as three.js is; a PLY straight
// from training is usually y down (OpenCV's camera axes), and some tools write z up.
// scripts/place-check.cjs makes a guess from the file itself.
export const UPRIGHT = { y: [0, 0, 0], "-y": [Math.PI, 0, 0], z: [-Math.PI / 2, 0, 0], "-z": [Math.PI / 2, 0, 0] }

const Y = new THREE.Vector3(0, 1, 0)
const upright = new THREE.Quaternion()
const turned = new THREE.Quaternion()
const euler = new THREE.Euler()

// A place's matrix: stood upright, scaled, turned about the vertical, its origin set at `at`.
export function scanMatrix({ at = [0, 0, 0], turn = 0, scale = 1, up = "y" } = {}, out = new THREE.Matrix4()) {
  if (!UPRIGHT[up]) throw new Error(`a place's up is one of ${Object.keys(UPRIGHT).join(", ")}, not ${up}`)
  upright.setFromEuler(euler.set(...UPRIGHT[up]))
  turned.setFromAxisAngle(Y, turn).multiply(upright)
  return out.compose(new THREE.Vector3(...at), turned, new THREE.Vector3(scale, scale, scale))
}

// A place's walk as a list of boxes. `walk` is one box, [[x, y, z], [x, y, z]], or a list of
// them: the street, the doorway, the room, so a rail through the door passes and one through the
// wall beside it does not.
export function walkBoxes({ walk } = {}) {
  if (!Array.isArray(walk) || !walk.length) return []
  return typeof walk[0]?.[0] === "number" ? [walk] : walk
}

// Whether a point is inside some box of some place's walk (world metres).
export function inWalk(point, places) {
  return places.some((place) => walkBoxes(place).some((box) => [0, 1, 2].every((axis) => point[axis] >= Math.min(box[0][axis], box[1][axis]) && point[axis] <= Math.max(box[0][axis], box[1][axis]))))
}
