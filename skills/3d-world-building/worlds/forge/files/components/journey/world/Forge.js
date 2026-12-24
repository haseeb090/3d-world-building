"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { getRide } from "../store"
import { BOUNCE } from "./bounce"
import { seeded } from "./build"
import { lensAt } from "./focus"
import { coalsGeometry, heatLight, onionGeometry, rise, slateGeometry, steelGeometry } from "./forging"
import { poseTrack } from "./pose"
import { createCoals, createOnion, createSlate, createSteel, createWood, createWorn } from "./temper"
import { whole } from "./surfaces"
import { BENCH, FACE, HANDLE, HEARTH, HOLES, ONIONS, PANELS, PINS, STONE, WINDOW } from "./world"

// What the forge's pages bring into the scene: the steel, the worn face of the anvil, the slate, the
// coals, the panes of the window, and the sparks. All of it follows the journey's own `steel`: under
// each of these names a list of [moment, value] stops, eased between as `poses` are:
//   stage   which of its shapes the steel has, 0 the billet to 4 the ground knife (forging.js)
//   handle  how far off along the tang the handle still is
//   heat    [tang, middle, tip], 0 black to 1 yellow white
//   at, turn   where it lies, and `lift` how high it is held over that
//   ground  how far along the knife the stone has got (metres of it; past the tip it is all bare)
//   wet     how much water stands on it
//   strip   where along the blade the strip of light is seen in it (metres), from wherever the camera is
//   lights  how strong each of the world's PANELS is, 0 to 1 (the first three go over to the stone
//           with the steel: world.js STONE)
//   fire    how bright the hearth is, `dawn` the window, and `key` the lamp over the anvil
//   onions  whether they lie on the stone, 0 or 1
// A journey may also name `blows`: [[moment, how far along the bar, how hard], ...], each of which
// throws its sparks as the visitor comes past it.
const REST = { stage: 4, handle: 0, heat: [0, 0, 0], at: [0, 0, 0], lift: 0, turn: [0, 0, 0], ground: 3, wet: 0, strip: 0, lights: [1, 1, 1, 1, 1, 1], fire: 1, dawn: 0, key: 0, onions: 1 }

// ---------------------------------------------------------------- the sparks
const BURSTS = 6
const EACH = 90
const EMBERS = 44 // and as many that only rise from the hot steel, slowly, as long as it is hot
function sparksGeometry() {
  const count = BURSTS * EACH + EMBERS
  const [ends, seeds, bursts, index] = [[], [], [], []]
  const random = seeded(5)
  for (let spark = 0; spark < count; spark++) {
    const seed = [random(), random(), random(), (spark % EACH) / EACH]
    for (const [across, along] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
      ends.push(across, along, 0)
      seeds.push(...seed)
      bursts.push(Math.floor(spark / EACH))
    }
    const at = spark * 4
    index.push(at, at + 1, at + 2, at + 2, at + 1, at + 3)
  }
  const sparks = new THREE.BufferGeometry()
  sparks.setAttribute("position", new THREE.Float32BufferAttribute(ends, 3))
  sparks.setAttribute("aSeed", new THREE.Float32BufferAttribute(seeds, 4))
  sparks.setAttribute("aBurst", new THREE.Float32BufferAttribute(bursts, 1))
  sparks.setIndex(index)
  return sparks
}
const createSparks = (uniforms) => new THREE.ShaderMaterial({
  uniforms,
  transparent: true,
  blending: THREE.AdditiveBlending, // and it keeps its depth, or the lens would blur it with what is behind
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute vec4 aSeed;
    attribute float aBurst;
    uniform vec4 uBurst[${BURSTS}]; // where it began, and when
    uniform float uForce[${BURSTS}];
    uniform float uAge;
    uniform vec2 uView;
    uniform vec4 uRise; // from where to where along the anvil embers rise, from how high, how bright
    uniform float uFocus; // metres to what the lens is focused on, 0 where nothing is soft
    varying vec3 vLight;
    varying vec3 vEnds; // where across it and along it, and how long it is, all in its own widths
    const float DOWN = 6.5;
    // A spark's flight: thrown, slowed by the air, and once off the face of the anvil.
    vec3 flight(vec3 from, vec3 way, float t) {
      float run = (1.0 - exp(-1.5 * t)) / 1.5;
      vec3 p = from + way * run;
      p.y = from.y + way.y * t - 0.5 * DOWN * t * t;
      float land = (way.y + sqrt(max(way.y * way.y + 2.0 * DOWN * (from.y - 0.008), 0.0))) / DOWN;
      if (t > land) {
        vec2 there = from.xz + way.xz * (1.0 - exp(-1.5 * land)) / 1.5;
        if (abs(there.y) < 0.5 && there.x > -1.36 && there.x < 1.95) {
          float up = (DOWN * land - way.y) * 0.36, after = t - land;
          p.y = max(0.008, 0.008 + up * after - 0.5 * DOWN * after * after);
        }
      }
      return p;
    }
    // The least a spark is drawn, in pixels, at that distance: any finer and the lens, which takes
    // a point here and a point there, would make a pattern of it.
    float least(float sharp, float soft, float by, float z) {
      return uFocus > 0.0 ? mix(sharp, soft, smoothstep(0.02, by, abs(z - uFocus) / z)) : sharp;
    }
    // An ember's: up on the warm air, wandering.
    vec3 climb(float t) {
      float wide = min(1.0, t * 0.7);
      return vec3(mix(uRise.x, uRise.y, aSeed.y), uRise.z, 0.26 * (aSeed.z - 0.5)) + vec3(0.13 * wide * sin(t * 1.1 + aSeed.x * 40.0), t * mix(0.2, 0.5, aSeed.x), 0.1 * wide * cos(t * 0.9 + aSeed.y * 40.0));
    }
    void main() {
      if (aBurst > ${BURSTS - 0.5}) {
        float life = mix(2.4, 5.5, aSeed.z), age = mod(uAge + aSeed.x * 97.0, life), left = 1.0 - age / life;
        vec4 at = viewMatrix * vec4(climb(age), 1.0);
        float px = -at.z * uView.y, wide = mix(0.0035, 0.0075, aSeed.y * aSeed.y), drawn = max(wide * 1.6, px * least(2.2, 9.0, 0.4, -at.z));
        vEnds = vec3(position.x, position.y * 2.0 - 1.0, 0.0);
        at.xy += vEnds.xy * drawn;
        vLight = mix(vec3(3.2, 0.32, 0.015), vec3(8.0, 2.6, 0.3), left) * smoothstep(0.0, 0.12, 1.0 - left) * smoothstep(0.0, 0.5, left) * uRise.w * (wide / drawn);
        gl_Position = uRise.w > 0.01 ? projectionMatrix * at : vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
      vec4 burst = uBurst[int(aBurst + 0.5)];
      float force = uForce[int(aBurst + 0.5)];
      float age = uAge - burst.w - aSeed.w * 0.05;
      float life = mix(0.3, 1.15, aSeed.x * aSeed.x) * (0.6 + 0.4 * force);
      float turn = 6.2831853 * aSeed.y;
      float rise = mix(0.04, 1.05, aSeed.z * aSeed.z);
      vec3 way = vec3(cos(turn) * cos(rise), sin(rise), sin(turn) * cos(rise)) * mix(1.4, 6.4, fract(aSeed.x * 7.3 + aSeed.z)) * (0.35 + 0.65 * force);
      vec3 from = burst.xyz + vec3(cos(turn) * 0.12, 0.0, sin(turn) * 0.1);
      float left = 1.0 - age / life;
      bool shown = age > 0.0 && left > 0.0 && aSeed.w < force;
      vec4 head = viewMatrix * vec4(flight(from, way, max(age, 0.0)), 1.0);
      vec4 tail = viewMatrix * vec4(flight(from, way, max(age - 0.042, 0.0)), 1.0);
      vec4 at = mix(tail, head, position.y);
      vec2 along = head.xy / -head.z - tail.xy / -tail.z;
      vec2 over = length(along) > 1e-6 ? normalize(vec2(-along.y, along.x)) : vec2(1.0, 0.0);
      // Never finer than a pixel: what a thinner one would lose in width it loses in light.
      float px = -at.z * uView.y;
      float wide = 0.0034 * (0.5 + aSeed.z);
      float drawn = max(wide, px * least(1.1, 6.5, 0.16, -at.z));
      at.xy += over * position.x * drawn;
      at.xy += normalize(along + 1e-6) * (position.y * 2.0 - 1.0) * drawn;
      float q = length(along) * -at.z / drawn;
      vEnds = vec3(position.x, mix(-1.0, q + 1.0, position.y), q);
      vLight = shown ? mix(vec3(5.0, 0.7, 0.03), vec3(16.0, 8.0, 1.9), smoothstep(0.15, 0.85, left)) * smoothstep(0.0, 0.3, left) * (wide / drawn) : vec3(0.0);
      gl_Position = shown ? projectionMatrix * at : vec4(2.0, 2.0, 2.0, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vLight;
    varying vec3 vEnds;
    void main() {
      // Round at both ends, soft all round, and brightest at its head.
      float at = clamp(vEnds.y, 0.0, vEnds.z), within = max(0.0, 1.0 - length(vec2(vEnds.x, vEnds.y - at)));
      float shape = within * within * mix(1.0, 0.12 + 0.88 * at / max(vEnds.z, 0.001), step(0.001, vEnds.z));
      if (shape * vLight.r < 0.02) discard;
      gl_FragColor = vec4(vLight * shape, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})

// ---------------------------------------------------------------- the glow
// What hot steel lights in the air close round it: orange, whatever its own colour is, and stronger
// at the end that is hotter. One sheet through the middle of the bar, turned to the camera.
const createGlow = (uniforms) => new THREE.ShaderMaterial({
  uniforms,
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */ `
    uniform vec3 uMiddle;
    varying vec2 vFrom;
    void main() {
      vFrom = position.xy;
      gl_Position = projectionMatrix * vec4(uMiddle + position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec4 uEnds; // the two ends of the bar on the sheet
    uniform vec2 uStrong; // how much each gives
    varying vec2 vFrom;
    void main() {
      vec2 along = uEnds.zw - uEnds.xy;
      float share = clamp(dot(vFrom - uEnds.xy, along) / dot(along, along), 0.0, 1.0);
      float far = max(0.0, length(vFrom - uEnds.xy - along * share) - 0.1);
      float light = mix(uStrong.x, uStrong.y, share) * (max(0.0, exp(-far * 6.5) - 0.012) + 1.6 * exp(-far * 34.0));
      gl_FragColor = vec4(vec3(1.0, 0.24, 0.015) * light, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})

// ---------------------------------------------------------------- the window
// Only ever seen in the standing water: a pool of cool light with no edge to it, lying aslant.
const createPanes = (uniforms) => new THREE.ShaderMaterial({
  uniforms,
  vertexShader: /* glsl */ `
    varying vec2 vPane;
    void main() {
      vPane = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uDawn;
    varying vec2 vPane;
    void main() {
      vec2 at = vPane * 2.0 - 1.0;
      float across = (at.x - 0.5 * at.y) / 0.5, along = 0.5 + 0.5 * at.y;
      float light = pow(max(0.0, 1.0 - across * across), 1.6) * smoothstep(0.0, 0.16, along) * pow(max(0.0, 1.0 - along), 1.7);
      gl_FragColor = vec4(vec3(0.3, 0.5, 0.76) * light * (0.012 + uDawn), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})

// A softbox as bounce.js keeps one: its middle, its two half sides, its light.
function softbox({ at, to, size, color, power }) {
  const from = new THREE.Vector3(...at)
  const face = new THREE.Vector3(...to).sub(from).normalize()
  const right = new THREE.Vector3(0, 1, 0).cross(face).normalize()
  return { at: from, right: right.clone().multiplyScalar(size[0] / 2), up: face.clone().cross(right).multiplyScalar(size[1] / 2), colour: new THREE.Vector3(...new THREE.Color(color).toArray()).multiplyScalar(power) }
}

const on2 = new THREE.Vector3()

export default function Forge({ lite }) {
  const group = useRef()
  const steel = useRef()
  const handle = useRef()
  const glow = useRef()
  const hearth = useRef()
  const key = useRef()
  const halo = useRef()
  const larder = useRef()
  const tall = useThree(({ size }) => size.width < size.height)
  const onions = useMemo(() => Object.values(ONIONS).map((onion) => {
    const [x, z] = tall ? onion.tall : onion.at
    return new THREE.Vector4(x, z, onion.size, rise(x, z) + onion.size * 0.86)
  }), [tall])
  const made = useMemo(() => {
    const age = { value: 0 }
    const steelUniforms = { uHeat: { value: new THREE.Vector3() }, uBlow: { value: new THREE.Vector4(0.5, 0, 0, 0) }, uGround: { value: new THREE.Vector4(3, 0.02, 0, 0) }, uAge: age }
    const sparks = { uBurst: { value: Array.from({ length: BURSTS }, () => new THREE.Vector4(0, 0, 0, -100)) }, uForce: { value: new Array(BURSTS).fill(0) }, uAge: age, uView: { value: new THREE.Vector2(1, 1) }, uRise: { value: new THREE.Vector4() }, uFocus: { value: 0 } }
    const coals = { uFire: { value: 1 }, uAge: age }
    const panes = { uDawn: { value: 0 } }
    const slate = { uRing: { value: new THREE.Vector4(0, 0, 100, 0) }, uOnions: { value: [] } }
    const onion = { uGleam: { value: new THREE.Vector3() } }
    const glow = { uMiddle: { value: new THREE.Vector3() }, uEnds: { value: new THREE.Vector4() }, uStrong: { value: new THREE.Vector2() } }
    return {
      steelUniforms, sparks, coals, panes, glow, slate, onion, age,
      geometry: { steel: whole(steelGeometry()), face: whole(FACE), handle: whole(HANDLE), slate: whole(slateGeometry(lite ? 0.036 : 0.0225)), coals: coalsGeometry(), sparks: sparksGeometry(), ...Object.fromEntries(Object.entries(onionGeometry()).map(([name, geometry]) => [name, whole(geometry)])) },
      material: { steel: createSteel(steelUniforms, { lite }), worn: createWorn({ lite }), slate: createSlate(slate, { lite }), onion: createOnion(onion, { lite }), wood: createWood({ lite }), coals: createCoals(coals), sparks: createSparks(sparks), panes: createPanes(panes), glow: createGlow(glow) },
      // The light of the hot steel comes from inside it, so it must not stand in its own way: into
      // that light's shadows it draws nothing.
      unseen: new THREE.MeshDistanceMaterial({ depthWrite: false, colorWrite: false }),
      tracks: new WeakMap(),
      pose: {},
      ends: [new THREE.Vector3(), new THREE.Vector3()],
      strip: { on: new THREE.Vector3(), way: new THREE.Vector3(), face: new THREE.Vector3(), along: new THREE.Vector3() },
      panels: PANELS.map(softbox),
      stone: STONE.map((box) => box && softbox(box)),
      was: { t: 0, journey: null, next: 2, slot: 0, drop: 0 },
    }
  }, [lite])
  useEffect(() => () => {
    Object.values(made.geometry).forEach((geometry) => geometry !== FACE && geometry !== HANDLE && geometry.dispose())
    Object.values(made.material).forEach((material) => material.dispose())
    made.unseen.dispose()
  }, [made])

  // After the scene has set the camera and its light (-5), before the picture.
  useFrame((state, delta) => {
    const ride = getRide()
    const { journey, t } = ride
    if (!journey?.steel || !steel.current) return
    const { pose, was, sparks, steelUniforms } = made
    let tracks = made.tracks.get(journey.steel)
    if (!tracks) made.tracks.set(journey.steel, (tracks = Object.entries({ ...REST, ...journey.steel }).map(([name, stops]) => poseTrack(journey.steel[name] ? stops.map(([when, value, ease]) => [when, { [name]: value }, ease]) : [], { [name]: REST[name] }))))
    for (const read of tracks) read(t, pose)
    const now = ride.still ? 12 : state.clock.elapsedTime
    const carried = pose.at[2] > BENCH[2] - 1 // the steel has left the anvil for the stone
    made.age.value = now
    group.current.position.set(pose.at[0], pose.at[1] + pose.lift, pose.at[2])
    group.current.rotation.set(...pose.turn)
    handle.current.position.x = pose.handle
    handle.current.visible = pose.handle > -4
    group.current.updateMatrixWorld()

    // Its shape: two neighbouring stages mixed. The first is the mesh's own, the rest its morphs.
    const stage = Math.min(3.9999, Math.max(0, pose.stage))
    for (let target = 0; target < 4; target++) steel.current.morphTargetInfluences[target] = Math.max(0, 1 - Math.abs(stage - (target + 1)))
    if (pose.stage >= 4) steel.current.morphTargetInfluences.fill(0, 0, 3)

    const [tang, middle, tip] = pose.heat
    steelUniforms.uHeat.value.set(tang, middle, tip)
    steelUniforms.uGround.value.set(pose.ground, 0.02, pose.wet, Math.max(0, stage - 3))
    // Worked: its scale lies in thin plates, until it is cold and black.
    steelUniforms.uBlow.value.z = THREE.MathUtils.smoothstep(stage, 0.3, 1.9) - THREE.MathUtils.smoothstep(stage, 3.2, 3.9)
    made.coals.uFire.value = pose.fire
    made.panes.uDawn.value = pose.dawn

    // Its light on everything round it: from the middle of what is still hot.
    const weights = [tang, middle, middle, tip].map((heat) => Math.max(0, heat - 0.3) ** 2)
    const all = weights.reduce((sum, weight) => sum + weight, 1e-6)
    const long = [1.4, 2.04, 2.82, 3.16, 3.28]
    const reach = THREE.MathUtils.lerp(long[Math.floor(stage)], long[Math.ceil(stage)], stage % 1)
    const centre = weights.reduce((sum, weight, index) => sum + weight * [-0.36, -0.12, 0.12, 0.36][index], 0) / all
    const hot = [0, 0, 0]
    const one = [0, 0, 0]
    for (const heat of [tang, middle, middle, tip]) heatLight(heat, one).forEach((value, part) => (hot[part] += value / 4))
    const most = Math.max(...hot, 1e-4)
    // Over it: from inside it, the face would show the lamp and not the bar. In the light picture the
    // bar stops none of its light: there it hangs higher, and the light falls wider and softer.
    glow.current.position.set(centre * reach, lite ? 0.88 : 0.62, 0.02)
    glow.current.color.setRGB(hot[0] / most, (hot[1] / most) * 0.82, (hot[2] / most) * 0.6)
    glow.current.intensity = most * 2.6 * (1 + 0.6 * steelUniforms.uBlow.value.y) * (1 + 0.03 * Math.sin(now * 0.9))
    // One lamp from the front, over the anvil and then over the stone.
    const lamp = key.current
    lamp.position.set(...(carried ? [-4.6, 3.9, 14.2] : [-4.2, 5.2, 6.4]))
    lamp.target.position.set(carried ? -0.2 : 0, 0, carried ? BENCH[2] - 0.3 : 0)
    lamp.target.updateMatrixWorld()
    lamp.intensity = (carried ? 62 : 170) * pose.key

    // The glow round it, on a sheet that faces the camera.
    const { uMiddle, uEnds, uStrong } = made.glow
    const [from, to] = made.ends.map((end, index) => end.set((index - 0.5) * (reach - 0.2), [0.16, 0.1, 0.05, 0.03, 0.02][Math.round(stage)], 0).applyMatrix4(group.current.matrixWorld).applyMatrix4(state.camera.matrixWorldInverse))
    uMiddle.value.addVectors(from, to).multiplyScalar(0.5)
    uEnds.value.set(from.x - uMiddle.value.x, from.y - uMiddle.value.y, to.x - uMiddle.value.x, to.y - uMiddle.value.y)
    uStrong.value.set(heatLight((tang + middle) / 2, one)[0], heatLight(tip, one)[0]).multiplyScalar(0.022)
    halo.current.visible = most > 0.02
    hearth.current.intensity = 18 * pose.fire * (1 + 0.07 * Math.sin(now * 0.8) + 0.04 * Math.sin(now * 1.9))

    // The photographer's lights, each as strong as this moment wants it.
    const { panel } = BOUNCE
    if (panel.at.value.length === made.panels.length) made.panels.forEach((own, index) => {
      const box = carried && made.stone[index] ? made.stone[index] : own
      for (const side of ["at", "right", "up"]) panel[side].value[index].copy(box[side])
      panel.colour.value[index].copy(box.colour).multiplyScalar(pose.lights[index])
    })
    larder.current.visible = pose.onions > 0.5
    const half = onions[1]
    made.slate.uOnions.value = onions
    made.onion.uGleam.value.set(...PANELS[4].at).sub(on2.set(half.x, half.w, half.y + BENCH[2])).setLength(carried ? Math.min(1, pose.lights[4]) : 0)
    // A panel hung where the knife, as a mirror, shows it to this camera at that place on it.
    const { on, way, face, along } = made.strip
    const hang = (index, place, wide, high) => {
      steel.current.localToWorld(on.set(...place))
      face.set(0, 1, 0).transformDirection(group.current.matrixWorld)
      way.subVectors(on, state.camera.position).normalize().reflect(face)
      along.set(1, 0, 0).transformDirection(group.current.matrixWorld)
      along.addScaledVector(way, -along.dot(way)).normalize()
      panel.at.value[index].copy(on).addScaledVector(way, 2.2)
      panel.right.value[index].copy(along).multiplyScalar(wide / 2)
      panel.up.value[index].crossVectors(along, way).multiplyScalar(high / 2)
    }
    // A tall window looks down on the stone, which would show the whole of the long strip too. Over the
    // finished knife the strip is as wide again; and the handle and its pins are given a light of their
    // own, or they would have nothing to show but the dark.
    if (panel.at.value[3]) hang(3, [pose.strip + 0.05 * Math.sin(now * 0.4), 0.03, 0.04], PANELS[3].size[0] * (carried ? 1 + pose.key : 1), PANELS[3].size[1] * (tall ? 0.3 : 1))
    if (panel.at.value[5] && carried) hang(5, [PINS[1] + pose.handle, 0.13, -0.045], ...(tall ? [3.4, 0.34] : STONE[5].size))

    sparks.uRise.value.set(pose.at[0] - 0.34 * reach, pose.at[0] + 0.34 * reach, pose.at[1] + 0.3, THREE.MathUtils.smoothstep(middle, 0.5, 0.95))

    // Blows: each one passed on the way forward throws its sparks. A jump throws none.
    const throwSparks = (along, force) => {
      const from = new THREE.Vector3((along - 0.5) * reach, [0.31, 0.16, 0.09, 0.07, 0.03][Math.round(stage)], 0).applyMatrix4(group.current.matrixWorld)
      was.slot = (was.slot + 1) % BURSTS
      sparks.uBurst.value[was.slot].set(from.x, from.y, from.z, now)
      sparks.uForce.value[was.slot] = force
      steelUniforms.uBlow.value.x = along
      steelUniforms.uBlow.value.y = force * 0.16
    }
    const dim = Math.exp(-Math.min(delta, 0.1) * 5)
    steelUniforms.uBlow.value.y *= dim
    const moved = t - was.t
    if (!ride.still && was.journey === journey && moved > 0 && moved < 0.35) for (const [when, along, force = 1] of journey.blows || []) if (when > was.t && when <= t) throwSparks(along, force)
    // And hot steel at rest spits now and then: a flake of scale lets go.
    if (!ride.still && middle > 0.55 && now > was.next) {
      const roll = (now * 7.31) % 1
      throwSparks(0.25 + 0.5 * roll, 0.12 + 0.14 * ((now * 3.17) % 1))
      was.next = now + 1.3 + 2.2 * roll
    }
    // On the stone, a drop falls into the standing water every few seconds.
    if (!ride.still && carried && now > was.drop) {
      const roll = (now * 5.77) % 1
      made.slate.uRing.value.set(-0.6 + 2.6 * roll, 0.66 + 0.6 * ((now * 2.31) % 1), 0, 0.055)
      was.drop = now + 3.4 + 2.4 * roll
    }
    made.slate.uRing.value.z += Math.min(delta, 0.1)
    was.t = t
    was.journey = journey
    const { focus, blur } = lensAt(lite || ride.still ? null : journey.lens, t, (point) => state.camera.position.distanceTo(on.fromArray(point)))
    sparks.uFocus.value = blur ? focus : 0
    sparks.uView.value.set(1, (2 * Math.tan(THREE.MathUtils.degToRad(state.camera.fov / 2))) / (state.size.height * state.gl.getPixelRatio()))
  }, -4)

  const { geometry, material } = made
  return (
    <>
      <group ref={group}>
        <mesh ref={steel} args={[geometry.steel, material.steel]} customDistanceMaterial={made.unseen} castShadow receiveShadow frustumCulled={false} />
        <mesh ref={handle} geometry={geometry.handle} material={material.wood} castShadow receiveShadow />
        <pointLight ref={glow} castShadow={!lite} distance={9} decay={2} shadow-mapSize={[512, 512]} shadow-camera-near={0.05} shadow-camera-far={9} shadow-bias={-0.004} shadow-radius={3} />
      </group>
      <mesh geometry={geometry.face} material={material.worn} castShadow receiveShadow />
      <mesh geometry={HOLES}>
        <meshBasicMaterial color="#000000" side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geometry.slate} material={material.slate} position={BENCH} castShadow receiveShadow />
      <group ref={larder} position={BENCH}>
        {Object.entries(ONIONS).map(([name, { turn, size }], index) => <mesh key={name} geometry={geometry[name]} material={material.onion} position={[onions[index].x, onions[index].w, onions[index].y]} rotation={turn} scale={size} castShadow receiveShadow />)}
      </group>
      <mesh geometry={geometry.coals} material={material.coals} position={HEARTH} />
      <pointLight ref={hearth} position={[HEARTH[0], HEARTH[1] + 1.2, HEARTH[2] + 0.5]} color="#ff8434" distance={16} decay={2} />
      <spotLight ref={key} color="#b4cfee" angle={0.42} penumbra={1} decay={2} distance={16} castShadow={!lite} shadow-mapSize={[430, 430]} shadow-camera-near={2} shadow-bias={-0.0004} shadow-normalBias={0.012} />
      <mesh material={material.panes} position={[WINDOW.at[0], WINDOW.at[1] + WINDOW.size[1] / 2, WINDOW.at[2]]}>
        <planeGeometry args={WINDOW.size} />
      </mesh>
      <mesh geometry={geometry.sparks} material={material.sparks} frustumCulled={false} renderOrder={3} />
      <mesh ref={halo} material={material.glow} frustumCulled={false} renderOrder={4}>
        <planeGeometry args={[6, 3.4]} />
      </mesh>
    </>
  )
}
