// Clouds, for a world with a sky: heaps of real depth, lit by the sun of the hour from its own
// side and dark underneath, drifting slowly. They are looked through a step at a time in the sky's
// own shader (Sky.js), so they cost only where sky shows, and the noise they are cut from is drawn
// once on the graphics card: nothing is loaded.
//
//   export const SETTING = { clouds: { cover: 0.5, tall: 0.6, size: 1, drift: 1, soft: 0.5 } }
//     cover   how much of the sky they fill: 0.25 a few, 0.5 broken, 0.8 nearly closed
//     tall    how high they heap, against how high they float: 0.15 a thin sheet, 0.7 towers
//     size    how large each is
//     drift   how fast they go over
//     soft    0 crisp heaps, 1 veils
import * as THREE from "three"
import { drawOnce } from "../world/once.js"

const NOISE = /* glsl */ `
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
float value(vec3 p, float per, float seed) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float sum = 0.0;
  for (int c = 0; c < 8; c++) {
    vec3 o = vec3(c & 1, (c >> 1) & 1, c >> 2);
    vec3 w = mix(1.0 - f, f, o);
    sum += w.x * w.y * w.z * hash(mod(i + o, per) + seed).x;
  }
  return sum;
}
float cells(vec3 p, float per, float seed) {
  vec3 i = floor(p), f = fract(p);
  float near = 9.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 o = vec3(x, y, z);
    vec3 d = o + hash(mod(i + o, per) + seed) - f;
    near = min(near, dot(d, d));
  }
  return 1.0 - min(1.0, sqrt(near));
}
void main() {
  vec3 p = vec3(gl_FragCoord.xy, uLayer + 0.5) / uSize;
  float billow = cells(p * 4.0, 4.0, 1.0) * 0.6 + cells(p * 8.0, 8.0, 40.0) * 0.27 + cells(p * 16.0, 16.0, 90.0) * 0.13;
  float broad = value(p * 4.0, 4.0, 200.0) * 0.55 + value(p * 8.0, 8.0, 300.0) * 0.3 + value(p * 16.0, 16.0, 400.0) * 0.15;
  float fine = cells(p * 8.0, 8.0, 500.0) * 0.5 + cells(p * 16.0, 16.0, 600.0) * 0.32 + cells(p * 28.0, 28.0, 700.0) * 0.18;
  outColor = vec4(clamp(broad * 0.62 + billow * 0.5 - 0.05, 0.0, 1.0), fine, 0.0, 1.0);
}
`

export function createPuffs(gl, size = 64) {
  const target = new THREE.WebGL3DRenderTarget(size, size, size, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping })
  target.texture.wrapR = THREE.RepeatWrapping
  const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: "in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: NOISE, uniforms: { uLayer: { value: 0 }, uSize: { value: size } }, depthTest: false, depthWrite: false })
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  sheet.frustumCulled = false
  const scene = new THREE.Scene().add(sheet)
  const camera = new THREE.Camera()
  drawOnce(gl, scene, () => {
    for (let layer = 0; layer < size; layer++) {
      material.uniforms.uLayer.value = layer
      gl.setRenderTarget(target, layer)
      gl.render(scene, camera)
    }
  }, target).then(() => {
    material.dispose()
    sheet.geometry.dispose()
  })
  return target
}

export const CLOUDS_GLSL = /* glsl */ `
  uniform mediump sampler3D uPuffs;
  uniform vec4 uCloud; // cover, tall, size, soft
  uniform vec2 uCloudAt;
  uniform vec3 uCloudLight;
  // How thick the cloud is at a place in its layer (y from 0, its foot, to 1).
  float cloudAt(vec3 p, float high) {
    float broad = texture(uPuffs, p * 0.21).r;
    float shape = smoothstep(0.0, 0.12, high) * (1.0 - smoothstep(0.25, 1.0, high) * 0.75);
    float thick = broad * shape - (1.0 - uCloud.x) * 0.72 - 0.06;
    if (thick <= 0.0) return 0.0;
    float fine = texture(uPuffs, p * 0.93 + 0.2).g;
    return clamp(thick * mix(9.0, 3.0, uCloud.w) - (1.0 - fine) * mix(0.9, 0.35, uCloud.w), 0.0, 1.0);
  }
  // Laid over the sky's colour, looking one way.
  vec3 cloudsOver(vec3 sky, vec3 way, vec3 sunWay, vec3 low, vec3 high) {
    if (way.y < 0.015) return sky;
    float from = 1.0 / way.y;
    float to = min((1.0 + uCloud.y) / way.y, from + 3.4 * uCloud.y + 1.2);
    float pace = (to - from) / float(CLOUD_STEPS);
    float left = 1.0;
    vec3 sum = vec3(0.0);
    float toward = max(dot(way, sunWay), 0.0);
    // Light goes on through a cloud more than it is turned back: its rim is bright toward the sun.
    float ahead = 0.55 + 1.5 * pow(toward, 8.0) + 0.35 * toward;
    vec3 lean = normalize(vec3(sunWay.x, max(sunWay.y, 0.12), sunWay.z)) * 0.16;
    for (int i = 0; i < CLOUD_STEPS; i++) {
      vec3 at = way * (from + pace * (float(i) + 0.5));
      float rise = (at.y - 1.0) / uCloud.y;
      vec3 p = vec3(at.x, at.y * 1.15, at.z) / uCloud.z + vec3(uCloudAt.x, 0.0, uCloudAt.y);
      float thick = cloudAt(p, rise);
      if (thick > 0.004) {
        float over = cloudAt(p + lean / uCloud.z, rise + lean.y / uCloud.y) + cloudAt(p + lean * 2.4 / uCloud.z, rise + lean.y * 2.4 / uCloud.y) * 1.6;
        float lit = exp(-over * 1.9) * (1.0 - exp(-thick * 5.0 - 0.6));
        vec3 colour = uCloudLight * (lit * ahead + 0.07) + mix(low, high, 0.35) * (0.42 + 0.34 * rise);
        float shut = 1.0 - exp(-thick * pace * 11.0);
        sum += colour * shut * left;
        left *= 1.0 - shut;
        if (left < 0.02) break;
      }
    }
    // Far off they are lost in the air.
    float far = smoothstep(0.015, 0.2, way.y);
    return mix(sky, sky * left + sum, far);
  }
`
