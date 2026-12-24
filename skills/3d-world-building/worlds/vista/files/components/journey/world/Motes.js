"use client"

// Motes in the forest's light. They float in the photograph's own depth (the depth kit's PLACES), so they
// pass before the trees as the camera moves, and go soft with the lens as the ferns do.
import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { seeded } from "./build"
import { PLACES } from "./Depths"
import { SECONDS } from "./style"

const COUNT = 80
const FROM = [-1.6, -0.7, -9] // the corner of the air they fill, in the photograph's metres, and its size
const SIZE = [7.5, 4.2, 6.4]

const put = (list) => list.map((value) => value.toFixed(2)).join(", ")

const VERTEX = /* glsl */ `
attribute vec4 aSeed;
uniform float uSeconds;
uniform float uPx; // px across for a metre at one metre
uniform vec3 uFocus;
varying float vBright;
varying float vHard;
void main() {
  float phase = aSeed.w * 6.2831853;
  vec3 drift = vec3(0.012, -0.006 - 0.01 * aSeed.w, 0.004) * uSeconds + 0.12 * vec3(sin(uSeconds * 0.13 + phase), sin(uSeconds * 0.11 + phase * 2.0), 0.0);
  vec3 share = fract(aSeed.xyz + drift / vec3(${put(SIZE)}));
  vec4 seen = modelViewMatrix * vec4(vec3(${put(FROM)}) + share * vec3(${put(SIZE)}), 1.0);
  float size = (0.003 + 0.004 * aSeed.w) * uPx / -seen.z;
  float disc = min(abs(1.0 / -seen.z - uFocus.x) * uFocus.y, uFocus.z);
  float wide = max(size, 0.8) + disc;
  // As much light in a wide disc as in a small one; and they come and go as they cross the shafts.
  vec3 side = smoothstep(vec3(0.0), vec3(0.12), share) * smoothstep(vec3(0.0), vec3(0.12), 1.0 - share);
  float lit = 0.5 + 0.5 * sin(uSeconds * 0.45 + phase * 5.0 + share.x * 9.0);
  vBright = min(0.62, size * size * 2.4 / (wide * wide)) * lit * lit * side.x * side.y * side.z;
  vHard = clamp(1.0 - 2.5 / wide, 0.0, 0.6);
  gl_Position = projectionMatrix * seen;
  gl_PointSize = wide * 2.0;
}
`
const FRAGMENT = /* glsl */ `
varying float vBright;
varying float vHard;
void main() {
  float disc = 1.0 - smoothstep(vHard, 1.0, length(gl_PointCoord * 2.0 - 1.0));
  gl_FragColor = vec4(vec3(1.0, 0.9, 0.62) * vBright * disc, 0.0);
}
`

export default function Motes() {
  const points = useMemo(() => {
    const random = seeded(5)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3))
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(Float32Array.from({ length: COUNT * 4 }, random), 4))
    const uniforms = { uSeconds: SECONDS, uPx: { value: 1000 }, uFocus: { value: new THREE.Vector3() } }
    // Laid on as the photographs are: in a screen's own terms, over the forest and under what comes after it.
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })
    const made = new THREE.Points(geometry, material)
    made.frustumCulled = false
    made.matrixAutoUpdate = false
    made.renderOrder = -964.5
    return made
  }, [])
  useEffect(() => () => [points.geometry, points.material].forEach((thing) => thing.dispose()), [points])

  useFrame(({ gl, camera }) => {
    const place = PLACES.get("forest")
    points.visible = Boolean(place?.visible && place.userData.focus)
    if (!points.visible) return
    points.matrix.copy(place.matrixWorld)
    points.material.uniforms.uFocus.value.copy(place.userData.focus)
    points.material.uniforms.uPx.value = gl.domElement.height * camera.projectionMatrix.elements[5] * 0.5
  })
  return <primitive object={points} />
}
