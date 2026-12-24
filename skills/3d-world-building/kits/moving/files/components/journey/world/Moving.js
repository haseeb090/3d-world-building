"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import { getRide, holdAsset } from "../store"
import { THEME } from "../theme"
import { makeText } from "./Assets"
import { clockTurn, partMatrix } from "./moves"
import { compileAhead } from "./Picture"
import { poseTrack } from "./pose"
import { createGlass, createMaterial } from "./style"
import { whole } from "./surfaces"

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
//     finish: { clearcoat, transparent, opacity, ... },
//                              how it takes the light, where what its geometry is made of
//                              (build.js `is`, `rough`, `metal`) does not say it all: lacquer
//     glass: { color, thick, bend, rough, split, coat },
//                              it is glass, and bends what is seen through it (style.js
//                              createGlass)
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

export default function Moving({ world, lite }) {
  const parts = world.MOVING || NONE
  const { gl, camera, scene } = useThree()
  const meshes = useRef([])
  const style = THEME.style || "matte"

  // One material for each finish, all made at the start (their shaders compile under the loader).
  const materials = useMemo(() => {
    const made = new Map()
    return parts.map((part) => {
      whole(part.geometry)
      const key = JSON.stringify([part.finish, part.glass])
      if (!made.has(key)) {
        const finish = { ...(part.finish || {}) }
        if (style === "toon") for (const name of ["metalness", "roughness", "clearcoat", "envMapIntensity"]) delete finish[name]
        made.set(key, part.glass ? createGlass({ ...part.glass, lite }) : createMaterial(style, finish))
      }
      return made.get(key)
    })
  }, [parts, style, lite])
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
            return compileAhead(gl, label, camera, scene).then(() => live && meshes.current[index]?.add(label))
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
