"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { flying } from "./gull"
import { SECONDS, createMaterial } from "./style"
import { whole } from "./surfaces"

// Gulls on the wing: each goes round a place of its own, beats for a while and then glides. All of
// them are one draw call; their wings are moved in its shader.
// [x, height, z of the place, how wide its round is, metres a second (below 0 the other way round)]
const ROUNDS = [
  [-16, 27, -104, 9, 7], [-13, 21, -100, 14, -8], [-20, 16, -96, 19, 8.5], [-10, 31, -106, 22, 8], [-24, 12, -88, 13, -7.5], [-6, 18, -84, 17, 8],
  [-9, 13, -36, 11, 7.5], [-4, 17, -30, 16, -8], [-13, 10, -42, 14, 8], [2, 22, -40, 19, 8.5], [-18, 15, -26, 13, -7.5], [8, 25, -24, 17, 8],
  [-22, 9, -62, 21, 9], [-34, 14, -70, 26, -9], [-12, 24, -58, 24, 9], [12, 30, -58, 20, 8], [-48, 18, -110, 34, 9.5], [-60, 13, -90, 30, -9.5],
]
const BEATEN = /* glsl */ `#include <begin_vertex>
  float bird = float(gl_InstanceID);
  float beat = uSeconds * (6.2 + 0.7 * sin(bird * 3.1)) + bird * 2.4;
  float busy = smoothstep(-0.35, 0.3, sin(uSeconds * 0.6 + bird * 1.7));
  float reach = max(abs(transformed.z) - 0.05, 0.0);
  transformed.y += reach * mix(0.26, 0.12 + 0.72 * sin(beat), busy) + reach * reach * mix(-0.3, 0.85 * sin(beat - 1.0), busy);
  transformed.z *= 1.0 - 0.16 * busy * abs(sin(beat));`

export default function Flock() {
  const mesh = useRef()
  const made = useMemo(() => {
    const material = createMaterial("matte", { side: THREE.DoubleSide })
    const { onBeforeCompile: before, customProgramCacheKey: key } = material
    material.onBeforeCompile = (shader, gl) => {
      before.call(material, shader, gl)
      shader.uniforms.uSeconds = SECONDS
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n  uniform float uSeconds;").replace("#include <begin_vertex>", BEATEN)
    }
    material.customProgramCacheKey = () => `${key.call(material)}-flock`
    return { geometry: whole(flying()), material, one: new THREE.Object3D() }
  }, [])
  useEffect(() => () => (made.geometry.dispose(), made.material.dispose()), [made])

  useFrame(() => {
    const seconds = SECONDS.value
    ROUNDS.forEach(([x, y, z, wide, pace], index) => {
      const at = (when) => {
        const a = (pace / wide) * when + index * 2.1
        return [x + wide * Math.cos(a), y + 1.6 * Math.sin(a * 0.7 + index), z + wide * 0.72 * Math.sin(a + 0.4 * Math.sin(a * 0.5))]
      }
      const [from, to] = [at(seconds), at(seconds + 0.12)]
      const [dx, dy, dz] = to.map((value, axis) => value - from[axis])
      made.one.position.set(...from)
      // It leans into its turn.
      made.one.rotation.set(Math.sign(pace) * Math.min(0.75, (pace * pace) / (wide * 9.81)), Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)), "YZX")
      made.one.updateMatrix()
      mesh.current.setMatrixAt(index, made.one.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={mesh} args={[made.geometry, made.material, ROUNDS.length]} frustumCulled={false} />
}
