"use client"

// What grows in the shop and what the visitor does with it: every stem in the buckets, and those that fly
// from them into the bunch. The page's scroll and its buttons say which are wanted there (choice.js); each
// then goes at its own pace, lifted out along its own length, over in an arc, and down into its place in the
// spiral. When something is added or taken away the rest move up to make room (bunch.js).
import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useState } from "react"
import * as THREE from "three"
import { getRide, stirScene, stirShadows } from "../store"
import { MIRROR } from "../world/mirror"
import { whole } from "../world/surfaces"
import { HAND, POTS, SETTING, VASE } from "../world/world"
import { arrange, BRINGS, GREENS, shelf, STEMS } from "./bunch"
import { chosenKinds, watchChoice } from "./choice"
import { KINDS, loosePetal, make, TINTS } from "./flowers"
import { MASSES, PAPER, petalDepth, petalMaterial } from "./petal"
import { createPaper } from "./paper"
import { clamp, CM, smooth } from "./plant"
import { createPanes, createSpill, gardenPicture } from "./rain"
import { createVase } from "./vase"

const UP = new THREE.Vector3(0, 1, 0)
const blend1 = THREE.MathUtils.lerp
const way = new THREE.Vector3()
const about = new THREE.Quaternion()
const ONE = new THREE.Vector3(1, 1, 1)
const NOWHERE = new THREE.Vector3()

// A stem's place (bunch.js, cm) as where it is and how it is turned, `from` a point of the scene. `drawn`: how
// far (0 to 1) the paper has drawn it in, and `most` how far it may lean there.
function pose({ at, tilt, way: round, turn, slide }, from, drawn = 0, most = 1) {
  tilt = blend1(tilt, Math.min(tilt * 0.94, most), drawn)
  way.set(Math.sin(tilt) * Math.cos(round), Math.cos(tilt), Math.sin(tilt) * Math.sin(round))
  const position = new THREE.Vector3(...at).addScaledVector(way, slide).multiplyScalar(CM).add(from)
  const turned = new THREE.Quaternion().setFromUnitVectors(UP, way).multiply(about.setFromAxisAngle(UP, turn - round))
  return { position, turned, way: way.clone(), slide: slide * CM }
}

// The hand that holds the bunch: how high over the counter, and how much the feet are drawn in below it.
const HELD = [
  { at: new THREE.Vector3(HAND[0], 0.92, HAND[2]), splay: 0.52, cut: -9 },
  { at: new THREE.Vector3(VASE.at[0], VASE.tall + 0.02, VASE.at[2]), splay: 0.3, cut: VASE.tall },
]

function grow(gl, lite) {
  const material = petalMaterial()
  const depth = petalDepth()
  const kinds = new Map()
  for (const [kind, { ways }] of Object.entries(KINDS)) for (let one = 0; one < ways; one++) kinds.set(`${kind}${one}`, [])
  const flyers = []
  for (const { kind, way: made, pot, place } of shelf(POTS, CM)) {
    const glass = pot.of === "glass"
    // One that leans out over the front has its leaves in the bucket's wall: it is drawn from the rim up.
    const over = place.tilt * Math.sin(place.way) > 0.08
    kinds.get(`${kind}${made}`).push({ ...pose(place, NOWHERE), pot, cut: pot.at[1] + (glass ? pot.tall : over ? pot.tall - 0.02 : 0.06), splay: glass ? 0.62 : 1, front: place.at[2], kind, first: POTS.find((one) => one.kind === kind) === pot })
  }
  // Those that fly are the front ones of the first bucket of their kind.
  for (const stem of STEMS) {
    const free = kinds.get(`${stem.kind}${stem.way}`).filter((one) => one.first && !one.flyer)
    const home = free.reduce((a, b) => (!a || b.front > a.front ? b : a), null) || kinds.get(`${stem.kind}${stem.way}`).find((one) => !one.flyer)
    home.flyer = { stem, home, p: 0, wait: 0, at: new THREE.Vector3(), turned: new THREE.Quaternion(), settled: false }
    flyers.push(home.flyer)
  }
  // What the counter does not give back: the drops that lie on it, and poppies, for orange with the sky in wet
  // zinc is pink.
  const unmirrored = (mesh, all = mesh.count) => (mesh.onBeforeRender = () => (mesh.count = MIRROR.drawing && ["drops", "poppy"].includes(mesh.userData.kind) ? 0 : all))
  const group = new THREE.Group()
  const plants = new THREE.Group()
  group.add(plants)
  for (const [name, stems] of kinds) {
    if (!stems.length) continue
    const geometry = whole(make(name.slice(0, -1), Number(name.slice(-1))))
    const hold = new THREE.InstancedBufferAttribute(new Float32Array(stems.length * 4), 4)
    geometry.setAttribute("aHold", hold)
    const mesh = new THREE.InstancedMesh(geometry, material, stems.length)
    mesh.customDepthMaterial = depth
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    stems.forEach((one, index) => {
      mesh.setMatrixAt(index, new THREE.Matrix4().compose(one.position, one.turned, ONE))
      hold.setXYZW(index, one.cut, one.splay, one.slide, 0)
      if (one.flyer) Object.assign(one.flyer, { mesh, index, hold })
    })
    mesh.userData.kind = name.slice(0, -1)
    unmirrored(mesh)
    plants.add(mesh)
  }
  const petals = (spots) => {
    const mesh = new THREE.InstancedMesh(whole(loosePetal()).setAttribute("aHold", new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap(() => [-9, 1, 0, 0])), 4)), material, spots.length)
    mesh.userData.white = mesh.geometry.attributes.color.array.slice()
    mesh.customDepthMaterial = depth
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    spots.forEach(([x, z, turn, size], index) => mesh.setMatrixAt(index, matrix.compose(a.set(x, 0.004, z), turnedNow.setFromEuler(spin.set(0, turn, 0)), c.setScalar(size))))
    unmirrored(mesh)
    group.add(mesh)
    return mesh
  }
  // The one that falls, and those that have fallen.
  const loose = petals([[0, 0, 0, 1]])
  loose.visible = false
  for (const [kind, spots] of Object.entries(FALLEN)) dye(petals(spots), kind)
  const spill = createSpill(lite)
  unmirrored(spill)
  const vase = createVase(gl, VASE, { lite, throws: true })
  const jars = POTS.filter(({ of }) => of === "glass").map((pot) => ({ pot, vase: createVase(gl, pot, { lite }), stems: [...kinds.values()].flat().filter((one) => one.pot === pot) }))
  const paper = createPaper()
  group.add(createPanes(), spill, vase.group, paper.group, ...jars.map((jar) => jar.vase.group))
  POTS.forEach((pot, index) => {
    if (index >= 9) return
    const { head } = KINDS[pot.kind]
    MASSES.value[index].set(pot.at[0], pot.at[1] + pot.tall + (pot.rise - 4) * CM, pot.at[2] + 0.1, Math.max(pot.rim * 1.25, Math.sqrt(pot.count) * head * CM * 0.8))
  })
  // The leaves fly first, then the kinds by turns.
  const rank = ({ stem }) => (stem.kind in GREENS ? stem.index : 6 + stem.index * 2 + Object.keys(KINDS).indexOf(stem.kind) * 0.3)
  const order = [...flyers].sort((one, two) => rank(one) - rank(two))
  return { group, plants, loose, spill, vase, jars, vases: [vase, ...jars.map((jar) => jar.vase)], paper, flyers, order, depth, state: { chosen: null, bunch: null, held: null, drawn: 0, open: 0, opened: 0, looked: 0, stood: 0 } }
}

// Petals that have come down on the zinc already: [x, z, how it lies, how large].
const FALLEN = {
  tulip: [[3.36, 1.02, 0.7, 1.15], [2.2, 1.62, 2.6, 1.05], [2.62, 2.35, 4.1, 1.2], [0.62, 2.3, 1.2, 1.1], [-0.52, 2.72, 5.2, 1.15]],
  ranunculus: [[4.42, 1.3, 2.2, 0.95], [3.5, 1.72, 5.0, 0.8], [3.12, 2.75, 0.4, 0.95], [1.06, 2.05, 3.4, 0.9], [0.12, 2.5, 2.0, 0.95], [-0.2, 3.05, 5.9, 0.85], [8.72, 1.5, 1.1, 0.9], [7.42, 2.62, 4.4, 0.95]],
  poppy: [[7.0, 1.42, 2.9, 1.1], [8.28, 2.12, 0.5, 1.2], [6.2, 2.3, 4.6, 1.15]],
}

// A stem as a vase knows it: a rod from its lip down to its foot.
const THICK = { tulip: 0.0155, delphinium: 0.0165, eucalyptus: 0.0135, fern: 0.0095 }
function rod({ kind, position, way: line, slide, splay }, { at, tall }, index) {
  const grip = position.clone().addScaledVector(line, -slide)
  // Under the hand it is drawn in, as petal.js draws it.
  const where = (y) => {
    const down = (at[1] + y - grip.y) / line.y
    const by = down < 0 ? splay : 1
    return [grip.x + line.x * down * by - at[0], y, grip.z + line.z * down * by - at[2]]
  }
  return [where(tall - 0.002), where(0.13 + 0.05 * ((index * 0.618) % 1)), THICK[kind] || 0.0105, kind in GREENS ? 0.1 : 0.35 + 0.6 * ((index * 0.38) % 1)]
}

// When the ride wants the stems of its first choice in the bunch: one after another, over the way to the
// second stop (in beats), all home by its middle.
const FIRST = [0.62, 1.4]
const LAST = 0.3
// Then the paper closes, the twine goes round, and past the middle of the way along the counter the same
// stems stand in the vase.
const SHUT = [1.95, 2.3]
const TIED = [2.27, 2.5]
const MOVED = 3.05
const ALL = new Set(Object.keys(BRINGS))

// Once the bunch stands in its vase a petal comes away: seconds before it does, and how long it falls.
const LET_GO = 1.4
const FALLS = 3.8
const spin = new THREE.Euler()
function drop(loose, chosen, seconds) {
  const kind = ["poppy", "tulip", "ranunculus", "daisy", "delphinium"].find((one) => chosen.has(one))
  const u = clamp((seconds - LET_GO) / FALLS)
  loose.visible = Boolean(kind) && u > 0
  if (!loose.visible) return
  // It rocks from side to side, slower as it nears the zinc, and turns as it goes.
  const rock = u * 13
  const left = (1 - u) ** 0.7
  c.set(VASE.at[0] - 0.55 - 0.32 * u + 0.17 * Math.sin(rock) * left, 0.004 + 2.0 * (1 - u - 0.028 * Math.sin(rock * 2) * left), VASE.at[2] + 0.45 + 0.62 * u)
  turnedNow.setFromEuler(spin.set(0.35 * Math.sin(rock * 0.7) * left, 0.5 + u * 2.1, -0.95 * Math.cos(rock) * left, "YXZ"))
  loose.setMatrixAt(0, matrix.compose(c, turnedNow, ONE))
  loose.instanceMatrix.needsUpdate = true
  dye(loose, kind)
}
// A petal's colour goes into its points: as one of the instance's own it would be an attribute too many.
function dye({ geometry, userData }, kind) {
  if (userData.kind === kind) return
  userData.kind = kind
  const tint = new THREE.Color(TINTS[kind]).toArray()
  const { color } = geometry.attributes
  color.array.forEach((_, at) => (color.array[at] = userData.white[at] * tint[at % 3]))
  color.needsUpdate = true
}
const matrix = new THREE.Matrix4()
const [a, c, d, e] = [0, 1, 2, 3].map(() => new THREE.Vector3())
const turnedNow = new THREE.Quaternion()

export default function Shop({ look, lite }) {
  const gl = useThree((state) => state.gl)
  // Made as it is mounted and not while React renders: what is thrown away is then what was disposed of, and
  // the pictures the glass sees are never those of a shop that is gone.
  const [shop, setShop] = useState(null)
  useLayoutEffect(() => {
    const made = grow(gl, lite)
    setShop(made)
    return () => {
      made.vases.forEach((vase) => vase.dispose())
      made.group.traverse((part) => {
        part.geometry?.dispose()
        part.material?.dispose()
      })
      made.depth.dispose()
      made.paper.dispose()
    }
  }, [gl, lite])
  useEffect(() => watchChoice(stirScene), [])

  useFrame(({ scene, clock }, delta) => {
    if (!shop) return
    const { state, order } = shop
    const ride = getRide()
    // The second page looks at the bunch with everything in it: on the counter, and then in the vase.
    const about = ride.journey?.id === "about"
    const t = about ? (ride.t < 1.08 ? 1.6 : 3.5) : ride.t
    const chosen = about ? ALL : chosenKinds()
    const held = HELD[t > MOVED ? 1 : 0]
    const shut = clamp((t - SHUT[0]) / (SHUT[1] - SHUT[0]))
    const drawn = t > MOVED ? 0 : smooth(0.45, 1, shut)
    const step = Math.min(delta, 0.1)
    const jump = ride.still || held !== state.held
    if (chosen !== state.chosen || held !== state.held || drawn !== state.drawn) {
      if (chosen !== state.chosen) state.bunch = arrange(chosen)
      const { places, wide } = state.bunch
      state.open = clamp((wide - 0.55) / 0.35)
      PAPER.value.w = state.open
      for (const flyer of shop.flyers) {
        const place = places.get(flyer.stem)
        if (place) flyer.goal = pose(place, held.at, drawn, (flyer.stem.kind in GREENS ? 0.36 : 0.56) + 0.24 * state.open)
      }
      // What a press brings comes one behind the other.
      if (state.chosen) shop.flyers.forEach((flyer) => {
        const wanted = chosen.has(flyer.stem.kind) || flyer.stem.kind in GREENS
        if (wanted !== flyer.wanted) flyer.wait = flyer.stem.index * 0.13
      })
      if (chosen !== state.chosen) {
        const inWater = [...places].map(([stem, place]) => ({ kind: stem.kind, splay: HELD[1].splay, ...pose(place, HELD[1].at) }))
        shop.vase.fill(inWater.map((one, index) => rod(one, VASE, index)))
      }
      Object.assign(state, { chosen, held, drawn })
    }
    state.opened = jump ? state.open : state.opened + clamp(state.open - state.opened, -step / 1.2, step / 1.2)
    let moved = shop.paper.pose(shut, state.opened, clamp((t - TIED[0]) / (TIED[1] - TIED[0])))
    const flying = order.filter(({ stem }) => stem.kind in GREENS || chosen.has(stem.kind))
    shop.flyers.forEach((flyer) => {
      const place = flying.indexOf(flyer)
      flyer.wanted = place >= 0
      const from = FIRST[0] + (FIRST[1] - LAST - FIRST[0]) * (place / Math.max(1, flying.length - 1))
      const goal = flyer.wanted ? clamp((t - from) / LAST) : 0
      if (flyer.wait > 0 && Math.abs(goal - flyer.p) > 0.4) {
        flyer.wait -= step
        moved = true
        return
      }
      const was = flyer.p
      flyer.p = jump ? goal : flyer.p + clamp(goal - flyer.p, -step / 1.25, step / 1.25)
      if (!flyer.goal) return
      if (!flyer.settled) {
        flyer.at.copy(flyer.goal.position)
        flyer.turned.copy(flyer.goal.turned)
      }
      // In the bunch it moves over for the others, unhurried.
      const ease = jump ? 1 : 1 - Math.exp(-step * 4)
      const off = flyer.at.distanceToSquared(flyer.goal.position) + (1 - Math.abs(flyer.turned.dot(flyer.goal.turned)))
      if (flyer.p === was && flyer.settled && off < 1e-7) return
      flyer.at.lerp(flyer.goal.position, ease)
      flyer.turned.slerp(flyer.goal.turned, ease)
      flyer.settled = true
      moved = true
      const { home, p } = flyer
      // Out along its own length, over, and down along the length it will have.
      const far = home.position.distanceTo(flyer.at)
      const u = smooth(0, 1, p)
      a.copy(home.position)
      e.copy(flyer.at)
      c.copy(UP).applyQuaternion(home.turned).multiplyScalar(1.3 + far * 0.14).add(a)
      d.copy(UP).applyQuaternion(flyer.turned).multiplyScalar(1.3 + far * 0.14).add(e)
      const v = 1 - u
      const at = a.multiplyScalar(v * v * v).addScaledVector(c, 3 * v * v * u).addScaledVector(d, 3 * v * u * u).addScaledVector(e, u * u * u)
      turnedNow.slerpQuaternions(home.turned, flyer.turned, smooth(0.15, 0.85, p))
      flyer.mesh.setMatrixAt(flyer.index, matrix.compose(at, turnedNow, ONE))
      flyer.mesh.instanceMatrix.needsUpdate = true
      flyer.hold.setXYZW(flyer.index, p < 0.02 ? home.cut : p > 0.98 ? held.cut : -9, 1 + (held.splay - 1) * smooth(0.45, 1, p), home.slide + (flyer.goal.slide - home.slide) * p, drawn * p)
      flyer.hold.needsUpdate = true
    })
    const gathered = shop.flyers.reduce((sum, { p }) => sum + p, 0) / 24
    MASSES.value[9].set(held.at.x, held.at.y + 0.72, held.at.z, 0.02 + 0.98 * clamp(gathered))
    if (moved || !state.looked) for (const { pot, vase, stems } of shop.jars) vase.fill(stems.filter(({ flyer }) => !flyer || flyer.p < 0.02).map((one, index) => rod(one, pot, index)))
    const stood = state.stood
    state.stood = t < 3.25 || about ? 0 : ride.still ? LET_GO + FALLS : Math.min(LET_GO + FALLS, stood + step)
    if (stood !== state.stood) {
      drop(shop.loose, chosen, state.stood)
      moved = moved || shop.loose.visible
    }

    // The glass: what it sees round it is taken once, when the garden is there to be seen.
    const ready = gardenPicture().image ? 2 : 1
    for (const vase of shop.vases) {
      vase.uniforms.uSeconds.value = clock.elapsedTime
      vase.uniforms.uSunLight.value.copy(look.current.key).multiplyScalar((look.current.light * SETTING.sun * 2.7) / Math.PI)
      vase.turn()
      if (state.looked < ready) vase.look(scene, [shop.plants, shop.loose, shop.spill, ...shop.vases.map(({ group }) => group)])
    }
    // Looking round, it had the shadows drawn without the flowers.
    if (moved || state.looked < ready) stirShadows()
    state.looked = Math.max(state.looked, ready)
  }, -4)

  return shop && <primitive object={shop.group} />
}
