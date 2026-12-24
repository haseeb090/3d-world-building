"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import * as THREE from "three"
import { asset } from "../asset"
import { getJourney, getRide, holdAsset, stirScene, stirShadows } from "../store"
import { THEME } from "../theme"
import { buildAhead } from "../world/once"
import { PICTURE } from "../world/Picture"
import { inWorld } from "../world/style"
import { whole } from "../world/surfaces"
import { BUILT, SETTING, SHINING } from "../world/world"
import { clearGlass } from "./glass"
import { GROUP, GROUPS, lever, machine, underGroup } from "./machine"
import { cup, dropShapes, throughCup } from "./pour"
import { polished, roomSeen } from "./reflect"
import { MACHINE, SERVED, SUN_SPIN } from "./room"
import { bakedOf, domesOf, floorOf, giltOf, marbleOf, opalOf, streetOf, wovenOf } from "./things"

// What moves in the bar, what is polished and what is poured. Mounted by both pages (routes/).

const UP = new THREE.Vector3(0, 1, 0)

function make(gl, lite) {
  // The same light as the scene's (world/Scene.js), to see the room by.
  const [, look] = THEME.light[0]
  const light = {
    sun: new THREE.Vector3(-0.5, look.sunY * 1.6 + 0.03, 0.62).normalize().applyAxisAngle(UP, SUN_SPIN),
    sunColour: new THREE.Color(look.key).multiplyScalar(look.light * 2.7 * SETTING.sun),
    day: new THREE.Color(look.skyHorizon).multiplyScalar((look.ambient * 1.6 * SETTING.ambient) / Math.PI * 2.6),
  }
  const seconds = { value: 0 }
  const poured = cup(light, { pours: true, seconds })
  poured.group.position.set(...underGroup(GROUPS[1], MACHINE, GROUP.grille))
  poured.group.rotation.y = MACHINE.turn + GROUPS[1].angle + GROUPS[1].twist
  // One made already, under the other group, and one taken to the table.
  const first = cup(light, { seconds, sheet: [0.34, 0.5], lean: -0.3 })
  first.group.position.set(...underGroup(GROUPS[0], MACHINE, GROUP.grille))
  const served = cup(light, { served: true, seconds, sheet: [0.2, 0.28], lean: -0.25 })
  served.group.position.set(...SERVED)
  for (const one of [first, served]) {
    one.uniforms.uLevel.value = 0.0485
    one.uniforms.uSteam.value = 1.6
  }
  const street = streetOf()
  const room = roomSeen(whole(BUILT), { ...light, street })
  room.draw(gl)
  return {
    seconds, poured, first, served, street, room,
    chrome: throughCup(polished(inWorld(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }))), SERVED, light.sun),
    floor: floorOf(gl, lite), stone: marbleOf(gl, lite, light.sun), woven: wovenOf(), baked: bakedOf(), gilt: giltOf(),
    glass: clearGlass(light), domes: domesOf(), opal: opalOf(),
    machine: whole(machine()), lever: whole(lever()), shining: whole(SHINING),
  }
}
function unmake({ seconds, shining, domes, glass, ...rest }) {
  dropShapes()
  for (const thing of [...Object.values(rest), ...domes, ...Object.values(glass)]) thing.dispose()
}

// What a list of [t, value] says at a t, eased from each to the next.
function keyed(keys, t) {
  const next = keys.findIndex(([at]) => at > t)
  if (next === 0) return keys[0][1]
  if (next < 0) return keys.at(-1)[1]
  const [[from, a], [to, b]] = [keys[next - 1], keys[next]]
  return THREE.MathUtils.lerp(a, b, THREE.MathUtils.smoothstep(t, from, to))
}

export default function Bar({ lite }) {
  const gl = useThree((state) => state.gl)
  const [made, setMade] = useState(null)
  // In an effect and not in a memo: some of it is drawn by the graphics card as it is made, and
  // React's strict mode makes a memo twice and lets go of the one it keeps.
  useLayoutEffect(() => {
    const next = make(gl, lite)
    setMade(next)
    return () => unmake(next)
  }, [gl, lite])
  return made && <Drawn made={made} />
}

function Drawn({ made }) {
  const gl = useThree((state) => state.gl)
  const levers = useRef([])
  const drawn = useRef(null)
  // The first picture waits for the one file there is to fetch, and for the face of the lettering.
  useEffect(() => {
    const release = holdAsset()
    let gone = false
    const picture = new Image()
    picture.src = asset("/bar/street.webp")
    const street = picture.decode().then(() => {
      if (gone) return
      made.street.picture.image = picture
      made.street.picture.needsUpdate = true
      made.room.draw(gl)
      stirScene()
    })
    Promise.allSettled([street, made.gilt.draw()]).then(release)
    return () => {
      gone = true
      release()
    }
  }, [gl, made])
  // Steam goes over the finished picture (pour.js), after whatever a kit puts there.
  useEffect(() => {
    const before = PICTURE.after
    PICTURE.after = (state) => {
      before?.(state)
      const depth = PICTURE.target?.depthTexture
      if (!depth) return
      const clear = state.gl.autoClear
      state.gl.autoClear = false
      for (const one of [made.poured, made.first, made.served]) one.over(state.gl, state.camera, depth)
      state.gl.autoClear = clear
    }
    const built = [made.poured, made.first, made.served].map(({ late }) => buildAhead(late, true))
    return () => {
      PICTURE.after = before
      built.forEach((drop) => drop())
    }
  }, [made])

  useFrame(({ clock }, delta) => {
    const { t, still } = getRide()
    const { smoothstep } = THREE.MathUtils
    const journey = getJourney()
    const pour = journey?.id === "home" ? t - 2 : -1
    // How far round the view the shadows reach: SETTING says from where to where, here both the same.
    SETTING.shadow.fill(keyed(journey?.shadows ?? [[0, 6.6]], t))
    // The lever is drawn down, and comes up by itself as the cup fills.
    const down = smoothstep(pour, 0.0, 0.14) * (1 - 0.98 * smoothstep(pour, 0.2, 0.96))
    levers.current.forEach((one, index) => one && one.rotation.set(0.42 + (index === 1 ? down * 1.3 : 0), 0, 0))
    if (down !== drawn.current) stirShadows()
    drawn.current = down
    const { poured, first, served } = made
    const u = poured.uniforms
    u.uLevel.value = THREE.MathUtils.lerp(0.0105, 0.0505, Math.min(1, Math.max(0, (pour - 0.13) / 0.72)) ** 0.85)
    u.uRun.value.set(smoothstep(pour, 0.93, 1.0) * 1.05, smoothstep(pour, 0.1, 0.16))
    u.uFlow.value = smoothstep(pour, 0.14, 0.2) * (1 - smoothstep(pour, 0.9, 0.97))
    u.uSteam.value = smoothstep(pour, 0.16, 0.4) * 1.3
    poured.group.visible = pour > -0.75 && pour < 1.6
    first.group.visible = pour < -0.6
    for (const one of [poured, first, served]) one.settle(PICTURE.target?.depthTexture)
    // What runs and what rises goes on while the page rests.
    if (!still) {
      made.seconds.value = clock.elapsedTime
      u.uPushed.value = (u.uPushed.value + Math.min(delta, 0.1) * u.uFlow.value * 0.035) % 64
    }
    if (!still && (pour > -0.4 || pour < -1)) stirScene()
  })

  return (
    <group>
      <mesh geometry={made.street.geometry} material={made.street.material} frustumCulled={false} />
      <mesh geometry={made.floor.geometry} material={made.floor.material} receiveShadow />
      <mesh geometry={made.stone.geometry} material={made.stone.material} receiveShadow frustumCulled={false} />
      <mesh geometry={made.woven.geometry} material={made.woven.material} castShadow receiveShadow frustumCulled={false} />
      <mesh geometry={made.gilt.geometry} material={made.gilt.material} renderOrder={1} frustumCulled={false} />
      <mesh geometry={made.opal} material={made.glass.skin} renderOrder={1} frustumCulled={false} />
      {made.baked.meshes.map((mesh) => <primitive key={mesh.uuid} object={mesh} />)}
      <primitive object={made.poured.group} />
      <primitive object={made.first.group} />
      <primitive object={made.served.group} />
      {made.domes.map((geometry) => (
        <group key={geometry.uuid}>
          <mesh geometry={geometry} material={made.glass.skin} renderOrder={3} />
          <mesh geometry={geometry} material={made.glass.line} renderOrder={4} />
        </group>
      ))}
      <mesh geometry={made.shining} material={made.chrome} castShadow receiveShadow frustumCulled={false} />
      <group position={MACHINE.at} rotation-y={MACHINE.turn}>
        <mesh geometry={made.machine} material={made.chrome} castShadow receiveShadow />
        {GROUPS.map(({ angle }, index) => (
          <group key={index} rotation-y={angle}>
            <group position={[0, GROUP.pivot, GROUP.out]} ref={(one) => { levers.current[index] = one }}>
              <mesh geometry={made.lever} material={made.chrome} castShadow receiveShadow />
            </group>
          </group>
        ))}
      </group>
    </group>
  )
}
