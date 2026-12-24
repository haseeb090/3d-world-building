"use client"

import { useFrame } from "@react-three/fiber"
import { useLayoutEffect, useState } from "react"
import * as THREE from "three"
import { asset } from "../asset"
import { WHEN, flicked } from "../journeys/home"
import { getRide, holdAsset, stirScene, stirShadows } from "../store"
import { createBuilder } from "../world/build"
import { createMaterial } from "../world/style"
import { whole } from "../world/surfaces"
import { BAG, COUNTER, CRATE, CRATES, DECK, EASEL, HOLES, LEDGES, PICK, PILES, ROOM, RUG, SHOW, TASK, WINDOW } from "../world/world"
import { EDGE, platterMetal, vinyl } from "./disc"
import { FEET, createFlick, stepFlick } from "./flick"
import { RECORDS, choose, getBag, getChoice, scrolledTo } from "./records"
import { SIZE, crateful, sleeve, sleeves, spines } from "./shapes"

// Everything in the shop that carries a picture, and everything that moves by the visitor's choice:
// the sleeves that flick, the one that is taken out, its disc on the way to the platter, and the light
// on the wall while it plays. Where each stands follows the scroll; what is chosen follows the
// visitor (records.js).
const clamp = (value) => Math.min(1, Math.max(0, value))
const smooth = (value) => value * value * (3 - 2 * value)
const TAU = Math.PI * 2
const over = ([from, to], t) => smooth(clamp((t - from) / (to - from)))

const X = new THREE.Vector3(1, 0, 0)
const Y = new THREE.Vector3(0, 1, 0)
const turned = (x, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, "YXZ"))
const FACE = turned(Math.PI / 2) // from a disc lying flat to one facing the room

// Where a sleeve is shown, and where it stands while its record plays.
const shown = { at: new THREE.Vector3(...SHOW.at), turn: turned(...SHOW.turn) }
const easel = (() => {
  const turn = turned(EASEL.lean, EASEL.turn)
  const foot = new THREE.Vector3(0, 0.25, 0.2).applyAxisAngle(Y, EASEL.turn).add(new THREE.Vector3(...EASEL.at))
  return { at: new THREE.Vector3(0, SIZE / 2, 0).applyQuaternion(turn).add(foot), turn }
})()
const [PART, CLEAR] = [2.12, 3.3] // how far the disc is drawn out: to be looked at, and free of the sleeve
const deck = new THREE.Vector3(DECK.at[0], DECK.at[1] + 0.012, DECK.at[2])
const flight = new THREE.CatmullRomCurve3([
  new THREE.Vector3(CLEAR, 0, 0).applyQuaternion(shown.turn).add(shown.at),
  new THREE.Vector3(8.2, 15.9, 3.6), new THREE.Vector3(14.2, 14.6, -5.4), new THREE.Vector3(16.2, 12.6, -11.0), deck,
], false, "centripetal")
const walk = new THREE.CatmullRomCurve3([shown.at, new THREE.Vector3(6.0, 16.3, 0.4), new THREE.Vector3(11.8, 13.6, -9.0), easel.at], false, "centripetal")

const RIBBON = /* glsl */ `
varying vec2 vAt;
uniform float uTime;
uniform float uPlay;
uniform vec2 uSize;
// The music, worked out: a slow swell, a beat, and three tones that come and go.
float tone(float x, float s) {
  float swell = 0.62 + 0.38 * sin(x * 0.31 - uTime * 0.9);
  return (sin(x * 0.92 - uTime * 2.1 + s * 0.55) * 0.62 + sin(x * 1.71 + uTime * 1.3 + s * 1.2) * 0.30 + sin(x * 3.3 - uTime * 3.1) * 0.12) * swell;
}
void main() {
  float x = vAt.x * uSize.x;
  float y = (vAt.y - 0.5) * uSize.y;
  float ends = smoothstep(0.0, 4.0, x) * (1.0 - smoothstep(uSize.x - 8.0, uSize.x, x));
  float beat = fract(uTime * 1.45);
  float swell = (0.72 + 0.28 * exp(-3.2 * beat) * smoothstep(0.0, 0.08, beat)) * ends * uPlay;
  vec3 light = vec3(0.0);
  float cover = 0.0;
  for (int index = 0; index < 9; index++) {
    float s = (float(index) - 4.0) / 4.0;
    float high = 1.55 * swell * (0.35 + 0.65 * s * s + 0.0);
    float here = tone(x, s) * high + s * 0.5 * swell;
    float next = tone(x + 0.05, s) * high + s * 0.5 * swell;
    float d = abs(y - here) / sqrt(1.0 + (next - here) * (next - here) * 400.0);
    float thin = exp(-d * d / 0.0018);
    float glow = exp(-d * 2.6);
    vec3 hue = mix(vec3(1.0, 0.60, 0.12), vec3(1.0, 0.17, 0.015), abs(s));
    light += hue * (thin * 0.62 + glow * 0.045);
    cover += thin + glow * 0.05;
  }
  // Where the lines meet they grow brighter and stay amber, and under a line the wall does not show:
  // tomato light added to a green wall would turn salmon.
  light /= 1.0 + 0.42 * light.r;
  gl_FragColor = vec4(light, min(1.0, cover)) * ends * uPlay;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

function build() {
  const group = new THREE.Group()
  const kept = []
  const keep = (thing) => (kept.push(thing), thing)
  const picture = (name) => {
    const release = holdAsset()
    const done = () => { release(); stirScene(); stirShadows() }
    const texture = keep(new THREE.TextureLoader().load(asset(`/records/${name}.webp`), done, undefined, done))
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    return texture
  }
  const add = (geometry, material, shadow = true, into = group) => {
    const mesh = new THREE.Mesh(keep(whole(geometry)), keep(material))
    mesh.castShadow = mesh.receiveShadow = shadow
    into.add(mesh)
    return mesh
  }

  // The eight.
  const shape = sleeve()
  const records = RECORDS.map(({ id }, index) => {
    const mesh = add(shape, createMaterial("matte", { map: picture(id), roughness: 0.56 }))
    mesh.userData.index = index
    return mesh
  })
  // Those already bought, in the bag on the counter.
  const bought = [0, 1, 2].map(() => {
    const mesh = add(shape, records[0].material)
    mesh.visible = false
    return mesh
  })

  // The room's: crates, ledges, piles, and the shelves.
  const wall = spines(HOLES)
  const many = CRATES.flatMap((crate) => (crate.pick ? crateful({ ...crate, full: 20, first: 16 }, { ...CRATE, deep: CRATE.deep + 0.5 }) : crateful(crate, CRATE)))
  LEDGES.forEach(({ x, y }, level) => {
    for (let index = 0; index < 6; index++) many.push({ at: [x[0] + 2.2 + index * 3.95, y, ROOM.north + 0.42], turn: [-0.07, 0, 0], cover: [[8, 13, 20, 18, 5, 17], [19, 6, 2, 1, 7, 11]][level][index] })
  })
  for (const { at, count, turn } of PILES) for (let index = 0; index < count; index++) many.push({ at: [at[0] + ((index * 7) % 5) * 0.03, at[1] + 0.03 + index * 0.04, at[2] + 1.6 + ((index * 3) % 4) * 0.03], turn: [-Math.PI / 2, turn + (((index * 5) % 7) - 3) * 0.02, 0], cover: (index * 5 + 3) % 24 })
  add(sleeves([...many, ...wall.covers]), createMaterial("matte", { map: picture("small"), roughness: 0.6 }))
  add(wall.geometry, createMaterial("matte", { map: picture("spines"), roughness: 0.62 })).castShadow = false

  // The rug, and the street beyond the glass.
  add(new THREE.PlaneGeometry(RUG.size[1], RUG.size[0]).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(...RUG.at), createMaterial("matte", { map: picture("rug"), roughness: 0.95, vertexColors: false })).castShadow = false
  const outside = new THREE.Mesh(keep(new THREE.PlaneGeometry(34, 27)), keep(new THREE.MeshBasicMaterial({ map: picture("street"), color: "#a9a9a9", fog: false })))
  outside.position.set((WINDOW.x[0] + WINDOW.x[1]) / 2, 15.6, ROOM.north - 5)
  group.add(outside)

  // The platter with its felt, and the disc with a label on either side.
  const turner = new THREE.Group()
  turner.position.set(...DECK.at)
  group.add(turner)
  const metal = platterMetal(DECK.strobe)
  const p = createBuilder({ edge: 0.02 })
  p.lathe([[0.0001, -0.42], [1.5, -0.42], [1.56, -0.39], [1.56, -0.05], [1.54, -0.03], [1.49, -0.03], [1.48, -0.045], [0.0001, -0.045]], { sides: 144, color: "#d2d4d5", metal: 1, rough: 0.27 })
  p.round(1.47, 0.045, { at: [0, -0.05, 0], edge: 0.015, sides: 96, color: "#16454e", is: "velvet", size: 6, rough: 0.95 })
  p.lathe([[1.25, -0.004], [1.25, 0.001], [1.21, 0.001], [1.21, -0.004]], { sides: 96, color: "#e8dcc4", rough: 0.9 })
  p.cylinder(0.032, 0.036, 0.14, { at: [0, -0.04, 0], sides: 20, color: "#d8dadb", metal: 1, rough: 0.2 })
  add(p.geometry(), metal.material, true, turner)
  // The little lamp's light is made here and not in world.js, whose glowing parts light a whole cell of
  // the room each: it would redden the deck.
  const j = createBuilder()
  j.round(0.055, 0.02, { at: [DECK.at[0] + DECK.strobe[0], COUNTER.top + 1.2, DECK.at[2] + DECK.strobe[1]], edge: 0.008, sides: 24, color: "#8f3400", glow: 1.3 })
  add(j.geometry(), metal.material, false)
  const disc = new THREE.Group()
  group.add(disc)
  const grooves = vinyl()
  const d = createBuilder()
  d.round(EDGE, 0.02, { at: [0, -0.01, 0], edge: 0.007, sides: 180, color: "#0b0a0a", rough: 0.36 })
  add(d.geometry(), grooves.material, true, disc)
  const labels = picture("labels")
  labels.repeat.set(1 / 4, 1 / 2)
  const face = new THREE.CircleGeometry(0.5, 72).rotateX(-Math.PI / 2).translate(0, 0.0112, 0)
  // Quite matt, and a little under white: a sheen from the lamp over the deck turned its red to salmon.
  const paper = createMaterial("matte", { map: labels, color: new THREE.Color().setScalar(0.52), roughness: 1, vertexColors: false })
  add(face, paper, false, disc).receiveShadow = true
  add(face.clone().rotateX(Math.PI), paper, false, disc)

  // The light on the wall behind the counter.
  const ribbon = keep(new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPlay: { value: 0 }, uSize: { value: new THREE.Vector2(24, 6) } },
    vertexShader: "varying vec2 vAt;\nvoid main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: RIBBON, transparent: true, premultipliedAlpha: true, depthWrite: false,
  }))
  const band = new THREE.Mesh(keep(new THREE.PlaneGeometry(24, 6)), ribbon)
  band.position.set(21.5, 14.3, ROOM.north + 0.06)
  group.add(band)

  return { group, records, bought, disc, turner, labels, grooves: grooves.uniforms, metal: metal.uniforms, ribbon: ribbon.uniforms, band, dispose: () => new Set(kept).forEach((thing) => thing.dispose()) }
}

// How the parts stand at a moment, worked out again on every picture.
function player(kit) {
  const crate = createFlick(RECORDS.length)
  const ray = new THREE.Raycaster()
  const lean = [0, 0]
  const [at, turn, mid, spinning] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Quaternion()]
  const [show, up, warm, cool] = [new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const [AIR_KEY, AIR_COOL] = [new THREE.Vector3(...SHOW.key), new THREE.Vector3(...SHOW.cool)]
  const [DECK_KEY, DECK_COOL] = [new THREE.Vector3(TASK.head[0], TASK.head[1], TASK.head[2]), new THREE.Vector3(-4, 17, -17)]
  let held = 0 // the one that is out of the crate, or about to be
  let swap = 1 // 0 with the last one put back, 1 with this one fully out
  let carry = 0 // how far it is on its way from the sleeve to the platter
  let before = -9 // the moment drawn before this one
  let spin = 0
  let speed = 0
  let play = 0
  let music = 0
  const drops = []

  // A sleeve in the crate, and on its way up: straight out along its own plane, then round to face us.
  const stand = (index, lifted, carried) => {
    const angle = crate.angle[index]
    const way = ((index * 5) % 7) / 7 - 0.5
    turn.setFromAxisAngle(X, angle)
    at.set(0, SIZE / 2, 0).applyQuaternion(turn)
    at.x += PICK[0] + way * 0.07
    at.y += PICK[1] + CRATE.foot
    at.z += PICK[2] + FEET.first - index * FEET.step
    if (lifted <= 0) return
    if (carried > 0) {
      const c = smooth(clamp((carried - 0.12) / 0.76))
      walk.getPoint(c, at)
      turn.slerpQuaternions(show, easel.turn, c)
      return
    }
    const s = lifted
    up.set(0, 1, 0).applyQuaternion(turn).multiplyScalar(4.2).add(at)
    at.multiplyScalar((1 - s) * (1 - s)).addScaledVector(up, 2 * s * (1 - s)).addScaledVector(shown.at, s * s)
    turn.slerp(show, smooth(clamp((s - 0.25) / 0.75)))
  }

  return (state, delta) => {
    const ride = getRide()
    const { t, still } = ride
    const dt = Math.min(delta, 0.05)
    const there = ride.journey?.id !== "home" // the second page finds the record playing
    const lift = there ? 1 : over(WHEN.lift, t)
    const out = there ? 1 : over(WHEN.out, t)
    const playing = there || t > WHEN.play

    // A sleeve in the crate can be picked where it stands.
    const near = !there && t > 0.8 && t < WHEN.lift[0]
    const under = ([x, y]) => (ray.setFromCamera({ x, y }, state.camera), ray.intersectObjects(kit.records, false)[0]?.object.userData.index)
    if (near && ride.click) {
      choose(under(ride.click) ?? getChoice())
      ride.click = null
    }
    const hand = near && ride.pointerLive && under(ride.pointer) !== undefined ? "pointer" : ""
    if (hand !== document.body.style.cursor) document.body.style.cursor = hand
    if (!there) scrolledTo(flicked(ride.target))
    const choice = getChoice()
    const cut = still || Math.abs(t - before) > 0.5 // the page has jumped: everything is where it would be
    before = t
    let casting = stepFlick(crate, choice, dt, cut)
    if (cut || lift <= 0 || carry === 1) {
      held = choice
      swap = 1
    } else if (held !== choice && carry <= 0) {
      swap = Math.max(0, swap - dt / 0.85)
      if (swap === 0) held = choice
      casting = true
    } else if (swap < 1) {
      swap = Math.min(1, swap + dt / 1.05)
      casting = true
    }
    // It sets off for the deck once the one that was chosen is out.
    const way = there ? 1 : held === choice && swap === 1 ? clamp((t - WHEN.carry[0]) / (WHEN.carry[1] - WHEN.carry[0])) : 0
    const step = cut ? way - carry : Math.min(dt * 2.4, Math.max(-dt * 2.4, way - carry))
    carry += step
    const raised = lift * smooth(clamp(swap * 1.7))
    const drawn = out * smooth(clamp(swap * 2.2 - 1.2))

    // The sleeve and its disc tilt a little toward the pointer, so the light runs round the grooves.
    const settle = still ? 1 : 1 - Math.exp(-dt * 4)
    const [aside, tip] = [0, 1].map((axis) => ((still || !ride.pointerLive ? 0 : ride.pointer[axis]) - lean[axis]) * settle)
    lean[0] += aside
    lean[1] += tip
    // The scene draws its shadows again as the page moves; these two go on a little after it has stopped.
    if (step || (lift > 0 && carry < 1 && Math.abs(aside) + Math.abs(tip) > 0.0004)) casting = true
    show.copy(shown.turn).multiply(spinning.setFromEuler(new THREE.Euler(-lean[1] * 0.07, lean[0] * 0.11, 0)))

    kit.records.forEach((mesh, index) => {
      stand(index, index === held ? raised : 0, index === held ? carry : 0)
      mesh.position.copy(at)
      mesh.quaternion.copy(turn)
      // Held up it is far nearer the lamp than in the crate: its colours are kept from washing out.
      mesh.material.color.setScalar(index === held ? 1 - 0.36 * raised * (1 - carry) : 1)
    })

    // The disc: in its sleeve, drawn out of it, through the air, and down on the felt.
    speed += ((playing && !still ? 3.49 : 0) - speed) * (still ? 1 : 1 - Math.exp(-dt * 2.2))
    if (!still) spin -= dt * (speed + (drawn > 0.02 && !playing ? 0.22 : 0))
    stand(held, raised, 0)
    const free = smooth(clamp(carry / 0.2))
    const slide = drawn * PART + free * (CLEAR - PART)
    mid.set(slide, 0, 0).applyQuaternion(turn).add(at)
    turn.multiply(FACE)
    if (carry > 0.12) {
      const c = smooth(clamp((carry - 0.12) / 0.88))
      flight.getPoint(c, at)
      mid.lerp(at, smooth(clamp((carry - 0.12) / 0.16)))
      turn.slerp(spinning.identity(), smooth(clamp((c - 0.15) / 0.75)))
    }
    kit.disc.position.copy(mid)
    kit.disc.quaternion.copy(turn).multiply(spinning.setFromAxisAngle(Y, spin))
    kit.disc.visible = drawn > 0.001 || carry > 0
    kit.turner.quaternion.setFromAxisAngle(Y, spin)
    kit.labels.offset.set((held % 4) / 4, held < 4 ? 0.5 : 0)
    kit.metal.uBlur.value = clamp(speed / 1.2) * clamp((3.42 - speed) / 0.4)
    kit.metal.uSpin.value = (spin / TAU) % 1
    kit.metal.uLock.value = speed > 2.4 ? kit.metal.uSpin.value : 0
    kit.metal.uFlash.value = clamp(speed - 2.4)
    kit.grooves.uMid.value.copy(mid)
    kit.grooves.uUp.value.set(0, 1, 0).applyQuaternion(turn)
    const down = smooth(clamp((carry - 0.3) / 0.6))
    kit.grooves.uKey.value.copy(warm.lerpVectors(AIR_KEY, DECK_KEY, down))
    kit.grooves.uCool.value.copy(cool.lerpVectors(AIR_COOL, DECK_COOL, down))

    // The light on the wall: up with the needle, and moving only while the disc turns.
    play += ((playing ? 1 : 0) - play) * (still ? 1 : 1 - Math.exp(-dt * 1.6))
    if (!still) music += dt * play
    kit.ribbon.uTime.value = music + 2.4
    kit.ribbon.uPlay.value = play
    kit.band.visible = play > 0.004

    // What has been bought drops into the bag, the last three to be seen.
    const bag = getBag()
    const last = bag.slice(-3)
    kit.bought.forEach((mesh, index) => {
      const id = last[index]
      mesh.visible = Boolean(id)
      if (!id) return
      const order = bag.length - last.length + index
      const fall = (drops[order] = still ? 1 : Math.min(1, (drops[order] ?? 0) + dt / 0.75))
      if (fall < 1) casting = true
      const high = (1 - fall) * (1 - fall) * 3.4 + Math.sin(fall * Math.PI) * 0.12 * (fall > 0.7 ? 1 : 0)
      mesh.material = kit.records[RECORDS.findIndex((record) => record.id === id)].material
      at.set((index - 1) * 0.09, 0.08 + SIZE / 2 + high + index * 0.05, 0.3 - index * 0.28).applyAxisAngle(Y, BAG.turn)
      mesh.position.set(...BAG.at).add(at)
      mesh.quaternion.copy(turned(-0.03 - index * 0.02, BAG.turn, (index - 1) * -0.035))
    })

    if (casting) stirShadows()
    if (!still && (casting || speed > 0.01 || play > 0.01 || (drawn > 0.02 && carry < 1))) stirScene()
  }
}

export default function Shop() {
  const [made, setMade] = useState(null)
  // In an effect and not in a memo: strict mode makes a memo twice and lets go of the one it keeps.
  useLayoutEffect(() => {
    const kit = build()
    setMade({ group: kit.group, step: player(kit) })
    return kit.dispose
  }, [])
  // After the scene has set its camera, and before the picture.
  useFrame((state, delta) => made?.step(state, delta), -4)
  return made && <primitive object={made.group} />
}
