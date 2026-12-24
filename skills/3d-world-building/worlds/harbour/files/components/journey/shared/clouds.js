// The harbour's clouds, in place of the starter's (SETTING.clouds switches them on): fair weather,
// so each is a heap of bubbles on a flat base, all of them at one height, and they are placed, not
// strewn: a few large ones where a view has open sky, small ones closing up toward the horizon,
// and blue between. They hardly move, so they are looked through only once, under the loader, in
// fine steps, into one picture of the whole sky, lit by the sun of both hours (theme.js). After
// that the sky reads it, which costs next to nothing, and turns it slowly as the wind would.
//
//   RGBA of the picture (an sRGB one: its dark parts keep their steps, and its edges blend without a dark rim):
//     how much sun comes off the cloud in the first hour, in the second, how much sky, how clear it is
import * as THREE from "three"
import { SUN } from "../world/bay"
import { drawOnce } from "../world/once"

// Lengths are in heights of their base above the sea.
const REACH = 30
// [degrees to the right of straight out to sea, how far off, half as wide, how high]
const LARGE = [
  [-31, 7.6, 1.5, 1.5], [-8, 9.5, 1.2, 1.1], [15, 6.2, 1.25, 1.2], // over the quay's view
  [-52, 6.4, 1.4, 1.5], [39, 5.4, 0.95, 0.9], [-18, 4.4, 0.62, 0.5], // from the boats, and round the light
  [70, 6, 1.5, 1.5], [108, 5, 1.3, 1.2], [150, 6, 1.5, 1.6], [-90, 5.4, 1.3, 1.2], [-140, 6, 1.6, 1.5],
]

// Each a pile of bubbles: [x, z, how round, how high its middle].
function heaps() {
  let state = 7
  const random = (from, to) => from + (to - from) * ((state = (state * 48271) % 2147483647) / 2147483647)
  const bubbles = []
  const heap = (turn, far, wide, high, count) => {
    const [x, z] = [Math.sin(turn), -Math.cos(turn)]
    const [lean, second, uneven] = [random(-0.45, 0.45), random(-0.8, 0.8), random(0, 6)]
    for (let index = 0; index < count; index++) {
      const [along, deep, small] = [random(-1, 1), random(-0.6, 0.6), index / count]
      // The outline it is piled up to: one summit, and a lower one beside it.
      const outline = Math.max(1 - Math.abs((along - lean) / 0.9) ** 1.35, 0.55 - Math.abs((along - second) / 0.55) ** 2, 0.16)
      const top = high * outline * (0.86 + 0.14 * Math.sin(along * 7 + uneven)) * (1 - deep * deep * 1.4)
      // (Low ones are small ones, or they would lie round it like the brim of a hat.)
      const round = Math.min(wide * (0.36 - 0.24 * small) * random(0.8, 1.2), top * 0.9)
      const [side, out] = [along * wide * 0.86, far + deep * wide]
      bubbles.push([x * out - z * side, z * out + x * side, round, top * random(0.8, 1) - round])
    }
  }
  LARGE.forEach(([turn, ...rest]) => heap((turn * Math.PI) / 180, ...rest, 70))
  // The rest stand together in companies, with blue between.
  for (let group = 0; group < 26; group++) {
    const [turn, far] = [random(-Math.PI, Math.PI), random(10, 26)]
    for (let index = 0; index < 5; index++) heap(turn + random(-3.2, 3.2) / far, far + random(-2.5, 2.5), random(0.35, 1.25), random(0.3, 1), 22)
  }
  return bubbles
}

const VERTEX = "in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }"

// How high the clouds stand over every place: the highest of the bubbles there.
const TOPS = [/* glsl */ `
in vec3 position;
in vec4 aBubble;
out vec2 vAt;
flat out vec2 vBubble;
void main() {
  vAt = position.xy;
  vBubble = aBubble.zw;
  gl_Position = vec4((aBubble.xy + position.xy * aBubble.z) / ${REACH.toFixed(1)}, 0.0, 1.0);
}`, /* glsl */ `
precision highp float;
in vec2 vAt;
flat in vec2 vBubble;
out vec4 outColor;
void main() {
  float in2 = 1.0 - dot(vAt, vAt);
  if (in2 < 0.0) discard;
  outColor = vec4(vBubble.y + vBubble.x * sqrt(in2));
}`]

// What their outlines are cut with: cells packed in cells, in a block that repeats.
const CELLS = /* glsl */ `
precision highp float;
precision highp int;
uniform float uLayer;
uniform float uSize;
out vec4 outColor;
uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec3 hash(vec3 cell) { return vec3(pcg(uvec3(ivec3(cell) + 5000))) / 4294967295.0; }
float cells(vec3 p, float per, float seed) {
  vec3 i = floor(p), f = fract(p);
  float near = 9.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 o = vec3(x, y, z);
    vec3 d = o + hash(mod(i + o, per) + seed) - f;
    near = min(near, dot(d, d));
  }
  return min(1.0, sqrt(near));
}
void main() {
  vec3 p = vec3(gl_FragCoord.xy, uLayer + 0.5) / uSize;
  outColor = vec4(cells(p * 4.0, 4.0, 500.0) * 0.62 + cells(p * 8.0, 8.0, 600.0) * 0.26 + cells(p * 16.0, 16.0, 700.0) * 0.12, 0.0, 0.0, 1.0);
}
`

const SKY = /* glsl */ `
precision highp float;
precision mediump sampler3D;
uniform sampler3D uCells;
uniform sampler2D uHeaps;
uniform vec3 uSunOne;
uniform vec3 uSunTwo;
in vec2 vUv;
out vec4 outColor;
float topAt(vec3 p) { return textureLod(uHeaps, p.xz / ${(REACH * 2).toFixed(1)} + 0.5, 0.0).r; }
// How thick the cloud is at a place, \`p.y\` over its base.
float cloudAt(vec3 p) {
  float body = topAt(p) - p.y;
  if (body <= 0.0 || p.y < 0.0) return 0.0;
  float cut = 0.3 * texture(uCells, p * 0.7).r + 0.16 * texture(uCells, p * 1.9 + 0.3).r + 0.08 * texture(uCells, p * 5.1 + 0.6).r;
  return clamp((body - cut) * 11.0, 0.0, 1.0) * smoothstep(0.0, 0.04 + 0.1 * cut, p.y);
}
// How much of the sun gets to it through the cloud before it: some straight, some handed on.
float litAt(vec3 p, vec3 sun) {
  float over = 0.0, along = 0.03;
  for (int i = 0; i < 6; i++) {
    over += cloudAt(p + sun * along) * along;
    along *= 1.6;
  }
  return 0.55 * exp(-over * 8.0) + 0.45 * exp(-over * 2.4);
}
void main() {
  float turn = (vUv.x - 0.5) * 6.28318531, y = vUv.y * vUv.y;
  vec3 way = vec3(sin(turn) * sqrt(1.0 - y * y), y, -cos(turn) * sqrt(1.0 - y * y));
  float left = 1.0;
  vec3 sum = vec3(0.0);
  if (way.y > 0.02) {
    float along = 1.0 / way.y, to = min(2.8 / way.y, ${REACH.toFixed(1)});
    // (Begun a little further on or less far from place to place, or the steps show as terraces.)
    along += FINE * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    bool within = false;
    for (int i = 0; i < STEPS; i++) {
      if (along > to || left < 0.01) break;
      vec3 p = way * along - vec3(0.0, 1.0, 0.0);
      float pace = FINE * (1.0 + along * 0.1);
      float thick = topAt(p) < p.y ? 0.0 : cloudAt(p);
      if (thick <= 0.0) { along += pace * 3.0; within = false; continue; }
      // Just come upon it: back to where it was last clear, and on from there in small steps.
      if (!within) { along -= pace * 2.0; within = true; continue; }
      float shut = 1.0 - exp(-thick * pace * 26.0);
      // (Its very edge is thin, and gives back less.)
      float body = 1.0 - 0.5 * exp(-thick * 5.0);
      sum += vec3(litAt(p, uSunOne) * body, litAt(p, uSunTwo) * body, 0.52 + 0.48 * exp(-(topAt(p) - p.y) * 2.2)) * shut * left;
      left *= 1.0 - shut;
      along += pace;
    }
  }
  outColor = vec4(sum, left);
}
`

const [ONE, TWO] = SUN.map(({ spin, high }) => new THREE.Vector3(-0.5, high * 1.6 + 0.03, 0.62).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), spin))

export function createPuffs(gl, size = 64) {
  const lite = size < 64
  const [wide, high] = lite ? [2048, 512] : [4096, 1024]
  const cells = new THREE.WebGL3DRenderTarget(size, size, size, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping })
  cells.texture.wrapR = THREE.RepeatWrapping
  const tops = new THREE.WebGLRenderTarget(2048, 2048, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })
  const sky = new THREE.WebGLRenderTarget(wide, high, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, colorSpace: THREE.SRGBColorSpace })

  const made = { glslVersion: THREE.GLSL3, vertexShader: VERTEX, depthTest: false, depthWrite: false }
  const [cut, pile, look] = [
    new THREE.RawShaderMaterial({ ...made, fragmentShader: CELLS, uniforms: { uLayer: { value: 0 }, uSize: { value: size } } }),
    new THREE.RawShaderMaterial({ ...made, vertexShader: TOPS[0], fragmentShader: TOPS[1], transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }),
    new THREE.RawShaderMaterial({ ...made, fragmentShader: SKY, defines: { STEPS: lite ? 160 : 320, FINE: lite ? "0.03" : "0.015" }, uniforms: { uCells: { value: cells.texture }, uHeaps: { value: tops.texture }, uSunOne: { value: ONE }, uSunTwo: { value: TWO } } }),
  ]
  const plane = new THREE.PlaneGeometry(2, 2)
  const list = heaps()
  const many = new THREE.InstancedBufferGeometry().copy(plane)
  many.setAttribute("aBubble", new THREE.InstancedBufferAttribute(new Float32Array(list.flat()), 4))
  many.instanceCount = list.length

  const [cutting, piling, looking] = [[plane, cut], [many, pile], [plane, look]].map(([geometry, material]) => {
    const sheet = new THREE.Mesh(geometry, material)
    sheet.frustumCulled = false
    return sheet
  })
  const camera = new THREE.Camera()
  drawOnce(gl, new THREE.Group().add(cutting, piling, looking), () => {
    for (let layer = 0; layer < size; layer++) {
      cut.uniforms.uLayer.value = layer
      gl.setRenderTarget(cells, layer)
      gl.render(cutting, camera)
    }
    const was = [gl.getClearColor(new THREE.Color()), gl.getClearAlpha()]
    gl.setClearColor(0, 0)
    gl.setRenderTarget(tops)
    gl.clear()
    gl.render(piling, camera)
    gl.setClearColor(...was)
    // Strip by strip, so that no one piece of work holds a small graphics card for long.
    sky.scissorTest = true
    for (let x = 0; x < wide; x += 128) {
      sky.scissor.set(x, 0, 128, high)
      gl.setRenderTarget(sky)
      gl.render(looking, camera)
      gl.getContext().flush()
    }
  }, sky).then(() => [cells, tops, cut, pile, look, plane, many].forEach((thing) => thing.dispose()))
  return sky
}

export const CLOUDS_GLSL = /* glsl */ `
  uniform sampler2D uPuffs;
  uniform vec2 uCloudAt; // how far the wind has taken them
  uniform vec3 uCloudLight;
  // Read with a cubic filter (four looks), or a phone's coarser picture shows as steps along their edges.
  vec4 puffAt(vec2 uv) {
    vec2 size = vec2(textureSize(uPuffs, 0)), at = uv * size - 0.5, f = fract(at), g = 1.0 - f;
    vec2 first = g * g * g / 6.0, last = f * f * f / 6.0;
    vec2 near = first + 2.0 / 3.0 - f * f * (1.0 - 0.5 * f);
    vec2 one = (at - f + 0.5 - first / near) / size, two = (at - f + 1.5 + last / (1.0 - near)) / size;
    return mix(
      mix(textureLod(uPuffs, two, 0.0), textureLod(uPuffs, vec2(one.x, two.y), 0.0), near.x),
      mix(textureLod(uPuffs, vec2(two.x, one.y), 0.0), textureLod(uPuffs, one, 0.0), near.x), near.y);
  }
  // Laid over the sky's colour, looking one way.
  vec3 cloudsOver(vec3 sky, vec3 way, vec3 sunWay, vec3 low, vec3 high) {
    if (way.y < 0.02) return sky;
    float turn = (abs(way.x) + abs(way.z) > 1e-5 ? atan(way.x, -way.z) : 0.0) / 6.28318531 + 0.5;
    vec4 cloud = puffAt(vec2(turn + uCloudAt.x * 0.008, sqrt(way.y)));
    float hour = clamp((${ONE.y.toFixed(4)} - sunWay.y) / ${(ONE.y - TWO.y).toFixed(4)}, 0.0, 1.0);
    vec3 sunlight = uCloudLight * mix(vec3(1.0), vec3(1.15, 1.0, 0.72), hour);
    // Light goes on through a cloud more than it is turned back: its rim is bright toward the sun.
    float toward = max(dot(way, sunWay), 0.0);
    float ahead = 0.7 + 0.8 * pow(toward, 8.0) + 0.3 * toward;
    // (And up from under a cloud toward the sun comes the glow the sun stands in.)
    vec3 around = mix(low, high, 0.4) * 0.85 + uGlow * hour * 0.22 * toward * toward;
    vec3 sum = sunlight * mix(cloud.r, cloud.g, hour) * ahead + around * cloud.b;
    // Far off they are lost in the air.
    return mix(sky, sky * cloud.a + sum, smoothstep(0.02, 0.13, way.y));
  }
`
