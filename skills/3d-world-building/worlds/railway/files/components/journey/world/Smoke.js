"use client"

// Wood smoke from the halt's chimney: a few soft puffs that rise, widen, lean with the air and are gone.
import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { getRide } from "../store"

const PUFFS = 26
const VERTEX = /* glsl */ `
  attribute float aAt;
  uniform float uTime, uTall;
  varying float vAge;
  void main() {
    float age = fract(aAt + uTime * 0.06), own = aAt * 97.0;
    vAge = age;
    vec3 at = position + vec3(-4.6 * pow(age, 1.5) + 0.5 * age * sin(own + uTime * 0.4), 6.8 * pow(age, 0.85), 1.6 * age + 0.5 * age * cos(own * 1.7));
    vec4 view = viewMatrix * vec4(at, 1.0);
    gl_PointSize = (0.4 + 2.8 * age) * projectionMatrix[1][1] * uTall * 0.5 / -view.z;
    gl_Position = projectionMatrix * view;
  }`
const FRAGMENT = /* glsl */ `
  varying float vAge;
  void main() {
    float soft = 1.0 - smoothstep(0.0, 0.5, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(mix(vec3(0.62, 0.66, 0.72), vec3(0.8, 0.84, 0.88), vAge), soft * 0.34 * smoothstep(0.0, 0.1, vAge) * pow(1.0 - vAge, 1.4));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export default function Smoke({ at }) {
  const size = useThree((state) => state.size)
  const dpr = useThree((state) => state.viewport.dpr)
  const [geometry, material] = useMemo(() => {
    const puffs = new THREE.BufferGeometry()
    puffs.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: PUFFS }, () => at).flat(), 3))
    puffs.setAttribute("aAt", new THREE.Float32BufferAttribute(Array.from({ length: PUFFS }, (_, k) => (k * 0.618) % 1), 1))
    return [puffs, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uTall: { value: 900 } } })]
  }, [at])
  useEffect(() => () => [geometry, material].forEach((thing) => thing.dispose()), [geometry, material])
  useFrame(({ clock }) => {
    if (!getRide().still) material.uniforms.uTime.value = clock.elapsedTime
    material.uniforms.uTall.value = size.height * dpr
  }, -4)
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={2} />
}
