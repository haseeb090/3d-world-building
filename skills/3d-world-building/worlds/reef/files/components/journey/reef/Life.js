"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { anemone, made as grown } from "../world/coral.js"
import { createGlass, createMaterial } from "../world/style"
import { ANEMONES, BEFORE_BELL, BELL, BUILT, PANES } from "../world/world"
import { createDwellers, createSchool } from "./fish"
import { createTurtle, swimTurtle } from "./turtle"

// What lives in the water, and the light a diver carries: water takes the red out of daylight
// within a few metres, and a warm lamp beside the camera puts it back on what is close.
const FLASH = new THREE.Color("#ffe0b4")
const POWER = 27
const right = new THREE.Vector3()
const NEAR_BELL = 18 // metres from which its ports have their glass
const BELL_SEEN = 40 // and from which it is drawn at all: it is a good third of all that is built
const AMONG = 6.2 // metres from the school's middle within which its fish are drawn in full
const START = 0.7 // seconds: the moment all flanks flash, and the only one there is with reduced motion

// The anemones: every arm goes its own way, and all of them lean with the swell.
function createAnemones(seconds) {
  const shape = anemone()
  const geometry = grown(shape, { rough: 0.5, through: 0.5 })
  geometry.setAttribute("aArm", new THREE.Float32BufferAttribute(shape.arms, 2))
  const material = createMaterial("matte", { side: THREE.DoubleSide })
  const { onBeforeCompile: made, customProgramCacheKey: key } = material
  material.onBeforeCompile = (shader, gl) => {
    made(shader, gl)
    shader.uniforms.uTide = seconds
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec2 aArm; // how far along its arm, and an arm's own number\nuniform float uTide;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        float own = aArm.y * 40.0, out1 = aArm.x * aArm.x;
        transformed += out1 * vec3(0.05 * sin(uTide * 0.9 + own) + 0.045 * sin(uTide * 0.55 + modelMatrix[3].x), 0.022 * sin(uTide * 1.2 + own * 1.7), 0.05 * cos(uTide * 0.8 + own * 1.3 + aArm.x * 2.0));`)
  }
  material.customProgramCacheKey = () => `${key()}-anemone`
  return ANEMONES.map(({ at, turn, scale }) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.fromArray(at)
    mesh.rotation.set(...(Array.isArray(turn) ? turn : [0, turn, 0]))
    mesh.scale.setScalar(scale)
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  })
}

// `turtle`: where it swims, on this page: the middle of its round, and how wide and deep that is.
export default function Life({ look, lite, turtle }) {
  const lamp = useRef()
  const { light, parts, swimmer, panes, school } = useMemo(() => {
    const light = { uSeconds: { value: 0 }, uKey: { value: new THREE.Color() }, uFlashAt: { value: new THREE.Vector3() }, uFlash: { value: FLASH.clone().multiplyScalar(POWER) } }
    const swimmer = createTurtle(light.uSeconds)
    const { geometry, ...glass } = PANES
    const panes = new THREE.Mesh(geometry, createGlass({ ...glass, lite }))
    const school = createSchool({ count: lite ? 480 : 900, middle: [0, 0.2, -12], light })
    return {
      light,
      swimmer,
      panes,
      school,
      parts: [
        swimmer,
        panes,
        ...createAnemones(light.uSeconds),
        createDwellers("clown", ANEMONES.map(({ at }) => [at[0], at[1] + 0.38, at[2] + 0.1, 2, 0.17]), { long: 0.12, pace: 0.6, light, seed: 5 }),
        school,
        createDwellers("flame", [[-2.7, 2.2, 1.6, 34, 1], [2.9, 1.9, -1.2, 26, 1], [-3.2, 1.7, -4.4, 24, 1.1]], { long: 0.1, light, seed: 1 }),
        createDwellers("flame", [[BELL[0] - 0.2, BELL[1] + 1.5, BELL[2] + 0.6, 40, 2]], { long: 0.11, light, seed: 4 }),
        createDwellers("tang", [[1.5, 1.0, 1.7, 2, 0.6], [-1.6, 1.5, -1.6, 3, 0.8]], { long: 0.24, pace: 0.4, light, seed: 2 }),
        createDwellers("gold", [[-1.35, 1.05, 2.6, 2, 0.45], [2.1, 1.6, -0.6, 2, 0.6]], { long: 0.17, pace: 0.45, light, seed: 3 }),
      ],
    }
  }, [lite])
  useEffect(() => () => parts.forEach(({ geometry, bodies = [geometry], material }) => [...bodies, material].forEach((thing) => thing.dispose())), [parts])

  useFrame(({ camera, clock }) => {
    light.uSeconds.value = clock.elapsedTime + START
    swimTurtle(swimmer, turtle, light.uSeconds.value, camera.position)
    const far = camera.position.distanceTo(school.geometry.boundingSphere.center)
    school.geometry = school.bodies[Number(far > AMONG)]
    // The plain bodies are rounder, and so brighter: the full ones flatten only as one swims in.
    school.material.uniforms.uRound.value = 1 + 3 * THREE.MathUtils.smoothstep(far, 1.6, AMONG)
    panes.visible = camera.position.z - BELL[2] < NEAR_BELL
    BUILT.setDrawRange(0, camera.position.z - BELL[2] < BELL_SEEN ? Infinity : BEFORE_BELL)
    light.uKey.value.copy(look.current.key).multiplyScalar(look.current.light * 2.7)
    right.setFromMatrixColumn(camera.matrixWorld, 0)
    lamp.current.position.copy(camera.position).addScaledVector(right, -0.6)
    lamp.current.position.y += 0.9
    light.uFlashAt.value.copy(lamp.current.position)
  })

  return (
    <>
      <pointLight ref={lamp} color={FLASH} intensity={POWER} distance={16} decay={1.3} />
      {parts.map((mesh, index) => <primitive key={index} object={mesh} />)}
    </>
  )
}
