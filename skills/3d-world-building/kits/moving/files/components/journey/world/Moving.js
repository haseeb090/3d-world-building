"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { getRide, holdAsset } from "../store"
import { THEME } from "../theme"
import { makeText } from "./Assets"
import { clockTurn, partMatrix } from "./moves"
import { poseTrack } from "./pose"
import { createMaterial } from "./style"

// The parts of a world that move: a lid on its hinge, a drawer, a wheel, the layers of a thing
// that comes apart. The world file lists them as MOVING; everything else stays in BUILT, one
// geometry that never moves. Each part is one draw call, so list only what moves.
//
//   MOVING = [{
//     id: "lid",               what a journey's `poses` call it
//     geometry,                from the builder, as the rest of the world is (build.js)
//     at: [x, y, z], turn,     where its origin is put in the world (turn: radians about the
//                              vertical, or [x, y, z]); both default to none
//     pivot: [x, y, z],        the point of its own geometry it turns about (its hinge, its
//                              arbor), where that is not its origin
//     set: "watch",            a set it comes apart with: poses.<set> gives { apart: 0..1 }
//     away: [x, y, z],         where it goes when its set is all the way apart, in metres, in
//                              its own frame (so a set tilted with its parts comes apart along
//                              its own axis)
//     finish: { metalness, roughness, transparent, opacity, envMapIntensity },
//                              how it takes the light, where the world's matte is not it:
//                              brass, steel, enamel, glass. A part with a finish reflects a
//                              room made from the theme's light and the world's LAMPS
//                              (below), so polished metal catches the lamp.
//     rate: 1,                 swings a second, for a part moved by the clock (pose `swing`,
//                              `tick`: moves.js)
//     shadow: true,            casts and takes shadows; false for glass and for what is never
//                              seen to cast
//     text: [{ text, at, turn, width, color, font }],
//                              words on the part, in its own coordinates, moving with it
//                              (world/Assets.js, makeText)
//   }]
//
// The journey says what each does along the ride (`poses`, and moves.js to write them). With
// no track a part stands as the world put it. Its pose is measured from there: `at` how far it
// has moved, `turn` how far it has turned, `scale`; `swing` and `tick` for what the clock moves.
//
// Light: every part is shaded with the world's own material (style.js), so it sits in the same
// light. A part that is moved by the clock (`swing`, `tick`) has the shadows worked out again
// on every picture while it moves: give it `shadow: false` where its shadow is not seen.
const REST = { at: [0, 0, 0], turn: [0, 0, 0], scale: 1, swing: 0, tick: 0 }
const NONE = []

export default function Moving({ world, setting }) {
  const parts = world.MOVING || NONE
  const { gl, camera, scene } = useThree()
  const meshes = useRef([])
  const style = THEME.style || "matte"

  // A small room for metal to reflect: the theme's sky and ground, a bright patch where the sun
  // stands and one where each of the world's lamps stands. Made once, before the first picture.
  const room = useMemo(() => (parts.some((part) => part.finish) && style !== "toon" ? reflections(gl, world, setting) : null), [gl, parts, world, setting, style])
  useEffect(() => () => room?.dispose(), [room])

  // One material for each finish, all made at the start (their shaders compile under the loader).
  const materials = useMemo(() => {
    const made = new Map()
    return parts.map((part) => {
      const key = JSON.stringify(part.finish || {})
      if (!made.has(key)) {
        const finish = { ...(part.finish || {}) }
        if (style === "toon") {
          delete finish.metalness
          delete finish.roughness
          delete finish.envMapIntensity
        } else if (room && part.finish) finish.envMap = room.texture
        made.set(key, createMaterial(style, finish))
      }
      return made.get(key)
    })
  }, [parts, style, room])
  useEffect(() => () => new Set(materials).forEach((material) => material.dispose()), [materials])

  // Words on parts: drawn once the page's fonts are in, compiled, then hung on their part.
  useEffect(() => {
    let live = true
    const made = []
    parts.forEach((part, index) => {
      for (const words of part.text || NONE) {
        const release = holdAsset()
        makeText(words)
          .then((label) => {
            made.push(label)
            label.position.set(...(words.at || [0, 0, 0]))
            const [x, y, z] = Array.isArray(words.turn) ? words.turn : [0, words.turn || 0, 0]
            label.rotation.set(x, y, z, "YXZ")
            return Promise.resolve(gl.compileAsync?.(label, camera, scene)).catch(() => {}).then(() => live && meshes.current[index]?.add(label))
          })
          .catch((error) => console.warn(`the words on ${part.id} were left out: ${error?.message || error}`))
          .finally(release)
      }
    })
    return () => {
      live = false
      for (const label of made) {
        label.removeFromParent()
        label.geometry.dispose()
        label.material.map?.dispose()
        label.material.dispose()
      }
    }
  }, [parts, gl, camera, scene])

  // Each journey's tracks, made ready once (WeakMap: a page left behind takes its tracks with it).
  const tracks = useMemo(() => new WeakMap(), [])
  const poses = useMemo(() => parts.map(() => ({})), [parts])
  const sets = useMemo(() => ({ apart: {}, read: {} }), [])

  // After the scene's own work (-5) and before the picture: every part to its pose.
  useFrame((state) => {
    const ride = getRide()
    const journey = ride.journey
    if (!journey || journey.film || !parts.length) return
    let ready = tracks.get(journey)
    if (!ready) {
      const given = journey.poses || {}
      ready = {
        own: parts.map((part) => poseTrack(given[part.id], REST)),
        sets: Object.fromEntries(Object.entries(given).filter(([name]) => parts.some((part) => part.set === name)).map(([name, stops]) => [name, poseTrack(stops, { apart: 0 })])),
      }
      tracks.set(journey, ready)
    }
    for (const name in sets.apart) sets.apart[name] = 0
    for (const name in ready.sets) sets.apart[name] = ready.sets[name](ride.t, (sets.read[name] ||= {})).apart
    const seconds = state.clock.elapsedTime
    let clockShadows = false
    parts.forEach((part, index) => {
      const mesh = meshes.current[index]
      if (!mesh) return
      const pose = ready.own[index](ride.t, poses[index])
      const extra = clockTurn(pose, part.rate, seconds)
      if (extra && (pose.swing || pose.tick) && part.shadow !== false) clockShadows = true
      partMatrix(part, pose, (part.set && sets.apart[part.set]) || 0, extra, mesh.matrix)
      mesh.matrixWorldNeedsUpdate = true
    })
    // Moved by the clock and not by the ride: the scene would not know to redo the shadows.
    if (clockShadows && !ride.still && state.gl.shadowMap.enabled) state.gl.shadowMap.needsUpdate = true
  }, -4)

  return parts.map((part, index) => (
    <mesh
      key={part.id}
      ref={(mesh) => (meshes.current[index] = mesh)}
      geometry={part.geometry}
      material={materials[index]}
      matrixAutoUpdate={false}
      castShadow={part.shadow !== false}
      receiveShadow={part.shadow !== false}
      renderOrder={part.finish?.transparent ? 1 : 0}
    />
  ))
}

// The room metal reflects, as a prefiltered environment (three.js's PMREMGenerator): a sphere
// coloured from the theme's first light (ground, haze, sky), with a bright patch toward the sun
// and toward each of the world's LAMPS, seen from the middle of the moving parts.
function reflections(gl, world, setting) {
  const look = THEME.light[0][1]
  const room = new THREE.Scene()
  const sphere = new THREE.SphereGeometry(50, 32, 16)
  const colours = []
  const tone = new THREE.Color()
  // A little of the key light in the haze and the sky, so a metal turned away from every lamp
  // still shows its form.
  const ground = new THREE.Color(look.bounce)
  const haze = new THREE.Color(look.fog).lerp(new THREE.Color(look.key), 0.15)
  const sky = new THREE.Color(look.skyTop).lerp(new THREE.Color(look.key), 0.12)
  const points = sphere.attributes.position
  for (let index = 0; index < points.count; index++) {
    const up = points.getY(index) / 50
    tone.copy(up < 0 ? ground : haze).lerp(up < 0 ? haze : sky, up < 0 ? 1 + up : up)
    colours.push(tone.r, tone.g, tone.b)
  }
  sphere.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3))
  const walls = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })
  room.add(new THREE.Mesh(sphere, walls))
  // Where the parts are, roughly: what the lamps are seen from.
  const middle = new THREE.Vector3()
  const parts = world.MOVING || []
  parts.forEach((part) => middle.add(new THREE.Vector3(...(part.at || [0, 0, 0]))))
  if (parts.length) middle.divideScalar(parts.length)
  const panel = new THREE.PlaneGeometry(1, 1)
  const made = [sphere, walls, panel]
  const patch = (direction, colour, strength, size) => {
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(strength), side: THREE.DoubleSide })
    made.push(material)
    const mesh = new THREE.Mesh(panel, material)
    mesh.position.copy(direction.normalize().multiplyScalar(30))
    mesh.lookAt(0, 0, 0)
    mesh.scale.setScalar(size)
    room.add(mesh)
  }
  const sunY = setting?.sunY ?? look.sunY ?? 0.5
  patch(new THREE.Vector3(-0.5, sunY * 1.6 + 0.03, 0.62), look.key, 2 * (look.light ?? 1), 14)
  for (const lamp of world.LAMPS || []) {
    const toward = new THREE.Vector3(...lamp.at).sub(middle)
    if (toward.lengthSq() > 1e-6) patch(toward, lamp.color || "#ffffff", 3, 7)
  }
  const generator = new THREE.PMREMGenerator(gl)
  const target = generator.fromScene(room, 0.02)
  generator.dispose()
  made.forEach((thing) => thing.dispose())
  return target
}
