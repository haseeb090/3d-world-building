"use client"

import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"
import { MIRROR } from "../world/mirror"
import { CLOUDS_GLSL } from "./clouds"

const WHITE = new THREE.Color("#ffffff")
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
  uniform float uBright;
  varying vec3 vDir;
  #if CLOUD_STEPS > 0
    ${CLOUDS_GLSL}
  #endif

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
    // A sunSize of 0 is no disc at all (smoothstep is undefined when its two edges meet). The sun
    // is far brighter than a screen: it is drawn so, and the picture makes of it what it can.
    if (uSunSize > 0.0) color = mix(color, uSun * uBright, smoothstep(1.0 - uSunSize, 1.0 - uSunSize * 0.55, toSun));
    // Stars: round points of differing size and brightness, each with its own slow shimmer,
    // gone by daylight.
    vec3 grid = dir * 150.0;
    vec3 cell = floor(grid);
    float seed = hash(cell);
    float size = 0.1 + 0.2 * fract(seed * 1731.0);
    float star = step(0.982, seed) * (1.0 - smoothstep(size * 0.3, size, length(fract(grid) - 0.5)));
    float shimmer = 0.62 + 0.38 * sin(uTime * (0.7 + 1.8 * fract(seed * 2917.0)) + seed * 4000.0);
    color += vec3(0.86, 0.9, 1.0) * star * shimmer * (0.6 + 1.1 * fract(seed * 4513.0)) * uStars * smoothstep(0.0, 0.14, height);
    #if CLOUD_STEPS > 0
      color = cloudsOver(color, dir, uSunDir, uHorizon, uTop);
    #endif
    color = mix(color, uFog, 1.0 - smoothstep(-0.22, 0.02, height));
    color = mix(color, uFog, uVeil);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// The sky dome. It rides with the camera and takes its colours from the current look. It sits at
// the far plane and is drawn after everything solid, so it is worked out only where it shows.
export default function Sky({ look, sunDir, veil, clouds = null, puffs = null, lite = false, plain = false }) {
  const mesh = useRef()
  const defines = useMemo(() => ({ CLOUD_STEPS: clouds ? (lite ? 8 : 26) : 0 }), [clouds, lite])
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
    uBright: { value: plain ? 1 : 9 },
    ...(clouds && {
      uPuffs: { value: puffs.texture },
      uCloud: { value: new THREE.Vector4(clouds.cover ?? 0.5, clouds.tall ?? 0.6, clouds.size ?? 1, clouds.soft ?? 0.5) },
      uCloudAt: { value: new THREE.Vector2() },
      uCloudLight: { value: new THREE.Color() },
    }),
  }), [clouds, puffs, plain])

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
    current.uTime.value = clock.elapsedTime
    current.uVeil.value = veil ? veil.current : 0
    if (clouds) {
      const gone = clock.elapsedTime * 0.006 * (clouds.drift ?? 1)
      current.uCloudAt.value.set((clouds.at?.[0] ?? 0) + gone, (clouds.at?.[1] ?? 0) + gone * 0.4)
      // (The sun is whiter up there than what comes down to the ground through the haze.)
      current.uCloudLight.value.copy(from.key).lerp(WHITE, 0.7).multiplyScalar(from.light * 0.62)
    }
  })

  return (
    <mesh
      ref={mesh}
      frustumCulled={false}
      renderOrder={1000}
      onBeforeRender={() => {
        // Water shows the sun by its own light on the ripples: mirrored as well, there would be two.
        const { material } = mesh.current
        const bright = plain || MIRROR.drawing ? 1 : 9
        if (material.uniforms.uBright.value !== bright) {
          material.uniforms.uBright.value = bright
          material.uniformsNeedUpdate = true
        }
      }}
    >
      <sphereGeometry args={[1, 32, 20]} />
      <shaderMaterial vertexShader={VERTEX} fragmentShader={FRAGMENT} uniforms={uniforms} defines={defines} side={THREE.BackSide} depthWrite={false} />
    </mesh>
  )
}
