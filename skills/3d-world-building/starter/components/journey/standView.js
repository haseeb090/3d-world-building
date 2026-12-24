import * as THREE from "three"

const point = new THREE.Vector3()
const FILL = 0.94 // how much of its box the thing takes
const LENS = [Math.tan((24 * Math.PI) / 360), Math.tan((70 * Math.PI) / 360)] // the lens stays between 24 and 70 degrees

// A journey is composed for a window like a laptop's. A squarer one (a tablet held sideways) is given
// a wider lens, so that what stands from side to side in the view still does, with more above and
// below it. How much wider: 1 is not at all.
const COMPOSED = 1.7
export const widen = (width, height) => (width > height ? Math.max(1, (COMPOSED * height) / width) : 1)

// Turn the camera, without rolling it, so that a point of the world lands at (nx, ny) of the view,
// each from -1 to 1. `tanHalf` is the tangent of half the vertical field of view.
function aim(camera, x, y, z, nx, ny, tanHalf) {
  const vx = nx * tanHalf * camera.aspect
  const vy = ny * tanHalf
  const wx = x - camera.position.x
  const wy = y - camera.position.y
  const wz = z - camera.position.z
  const rise = (wy / Math.hypot(wx, wy, wz)) * Math.hypot(vx, vy, 1)
  const pitch = Math.atan2(1, vy) - Math.acos(THREE.MathUtils.clamp(rise / Math.hypot(vy, 1), -1, 1))
  const ahead = vy * Math.sin(pitch) - Math.cos(pitch)
  camera.rotation.set(pitch, Math.atan2(wx, wz) - Math.atan2(vx, ahead), 0, "YXZ")
  camera.updateMatrixWorld()
}

// How high a point of the world stands in the view, -1 to 1.
function heightOf(camera, x, y, z, tanHalf) {
  point.set(x, y, z).applyMatrix4(camera.matrixWorldInverse)
  return point.y / -point.z / tanHalf
}

// Turn the camera and choose its lens so that a thing standing in the world (`stand`: where its
// foot is, on the ground or on a table, how tall and how wide it is) fills a box on the page (`box`, in px: left, top, right,
// bottom): centred in it, as tall as the box unless the box is too narrow for that. The camera
// stays where it is. Returns the field of view, in degrees, that does it.
export function frameStand(camera, stand, box, width, height) {
  const [left, top, right, bottom] = box
  const [x, y, z] = stand.foot
  const tall = Math.min(bottom - top, ((right - left) * stand.height) / stand.width) * FILL
  const want = (2 * tall) / height
  const centre = 1 - (top + bottom) / height
  const nx = (left + right) / width - 1
  let tanHalf = Math.tan((camera.fov * Math.PI) / 360)
  let ny = centre
  // The lens sets the size and the turn sets the place, and each shifts the other a little: a
  // few rounds settle both to well under a pixel.
  for (let round = 0; round < 5; round++) {
    aim(camera, x, y + stand.height / 2, z, nx, ny, tanHalf)
    const foot = heightOf(camera, x, y, z, tanHalf)
    const head = heightOf(camera, x, y + stand.height, z, tanHalf)
    const next = THREE.MathUtils.clamp((tanHalf * (head - foot)) / want, LENS[0], LENS[1])
    ny += centre - ((head + foot) / 2) * (tanHalf / next)
    tanHalf = next
  }
  aim(camera, x, y + stand.height / 2, z, nx, ny, tanHalf)
  return (Math.atan(tanHalf) * 360) / Math.PI
}
