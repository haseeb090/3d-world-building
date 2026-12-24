// Last night's rain: what is left of it on the windows, and the drops spilled on the zinc.
//
// A drop on a pane is a lens: the garden stands in it small and upside down, bright below and dark above.
// A few have gathered and run, each leaving a clear track down the misted glass. The drops on the counter
// are domes of water: the metal shows through them, the window lies in each, and the light they have
// gathered comes out on the side away from it.
import * as THREE from "three"
import { asset } from "../asset"
import { holdAsset } from "../store"
import { seeded } from "../world/build"
import { SECONDS, SUN } from "../world/style"
import { BALL, CAN, FRONT, HAND, POTS, ROLL, SHEARS, SLATES, VASE, WALL, WINDOWS } from "../world/world"
import { SHEET } from "./wrap"

let garden = null
export function gardenPicture() {
  if (garden) return garden
  const release = holdAsset()
  garden = new THREE.TextureLoader().load(asset("/bouquet/garden.webp"), release, undefined, release)
  garden.colorSpace = THREE.SRGBColorSpace
  garden.wrapS = THREE.MirroredRepeatWrapping
  return garden
}

const TONE = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`
// A number for a cell, from whole numbers only: the same on every card.
const CHANCE = /* glsl */ `
  vec4 chance(ivec2 cell, int which) {
    uvec4 n = uvec4(uint(cell.x + 4096) * 1597334677u ^ uint(cell.y + 4096) * 3812015801u ^ uint(which) * 2798796415u) * uvec4(1u, 48271u, 69621u, 40692u);
    n = (n ^ (n >> 15)) * 2246822519u;
    n = (n ^ (n >> 13)) * 3266489917u;
    return vec4((n ^ (n >> 16)) & 65535u) / 65535.0;
  }
`

const PANE_VERTEX = /* glsl */ `
  varying vec3 vAt;
  void main() {
    vAt = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`
const PANE = /* glsl */ `
  uniform sampler2D uGarden;
  uniform float uSeconds;
  varying vec3 vAt;
  ${CHANCE}
  // The garden stands some way off, so it moves behind the bars as the visitor does.
  vec3 garden(vec3 from, vec3 way, float soft) {
    vec3 at = from + way * (-9.5 / min(way.z, -0.2));
    return textureLod(uGarden, vec2((at.x + 3.5) / 23.0, (at.y + 1.7) / 9.6), soft).rgb;
  }
  // One drop of a cell: xy how far out from its middle this point is (1 its edge), z whether it is in it.
  vec3 bead(vec2 at, float size, int which, float share, vec2 sizes, float px) {
    vec2 cell = floor(at / size);
    vec4 pick = chance(ivec2(cell), which);
    if (pick.x > share) return vec3(0.0);
    float r = mix(sizes.x, sizes.y, pick.y * pick.y);
    vec2 middle = (cell + 0.5 + (pick.zw - 0.5) * (1.0 - 2.0 * min(r * 1.25 / size, 0.5))) * size;
    vec2 off = (at - middle) / r;
    off.x *= 1.1;
    off.y *= off.y > 0.0 ? 0.82 : 1.06; // heavier below
    float out1 = length(off) * (1.0 + 0.09 * sin(atan(off.y, off.x) * 3.0 + pick.w * 40.0));
    return vec3(off, (1.0 - smoothstep(1.0 - px / r, 1.0 + px / r, out1)) * smoothstep(0.7, 1.6, r / px));
  }
  void main() {
    vec3 way = normalize(vAt - cameraPosition);
    vec2 at = vAt.xy;
    float px = max(length(vec2(dFdx(at.x), dFdy(at.x))), length(vec2(dFdx(at.y), dFdy(at.y))));
    // Misted, more so low down and at the sides of each pane, and in drifts.
    float drift = sin(at.x * 1.7 + 0.6 * sin(at.y * 1.3)) * sin(at.y * 1.1 + 0.8 * sin(at.x * 0.9 + 1.0));
    float mist = clamp(0.5 + 0.28 * drift + 0.3 * (1.0 - smoothstep(0.9, 3.0, at.y)), 0.0, 1.0);
    vec3 drop = vec3(0.0);
    float clear = 0.0;
    // The runs: one to a strip of glass, let go now and then, and slow.
    for (int i = 0; i < 2; i++) {
      float wide = i == 0 ? 0.47 : 0.31;
      float strip = floor(at.x / wide);
      vec4 pick = chance(ivec2(int(strip), 7), 40 + i);
      float middle = (strip + 0.3 + 0.4 * pick.x) * wide + 0.016 * sin(at.y * 4.0 + pick.y * 30.0) + 0.007 * sin(at.y * 11.0 + pick.z * 30.0);
      float pace = uSeconds * mix(0.010, 0.022, pick.y) + pick.z * 7.0;
      float fall = pace + 0.045 * sin(pace * 21.0); // it sticks, and goes on
      float head = 7.4 - mod(fall, 7.4) ;
      float r = mix(0.022, 0.034, pick.w);
      vec2 off = vec2(at.x - middle, at.y - head) / r;
      float over = at.y - head;
      float track = (1.0 - smoothstep(0.35, 0.8, abs(off.x))) * smoothstep(0.0, 0.03, over) * exp(-over * 0.42);
      clear = max(clear, track);
      off.y *= off.y > 0.0 ? 0.62 : 1.0;
      float in1 = 1.0 - smoothstep(1.0 - px / r, 1.0 + px / r, length(off));
      if (in1 > drop.z) drop = vec3(off, in1);
    }
    vec3 one = bead(at, 0.115, 1, 0.52, vec2(0.012, 0.034), px);
    if (one.z > drop.z) drop = one;
    one = bead(at + 0.031, 0.071, 2, 0.55, vec2(0.007, 0.017), px);
    if (one.z * (1.0 - clear) > drop.z) drop = vec3(one.xy, one.z * (1.0 - clear));
    one = bead(at + 0.017, 0.037, 3, 0.6, vec2(0.004, 0.009), px);
    if (one.z * (1.0 - clear) > drop.z) drop = vec3(one.xy, one.z * (1.0 - clear));

    mist *= 1.0 - 0.85 * clear;
    vec3 c = garden(vAt, way, mix(0.6, 4.2, mist));
    c = mix(c, vec3(0.62, 0.70, 0.66), 0.20 * mist);
    if (drop.z > 0.0) {
      float out1 = min(length(drop.xy), 1.0);
      vec2 bend = drop.xy * (0.35 + 0.85 * out1 * out1);
      vec3 in1 = garden(vAt, normalize(way - vec3(bend * vec2(1.0, 0.8), 0.0)), 1.5);
      in1 *= mix(1.12, 0.32, smoothstep(0.62, 1.0, out1) * (0.55 + 0.45 * drop.y));
      in1 += vec3(0.9) * (1.0 - smoothstep(0.10, 0.20, length(drop.xy - vec2(-0.36, 0.40)))) * 0.45;
      c = mix(c, in1, drop.z);
    }
    gl_FragColor = vec4(c * 1.22, 1.0);
    ${TONE}
  }
`

export function createPanes() {
  const material = new THREE.ShaderMaterial({ vertexShader: PANE_VERTEX, fragmentShader: PANE, uniforms: { uGarden: { value: gardenPicture() }, uSeconds: SECONDS } })
  const group = new THREE.Group()
  for (const { x: [from, to], y: [low, high] } of WINDOWS) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(to - from, high - low), material)
    pane.position.set((from + to) / 2, (low + high) / 2, WALL - 0.27)
    group.add(pane)
  }
  return group
}

// ---------------------------------------------------------------- on the zinc
const DROP_VERTEX = /* glsl */ `
  attribute vec4 aDrop; // its shape: two phases, how far it is from round, how tall for its width
  varying vec3 vAt;
  varying vec2 vOn;
  varying float vTall;
  void main() {
    // Its points are gathered toward its shoulder, and the last ones stand round the circle that is its edge.
    vOn = position.xz * (1.5 - 0.5 * dot(position.xz, position.xz)) * 1.0197;
    vTall = aDrop.w;
    float turn = atan(position.z, position.x), out1 = length(vOn);
    float round1 = 1.0 + aDrop.z * (sin(turn * 2.0 + aDrop.x * 6.28) + 0.6 * sin(turn * 3.0 + aDrop.y * 6.28));
    // A cap: flat on top when it is large, and turned under a little at its edge.
    float up = pow(max(0.0, 1.0 - out1 * out1), 0.62) * vTall;
    vAt = (instanceMatrix * vec4(vOn.x * round1, up, vOn.y * round1, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`
const DROP = /* glsl */ `
  uniform sampler2D uGarden;
  uniform vec3 uSunWay;
  uniform vec4 uPanes[2]; // each window: from, to, low, high
  uniform float uWall;
  varying vec3 vAt;
  varying vec2 vOn;
  varying float vTall;
  void main() {
    float out1 = length(vOn), edge = clamp((1.0 - out1) / max(fwidth(out1), 0.0001), 0.0, 1.0);
    // As steep as the cap is there.
    float slope = 1.24 * vTall * pow(max(0.02, 1.0 - out1 * out1), -0.38);
    vec3 way = normalize(vAt - cameraPosition), face = normalize(vec3(vOn.x * slope, 1.0, vOn.y * slope));
    vec3 back = reflect(way, face);
    // What lies in its skin: the windows, soft at their edges, and the dim room.
    vec3 seen = mix(vec3(0.05, 0.12, 0.09), vec3(0.34, 0.38, 0.36), smoothstep(0.2, 1.0, back.y));
    if (back.z < -0.02) {
      vec2 on = vAt.xy + back.xy * ((uWall - vAt.z) / back.z);
      for (int i = 0; i < 2; i++) {
        vec4 w = uPanes[i];
        float in1 = smoothstep(-0.3, 0.3, on.x - w.x) * smoothstep(-0.3, 0.3, w.y - on.x) * smoothstep(-0.2, 0.2, on.y - w.z) * smoothstep(-0.3, 0.3, w.w - on.y);
        float bar = smoothstep(0.03, 0.09, abs(fract((on.x - w.x) / 1.45 + 0.5) - 0.5) * 1.45);
        seen = mix(seen, vec3(1.15, 1.2, 1.12), in1 * mix(0.25, 1.0, bar));
      }
    }
    float gives = 0.03 + 0.97 * pow(1.0 - max(dot(-way, face), 0.0), 5.0);
    vec3 c = seen * min(gives * 1.9 + 0.05, 1.0) + vec3(1.0, 0.95, 0.86) * pow(max(dot(back, uSunWay), 0.0), 900.0) * 9.0;
    // The light it has gathered lies on the metal under it, on the side away from the sun; the side toward
    // it is a little dark.
    vec2 from = normalize(uSunWay.xz);
    float side = dot(vOn, from);
    c += vec3(0.60, 0.60, 0.54) * (1.0 - smoothstep(-0.75, 0.15, side)) * (1.0 - smoothstep(0.7, 1.02, out1)) * 0.55;
    float dark = 0.16 + 0.30 * smoothstep(-0.2, 0.9, side) + 0.25 * smoothstep(0.8, 1.0, out1);
    gl_FragColor = vec4(c, dark * (1.0 - smoothstep(0.94, 1.0, out1))) * edge;
    ${TONE}
  }
`

export function createSpill(lite) {
  const random = seeded(613)
  const taken = [
    ...POTS.filter(({ at }) => at[1] === 0).map(({ at, foot }) => [at[0], at[2], foot + 0.1]),
    ...SLATES.map(({ at }) => [at[0], at[1], 0.34]), [VASE.at[0], VASE.at[2], VASE.foot + 0.12], [HAND[0], HAND[2], 0.42],
    [BALL[0], BALL[2], 0.32], [CAN[0], CAN[2], 0.45], [SHEARS[0], SHEARS[2], 0.6], [ROLL.at[0] - ROLL.long / 2, -1.6, 0.5], [ROLL.at[0] + ROLL.long / 2, -1.6, 0.5],
  ]
  const onPaper = (x, z) => Math.abs(x - HAND[0]) < SHEET.wide + 0.08 && z < HAND[2] + 0.08 && z > HAND[2] - SHEET.deep - 0.08
  const free = (x, z, r) => z > -1.0 && z < FRONT - 0.1 && !onPaper(x, z) && taken.every(([a, b, c]) => Math.hypot(x - a, z - b) > c + r)
  const drops = []
  // They lie in spatters: a few large ones, and small ones about them.
  const [most, more] = lite ? [220, 60] : [460, 120]
  for (let tries = 0; tries < 6000 && drops.length < most + more; tries++) {
    // Then the front of the counter, which only a tall window sees.
    const [x, z] = [-3.2 + random() * 16.8, drops.length < most ? -0.95 + random() * 2.9 : 1.95 + random() * 1.6]
    const wet = Math.sin(x * 1.9 + 1) * Math.sin(z * 2.3 + x * 0.7) + 0.35 * Math.sin(x * 5.1 + z * 3)
    if (wet < random() * 1.1 - 0.35) continue
    const large = random() < 0.1
    const r = large ? 0.045 + random() * 0.04 : 0.009 + random() ** 2.2 * 0.032
    if (!free(x, z, r)) continue
    taken.push([x, z, r + 0.004])
    drops.push({ x, z, r })
  }
  const geometry = new THREE.RingGeometry(0, 1, 16, 3).rotateX(-Math.PI / 2)
  geometry.setAttribute("aDrop", new THREE.InstancedBufferAttribute(new Float32Array(drops.flatMap(({ r }) => [random(), random(), 0.04 + 0.1 * random(), r > 0.04 ? 0.5 : 0.72])), 4))
  const material = new THREE.ShaderMaterial({
    vertexShader: DROP_VERTEX, fragmentShader: DROP, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uSunWay: SUN, uGarden: { value: gardenPicture() }, uWall: { value: WALL }, uPanes: { value: WINDOWS.map(({ x, y }) => new THREE.Vector4(...x, ...y)) } },
  })
  const mesh = new THREE.InstancedMesh(geometry, material, drops.length)
  const matrix = new THREE.Matrix4()
  drops.forEach(({ x, z, r }, at) => mesh.setMatrixAt(at, matrix.makeScale(r, r, r).setPosition(x, 0.001, z)))
  mesh.userData.kind = "drops"
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  return mesh
}
