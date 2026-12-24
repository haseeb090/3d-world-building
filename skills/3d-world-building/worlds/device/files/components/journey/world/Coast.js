"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { choiceOf } from "../product/choice"
import { getRide, stirScene } from "../store"
import { stone } from "./basalt"
import { createGlow } from "./glow"
import { away, bySky, createHandset } from "./handset"
import { createLive } from "./live"
import { PICTURE } from "./Picture"
import { poseTrack } from "./pose"
import { LIVE } from "./Products"
import { createShore } from "./shore"
import { SECONDS, SUN, createMaterial } from "./style"
import { SURFACE_MAP } from "./surfaces"
import { levelAt, wetTo } from "./tide"
import { createReflection, createWater } from "./water"
import { createStone, createTide } from "./wet"
import { COLUMNS, FAR_COLUMNS, HANDSET, OWN, SCREENS } from "./world"

// The bay the phone stands in. Both pages name it as their journey's `Scene`; the journey's `tide`
// track says the hour, and everything here follows from that one number (tide.js).
const HOUR = { hour: 19 }
const NOTICE = { show: 0, off: 0 }

function createCoast(lite) {
  const group = new THREE.Group()
  const count = lite ? 1 : SCREENS.length
  const tide = createTide()
  const glow = createGlow(count)
  const rock = createStone(tide, glow, count)
  const near = new THREE.Mesh(stone(COLUMNS, { fine: lite ? 0.67 : 1 }), rock)
  near.castShadow = near.receiveShadow = true
  const far = new THREE.Mesh(stone(FAR_COLUMNS, { lean: [0.2, -0.08] }), createStone(tide, glow, count, 2))
  const reflection = lite ? null : createReflection()
  const water = createWater(tide, glow, count, reflection)
  // Under everything, so that where there is no stone the water is simply deep.
  const deep = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ fog: false }))
  deep.material.color = tide.uDeep.value
  deep.position.y = -1.3
  const shore = createShore(tide, glow, createStone(tide, glow, count, 28))
  group.add(near, far, deep, water, shore.group)
  const handset = HANDSET ? createHandset(createMaterial, glow, count) : null
  if (handset) {
    handset.group.matrixAutoUpdate = false
    group.add(handset.group)
  }
  const live = OWN || !HANDSET ? null : createLive()
  if (live) group.add(live.group)
  // A journey's own tracks, beside the kit's: `tide` and `notice`.
  const tracks = new WeakMap()
  const dressed = new WeakSet()
  const [now, note] = [{}, {}]
  let mood = null
  // Where the visitor chooses the screen, the hour's light on the sea goes with it: the last stop
  // of the journey's own `daylight` is moved to the light that screen has (journeys/home.js).
  function choose(journey, still) {
    const wanted = journey.lightOf?.[choiceOf("phone")] ?? journey.lightOf?.tide
    if (wanted === undefined || mood === wanted) return
    const by = mood === null || still || Math.abs(wanted - mood) < 0.004 ? 1 : 0.045
    mood = mood === null ? wanted : mood + (wanted - mood) * by
    journey.daylight.at(-1)[1] = mood
    stirScene()
  }
  return {
    group,
    reflection,
    step(state, look) {
      const ride = getRide()
      const { journey, t } = ride
      if (!journey) return
      if (!tracks.has(journey)) tracks.set(journey, [poseTrack(journey.poses?.tide || [], HOUR), poseTrack(journey.poses?.notice || [], NOTICE)])
      choose(journey, ride.still)
      const [tideTrack, noticeTrack] = tracks.get(journey)
      const { hour } = tideTrack(t, now)
      const level = levelAt(hour)
      tide.uLevel.value = level
      tide.uBeen.value = wetTo(hour)
      tide.uSeconds.value = SECONDS.value
      tide.uGrain.value = SURFACE_MAP.value ? 1 : 0
      tide.uDeep.value.copy(look.skyHorizon).multiplyScalar(0.03).add(DEEP)
      water.position.y = level
      if (reflection) reflection.level = level
      shore.buoy.position.y = level
      shore.buoy.rotation.set(0.03 * Math.sin(SECONDS.value * 0.9), 0, 0.035 * Math.sin(SECONDS.value * 0.74 + 1))
      tide.uFog.value.copy(look.fog)
      glow.sky(look, SUN.value, hour)
      const phone = LIVE.get("phone")
      if (phone?.root && handset) {
        // The kit's slab and dark plate are out of sight; its screen goes with the display.
        const inner = phone.root.children[0]
        const [slab, plate, screen] = inner.children
        slab.visible = plate.visible = false
        const apart = screen.position.z / 20
        handset.part(apart)
        screen.position.z = away("display", apart)
        phone.root.updateWorldMatrix(true, true)
        handset.group.matrix.copy(inner.matrixWorld)
        handset.group.matrixWorldNeedsUpdate = true
        const shown = (phone.variant === "tide" ? 1 - (phone.next ? phone.fade : 0) : 0) + (phone.next === "tide" ? phone.fade : 0)
        live?.step(screenOf(phone.root), hour, shown, noticeTrack(t, note))
      }
      SCREENS.forEach(({ id }) => {
        const root = LIVE.get(id)?.root
        if (!root || dressed.has(root)) return
        dressed.add(root)
        if (live && id === "phone") screenOf(root).parent.children[1].removeFromParent() // its still.webp
        root.traverse((mesh) => mesh.isMesh && bySky(mesh.material, glow, count, { boxes: id === "phone" ? 0.12 : 0, soft: 0.3 }))
      })
      SCREENS.slice(0, count).forEach(({ id, picture }, index) => {
        const product = LIVE.get(id)
        product?.root?.updateWorldMatrix(true, true)
        glow.screen(index, product?.root && screenOf(product.root), picture)
      })
    },
    dispose() {
      reflection?.dispose()
      glow.dispose()
      shore.dispose()
      live?.dispose()
      group.traverse((thing) => {
        thing.geometry?.dispose()
        thing.material?.dispose()
      })
    },
  }
}
const DEEP = new THREE.Color(0.0008, 0.004, 0.0055)

// The mesh a product's picture is on: the kit gives it the finish that glows (finish.js `screen`).
const found = new WeakMap()
function screenOf(root) {
  if (!found.has(root)) root.traverse((mesh) => mesh.material?.map && !found.has(root) && found.set(root, mesh))
  return found.get(root)
}

export default function Coast({ look, lite }) {
  const made = useMemo(() => createCoast(lite), [lite])
  useEffect(() => {
    // The scene's picture draws this mirror in place of the engine's, which cannot change height.
    PICTURE.mirror = made.reflection
    return () => {
      PICTURE.mirror = null
      made.dispose()
    }
  }, [made])
  useFrame((state) => made.step(state, look.current), -3)
  return <primitive object={made.group} />
}
