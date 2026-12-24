"use client"

import { useFrame } from "@react-three/fiber"
import { useLayoutEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { THIN, wanted } from "./thin"

// One small thing set down many times: trees, rocks, lanterns, chairs, cups. However many there
// are, they cost one draw call (a plant three: near, further, far). `spots` is a list of
//   { at: [x, y, z], turn: radians about y or [x, y, z], scale: n or [x, y, z], tint: "#rrggbb" }
// where `tint` multiplies the thing's own colours, so no two trees need be the same green.
// `shadow` false casts none (grass).
// `near` (metres) draws only those round the visitor and in view, so that a meadow may be as thick
// as a meadow is wherever they stand, and costs what stands about them. A wood is drawn so as well,
// without the distance: what is behind the visitor is left out.
// `leaves` is a plant's, which are fewer and wider the further off it stands (thin.js).
export const HEAVY = 250000 // triangles beyond which a set is worth sorting through
const ROUND = 45 // metres round the visitor always drawn: what stands there throws its shadow into view
const BANDS = [0.7, 0.42, 0] // the share of its triangles down to which a plant belongs with the near, the further, the far
// The same view, but for the last digits a hand on the mouse leaves behind.
const still = (from, to) => {
  for (let index = 0; index < 16; index++) if (Math.abs(from[index] - to[index]) > 1e-5 * Math.max(1, Math.abs(to[index]))) return false
  return true
}

export default function Scatter({ geometry, material, depth, leaves, shadow = true, near = 0, spots }) {
  const meshes = useRef([])
  const heavy = !near && (geometry.attributes.position.count / 3) * spots.length > HEAVY
  const cells = useMemo(() => (near || heavy || leaves ? inCells(spots, near ? near / 4 : leaves ? 24 : 50, geometry) : null), [spots, near, heavy, leaves, geometry])
  // As many as can ever stand round the visitor at once.
  const room = useMemo(() => (near && cells ? Math.min(spots.length, cells.map(({ tints }) => tints.length / 3).sort((a, b) => b - a).slice(0, 96).reduce((sum, many) => sum + many, 0)) : spots.length), [spots, near, cells])
  // Each band's plants: how many, how near the nearest is for its size, and the largest.
  const bands = useMemo(() => (leaves ? BANDS : [0]).map((share) => ({ share, count: 0, off: 0, near: 0, most: 1 })), [leaves])
  const seen = useMemo(() => ({ from: new THREE.Matrix4(), to: new THREE.Matrix4(), view: new THREE.Frustum(), ball: new THREE.Sphere() }), [])
  // Each band's tints, kept from one render to the next: made in the JSX below they would be made again, all
  // white, every time the scene renders (a page change does), and nothing would write them a second time.
  const white = useMemo(() => bands.map(() => [new Float32Array(room * 3).fill(1), 3]), [bands, room])

  useLayoutEffect(() => {
    if (cells) {
      seen.from.elements.fill(0)
      return
    }
    const [mesh] = meshes.current
    const { matrices, tints } = placed(spots)
    mesh.instanceMatrix.array.set(matrices)
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor.array.set(tints)
    mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [spots, cells, seen, white, geometry, material])

  useFrame(({ camera }) => {
    if (!cells) return
    seen.to.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    if (still(seen.from.elements, seen.to.elements)) return
    seen.from.copy(seen.to)
    seen.view.setFromProjectionMatrix(seen.to)
    for (const band of bands) Object.assign(band, { count: 0, off: Infinity, near: Infinity, most: 0 })
    for (const { middle, wide, most, matrices, tints } of cells) {
      const far = Math.hypot(middle[0] - camera.position.x, middle[2] - camera.position.z) - wide
      if (near && far > near) continue
      seen.ball.center.fromArray(middle)
      seen.ball.radius = wide
      if ((near || far > ROUND) && !seen.view.intersectsSphere(seen.ball)) continue
      const off = Math.max(0, far) / most
      const share = leaves ? wanted(leaves, off * THIN.dot.value.x) / leaves.gone.length : 1
      const index = bands.findIndex((band) => share >= band.share)
      const band = bands[index]
      const { instanceMatrix, instanceColor } = meshes.current[index]
      if (band.count + tints.length / 3 > room) continue
      instanceMatrix.array.set(matrices, band.count * 16)
      instanceColor.array.set(tints, band.count * 3)
      band.count += tints.length / 3
      band.off = Math.min(band.off, off)
      band.near = Math.min(band.near, far)
      band.most = Math.max(band.most, most)
    }
    bands.forEach(({ count }, index) => {
      const mesh = meshes.current[index]
      mesh.count = count
      mesh.visible = count > 0
      for (const [attribute, size] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]]) {
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0, count * size)
        attribute.needsUpdate = true
      }
    })
  })

  // The leaves wanted of a band differ from the picture to the mirror to the shadows: they are the first so
  // many of the one plant all of them draw.
  const cut = ({ off, most }, { x, y, z }) => geometry.setDrawRange(0, wanted(leaves, Math.max(off * x, y / most), z) * 3)
  const whole = () => geometry.setDrawRange(0, Infinity)
  return bands.map((band, index) => (
    <instancedMesh
      key={`${bands.length}-${index}`}
      ref={(mesh) => { meshes.current[index] = mesh }}
      args={[geometry, material, room]}
      castShadow={shadow}
      receiveShadow
      frustumCulled={!cells}
      {...(leaves && { customDepthMaterial: depth, onBeforeRender: () => cut(band, THIN.dot.value), onBeforeShadow: () => (band.near > THIN.reach ? geometry.setDrawRange(0, 0) : cut(band, THIN.cast.value)), onAfterRender: whole, onAfterShadow: whole })}
    >
      <instancedBufferAttribute attach="instanceColor" args={white[index]} />
    </instancedMesh>
  ))
}

const matrix = new THREE.Matrix4()
const position = new THREE.Vector3()
const turn = new THREE.Quaternion()
const scale = new THREE.Vector3()
const up = new THREE.Vector3(0, 1, 0)
const euler = new THREE.Euler()
const colour = new THREE.Color()

function placed(spots) {
  const matrices = new Float32Array(spots.length * 16)
  const tints = new Float32Array(spots.length * 3).fill(1)
  spots.forEach((spot, index) => {
    const size = Array.isArray(spot.scale) ? spot.scale : [spot.scale ?? 1, spot.scale ?? 1, spot.scale ?? 1]
    matrix.compose(position.fromArray(spot.at), Array.isArray(spot.turn) ? turn.setFromEuler(euler.set(spot.turn[0], spot.turn[1], spot.turn[2])) : turn.setFromAxisAngle(up, spot.turn || 0), scale.fromArray(size))
    matrix.toArray(matrices, index * 16)
    if (spot.tint) colour.set(spot.tint).toArray(tints, index * 3)
  })
  return { matrices, tints }
}

// The spots in squares of ground, each square's together and ready to be drawn.
function inCells(spots, side, geometry) {
  geometry.computeBoundingSphere()
  const { center, radius } = geometry.boundingSphere
  const reach = center.length() + radius
  const squares = new Map()
  for (const spot of spots) {
    const key = `${Math.floor(spot.at[0] / side)},${Math.floor(spot.at[2] / side)}`
    if (!squares.has(key)) squares.set(key, [])
    squares.get(key).push(spot)
  }
  return [...squares.values()].map((list) => {
    const low = [0, 1, 2].map((axis) => Math.min(...list.map(({ at }) => at[axis])))
    const high = [0, 1, 2].map((axis) => Math.max(...list.map(({ at }) => at[axis])))
    return { ...placed(list), most: Math.max(...list.map(({ scale: by = 1 }) => (Array.isArray(by) ? by[1] : by))), middle: low.map((value, axis) => (value + high[axis]) / 2), wide: Math.hypot(...high.map((value, axis) => value - low[axis])) / 2 + reach * Math.max(...list.map(({ scale: by = 1 }) => Math.max(...[by].flat()))) }
  })
}
