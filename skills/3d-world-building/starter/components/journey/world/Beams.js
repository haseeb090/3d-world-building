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
// it, light to light, before the picture is exposed (Picture.js).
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
    float body = mix(facing * facing * facing, pow(max(sin(3.14159265 * vShape.y), 0.0), 1.6) * (0.3 + 0.7 * facing), vShape.z);
    float along = pow(clamp(1.0 - vShape.x, 0.0, 1.0), vSetting.y) * smoothstep(0.0, 0.05, vShape.x);
    // Dust in it, drifting: slow, and never enough to flicker.
    float dust = 0.88 + 0.12 * sin(vAt.x * 1.7 + vAt.y * 2.3 - vAt.z * 1.3 + uSeconds * 0.35) * sin(vAt.y * 0.9 + vAt.z * 1.1 + uSeconds * 0.21);
    float hour = vShape.w > 0.5 ? uGlow : vShape.w < -0.5 ? 1.0 - uGlow : 1.0;
    float near = smoothstep(0.15, 1.6, far) * smoothstep(uFloor, uFloor + vSetting.z, vAt.y);
    float air = exp(-fogDensity * fogDensity * far * far);
    gl_FragColor = vec4(vColor * vSetting.x * 2.3 * body * along * dust * hour * near * air, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export default function Beams({ list, fogDensity, floor = 0 }) {
  const geometry = useMemo(() => beamGeometry(list), [list])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { uGlow: GLOW, uSeconds: SECONDS, uSun: SUN, fogDensity: { value: 0 }, uFloor: { value: floor } },
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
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
