import * as THREE from "three"
import { LOOK_COLOURS, LOOK_NUMBERS, lookAt } from "../light"

// A look resolved for this frame: every colour as a THREE.Color in the working space.
export function createLook() {
  const look = {}
  LOOK_COLOURS.forEach((key) => { look[key] = new THREE.Color() })
  LOOK_NUMBERS.forEach((key) => { look[key] = 0 })
  return look
}

const scratch = new THREE.Color()

export function resolveLook(look, paletteId, u) {
  const { from, to, mix } = lookAt(paletteId, u)
  LOOK_COLOURS.forEach((key) => { look[key].set(from[key]).lerp(scratch.set(to[key]), mix) })
  LOOK_NUMBERS.forEach((key) => { look[key] = from[key] + (to[key] - from[key]) * mix })
  return look
}
