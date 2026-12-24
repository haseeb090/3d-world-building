"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useRef, useState } from "react"
import * as THREE from "three"
import { ramp } from "../journeys/rig"
import { getRide } from "../store"
import { seeded } from "./build"
import { bakePlanet, planetMaterial, setPlanet } from "./planet"
import { GLOW, SECONDS, SUN, inWorld } from "./style"
import { whole } from "./surfaces"
import { AXLE, BLANKETS, CATCH, WING } from "./world"

// What this world has beside its hardware (world.js): the planet under it, the stars, the wings with their
// cells, and the ring that reaches out to catch. A journey says where each stands (`orbit`):
//   track   how far round the planet the station has come, in radians      high   km above the ground
//   tilt, nose   how the station lies to the planet (planet.js)            wings  how far the wings are turned
//   run     how low the first light has come at sunrise, in metres         reach  how far the ring is out, 0 to 1
const SUNLIGHT = 4.5 // the sun on the planet: a stop above what the hull is exposed for, as film would have it

// ---------------------------------------------------------------- the cells
// Blankets of small dark cells on gold film, in folds a hand and a half high. Drawn by arithmetic, so that the
// lines are as fine as they should be at any distance and fade evenly, and never swim.
function blanketGeometry() {
  const [across, along] = [6, 80]
  const [position, normal, color, cell, index] = [[], [], [], [], []]
  for (const { x, z, wide } of BLANKETS) {
    const first = position.length / 3
    for (let j = 0; j <= along; j++) for (let i = 0; i <= across; i++) {
      const [u, v] = [(i / across - 0.5) * wide, z[0] + (z[1] - z[0]) * (j / along)]
      position.push(x + u, 0, v)
      normal.push(0, -1, 0)
      color.push(1, 1, 1)
      cell.push(u + wide / 2, Math.abs(v) - WING.from)
    }
    const row = across + 1
    for (let j = 0; j < along; j++) for (let i = 0; i < across; i++) {
      const a = first + j * row + i, [b, c, d] = [a + 1, a + row, a + row + 1]
      // Wound to face down, whichever way along z the blanket runs.
      index.push(...(z[1] > z[0] ? [a, b, c, b, d, c] : [a, c, b, b, c, d]))
    }
  }
  const built = new THREE.BufferGeometry()
  for (const [name, list, size] of [["position", position, 3], ["normal", normal, 3], ["color", color, 3], ["aCell", cell, 2]]) built.setAttribute(name, new THREE.Float32BufferAttribute(list, size))
  built.setIndex(index)
  return whole(built)
}
// First light comes down the wings: the planet's shadow falls away from the top of them.
const RUN = { value: -100 }
const LIT = "getDirectionalLightInfo( directionalLight, directLight );"
function firstLight(shader) {
  shader.uniforms.uRun = RUN
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\n  varying float vStands;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vStands = (modelMatrix * vec4(position, 1.0)).y;")
  const begin = shader.fragmentShader.includes(LIT) ? shader.fragmentShader : shader.fragmentShader.replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin)
  shader.fragmentShader = begin
    .replace("#include <common>", "#include <common>\n  varying float vStands;\n  uniform float uRun;\n  float firstLight() { return smoothstep(-1.6, 1.6, vStands - uRun); }")
    .replace(LIT, `${LIT}\n    directLight.color *= firstLight();`)
}
function hullMaterial() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 })
  material.onBeforeCompile = firstLight
  return inWorld(material)
}

const CELLS = /* glsl */ `
  varying vec2 vCell;
  varying vec3 vAcross, vAlong;
  uniform vec3 uThrough, uShine, uUp, uSun;
  float cellRough, cellGap;
  // How much of a pixel a set of lines covers, however wide the pixel is.
  float lines(float at, float every, float wide, float pixel) {
    float off = abs(fract(at / every + 0.5) - 0.5) * every;
    return mix(clamp((wide - off * 2.0) / (2.0 * pixel) + 0.5, 0.0, 1.0) * min(1.0, wide / pixel), wide / every, smoothstep(0.3, 0.8, pixel / every));
  }
  float dice(vec2 at) { uvec2 v = uvec2(ivec2(at) + 4096) * uvec2(1664525u, 1013904223u); v.x ^= v.y * 747796405u; v.x = (v.x ^ (v.x >> 15)) * 2891336453u; v.x ^= v.x >> 13; return float(v.x) / 4294967295.0; }
`
function cellMaterial(planet) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.24, metalness: 0 })
  const uniforms = { uThrough: { value: new THREE.Color() }, uShine: { value: new THREE.Color() }, uUp: planet.uniforms.uUp, uSun: SUN }
  material.userData.uniforms = uniforms
  material.onBeforeCompile = (shader) => {
    firstLight(shader)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\n  attribute vec2 aCell;\n  varying vec2 vCell;\n  varying vec3 vAcross, vAlong;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vCell = aCell;\n  vAcross = normalMatrix * vec3(1.0, 0.0, 0.0);\n  vAlong = normalMatrix * vec3(0.0, 0.0, 1.0);")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${CELLS}`)
      .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
      {
        vec2 pixel = max(fwidth(vCell), vec2(0.0004));
        const float CELL = 0.078, FOLD = 0.39;
        float seams = max(lines(vCell.x, CELL, 0.0030, pixel.x), lines(vCell.y, CELL, 0.0030, pixel.y));
        float folds = lines(vCell.y, FOLD, 0.018, pixel.y), spine = lines(vCell.x, FOLD * 2.5, 0.016, pixel.x);
        cellGap = max(seams, max(folds, spine));
        float near = 1.0 - smoothstep(0.06, 0.42, max(pixel.x, pixel.y) / CELL), fold = 1.0 - smoothstep(0.3, 1.0, pixel.y / FOLD);
        // Each cell has its corners cut, where the gold shows, and two strips that carry its current away.
        vec2 corner = abs(fract(vCell / CELL + 0.5) - 0.5) * CELL;
        cellGap = max(cellGap, clamp((0.0125 - corner.x - corner.y) / (pixel.x + pixel.y) + 0.5, 0.0, 1.0) * near);
        float strips = lines(vCell.x - CELL * 0.25, CELL * 0.5, 0.0014, pixel.x) * near;
        float own = mix(0.5, dice(floor(vCell / CELL)), near), sheet = mix(0.5, dice(vec2(0.0, floor(vCell.y / FOLD))), fold);
        if (gl_FrontFacing) {
          diffuseColor.rgb = mix(vec3(0.0060, 0.0170, 0.058), vec3(0.0095, 0.026, 0.086), sheet) * mix(0.75, 1.25, own);
          diffuseColor.rgb = mix(diffuseColor.rgb + 0.10 * strips, vec3(0.74, 0.50, 0.19), cellGap * mix(0.30, 0.7, near));
          cellRough = mix(0.27 + 0.08 * own, 0.36, cellGap);
        } else {
          // The back: gold film, the cells showing through it darker.
          diffuseColor.rgb = mix(vec3(0.19, 0.10, 0.052), vec3(0.50, 0.33, 0.14), cellGap) * mix(0.86, 1.1, sheet);
          cellRough = 0.44;
        }
      }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor = cellRough;")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n  metalnessFactor = 0.4 * cellGap;")
      .replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
      {
        // Folds that never pull quite flat, each a little its own way: the sun is thrown from one and then the next.
        float fold = 1.0 - smoothstep(0.35, 1.2, fwidth(vCell.y) / 0.39), sheet = floor(vCell.y / 0.39);
        float lean = (mod(sheet, 2.0) * 2.0 - 1.0) * 0.006 + (dice(vec2(3.0, sheet)) - 0.5) * 0.018 + 0.018 * sin(vCell.y * 0.8 + vCell.x);
        float side = (dice(vec2(floor(vCell.x / 0.975), sheet + 300.0)) - 0.5) * 0.012 + 0.016 * sin(vCell.x * 1.9 + vCell.y * 0.35);
        vec2 tip = (vec2(dice(floor(vCell / 0.078) + 900.0), dice(floor(vCell / 0.078) + 1700.0)) - 0.5) * 0.012 * (1.0 - smoothstep(0.25, 0.9, max(fwidth(vCell.x), fwidth(vCell.y)) / 0.078));
        normal = normalize(normal + (vAlong * lean + vAcross * side) * fold + vAlong * tip.x + vAcross * tip.y);
      }`)
      // (The glass is made to throw little back: the sun in it is bright, and small.)
      .replace("#include <aomap_fragment>", "reflectedLight.directSpecular *= 0.4;\n#include <aomap_fragment>")
      .replace("#include <emissivemap_fragment>", /* glsl */ `#include <emissivemap_fragment>
      {
        // The planet in the glass over the cells.
        vec3 toEye = normalize(vViewPosition), back = inverseTransformDirection(reflect(-toEye, normal), viewMatrix);
        float low = dot(back, uUp);
        totalEmissiveRadiance += uShine * (1.0 - smoothstep(-0.54, -0.38, low)) * (1.35 + low) * (0.04 + 0.96 * pow(1.0 - max(dot(normal, toEye), 0.0), 5.0)) * (gl_FrontFacing ? 1.0 : 0.4);
        // The sun through the film, seen from behind: brightest where one looks nearly into it, and never so bright
        // that the gold goes pale.
        float into = max(-dot(inverseTransformDirection(toEye, viewMatrix), uSun), 0.0);
        float blaze = 3.0 * pow(into, 40.0);
        blaze = min(blaze, 0.45) + 0.4 * (1.0 - exp(-max(blaze - 0.45, 0.0) / 0.4));
        if (!gl_FrontFacing) totalEmissiveRadiance += uThrough * mix(mix(vec3(0.050, 0.018, 0.0026), vec3(0.060, 0.038, 0.0024), min(blaze, 1.0)), vec3(0.34, 0.22, 0.04), cellGap) * mix(0.86, 1.14, dice(vec2(3.0, floor(vCell.y / 0.39)))) * (0.11 + 3.0 * blaze) * firstLight();
      }`)
  }
  return inWorld(material)
}

// ---------------------------------------------------------------- the stars
// A few hundred, fine and steady, behind everything and hidden by the planet and its air.
function makeStars(planet) {
  const random = seeded(5)
  const [position, light] = [[], []]
  for (let index = 0; index < 900; index++) {
    const up = random() * 2 - 1, round = random() * Math.PI * 2, wide = Math.sqrt(1 - up * up)
    position.push(Math.cos(round) * wide, up, Math.sin(round) * wide)
    light.push(0.1 + 0.9 * random() ** 7, random())
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute("aLight", new THREE.Float32BufferAttribute(light, 2))
  const material = new THREE.ShaderMaterial({
    depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
    uniforms: { uUp: planet.uniforms.uUp, uHigh: planet.uniforms.uHigh, uSize: { value: 2 }, uShow: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec2 aLight;
      uniform vec3 uUp;
      uniform float uHigh, uSize, uShow;
      varying vec3 vColour;
      void main() {
        float b = dot(position, uUp), low = (1.0 + uHigh) * sqrt(1.0 - b * b);
        float clear = b > 0.0 ? 1.0 : smoothstep(1.006, 1.02, low);
        vColour = mix(vec3(0.78, 0.88, 1.0), vec3(1.0, 0.93, 0.82), aLight.y) * aLight.x * clear * uShow;
        gl_Position = (projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0)).xyww;
        gl_PointSize = uSize * (1.0 + 0.7 * aLight.x);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColour;
      void main() {
        vec2 at = gl_PointCoord * 2.0 - 1.0;
        gl_FragColor = vec4(vColour * exp(-3.2 * dot(at, at)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  return { stars: geometry, starlight: material }
}

function make(gl, lite) {
  const maps = bakePlanet(gl, { lite })
  const planet = planetMaterial({ maps, lite })
  return { maps, planet, sky: new THREE.SphereGeometry(1, 24, 16), ...makeStars(planet), hull: hullMaterial(), cells: cellMaterial(planet), blankets: blanketGeometry() }
}

export default function Orbit({ look, lite }) {
  const gl = useThree((state) => state.gl)
  const [made, setMade] = useState(null)
  // In an effect and not in a memo: React's strict mode undoes an effect and does it again, and what
  // is undone here is a planet that took seconds to draw.
  useLayoutEffect(() => {
    const next = make(gl, lite)
    setMade(next)
    return () => Object.values(next).forEach((thing) => thing.dispose())
  }, [gl, lite])
  return made && <Drawn made={made} look={look} />
}

function Drawn({ made, look }) {
  const wings = useRef()
  const ring = useRef()

  useFrame((state) => {
    const ride = getRide()
    const orbit = ride.journey?.orbit
    if (!orbit) return
    const at = (list) => (Array.isArray(list) ? ramp(list, ride.t) : list || 0)
    // It goes on falling round the planet while the page is still: at its true speed first, then slower and slower,
    // so that what a stop was composed of does not slide away.
    const drift = 0.1 * (1 - Math.exp(-SECONDS.value / 90))
    const height = state.size.height * state.viewport.dpr
    setPlanet(made.planet, { sun: SUN.value, light: SUNLIGHT, track: at(orbit.track) + drift, tilt: at(orbit.tilt), nose: at(orbit.nose), high: at(orbit.high) || 900, lamps: 4.5 }, state.camera, height)
    made.starlight.uniforms.uSize.value = Math.max(2, 2.1 * state.viewport.dpr)
    made.starlight.uniforms.uShow.value = 0.35 + 0.65 * Math.min(1, GLOW.value)
    wings.current.rotation.x = at(orbit.wings)
    ring.current.position.z = CATCH.at[2] + CATCH.out * at(orbit.reach)
    const cells = made.cells.userData.uniforms
    RUN.value = orbit.run ? at(orbit.run) : -100
    // How bright the planet is, as the glass over the cells shows it.
    cells.uShine.value.set("#6f9bd0").multiplyScalar(SUNLIGHT * 0.3 * THREE.MathUtils.smoothstep(SUN.value.dot(made.planet.uniforms.uUp.value), -0.15, 0.4))
    // What of the sun falls on the cells' own side comes through to the back.
    const turned = wings.current.rotation.x
    const facing = Math.max(0, -Math.cos(turned) * SUN.value.y - Math.sin(turned) * SUN.value.z)
    cells.uThrough.value.copy(look.current.key).multiplyScalar(look.current.light * 4.2 * facing)
  })

  return (
    <>
      <mesh geometry={made.sky} material={made.planet} frustumCulled={false} renderOrder={1001} />
      <points geometry={made.stars} material={made.starlight} frustumCulled={false} renderOrder={1002} />
      <group ref={wings} position={AXLE}>
        <mesh geometry={whole(WING.geometry)} material={made.hull} castShadow receiveShadow frustumCulled={false} />
        <mesh geometry={made.blankets} material={made.cells} castShadow receiveShadow frustumCulled={false} />
      </group>
      <mesh ref={ring} geometry={whole(CATCH.geometry)} material={made.hull} position={CATCH.at} castShadow receiveShadow frustumCulled={false} />
    </>
  )
}
