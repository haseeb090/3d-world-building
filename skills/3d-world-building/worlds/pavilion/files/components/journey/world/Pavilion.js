"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { ramp } from "../journeys/rig"
import { plainPicture } from "../renderer"
import { getJourney, getRide } from "../store"
import { THEME } from "../theme"
import { PICTURE } from "./Picture"
import { BOUNCE } from "./bounce"
import { createBuilder } from "./build"
import { CEILING, FIRE, FLOOR, LANTERN, LEAVES, OPENING, POOL, ROOF, ROOM, STEPS, STEP_LAMPS, STRIP, TERRACE, WALL, leafFrame, leafPane, panes } from "./house"
import { createMirror } from "./mirror"
import { applyPose, poseTrack } from "./pose"
import { GLOW, SECONDS, SUN, createMaterial } from "./style"
import { whole } from "./surfaces"
import { MIRROR, SETTING } from "./world"

// What a world file cannot say about this house: its glass, the two leaves that slide, the light
// the pool throws up under the roof, the lamps that come on toward evening, how thick the mist lies at
// each hour, and the pool as a phone has it. Both pages carry it (routes/).

const built = (make) => {
  const b = createBuilder({ edge: 0.003 })
  make(b)
  return whole(b.geometry())
}

// ---------------------------------------------------------------- light laid over the concrete
// Two kinds, in one skin that only adds light. By day the pool's, under the roof and on the wall;
// after dark a line of light in the slot, all down the wall and out over the paving at its foot,
// where every board of the wall shows in it.
//
// Sunlight meets the pool, and every small wave bends its share a little: where neighbouring
// shares fall together there is a bright line. The lines are found from the waves themselves (how
// far the surface's bend folds the light over), so the net slides and opens as the water does.
// Where on the pool a share came from is found by following it back down the way it came: there is
// none where that is dry land, or lies in the shadow of the roof.
const WAVES = Array.from({ length: 7 }, (_, index) => {
  const turn = index * 2.39996 + 0.4
  const long = [9.5, 12.3, 15.2, 19, 23.6, 29.5, 36.8][index]
  return { k: [Math.cos(turn) * long * 0.62, Math.sin(turn) * long * 1.1], speed: 0.34 * Math.sqrt(long) * (index % 2 ? 1 : -1), size: [0.42, 0.4, 0.34, 0.3, 0.24, 0.18, 0.13][index] }
})
const number = (value) => value.toFixed(5)
const WATERLIGHT = {
  vertexShader: /* glsl */ `
    varying vec3 vAt;
    varying vec3 vFacing;
    void main() {
      vAt = (modelMatrix * vec4(position, 1.0)).xyz;
      vFacing = normal;
      gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uSeconds;
    uniform vec3 uSunWay;
    uniform vec3 uColour;
    uniform vec3 uWash;
    varying vec3 vAt;
    varying vec3 vFacing;
    vec3 washed() {
      vec2 off = vec2(${number(STRIP.y)} - vAt.y, ${number(STRIP.z)} - vAt.z);
      float near = dot(off, off);
      vec2 ends = vec2(vAt.x - ${number(STRIP.x[0])}, ${number(STRIP.x[1])} - vAt.x);
      ends /= sqrt(ends * ends + near);
      float falls = max(dot(vec2(vFacing.y, vFacing.z), off), 0.0) / near * 0.5 * (ends.x + ends.y);
      // And what the wall gives back to the ceiling.
      falls += 0.11 * step(vFacing.y, -0.5) * smoothstep(${number(STRIP.x[0] - 2.5)}, ${number(STRIP.x[0] + 2.5)}, vAt.x) * (1.0 - smoothstep(${number(STRIP.x[1] - 2.5)}, ${number(STRIP.x[1] + 2.5)}, vAt.x)) / (1.0 + 0.09 * (vAt.z - ${number(WALL.z)}) * (vAt.z - ${number(WALL.z)}));
      float row = (vAt.y - ${number(FLOOR)}) / 0.14;
      float side = abs(fract(row) - 0.5) * 2.0;
      float board = (0.82 + 0.36 * fract(floor(row) * 0.618034)) * (1.0 - 0.22 * smoothstep(0.88 - fwidth(row) * 2.0, 1.0, side));
      return uWash * falls * mix(1.0, board, vFacing.z);
    }
    vec2 waterBend(vec2 p) {
      vec2 sum = vec2(0.0);
      ${WAVES.map(({ k, speed, size }) => `sum += cos(dot(p, vec2(${k.map(number)})) + uSeconds * ${number(speed)}) * vec2(${k.map((value) => number((value * size) / (k[0] ** 2 + k[1] ** 2)))});`).join("\n      ")}
      return sum;
    }
    void main() {
      // From a high sun it is the slopes of the waves that throw it in under the roof: as if the sun stood lower.
      vec3 sun = normalize(vec3(normalize(uSunWay.xz) * 0.95, clamp(uSunWay.y, 0.09, 0.34)).xzy);
      vec3 way = vec3(-sun.x, sun.y, -sun.z);
      float falls = max(-dot(vFacing, way), 0.0);
      // Down the way it came, to the pool.
      vec2 from = vAt.xz + sun.xz * vAt.y / sun.y;
      float wet = smoothstep(${number(POOL.x[0])}, ${number(POOL.x[0] + 1.5)}, from.x) * (1.0 - smoothstep(${number(POOL.x[1] - 1.5)}, ${number(POOL.x[1])}, from.x)) * (1.0 - smoothstep(${number(POOL.z[1] - 4)}, ${number(POOL.z[1])}, from.y));
      float open = smoothstep(${number(ROOF.z[1] - 5.2)}, ${number(ROOF.z[1] + 0.4)}, from.y + sun.z * 3.2 / sun.y);
      // Over the edge of the terrace.
      float over = vAt.y - (${number(TERRACE.z[1])} - vAt.z) * sun.y / max(sun.z, 0.05);
      float clear = smoothstep(${number(FLOOR - 0.05)}, ${number(FLOOR + 0.35)}, over);
      bool wall = vFacing.z > 0.5;
      vec2 p = wall ? vec2(vAt.x * 0.8, vAt.y * 2.5 + 3.0) : vAt.xz;
      vec2 q = p - waterBend(p);
      q = p - waterBend(q);
      vec3 bend = vec3(0.0);
      ${WAVES.map(({ k, speed, size }) => `bend -= sin(dot(q, vec2(${k.map(number)})) + uSeconds * ${number(speed)}) * ${number(size)} * vec3(${[k[0] * k[0], k[1] * k[1], k[0] * k[1]].map((value) => number(value / (k[0] ** 2 + k[1] ** 2)))});`).join("\n      ")}
      float fold = (1.0 + bend.x) * (1.0 + bend.y) - bend.z * bend.z;
      // Softer on the wall: it has come further.
      float line = 1.0 / (abs(fold) + (wall ? 0.4 : 0.2) + fwidth(fold));
      float gives = 0.03 + 0.97 * pow(1.0 - sun.y, 5.0);
      vec3 light = uColour * falls * gives * wet * open * clear * (0.25 + 0.75 * line) * (wall ? 0.75 : 1.0);
      if (uWash.r > 0.0) light += washed();
      gl_FragColor = vec4(light, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
}
// Skins laid a hair off the ceiling, inside and out, the long wall, and the floor along it.
const waterSkin = (() => {
  const points = []
  const facing = []
  const quad = (a, b, c, d, normal) => {
    for (const point of [a, b, c, a, c, d]) points.push(...point)
    for (let index = 0; index < 6; index++) facing.push(...normal)
  }
  const y = CEILING - 0.005
  const over = (x0, x1, z0, z1) => quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0])
  const [ox0, ox1] = OPENING.x
  const [oz0, oz1] = OPENING.z
  const [x0, x1] = [ROOF.x[0] + 0.25, ROOF.x[1] - 0.25]
  over(x0, x1, oz1 + 0.05, ROOF.z[1] - 0.25)
  over(x0, ox0 - 0.05, -7.15, oz1 + 0.05)
  over(ox1 + 0.05, x1, -7.15, oz1 + 0.05)
  over(ox0 - 0.05, ox1 + 0.05, -7.15, oz0 - 0.05)
  const z = WALL.z + 0.011
  const wall = (a, c, low, high) => quad([a, low, z], [c, low, z], [c, high, z], [a, high, z], [0, 0, 1])
  wall(WALL.x[0], -13.3, FLOOR, FLOOR + 2.65)
  wall(-13.3, FIRE.x[0], FLOOR, CEILING + 0.25)
  wall(FIRE.x[1], WALL.x[1], FLOOR, CEILING + 0.25)
  wall(FIRE.x[0], FIRE.x[1], FIRE.y[1] + 0.02, CEILING + 0.25)
  const floor = (a, c, deep) => quad([a, FLOOR + 0.002, deep], [c, FLOOR + 0.002, deep], [c, FLOOR + 0.002, WALL.z], [a, FLOOR + 0.002, WALL.z], [0, 1, 0])
  floor(TERRACE.x[0], ROOM.x[0], TERRACE.z[1])
  floor(ROOM.x[0], WALL.x[1], ROOM.z[1])
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(facing, 3))
  return geometry
})()

// ---------------------------------------------------------------- the lamps' light on the slabs
const SLABLIGHT = {
  vertexShader: /* glsl */ `
    varying vec3 vAt;
    void main() {
      vAt = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 uColour;
    varying vec3 vAt;
    vec3 lampFalls(vec3 lamp) {
      vec3 to = lamp - vAt;
      float far = dot(to, to);
      float down = to.y / sqrt(far);
      return uColour * down / far * smoothstep(0.02, 0.3, down);
    }
    void main() {
      vec3 light = vec3(0.0);
      ${STEP_LAMPS.map(({ at }) => `light += lampFalls(vec3(${[at[0] + 0.05, 0.33, at[2]].map(number)}));`).join("\n      ")}
      gl_FragColor = vec4(light, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
}
const slabTops = (() => {
  const points = []
  for (let step = 0; step < STEPS.count; step++) {
    const z = STEPS.from - step * STEPS.pace
    const [x0, x1, z0, z1, y] = [STEPS.x - 0.655, STEPS.x + 0.655, z - 0.595, z + 0.595, 0.1965]
    points.push(x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  return geometry
})()

// ---------------------------------------------------------------- glass and the leaves
const fixedPanes = built(panes)
const leaves = Object.entries(LEAVES).map(([id, leaf]) => ({ id, ...leaf, frame: built((b) => leafFrame(b, leaf.wide)), pane: built((b) => leafPane(b, leaf.wide)) }))

// What comes on toward evening. `aim` makes one light a single way; the lantern's has shadows.
const LIGHTS = [
  { at: [LANTERN[0], LANTERN[1] + 0.12, LANTERN[2]], aim: [0, -1, 0], wide: 1.32, soft: 1, color: "#ffd08a", power: 34, reach: 12, shadow: true },
  { at: [LANTERN[0], LANTERN[1] + 0.25, LANTERN[2]], color: "#ffce84", power: 24, reach: 18 },
  { at: [9.0, FLOOR + 2.5, -3.3], color: "#ffd08a", power: 12, reach: 8 },
  { at: [4.05, FLOOR + 1.34, -4.72], aim: [-0.35, -1, -0.1], wide: 1.05, soft: 0.9, color: "#ffcf92", power: 13, reach: 5 },
  { at: [(FIRE.x[0] + FIRE.x[1]) / 2, FIRE.y[0] + 0.3, FIRE.z + 0.4], color: "#ff9a48", power: 4, reach: 6 },
]

// How much of the mist lies there at each light stop of the theme: thick at dawn, nearly none by
// noon, and back along the water in the evening.
const MIST = [[0, 1], [0.33, 0.14], [0.66, 0.16], [1, 0.3]]
// And how much the light that comes off things counts for: least at noon, for hard and cool shade,
// most when the sun is low enough to fill the room.
const BOUNCED = [[0, 1.8], [0.33, 1], [0.6, 2.1], [1, 1.3]]

export default function Pavilion({ lite }) {
  const made = useMemo(() => {
    const additive = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }
    return {
      solid: createMaterial(THEME.style),
      glass: createMaterial("matte", { ...additive, fog: false }),
      water: new THREE.ShaderMaterial({ ...WATERLIGHT, ...additive, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { uSeconds: SECONDS, uSunWay: SUN, uColour: { value: new THREE.Color() }, uWash: { value: new THREE.Color() } } }),
      slabs: new THREE.ShaderMaterial({ ...SLABLIGHT, ...additive, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { uColour: { value: new THREE.Color() } } }),
      targets: LIGHTS.map(({ at, aim }) => {
        const target = new THREE.Object3D()
        if (aim) target.position.set(at[0] + aim[0], at[1] + aim[1], at[2] + aim[2])
        target.updateMatrixWorld()
        return target
      }),
    }
  }, [])
  // The lighter picture has no mirror, since the whole world drawn twice is too much for a phone. Half
  // of this page is its pool, so there it has a small one: the house, the sky and the birches that
  // stand nearest, which come first in the world's SCATTER.
  useLayoutEffect(() => {
    if (!lite || plainPicture()) return
    const mirror = createMirror({ ...MIRROR, scale: 0.5 })
    const size = new THREE.Vector2()
    PICTURE.before = ({ gl, scene, camera }) => {
      if (!PICTURE.target) return
      const others = scene.children.filter((child) => child.isInstancedMesh && child.visible).slice(4)
      // The shadows are left for the picture itself, where everything that casts one is there.
      const due = gl.shadowMap.needsUpdate
      gl.shadowMap.needsUpdate = false
      for (const other of others) other.visible = false
      gl.getDrawingBufferSize(size)
      mirror.draw(gl, scene, camera, size.x, size.y, getRide().light)
      for (const other of others) other.visible = true
      gl.shadowMap.needsUpdate = due
    }
    return () => {
      PICTURE.before = null
      mirror.dispose()
    }
  }, [lite])
  useEffect(() => () => [made.solid, made.glass, made.water, made.slabs].forEach((material) => material.dispose()), [made])

  const doors = useRef({})
  const lights = useRef([])
  const sunLight = useRef(null)
  const tracks = useRef({})
  const pose = useRef({})
  useFrame(({ scene }) => {
    const journey = getJourney()
    if (!journey?.daylight || !scene.fog) return
    const { t } = getRide()
    const hour = ramp(journey.daylight, t)
    scene.fog.density *= ramp(MIST, hour)
    BOUNCE.gain.value = ramp(BOUNCED, hour)
    // Under the roof the shadows are worked out over the house and no more, so that they are fine.
    SETTING.shadow[0] = ramp(journey.shadows, t)
    if (tracks.current.journey !== journey) {
      tracks.current = { journey, ...Object.fromEntries(leaves.map(({ id, at }) => [id, poseTrack(journey.poses?.[id], { at })])) }
    }
    for (const { id } of leaves) if (doors.current[id]) applyPose(doors.current[id], tracks.current[id](t, pose.current))
    // Lamps are nothing by day: they come on with the dusk.
    const lit = THREE.MathUtils.smoothstep(GLOW.value, 0.16, 1)
    lights.current.forEach((light, index) => {
      if (light) light.intensity = LIGHTS[index].power * lit
    })
    // The sun's own light, as the scene has it now.
    if (!sunLight.current) scene.traverse((child) => { if (child.isDirectionalLight) sunLight.current = child })
    const sun = sunLight.current
    if (sun) made.water.uniforms.uColour.value.copy(sun.color).multiplyScalar(sun.intensity * 0.55 * 0.3183 * ramp([[0, 1], [0.33, 0.8], [0.66, 0.5], [1, 0]], hour))
    made.slabs.uniforms.uColour.value.set("#ffcf90").multiplyScalar(0.42 * lit)
    made.water.uniforms.uWash.value.set("#ffcd7c").multiplyScalar(0.62 * lit)
  }, -4)

  return (
    <group>
      <mesh geometry={fixedPanes} material={made.glass} renderOrder={3} />
      {leaves.map(({ id, at, turn, frame, pane }) => (
        <group key={id} position={at} ref={(group) => { doors.current[id] = group }}>
          <group rotation-y={turn}>
            <mesh geometry={frame} material={made.solid} castShadow receiveShadow />
            <mesh geometry={pane} material={made.glass} renderOrder={3} />
          </group>
        </group>
      ))}
      <mesh geometry={waterSkin} material={made.water} renderOrder={2} />
      <mesh geometry={slabTops} material={made.slabs} renderOrder={2} />
      {LIGHTS.map(({ at, aim, wide, soft, color, reach, shadow }, index) => (aim ? (
        <spotLight key={index} ref={(light) => { lights.current[index] = light }} position={at} target={made.targets[index]} color={color} intensity={0} distance={reach} angle={wide} penumbra={soft} decay={2} castShadow={Boolean(shadow) && !lite} shadow-mapSize={[430, 430]} shadow-camera-near={0.05} shadow-bias={-0.0004} shadow-normalBias={0.02} />
      ) : (
        <pointLight key={index} ref={(light) => { lights.current[index] = light }} position={at} color={color} intensity={0} distance={reach} decay={2} />
      )))}
    </group>
  )
}
