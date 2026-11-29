"use client"

import { useLayoutEffect, useRef } from "react"
import * as THREE from "three"

// One small thing set down many times: trees, rocks, lanterns, chairs, cups. However many there
// are, they cost one draw call. `spots` is a list of
//   { at: [x, y, z], turn: radians about y or [x, y, z], scale: n or [x, y, z], tint: "#rrggbb" }
// where `tint` multiplies the thing's own colours, so no two trees need be the same green.
export default function Scatter({ geometry, material, spots }) {
  const mesh = useRef()

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4()
    const position = new THREE.Vector3()
    const turn = new THREE.Quaternion()
    const scale = new THREE.Vector3()
    const up = new THREE.Vector3(0, 1, 0)
    const euler = new THREE.Euler()
    const tint = new THREE.Color()
    spots.forEach((spot, index) => {
      const size = Array.isArray(spot.scale) ? spot.scale : [spot.scale ?? 1, spot.scale ?? 1, spot.scale ?? 1]
      matrix.compose(position.set(spot.at[0], spot.at[1], spot.at[2]), Array.isArray(spot.turn) ? turn.setFromEuler(euler.set(spot.turn[0], spot.turn[1], spot.turn[2])) : turn.setFromAxisAngle(up, spot.turn || 0), scale.set(size[0], size[1], size[2]))
      mesh.current.setMatrixAt(index, matrix)
      mesh.current.setColorAt(index, tint.set(spot.tint || "#ffffff"))
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [spots])

  return <instancedMesh ref={mesh} args={[geometry, material, spots.length]} castShadow receiveShadow />
}
