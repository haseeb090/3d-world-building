"use client"

// Steam over the hot glass and the pot, seen because the light is behind it. A few upright sheets, each
// a drawing of smoke that climbs, widens and tears; they turn to face the visitor and add light.
import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { NOISE } from "./noise"
import { LIGHT } from "./light"

const VERTEX = /* glsl */ `
  attribute vec4 aSheet; // half its width, its height, its own luck, how strong
  attribute vec3 aFoot;
  uniform vec2 uHot;     // how strongly the glass steams, and the pot
  uniform vec2 uAway;    // how far the glass is from its place
  varying vec2 vOn;
  varying vec2 vLuck;
  void main() {
    bool pot = aFoot.x < -1.0;
    vec3 foot = aFoot + (pot ? vec3(0.0) : vec3(uAway.x, 0.0, uAway.y));
    vec3 to = cameraPosition - foot;
    vec3 side = normalize(vec3(to.z, 0.0, -to.x));
    vOn = position.xy;
    vLuck = vec2(aSheet.z, aSheet.w * (pot ? uHot.y : uHot.x));
    gl_Position = projectionMatrix * viewMatrix * vec4(foot + side * position.x * aSheet.x + vec3(0.0, position.y * aSheet.y, 0.0), 1.0);
  }
`
const FRAGMENT = /* glsl */ `
  precision highp float;
  precision highp int;
  uniform float uSeconds;
  uniform vec3 uLamp;
  varying vec2 vOn;
  varying vec2 vLuck;
  ${NOISE}
  void main() {
    float up = clamp(vOn.y, 0.0, 1.0); // at a smoothed edge it runs a hair past its ends
    float time = uSeconds * 0.11 + vLuck.x * 9.0;
    // It climbs in one thread, sways, and is drawn out and torn as it cools.
    float sway = (0.10 + 0.34 * up) * teaRough(vec2(up * 1.5 - time * 1.3, time * 0.35 + vLuck.x * 7.0), 3);
    float x = vOn.x - sway * 1.7;
    float wide = 0.13 + 0.50 * pow(up, 0.8);
    vec2 p = vec2(x / wide * 0.9, up * 2.1 - time * 2.0);
    p += 0.55 * vec2(teaRough(p * 1.3 + 11.0, 3), teaRough(p * 1.3 + 29.0 + vLuck.x, 3));
    // Bright where a fold of it is seen along its edge.
    float fold = 1.0 - abs(teaRough(p * vec2(1.6, 0.8) + vLuck.x * 5.0, 4)) * 3.4;
    float veil = pow(max(fold, 0.0), 3.0) + 0.22 * smoothstep(-0.3, 0.5, teaRough(p * 1.1, 3));
    float body = exp(-pow(x / wide, 2.0) * 2.4) * smoothstep(0.0, 0.10, up) * pow(1.0 - up, 1.5);
    float edge = (1.0 - smoothstep(0.8, 1.0, abs(vOn.x)));
    vec3 light = mix(vec3(1.0, 0.82, 0.52), uLamp, 0.35) * 0.13;
    gl_FragColor = vec4(light * veil * body * edge * vLuck.y, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export default function Steam({ state, sheets }) {
  const mesh = useMemo(() => {
    const quad = new THREE.PlaneGeometry(2, 1, 1, 1).translate(0, 0.5, 0)
    const geometry = new THREE.InstancedBufferGeometry()
    geometry.index = quad.index
    geometry.setAttribute("position", quad.attributes.position)
    geometry.setAttribute("aFoot", new THREE.InstancedBufferAttribute(new Float32Array(sheets.flatMap(({ at }) => at)), 3))
    geometry.setAttribute("aSheet", new THREE.InstancedBufferAttribute(new Float32Array(sheets.flatMap(({ wide, tall, strong }, i) => [wide, tall, (i * 0.618) % 1, strong])), 4))
    geometry.instanceCount = sheets.length
    const material = new THREE.ShaderMaterial({ uniforms: { uSeconds: LIGHT.uSeconds, uLamp: LIGHT.uLamp, uAway: LIGHT.uAway, uHot: { value: new THREE.Vector2(1, 1) } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
    const made = new THREE.Mesh(geometry, material)
    made.frustumCulled = false
    made.renderOrder = 5
    return made
  }, [sheets])
  useEffect(() => () => {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }, [mesh])
  useFrame(() => {
    mesh.material.uniforms.uHot.value.set(state.steam * state.water, state.steam)
    mesh.visible = state.steam > 0.01
  }, -1)
  return <primitive object={mesh} />
}
