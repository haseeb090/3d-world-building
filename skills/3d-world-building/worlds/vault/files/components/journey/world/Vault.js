"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { getRide } from "../store"
import Behind from "./Behind"
import { BOUNCE, setPanels } from "./bounce"
import * as door from "./door"
import { figures, frontMaterial } from "./fronts"
import { MIRROR as SEEN, createMirror } from "./mirror"
import { PICTURE } from "./Picture"
import { poseTrack } from "./pose"
import { GLOW, createMaterial, inWorld } from "./style"
import { whole } from "./surfaces"
import { DRAWER, DRAWN, FLOOD, FRONTS, GALLERY, INSIDE, KEY, LAMPS, MIRROR, MOVING, PANELS, SCATTER, SWING, WORKS, WORKS_LAMP } from "./world"

// The door, drawn and moved: a plug on a hinge, a wheel on the plug, twenty-four bolts each with
// the crank that draws it, and behind them the ring, the rods and the clocks. What each does comes
// from the page's journey (`door`: wheel, drawn, swing); the clocks and the light that runs round
// the steel go by the scene's clock.
//
// Four things here that the world's own materials do not do:
//   turned steel  a lathe leaves its lines running round. The light a place gives back is drawn out
//                 across them, so a lamp is a bright spoke that runs round the door as either moves;
//   the line      warm light from the gallery finds the gap round the door, and touches the steel
//                 on either side of it;
//   the bed       where each bolt has lain there is a little window, uncovered as it draws back;
//   the key       polished steel is only as good as what it gives back, so tall lights stand round
//                 the key wherever it is looked at from, as they would for its photograph.
const { BOLTS, CENTRE, CLOCK, CRANK, DEEP, HINGE, PINION, TAU, TRAVEL, WELL, WHEEL } = door
const WARM = new THREE.Color("#ffd67c")
const TRACKS = ["wheel", "drawn", "swing", "drawer", "key"]
const ACROSS = new THREE.Vector3(-1, 0, 0)
// The boxes asked for once the key is up, one after another: a line of light comes on round each, and
// in its keyholes, and goes again.
const ASKED = [378, 396, 399, 376, 398, 380].map((number) => {
  const { at, own } = SCATTER[0].spots.find((spot) => spot.own[0] === number)
  return [at[2], at[1], own[0]]
})
const smooth = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u) }

const HEAD = /* glsl */ `
  uniform vec3 uAxisAt;
  uniform vec3 uAxis;
  uniform vec3 uGapAt;
  uniform vec4 uGap; // how strong the light in the gap is, how far round it runs, and the beds'
  uniform vec3 uWarm;
  uniform float uFan;
  float turnedHash(float n) {
    uint x = uint(int(n) + 9000) * 1664525u + 1013904223u;
    x ^= x >> 16u; x *= 2246822519u; x ^= x >> 13u; x *= 3266489917u; x ^= x >> 16u;
    return float(x) / 4294967295.0;
  }
  float turnedNoise(float p) { float i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(turnedHash(i), turnedHash(i + 1.0), f); }
  // How bright the gap is, at an angle round the door: all of it on the side that opens.
  float gapRound(vec2 way) { return mix(smoothstep(0.1, 1.0, -way.x * 0.96 + way.y * 0.28), 1.0, uGap.y); }
`
const GAP = /* glsl */ `
  {
    vec3 from = journeyAt - uGapAt;
    float r = max(length(from.xy), 0.001);
    vec2 way2 = from.xy / r;
    vec3 to = vec3(way2 * 1.515, -0.03) - from;
    float far = length(to);
    to /= max(far, 0.001);
    float into = max(dot(journeyFacing, to), 0.0) * 0.5 + 0.7 * pow(max(dot(journeyWay, to), 0.0), mix(20.0, 3.0, material.roughness));
    radiance += uWarm * uGap.x * gapRound(way2) * into * 0.05 / (far + 0.02) * (1.0 - smoothstep(0.0, 0.9, far));
  }
`
const TURNED = /* glsl */ `
  {
    vec3 arm = journeyAt - uAxisAt;
    arm -= uAxis * dot(arm, uAxis);
    float r = length(arm);
    vec3 run = normalize(cross(uAxis, arm) + vec3(1e-6));
    vec3 over = normalize(cross(journeyFacing, run));
    vec3 eye = inverseTransformDirection(geometryViewDir, viewMatrix);
    float fine = 1.0 - smoothstep(0.25, 0.8, fwidth(r) * 420.0);
    float broad = 1.0 - smoothstep(0.25, 0.8, fwidth(r) * 90.0);
    float cut = (turnedNoise(r * 420.0) - 0.5) * 0.5 * fine + (turnedNoise(r * 90.0) - 0.5) * 0.4 * broad + (turnedNoise(r * 17.0) - 0.5) * 0.3;
    vec3 fan = vec3(0.0);
    float weigh = 0.0;
    for (int i = -TAPS; i <= TAPS; i++) {
      float lean = float(i) / float(TAPS);
      float k = exp(-2.2 * lean * lean);
      vec3 way = reflect(-eye, normalize(journeyFacing + over * (lean + cut * 0.35) * uFan));
      fan += k * journeyPanels(journeyAt, way, max(material.roughness, 0.26));
      weigh += k;
    }
    vec3 plain = journeyPanels(journeyAt, journeyWay, material.roughness);
    radiance += max(journeySeen - plain, vec3(0.0)) + fan / weigh * 1.9;
  }
`

const LIT_ROUND = /* glsl */ `
  {
    vec3 eye = normalize(vec3(cameraPosition.x - journeyAt.x, 0.0, cameraPosition.z - journeyAt.z));
    float round = atan(journeyWay.x * eye.z - journeyWay.z * eye.x, dot(journeyWay, eye)); // 0 toward the visitor, more to their right
    float rise = asin(clamp(journeyWay.y, -1.0, 1.0));
    float soft = 0.05 + material.roughness * 0.7;
    #define TALL(at, wide) (1.0 - smoothstep(wide - soft, wide + soft, abs(round - (at))))
    float stands = (1.0 - smoothstep(0.7, 1.35, abs(rise - 0.1)));
    float high = journeyAt.y - uGapAt.y;
    // They stand near it, so that a flat side, too, is lit on one edge more than on the other.
    round += 5.0 * dot(journeyAt - uGapAt, vec3(eye.z, 0.0, -eye.x));
    vec3 lights = stands * mix(0.6, 1.0, smoothstep(0.02, 0.4, high)) * (vec3(1.0, 0.98, 0.92) * 2.6 * TALL(-0.9, 0.2) + vec3(0.72, 0.85, 1.0) * 0.9 * TALL(1.55, 0.1));
    // Two more behind it, warm: they draw its edges, and are strong enough to bloom.
    lights += stands * vec3(1.0, 0.85, 0.56) * 3.4 * smoothstep(2.62 - soft, 2.9, abs(round));
    lights += vec3(1.0, 0.97, 0.9) * 1.2 * smoothstep(0.85, 1.2, rise);
    // And the lit velvet under it.
    lights += uWarm * 0.9 * smoothstep(0.2, 1.0, -rise) * (1.0 - smoothstep(0.04, 0.4, high));
    radiance += journeySeen * 0.3 + lights * uGap.w;
  }
`

function metal(shared, { turned = false, taps = 5, lit = false, ...options } = {}) {
  const material = new (options.clearcoat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ vertexColors: true, roughness: 0.9, metalness: 0, ...options })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n#define TAPS ${taps}\n${HEAD}`)
      .replace("radiance += journeySeen;", lit ? LIT_ROUND : `${turned ? TURNED : "radiance += journeySeen;"}\n${GAP}`)
  }
  material.customProgramCacheKey = () => `vault-${turned}-${taps}-${lit}-${Boolean(options.clearcoat)}`
  return inWorld(material)
}

// What gives light and takes none.
const lamp = (fragment, uniforms, more = {}) => new THREE.ShaderMaterial({
  uniforms,
  vertexShader: `
    ${more.vertex || ""}
    varying vec3 vPlace;
    void main() {
      vPlace = position;
      vec4 at = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        at = instanceMatrix * at;
      #endif
      ${more.pass || ""}
      gl_Position = projectionMatrix * modelViewMatrix * at;
    }`,
  fragmentShader: `
    varying vec3 vPlace;
    ${fragment}
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
  ...more.options,
})

const LAID = { options: { transparent: true, depthWrite: false } }

function make(lite) {
  const taps = lite ? 2 : 5
  const gap = { uGapAt: { value: new THREE.Vector3(...CENTRE) }, uGap: { value: new THREE.Vector4(1, 0, 0, 0) }, uWarm: { value: WARM.clone() }, uFan: { value: 0.42 } }
  const still = { uAxisAt: { value: new THREE.Vector3(...CENTRE) }, uAxis: { value: new THREE.Vector3(0, 0, 1) }, ...gap }
  const swung = { uAxisAt: { value: new THREE.Vector3(...CENTRE) }, uAxis: { value: new THREE.Vector3(0, 0, 1) }, ...gap }
  // The key's: where it stands, and (w) how far its lights are up.
  const stood = { ...still, uGapAt: { value: new THREE.Vector3(...KEY) }, uGap: { value: new THREE.Vector4() } }
  const numbers = figures()
  const materials = {
    frame: metal(still, { turned: true, taps }),
    fixed: metal(still),
    plug: metal(swung, { turned: true, taps }),
    parts: metal(swung),
    oiled: metal(swung, lite ? {} : { clearcoat: 0.6, clearcoatRoughness: 0.06 }),
    key: metal(stood, { lit: true }),
    glass: createMaterial("matte", { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, vertexColors: false, color: "#2b2e31", metalness: 1, roughness: 0.05 }),
  }
  const lights = {
    gap: lamp(`
      uniform vec3 uColour;
      uniform vec4 uGap;
      void main() {
        vec2 way = normalize(vPlace.xy);
        float round = mix(smoothstep(0.1, 1.0, -way.x * 0.96 + way.y * 0.28), 1.0, uGap.y);
        float across = abs(length(vPlace.xy) - 1.515) / 0.03;
        float lit = uGap.x * (0.06 + round);
        gl_FragColor = vec4(uColour * mix(3.2, 1.6, smoothstep(0.0, 1.0, across)), min(lit, 1.0));`, { uColour: { value: WARM.clone() }, uGap: gap.uGap }, LAID),
    beds: lamp(`
      uniform vec3 uColour;
      uniform vec4 uGap;
      varying float vLit;
      void main() {
        float side = abs(vPlace.y) / 0.06;
        gl_FragColor = vec4(uColour * mix(2.6, 1.0, side * side), uGap.z * min(0.05 + vLit, 1.0));`, { uColour: { value: WARM.clone() }, uGap: gap.uGap }, { ...LAID, vertex: "attribute float aLit; varying float vLit;", pass: "vLit = aLit;" }),
    ceiling: lamp(`
      uniform vec3 uColour;
      void main() {
        gl_FragColor = vec4(uColour * (0.8 + 0.2 * (1.0 - smoothstep(0.6, 1.4, abs(vPlace.x)))), 1.0);`, { uColour: { value: new THREE.Color() } }),
    // The gallery's own air, lit from end to end, as it is seen from the dark room.
    veil: lamp(`
      uniform float uVeil;
      void main() {
        float up = vPlace.y / 2.5 + 0.5;
        gl_FragColor = vec4(vec3(1.0, 0.92, 0.73) * 1.35, uVeil * mix(0.06, 0.42, up * up));`, { uVeil: { value: 0 } }, LAID),
  }

  const group = new THREE.Group()
  const mesh = (geometry, material, { shadow = true, into = group, at } = {}) => {
    const one = new THREE.Mesh(whole(geometry), material)
    one.castShadow = one.receiveShadow = shadow
    if (at) one.position.set(...at)
    into.add(one)
    return one
  }
  const many = (geometry, material, count, { shadow = true, into = group } = {}) => {
    const one = new THREE.InstancedMesh(whole(geometry), material, count)
    one.castShadow = one.receiveShadow = shadow
    one.frustumCulled = false
    into.add(one)
    return one
  }

  // What stays in the wall.
  mesh(door.frame(), materials.frame, { at: CENTRE })
  mesh(door.keepers(), materials.fixed, { at: CENTRE }).castShadow = false // the pool of light keeps a clean edge
  const line = new THREE.Mesh(new THREE.RingGeometry(1.485, 1.545, 220, 1), lights.gap)
  line.position.set(CENTRE[0], CENTRE[1], -0.05)
  group.add(line)
  const bed = new THREE.PlaneGeometry(0.15, 0.124, 1, 1)
  bed.setAttribute("aLit", new THREE.InstancedBufferAttribute(new Float32Array(BOLTS), 1).setUsage(THREE.DynamicDrawUsage))
  const beds = new THREE.InstancedMesh(bed, lights.beds, BOLTS)
  const placing = new THREE.Matrix4()
  const shifting = new THREE.Matrix4()
  for (let index = 0; index < BOLTS; index++) beds.setMatrixAt(index, placing.makeRotationZ((index / BOLTS) * TAU).multiply(shifting.makeTranslation(1.618, 0, 0.0025)))
  beds.position.set(...CENTRE)
  beds.frustumCulled = false
  group.add(beds)
  const veil = new THREE.Mesh(new THREE.CircleGeometry(1.26, 96), lights.veil)
  veil.position.set(CENTRE[0], CENTRE[1], -DEEP - 0.09)
  group.add(veil)
  const long = GALLERY.from - GALLERY.to
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(GALLERY.light * 2, long).rotateX(Math.PI / 2), lights.ceiling)
  ceiling.position.set(0, GALLERY.high + 0.16, (GALLERY.from + GALLERY.to) / 2)
  group.add(ceiling)

  // What swings: everything below hangs on the pin.
  const pin = new THREE.Group()
  pin.position.set(CENTRE[0] + HINGE[0], CENTRE[1], HINGE[1])
  const leaf = new THREE.Group()
  leaf.position.set(-HINGE[0], 0, -HINGE[1])
  pin.add(leaf)
  group.add(pin)
  mesh(door.plug(), materials.plug, { into: leaf })
  mesh(door.face(), materials.parts, { into: leaf })
  const bolts = many(door.bolt(), materials.oiled, BOLTS, { into: leaf })
  const cranks = many(door.crank(), materials.parts, BOLTS, { into: leaf })
  const wheel = mesh(door.wheel(), materials.parts, { into: leaf, at: [0, 0, WHEEL] })
  // Its back, turned round to face the gallery.
  const back = new THREE.Group()
  back.position.set(0, 0, -DEEP)
  back.rotation.y = Math.PI
  leaf.add(back)
  const inside = { into: back }
  mesh(door.well(), materials.plug, inside)
  mesh(door.wellMade(), materials.parts, inside)
  const rods = many(door.rod(), materials.parts, BOLTS, inside)
  const ring = mesh(door.ringGear(), materials.parts, inside)
  const pinions = many(door.pinion(), materials.parts, 3, inside)
  const balances = many(door.balance(), materials.parts, 3, inside)
  const minutes = many(door.hand(0.074, 0.0058), materials.parts, 3, inside)
  const hours = many(door.hand(0.047, 0.0074), materials.parts, 3, inside)
  const middle = mesh(door.middle(), materials.parts, { ...inside, at: [0, 0, -0.112] })
  const glass = new THREE.Mesh(whole(new THREE.CircleGeometry(1.03, 96)), materials.glass)
  glass.position.z = -0.012
  back.add(glass)

  const key = mesh(door.key(), materials.key)
  key.rotation.order = "ZYX" // tipped over, once it has been turned on its own axis
  key.scale.setScalar(0.95)
  const post = mesh(door.post(), materials.key)

  // The boxes and the drawer are the world's own (SCATTER, MOVING), so that its light and its shade
  // know of them. Their brass is fronts.js's: it is put on them when they are found in the scene.
  const asked = { uAsked: { value: new THREE.Vector4() }, uAskedHalf: { value: new THREE.Vector2(0.225, 0.15) }, uWarm: gap.uWarm }
  const fronts = new Map(SCATTER.map(({ geometry }, kind) => [geometry, frontMaterial(numbers, asked, FRONTS[kind])]))
  fronts.set(MOVING[0].geometry, frontMaterial(numbers, asked, FRONTS[0], { own: DRAWER, way: -1 }))

  return { asked: asked.uAsked.value, group, materials, lights, numbers, fronts, gap: gap.uGap.value, swung, stood: stood.uGap.value, pin, leaf, bolts, cranks, wheel, rods, ring, pinions, balances, minutes, hours, middle, beds, key, post }
}

// The gallery's floor lies a step above the room's, and a world has one mirror. It goes over from the
// one to the other as the visitor comes through the door, where neither floor is in view, and comes up
// on the new one as they go on.
function twoFloors(room) {
  const gallery = createMirror({ ...MIRROR, y: GALLERY.floor })
  const drawn = new Map()
  let last = room
  return {
    room,
    gallery,
    draw(gl, scene, camera, ...rest) {
      const past = -0.2 - camera.position.z
      const now = past > 0 ? gallery : room
      if (now !== last) {
        drawn.set(last, [SEEN.map.value, SEEN.depth.value])
        if (drawn.has(now)) [SEEN.map.value, SEEN.depth.value] = drawn.get(now)
        last = now
      }
      SEEN.set.value.x = past > 0 ? GALLERY.floor : MIRROR.y
      now.draw(gl, scene, camera, ...rest)
      if (past > 0) SEEN.set.value.y *= smooth(past)
    },
  }
}

export default function Vault({ lite }) {
  const made = useMemo(() => make(lite), [lite])
  const warm = useRef()
  const scene = useThree((state) => state.scene)
  useEffect(() => () => {
    made.group.traverse((part) => part.geometry?.dispose())
    for (const thing of [...Object.values(made.materials), ...Object.values(made.lights), ...made.fronts.values(), made.numbers]) thing.dispose()
  }, [made])
  // What each panel gives, set-up by set-up, by night and by day.
  const colours = useMemo(() => new Map([PANELS, INSIDE, WORKS].map((panels) => [panels, panels.map(({ color, power, day }) => [[color, power], day || [color, power]].map(([colour, strength]) => new THREE.Vector3(...new THREE.Color(colour || 0).toArray()).multiplyScalar(strength)))])), [])
  const stood = useRef(PANELS)
  const tracks = useMemo(() => new WeakMap(), [])
  const work = useMemo(() => ({ place: new THREE.Matrix4(), turn: new THREE.Matrix4(), shift: new THREE.Matrix4() }), [])
  const lamps = useRef([])
  const sun = useRef()
  const dressed = useRef([])
  const floors = useRef(null)
  useEffect(() => () => {
    if (floors.current && PICTURE.mirror === floors.current) PICTURE.mirror = floors.current.room
    floors.current?.gallery.dispose()
    floors.current = null
  }, [])

  useFrame(({ clock, camera }) => {
    const ride = getRide()
    const given = ride.journey?.door
    if (!given) return
    if (PICTURE.mirror && PICTURE.mirror !== floors.current) floors.current = PICTURE.mirror = twoFloors(PICTURE.mirror)
    let read = tracks.get(ride.journey)
    if (!read) {
      read = Object.fromEntries(TRACKS.map((name) => [name, poseTrack((given[name] || [[0, 0]]).map(([t, v, ease]) => [t, { v }, ease]))]))
      tracks.set(ride.journey, read)
    }
    const [wheel, drawn, swing, drawer, risen] = TRACKS.map((name) => read[name](ride.t).v)
    const seconds = clock.elapsedTime
    const { place, turn, shift } = work
    const { group, pin, leaf, bolts, cranks, rods, ring, pinions, balances, minutes, hours, beds, gap, swung, lights } = made

    pin.rotation.y = swing * SWING
    made.wheel.rotation.z = wheel * TAU
    const slots = beds.geometry.attributes.aLit
    for (let index = 0; index < BOLTS; index++) {
      const angle = (index / BOLTS) * TAU
      const draw = door.drawOf(index, drawn)
      turn.makeRotationZ(angle)
      bolts.setMatrixAt(index, place.copy(turn).multiply(shift.makeTranslation(-TRAVEL * draw, 0, 0)))
      cranks.setMatrixAt(index, place.copy(turn).multiply(shift.makeTranslation(CRANK, 0, 0)).multiply(shift.makeRotationZ(Math.acos(1 - 2 * draw))))
      // Seen from behind, the same angle runs the other way.
      rods.setMatrixAt(index, place.makeRotationZ(Math.PI - angle).multiply(shift.makeTranslation(-TRAVEL * draw, 0, 0)))
      slots.array[index] = draw
    }
    bolts.instanceMatrix.needsUpdate = cranks.instanceMatrix.needsUpdate = rods.instanceMatrix.needsUpdate = slots.needsUpdate = true
    ring.rotation.z = -drawn * 0.52
    for (let index = 0; index < 3; index++) {
      const angle = TAU / 4 + TAU / 6 + (index / 3) * TAU
      pinions.setMatrixAt(index, place.makeRotationZ(angle).multiply(shift.makeTranslation(PINION, 0, -WELL)).multiply(turn.makeRotationZ(-drawn * 0.52 * 6 + 0.17 - angle)))
      const other = -TAU / 4 + (index / 3) * TAU
      balances.setMatrixAt(index, place.makeRotationZ(other).multiply(shift.makeTranslation(CLOCK, 0, -0.106)).multiply(turn.makeRotationZ(1.9 * Math.sin(seconds * 5.2 + index * 2.1))))
      const clockAt = TAU / 4 + (index / 3) * TAU
      const told = 1.2 + seconds * 0.05 // all three keep the one time, a little fast
      minutes.setMatrixAt(index, place.makeRotationZ(clockAt).multiply(shift.makeTranslation(CLOCK, 0, -0.0905)).multiply(turn.makeRotationZ(-clockAt - told)))
      hours.setMatrixAt(index, place.makeRotationZ(clockAt).multiply(shift.makeTranslation(CLOCK, 0, -0.0945)).multiply(turn.makeRotationZ(-clockAt - 4.1 - told / 12)))
    }
    pinions.instanceMatrix.needsUpdate = balances.instanceMatrix.needsUpdate = minutes.instanceMatrix.needsUpdate = hours.instanceMatrix.needsUpdate = true
    // Two steps a second, each over quickly.
    made.middle.rotation.z = (Math.floor(seconds * 2) + smooth(((seconds * 2) % 1) * 5)) * (TAU / 80)

    // Where the lines on the plug run round, now.
    group.updateMatrixWorld()
    leaf.getWorldPosition(swung.uAxisAt.value)
    swung.uAxis.value.set(0, 0, 1).transformDirection(leaf.matrixWorld)

    // The key lies in the velvet until its drawer is out. Then it stands up, clear of the drawer's
    // front, on a post that comes to meet it, turning on its axis as it comes; and it goes on turning
    // a little one way and the other.
    const lit = smooth(risen)
    const { key, post } = made
    const lies = KEY[0] - DRAWN * (1 - drawer)
    key.position.set(lies - 0.235 * (1 - lit * lit), KEY[1] - 0.066 * (1 - lit), KEY[2])
    key.rotation.set(0, 0.95 + 3.76 * (1 - lit) + 0.4 * lit * Math.sin(ride.still ? 0 : seconds * 0.45), (lit - 1) * (Math.PI / 2))
    post.position.set(lies, KEY[1] - 0.1 * Math.sqrt(1 - lit), KEY[2])
    key.visible = post.visible = drawer > 0.02
    made.stood.w = drawer
    const asks = ride.still ? 2.4 : seconds / 5.5
    const since = asks % 1
    made.asked.set(...ASKED[Math.floor(asks) % ASKED.length], smooth(risen * 3 - 2) * smooth(since / 0.25) * smooth((1 - since) / 0.35))
    if (dressed.current.length < made.fronts.size || !dressed.current[0].parent) {
      dressed.current = []
      scene.traverse((part) => made.fronts.has(part.geometry) && dressed.current.push(part))
    }
    for (const part of dressed.current) part.material = made.fronts.get(part.geometry) || part.material

    // The light. The gap's goes as the door leaves it: the gallery's own comes out then.
    const deep = camera.position.z
    const open = smooth(swing * 1.6)
    const leaves = 1 - smooth(swing * 9)
    gap.set((0.75 + 0.5 * drawn) * leaves, 0.75 * smooth(drawn * 1.15), leaves, 0)
    lights.veil.uniforms.uVeil.value = GLOW.value * smooth((deep - 1) / 4)
    lights.ceiling.uniforms.uColour.value.set("#fff5da").multiplyScalar(0.02 + 2.2 * GLOW.value)
    // The panels go over from their night to their day; the tall one on the left moves slowly about,
    // so that its spokes run round the steel. Through the door they are set out anew, unseen: they
    // go down as the visitor comes to it, and up again inside.
    const wanted = ride.journey.works ? WORKS : deep < 0 ? INSIDE : PANELS
    if (wanted !== stood.current) {
      stood.current = wanted
      setPanels(wanted, MIRROR.y)
    }
    const { at, colour } = BOUNCE.panel
    const near = smooth(Math.abs(deep) / 1.4)
    colours.get(wanted).forEach(([night, day], index) => {
      // The gallery's ceiling (the last) is there on both sides of the door, and goes by the hour alone.
      // The key's own comes up with it, and the others go down then.
      colour.value[index]?.lerpVectors(night, day, GLOW.value).multiplyScalar(wanted === INSIDE && index === 2 ? lit : (index === 5 ? 1 : near) * (1 - 0.6 * lit))
    })
    if (at.value.length && wanted === PANELS && !ride.still) at.value[0].set(PANELS[0].at[0] + 0.25 * Math.sin(seconds * 0.21), PANELS[0].at[1] + 0.9 * Math.sin(seconds * 0.17), PANELS[0].at[2])
    // One warm lamp does three things, never two at once: the spill of the gap on the room, what the
    // room is given back by the pool of light on its floor, and the light in the drawer.
    const lamp = warm.current
    lamp.color.set(deep < 0 ? "#ffe6a6" : leaves ? "#ffd68c" : "#f3eedd")
    if (deep < 0) {
      lamp.position.set(lies + 0.03, KEY[1], KEY[2] - 0.13) // behind it, so that its face keeps its form
      lamp.intensity = 0.05 * drawer
      lamp.distance = 1.2
    } else if (leaves) {
      lamp.position.set(-1.74, CENTRE[1], 0.42)
      lamp.intensity = 1.1 * leaves * (0.7 + 0.4 * drawn)
      lamp.distance = 4
    } else {
      // From under the floor, so that it rises up the walls and leaves no bright spot of its own.
      lamp.position.set(-0.6, -1, 3.4)
      lamp.intensity = 11 * open * GLOW.value * smooth(deep / 2.4)
      lamp.distance = 16
    }
    // The world's two lamps go where they are wanted: the one with the shadow over the room by night,
    // or over the works; the other at the hinge's side by night, and in the opening once it is open.
    if (!lamps.current.length) {
      scene.traverse((part) => {
        if (part.isDirectionalLight) sun.current = part
        if (!part.isSpotLight) return
        lamps.current.push(part)
        // Fine enough for the shadow of a clock's hand, and for a ledge's down the stone below it.
        part.shadow.mapSize.setScalar(2048)
        part.shadow.dispose()
        part.shadow.map = null
      })
    }
    // The sun's shadows are drawn square to the ceiling's bars: theirs then have straight edges, not
    // a dot's step every hand's breadth.
    if (sun.current) sun.current.shadow.camera.up.subVectors(sun.current.position, sun.current.target.position).cross(ACROSS).normalize()
    const out = GLOW.value > 0.4
    const set = [wanted === WORKS ? WORKS_LAMP : LAMPS[0], out ? FLOOD : LAMPS[1]]
    const share = [wanted === WORKS ? 1 : 1 - GLOW.value, out ? ((GLOW.value - 0.4) / 0.6) * smooth(deep / 2.4) : 1 - GLOW.value / 0.4]
    lamps.current.forEach((light, index) => {
      const { at, aim, wide, color, power } = set[index]
      light.intensity = power * share[index]
      if (light.userData.stands === set[index]) return
      light.userData.stands = set[index]
      light.color.set(color)
      light.angle = wide
      light.position.set(...at)
      light.target.position.set(at[0] + aim[0], at[1] + aim[1], at[2] + aim[2])
      light.target.updateMatrixWorld()
      light.shadow.normalBias = set[index] === WORKS_LAMP ? 0.002 : 0.012
      // Over the works it hangs above the glass of the ceiling, whose bars are to leave no shadow.
      light.shadow.camera.near = set[index] === WORKS_LAMP ? 2.2 : 0.05
      light.shadow.camera.updateProjectionMatrix()
    })
  }, -3)

  return (
    <>
      <primitive object={made.group} />
      <pointLight ref={warm} intensity={0} distance={4} decay={2} />
      <Behind to={[CENTRE[0], CENTRE[1], WHEEL - 0.06]} />
    </>
  )
}
