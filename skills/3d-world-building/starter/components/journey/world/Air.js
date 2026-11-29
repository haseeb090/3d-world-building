"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { getRide } from "../store"
import { GLOW } from "./style"

// Things in the air: dust in a shaft of light, snow, rain, falling leaves or petals, fireflies,
// embers, bubbles. Each set is one draw call of points. Where each point is, is worked out on the
// GPU from the scene's clock, inside a box that goes with the camera: the air is tiled with the
// same few hundred points, so they fill any view and the CPU never moves one.
//
// A world lists its sets in AIR (world.js): a `kind` from KINDS, and any of these to change:
//   count   points in the box (half of them on a machine that cannot keep up)
//   box     [w, h, d]: the metres round the camera they fill
//   at      [x, y, z]: hold the box at one place instead of round the camera (sparks over a
//           weld, steam over a cup); the box then shows only where it stands
//   band    [low, high]: hold them between two heights instead of round the camera
//           (fireflies over a meadow, mist over water)
//   color   their colour: theirs, like everything in the world; the light tints it
//   size    metres across
//   fall    metres a second downward; below 0 they rise
//   drift   metres they wander from side to side
//   glow    1: light of their own (fireflies, embers); 0: lit by the scene
//   night   1: they show only as night falls (the hour's glowLife)
//   shape   "dot", "streak" (rain), "flake" (a leaf or petal that turns) or "ring" (a bubble)
//   opacity how much they show, 0..1
//   maxPx   the largest a point may be drawn, in CSS pixels, before it fades: one that drifts
//           up to the lens would otherwise be a soft blot across the view (dots 20, rings 28;
//           streaks and flakes are not held, they are meant to pass close)
// The colours here are placeholders like everything else in KINDS: set the world's own.
export const KINDS = {
  dust: { count: 260, box: [26, 12, 26], color: "#fff3da", size: 0.05, fall: -0.03, drift: 0.4, glow: 0.4, shape: "dot", opacity: 0.7 },
  snow: { count: 900, box: [40, 24, 40], color: "#ffffff", size: 0.12, fall: 1.1, drift: 0.7, shape: "dot", opacity: 0.95 },
  rain: { count: 1400, box: [34, 20, 34], color: "#c3d1e2", size: 0.55, fall: 15, drift: 0, shape: "streak", opacity: 0.55 },
  leaves: { count: 180, box: [40, 22, 40], color: "#c8613a", size: 0.24, fall: 0.9, drift: 1.6, shape: "flake", opacity: 1 },
  fireflies: { count: 140, box: [40, 6, 40], color: "#e9ff9c", size: 0.12, fall: 0, drift: 1, glow: 1, night: 1, shape: "dot", opacity: 1 },
  embers: { count: 160, box: [18, 16, 18], color: "#ff9a4a", size: 0.07, fall: -1.3, drift: 0.6, glow: 1, shape: "dot", opacity: 1 },
  bubbles: { count: 240, box: [26, 18, 26], color: "#e2f6ff", size: 0.12, fall: -0.8, drift: 0.35, shape: "ring", opacity: 0.8 },
}
const SHAPES = { dot: 0, streak: 1, flake: 2, ring: 3 }
const MAX_PX = { dot: 20, ring: 28, streak: 1000, flake: 1000 }

const VERTEX = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime;
  uniform float uFallen;
  uniform float uDrift;
  uniform float uSize;
  uniform float uScale;
  uniform float uMaxPx;
  uniform vec3 uCentre;
  uniform vec3 uBox;
  varying float vFade;
  varying float vPhase;
  void main() {
    float phase = aSeed.w * 6.2831853;
    vec3 p = aSeed.xyz * uBox;
    p.y -= uFallen;
    p.x += (sin(uTime * 0.61 + phase) + 0.5 * sin(uTime * 0.23 + phase * 3.0)) * uDrift;
    p.z += cos(uTime * 0.47 + phase * 2.0) * uDrift;
    // The air is tiled: each point stands in the copy of its tile nearest the box's centre.
    vec3 local = mod(p - uCentre + uBox * 0.5, uBox) - uBox * 0.5;
    vec3 edge = abs(local) / (uBox * 0.5);
    vec4 view = viewMatrix * vec4(uCentre + local, 1.0);
    float depth = -view.z;
    // Thin out at the box's walls, so none blinks in or out, and close to the eye, where one would
    // be drawn as a blot across the view (the larger the thing, the further off it goes).
    vFade = (1.0 - smoothstep(0.72, 1.0, max(max(edge.x, edge.y), edge.z))) * smoothstep(uSize * 6.0, uSize * 18.0, depth);
    // And by the size it would be drawn: past its largest it fades, whatever its size in metres.
    float px = uSize * uScale / max(depth, 0.001);
    vFade *= 1.0 - smoothstep(uMaxPx * 0.6, uMaxPx, px);
    vPhase = phase * 7.0 + uTime * (1.1 + aSeed.y * 1.4);
    gl_Position = projectionMatrix * view;
    gl_PointSize = min(px, 48.0);
  }
`

const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uShape;
  uniform float uOwn;
  uniform float uLit;
  varying float vFade;
  varying float vPhase;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float a;
    if (uShape < 0.5) {
      a = 1.0 - smoothstep(0.12, 0.5, length(c));
    } else if (uShape < 1.5) {
      a = (1.0 - smoothstep(0.015, 0.05, abs(c.x))) * (1.0 - smoothstep(0.2, 0.5, abs(c.y)));
    } else if (uShape < 2.5) {
      // A leaf or a petal: pointed at both ends, spinning, and turning edge-on now and then.
      float s = sin(vPhase * 0.5);
      float k = cos(vPhase * 0.5);
      vec2 r = vec2(k * c.x - s * c.y, s * c.x + k * c.y);
      r.x /= 0.25 + 0.75 * abs(sin(vPhase * 0.37));
      float lens = max(length(r - vec2(0.2, 0.0)), length(r + vec2(0.2, 0.0)));
      a = 1.0 - smoothstep(0.4, 0.46, lens);
      a *= 0.78 + 0.22 * smoothstep(0.0, 0.05, abs(r.x));
    } else {
      float d = length(c);
      a = smoothstep(0.28, 0.36, d) * (1.0 - smoothstep(0.42, 0.5, d)) + 0.12 * (1.0 - smoothstep(0.3, 0.42, d));
    }
    a *= vFade * uOpacity;
    if (a < 0.01) discard;
    // Light of their own flickers a little; the rest take the scene's light.
    float shine = mix(uLit, 0.75 + 0.35 * sin(vPhase), uOwn);
    gl_FragColor = vec4(uColor * shine, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// The same points every time a page loads, so two pictures of one moment can be compared.
function seeded(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export default function Air({ set, look, lite, index = 0 }) {
  const points = useRef()
  const kind = { ...KINDS.dust, glow: 0, night: 0, ...(KINDS[set.kind] || {}), ...set }

  const made = useMemo(() => {
    const random = seeded(9301 + index * 7919)
    const seeds = new Float32Array(kind.count * 4)
    for (let at = 0; at < seeds.length; at++) seeds[at] = random()
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4))
    // Positions are made in the shader; three still wants an attribute named position.
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(kind.count * 3), 3))
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uFallen: { value: 0 },
        uDrift: { value: kind.drift },
        uSize: { value: kind.size },
        uScale: { value: 600 },
        uMaxPx: { value: kind.maxPx ?? MAX_PX[kind.shape] ?? 20 },
        uCentre: { value: new THREE.Vector3() },
        uBox: { value: new THREE.Vector3(...kind.box) },
        uColor: { value: new THREE.Color(kind.color) },
        uOpacity: { value: kind.opacity ?? 1 },
        uShape: { value: SHAPES[kind.shape] ?? 0 },
        uOwn: { value: kind.glow },
        uLit: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: kind.glow > 0.5 ? THREE.AdditiveBlending : THREE.NormalBlending,
    })
    return { geometry, material }
    // A world's AIR is fixed: made once, like everything else in the scene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => () => {
    made.geometry.dispose()
    made.material.dispose()
  }, [made])

  useFrame((state) => {
    const camera = state.camera
    const uniforms = made.material.uniforms
    const time = state.clock.elapsedTime
    uniforms.uTime.value = time
    // How far they have fallen, kept within one box so the numbers stay small for hours.
    const tall = kind.band ? kind.band[1] - kind.band[0] : kind.box[1]
    uniforms.uFallen.value = (kind.fall * time) % tall
    uniforms.uBox.value.y = tall
    if (kind.at) uniforms.uCentre.value.set(kind.at[0], kind.at[1], kind.at[2])
    else uniforms.uCentre.value.copy(camera.position)
    if (kind.band) uniforms.uCentre.value.y = (kind.band[0] + kind.band[1]) / 2
    uniforms.uScale.value = (state.size.height * state.viewport.dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360))
    uniforms.uMaxPx.value = (kind.maxPx ?? MAX_PX[kind.shape] ?? 20) * state.viewport.dpr
    const from = look.current
    uniforms.uLit.value = THREE.MathUtils.clamp(from.light * 0.42 + from.ambient * 0.45, 0.12, 1.3)
    uniforms.uOpacity.value = (kind.opacity ?? 1) * (kind.night ? THREE.MathUtils.smoothstep(GLOW.value, 0.35, 0.9) : 1)
    points.current.visible = uniforms.uOpacity.value > 0.01
    // A machine that cannot keep up draws half of them.
    made.geometry.setDrawRange(0, lite || getRide().light ? Math.ceil(kind.count / 2) : kind.count)
  })

  return <points ref={points} geometry={made.geometry} material={made.material} frustumCulled={false} renderOrder={2} />
}
