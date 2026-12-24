import * as THREE from "three"

// Upright, to size, and standing on `at`: returns what to add to the world.
export function place(object, { at = [0, 0, 0], turn = 0, height, scale, up = "y", image }) {
  let placed = object
  if (!image) {
    if (up === "z") object.rotation.x = -Math.PI / 2
    object.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(object)
    const tall = box.max.y - box.min.y || 1
    // The middle of its foot comes to the origin; then it is scaled, turned and set down.
    object.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2)
    const sized = new THREE.Group().add(object)
    sized.scale.setScalar(height ? height / tall : scale || 1)
    placed = new THREE.Group().add(sized)
  }
  placed.position.set(...at)
  // About the vertical last, as the builder and a pose turn things: a picture laid flat and then
  // turned on the table stays flat.
  if (Array.isArray(turn)) placed.rotation.set(...turn, "YXZ")
  else placed.rotation.y = turn
  return placed
}
