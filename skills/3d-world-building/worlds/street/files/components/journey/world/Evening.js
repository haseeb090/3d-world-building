"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { getRide, stirScene } from "../store"
import { NOISE, RINGS, createRoad, takeStills } from "./road"
import { createMaterial } from "./style"
import { LONG, strike } from "./strike"
import { whole } from "./surfaces"
import { DRIPS, FLOOR, GRATE, LAMPS, PANES, SHOPS } from "./world"

// What moves in the street, over the world that world.js holds still: the shops lighting one after
// another, the glass of their windows, steam, and the last drops of the rain.
//
// A journey says when each shop is lit (`lit`: one moment for each of SHOPS); without it all are.
// The lamps of a shop are dimmed as lights. What glows of its own, and the light that has come
// off things (bounce.js works that out once, with every lamp on), is dimmed where it is: each shop
// has a length of the street that is its own, and hands over to the next through a few metres.
const LEVELS = SHOPS.map(({ from, wide }) => new THREE.Vector4(from, from - wide, 1, 1))
const LEVEL = /* glsl */ `
  uniform vec4 uShops[${SHOPS.length}]; // from and to along the street, how bright its tubes are, and its bulbs
  float eveningLevel(vec3 at, float soft, float tube) {
    float level = 1.0;
    for (int i = 0; i < ${SHOPS.length}; i++) {
      vec4 shop = uShops[i];
      float share = smoothstep(-soft, soft, at.z - shop.y) - smoothstep(-soft, soft, at.z - shop.x);
      level += share * (mix(shop.w, shop.z, tube) - 1.0);
    }
    return level;
  }
  // Light of a thing's own. The signs hang out over the pavement; lamp posts and what is across
  // the road are not the shops' to switch.
  float eveningGlow(vec3 at) {
    if (at.x > 2.2 && at.y < 5.2) return 1.0;
    // (A string of bulbs is switched with the shop a few metres before it. The road's stills are taken
    // without them: they hang nowhere near what is behind them there.)
    if (at.y > 5.2 && at.x > -5.5) {
      if (isOrthographic && at.z > -30.0) return 0.0;
      at.z += 4.5;
    }
    return eveningLevel(at, 0.02, step(-5.55, at.x) * step(3.2, at.y) * step(at.y, 5.2));
  }
  float eveningLight(vec3 at) {
    return mix(0.07, 1.0, eveningLevel(at, mix(0.05, 3.2, smoothstep(-5.7, -4.4, at.x)), 0.5));
  }
`
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`Evening.js: the material no longer says ${from}`)
  return text.replace(from, to)
}
function dimmed(material) {
  if (material.userData.evening) return
  material.userData.evening = true
  const { onBeforeCompile: own, customProgramCacheKey: key } = material
  material.onBeforeCompile = (shader, gl) => {
    own.call(material, shader, gl)
    shader.uniforms.uShops = { value: LEVELS }
    let text = swap(shader.fragmentShader, "#include <common>", `#include <common>\n${LEVEL}`)
    text = swap(text, "vJourneyGlow * uGlow;", "vJourneyGlow * uGlow * eveningGlow(journeyAt);")
    text = swap(text, "irradiance = journeyBounce(journeyAt, journeyFacing, irradiance);", "irradiance = journeyBounce(journeyAt, journeyFacing, irradiance) * eveningLight(journeyAt);")
    // (A lamp is far smaller than the cells it is kept in: given back whole, it would be a cloud of light.)
    shader.fragmentShader = text.replace("seen += (1.0 - shut) * found.rgb;", "seen += (1.0 - shut) * min(found.rgb, vec3(0.55)) * eveningLight(from + way * far);")
  }
  material.customProgramCacheKey = () => `${key.call(material)}-evening`
}

// ---------------------------------------------------------------- steam, from the grate in the road
const SHEETS = 4
function steamGeometry() {
  const sheets = new THREE.InstancedBufferGeometry()
  const plane = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)
  sheets.index = plane.index
  sheets.setAttribute("position", plane.attributes.position)
  sheets.setAttribute("aSheet", new THREE.InstancedBufferAttribute(new Float32Array(SHEETS).map((_, index) => index), 1))
  sheets.instanceCount = SHEETS
  return sheets
}
const createSteam = (uniforms) => new THREE.ShaderMaterial({
  uniforms,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */ `
    attribute float aSheet;
    varying vec3 vAt;
    void main() {
      // Each sheet stands upright and turns to the visitor, one behind the other.
      vec3 foot = vec3(${GRATE.map((value) => value.toFixed(2)).join(", ")});
      vec2 to = normalize(cameraPosition.xz - foot.xz);
      vec3 at = foot + vec3(to.x, 0.0, to.y) * (aSheet - 1.5) * 0.2 + vec3(to.y, 0.0, -to.x) * (position.x * 4.4 + 0.5) + vec3(0.0, position.y * 4.2 + 0.01, 0.0);
      vAt = vec3(position.x * 4.4 + 0.5, position.y * 4.2, aSheet);
      gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uSeconds;
    uniform float uAmber;
    varying vec3 vAt;
    ${NOISE}
    void main() {
      // It leaves the iron narrow and quick, and is slowed, spread and carried off to one side.
      float up = vAt.y / 4.2;
      float lean = 1.15 * up * up + 0.13 * sin(uSeconds * 0.4 + up * 4.0 + vAt.z * 1.7) * up;
      float wide = mix(0.3, 1.25, pow(up, 0.62));
      float across = (vAt.x - lean) / wide;
      vec2 p = vec2((vAt.x - lean) * mix(1.9, 1.0, up), vAt.y * 1.05 - uSeconds * 0.55) + vAt.z * 7.3;
      float curl = cloud(p * 0.8 + vec2(0.0, uSeconds * 0.08));
      float fold = cloud(p * 1.35 + vec2(curl * 1.9, curl * 1.2));
      // Its edge is where the folds run out, not a line.
      float body = smoothstep(0.0, 0.42, fold - 0.3 - 0.55 * abs(across) * abs(across)) * smoothstep(0.0, 0.03, up) * pow(max(0.0, 1.0 - up), 1.25);
      vec3 light = mix(vec3(0.66, 0.36, 0.13) * uAmber, vec3(0.16, 0.4, 0.37), smoothstep(-0.9, 0.7, across + 1.1 * (fold - 0.5)));
      gl_FragColor = vec4(light * body * 0.26, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})

// ---------------------------------------------------------------- the last drops
// Each falls from its own place at its own interval, and leaves a ring where it lands. A few of
// those that land in the road also move what is seen in the water there (road.js).
const LANDING = DRIPS.filter(({ to }) => to === 0).slice(0, RINGS)
function dripGeometry(ring) {
  const all = new THREE.InstancedBufferGeometry()
  const plane = new THREE.PlaneGeometry(2, 2)
  all.index = plane.index
  all.setAttribute("position", plane.attributes.position)
  all.setAttribute("aFrom", new THREE.InstancedBufferAttribute(new Float32Array(DRIPS.flatMap(({ at, to }) => [...at, to])), 4))
  all.setAttribute("aBeat", new THREE.InstancedBufferAttribute(new Float32Array(DRIPS.flatMap(({ every, late }) => [every, late])), 2))
  all.instanceCount = DRIPS.length
  all.userData.ring = ring
  return all
}
const createDrips = (uniforms, ring) => new THREE.ShaderMaterial({
  uniforms,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */ `
    attribute vec4 aFrom;
    attribute vec2 aBeat;
    uniform float uSeconds;
    uniform float uShown;
    uniform float uPixel;
    varying vec3 vRing;
    void main() {
      float fall = sqrt(2.0 * (aFrom.y - aFrom.w) / 9.8);
      float t = mod(uSeconds + aBeat.y, aBeat.x);
      vec3 at = aFrom.xyz;
      ${ring ? /* glsl */ `
      float age = (t - fall) / 1.1;
      bool shown = age > 0.0 && age < 1.0;
      at.y = aFrom.w + 0.006;
      at.xz += position.xy * 0.17;
      vRing = vec3(position.xy, age);
      gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
      ` : /* glsl */ `
      bool shown = t < fall;
      at.y -= 4.9 * t * t;
      vec4 seen = viewMatrix * vec4(at, 1.0);
      float px = -seen.z * uPixel;
      float wide = max(0.0024, px * 0.55);
      seen.xy += position.xy * vec2(wide, max(wide, 0.006 + 0.07 * t));
      vRing = vec3(position.xy, 0.0024 / wide);
      gl_Position = projectionMatrix * seen;
      `}
      if (!shown || uShown < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vRing;
    void main() {
      ${ring ? /* glsl */ `
      float far = length(vRing.xy);
      float out1 = 0.08 + 0.86 * sqrt(vRing.z);
      float wide = 0.05 + 0.05 * vRing.z;
      float line = exp(-pow((far - out1) / wide, 2.0)) + 0.5 * exp(-pow((far - out1 * 0.62) / wide, 2.0));
      vec3 light = vec3(0.075, 0.066, 0.05) * line * pow(1.0 - vRing.z, 1.6) * (1.0 - smoothstep(0.92, 1.0, far));
      ` : /* glsl */ `
      vec3 light = vec3(0.75, 0.68, 0.52) * (1.0 - vRing.x * vRing.x) * (1.0 - vRing.y * vRing.y) * vRing.z;
      `}
      gl_FragColor = vec4(light, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})

// Each lamp as bright as its shop is lit.
function setLamps(scene) {
  let index = 0
  for (const light of scene.children) {
    if (!(light.isPointLight || light.isSpotLight)) continue
    const lamp = LAMPS[index++]
    if (lamp?.shop !== undefined) light.intensity = lamp.power * (lamp.tube ? LEVELS[lamp.shop].z : LEVELS[lamp.shop].w)
  }
}

export default function Evening({ lite }) {
  const scene = useThree((state) => state.scene)
  const air = useRef()
  const made = useMemo(() => {
    const time = { uSeconds: { value: 0 }, uShown: { value: 1 }, uPixel: { value: 0.001 }, uAmber: { value: 1 } }
    const rings = { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, 100, 0)) }
    const stills = { value: null }
    return {
      time,
      rings,
      stills,
      geometry: { panes: whole(PANES), floor: whole(FLOOR), steam: steamGeometry(), drops: dripGeometry(), rings: dripGeometry() },
      material: {
        // A window by night: nothing of its own but what it gives back, laid over what is behind it.
        panes: createMaterial("matte", { vertexColors: false, color: "#000000", roughness: 0.05, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
        floor: createRoad(rings, LEVELS, stills),
        steam: createSteam(time),
        drops: createDrips(time, false),
        rings: createDrips(time, true),
      },
      on: SHOPS.map(() => null), // when each was switched on: null while it is dark
      journey: null,
    }
  }, [])
  useEffect(() => () => {
    for (const [name, geometry] of Object.entries(made.geometry)) if (name !== "panes" && name !== "floor") geometry.dispose()
    Object.values(made.material).forEach((material) => material.dispose())
    made.taken?.dispose()
    made.stills.value = made.taken = null
  }, [made])

  // Before anything is compiled: every material of the world learns whose light it stands in.
  useLayoutEffect(() => {
    scene.traverse(({ material }) => material?.isMeshStandardMaterial && dimmed(material))
  }, [scene])

  // After the scene has set its lamps up (-5), before the picture.
  useFrame((state) => {
    const { t, journey, still, light } = getRide()
    if (!journey) return
    // No mirror, on a phone or a machine that cannot keep up: the road is given its stills.
    if ((lite || light) && !made.taken) {
      for (const level of LEVELS) level.z = level.w = 1
      setLamps(scene)
      air.current.visible = false
      made.taken = takeStills(state.gl, scene)
      made.stills.value = made.taken.texture
      air.current.visible = true
    }
    const now = state.clock.elapsedTime
    const cut = still || made.journey !== journey // nothing is lit in front of who has only just come
    made.journey = journey
    let amber = 0
    SHOPS.forEach((_, shop) => {
      const lit = !journey.lit || t >= journey.lit[shop]
      if (!lit) made.on[shop] = null
      else if (made.on[shop] === null) made.on[shop] = cut ? -LONG : now
      const [tube, bulb] = lit ? (cut ? [1, 1] : strike(now - made.on[shop])) : [0, 0]
      LEVELS[shop].z = tube
      LEVELS[shop].w = bulb
      if (lit && now - made.on[shop] < LONG) stirScene()
      amber += bulb / SHOPS.length
    })
    LANDING.forEach(({ at, to, every, late }, ring) => {
      const age = ((now + late) % every) - Math.sqrt((2 * (at[1] - to)) / 9.8)
      made.rings.value[ring].set(at[0], at[2], Math.max(0, age), age > 0 && !still ? 1 : 0)
    })
    setLamps(scene)
    made.time.uSeconds.value = now
    made.time.uShown.value = still ? 0 : 1
    made.time.uAmber.value = amber
    made.time.uPixel.value = (2 * Math.tan(THREE.MathUtils.degToRad(state.camera.fov / 2))) / (state.size.height * state.gl.getPixelRatio())
  }, -4)

  const { geometry, material } = made
  return (
    <>
      <mesh geometry={geometry.floor} material={material.floor} frustumCulled={false} receiveShadow />
      <mesh geometry={geometry.panes} material={material.panes} frustumCulled={false} renderOrder={1} />
      <group ref={air}>
        <mesh geometry={geometry.steam} material={material.steam} frustumCulled={false} renderOrder={2} />
        {!lite && <mesh geometry={geometry.rings} material={material.rings} frustumCulled={false} renderOrder={2} />}
        <mesh geometry={geometry.drops} material={material.drops} frustumCulled={false} renderOrder={3} />
      </group>
    </>
  )
}
