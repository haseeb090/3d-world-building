"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { ramp } from "../journeys/rig"
import { getJourney, getRide } from "../store"
import { createLily } from "./lily"
import { panes } from "./house"
import { SUN, createMaterial, createWater } from "./style"
import { whole } from "./surfaces"
import { BELLS, LILY, POND, POOL } from "./world"

// What the palm house has that no world file can say: its panes, the round water, the glass bells on
// the bench, and what moves with the ride. A journey says when: `mist` and `lily` are lists of
// [moment, share], and this reads them on every picture.
const VERTEX = /* glsl */ `
  varying vec2 vPane;
  varying vec3 vAt;
  varying vec3 vFacing;
  void main() {
    vPane = uv;
    vFacing = normalize(mat3(modelMatrix) * normal);
    vec4 at = modelMatrix * vec4(position, 1.0);
    vAt = at.xyz;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`
// Old glass on a wet morning. What is seen through it is drawn here too, the sky and the tops of the
// garden's trees, a little out of true from one pane to the next; over that the pane's own film of
// breath, lit by the sun where it falls on it, with clear lines where drops have run and green at the
// foot of every pane.
const PANES = /* glsl */ `
  uniform vec3 uHigh;
  uniform vec3 uLow;
  uniform vec3 uKey;
  uniform vec3 uAir;
  uniform vec3 uSunWay;
  uniform float uDense;
  varying vec2 vPane;
  varying vec3 vAt;
  varying vec3 vFacing;
  float chance(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float soft(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(chance(i), chance(i + vec2(1.0, 0.0)), f.x), mix(chance(i + vec2(0.0, 1.0)), chance(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  vec3 garden(vec3 way, float toward) {
    vec3 sky = mix(uLow, uHigh * vec3(0.2, 0.46, 0.84), pow(smoothstep(-0.05, 0.8, way.y), 0.75));
    vec2 p = way.xz / (max(way.y, 0.0) + 0.35);
    float cloud = smoothstep(0.42, 0.8, soft(p * 1.5 + 3.0) * 0.62 + soft(p * 3.4) * 0.26 + soft(p * 8.0) * 0.12);
    sky = mix(sky, vec3(0.86, 0.9, 0.89), cloud * 0.8);
    float round = atan(way.x, -way.z);
    float line = 0.05 + 0.13 * soft(vec2(round * 3.7, 1.0)) + 0.06 * soft(vec2(round * 12.0, 5.0));
    vec3 trees = mix(vec3(0.07, 0.13, 0.055), vec3(0.24, 0.35, 0.13), soft(vec2(round * 15.0, way.y * 22.0)) * 0.6 + 0.4 * soft(vec2(round * 41.0, way.y * 55.0)));
    // Paler below, where it is lawn and gravel seen from above.
    sky = mix(sky, mix(trees, uLow, 0.2 + 0.3 * (1.0 - smoothstep(-0.3, 0.0, way.y))), (1.0 - smoothstep(line - 0.06, line + 0.05, way.y)));
    return sky + uKey * (1.6 * pow(toward, 60.0) + 0.35 * pow(toward, 7.0));
  }
  void main() {
    vec2 id = floor(vPane), f = fract(vPane);
    float own = chance(id);
    vec3 way = vAt - cameraPosition;
    float far = length(way);
    way /= far;
    float toward = max(dot(way, uSunWay), 0.0);
    // What is finer than a pixel is left out before it can shimmer.
    float fine = 1.0 - smoothstep(0.12, 0.6, fwidth(vPane.x * 9.0));
    vec3 bent = normalize(way + 0.045 * (vec3(chance(id + 3.1), chance(id + 7.7), chance(id + 5.3)) - 0.5) + 0.02 * (vec3(soft(vPane * vec2(2.3, 3.1)), soft(vPane * vec2(3.0, 2.0) + 9.0), 0.5) - 0.5));
    float film = 0.12 + 0.2 * soft(vPane * vec2(2.6, 1.7)) + 0.4 * own * own * own;
    float lane = vPane.x * 9.0, run = floor(lane);
    float start = 0.25 + 0.75 * chance(vec2(run, id.y + 3.0));
    float across = abs(fract(lane) - 0.5 - 0.3 * (chance(vec2(run, id.y + 9.0)) - 0.5) - 0.05 * sin(f.y * 9.0 + run));
    float drip = (1.0 - smoothstep(0.03, 0.13, across)) * (1.0 - smoothstep(start - 0.04, start, f.y)) * step(0.4, chance(vec2(run, id.y + 17.0))) * fine;
    film *= 1.0 - 0.75 * drip;
    vec2 rim = min(f, 1.0 - f);
    film += 0.25 * (1.0 - smoothstep(0.0, 0.09, min(rim.x, rim.y)));
    // Lit by the whole sky, and from outside by the sun.
    float sunny = max(dot(-vFacing, uSunWay), 0.0);
    vec3 breath = mix(uLow, uHigh, 0.5) * 0.66 + uKey * (0.3 * sunny + 0.5 * pow(toward, 5.0));
    vec3 colour = mix(garden(bent, toward), breath, clamp(film, 0.0, 0.92));
    float green = (1.0 - smoothstep(0.02, 0.42, f.y + 0.3 * (soft(vPane * vec2(9.0, 5.0)) - 0.4) * fine)) * mix(0.85, 0.3, smoothstep(1.0, 9.0, vAt.y));
    colour = mix(colour, colour * vec3(0.34, 0.5, 0.22), green * 0.75);
    float air = 1.0 - exp(-uDense * uDense * far * far);
    gl_FragColor = vec4(mix(colour, uAir + uKey * 0.22 * pow(toward, 5.0), air), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
// A blown glass bell: clear where it is looked straight through, bright round its outline, with the
// sky and the sun standing on its shoulder.
const BELL = /* glsl */ `
  uniform vec3 uHigh;
  uniform vec3 uLow;
  uniform vec3 uKey;
  uniform vec3 uSunWay;
  varying vec2 vPane;
  varying vec3 vAt;
  varying vec3 vFacing;
  void main() {
    vec3 way = normalize(vAt - cameraPosition);
    vec3 facing = normalize(vFacing);
    float edge = pow(1.0 - abs(dot(facing, way)), 2.0);
    vec3 back = reflect(way, facing);
    float sun = pow(max(dot(back, uSunWay), 0.0), 260.0) * 5.0;
    vec3 light = mix(uLow, uHigh, 0.4) * (0.35 + 0.65 * smoothstep(-0.2, 0.7, back.y));
    gl_FragColor = vec4(light * (0.35 + 1.1 * edge) + uKey * sun, clamp(0.08 + 0.85 * edge + sun, 0.0, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// Where the can and the syringe have been, the walk holds water: thin pools, each an uneven round
// lying a hair over the bricks, so that the same mirror serves them.
const POOLS = [[-0.86, 0.9, 0.4], [0.98, -0.5, 0.44], [-1.0, -1.7, 0.36], [0.86, -2.9, 0.4], [-0.84, -5.6, 0.42], [1.02, -6.3, 0.38], [-1.04, -8.2, 0.34], [0.92, -9.6, 0.42], [-0.9, -11.4, 0.4]]
function pools() {
  const [at, deep, facing] = [[], [], []]
  POOLS.forEach(([x, z, r], index) => {
    const point = (ring, side) => {
      const a = (side / 40) * Math.PI * 2
      const reach = r * ring * (1 + 0.2 * Math.sin(2 * a + index * 1.7) + 0.13 * Math.sin(3 * a + index * 2.9) + 0.05 * Math.sin(7 * a + index))
      return [x + Math.cos(a) * reach, -z + Math.sin(a) * reach * 1.25, 0, 0.012 * (1 - ring ** 3)]
    }
    for (let ring = 0; ring < 4; ring++) for (let side = 0; side < 40; side++) {
      const [a, b, c, d] = [point(ring / 4, side), point((ring + 1) / 4, side), point((ring + 1) / 4, side + 1), point(ring / 4, side + 1)]
      for (const [px, py, pz, own] of [a, b, c, a, c, d]) at.push(px, py, pz), deep.push(own), facing.push(0, 0, 1)
    }
  })
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(at, 3))
  built.setAttribute("normal", new THREE.Float32BufferAttribute(facing, 3))
  built.setAttribute("aDeep", new THREE.Float32BufferAttribute(deep, 1))
  return built
}

// A phone draws no mirror, and its water would give back bare sky: it gives back the planting that
// stands round it, and the sky only from overhead. The lily is there twice, the second time upside
// down below the pond, which is thin enough (`thin`) to show it.
const GIVES = "outgoingLight = mix(outgoingLight, waterSky, waterGive);"
function still({ thin, ...options }) {
  const water = createWater({ foam: 0, ...options })
  const { onBeforeCompile: compile, customProgramCacheKey: key } = water
  water.onBeforeCompile = (shader) => {
    compile(shader)
    shader.fragmentShader = shader.fragmentShader.replace(GIVES, `
  #ifndef JOURNEY_MIRROR
    waterSky *= mix(vec3(0.17, 0.27, 0.15), vec3(1.0), smoothstep(0.12, 0.8, waterWay.y));
    ${thin ? `diffuseColor.a = ${thin};` : ""}
  #endif
  ${GIVES}`)
  }
  water.customProgramCacheKey = () => `${key()}-palm-${thin}`
  return water
}

export default function Palmhouse({ look, fogDensity, lite }) {
  const scene = useThree((state) => state.scene)
  const made = useMemo(() => {
    const light = { uHigh: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uKey: { value: new THREE.Color() }, uAir: { value: new THREE.Color() }, uSunWay: SUN, uDense: { value: 0 } }
    const glass = (fragmentShader, more) => new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader, uniforms: light, side: THREE.DoubleSide, ...more })
    const water = new THREE.CircleGeometry(POOL + 0.01, 72)
    water.setAttribute("aDeep", new THREE.BufferAttribute(new Float32Array(water.attributes.position.count).fill(50), 1))
    const lily = createLily()
    whole(lily.geometry)
    const outline = [[1, 0], [1.03, 0.01], [1, 0.03], [1, 0.62], [0.95, 0.78], [0.8, 0.9], [0.5, 0.97], [0.12, 0.995], [0.1, 1.01], [0.11, 1.04], [0.16, 1.08], [0.14, 1.13], [0.001, 1.15]]
    return {
      light,
      glass: glass(PANES),
      bell: glass(BELL, { transparent: true, depthWrite: false }),
      house: panes(),
      jar: new THREE.LatheGeometry(new THREE.CatmullRomCurve3(outline.map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(60).map(({ x, y }) => new THREE.Vector2(Math.max(0.0005, x), y)), 40),
      water,
      pool: still({ color: "#15291f", waves: 0.03, thin: 0.6 }),
      wet: pools(),
      film: still({ color: "#1c140e", shallow: "#33241a", waves: 0, clear: 0.05 }),
      lily,
      petals: createMaterial("matte", { side: THREE.DoubleSide }),
    }
  }, [])
  useEffect(() => () => Object.values(made).forEach((part) => (part.geometry || part).dispose?.()), [made])

  // After the scene has set the hour's air, and before anything is drawn.
  useFrame(() => {
    const journey = getJourney()
    if (!journey) return
    const { t } = getRide()
    const mist = ramp(journey.mist || [[0, 0]], t)
    made.lily.open(ramp(journey.lily || [[0, 1]], t))
    // The mist thickens the air. (The sun that stands in it is the world's BEAMS.)
    const dense = fogDensity.current * (1 + 1.1 * mist)
    scene.fog.density = dense
    const { light } = made
    light.uHigh.value.copy(look.current.skyTop)
    light.uLow.value.copy(look.current.skyHorizon)
    light.uKey.value.copy(look.current.key)
    light.uAir.value.copy(look.current.fog)
    light.uDense.value = dense
  }, -4)

  return (
    <>
      <mesh geometry={made.house} material={made.glass} />
      <mesh geometry={made.water} material={made.pool} position={POND} rotation-x={-Math.PI / 2} renderOrder={2} receiveShadow />
      <mesh geometry={made.wet} material={made.film} position={[0, 0.0015, 0]} rotation-x={-Math.PI / 2} renderOrder={2} receiveShadow />
      <mesh geometry={made.lily.geometry} material={made.petals} position={LILY} rotation-y={0.4} scale={1.25} castShadow receiveShadow />
      {lite && <mesh geometry={made.lily.geometry} material={made.petals} position={LILY} rotation-y={0.4} scale={[1.25, -1.25, 1.25]} />}
      {BELLS.map(([x, y, z, wide, high]) => (
        <mesh key={x} geometry={made.jar} material={made.bell} position={[x, y, z]} scale={[wide, high, wide]} renderOrder={3} />
      ))}
    </>
  )
}
