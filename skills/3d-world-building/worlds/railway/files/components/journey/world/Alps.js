"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useRef, useState } from "react"
import * as THREE from "three"
import { getReady, getRide, stirShadows } from "../store"
import { CLIFFS } from "./cliffs"
import { createLand, drawLand } from "./land"
import { DECK, onLine, yaw } from "./line"
import { createGlass, createMaterial, inWorld } from "./style"
import { whole } from "./surfaces"
import { WIRE, wires } from "./track"
import { CARS, COACH, LOCO, PANTO, bogie, coach, locomotive, pantograph, standing } from "./train"
import { HAZE_CLOCK } from "./haze"
import { createVeil, installMist } from "./mist"
import { CHIMNEY, HOUSE } from "./halt"
import { needled } from "./needles"
import Smoke from "./Smoke"
import Wires from "./Wires"
import { SETTING, SUN_TURN, TERRAIN } from "./world"

// Made as the file is loaded, so that the stuffs they name are drawn with the world's.
CLIFFS.forEach(whole)
const WIRES = wires()
const PARTS = { loco: locomotive(), coach: coach(), driven: bogie({ wheel: 0.52, base: 2.5, driven: true }), carried: bogie({ wheel: 0.39, base: 1.9 }), up: pantograph(WIRE - 3.52), down: pantograph(0.62) }
for (const part of Object.values(PARTS)) (part.paint ? Object.values(part) : [part]).forEach(whole)

// Lacquer that keeps its colour: a flat side a car long throws the sun back whole, and is white
// while it does. This one gives back the sky as lacquer does, and only so much of the sun; and in
// the shade it is still red, by the light it throws on itself.
function lacquer() {
  const made = new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 0.35, clearcoatRoughness: 0.2 })
  made.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.03));\n  clearcoatSpecularDirect = min(clearcoatSpecularDirect, vec3(0.09));")
      .replace("#include <opaque_fragment>", "outgoingLight += diffuseColor.rgb * 0.09;\n#include <opaque_fragment>")
  }
  made.customProgramCacheKey = () => "lacquer"
  return inWorld(made)
}

// Metal and the rest of a car: its rims would flash as one when the sun is right.
function fittings() {
  const made = createMaterial("matte", {})
  const { onBeforeCompile: own, customProgramCacheKey: key } = made
  made.onBeforeCompile = (shader, gl) => {
    own.call(made, shader, gl)
    shader.fragmentShader = shader.fragmentShader.replace("#include <aomap_fragment>", "#include <aomap_fragment>\n  reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.45));")
  }
  made.customProgramCacheKey = () => `${key.call(made)}-fittings`
  return made
}
const [chimneyX, chimneyY, chimneyZ] = CHIMNEY
const SMOKE = new THREE.Vector3(chimneyX, chimneyY + DECK, chimneyZ).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw(HOUSE.s)).add(new THREE.Vector3(...onLine(HOUSE.s, HOUSE.off))).toArray()

// The way to the sun, as Scene.js works it out.
const SUNWARD = new THREE.Vector3(-0.5, SETTING.sunY * 1.6 + 0.03, 0.62).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), SUN_TURN)

function set(car, s, pivots) {
  const { x, z, turn } = standing(s, pivots)
  car.position.set(x, 0, z)
  car.rotation.y = turn
  // Each bogie turns under it to follow the rails.
  car.children.forEach((child) => {
    if (child.userData.pivot) child.rotation.y = yaw(s + child.userData.pivot) - turn
  })
}

// As a page opens on it the train runs in by itself: `arrives` metres, fast at first and then
// slower, and at once if the visitor has already scrolled on.
function useArrival() {
  const left = useRef(null)
  useFrame((_, delta) => {
    const ride = getRide()
    left.current ??= ride.target < 0.5 && !ride.still ? ride.journey?.arrives ?? 0 : 0
    if (!left.current || !getReady()) return
    left.current *= Math.exp(-Math.min(delta, 0.1) / (ride.target > 0.6 ? 0.4 : 2.4))
    if (left.current < 0.02 || ride.still) left.current = 0
  }, -5)
  return left
}

function Train({ materials, arrival }) {
  const cars = useRef([])
  const was = useRef(null)
  useFrame(() => {
    const ride = getRide()
    const nose = (ride.journey?.nose?.(ride.t) ?? 300) - (arrival.current ?? 0)
    if (nose === was.current) return
    was.current = nose
    CARS.forEach((back, index) => cars.current[index] && set(cars.current[index], nose - back, index ? COACH.pivots : LOCO.pivots))
    stirShadows()
  }, -4)
  return CARS.map((_, index) => {
    const [kind, ride, pivots] = index ? ["coach", "carried", COACH.pivots] : ["loco", "driven", LOCO.pivots]
    return (
      <group key={index} ref={(car) => { cars.current[index] = car }}>
        <mesh geometry={PARTS[kind].paint} material={materials.paint} castShadow receiveShadow />
        <mesh geometry={PARTS[kind].works} material={materials.works} castShadow receiveShadow />
        <mesh geometry={PARTS[kind].glass} material={materials.glass} renderOrder={2} />
        {[pivots, -pivots].map((pivot) => <mesh key={pivot} geometry={PARTS[ride]} material={materials.works} position={[pivot, 0, 0]} userData={{ pivot }} castShadow receiveShadow />)}
        {index === 0 && (
          <>
            <mesh geometry={PARTS.up} material={materials.works} position={[-PANTO, 3.5, 0]} castShadow />
            <mesh geometry={PARTS.down} material={materials.works} position={[PANTO, 3.5, 0]} castShadow />
          </>
        )}
      </group>
    )
  })
}

export default function Alps({ lite }) {
  const { gl, scene } = useThree()
  const [made, setMade] = useState(null)
  const arrival = useArrival()
  // In an effect and not in a memo, which strict mode makes twice (Scene.js does the same).
  useLayoutEffect(() => {
    installMist(lite)
    const picture = drawLand(gl, SUNWARD, lite ? 1024 : 2048)
    const next = {
      picture,
      land: createLand(picture.texture, SUNWARD),
      veil: createVeil(),
      paint: lacquer(),
      works: fittings(),
      glass: createGlass({ color: "#cfe0dc", lite: true, rough: 0.03 }),
    }
    scene.traverse((mesh) => {
      if (mesh.geometry?.userData.needles) needled(mesh.material, mesh.geometry.userData.needles)
      if (mesh.geometry !== TERRAIN.geometry) return
      mesh.material = next.land
      mesh.castShadow = true
    })
    setMade(next)
    return () => Object.values(next).forEach((thing) => thing.dispose())
  }, [gl, scene, lite])
  const sun = useRef(null)
  const wide = useRef(0)
  useFrame(() => {
    const ride = getRide()
    // How far the sun's shadows reach: a page says so for its wide views. (The scene goes by how
    // high the eye is, and here one stands low and looks far.)
    sun.current ??= scene.getObjectByProperty("isDirectionalLight", true)
    const reach = ride.journey?.shadows?.(ride.t)
    if (sun.current && reach) {
      const eye = sun.current.shadow.camera
      ;[eye.left, eye.right, eye.top, eye.bottom] = [-reach, reach, reach, -reach]
      eye.updateProjectionMatrix()
      if (Math.abs(reach - wide.current) > 0.02 * reach) {
        wide.current = reach
        stirShadows()
      }
    }
    const [mouth, gorge] = ride.journey?.mist?.(ride.t) ?? [1, 1]
    // It lies thickest at the tunnel while the train is still to come out of it.
    HAZE_CLOCK.value[1] = mouth * (1 + Math.min(1, (arrival.current ?? 0) / 60))
    HAZE_CLOCK.value[2] = gorge
  }, -4)
  return made && (
    <>
      <mesh material={made.veil} frustumCulled={false} renderOrder={-1}>
        <sphereGeometry args={[1, 48, 24]} />
      </mesh>
      <Wires lines={WIRES} />
      {CLIFFS.map((geometry, index) => <mesh key={index} geometry={geometry} material={made.land} castShadow receiveShadow />)}
      <Smoke at={SMOKE} />
      <Train materials={made} arrival={arrival} />
    </>
  )
}
