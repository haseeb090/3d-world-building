"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useRef, useState } from "react"
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { asset } from "../asset"
import { CAT, cat, lights, spool } from "./booth"
import { getRide } from "../store"
import { ramp } from "../journeys/rig"
import { createBuilder } from "./build"
import { CURTAIN, HUNG } from "./curtain"
import { FILM, PICTURE, SCREEN_LIGHT, SHOW, THROWN, createBeam, createFilm } from "./film"
import { coves, end, seat } from "./hall"
import { BUTTONED, COVE_LIGHT, HALL_LIGHT, STREET_LIGHT, createFront, lightBy } from "./lit"
import { buildAhead } from "./once"
import { PICTURE as DARKROOM } from "./Picture"
import { SECONDS, createMaterial } from "./style"
import { whole } from "./surfaces"
import { BUILT, BULBS, DOORS, ENDS, MACHINE, OPEN, PANES, POSTERS, REELS, SCREEN, SEATS, VELVET, WINDOWS } from "./world"

const smooth = THREE.MathUtils.smoothstep
const stand = new THREE.Object3D()
stand.rotation.order = "YXZ"
function many(geometry, material, spots) {
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length)
  spots.forEach(({ at, turn = 0, size = 1 }, index) => {
    stand.position.set(...at)
    if (Array.isArray(turn)) stand.rotation.set(...turn)
    else stand.rotation.set(0, turn, 0)
    stand.scale.setScalar(size)
    stand.updateMatrix()
    mesh.setMatrixAt(index, stand.matrix)
  })
  mesh.frustumCulled = false
  return mesh
}

// The bulbs of the marquee: a globe in a gold cup, drawn many times.
function bulb() {
  const globe = new THREE.SphereGeometry(0.046, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.62).translate(0, 0.05, 0)
  const cup = new THREE.LatheGeometry([[0.03, 0.002], [0.07, 0.014], [0.082, 0.03]].map(([x, y]) => new THREE.Vector2(x, y)), 10)
  for (const [part, lit] of [[globe, 1], [cup, 0]]) part.setAttribute("aLit", new THREE.BufferAttribute(new Float32Array(part.attributes.position.count).fill(lit), 1))
  return mergeGeometries([globe, cup])
}
const BULB = {
  vertexShader: /* glsl */ `
    attribute float aLit;
    attribute float aPhase;
    uniform float uSeconds;
    varying float vLit;
    varying float vLevel;
    varying vec3 vFacing;
    varying vec3 vAt;
    void main() {
      vLit = aLit;
      // The light runs along them slowly, and never all the way down.
      float wave = 0.5 + 0.5 * sin(aPhase * 2.2 - uSeconds * 1.1);
      vLevel = 0.62 + 0.38 * wave * wave;
      vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vAt = at.xyz;
      vFacing = normalize(mat3(instanceMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * at;
    }`,
  fragmentShader: /* glsl */ `
    varying float vLit;
    varying float vLevel;
    varying vec3 vFacing;
    varying vec3 vAt;
    void main() {
      vec3 toEye = normalize(cameraPosition - vAt);
      float lean = abs(dot(normalize(vFacing), toEye));
      vec3 glass = mix(vec3(1.0, 0.48, 0.09), vec3(1.0, 0.79, 0.36), lean * lean) * (0.9 + 2.6 * lean * lean * lean);
      vec3 cup = vec3(0.9, 0.45, 0.11) * (0.16 + 0.75 * pow(lean, 3.0));
      gl_FragColor = vec4(mix(cup, glass, vLit) * vLevel, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}

const SHEET = {
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    uniform vec2 uShow;
    ${FILM}
    void main() {
      vec2 edge = smoothstep(vec2(0.0), vec2(0.004), min(vUv, 1.0 - vUv));
      gl_FragColor = vec4(filmAt(vUv) * uShow.x * 1.8 * edge.x * edge.y, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}

// The glass of the front: a sun and falling water etched in the doors, lit from the foyer behind
// them; the leaded windows over the marquee; and the posters in their cases under a lamp.
function glass() {
  const panes = [...PANES.map((pane) => ({ ...pane, kind: -1 })), ...WINDOWS.map((pane) => ({ ...pane, kind: -2, mirror: 1 })), ...POSTERS.map((poster) => ({ ...poster, kind: poster.index, mirror: 1 }))]
  const geometry = new THREE.BufferGeometry()
  const [places, spots, kinds] = [[], [], []]
  for (const { at, across, up, kind, lit, mirror } of panes) {
    const corner = (u, v) => at.map((value, axis) => value + across[axis] * u + up[axis] * v)
    // The two leaves of a door are wound opposite ways.
    for (const [u, v] of mirror < 0 ? [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      places.push(...corner(u, v))
      spots.push(u, v)
      kinds.push(kind, lit)
    }
  }
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(places, 3))
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(spots, 2))
  geometry.setAttribute("aKind", new THREE.Float32BufferAttribute(kinds, 2))
  const posters = new THREE.TextureLoader().load(asset("/cinema/posters.webp"))
  posters.colorSpace = THREE.SRGBColorSpace
  posters.anisotropy = 8
  const material = new THREE.ShaderMaterial({ ...GLASS, side: THREE.DoubleSide, uniforms: { uPosters: { value: posters } } })
  material.addEventListener("dispose", () => posters.dispose())
  return new THREE.Mesh(geometry, material)
}
const GLASS = {
  vertexShader: /* glsl */ `
    attribute vec2 aKind;
    varying vec2 vUv;
    varying vec2 vKind;
    void main() { vUv = uv; vKind = aKind; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    varying vec2 vKind;
    uniform sampler2D uPosters;
    float line(float value, float wide) { float soft = fwidth(value) + 0.0001; return 1.0 - smoothstep(wide - soft, wide + soft, abs(value)); }
    // One such line in the middle of every whole step. (fwidth of a fract() jumps at each step, and leaves a dotted seam.)
    float lines(float value, float wide) { float soft = fwidth(value) + 0.0001; return 1.0 - smoothstep(wide - soft, wide + soft, abs(fract(value) - 0.5)); }
    void main() {
      vec3 seen;
      vec2 sheet = vec2((clamp(vUv.x, 0.004, 0.996) + max(vKind.x, 0.0)) * 0.25, vUv.y);
      vec3 poster = texture2D(uPosters, sheet).rgb;
      if (vKind.x > -0.5) seen = poster * vec3(1.0, 0.9, 0.72) * (0.3 + 0.95 * exp(-(1.0 - vUv.y) * 1.5)) * vKind.y;
      else if (vKind.x < -1.5) {
        // Chevrons of amber glass in a border of sea green, a lamp behind them.
        vec2 p = vec2(abs(vUv.x - 0.5) * 0.78, vUv.y * 1.96);
        float rim = min(0.39 - p.x, min(p.y, 1.96 - p.y));
        float step1 = (p.y + 0.62 * p.x) / 0.235;
        float which = mod(floor(step1), 3.0);
        vec3 pane = which < 0.5 ? vec3(0.95, 0.5, 0.07) : which < 1.5 ? vec3(0.8, 0.3, 0.025) : vec3(1.0, 0.68, 0.2);
        pane = mix(pane, vec3(1.0, 0.76, 0.3), step(p.x, 0.055));
        pane = mix(pane, vec3(0.02, 0.36, 0.31), step(rim, 0.075));
        float leads = max(max(line(rim - 0.075, 0.007), line(rim, 0.012)), max(line(p.x - 0.055, 0.006), lines(step1 + 0.5, 0.024) * step(0.055, p.x) * step(0.075, rim)));
        float lamp = 0.24 + 0.86 * exp(-p.x * p.x * 9.0 - (p.y - 0.62) * (p.y - 0.62) * 1.5);
        seen = mix(pane * lamp, vec3(0.016, 0.01, 0.005), leads);
      }
      else {
        // Metres from the edge where the two leaves meet, and from the foot.
        vec2 p = vec2((1.0 - vUv.x) * 0.66, vUv.y * 2.13);
        vec2 q = p - vec2(0.0, 1.36);
        float r = length(q), a = atan(q.x, q.y) / 3.14159;
        float etched = line(r - 0.13, 0.13) * 0.9;
        float reach = mod(floor(a * 11.0), 2.0) < 0.5 ? 0.66 : 0.48;
        etched = max(etched, step(0.17, r) * step(r, reach) * step(a, 0.62) * lines(a * 11.0, 0.27));
        etched = max(etched, line(r - 0.7, 0.012) * step(a, 0.62));
        // Water falling in steps under it.
        float fall = p.y + 0.55 * p.x;
        for (int k = 0; k < 4; k++) etched = max(etched, line(p.x - 0.05 - float(k) * 0.12, 0.026) * step(fall, 1.12 - float(k) * 0.16) * step(0.2, p.y));
        etched = max(etched, line(p.y - 0.16, 0.014));
        vec2 rim = min(p, vec2(0.66, 2.13) - p);
        etched = max(etched, line(min(rim.x + step(p.x, 0.3), rim.y) - 0.045, 0.007));
        vec3 room = mix(vec3(0.2, 0.066, 0.01), vec3(0.95, 0.5, 0.115), smoothstep(-0.2, 1.0, vUv.y)) * (0.5 + 0.5 * vUv.x);
        seen = room * mix(0.34, 1.15, etched) * vKind.y;
      }
      gl_FragColor = vec4(seen, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}

function curtains() {
  // A flat sheet of velvet as long as its cloth; where it hangs is worked out from s and v.
  const c = createBuilder({ edge: 0 })
  const [across, down] = [220, 36]
  const { cloth, top } = CURTAIN
  for (const side of [-1, 1]) c.skin(Array.from({ length: down + 1 }, (_, row) => Array.from({ length: across + 1 }, (_, k) => [(k / across) * cloth, -(row / down) * top, side])), { fine: 1, flip: side > 0, ...VELVET, color: "#7a0819" })
  const geometry = c.geometry()
  const { position } = geometry.attributes
  const hung = new Float32Array(position.count * 3)
  for (let k = 0; k < position.count; k++) hung.set([position.getX(k) / cloth, -position.getY(k) / top, position.getZ(k)], k * 3)
  geometry.setAttribute("aHung", new THREE.BufferAttribute(hung, 3))
  return geometry
}
const CLOTH = {
  vertexHead: `attribute vec3 aHung; varying vec3 vHung; ${HUNG}`,
  vertexNormal: /* glsl */ `
    vec3 hung = hungAt(aHung.x, aHung.y, aHung.z);
    vec3 objectNormal = normalize(cross(hungAt(aHung.x + 0.0012, aHung.y, aHung.z) - hungAt(aHung.x - 0.0012, aHung.y, aHung.z), hungAt(aHung.x, aHung.y + 0.004, aHung.z) - hungAt(aHung.x, aHung.y - 0.004, aHung.z)));
    if (objectNormal.z < 0.0) objectNormal = -objectNormal;
  `,
  vertexPlace: "vec3 transformed = hung;",
  vertex: "vHung = aHung;",
  head: "varying vec3 vHung;",
  before: /* glsl */ `
    // Along the hem two gold braids, and a fringe under them.
    float hem = (1.0 - vHung.y) * 8.1;
    if (hem < 0.56) {
      float strand = 0.5 + 0.5 * sin(vHung.x * 2600.0);
      float braid = step(0.44, hem) + step(0.17, hem) * step(hem, 0.25);
      float fringe = step(hem, 0.17);
      if (braid + fringe > 0.0) {
        float far = smoothstep(0.0, 1.0, fwidth(vHung.x) * 700.0);
        diffuseColor.rgb = vec3(0.62, 0.34, 0.07) * mix(mix(0.35, 1.0, strand), 0.68, far) * (braid > 0.0 ? 1.0 : 0.72);
        roughnessFactor = 0.42;
        metalnessFactor = 0.35;
        journeySheen = 0.0;
      }
    }
  `,
  body: /* glsl */ `
    // The footlights along the lip of the stage: strong at the hem, gone by the rail.
    {
      vec3 to = vec3(clamp(journeyAt.x, -5.6, 5.6), 0.3, -30.0) - journeyAt;
      float d = length(to);
      vec3 light = vec3(1.0, 0.66, 0.34) * uFeet * 7.0 * max(dot(journeyFacing, to) / d * 0.8 + 0.2, 0.0) / (d + 0.3) / (0.6 + 0.28 * d);
      float valley = 0.16 + 0.84 * smoothstep(-0.22, 0.17, journeyAt.z - ${CURTAIN.z.toFixed(3)});
      reflectedLight.directDiffuse += light * valley * material.diffuseContribution;
      // And what is thrown on it from the ceiling, while the hall is lit.
      reflectedLight.directDiffuse += vec3(1.0, 0.76, 0.46) * uHouse * 1.5 * valley * max(dot(journeyFacing, normalize(vec3(0.0, 9.0, -20.0) - journeyAt)), 0.0) * material.diffuseContribution;
      reflectedLight.indirectDiffuse *= valley;
      // The picture falls on the folds until they are out of its way.
      vec3 on = palaceThrown(journeyAt);
      vec2 edge = 1.0 - smoothstep(0.985, 1.0, abs(on.xy));
      vec3 thrown = textureLod(uFilm, on.xy * 0.5 + 0.5, 0.0).rgb * uShow.x * edge.x * edge.y;
      reflectedLight.directDiffuse += thrown * max(dot(journeyFacing, normalize(PORT - journeyAt)), 0.0) * (material.diffuseContribution * 1.7 + 0.05);
    }
  `,
  key: "cloth",
}

// The projection room: its lamps, two reels that turn, the light between the lens and the wall, the cat.
const SHAFT = {
  vertexShader: "varying vec3 vAt; varying vec3 vFacing; varying float vAlong; void main() { vAlong = uv.y; vFacing = mat3(modelMatrix) * normal; vAt = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0); }",
  fragmentShader: /* glsl */ `
    varying vec3 vAt;
    varying vec3 vFacing;
    varying float vAlong;
    uniform vec2 uShow;
    void main() {
      float lean = abs(dot(normalize(vFacing), normalize(cameraPosition - vAt)));
      gl_FragColor = vec4(vec3(1.0, 0.75, 0.38) * uShow.x * lean * lean * mix(0.4, 0.22, vAlong), 1.0);
      #include <colorspace_fragment>
    }`,
}
function booth() {
  const room = new THREE.Group()
  const lit = createMaterial("matte")
  // Its lamps burn while those of the hall are down.
  lightBy(lit, { body: "totalEmissiveRadiance = vColor.rgb * vJourneyGlow;", key: "booth" })
  room.add(new THREE.Mesh(whole(lights()), lit))
  const machine = new THREE.Group()
  machine.position.set(...MACHINE.at)
  machine.rotation.set(...MACHINE.turn)
  const reels = REELS.map((at, index) => {
    const reel = new THREE.Mesh(whole(spool([0.27, 0.17][index])), lit)
    reel.position.set(at[0] - 0.004, at[1], at[2])
    reel.rotation.order = "YXZ"
    reel.rotation.y = Math.PI / 2
    return reel
  })
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.05, 0.6, 28, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.28), new THREE.ShaderMaterial({ ...SHAFT, uniforms: { uShow: SHOW.set }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))
  machine.add(...reels, shaft)
  const fur = createMaterial("matte")
  lightBy(fur, SCREEN_LIGHT({ gain: 150, room: 0, rim: 0.8, soft: 4.6, from: -8 }))
  lightBy(fur, { vertexHead: "uniform float uClock;", vertexPlace: "vec3 transformed = position; transformed.x += 0.045 * (1.0 - smoothstep(-0.24, -0.02, position.y)) * sin(uClock * 0.9);", uniforms: { uClock: SECONDS }, key: "tail" })
  const sitter = new THREE.Mesh(whole(cat()), fur)
  sitter.position.set(...CAT)
  room.add(machine, sitter)
  return { room, reels }
}

// What the ride says of the hall, read by every material here and by the engine's own (lit.js).
const HOUSE = { lamps: { value: new Float32Array(6).fill(1) }, feet: { value: 1 }, house: { value: 1 }, drawn: { value: new THREE.Vector4() } }

function make(lite) {
  const film = createFilm()
  const cove = createMaterial("matte")
  lightBy(cove, SCREEN_LIGHT({ gain: 5, room: 1.7, off: "vec3(1.25, 0.62, 0.34)" }))
  lightBy(cove, { ...COVE_LIGHT, uniforms: { uCoves: HOUSE.lamps } })
  const chair = createMaterial("matte")
  lightBy(chair, { ...BUTTONED, uniforms: { uCoves: HOUSE.lamps } })
  lightBy(chair, SCREEN_LIGHT({ rows: "1.0", gain: 38, room: 11, rim: 0.5 }))
  const cloth = createMaterial("matte", { side: THREE.DoubleSide })
  lightBy(cloth, SCREEN_LIGHT({ gain: 30, rim: 0.03 }))
  lightBy(cloth, { ...CLOTH, head: `uniform float uFeet;\nuniform float uHouse;\n${CLOTH.head}\n${THROWN}`, uniforms: { uDrawn: HOUSE.drawn, uFeet: HOUSE.feet, uHouse: HOUSE.house } })

  const glow = new THREE.ShaderMaterial({ ...BULB, uniforms: { uSeconds: SECONDS } })
  const globe = bulb()
  globe.setAttribute("aPhase", new THREE.InstancedBufferAttribute(new Float32Array(BULBS.map(({ phase }) => phase)), 1))
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN.half[0] * 2, SCREEN.half[1] * 2), new THREE.ShaderMaterial({ ...SHEET, uniforms: { ...PICTURE, uShow: SHOW.set } }))
  sheet.position.set(...SCREEN.at)
  const hall = new THREE.Mesh(mergeGeometries(coves().map((geometry) => whole(geometry))), cove)
  const curtain = new THREE.Mesh(whole(curtains()), cloth)
  hall.frustumCulled = curtain.frustumCulled = false
  const { room, reels } = booth()
  return { film, reels, front: lite && createFront(), things: [room, many(globe, glow, BULBS), many(whole(seat(true)), chair, SEATS.filter(({ near }) => near)), many(whole(seat(false)), chair, SEATS.filter(({ near }) => !near)), many(whole(end()), chair, ENDS), hall, curtain, sheet, glass(), createBeam()] }
}
function unmake({ film, front, things }) {
  film.dispose()
  if (front) front.dispose()
  for (const thing of things) {
    thing.traverse((part) => {
      part.geometry?.dispose()
      part.material?.dispose()
    })
    thing.dispose?.()
  }
}

export default function Palace({ lite }) {
  const scene = useThree((state) => state.scene)
  const [made, setMade] = useState(null)
  // In an effect and not in a memo, as the scene's own things are: the picture's texture is shared.
  useLayoutEffect(() => {
    // The world itself is drawn by the engine: its material is given the light worked out here.
    scene.traverse((thing) => {
      if (thing.geometry !== BUILT || thing.material.userData.palace) return
      thing.material.userData.palace = true
      lightBy(thing.material, SCREEN_LIGHT({ rows: "step(0.8, journeyFacing.y) * step(journeyAt.z, -10.0)" }))
      lightBy(thing.material, { ...HALL_LIGHT, uniforms: { uHouse: HOUSE.house, uCoves: HOUSE.lamps } })
      lightBy(thing.material, STREET_LIGHT)
      thing.material.needsUpdate = true
    })
    // The mirror is the whole world drawn again, and indoors nothing shows the street: it rests there.
    const { mirror } = DARKROOM
    const draw = mirror?.draw
    if (mirror) mirror.draw = (gl, world, camera, wide, high, off) => draw(gl, world, camera, wide, high, off || getRide().journey?.id !== "home" || camera.position.z < DOORS)
    const next = make(lite)
    setMade(next)
    const built = buildAhead(next.film.scene)
    return () => {
      if (mirror) mirror.draw = draw
      built()
      unmake(next)
    }
  }, [scene, lite])
  return made && <Drawn made={made} />
}

function Drawn({ made }) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const pictures = useRef(0)
  const lag = useRef({ at: null, middle: 0, hem: 0, speed: [0, 0] })
  useFrame((state, delta) => {
    const { t, journey, still } = getRide()
    if (!journey?.show) return
    const { show } = journey
    // The coves go down one after another, from the doors to the stage.
    const down = ramp(show.coves, t)
    for (let bay = 0; bay < 6; bay++) HOUSE.lamps.value[bay] = 1 - smooth(down, (5 - bay) * 0.13, (5 - bay) * 0.13 + 0.35)
    HOUSE.house.value = HOUSE.lamps.value[2]
    // The rail is drawn by the ride; the middle of the cloth follows it, and the hem comes last.
    const rail = ramp(show.curtain, t)
    HOUSE.feet.value = 1 - 0.9 * smooth(rail, 0.35, 1)
    const cloth = lag.current
    if (still || cloth.at !== journey) Object.assign(cloth, { at: journey, middle: rail, hem: rail, speed: [0, 0] })
    const step = Math.min(delta, 0.05)
    ;[["middle", 60, 12], ["hem", 22, 5.6]].forEach(([part, pull, drag], index) => {
      cloth.speed[index] += ((rail - cloth[part]) * pull - cloth.speed[index] * drag) * step
      cloth[part] += cloth.speed[index] * step
    })
    // Half way along, the foot of the cloth still hangs behind the rail.
    const drag = 0.1 * Math.sin(Math.PI * rail)
    HOUSE.drawn.value.set(rail, cloth.middle - drag * 0.4, cloth.hem - drag, state.clock.elapsedTime)
    SHOW.seconds.value = state.clock.elapsedTime
    made.reels.forEach((reel, index) => (reel.rotation.z = SECONDS.value * [0.55, 0.8][index]))
    SHOW.set.value.set(ramp(show.film, t) * 1.4, OPEN.half + 0.32 - THREE.MathUtils.lerp(CURTAIN.wide, CURTAIN.drawn, rail))
    SHOW.moon.value.y = ramp(show.moon, t)
    if (SHOW.set.value.x > 0) made.film.draw(gl)
    // While the light that comes off things is still settling, the front is drawn again.
    if (made.front && journey.id === "home" && t < 1.5 && pictures.current < 200 && [1, 40, 160].includes(++pictures.current)) made.front.draw(gl, scene)
  }, -4)
  return <group>{made.things.map((thing, index) => <primitive key={index} object={thing} />)}</group>
}
