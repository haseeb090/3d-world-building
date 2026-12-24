"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import * as THREE from "three"
import { ramp } from "../journeys/rig"
import { getJourney, getRide } from "../store"
import Flock from "./Flock"
import { buildAhead } from "./once"
import { PICTURE } from "./Picture"
import Puffs from "./Puffs"
import { LIGHT, openAt } from "./bay"
import { FLEET } from "./fleet"
import { PAINT } from "./gear"
import { LEVEL, hullMarks, tideMarks } from "./marks"
import { createSea, swellAt } from "./sea"
import { SECONDS, createMaterial } from "./style"
import { whole } from "./surfaces"
import { TIDE, bedOf, levelAt, lies, slack } from "./tide"
import { BUILT, SCATTER, SHORE, SUNK, TERRAIN } from "./world"

// What the harbour's pages bring into the scene that a world file cannot say: water that rises, the
// boats that rise on it and the ropes that hold them, the lighthouse's beam, gulls, spray and
// smoke. A journey says when:
//   tide   [[moment, 0 low water to 1 high], ...]
//   lamp   [[moment, how far the light is lit], ...]
const SEA = {
  x: [[-1500, 110], [-140, 9], [-44, 2.6], [-8, 1.7], [22, 2.4]],
  z: [[-1900, 120], [-230, 10], [-112, 2.4], [-64, 2], [12, 2.2], [60, 7], [300, 60]],
}

// Ropes, all in one mesh: each a long flat curve from point to point (tide.js `slack`).
const [ALONG, ROUND] = [22, 6]
function createRopes(count, thick) {
  const geometry = new THREE.BufferGeometry()
  const each = (ALONG + 1) * ROUND
  const [places, facing] = [new Float32Array(count * each * 3), new Float32Array(count * each * 3)]
  const corners = []
  for (let rope = 0; rope < count; rope++) for (let step = 0; step < ALONG; step++) for (let side = 0; side < ROUND; side++) {
    const [a, c] = [rope * each + step * ROUND + side, rope * each + step * ROUND + ((side + 1) % ROUND)]
    corners.push(a, c, a + ROUND, c, c + ROUND, a + ROUND)
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(places, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute("normal", new THREE.BufferAttribute(facing, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * each * 3), 3))
  const colour = new THREE.Color(PAINT.manila)
  for (let index = 0; index < count * each; index++) colour.toArray(geometry.attributes.color.array, index * 3)
  geometry.setIndex(corners)
  const [way, over, up, at] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  return {
    geometry,
    hang(rope, from, to, long) {
      const fall = slack(long, from.distanceTo(to))
      for (let step = 0; step <= ALONG; step++) {
        const u = step / ALONG
        at.lerpVectors(from, to, u)
        at.y -= 4 * fall * u * (1 - u)
        way.subVectors(to, from)
        way.y -= 4 * fall * (1 - 2 * u)
        over.set(-way.z, 0, way.x).normalize()
        up.crossVectors(over, way).normalize()
        for (let side = 0; side < ROUND; side++) {
          const a = (side / ROUND) * Math.PI * 2
          const index = (rope * each + step * ROUND + side) * 3
          for (let axis = 0; axis < 3; axis++) {
            const out = over.getComponent(axis) * Math.cos(a) + up.getComponent(axis) * Math.sin(a)
            facing[index + axis] = out
            places[index + axis] = at.getComponent(axis) + out * thick
          }
        }
      }
    },
    done() {
      geometry.attributes.position.needsUpdate = geometry.attributes.normal.needsUpdate = true
    },
  }
}

// The lighthouse's two beams, seen in the air: each a sheet along its axis turned to the visitor.
function createBeam() {
  const uniforms = { uLamp: { value: new THREE.Vector3(LIGHT.at[0], LIGHT.at[1] + LIGHT.lamp, LIGHT.at[2]) }, uTurn: { value: 0 }, uColour: { value: new THREE.Color() } }
  const sheet = new THREE.PlaneGeometry(2, 1, 8, 24).translate(0, 0.5, 0)
  const flat = sheet.attributes.position
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 1].flatMap((which) => Array.from({ length: flat.count }, (_, index) => [flat.getX(index), flat.getY(index), which]).flat()), 3))
  geometry.setIndex([0, flat.count].flatMap((from) => Array.from(sheet.index.array, (index) => index + from)))
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform vec3 uLamp;
      uniform float uTurn;
      varying vec2 vBeam;
      varying float vToward;
      void main() {
        float a = uTurn + position.z * 3.14159265;
        vec3 way = vec3(sin(a), -0.012, cos(a));
        float along = position.y * 210.0;
        vec3 at = uLamp + way * along;
        vec3 over = cross(way, at - cameraPosition);
        over /= max(length(over), 1e-4);
        at += over * position.x * mix(0.5, 13.0, position.y);
        vBeam = position.xy;
        vToward = max(dot(way, normalize(cameraPosition - uLamp)), 0.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColour;
      varying vec2 vBeam;
      varying float vToward;
      void main() {
        // Bright along its middle and gone at its edges; it thins as it goes out over the sea.
        float across = max(1.0 - vBeam.x * vBeam.x, 0.0), left = max(1.0 - vBeam.y, 0.0);
        float soft = across * across * (0.45 + 0.55 * across * across * across);
        gl_FragColor = vec4(uColour * soft * left * left / (1.0 + vBeam.y * 14.0) * (1.0 + 2.5 * pow(vToward, 6.0)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  return { uniforms, geometry, material }
}

// Puts a boat where she lies. `own` is where she is in her own small motion on the water.
function lay({ body, at: [x, z], turn, open }, { y, pitch, lean, afloat }, own) {
  const much = afloat * (open ? 1.7 : 1)
  body.position.set(x, y + afloat * 0.012 * Math.sin(own * 0.9), z)
  body.rotation.set(lean + much * 0.013 * Math.sin(own), turn + afloat * 0.008 * Math.sin(own * 0.31), pitch + much * 0.006 * Math.sin(own * 0.71 + 1), "YXZ")
  body.updateMatrixWorld()
}

// Where a rope is made fast on her.
function cleat({ body, hull }, [u, side], to) {
  const [x, y, z] = hull.at(u, 1)
  return to.set(x, y + 0.16, z * side).applyMatrix4(body.matrixWorld)
}

function make(gl, lite) {
  const sea = createSea({ gl, lite, open: openAt, bed: TERRAIN.heightAt, sheet: SEA, take: [0.46, 0.13, 0.17], deep: "#0b473f" })
  const boats = FLEET.map(({ make: build, ...boat }) => {
    const built = build()
    whole(built.geometry)
    const made = { ...boat, ...built, body: new THREE.Object3D(), bed: bedOf(boat, TERRAIN.heightAt) }
    // Her ropes are as long as they were cut at low water, and stay so.
    lay(made, lies(made, TIDE.low), 0)
    made.long = boat.ropes.map(([fast, end, spare]) => cleat(made, fast, new THREE.Vector3()).distanceTo(new THREE.Vector3(...end)) + spare)
    return made
  })
  const ropes = createRopes(boats.reduce((sum, { ropes: list }) => sum + list.length, 0), 0.017)
  whole(ropes.geometry)
  const [beam, things, mask] = [createBeam(), createMaterial("matte", {}), new THREE.MeshBasicMaterial({ colorWrite: false })]
  hullMarks(things)
  return {
    sea, boats, ropes, beam, things, mask,
    dispose: () => [sea, beam.geometry, beam.material, things, mask, ropes.geometry, ...boats.map(({ geometry }) => geometry)].forEach((part) => part.dispose()),
  }
}

export default function Harbour({ lite }) {
  const gl = useThree((state) => state.gl)
  const [made, setMade] = useState(null)
  useLayoutEffect(() => {
    const next = make(gl, lite)
    setMade(next)
    return next.dispose
  }, [gl, lite])
  return (
    <>
      {made && <Afloat made={made} lite={lite} />}
      <Flock />
      <Puffs />
    </>
  )
}

function Afloat({ made, lite }) {
  const scene = useThree((state) => state.scene)
  const late = useRef([])
  useEffect(() => {
    PICTURE.mirror = made.sea.picture
    // The marks of the tide go on what the scene itself draws: the stone, the timber, the ground.
    // And neither of the sea's two pictures needs all of it: not the grass, nor, under the water,
    // what stands dry. In the lighter picture the water mirrors the shore, the boats and the fells.
    late.current = []
    const dry = { above: [], below: [], cut: { above: lite ? [[BUILT, SHORE]] : [], below: [[BUILT, SUNK], ...made.boats.map(({ geometry, wet }) => [geometry, wet])] } }
    scene.traverse((thing) => {
      const set = SCATTER.find((one) => one.geometry === thing.geometry)
      if (set?.late) late.current.push(thing)
      if (thing.geometry === BUILT || set?.tidal) tideMarks(thing.material, { houses: thing.geometry === BUILT })
      if (thing.geometry === TERRAIN.geometry) tideMarks(thing.material, { grows: false })
      for (const way of ["above", "below"]) if (set?.unseen?.includes(way) || (lite && set && set !== SCATTER[0])) dry[way].push(thing)
    })
    made.sea.leave(dry)
    const built = buildAhead(made.sea.flat)
    return () => {
      PICTURE.mirror = null
      built()
    }
  }, [made])

  useFrame(() => {
    const journey = getJourney()
    if (!journey) return
    const { t } = getRide()
    const seconds = SECONDS.value
    const level = (LEVEL.value = levelAt(journey, t))
    made.sea.rise(level)
    let rope = 0
    const [from, to] = [new THREE.Vector3(), new THREE.Vector3()]
    made.boats.forEach((boat, index) => {
      const { at: [x, z], open, ropes, long } = boat
      lay(boat, lies(boat, level + swellAt(x, z, seconds, 0.05 + 0.95 * openAt(x, z))), seconds * (open ? 1.25 : 0.85) + index * 2.1)
      ropes.forEach(([fast, end], which) => {
        const taut = cleat(boat, fast, from).distanceTo(to.set(...end))
        made.ropes.hang(rope++, from, to, Math.max(taut, long[which]))
      })
    })
    made.ropes.done()
    made.beam.uniforms.uTurn.value = seconds * 0.42 + 2.2
    const lit = ramp(journey.lamp || [[0, 0]], t)
    late.current.forEach((thing) => (thing.visible = lit > 0))
    made.beam.uniforms.uColour.value.set("#fff6de").multiplyScalar(lit * 0.62)
  })

  return (
    <>
      <primitive object={made.sea.mesh} renderOrder={2} />
      {made.boats.map(({ body, geometry, lid }, index) => (
        <primitive key={index} object={body}>
          <mesh geometry={geometry} material={made.things} castShadow receiveShadow />
          {lid && <mesh geometry={lid} material={made.mask} renderOrder={1} />}
        </primitive>
      ))}
      <mesh geometry={made.ropes.geometry} material={made.things} castShadow receiveShadow frustumCulled={false} />
      <mesh geometry={made.beam.geometry} material={made.beam.material} frustumCulled={false} renderOrder={5} />
    </>
  )
}
