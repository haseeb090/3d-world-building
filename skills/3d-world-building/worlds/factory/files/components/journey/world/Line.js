"use client"

import { useFrame } from "@react-three/fiber"
import { useLayoutEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import { getRide } from "../store"
import { birdParts, createBird } from "./bird"
import { createArcs, createHoses, createLamps } from "./glow"
import { createFinish, createSeen, SEEN } from "./hall"
import { door, wing } from "./panels"
import { ARM, BALANCE, HOSES, reachFor, robotParts } from "./robot"
import { whole } from "./surfaces"
import { STILL, arcAt, tipAt, turnOf } from "./weld"
import { createMaterial } from "./style"
import { createBuilder } from "./build"
import { CRANE_SHAPE, DOOR, HALL, LAMP_BAYS, PANELS_AT, PERCHES, ROBOTS, SLATS, TROLLEY, TROLLEY_SHAPE } from "./world"

// The line at work: the robots and the panels they weld, the lamps of the hall, and the arcs with the
// light, the sparks and the smoke they throw. A journey says how far it has woken (`shift`):
//   lamps    [[moment, how far down the hall they are lit, as z], ...]
//   crane    [[moment, where the crane is, as z], ...]
//   work     [[moment, how many stations are at work, from the visitor on], ...]
//   trolley  [[moment, how far down the aisle the finished panel is, as z], ...]
//   door     [[moment, how far the dock's door is up, 0 to 1], ...]
const PARTS = ["foot", "rest", "upper", "sleeve", "rod", "fore", "wrist"]
const NEAR = 10.2 // metres within which a robot is drawn with every bolt
const SIDE = 0.235
const REST = { out: 1.28, up: 1.36, down: 1.42 } // how it stands before the shift: arm folded, torch hanging

const value = (stops, t) => {
  let from = stops[0]
  for (const next of stops) {
    if (next[0] > t) return t <= from[0] ? from[1] : from[1] + ((next[1] - from[1]) * (t - from[0])) / (next[0] - from[0])
    from = next
  }
  return from[1]
}
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

// The dock's door: slats that ride up in their tracks and go one by one into the case over it.
function createDoor() {
  const b = createBuilder()
  const { many, high } = SLATS
  // Each laps over the next, so that no light comes between them.
  b.box(DOOR.wide + 0.1, high + 0.02, 0.045, { color: "#6f7d83", is: "painted", size: 2, rough: 0.36 })
  const material = createMaterial()
  const mesh = new THREE.InstancedMesh(whole(b.geometry()), material, many)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  const matrix = new THREE.Matrix4()
  return {
    mesh,
    set(up) {
      for (let slat = 0; slat < many; slat++) mesh.setMatrixAt(slat, matrix.makeTranslation(DOOR.x, Math.min(slat * high + 0.018 + up * DOOR.high * 1.02, DOOR.high + 0.2), HALL.dock + 0.16 + 0.03 * (slat % 2)))
      mesh.instanceMatrix.needsUpdate = true
    },
    dispose: () => [mesh, mesh.geometry, material].forEach((thing) => thing.dispose()),
  }
}

// What the visitor has behind them, and sees only in what is polished: the end of the hall, a wall of
// panes full of cool sky, and strips of clear sheet in the slopes of the roof, which turn away from
// whoever looks toward the dock. It is the white cloth a photographer hangs behind the camera.
function createDaylight() {
  const b = createBuilder()
  for (let x = 0; x < 18; x++) for (let y = 0; y < 7; y++) b.add(new THREE.PlaneGeometry(1.2, 1.06).rotateY(Math.PI), { at: [(x - 8.5) * 1.36, 1.5 + y * 1.2, HALL.back - 0.05] })
  const rise = HALL.ridge - HALL.gutter
  for (let z = HALL.back - HALL.bay / 2; z > HALL.dock; z -= HALL.bay) for (let x = -10.2; x < 11; x += 2.55) b.add(new THREE.PlaneGeometry(0.95, HALL.bay * 0.8).rotateX(Math.PI / 2 + Math.atan2(rise, HALL.bay)), { at: [x, HALL.gutter + rise / 2 - 0.05, z] })
  const material = new THREE.MeshBasicMaterial({ fog: false })
  const mesh = new THREE.Mesh(b.geometry(), material)
  return { mesh, dispose: () => [mesh.geometry, material].forEach((thing) => thing.dispose()) }
}

// The crane and the trolley: shapes of the world's own that travel.
function createMover(shape) {
  const material = createMaterial()
  const mesh = new THREE.Mesh(whole(shape.clone()), material)
  mesh.castShadow = mesh.receiveShadow = true
  return { mesh, dispose: () => [mesh.geometry, material].forEach((thing) => thing.dispose()) }
}

export default function Line({ lite }) {
  const lights = useRef([])
  // Made in an effect and not in a memo: strict mode would keep one whose textures it had let go.
  const [made, setMade] = useState(null)
  useLayoutEffect(() => {
    const paint = createFinish({ paint: lite ? "clean" : "worn" })
    const steel = createFinish({ side: THREE.DoubleSide })
    const batch = (geometries, many, material) => {
      const mesh = new THREE.BatchedMesh(many, geometries.reduce((sum, geometry) => sum + geometry.attributes.position.count, 0), 0, material)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.sortObjects = false
      return { mesh, dispose: () => mesh.dispose(), ids: geometries.map((geometry) => mesh.addGeometry(whole(geometry))) }
    }
    const care = lite ? 1 : 2
    const [near, far] = [robotParts(care), robotParts(0)]
    const robots = batch([...PARTS.map((name) => near[name]), ...PARTS.map((name) => far[name])], ROBOTS.length * PARTS.length, paint)
    const arms = ROBOTS.map((robot, index) => ({
      ...robot,
      ids: PARTS.map((_, part) => robots.mesh.addInstance(robots.ids[part])),
      matrices: Object.fromEntries(PARTS.map((name) => [name, new THREE.Matrix4()])),
      seams: robot.seams.map((seam) => seam.map((at) => new THREE.Vector3(...at).applyMatrix4(robot.panel).toArray())),
      off: new THREE.Vector3(...robot.off).transformDirection(robot.panel).toArray(),
      near: null, awake: 0, tip: new THREE.Vector3(), arc: 0, pose: {}, index,
    }))
    const bird = birdParts()
    const panels = batch([door(care), wing(care), door(0), wing(0), ...Object.values(bird)], PANELS_AT.length + Object.keys(bird).length, steel)
    PANELS_AT.forEach(({ kind, matrix, far: plain }) => panels.mesh.setMatrixAt(panels.mesh.addInstance(panels.ids[(kind === "wing" ? 1 : 0) + (plain ? 2 : 0)]), matrix))
    const birds = Object.fromEntries(Object.keys(bird).map((name, index) => [name, panels.mesh.addInstance(panels.ids[4 + index])]))
    const hoses = createHoses(ROBOTS.length * HOSES.length)
    for (let index = 0; index < ROBOTS.length * HOSES.length; index++) hoses.look(index, HOSES[index % HOSES.length])
    const parts = { paint, steel, robots, panels, hoses, lamps: createLamps({ lite }), arcs: createArcs(ROBOTS.length, { lite }), seen: createSeen(), leaf: createDoor(), crane: createMover(CRANE_SHAPE), trolley: createMover(TROLLEY_SHAPE), daylight: createDaylight() }
    const fly = createBird(...PERCHES)
    const put = (name, matrix) => {
      panels.mesh.setVisibleAt(birds[name], Boolean(matrix))
      if (matrix) panels.mesh.setMatrixAt(birds[name], matrix)
    }
    setMade({ ...parts, arms, bird: (moment) => fly(put, moment), taken: 0, lit: LAMP_BAYS.map(() => 0) })
    return () => Object.values(parts).forEach((part) => part.dispose())
  }, [lite])

  const work = useMemo(() => ({ m: new THREE.Matrix4(), turned: new THREE.Matrix4(), v: new THREE.Vector3(), ends: Array.from({ length: 5 }, () => new THREE.Vector3()) }), [])

  useFrame((state, delta) => {
    const ride = getRide()
    const { shift } = ride.journey || {}
    if (!shift || !made) return
    const { t, still } = ride
    const gap = Math.min(delta, 0.1)
    const clock = state.clock.elapsedTime
    const { arms, robots, hoses, lamps, arcs, lit, seen } = made

    // The lamps: each comes up in its own time once the visitor has passed its moment.
    const wave = value(shift.lamps, t)
    LAMP_BAYS.forEach((z, bay) => {
      const wanted = z > wave ? 1 : 0
      lit[bay] = still ? wanted : Math.min(1, Math.max(0, lit[bay] + Math.sign(wanted - lit[bay]) * gap * 1.5))
    })
    const show = (levels) => {
      lamps.set(levels)
      LAMP_BAYS.forEach((_, bay) => { if (lights.current[bay]) lights.current[bay].intensity = 400 * smooth(levels[bay]) })
    }

    SEEN.door.value = value(shift.door, t)
    made.leaf.set(SEEN.door.value)
    made.crane.mesh.position.z = value(shift.crane, t)

    // The trolley goes down the middle of the aisle, and turns into its square at the end of it.
    const trolley = made.trolley.mesh
    trolley.position.z = value(shift.trolley, t)
    const inPlace = smooth((TROLLEY.turnsAt - trolley.position.z) / (TROLLEY.turnsAt - TROLLEY.at[2]))
    trolley.position.x = TROLLEY.x + (TROLLEY.at[0] - TROLLEY.x) * inPlace
    trolley.rotation.y = TROLLEY.turn * inPlace
    trolley.updateMatrixWorld()
    made.panels.mesh.setMatrixAt(PANELS_AT.length - 1, work.m.multiplyMatrices(trolley.matrixWorld, PANELS_AT[PANELS_AT.length - 1].matrix))

    made.bird({ lit: wave < 6, clock, gap, still })

    // The robots.
    const stations = value(shift.work, t)
    const { m, turned, v, ends } = work
    for (const arm of arms) {
      const wanted = arm.station < stations ? 1 : 0
      arm.awake = still ? wanted : Math.min(1, Math.max(0, arm.awake + Math.sign(wanted - arm.awake) * gap * 0.55))
      const awake = smooth(arm.awake)
      const [into, done] = still ? [STILL, arm.station] : turnOf(clock, (arm.station % 2) * 0.5)
      const tip = tipAt(arm.seams, arm.off, into, done)
      arm.arc = arcAt(into) * smooth(arm.awake * 6 - 5)
      arm.into = into
      arm.tip.set(...tip)
      // From where it rests to where it works, in the plane its arm moves in.
      const [dx, dz] = [tip[0] - arm.at[0], tip[2] - arm.at[2]]
      const mixed = (rest, at) => rest + (at - rest) * awake
      const yaw = mixed(arm.turn, Math.abs(arm.turn) > 2 ? (Math.atan2(-dz, dx) + Math.PI * 2) % (Math.PI * 2) : Math.atan2(-dz, dx))
      const pose = reachFor(mixed(REST.out, Math.hypot(dx, dz)), mixed(REST.up, tip[1]) + 0.35 * Math.sin(awake * Math.PI), mixed(REST.down, arm.down), arm.pose)
      const { foot, rest, upper, sleeve, rod, fore, wrist } = arm.matrices
      foot.makeRotationY(arm.turn).setPosition(...arm.at)
      rest.makeRotationY(yaw).setPosition(arm.at[0], arm.at[1] + ARM.turn, arm.at[2])
      upper.copy(rest).multiply(m.makeTranslation(ARM.shoulder[0], ARM.shoulder[1], 0)).multiply(turned.makeRotationZ(pose.upper))
      fore.copy(upper).multiply(m.makeTranslation(0, ARM.upper, 0)).multiply(turned.makeRotationZ(pose.fore - pose.upper))
      wrist.copy(fore).multiply(m.makeTranslation(ARM.fore[0], ARM.fore[1], 0)).multiply(turned.makeRotationZ(pose.wrist - pose.fore))
      const [c, s] = [Math.cos(pose.upper), Math.sin(pose.upper)]
      const high = [ARM.shoulder[0] + BALANCE.high[0] * c - BALANCE.high[1] * s, ARM.shoulder[1] + BALANCE.high[0] * s + BALANCE.high[1] * c]
      const lean = Math.atan2(high[1] - BALANCE.low[1], high[0] - BALANCE.low[0]) - Math.PI / 2
      sleeve.copy(rest).multiply(m.makeTranslation(BALANCE.low[0], BALANCE.low[1], SIDE)).multiply(turned.makeRotationZ(lean))
      rod.copy(rest).multiply(m.makeTranslation(high[0], high[1], SIDE)).multiply(turned.makeRotationZ(lean + Math.PI))
      // Every bolt for the ones close by, their plain fellows further off.
      const off = Math.hypot(state.camera.position.x - arm.at[0], state.camera.position.z - arm.at[2])
      const close = off < NEAR + (arm.near ? 1 : 0)
      PARTS.forEach((name, part) => {
        if (close !== arm.near) robots.mesh.setGeometryIdAt(arm.ids[part], robots.ids[part + (close ? 0 : PARTS.length)])
        robots.mesh.setMatrixAt(arm.ids[part], arm.matrices[name])
      })
      arm.near = close
      v.set(0, 0, 1).transformDirection(rest)
      HOSES.forEach((hose, index) => {
        const [from, to] = [arm.matrices[hose.from[0]], arm.matrices[hose.to[0]]]
        ends[0].set(...hose.from[1]).applyMatrix4(from)
        ends[1].set(...hose.from[2]).transformDirection(from).multiplyScalar(hose.slack[0]).add(ends[0])
        ends[3].set(...hose.to[1]).applyMatrix4(to)
        ends[2].set(...hose.to[2]).transformDirection(to).multiplyScalar(hose.slack[1]).add(ends[3])
        hoses.set(arm.index * HOSES.length + index, ends, v)
      })
    }
    hoses.done()
    arcs.set(arms, state, { clock, still, gap })

    // The hall as polished things see it: dark, and with every lamp lit, each drawn once.
    if (made.taken < 2) {
      const which = made.taken ? "lit" : "dark"
      show(LAMP_BAYS.map(() => made.taken))
      made.daylight.mesh.material.color.set(0.95, 1.3, 1.75).multiplyScalar(made.taken ? 1 : 0.55)
      arcs.hide(true)
      seen.take(state.gl, state.scene, which)
      arcs.hide(false)
      made.taken += 1
    }
    show(lit)
    SEEN.share.value = lit.reduce((sum, level) => sum + smooth(level), 0) / lit.length
  })

  if (!made) return null
  return (
    <>
      <primitive object={made.robots.mesh} />
      <primitive object={made.panels.mesh} />
      <primitive object={made.leaf.mesh} />
      <primitive object={made.crane.mesh} />
      <primitive object={made.trolley.mesh} />
      <primitive object={made.daylight.mesh} />
      <primitive object={made.hoses.mesh} />
      <primitive object={made.lamps.group} />
      <primitive object={made.arcs.group} />
      <Doorway />
      {LAMP_BAYS.map((z, bay) => <Bay key={z} z={z} take={(light) => { lights.current[bay] = light }} />)}
    </>
  )
}

// The sky, let in behind the visitor by the door they came through: cool, broad and low.
function Doorway() {
  const target = useMemo(() => {
    const at = new THREE.Object3D()
    at.position.set(0.8, 1.2, 0)
    at.updateMatrixWorld()
    return at
  }, [])
  return <spotLight position={[-8, 5.5, 17]} target={target} color="#cfe2ff" intensity={380} angle={0.62} penumbra={1} decay={2} distance={34} />
}

// The light of one bay's lamps, as one.
function Bay({ z, take }) {
  const target = useMemo(() => {
    const at = new THREE.Object3D()
    at.position.set(-1.6, 0, z)
    at.updateMatrixWorld()
    return at
  }, [z])
  // Set over the roof, so that what passes close under the lamps is not burnt out.
  return <spotLight ref={take} position={[-1.6, 11.5, z]} target={target} color="#fff0cf" intensity={0} angle={1.02} penumbra={0.8} decay={2} distance={30} />
}
