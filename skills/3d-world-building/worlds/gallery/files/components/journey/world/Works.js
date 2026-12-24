"use client"

// What the museum shows that is not built into its walls: the paint on the canvases, the blades that
// hang, and the field of coloured light behind the last door. Every painting is two pictures of its
// own (public/works, drawn by a script): its colour, and its relief, which is how steeply the paint
// rises across the canvas and up it, and how thick it lies. So the paint takes the light of the room.
//
// Tide is also seen from a hand's width away. There its paint is raised for real, point by point,
// and one low light goes across it with the scroll, stopped by every ridge that stands in its way.
import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { asset } from "../asset"
import { getRide, holdAsset } from "../store"
import { BOUNCE } from "./bounce"
import { createMaterial, inWorld } from "./style"
import { whole } from "./surfaces"
import { BLADE, BOOK, CLOSE, DARK_ROOM, DOOR, FIELD, HANGS, PANELS, SETTING, WORKS } from "./world"

const loader = new THREE.TextureLoader()
function load(file, paint) {
  const release = holdAsset()
  const texture = loader.load(asset(file), release, undefined, release)
  if (paint) texture.colorSpace = THREE.SRGBColorSpace
  else texture.format = THREE.RedFormat
  texture.anisotropy = 8
  return texture
}

// ---------------------------------------------------------------- the paint
const HEAD = /* glsl */ `
  varying vec2 vPaint;
  varying vec3 vRight;
  varying vec3 vUp;
  varying vec3 vFace;
  uniform sampler2D uRelief;
  uniform vec2 uSize;
  uniform vec3 uRake; // the low light, as bright as it is
  uniform vec3 uRakeWay; // and where it comes from: right, up, out of the canvas
  float rowOf(sampler2D from, float row, vec2 at, float soft) { return textureLod(from, vec2(at.x, (row + clamp(at.y, 0.004, 0.996)) / 3.0), soft).r; }
  float rowSoft(sampler2D from, float row, vec2 at) { return texture2D(from, vec2(at.x, (row + clamp(at.y, 0.001, 0.999)) / 3.0)).r; }
  #ifdef CLOSE_TO
    uniform sampler2D uCloseColour;
    uniform sampler2D uCloseRelief;
    uniform sampler2D uNearColour;
    uniform sampler2D uNearRelief;
    uniform vec4 uEye; // where on the canvas the eye is let down to, and how near and how far it sees
    uniform vec4 uWay; // the same for the picture of the way there
    uniform float uRaise;
    // A picture made the way the eye has it: side over way ahead, and one over the way ahead.
    vec3 seenFrom(vec4 eye, float side, vec2 at) {
      float ahead = max(at.y * uSize.y - eye.y, 0.0001);
      vec2 on = vec2((at.x * uSize.x - eye.x) / (ahead * side) * 0.5 + 0.5, 1.0 - (1.0 / ahead - 1.0 / eye.w) / (1.0 / eye.z - 1.0 / eye.w));
      vec2 edge = smoothstep(vec2(0.0), vec2(0.05, 0.08), on) * smoothstep(vec2(0.0), vec2(0.05, 0.12), 1.0 - on);
      return vec3(on, edge.x * edge.y);
    }
    vec3 closeAt(vec2 at) {
      vec3 on = seenFrom(uEye, CLOSE_SIDE, at);
      return vec3(on.xy, on.z * (1.0 - smoothstep(0.42, 0.66, at.y * uSize.y - uEye.y))); // further ahead the other is the finer
    }
    vec3 nearAt(vec2 at) { return seenFrom(uWay, WAY_SIDE, at); }
  #endif
  // Metres of paint at a place, from a picture of it as coarse as 'soft' says.
  float paintAt(vec2 at, float soft) {
    #ifdef CLOSE_TO
      vec3 on = closeAt(at);
      float deep = 0.0;
      if (on.z < 1.0) {
        vec3 near = nearAt(at);
        if (near.z < 1.0) deep = rowOf(uRelief, 0.0, at, 0.0);
        if (near.z > 0.0) deep = mix(deep, rowOf(uNearRelief, 0.0, near.xy, soft), near.z);
      }
      if (on.z > 0.0) deep = mix(deep, rowOf(uCloseRelief, 0.0, on.xy, soft), on.z);
    #else
      float deep = rowOf(uRelief, 0.0, at, 0.0);
    #endif
    return deep * 0.016;
  }
`
const NORMAL = /* glsl */ `
  vec3 journeyPlain = inverseTransformDirection(normal, viewMatrix);
  vec2 slope = vec2(rowSoft(uRelief, 2.0, vPaint), rowSoft(uRelief, 1.0, vPaint));
  #ifdef CLOSE_TO
    vec3 nearOn = nearAt(vPaint);
    if (nearOn.z > 0.0) slope = mix(slope, vec2(rowSoft(uNearRelief, 2.0, nearOn.xy), rowSoft(uNearRelief, 1.0, nearOn.xy)), nearOn.z);
    vec3 closeOn = closeAt(vPaint);
    if (closeOn.z > 0.0) slope = mix(slope, vec2(rowSoft(uCloseRelief, 2.0, closeOn.xy), rowSoft(uCloseRelief, 1.0, closeOn.xy)), closeOn.z);
  #endif
  slope = (slope * 2.0 - 1.0) * 1.6;
  normal = normalize(vFace - vRight * slope.x - vUp * slope.y);
`
const RAKE = /* glsl */ `
  // Oil paint shines in its own colour. In white, seen from low down, it would be all sky, and its red pink.
  vec3 sheen = mix(vec3(1.0), diffuseColor.rgb / max(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), 0.05), 0.8);
  if (uRake.r > 0.001) {
    // Whether anything stands between here and the light: along its way, a little higher each step.
    float open = 1.0;
    float flatly = length(uRakeWay.xy);
    vec2 way = uRakeWay.xy / flatly / uSize;
    float climb = uRakeWay.z / flatly;
    float from = paintAt(vPaint, 0.0) + 0.0002;
    float most = min(0.018 / climb, 0.14);
    for (int i = 1; i <= RAKE_STEPS; i++) {
      float share = float(i) / float(RAKE_STEPS);
      float far = most * share * share;
      // Read as softly as the steps are long, or each step would leave a line of its own.
      float over = paintAt(vPaint + way * far, max(0.0, log2(most * share * 60.0))) - from - climb * far;
      open = min(open, 1.0 - smoothstep(0.0, 0.0003 + 0.035 * far, over));
    }
    IncidentLight rake;
    rake.color = uRake * open;
    rake.direction = normalize(vRight * uRakeWay.x + vUp * uRakeWay.y + vFace * uRakeWay.z);
    rake.visible = true;
    vec3 shone = reflectedLight.directSpecular;
    RE_Direct(rake, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    vec3 glare = (reflectedLight.directSpecular - shone) * 0.07;
    reflectedLight.directSpecular = shone + glare * sheen * vec3(1.0, 1.08, 0.8) / (1.0 + glare.g); // gold, and never so bright as to go pale
  }
  #include <lights_fragment_end>
  reflectedLight.indirectSpecular *= sheen * 0.45;
`
const SHEET = 1.2 // metres to each side, for every metre ahead, of what is raised for real
function paint(uniforms, { close = false, lite = false } = {}) {
  const material = new THREE.MeshStandardMaterial({ map: uniforms.colour, roughness: 0.46 })
  material.defines = { ...material.defines, RAKE_STEPS: lite ? 14 : 28, ...(close ? { CLOSE_TO: "", CLOSE_SIDE: CLOSE.side.toFixed(3), WAY_SIDE: CLOSE.way.side.toFixed(3), SHEET_SIDE: SHEET.toFixed(3) } : {}) }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms.given)
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${HEAD}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
  vPaint = uv;
  vRight = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));
  vUp = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));
  vFace = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));
  #ifdef CLOSE_TO
    // No finer than the sheet can follow, and flat again at its sides.
    float beside = abs(uv.x * uSize.x - uEye.x) / (max(uv.y * uSize.y - uEye.y, 0.0001) * SHEET_SIDE);
    transformed.z += 0.0008 + paintAt(uv, 1.7) * uRaise * (1.0 - smoothstep(0.9, 1.0, beside));
  #endif`)
    shader.fragmentShader = shader.fragmentShader
      .replace("#define JOURNEY_MIRROR", "") // the floor alone has a reflection, and a material may read no more than 16 pictures
      .replace("#include <common>", `#include <common>\n${HEAD}`)
      .replace("#include <map_fragment>", `#include <map_fragment>
  #ifdef CLOSE_TO
    vec3 nearColour = nearAt(vPaint);
    if (nearColour.z > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(uNearColour, nearColour.xy).rgb, nearColour.z);
    vec3 closeColour = closeAt(vPaint);
    if (closeColour.z > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(uCloseColour, closeColour.xy).rgb, closeColour.z);
  #endif`)
      .replace("vec3 journeyPlain = inverseTransformDirection(normal, viewMatrix);", NORMAL)
      .replace("#include <lights_fragment_end>", RAKE)
  }
  material.customProgramCacheKey = () => `gallery-paint-${close}-${lite}`
  return inWorld(material)
}

// The sheet that is raised: fine under the eye, wider and wider apart toward the horizon and the sides.
// It begins nearer than the finest picture does: a phone, held upright, sees further down.
function relief([w, h], rows, columns) {
  const { foot: [x, y], far } = CLOSE
  const near = 0.15
  const at = []
  const uv = []
  const index = []
  for (let row = 0; row <= rows; row++) {
    const ahead = near * (far / near) ** (row / rows)
    for (let column = 0; column <= columns; column++) {
      const aside = (column / columns) * 2 - 1
      const [px, py] = [x + ahead * SHEET * aside * (0.55 + 0.45 * aside * aside), y - ahead]
      at.push(px - w / 2, h / 2 - py, 0)
      uv.push(px / w, 1 - py / h)
      if (row < rows && column < columns) {
        const one = row * (columns + 1) + column
        index.push(one, one + 1, one + columns + 2, one, one + columns + 2, one + columns + 1)
      }
    }
  }
  const sheet = new THREE.BufferGeometry()
  sheet.setAttribute("position", new THREE.Float32BufferAttribute(at, 3))
  sheet.setAttribute("normal", new THREE.Float32BufferAttribute(at.map((_, axis) => (axis % 3 === 2 ? 1 : 0)), 3))
  sheet.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
  sheet.setIndex(index)
  return whole(sheet)
}

// ---------------------------------------------------------------- the field of light
// The colours it goes through and back, from the hottest to the deepest.
const HUES = ["#f01c04", "#f04a05", "#f09a12", "#2f9a5c", "#087084", "#1230d8"].map((hue) => new THREE.Color(hue))
const FIELD_VERTEX = /* glsl */ `
  attribute float away;
  varying vec2 vOn;
  varying float vAway;
  varying vec3 vAt;
  void main() {
    vOn = uv;
    vAway = away;
    vAt = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const FIELD_FRAGMENT = /* glsl */ `
  varying vec2 vOn;
  varying float vAway;
  varying vec3 vAt;
  uniform vec3 uHues[6];
  uniform float uAt;
  uniform float uSlow;
  uniform vec3 uField[2]; // where it is, and how large
  vec3 hue(float at) {
    float x = clamp(at, 0.0, 0.9999) * 5.0;
    int one = int(x);
    return mix(uHues[one], uHues[one + 1], smoothstep(0.0, 1.0, x - float(one)));
  }
  void main() {
    vec2 on = vOn;
    float seen = 1.0;
    float covers = 1.0;
    #ifdef IN_FLOOR
      // What the dark floor gives back of it, the softer the further off the field stands.
      vec3 way = reflect(normalize(vAt - cameraPosition), vec3(0.0, 1.0, 0.0));
      float far = (uField[0].x - vAt.x) / max(way.x, 0.001);
      on = ((vAt + way * far).zy - uField[0].zy) / uField[1].xy + 0.5;
      vec2 edge = smoothstep(-0.04 - 0.02 * vec2(far), 0.04 + 0.02 * vec2(far), 0.5 - abs(on - 0.5));
      seen = edge.x * edge.y * (0.04 + 0.42 * pow(1.0 - way.y, 4.0));
      covers = 0.75;
    #endif
    vec2 q = on * 2.0 - 1.0;
    // One colour at its foot and the next one over it, and the line where they meet never still.
    float rise = on.y + 0.09 * sin(q.x * 1.9 + uSlow * 0.61) + 0.05 * sin(q.x * 3.7 - uSlow * 0.43);
    vec3 light = hue(uAt + 0.2 * smoothstep(0.05, 0.95, rise));
    light *= 0.42 + 0.44 * exp(-1.1 * dot(q * vec2(0.8, 0.9), q * vec2(0.8, 0.9)));
    if (vAway > 0.0) light *= 0.42 - 0.3 * vAway; // the sides of the opening, lit by it from beside
    gl_FragColor = vec4(light * seen, covers); // as bright as it can be and keep its colour
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
// The field, and the four sides of the opening it lies in, out to the face of the wall.
function opening([w, h], deep) {
  const field = new THREE.PlaneGeometry(w, h)
  const ring = [[0, 0], [1, 0], [1, 1], [0, 1]]
  const [at, uv, away] = [[...field.attributes.position.array], [...field.attributes.uv.array], [0, 0, 0, 0]]
  const index = [...field.index.array]
  ring.forEach((one, side) => {
    const next = ring[(side + 1) % 4]
    const first = away.length
    for (const [[u, v], out] of [[one, 0.001], [next, 0.001], [next, 1], [one, 1]]) {
      at.push((u - 0.5) * (w - 0.004), (v - 0.5) * (h - 0.004), out * deep)
      uv.push(u, v)
      away.push(out)
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  })
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(at, 3))
  built.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
  built.setAttribute("away", new THREE.Float32BufferAttribute(away, 1))
  built.setIndex(index)
  return built
}
const SEEN = new THREE.Color()
const hueAt = (at) => {
  const x = Math.min(0.9999, Math.max(0, at)) * 5
  const one = Math.floor(x)
  const u = x - one
  return SEEN.copy(HUES[one]).lerp(HUES[one + 1], u * u * (3 - 2 * u))
}
const ROUND = 130 // seconds, there and back
const ahead = new THREE.Vector3()
const { x: [x0, x1], z: [z0, z1] } = DARK_ROOM

const ease = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b)

export default function Works({ lite }) {
  const raised = useRef()
  const hanging = useRef()
  const nudge = useRef(0)

  const made = useMemo(() => {
    const light = { uRake: { value: new THREE.Color(0) }, uRakeWay: { value: new THREE.Vector3(-1, 0, 0.2) } }
    const hung = WORKS.map(({ id, at, turn, size }) => {
      const uniforms = { colour: load(`/works/${id}.webp`, true), given: { uRelief: { value: load(`/works/${id}-relief.webp`) }, uSize: { value: new THREE.Vector2(...size) }, ...light } }
      const one = { id, at, turn, geometry: whole(new THREE.PlaneGeometry(...size)), material: paint(uniforms, { lite }) }
      if (id !== CLOSE.id) return one
      const seen = ({ foot, near, far }) => ({ value: new THREE.Vector4(foot[0], size[1] - foot[1], near, far) })
      const eye = {
        uNearColour: { value: load(`/works/${id}-near.webp`, true) }, uNearRelief: { value: load(`/works/${id}-near-relief.webp`) }, uWay: seen(CLOSE.way),
        uCloseColour: { value: load(`/works/${id}-close.webp`, true) }, uCloseRelief: { value: load(`/works/${id}-close-relief.webp`) }, uEye: seen(CLOSE),
        uRaise: { value: 0 },
      }
      return { ...one, eye, size, sheet: relief(size, lite ? 260 : 620, lite ? 140 : 320), near: paint({ ...uniforms, given: { ...uniforms.given, ...eye } }, { close: true, lite }) }
    })
    const lit = { vertexShader: FIELD_VERTEX, fragmentShader: FIELD_FRAGMENT, uniforms: { uHues: { value: HUES }, uAt: { value: 0 }, uSlow: { value: 0 }, uField: { value: [new THREE.Vector3(...FIELD.at), new THREE.Vector3(...FIELD.size, 0)] } } }
    return {
      hung, light,
      blade: createMaterial(),
      study: createMaterial("matte", { vertexColors: false, map: hung.find(({ eye }) => eye).material.map, roughness: 0.95 }),
      opening: opening(FIELD.size, FIELD.deep),
      field: new THREE.ShaderMaterial({ side: THREE.DoubleSide, ...lit }),
      floor: new THREE.ShaderMaterial({ defines: { IN_FLOOR: "" }, premultipliedAlpha: true, transparent: true, depthWrite: false, ...lit }),
    }
  }, [lite])
  useEffect(() => () => {
    for (const { geometry, material, sheet, near } of made.hung) for (const thing of [geometry, material, material.map, sheet, near]) thing?.dispose()
    made.blade.dispose()
    made.study.dispose()
    made.opening.dispose()
    made.field.dispose()
    made.floor.dispose()
  }, [made])
  const tide = made.hung.find(({ eye }) => eye)

  useFrame(({ gl, camera, clock }) => {
    const ride = getRide()
    const { t, journey, still } = ride
    const seconds = clock.elapsedTime

    // A change of page walks on through the next door where that is in sight, and else the way one is facing.
    if (journey?.leave) journey.leave.toward = journey.leave.seen(t) ? journey.leave.door : camera.getWorldDirection(ahead).add(camera.position).toArray()

    // The low light on Tide, and how far its paint is raised: only as the visitor comes near.
    const raking = journey?.raking
    const u = raking ? THREE.MathUtils.clamp((t - raking.from) / (raking.to - raking.from), 0, 1) : 0
    const on = raking ? ease(raking.from - 0.08, raking.from + 0.06, t) * (1 - ease(raking.to - 0.06, raking.to + 0.08, t)) : 0
    const turn = THREE.MathUtils.lerp(...(raking?.turn || [0, 0]), u)
    const low = THREE.MathUtils.lerp(...(raking?.low || [0, 0]), 0.5 - 0.5 * Math.cos(u * Math.PI * 2))
    made.light.uRakeWay.value.set(Math.cos(turn) * Math.cos(low), Math.sin(turn) * Math.cos(low), Math.sin(low))
    made.light.uRake.value.set("#ffecd2").multiplyScalar(on * (raking?.power || 0))
    const off = Math.abs(camera.position.x - tide.at[0])
    tide.eye.uRaise.value = 1 - ease(0.7, 2, off)
    raised.current.visible = off < 2

    // The blades turn, each at its own slow pace, and their shadows with them.
    HANGS.blades.forEach(({ from, pace }, index) => (hanging.current.children[index].rotation.y = from + (still ? 0 : seconds * pace)))
    if (!still && !lite && gl.shadowMap.enabled && Math.abs(camera.position.x - HANGS.at[0]) < 5) gl.shadowMap.needsUpdate = true

    // The field: out from red to blue and back by the same way, and the room is lit by it.
    const at = 0.4 - 0.4 * Math.cos((seconds / ROUND) * Math.PI * 2)
    made.field.uniforms.uAt.value = at
    made.field.uniforms.uSlow.value = seconds
    const colour = hueAt(at + 0.1)
    BOUNCE.panel.colour.value[0]?.set(colour.r, colour.g, colour.b).multiplyScalar(PANELS[0].power * (lite ? 3.4 : 1))
    // The lighter picture's larger cells let more of the day through, and its floors give back the sky
    // even under a roof: so there both are held down, and the field, which has no floor to shine in, is raised.
    if (lite) {
      BOUNCE.gain.value = SETTING.bounce * 0.5
      for (const sky of [BOUNCE.high, BOUNCE.low]) sky.value.multiplyScalar(0.3)
    }
    // The light that comes off things is worked out again only when the hour changes: it is told so
    // by a hair of daylight, on and off, too little to be seen.
    if (journey?.relit && !still) {
      const tick = Math.floor(seconds / (lite ? 4 : 1.5)) % 2
      if (tick !== nudge.current) {
        nudge.current = tick
        journey.relit(tick)
      }
    }
  }, -4)

  return (
    <>
      {made.hung.map(({ id, at, turn, geometry, material }) => <mesh key={id} geometry={geometry} material={material} position={at} rotation-y={turn} receiveShadow />)}
      <mesh ref={raised} geometry={tide.sheet} material={tide.near} position={tide.at} rotation-y={tide.turn} receiveShadow visible={false} />
      <group position={BOOK.at} rotation-y={BOOK.turn}>
        <mesh position={BOOK.study.at} rotation-x={-Math.PI / 2} material={made.study} receiveShadow><planeGeometry args={BOOK.study.size} /></mesh>
      </group>
      <group ref={hanging} position={HANGS.at}>
        {HANGS.blades.map(({ y, size }) => <mesh key={y} geometry={BLADE} material={made.blade} position-y={y} scale={size} castShadow />)}
      </group>
      <mesh position={FIELD.at} rotation-y={-Math.PI / 2} geometry={made.opening} material={made.field} />
      {/* The lighter picture has no mirror for its floors: the room's, and that in its doorway. */}
      {lite && [[x0, x1, z0, z1], [x0 - 0.8, x0, -DOOR.width / 2, DOOR.width / 2]].map(([a, b, c, d]) => <mesh key={a} position={[(a + b) / 2, 0.003, (c + d) / 2]} rotation-x={-Math.PI / 2} material={made.floor}><planeGeometry args={[b - a, d - c]} /></mesh>)}
    </>
  )
}
