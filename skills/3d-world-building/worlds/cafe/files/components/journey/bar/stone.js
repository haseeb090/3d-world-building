// Stone, drawn once on the graphics card into textures that repeat without a seam, so nothing is
// downloaded and it is as sharp as it is asked to be: the floor, chips of marble in cement ground
// flat, and the veined marble of the counter and the tables.
import * as THREE from "three"
import { drawOnce } from "../world/once"

const HEAD = /* glsl */ `
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 outColor;
uvec2 pcg(uvec2 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  return v;
}
vec2 hash(vec2 cell, float seed) { return vec2(pcg(uvec2(ivec2(cell) + ivec2(seed * 131.0, seed * 57.0) + 9000))) / 4294967295.0; }
float vn(vec2 p, vec2 per, float s) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(mod(i, per), s).x, hash(mod(i + vec2(1, 0), per), s).x, f.x), mix(hash(mod(i + vec2(0, 1), per), s).x, hash(mod(i + vec2(1, 1), per), s).x, f.x), f.y);
}
`
const TERRAZZO = /* glsl */ `
// The marbles it is made of: how much of each is told by where its number falls.
vec3 marble(float n) {
  if (n < 0.38) return vec3(0.80, 0.775, 0.69);
  if (n < 0.60) return vec3(0.50, 0.49, 0.43);
  if (n < 0.75) return vec3(0.085, 0.215, 0.15);
  if (n < 0.85) return vec3(0.24, 0.36, 0.27);
  if (n < 0.92) return vec3(0.235, 0.135, 0.07);
  if (n < 0.965) return vec3(0.58, 0.41, 0.17);
  return vec3(0.05, 0.055, 0.05);
}
// Broken stones, one to a cell at most: each the space inside six straight breaks.
void chips(inout vec3 colour, vec2 p, float per, float size, float share, float seed) {
  vec2 q = p * per, i = floor(q), f = fract(q);
  float px = per / SIDE;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 cell = mod(i + vec2(x, y), vec2(per));
    vec2 own = hash(cell, seed), more = hash(cell, seed + 3.0), last = hash(cell, seed + 5.0);
    if (more.x > share) continue;
    vec2 d = f - vec2(x, y) - (0.5 + (own - 0.5) * 0.8);
    float turn = last.x * 6.2831853, wide = size * (0.55 + 0.6 * more.y / 1.0);
    float out1 = -1.0;
    for (int k = 0; k < 6; k++) {
      vec2 h = hash(cell + float(k) * 17.0, seed + 7.0);
      float a = turn + (float(k) + (h.x - 0.5) * 0.7) * 1.0471976;
      out1 = max(out1, dot(d, vec2(cos(a), sin(a))) - wide * (0.5 + 0.55 * h.y));
    }
    float in1 = 1.0 - smoothstep(-px, px, out1);
    if (in1 <= 0.0) continue;
    vec3 stone = marble(last.y) * (0.86 + 0.28 * own.x);
    // A little of its own grain.
    stone *= 0.92 + 0.16 * vn(p * 160.0 + own * 40.0, vec2(4096.0), seed + 11.0);
    float vein = abs(vn(p * 60.0 + own.yx * 40.0, vec2(4096.0), seed + 13.0) - 0.5);
    stone = mix(stone * 1.25 + 0.03, stone, smoothstep(0.0, 0.07, vein));
    colour = mix(colour, stone, in1);
  }
}
void main() {
  vec3 colour = vec3(0.735, 0.70, 0.60) * (0.95 + 0.1 * vn(vUv * 220.0, vec2(220.0), 1.0)) * (0.97 + 0.06 * vn(vUv * 9.0, vec2(9.0), 2.0));
  chips(colour, vUv, 170.0, 0.62, 0.5, 21.0);
  chips(colour, vUv, 96.0, 0.66, 0.52, 31.0);
  chips(colour, vUv, 52.0, 0.62, 0.42, 41.0);
  outColor = vec4(sqrt(colour), 1.0);
}
`
// Veins lie aslant: `q` runs along them and across them in whole steps of the slab, which is why
// it still repeats. Each is where a slow field crosses its middle, and each comes and goes.
const MARBLE = /* glsl */ `
float slopeAt(vec2 i, vec2 f, vec2 o, vec2 per, float s) {
  float a = hash(mod(i + o, per), s).x * 6.2831853;
  return dot(vec2(cos(a), sin(a)), f - o);
}
float gn(vec2 p, vec2 per, float s) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return 1.5 * mix(mix(slopeAt(i, f, vec2(0), per, s), slopeAt(i, f, vec2(1, 0), per, s), u.x), mix(slopeAt(i, f, vec2(0, 1), per, s), slopeAt(i, f, vec2(1), per, s), u.x), u.y);
}
float fbm(vec2 p, vec2 per, float s) {
  float sum = 0.0, amp = 0.5;
  for (int o = 0; o < 6; o++) { sum += amp * gn(p * per, per, s * 10.0 + float(o)); per *= 2.0; amp *= 0.5; }
  return sum;
}
// A line where a field crosses its middle, so wide at its foot and at its heart. One finer than
// a dot of the texture is drawn a dot wide and as much fainter, or it would break into dashes.
float line(float v, float wide, float core) {
  float dot1 = fwidth(v) * 1.3;
  return (1.0 - smoothstep(core, wide + dot1, abs(v))) * wide / (wide + dot1);
}
void main() {
  vec2 q = vec2(vUv.x + vUv.y, 2.0 * vUv.y - vUv.x);
  vec2 b = q + vec2(0.20 * fbm(q, vec2(2.0), 1.0), 0.26 * fbm(q, vec2(2.0, 3.0), 2.0)) + 0.03 * vec2(fbm(q, vec2(11.0), 3.0), fbm(q, vec2(11.0), 4.0));
  float cloud = fbm(b, vec2(2.0, 5.0), 5.0);
  float come = smoothstep(-0.12, 0.30, fbm(q, vec2(3.0, 4.0), 7.0)), other = smoothstep(-0.05, 0.25, fbm(q, vec2(4.0, 5.0), 8.0));
  float one = fbm(b, vec2(1.0, 3.0), 9.0), two = fbm(b + vec2(0.3, 0.0), vec2(2.0, 6.0), 10.0), three = fbm(b + vec2(0.0, 0.4), vec2(5.0, 13.0), 11.0);
  vec3 colour = mix(vec3(0.76, 0.745, 0.695), vec3(0.56, 0.565, 0.545), 0.66 * smoothstep(-0.22, 0.42, cloud)) * (1.0 + 0.05 * fbm(b, vec2(6.0, 17.0), 6.0));
  colour = mix(colour, vec3(0.41, 0.42, 0.405), 0.6 * (1.0 - smoothstep(0.0, 0.13, abs(one))) * (0.35 + 0.65 * come));
  colour = mix(colour, vec3(0.20, 0.215, 0.205), 0.66 * line(one, 0.030, 0.004) * come);
  float vein = line(two, 0.022, 0.002) * other;
  colour = mix(colour, vec3(0.29, 0.30, 0.28), 0.55 * vein);
  colour = mix(colour, vec3(0.45, 0.35, 0.20), 0.28 * vein * (1.0 - come));
  colour = mix(colour, vec3(0.38, 0.385, 0.37), 0.35 * line(three, 0.018, 0.0) * smoothstep(0.0, 0.3, cloud + 0.1));
  outColor = vec4(sqrt(colour), 1.0);
}
`

// The square root of its colour is what a texture holds (the dark parts keep their steps): what is
// made of it squares it again.
function drawn(fragment, side, anisotropy) {
  const target = new THREE.WebGLRenderTarget(side, side, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy })
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: "in vec3 position;\nout vec2 vUv;\nvoid main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: HEAD + fragment,
    depthTest: false,
    depthWrite: false,
  })
  const geometry = new THREE.PlaneGeometry(2, 2)
  const sheet = new THREE.Mesh(geometry, material)
  sheet.frustumCulled = false
  const [scene, camera] = [new THREE.Scene().add(sheet), new THREE.Camera()]
  return {
    texture: target.texture,
    draw: (gl) => drawOnce(gl, scene, () => {
      gl.setRenderTarget(target)
      gl.render(scene, camera)
    }, target),
    dispose: () => [target, material, geometry].forEach((thing) => thing.dispose()),
  }
}
export const terrazzo = (side, anisotropy) => drawn(TERRAZZO.replace("SIDE", side.toFixed(1)), side, anisotropy)
export const marble = (side, anisotropy) => drawn(MARBLE, side, anisotropy)
