"use client"

import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"
import { getRide } from "../store"
import { PANE } from "./garden"
import { LANTERNS, flameOf } from "./world"

// The lanterns' light. Each comes on at its own moment of the page (`lanterns` in the journey: how
// far a lantern is lit, 0 to 1, by its place in the row and the time), so it is not the world's to
// say: the paper in every fire box is drawn here with its own brightness, and a few real lights
// go to the lanterns nearest to where the visitor is looking. One that is about to lose its light to
// a nearer one has already dimmed to nothing, so none is seen to go.
const FLAME = new THREE.Color("#ffd388")
const PAPER = new THREE.Color("#ffcf6c")
// Where a light may be: in each lantern, and in the leaves of a tree that hangs over one.
const SPOTS = [...LANTERNS.map((lantern, index) => ({ at: flameOf(lantern), index, bright: 9 })), ...LANTERNS.flatMap(({ leaves, bright }, index) => (leaves ? [{ at: leaves, index, bright }] : []))]
const smooth = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

// Six panes, brightest where the flame stands.
function paper() {
  const [points, colours] = [[], []]
  const [cols, rows] = [2, 4]
  const turned = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  const put = (side, i, j) => {
    const [u, v] = [i / cols - 0.5, j / rows]
    turned.set(u * PANE.wide, PANE.from + v * PANE.high, PANE.out).applyAxisAngle(up, (side / 6) * Math.PI * 2)
    points.push(...turned.toArray())
    const near = Math.exp(-((u * 1.7) ** 2) - ((v - 0.4) * 1.5) ** 2)
    colours.push(near, near ** 1.25, near ** 2.1)
  }
  for (let side = 0; side < 6; side++) for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) put(side, i + x, j + y)
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  built.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3))
  return built
}

export default function Lanterns({ lite }) {
  const panes = useRef()
  const lights = useRef([])
  const [count, beside, passed, hold] = lite ? [6, 1.15, 3, 0.85] : [9, 1.5, 0, 0.62]
  const made = useMemo(() => ({ geometry: paper(), material: new THREE.MeshBasicMaterial({ vertexColors: true }), way: new THREE.Vector3(), colour: new THREE.Color(), last: "" }), [])

  useFrame(({ camera }) => {
    const { journey, t } = getRide()
    const lit = LANTERNS.map((_, index) => (journey?.lanterns ? journey.lanterns(index, t) : 1))
    const key = lit.join()
    if (key !== made.last) {
      made.last = key
      lit.forEach((share, index) => panes.current.setColorAt(index, made.colour.copy(PAPER).multiplyScalar(0.02 + 2.6 * share)))
      panes.current.instanceColor.needsUpdate = true
    }
    // What stands ahead counts for more than what stands beside or behind. Without the mirror
    // (`lite`) these few lights are all that the wet stones have to give back, so there what the
    // visitor has drawn level with is let go.
    camera.getWorldDirection(made.way).setY(0).normalize()
    const order = SPOTS.map((spot) => {
      const [dx, dz] = [spot.at[0] - camera.position.x, spot.at[2] - camera.position.z]
      const far = Math.hypot(dx, dz)
      const ahead = dx * made.way.x + dz * made.way.z
      return [far * beside - ahead + passed * (1 - smooth(0.3, 0.7, ahead / far)), spot]
    }).sort((a, b) => a[0] - b[0])
    const edge = order[count]?.[0] ?? Infinity
    lights.current.forEach((light, slot) => {
      const [far, { at, index, bright }] = order[slot]
      light.position.fromArray(at)
      light.intensity = bright * lit[index] * (1 - smooth(edge * hold, edge, far))
    })
  }, -4)

  return (
    <>
      <instancedMesh ref={(mesh) => {
        panes.current = mesh
        if (!mesh || mesh.userData.set) return
        mesh.userData.set = true
        const matrix = new THREE.Matrix4()
        const turn = new THREE.Quaternion()
        LANTERNS.forEach(({ at, turn: by, scale }, index) => mesh.setMatrixAt(index, matrix.compose(new THREE.Vector3(...at), turn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), by), new THREE.Vector3(scale, scale, scale))))
        mesh.instanceMatrix.needsUpdate = true
      }} args={[made.geometry, made.material, LANTERNS.length]} frustumCulled={false} />
      {Array.from({ length: count }, (_, slot) => <pointLight key={slot} ref={(light) => { if (light) lights.current[slot] = light }} color={FLAME} intensity={0} distance={13} decay={1.35} />)}
    </>
  )
}
