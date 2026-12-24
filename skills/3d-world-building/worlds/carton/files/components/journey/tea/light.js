// What the three blends have of their own besides their print: the colour of the tea, of the light behind
// it and of the leaf. One set of uniforms, read by the cloth, the stone, the glass, the steam and the
// lamps, and carried from one blend to the next with the carton's own change of print (Shoot.js).
import * as THREE from "three"
import { CARTON, LAMPS, TUMBLER } from "../world/world.js"
import { NOISE } from "./noise"

// `takes`: how much of red, green and blue a metre of the brewed tea keeps back. `pool`: the light on
// the cloth. `lamp`: the light through the glass on what stands round it. `leaf`: an opened leaf with
// the light behind it, and its edge; `heap`: what the dry leaves in the window are tinted.
export const BLENDS = {
  oolong: { takes: [0.24, 1.22, 4.6], pool: [0.115, 0.043, 0.0085], lamp: "#ff9d38", leaf: [0.62, 0.46, 0.10], edge: [0.70, 0.24, 0.035], heap: "#ffffff" },
  jasmine: { takes: [1.14, 0.80, 2.15], pool: [0.016, 0.068, 0.040], lamp: "#b4dc6e", leaf: [0.42, 0.56, 0.11], edge: [0.54, 0.66, 0.16], heap: "#8fd070" },
  breakfast: { takes: [0.80, 2.20, 5.2], pool: [0.110, 0.030, 0.0075], lamp: "#ff7a30", leaf: [0.60, 0.22, 0.05], edge: [0.66, 0.15, 0.028], heap: "#e8a68c" },
}

const vec = () => ({ value: new THREE.Vector3() })
export const LIGHT = { uTakes: vec(), uPool: vec(), uLeafLit: vec(), uLeafEdge: vec(), uLamp: { value: new THREE.Color() }, uHeap: { value: new THREE.Color() }, uSeconds: { value: 0 }, uLevel: { value: 0 }, uBrewed: { value: 1 }, uFolded: { value: 1 }, uAway: { value: new THREE.Vector2() } }

const colours = Object.fromEntries(Object.entries(BLENDS).map(([id, blend]) => [id, {
  takes: new THREE.Vector3(...blend.takes), pool: new THREE.Vector3(...blend.pool), leaf: new THREE.Vector3(...blend.leaf), edge: new THREE.Vector3(...blend.edge), lamp: new THREE.Color(blend.lamp), heap: new THREE.Color(blend.heap),
}]))
const first = Object.values(colours)[0]
export function setBlend(now, next, fade = 0) {
  const from = colours[now] || first
  const to = colours[next] || from
  LIGHT.uTakes.value.lerpVectors(from.takes, to.takes, fade)
  LIGHT.uPool.value.lerpVectors(from.pool, to.pool, fade)
  LIGHT.uLeafLit.value.lerpVectors(from.leaf, to.leaf, fade)
  LIGHT.uLeafEdge.value.lerpVectors(from.edge, to.edge, fade)
  LIGHT.uLamp.value.lerpColors(from.lamp, to.lamp, fade)
  LIGHT.uHeap.value.lerpColors(from.heap, to.heap, fade)
}
setBlend()

const n = (value) => Number(value).toFixed(4)
const list = (values) => `vec${values.length}(${values.map(n).join(", ")})`

// The cloth behind, 9 m off: near black, with one pool of the blend's light on it.
export const CLOTH = { z: -9, pool: [-0.7, 1.5] }
export const CLOTH_GLSL = /* glsl */ `
  uniform vec3 uPool;
  ${NOISE}
  vec3 teaCloth(vec2 at) {
    vec2 off = (at - ${list(CLOTH.pool)}) / vec2(3.5, 2.3);
    float far = dot(off, off);
    // Painted by hand: broad strokes, never quite even.
    float hand = 1.0 + 0.34 * teaRough(at * vec2(0.42, 0.6) + 3.0, 4);
    return uPool * hand * (exp(-far * 1.5) + 0.10 * exp(-far * 0.28)) + vec3(0.0016, 0.0019, 0.0019);
  }
  vec3 teaFar(vec3 at, vec3 way) {
    if (way.z > -0.02) return vec3(0.0016, 0.0019, 0.0019);
    return teaCloth((at + way * ((${n(CLOTH.z)} - at.z) / way.z)).xy);
  }
`

// The carton as glass and wet stone give it back: a dark green box with gold on it. In \`a\`, whether it
// is met at all.
export const CARTON_GLSL = /* glsl */ `
  uniform float uFolded; // 0 where it is laid out flat, and no box stands here
  vec4 teaCarton(vec3 at, vec3 way) {
    vec3 from = at - ${list([CARTON.at[0], CARTON.at[1] + CARTON.size[1] / 2, CARTON.at[2]])};
    vec2 turn = ${list([Math.cos(CARTON.turn), Math.sin(CARTON.turn)])};
    vec3 o = vec3(from.x * turn.x - from.z * turn.y, from.y, from.x * turn.y + from.z * turn.x);
    vec3 d = vec3(way.x * turn.x - way.z * turn.y, way.y, way.x * turn.y + way.z * turn.x);
    vec3 size = ${list(CARTON.size.map((side) => side / 2))};
    vec3 k = 1.0 / (abs(d) + 1e-5) * sign(d + 1e-6);
    vec3 t0 = -k * o - abs(k) * size, t1 = -k * o + abs(k) * size;
    float near = max(t0.x, max(t0.y, t0.z)), far = min(t1.x, min(t1.y, t1.z));
    if (near >= far || near <= 0.0 || uFolded < 0.5) return vec4(0.0);
    vec3 hit = o + d * near;
    float high = hit.y + size.y;
    float gold = smoothstep(0.3, 0.7, teaNoise(vec2(high * 60.0, hit.x * 6.0))) * smoothstep(0.34, 0.42, high) * (1.0 - smoothstep(0.86, 0.98, high));
    return vec4(mix(vec3(0.007, 0.017, 0.012), vec3(0.10, 0.062, 0.02), 0.55 * gold), 1.0);
  }
`

// The light that goes through the tea and lies on the stone before the glass. A tumbler of tea is a round
// lens: each ray of the lamp behind is followed across it once, here, and the stone adds up where they
// come out.
const lamp = LAMPS[0]
const flat = Math.hypot(lamp.aim[0], lamp.aim[2])
const RAYS = Array.from({ length: 22 }, (_, i) => {
  const a = Math.asin(((i + 0.5) / 22) * 2 - 1)
  const b = Math.asin(Math.sin(a) / 1.333)
  // Where it leaves the far side, along the light and across it, and how it runs on from there.
  return [-Math.cos(a) + 2 * Math.cos(b) * Math.cos(a - b), Math.sin(a) - 2 * Math.cos(b) * Math.sin(a - b), -Math.tan(2 * (a - b)), 1 - Math.abs(Math.sin(a)) ** 5]
})
export const PATCH_GLSL = /* glsl */ `
  uniform vec3 uTakes;
  uniform float uLevel;   // how high the tea stands, metres
  uniform float uBrewed;  // how far its colour has come
  uniform float uSeconds;
  uniform vec2 uAway;     // how far the glass is from its place (x, z)
  const vec4 TEA_RAYS[${RAYS.length}] = vec4[${RAYS.length}](${RAYS.map(list).join(", ")});
  // \`rgb\`: that light; \`a\`: how much of the lamp's own is kept off by the glass.
  vec4 teaPatch(vec2 at) {
    vec2 off = at - ${list([TUMBLER.at[0], TUMBLER.at[2]])} - uAway;
    vec2 along = ${list([lamp.aim[0] / flat, lamp.aim[2] / flat])};
    float s = dot(off, along), x = dot(off, vec2(-along.y, along.x));
    const float r = ${n(TUMBLER.radius - 0.05)};
    if (s < -0.1 || s > 2.6 || abs(x) > 1.2) return vec4(0.0);
    // How high in the glass the light that comes down here went through.
    float high = max(s - 0.5 * r, 0.0) * ${n(-lamp.aim[1] / flat)};
    float soft = 0.024 + 0.034 * s;
    float sum = 0.0;
    for (int i = 0; i < ${RAYS.length}; i++) {
      vec4 ray = TEA_RAYS[i];
      float to = (x - ray.y * r - (s - ray.x * r) * ray.z) / soft;
      sum += ray.w * exp(-0.5 * to * to) * step(ray.x * r, s + 0.02);
    }
    sum = min(sum * 2.0 * r / ${RAYS.length}.0 / (soft * 2.5066), 3.2);
    float tea = (1.0 - smoothstep(uLevel - 0.05, uLevel + 0.03, high)) * smoothstep(0.02, 0.16, high);
    float glass = (1.0 - smoothstep(${n(TUMBLER.tall - 0.04)}, ${n(TUMBLER.tall + 0.03)}, high)) * (1.0 - smoothstep(0.86, 1.0, abs(x) / (r + 0.03 * s))) * smoothstep(0.0, 0.1, s);
    // The leaves in the way drift over it.
    float leaf = smoothstep(-0.12, 0.34, teaNoise(vec2(x * 6.5 + 0.05 * uSeconds, s * 5.0 - 0.02 * uSeconds)) + 0.4 * teaNoise(vec2(x * 15.0 - 0.04 * uSeconds, s * 12.0)));
    return vec4(vec3(1.0, 0.80, 0.54) * exp(-uTakes * 0.62 * uBrewed) * sum * tea * mix(1.0, mix(0.38, 1.0, leaf), uBrewed) * mix(0.35, 1.0, uBrewed), max(glass, min(1.0, sum) * tea) * 0.85);
  }
`
