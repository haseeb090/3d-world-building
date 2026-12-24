"use client"

// Lines too thin to draw as things: the wire over the rails, seen from across a gorge, is a tenth of
// a pixel. Each is a ribbon turned to the eye, never narrower than a pixel, and fainter by as much
// as it was widened, so it neither breaks up nor shimmers.
import { useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"

export default function Wires({ lines, width = 0.014, color = "#23211f" }) {
  const size = useThree((state) => state.size)
  const dpr = useThree((state) => state.viewport.dpr)
  const geometry = useMemo(() => {
    const [from, to, side, corners] = [[], [], [], []]
    lines.forEach(([a, b], index) => {
      for (const [along, across] of [[0, -1], [0, 1], [1, -1], [1, 1]]) {
        from.push(...a)
        to.push(...b)
        side.push(along, across)
      }
      const at = index * 4
      corners.push(at, at + 1, at + 2, at + 2, at + 1, at + 3)
    })
    const built = new THREE.BufferGeometry()
    built.setAttribute("position", new THREE.Float32BufferAttribute(from, 3))
    built.setAttribute("aTo", new THREE.Float32BufferAttribute(to, 3))
    built.setAttribute("aSide", new THREE.Float32BufferAttribute(side, 2))
    built.setIndex(corners)
    return built
  }, [lines])
  const material = useMemo(() => {
    const made = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    made.onBeforeCompile = (shader) => {
      shader.uniforms.uTall = made.userData.tall
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 aTo;\nattribute vec2 aSide;\nuniform float uTall;\nvarying float vThin;")
        .replace("#include <project_vertex>", `vec4 wireA = viewMatrix * vec4(position, 1.0), wireB = viewMatrix * vec4(aTo, 1.0);
  vec4 mvPosition = mix(wireA, wireB, aSide.x);
  vec3 wireOver = normalize(cross(wireB.xyz - wireA.xyz, mvPosition.xyz));
  float pixel = -mvPosition.z * 2.0 / (projectionMatrix[1][1] * uTall);
  float wide = max(${width.toFixed(4)}, pixel * 1.1);
  vThin = min(1.0, ${width.toFixed(4)} / wide * 1.35);
  mvPosition.xyz += wireOver * aSide.y * wide * 0.5;
  gl_Position = projectionMatrix * mvPosition;`)
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vThin;")
        .replace("#include <opaque_fragment>", "diffuseColor.a *= vThin;\n#include <opaque_fragment>")
    }
    made.userData.tall = { value: 900 }
    return made
  }, [color, width])
  useEffect(() => {
    material.userData.tall.value = size.height * dpr
  }, [material, size.height, dpr])
  useEffect(() => () => [geometry, material].forEach((thing) => thing.dispose()), [geometry, material])
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={1} />
}
