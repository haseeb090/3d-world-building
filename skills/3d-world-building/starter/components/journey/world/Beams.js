"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { beamGeometry } from "./beam"
import { GLOW, SECONDS, SUN } from "./style"

// Draws a world's beams (beam.js says what one is). Each is a hollow shape whose sides are
// brightest where they face the eye and gone at their edges, so it reads as lit air and not as
// a glass cone; it fades along its length and toward the ground it lands on (so it leaves no line
// there), thins where the eye is close to it or inside it, and the dust in it drifts slowly. The
// world's air dims it with distance like everything else. Its light is added to what is behind
// it. `soft` (the lighter picture, which draws no shadows and so is brighter all over) has it
// lighten that by what it has left to give instead (a screen, not a sum): tried in the full
// picture it took the glow out of a reef's shafts and a street lamp's cone, and without it a row
// of skylights seen end on burned a phone's factory out to white. A screen gives about half
// against a mid tone, so the soft beam is half as strong again to begin with.
// Sunlight through a window is carried along the sun's own line, here, on every picture.
const VERTEX = /* glsl */ `
  attribute vec4 aShape;
  attribute vec3 aSetting;
  attribute vec3 aPlane;
  uniform vec3 uSun;
  varying vec3 vColor;
  varying vec4 vShape;
  varying vec3 vSetting;
  varying vec3 vFacing;
  varying vec3 vToEye;
  varying vec3 vAt;
  void main() {
    vColor = color;
    vShape = aShape;
    vec3 placed = position;
    vec3 facing = normal;
    float sunny = 1.0;
    if (dot(aPlane, aPlane) > 0.5) {
      placed -= uSun * aSetting.z * aShape.x;
      facing = cross(normal, uSun);
      // None when the sun runs along the wall, or is down.
      sunny = smoothstep(0.08, 0.35, abs(dot(uSun, aPlane))) * smoothstep(0.02, 0.2, uSun.y);
    }
    // How far above the ground it has faded out: a seventh of its length.
    vSetting = vec3(aSetting.x * sunny, aSetting.y, clamp(aSetting.z * 0.14, 0.3, 6.0));
    vec4 at = modelMatrix * vec4(placed, 1.0);
    vAt = at.xyz;
    vFacing = facing / max(length(facing), 0.0001);
    vToEye = cameraPosition - at.xyz;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`
const FRAGMENT = /* glsl */ `
  uniform float uGlow;
  uniform float uSeconds;
  uniform float fogDensity;
  uniform float uFloor;
  uniform float uGain;
  varying vec3 vColor;
  varying vec4 vShape;
  varying vec3 vSetting;
  varying vec3 vFacing;
  varying vec3 vToEye;
  varying vec3 vAt;
  void main() {
    float far = length(vToEye);
    float facing = abs(dot(normalize(vFacing), vToEye / max(far, 0.0001)));
    // Round: bright through its middle, gone at its outline. Flat-sided: soft toward each side's
    // own edges, and dim seen edge on.
    float body = mix(facing * facing * facing, pow(sin(3.14159265 * vShape.y), 1.6) * (0.3 + 0.7 * facing), vShape.z);
    float along = pow(1.0 - vShape.x, vSetting.y) * smoothstep(0.0, 0.05, vShape.x);
    // Dust in it, drifting: slow, and never enough to flicker.
    float dust = 0.88 + 0.12 * sin(vAt.x * 1.7 + vAt.y * 2.3 - vAt.z * 1.3 + uSeconds * 0.35) * sin(vAt.y * 0.9 + vAt.z * 1.1 + uSeconds * 0.21);
    float hour = vShape.w > 0.5 ? uGlow : vShape.w < -0.5 ? 1.0 - uGlow : 1.0;
    float near = smoothstep(0.15, 1.6, far) * smoothstep(uFloor, uFloor + vSetting.z, vAt.y);
    float air = exp(-fogDensity * fogDensity * far * far);
    gl_FragColor = vec4(vColor * vSetting.x * uGain * body * along * dust * hour * near * air, 1.0);
    #include <colorspace_fragment>
  }
`

export default function Beams({ list, fogDensity, floor = 0, soft = false }) {
  const geometry = useMemo(() => beamGeometry(list), [list])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { uGlow: GLOW, uSeconds: SECONDS, uSun: SUN, fogDensity: { value: 0 }, uFloor: { value: floor }, uGain: { value: soft ? 1.5 : 1 } },
        vertexColors: true,
        transparent: true,
        ...(soft
          ? { blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }
          : { blending: THREE.AdditiveBlending }),
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    []
  )
  useEffect(() => () => (geometry.dispose(), material.dispose()), [geometry, material])
  useFrame(() => {
    material.uniforms.fogDensity.value = fogDensity?.current ?? 0
  })
  return <mesh geometry={geometry} material={material} frustumCulled={false} renderOrder={900} />
}
