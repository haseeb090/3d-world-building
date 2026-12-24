"use client"

import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { LIGHT, MOLE } from "./bay"
import { bounceUniforms } from "./bounce"
import { seeded } from "./build"
import { between, mix } from "./gear"
import { LEVEL } from "./marks"
import { SECONDS } from "./style"

// What hangs in the air of the harbour, each a small sheet turned to the visitor and all of them one
// draw call: smoke from the chimneys, in soft puffs that swell and thin as they go, and the spray
// where the swell meets the breakwater, each burst thrown up whole.
const CHIMNEYS = [[25.6, 15.6, -25.6], [42.8, 22.9, -21.2], [4.9, 13.9, -66.6], [32.6, 15.6, -1.6]]
const SWELL = 3.84 // seconds from one crest to the next (sea.js: the longest of its waves)

function puffs() {
  const random = seeded(77)
  const list = []
  for (const [x, y, z] of CHIMNEYS) for (let index = 0; index < 13; index++) list.push({
    at: [x, y, z], go: [between(random, 0.35, 0.6), between(random, 0.34, 0.48), between(random, -0.35, -0.12)], fall: 0,
    life: 11, every: 11, from: (index / 13) * 11 + random() * 0.4, size: [0.16, between(random, 1.3, 2.1)], thick: 0.15,
  })
  // Along the breakwater's seaward side, and round the foot of the light.
  const spots = []
  for (let leg = 1; leg < MOLE.length; leg++) for (const share of [0.2, 0.6, 0.95]) spots.push([mix(MOLE[leg - 1][0], MOLE[leg][0], share) - 5.4, mix(MOLE[leg - 1][1], MOLE[leg][1], share) - 2.2])
  for (const a of [2.6, 3.4, 4.2, 5]) spots.push([LIGHT.at[0] + Math.sin(a) * 7.4, LIGHT.at[2] + Math.cos(a) * 7.4])
  for (const [x, z] of spots) {
    const crest = random() * SWELL
    const big = 2 + Math.floor(random() * 3) // it is every second, third or fourth wave that goes right up
    for (const [high, every] of [[between(random, 1.4, 2.4), 1], [between(random, 3.4, 5.8), big]]) list.push({
      at: [x + between(random, -1, 1), -0.2, z], go: [between(random, 0.3, 0.9), 0, 0], fall: 1,
      life: 2.3 * Math.sqrt((2 * high) / 9.81), every: SWELL * every, from: crest, size: [1.5 + 0.42 * high, high], thick: 0.9,
    })
  }
  return list
}

const VERTEX = /* glsl */ `
  attribute vec3 aAt;
  attribute vec3 aGo;
  attribute vec4 aWhen; // its life, how long from one to the next, when the first was, whether it falls
  attribute vec4 aSize; // from, to, how thick, a number of its own
  uniform float uSeconds;
  uniform float uLevel;
  varying vec2 vPuff;
  varying vec4 vOwn; // how old, how thick, its number, whether it falls
  void main() {
    float age = mod(uSeconds - aWhen.z, aWhen.y) / aWhen.x;
    float t = age * aWhen.x;
    vec3 at = aAt + aGo * t;
    // Smoke turns over as it goes. Spray stands up from the water, in the mirror as well.
    float a = aSize.w * 6.28 + 0.12 * t;
    vec2 corner = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * mix(aSize.x, aSize.y, sqrt(min(age, 1.0)));
    if (aWhen.w > 0.5) {
      float up = 0.5 + 0.5 * position.y;
      at.y += uLevel + up * aSize.y;
      corner = vec2(position.x * aSize.x + up * t * 0.7, 0.0);
    }
    vPuff = position.xy;
    vOwn = vec4(age, aSize.z, aSize.w, aWhen.w);
    vec4 seen = viewMatrix * vec4(at, 1.0);
    seen.xy += corner;
    gl_Position = age > 1.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * seen;
  }
`
const FRAGMENT = /* glsl */ `
  uniform vec3 uSkyHigh;
  uniform vec3 uSkyLow;
  uniform vec3 uSunColour;
  varying vec2 vPuff;
  varying vec4 vOwn;
  float chance(ivec2 p) {
    uvec2 q = uvec2(p + 4096) * uvec2(1597334673u, 3812015801u);
    return float(((q.x ^ q.y) * 1597334673u) >> 8) / 16777215.0;
  }
  float soft(vec2 p) {
    ivec2 i = ivec2(floor(p));
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(chance(i), chance(i + ivec2(1, 0)), f.x), mix(chance(i + ivec2(0, 1)), chance(i + ivec2(1, 1)), f.x), f.y);
  }
  // A burst: fingers of water thrown up together, white at the foot, that thin into mist and drops.
  float burst(vec2 at, float age, float own) {
    float up = 4.0 * age * (1.0 - age);
    up = age < 0.5 ? up : mix(up, 1.0, 0.4);
    float outline = (1.0 - at.x * at.x) * (0.26 + 0.4 * soft(vec2(at.x * 2.3 + own, own)) + 0.5 * soft(vec2(at.x * 6.0 + own, 3.0 + age)));
    // (Each size of it turned another way, or it would stand in rows.)
    vec2 fall = vec2(at.x + own, at.y - age * 0.5);
    float mist = 0.45 * soft(fall * vec2(13.0, 6.0)) + 0.33 * soft(mat2(0.8, 0.6, -0.6, 0.8) * fall * 27.0) + 0.22 * soft(mat2(0.28, 0.96, -0.96, 0.28) * fall * 58.0);
    float threads = soft(vec2(at.x * 26.0 + own, at.y * 4.0 - age * 3.0));
    float body = smoothstep(-0.1, 0.42, outline * up - at.y + 0.42 * (mist - 0.5) + 0.12 * (threads - 0.5));
    float drops = soft(mat2(0.96, -0.28, 0.28, 0.96) * fall * 170.0);
    return body * (0.55 + 0.45 * body) * mix(1.0, 0.4 + 1.2 * drops * drops, 1.0 - body);
  }
  void main() {
    vec2 at = vPuff + vOwn.z * 37.0;
    float lumps = 0.55 * soft(at * 2.1 + vOwn.x) + 0.3 * soft(at * 4.7) + 0.15 * soft(at * 11.0);
    float body = vOwn.w > 0.5 ? burst(vec2(vPuff.x, 0.5 + 0.5 * vPuff.y), vOwn.x, vOwn.z * 61.0) : (1.0 - smoothstep(0.15, 0.95, length(vPuff) + (0.5 - lumps) * 1.3));
    float alpha = body * vOwn.y * smoothstep(0.0, 0.1, vOwn.x) * mix(pow(1.0 - vOwn.x, 1.3), 1.0 - smoothstep(0.5, 1.0, vOwn.x), vOwn.w);
    if (alpha < 0.003) discard;
    vec3 light = uSunColour * mix(0.1, 0.26, lumps) + (uSkyHigh + uSkyLow) * 0.42;
    gl_FragColor = vec4(light * mix(0.7, 1.0, vOwn.w), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export default function Puffs() {
  const made = useMemo(() => {
    const list = puffs()
    const geometry = new THREE.InstancedBufferGeometry()
    geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    geometry.setIndex([0, 1, 2, 0, 2, 3])
    const give = (name, size, of) => geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(of)), size))
    give("aAt", 3, ({ at }) => at)
    give("aGo", 3, ({ go }) => go)
    give("aWhen", 4, ({ life, every, from, fall }) => [life, every, from, fall])
    give("aSize", 4, ({ size, thick }, index) => [...size, thick, (index * 0.618) % 1])
    geometry.instanceCount = list.length
    const { uSkyHigh, uSkyLow, uSunColour } = bounceUniforms()
    const material = new THREE.ShaderMaterial({ uniforms: { uSeconds: SECONDS, uLevel: LEVEL, uSkyHigh, uSkyLow, uSunColour }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false })
    return { geometry, material }
  }, [])
  useEffect(() => () => (made.geometry.dispose(), made.material.dispose()), [made])
  return <mesh geometry={made.geometry} material={made.material} frustumCulled={false} renderOrder={4} />
}
