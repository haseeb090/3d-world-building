"use client"

import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"
import { getRide } from "../store"

const VERTEX = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 clip = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
    gl_Position = clip.xyww;
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform vec3 uSun;
  uniform vec3 uFog;
  uniform vec3 uSunDir;
  uniform float uSunSize;
  uniform float uStars;
  uniform float uTime;
  uniform float uVeil;
  varying vec3 vDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  void main() {
    vec3 dir = normalize(vDir);
    float height = dir.y;
    vec3 color = mix(uHorizon, uTop, pow(smoothstep(-0.04, 0.7, height), 0.62));
    float toSun = max(dot(dir, uSunDir), 0.0);
    // The warm band: strongest low on the horizon, on the side the light comes from.
    float band = exp(-abs(height - uSunDir.y * 0.35) * 7.0);
    color += uGlow * band * (0.18 + 0.62 * pow(toSun, 2.5));
    color += uGlow * pow(toSun, 24.0) * 0.5;
    // A sunSize of 0 is no disc at all (smoothstep is undefined when its two edges meet).
    if (uSunSize > 0.0) color = mix(color, uSun, smoothstep(1.0 - uSunSize, 1.0 - uSunSize * 0.55, toSun));
    // Stars: round points of differing size and brightness, each with its own slow shimmer,
    // gone by daylight.
    vec3 grid = dir * 150.0;
    vec3 cell = floor(grid);
    float seed = hash(cell);
    float size = 0.1 + 0.2 * fract(seed * 1731.0);
    float star = step(0.982, seed) * (1.0 - smoothstep(size * 0.3, size, length(fract(grid) - 0.5)));
    float shimmer = 0.62 + 0.38 * sin(uTime * (0.7 + 1.8 * fract(seed * 2917.0)) + seed * 4000.0);
    color += vec3(0.86, 0.9, 1.0) * star * shimmer * (0.6 + 1.1 * fract(seed * 4513.0)) * uStars * smoothstep(0.0, 0.14, height);
    color = mix(color, uFog, smoothstep(0.02, -0.22, height));
    color = mix(color, uFog, uVeil);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

// The sky dome. It rides with the camera and takes its colours from the current look. It sits at
// the far plane and is drawn after everything solid, so it is worked out only where it shows.
export default function Sky({ look, sunDir, veil }) {
  const mesh = useRef()
  const uniforms = useMemo(() => ({
    uTop: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uGlow: { value: new THREE.Color() },
    uSun: { value: new THREE.Color() },
    uFog: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 0.2, -1) },
    uSunSize: { value: 0.02 },
    uStars: { value: 0 },
    uTime: { value: 0 },
    uVeil: { value: 0 }, // 0..1: how far ground mist hides the sky
  }), [])

  useFrame(({ clock }) => {
    const current = mesh.current?.material.uniforms
    const from = look.current
    if (!current || !from) return
    current.uTop.value.copy(from.skyTop)
    current.uHorizon.value.copy(from.skyHorizon)
    current.uGlow.value.copy(from.glow)
    current.uSun.value.copy(from.sun)
    current.uFog.value.copy(from.fog)
    current.uSunSize.value = from.sunSize
    current.uStars.value = from.stars
    current.uSunDir.value.copy(sunDir.current)
    current.uTime.value = getRide().still ? 0 : clock.elapsedTime
    current.uVeil.value = veil ? veil.current : 0
  })

  return (
    <mesh ref={mesh} frustumCulled={false} renderOrder={1000}>
      <sphereGeometry args={[1, 32, 20]} />
      <shaderMaterial vertexShader={VERTEX} fragmentShader={FRAGMENT} uniforms={uniforms} side={THREE.BackSide} depthWrite={false} />
    </mesh>
  )
}
