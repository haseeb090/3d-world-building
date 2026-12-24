"use client"

// The tumbler with its leaves, and the pot behind it: the shapes optics.js follows the light through,
// put in the scene and told, on every picture, how far the tea has come.
import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { bounceHead, bounceUniforms } from "../world/bounce"
import { MIRROR } from "../world/mirror"
import { buildAhead } from "../world/once"
import { POT, TUMBLER } from "../world/world"
import { VERTEX, cone, egg, fragment, radiusAt } from "./optics"
import { FULL, LEAVES, placeLeaves, settledLeaves } from "./leaves"
import { LIGHT } from "./light"
import { makeVeils } from "./veils"

const { smoothstep, lerp: mix } = THREE.MathUtils
const { radius: R, tall: TALL } = TUMBLER
const FLOOR = 0.115
const WALL = 0.042
const INNER = cone(R - WALL - 0.03, 0.036)
const AWAY = new THREE.Vector3(1.45, 0.2, 1.25)
const INSIDE = radiusAt(INNER, 0.42) // the radius the veils and the leaves are measured by
const LEVEL = FLOOR + FULL * INSIDE
// How high the tea stands in the glass, from its foot, when it is so full.
export const levelAt = (water) => FLOOR + (LEVEL - FLOOR) * water
const [MID, HIGH] = [(POT.lip + 0.035) / 2, (POT.lip - 0.035) / 2 / Math.sqrt(1 - (POT.mouth / POT.radius) ** 2)]
// `card`: the light stood behind it (optics.js). A glass of tea is a lens: the card is far enough off for
// the sides to look past it, and go dark.
const SHAPES = {
  tumbler: { outer: cone(R - 0.036, 0.036), inner: INNER, span: [0, FLOOR, LEVEL, TALL], round: [0.055, 0.07, 0.021], at: TUMBLER.at, card: [2.1, 0.34, 0.62, 1.5] },
  pot: { brewed: { value: 1 }, outer: egg(POT.radius, MID, HIGH), inner: egg(POT.radius - 0.026, MID, HIGH - 0.026), span: [0.035, 0.055, POT.level, POT.lip], round: [0.03, 0.03, 0.013], at: POT.at, card: [2.6, 0.30, 0.62, 1.12] },
}

function make(shape, { turns, looks }) {
  const { outer, inner, span, round, at, card, brewed = LIGHT.uBrewed } = shape
  const uniforms = {
    ...LIGHT, uBrewed: brewed, uVeils: { value: null },
    uOuter: { value: new THREE.Vector3(...outer) }, uInner: { value: new THREE.Vector3(...inner) }, uSpan: { value: new THREE.Vector4(...span) }, uRound: { value: new THREE.Vector3(...round) },
    uStands: { value: new THREE.Vector3(...at) }, uCard: { value: new THREE.Vector4(...card) },
    uEven: { value: 1 }, uStir: { value: new THREE.Vector2() }, uLooks: { value: looks }, uFull: { value: span[2] }, uInside: { value: INSIDE },
    uLeaf: { value: Array.from({ length: LEAVES * 4 }, () => new THREE.Vector4()) },
  }
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: VERTEX, fragmentShader: "void main() {}",
    transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  })
  // Written when it is first drawn: by then the world's softboxes stand.
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, bounceUniforms())
    shader.fragmentShader = fragment({ leaves: LEAVES, turns, looks, head: `#define PI 3.14159265\n${bounceHead()}` })
  }
  material.customProgramCacheKey = () => `tea-glass-${turns}-${looks}`
  // What is drawn is only where to look: a closed shape just as the glass is outside.
  const [foot, , , lip] = span
  const side = Array.from({ length: 33 }, (_, i) => foot + ((lip - foot) * i) / 32).map((y) => new THREE.Vector2(radiusAt(outer, y), y))
  const geometry = new THREE.LatheGeometry([new THREE.Vector2(0, foot), ...side, new THREE.Vector2(0, lip)], 160)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(...at)
  mesh.renderOrder = 3
  // In the water it is seen dim and small: half the rays do.
  mesh.onBeforeRender = () => { uniforms.uLooks.value = MIRROR.drawing ? Math.min(2, looks) : looks }
  return { mesh, uniforms, numbers: new Float32Array(LEAVES * 16) }
}

export default function Glass({ state, lite }) {
  const made = useMemo(() => ({
    tumbler: make(SHAPES.tumbler, { turns: lite ? 7 : 9, looks: lite ? 1 : 4 }),
    pot: make(SHAPES.pot, { turns: 7, looks: lite ? 1 : 4 }),
    veils: makeVeils({ radius: INSIDE, floor: FLOOR, lite }),
  }), [lite])
  useEffect(() => () => {
    for (const { mesh } of [made.tumbler, made.pot]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    made.veils.dispose()
  }, [made])
  useEffect(() => buildAhead(made.veils.passes), [made])
  useFrame(({ gl }) => {
    const { uniforms, numbers } = made.tumbler
    const { water, steep, stir, turned, seconds } = state
    uniforms.uSpan.value.z = levelAt(water)
    // It goes off the table toward the visitor, a little lifted, past the corner of the picture.
    const { position } = made.tumbler.mesh
    position.set(...TUMBLER.at).addScaledVector(AWAY, state.away)
    uniforms.uStands.value.copy(position)
    LIGHT.uAway.value.set(AWAY.x, AWAY.z).multiplyScalar(state.away)
    // The veils run while the pour is watched, and for a minute; meanwhile what they leave evens out.
    if (state.run > 0.01 || state.still) made.veils.run(gl, Math.min(60, state.played), state.still)
    uniforms.uVeils.value = made.veils.texture
    uniforms.uEven.value = mix(1, 0.92 * smoothstep(steep, 0.36, 1), state.run)
    uniforms.uStir.value.set(stir, seconds % 1000)
    placeLeaves(numbers, { radius: INSIDE, floor: FLOOR, water, open: state.open, turned, stir, seconds })
    uniforms.uLeaf.value.forEach((four, i) => four.fromArray(numbers, i * 4))
    settledLeaves(numbers, { radius: POT.radius - 0.05, floor: 0.055, seconds })
    made.pot.uniforms.uLeaf.value.forEach((four, i) => four.fromArray(numbers, i * 4))
  }, -1)
  return (
    <>
      <primitive object={made.pot.mesh} />
      <primitive object={made.tumbler.mesh} />
    </>
  )
}
