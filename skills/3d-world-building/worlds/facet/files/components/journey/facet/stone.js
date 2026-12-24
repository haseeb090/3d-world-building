// A cut stone, seen as light sees it. For every point of its skin the ray from the eye is bent in,
// followed from facet to facet by the stone's own planes (cut.js), coloured by how far it goes, and
// let out a little at each: what it meets outside is the room (room.js). Nothing is drawn on it.
import * as THREE from "three"
import { facets, fours } from "./cut"
import { roomGlsl } from "./room"

const n = (value) => value.toFixed(6)
export const list = (name, planes) => `const vec4 ${name}[${planes.length}] = vec4[${planes.length}](${planes.map(({ face, far }) => `vec4(${[...face, far].map(n).join(", ")})`).join(", ")});\n`

// What it is: how far it bends light (red, green, blue: the more they differ, the more fire), and
// what a stone's half width of it takes out of each.
export const STONES = {
  sapphire: { bend: [1.766, 1.77, 1.775], drinks: [2.8, 1.0, 0.2] },
  emerald: { bend: [1.57, 1.582, 1.6], drinks: [1.6, 0.2, 0.7] },
  diamond: { bend: [2.4, 2.424, 2.462], drinks: [0.02, 0.13, 0.78] },
  clear: { bend: [2.4, 2.424, 2.462], drinks: [0.012, 0.01, 0.008] },
}

export const optics = (planes) => /* glsl */ `
${list("FOUR", fours(planes))}
// How much a face gives back, for light coming at it from a side \`eta\` times as dense as the other.
float giveBack(float c, float eta) {
  float g = 1.0 - eta * eta * (1.0 - c * c);
  if (g <= 0.0) return 1.0;
  g = sqrt(g);
  float a = (eta * c - g) / (eta * c + g), b = (eta * g - c) / (eta * g + c);
  return 0.5 * (a * a + b * b);
}
// From inside the stone to its skin: the first facet met is the one closed on fastest for how far off it
// is. A facet and its likes across the stone are tried in one go, since this is asked at every turn of
// every ray.
float toSkin(vec3 p, vec3 d, out vec3 face) {
  const vec4 X = vec4(1.0, -1.0, 1.0, -1.0), Z = vec4(1.0, 1.0, -1.0, -1.0);
  float most = 0.000001;
  face = vec3(0.0, 1.0, 0.0);
  for (int i = 0; i < FOUR.length(); i++) {
    vec3 skin = FOUR[i].xyz, a = skin * d, b = skin * p;
    vec4 soon = (a.y + a.x * X + a.z * Z) / max(FOUR[i].w - b.y - b.x * X - b.z * Z, 0.000001);
    float near = max(max(soon.x, soon.y), max(soon.z, soon.w));
    if (near > most) {
      most = near;
      face = skin * (soon.x >= near ? vec3(1.0) : soon.y >= near ? vec3(-1.0, 1.0, 1.0) : soon.z >= near ? vec3(1.0, 1.0, -1.0) : vec3(-1.0, 1.0, -1.0));
    }
  }
  return 1.0 / most;
}
`

const VERTEX = /* glsl */ `
varying vec3 vAt;
flat varying vec3 vEye;
flat varying vec3 vFace;
flat varying vec3 vTurn0;
flat varying vec3 vTurn1;
flat varying vec3 vTurn2;
flat varying vec3 vCentre;
void main() {
  mat4 stand = modelMatrix;
  #ifdef USE_INSTANCING
    stand = modelMatrix * instanceMatrix;
  #endif
  mat3 turn = mat3(stand);
  float size2 = dot(turn[0], turn[0]);
  vAt = position;
  vEye = transpose(turn) * (cameraPosition - stand[3].xyz) / size2;
  vFace = normal;
  turn /= sqrt(size2);
  vTurn0 = turn[0]; vTurn1 = turn[1]; vTurn2 = turn[2];
  vCentre = stand[3].xyz;
  gl_Position = projectionMatrix * viewMatrix * stand * vec4(position, 1.0);
}
`

const fragment = (planes, { steps, taps, head }) => /* glsl */ `
${head ? `#define HEAD vec4(${head.map(n).join(", ")})` : ""}
#define STEPS ${steps}
#define TAPS ${taps}
varying vec3 vAt;
flat varying vec3 vEye;
flat varying vec3 vFace;
flat varying vec3 vTurn0;
flat varying vec3 vTurn1;
flat varying vec3 vTurn2;
flat varying vec3 vCentre;
uniform float uSpark;
uniform float uGain;
uniform vec2 uSheen;
uniform float uMetal;
uniform float uHeld;
uniform float uFire;
uniform vec3 uBend;
uniform vec3 uDrinks;
uniform int uTaps;
uniform vec2 uLooks[8];
${roomGlsl()}
${optics(planes)}
#ifdef HEAD
// What a stone in its ring sees below it: the two rails and four pairs of claws that hold it, and the
// band. (ring.js has their measure; here it is in the stone's own.)
float rod(float off, float wide) { float x = off / wide; return max(1.0 - x * x, 0.0); }
vec3 below(vec3 p, vec3 d, vec3 past) {
  float near = 1e9, shine = -1.0, t = (HEAD.y - p.y) / d.y;
  vec3 q = p + d * t;
  float off = abs(pow(pow(abs(q.x), 2.9) + pow(abs(q.z) / 1.07, 2.9), 0.345) - HEAD.x);
  if (t > 0.0 && off < 0.05) { near = t; shine = rod(off, 0.05); }
  t = (HEAD.w - p.y) / d.y;
  q = p + d * t;
  off = abs(length(q.xz) - HEAD.z);
  if (t > 0.0 && t < near && off < 0.07) { near = t; shine = rod(off, 0.07); }
  for (int i = 0; i < 4; i++) {
    // From its foot to the girdle, as a straight rod; the two of a pair are one with a dark middle.
    vec2 way = vec2(i == 0 || i == 3 ? 0.683 : -0.683, i < 2 ? 0.731 : -0.731);
    vec3 from = vec3(way.x * 0.36, -0.84, way.y * 0.36), rise = normalize(vec3(way.x * 0.83, 0.84, way.y * 0.83));
    vec3 side = normalize(cross(rise, d)), to = from - p;
    off = dot(to, side);
    vec3 n = cross(rise, side);
    t = dot(to, n) / dot(d, n);
    float up = dot(p + d * t - from, rise);
    float apart = abs(abs(off) - 0.055 - 0.05 * up);
    if (t > 0.0 && t < near && up > -0.1 && up < 1.2 && apart < 0.075) { near = t; shine = rod(apart, 0.075); }
  }
  t = (-1.06 - p.y) / d.y;
  q = p + d * t;
  if (shine < 0.0 && t > 0.0 && abs(q.z) < 0.24) shine = 0.25 + 0.55 * step(0.86, abs(q.z) / 0.24);
  return shine < 0.0 ? past : mix(vec3(0.02, 0.025, 0.03), vec3(1.5, 1.62, 1.75), pow(shine, 3.0)) * uMetal;
}
#endif
vec3 lookAt(vec3 at, vec3 way, vec3 face, mat3 turn) {
  float eta = 1.0 / uBend.y;
  float c = max(-dot(way, face), 0.0), f = giveBack(c, eta);
  // No facet is polished quite flat: what it gives back runs from light to dark across it.
  vec3 swell = normalize(face + (at - face * dot(at, face)) * 0.16);
  vec3 off = turn * reflect(way, swell);
  vec3 sum = f * uSheen.x * exp(-0.35 * uDrinks) * (uGain * room(vCentre, off, 0.15, 0.3) + uSheen.y * uSpark * spark(off));
  vec3 left = vec3(1.0 - f), p = at, d = refract(way, face, eta), skin;
  for (int i = 0; i < STEPS; i++) {
    float far = toSkin(p, d, skin);
    p += d * far;
    left *= exp(-uDrinks * far);
    c = dot(d, skin);
    f = giveBack(c, uBend.z); // blue's: what lets blue out lets all of it out, so no facet is left green
    if (f < 1.0) {
      vec3 leaves = refract(d, -skin, uBend.y);
      vec3 green = turn * leaves;
      vec3 out1 = uGain * room(vCentre, green, 1.0, 0.05);
      #ifdef HEAD
        if (uHeld > 0.0 && leaves.y < 0.0) out1 = mix(out1, below(p, leaves, out1), uHeld);
      #endif
      // Each colour leaves its own way: that is a stone's fire. None is let go quite alone.
      vec3 fire = vec3(spark(turn * refract(d, -skin, uBend.x)), spark(green), spark(turn * refract(d, -skin, uBend.z)));
      out1 += uSpark * uSparkColour * mix(vec3(max(fire.r, max(fire.g, fire.b))), fire, 0.5);
      sum += left * (1.0 - f) * out1;
    }
    left *= f;
    if (max(left.r, max(left.g, left.b)) < 0.006) break;
    d = reflect(d, skin);
  }
  return sum;
}
void main() {
  vec3 across = dFdx(vAt), up = dFdy(vAt), sum = vec3(0.0);
  mat3 turn = mat3(vTurn0, vTurn1, vTurn2);
  float all = 0.0;
  for (int i = 0; i < TAPS; i++) {
    if (i >= uTaps) break;
    vec3 at = vAt + across * uLooks[i].x + up * uLooks[i].y;
    vec3 c = lookAt(at, normalize(at - vEye), vFace, turn);
    // A flash too bright for the film goes white at its heart.
    float peak = max(c.r, max(c.g, c.b));
    c = mix(c, vec3(peak), uFire * smoothstep(1.2, 5.0, peak));
    // One bright look among dark ones is not let carry the pixel: it would crawl as the stone turns.
    float share = 1.0 / (1.0 + peak);
    sum += c * share;
    all += share;
  }
  gl_FragColor = vec4(sum / all, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

// Where in a pixel it is looked at, in sixteenths from its middle: no two looks in one row or column.
export const LOOKS = Object.fromEntries(Object.entries({
  1: [[0, 0]],
  2: [[-4, -4], [4, 4]],
  4: [[-2, -6], [6, -2], [2, 6], [-6, 2]],
  8: [[-3, -7], [7, -5], [1, -3], [-5, -1], [5, 1], [-1, 3], [-7, 5], [3, 7]],
}).map(([count, places]) => [count, Array.from({ length: 8 }, (_, index) => new THREE.Vector2(...(places[index] || [0, 0])).divideScalar(16))]))

export const stoneMaterial = (planes, uniforms, { steps, taps, head }) =>
  new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: fragment(planes, { steps, taps, head }),
    uniforms,
  })

// Its skin: the facets as flat triangles.
export function stoneGeometry(planes) {
  const position = []
  const normal = []
  for (const { face, points } of facets(planes)) {
    for (let index = 1; index < points.length - 1; index++) {
      for (const point of [points[0], points[index], points[index + 1]]) {
        position.push(...point)
        normal.push(...face)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3))
  return geometry
}
