// The light a product needs, made in code: a studio of soft boxes round the thing, a floor
// that bounces light back up and a backdrop, seen from where the product stands and blurred into
// an environment map. It is what puts the long bright bands down a can and the glints on a cap.
// It is built once, tinted from the theme's look, and given only to the product's own materials
// (finish.js, as their envMap): the world round it is lit exactly as before.
//
//   studioScene(tints) -> a THREE.Scene to capture (plain three.js, so the tests can look at it)
//   makeStudio(renderer, tints) -> the environment texture, through three's PMREMGenerator
//
// `tints`: { key, sky, bounce } as THREE.Color or "#rrggbb": the light of the soft boxes, the
// backdrop and the floor. The studio faces +z: the main soft box stands up and to the left of
// someone looking toward -z, a strip light behind the thing on the right draws its edge, a
// broad box above and a fill to the right keep the shadows open. A world that sets its product
// another way turns it (`STUDIO.turn` in the world file, radians about the vertical).
import * as THREE from "three"

// The boxes: where each stands (metres from the product), how large, and how bright against
// the key's colour (above 1 is brighter than white: the map keeps it).
export const BOXES = [
  { name: "key", at: [-5.5, 3.2, 4.5], size: [2.2, 9], power: 5.2 },
  { name: "rim", at: [5, 2.6, -5.5], size: [1.2, 8], power: 3.4 },
  { name: "top", at: [0, 8, 0.5], size: [6, 4], power: 1.6 },
  { name: "fill", at: [6, 2, 5], size: [5, 5], power: 0.9 },
]

const colour = (value) => (value?.isColor ? value.clone() : new THREE.Color(value || "#ffffff"))

export function studioScene({ key = "#ffffff", sky = "#d9dde0", bounce = "#9da3a6" } = {}) {
  const scene = new THREE.Scene()
  const top = colour(sky).multiplyScalar(0.55)
  const middle = colour(sky).multiplyScalar(0.85)
  const floor = colour(bounce).multiplyScalar(0.7)
  // The room: a ball seen from inside, its colour running from the floor through the backdrop
  // to a darker ceiling.
  const room = new THREE.SphereGeometry(12, 32, 16)
  const tint = new Float32Array(room.attributes.position.count * 3)
  const shade = new THREE.Color()
  for (let index = 0; index < room.attributes.position.count; index++) {
    const y = room.attributes.position.getY(index) / 12
    if (y < 0) shade.copy(middle).lerp(floor, THREE.MathUtils.smoothstep(-y, 0, 0.35))
    else shade.copy(middle).lerp(top, THREE.MathUtils.smoothstep(y, 0.1, 0.9))
    tint.set([shade.r, shade.g, shade.b], index * 3)
  }
  room.setAttribute("color", new THREE.BufferAttribute(tint, 3))
  scene.add(new THREE.Mesh(room, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })))
  const light = colour(key)
  for (const box of BOXES) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(box.size[0], box.size[1]), new THREE.MeshBasicMaterial({ color: light.clone().multiplyScalar(box.power), side: THREE.DoubleSide }))
    panel.position.set(...box.at)
    panel.lookAt(0, 0.8, 0)
    scene.add(panel)
  }
  return scene
}

// One studio a renderer, shared by everything that reflects it (the products, a set's props) and
// kept for as long as the renderer is.
const kept = new WeakMap()
export function sharedStudio(renderer, tints) {
  if (!kept.has(renderer)) kept.set(renderer, makeStudio(renderer, tints))
  return kept.get(renderer)
}

// The environment, ready for a material's envMap. Made once per page, and kept.
export function makeStudio(renderer, tints) {
  const scene = studioScene(tints)
  const generator = new THREE.PMREMGenerator(renderer)
  const target = generator.fromScene(scene, 0.03, 0.1, 40)
  generator.dispose()
  scene.traverse((object) => {
    object.geometry?.dispose()
    object.material?.dispose()
  })
  return target.texture
}
