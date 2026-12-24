// Glass, traced. A ray is followed through what the bottle really is: its outer faces, the well inside
// it, and the scent standing in the well, bending at each by Snell's law, turned back where it must be,
// and coloured by how far it goes. It is used twice: from the eye, for what is seen in the glass, and
// from the sun, for the light the bottle throws over the sand (`PHOTON`).
import { BODY, COLLAR, DRIP, HEAD } from "./bottle.js"
import { BED } from "./shore.js"

const n = (value) => value.toFixed(5)
const list = (faces) => `const int FACES = ${faces.length};\nconst vec4 FACE[FACES] = vec4[FACES](${faces.map((face) => `vec4(${face.map(n).join(", ")})`).join(", ")});\n`
const { hollow } = BODY
const WELL = `#define WELL
const vec2 WIDE = vec2(${n(hollow.wide)}, ${n(hollow.deep)});
const vec4 ENDS = vec4(${[hollow.floor, hollow.sag, hollow.roof, hollow.dome].map(n).join(", ")});
const float LEVEL = ${n(BODY.level)};
const float NECK = ${n(COLLAR.radius ** 2)};
const vec4 RING = vec4(${n(COLLAR.radius)}, ${n(COLLAR.from)}, ${n(COLLAR.to)}, 0.0);
`

const OPTICS = /* glsl */ `
// How far the liquid bends light, and water. In the light it throws it is given more than a scent
// would have, so that it gathers the sun as a heavier glass does.
#ifdef PHOTON
const float SCENT = 1.5;
// The faces a hair fuller toward their middles, and not quite even, as poured glass is: that is
// what gives the light it throws its curves and its threads.
vec3 poured(vec3 p, vec3 face) {
  vec3 full = vec3(p.x, (p.y - 0.7) * 0.6, p.z);
  full -= face * dot(full, face);
  vec3 wave = vec3(sin(p.x * 7.3 + p.y * 5.1 + 1.0) + 0.6 * sin(p.y * 13.7 - p.x * 9.0), sin(p.y * 8.1 - p.z * 6.0) + 0.6 * sin(p.x * 15.1 + p.y * 4.0), sin(p.z * 7.7 + p.y * 6.3 + 2.0));
  return normalize(face + full * 0.19 + (wave - face * dot(wave, face)) * 0.018);
}
#else
const float SCENT = 1.36;
#endif
const float WATER = 1.33;
const vec3 GLASS = vec3(0.34, 0.10, 0.20); // what a metre of each takes out of it
#ifdef PHOTON
const vec3 TINT = vec3(0.42, 0.24, 3.0);
#else
const vec3 TINT = vec3(0.70, 0.18, 3.0);
#endif

// How much a face gives back, for light coming at it from a side \`eta\` times as dense as the other.
float giveBack(float c, float eta) {
  float g = 1.0 - eta * eta * (1.0 - c * c);
  if (g <= 0.0) return 1.0;
  g = sqrt(g);
  float a = (eta * c - g) / (eta * c + g), b = (eta * g - c) / (eta * g + c);
  return 0.5 * (a * a + b * b);
}

// From inside the glass to its skin.
float outward(vec3 p, vec3 d, out vec3 face) {
  float far = 1e9;
  face = vec3(0.0, 1.0, 0.0);
  for (int i = 0; i < FACES; i++) {
    float across = dot(FACE[i].xyz, d);
    if (across > 0.00001) {
      float t = (FACE[i].w - dot(FACE[i].xyz, p)) / across;
      if (t < far) { far = t; face = FACE[i].xyz; }
    }
  }
  return max(far, 0.0);
}

#ifdef WELL
// To the wall of the well: coming at it from the glass, or leaving it from inside.
float round1(vec3 q, vec3 v, float leaving) {
  float a = dot(v, v), b = dot(q, v), s = b * b - a * (dot(q, q) - 1.0);
  if (s <= 0.0 || a < 1e-9) return -1.0;
  return (-b + leaving * sqrt(s)) / a;
}
float toWell(vec3 p, vec3 d, float leaving, out vec3 face) {
  vec3 q = vec3(p.x / WIDE.x, 0.0, p.z / WIDE.y), v = vec3(d.x / WIDE.x, 0.0, d.z / WIDE.y);
  float near = 1e9;
  face = vec3(0.0, 1.0, 0.0);
  float t = round1(q, v, leaving);
  float y = p.y + d.y * t;
  if (t > 0.0005 && y >= ENDS.x && y <= ENDS.z) { near = t; face = vec3((q.x + v.x * t) / WIDE.x, 0.0, (q.z + v.z * t) / WIDE.y); }
  q.y = (p.y - ENDS.x) / ENDS.y; v.y = d.y / ENDS.y;
  t = round1(q, v, leaving);
  vec3 h = q + v * t;
  if (t > 0.0005 && t < near && h.y <= 0.0) { near = t; face = vec3(h.x / WIDE.x, h.y / ENDS.y, h.z / WIDE.y); }
  q.y = (p.y - ENDS.z) / ENDS.w; v.y = d.y / ENDS.w;
  t = round1(q, v, leaving);
  h = q + v * t;
  if (t > 0.0005 && t < near && h.y >= 0.0) { near = t; face = vec3(h.x / WIDE.x, h.y / ENDS.w, h.z / WIDE.y); }
  face = normalize(face);
  return near;
}
#endif

#ifdef PHOTON
bool through(inout vec3 p, inout vec3 d, vec3 facing, float bend, out vec3 left) {
#else
vec3 through(vec3 p, vec3 d, vec3 facing, float bend) {
  vec3 left;
#endif
  #ifdef PHOTON
    facing = poured(p, facing);
  #endif
  float eta = 1.0 / bend, f = giveBack(max(-dot(d, facing), 0.0), eta), t;
  vec3 sum = vec3(0.0), face, bent;
  #ifndef PHOTON
    sum = around(p, reflect(d, facing), 0.0) * f;
  #endif
  left = vec3(1.0 - f);
  d = refract(d, facing, eta);
  int within = 0; // 0 the glass, 1 the scent, 2 the air over it
  for (int i = 0; i < STEPS; i++) {
    #ifdef WELL
    if (within > 0) {
      t = toWell(p, d, 1.0, face);
      float level = (LEVEL - p.y) / d.y;
      bool top = level > 0.0005 && level < t;
      if (top) t = level;
      p += d * t;
      if (within == 1) left *= exp(-TINT * t);
      if (top) {
        // The face of the liquid, drawn up a little where it meets the glass.
        vec2 out1 = p.xz / WIDE;
        out1 *= smoothstep(0.84, 1.0, length(out1)) * 1.3;
        #ifndef PHOTON
          // Rings go out over it from where the last drop fell in.
          vec2 fell = p.xz - uFell.xy;
          float ring = length(fell), front = ring - uFell.z * 0.34;
          if (uFell.z >= 0.0) out1 -= fell / max(ring, 0.01) * cos(front * 52.0) * exp(-abs(front) * 9.0 - uFell.z * 1.5) * 0.42;
        #endif
        face = normalize(vec3(-out1.x, 1.0, -out1.y));
        if (d.y > 0.0) face = -face;
        if (dot(d, face) > -0.001) face = vec3(0.0, -sign(d.y), 0.0);
        eta = within == 1 ? SCENT : 1.0 / SCENT;
        f = giveBack(-dot(d, face), eta);
        if (f > 0.5) d = reflect(d, face);
        else {
          #ifndef PHOTON
            if (within == 2) sum += left * f * around(p, reflect(d, face), 0.0);
          #endif
          left *= 1.0 - f;
          d = refract(d, face, eta);
          within = 3 - within;
        }
      } else {
        eta = (within == 1 ? SCENT : 1.0) / bend;
        left *= 1.0 - giveBack(max(dot(d, face), 0.0), eta);
        d = refract(d, -face, eta);
        within = 0;
      }
      continue;
    }
    #endif
    vec3 skin;
    float far = outward(p, d, skin);
    #ifdef WELL
    t = toWell(p, d, -1.0, face);
    if (t < far) {
      p += d * t;
      left *= exp(-GLASS * t);
      bool wet = p.y < LEVEL;
      eta = bend / (wet ? SCENT : 1.0);
      bent = refract(d, face, eta);
      if (dot(bent, bent) < 0.5) d = reflect(d, face);
      else {
        left *= 1.0 - giveBack(-dot(d, face), eta);
        d = bent;
        within = wet ? 1 : 2;
      }
      continue;
    }
    #endif
    p += d * far;
    left *= exp(-GLASS * far);
    #ifdef PHOTON
      skin = poured(p, skin);
    #endif
    #ifdef WELL
    // The collar stands on the top of it.
    if (skin.y > 0.99 && dot(p.xz, p.xz) < NECK) {
      #ifdef PHOTON
        return false;
      #else
        left *= vec3(0.60, 0.66, 0.62);
        d.y = -d.y;
        continue;
      #endif
    }
    #elif !defined(PHOTON)
    // And the ground plug hangs from the stopper.
    if (skin.y < -0.99 && dot(p.xz, p.xz) < 0.022) return sum + left * around(p, vec3(d.x, 0.35, d.z), 5.0) * 0.86;
    #endif
    #ifndef PHOTON
      // Its base is not quite flat, as pressed glass is not.
      if (skin.y < -0.99) skin = normalize(vec3(-p.x * 0.34 + 0.02 * sin(p.z * 17.0 + 1.0), -1.0, -p.z * 0.5 + 0.02 * sin(p.x * 13.0)));
    #endif
    eta = bend / (p.y < uWaterline ? WATER : 1.0);
    f = giveBack(dot(d, skin), eta);
    #ifdef PHOTON
      if (f < 0.6) { d = refract(d, -skin, eta); left *= 1.0 - f; return true; }
    #else
      if (f < 1.0) sum += left * (1.0 - f) * around(p, refract(d, -skin, eta), 0.0);
      if (max(left.r, max(left.g, left.b)) * f < 0.012) return sum;
    #endif
    left *= f;
    d = reflect(d, skin);
  }
  #ifdef PHOTON
    return false;
  #else
    return sum + left * around(p, d, 0.0) * 0.6;
  #endif
}
`

const faces = { body: WELL + list(BODY.faces), head: list(HEAD.faces) }

// ---------------------------------------------------------------- from the eye
export const SEEN_VERTEX = /* glsl */ `
centroid varying vec3 vAt;
varying vec3 vEye;
centroid varying vec3 vFace;
void main() {
  vAt = position;
  vEye = transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz);
  vFace = normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const ROUND = /* glsl */ `
uniform mat4 modelMatrix;
uniform samplerCube uRound; // the shore as it is seen from the middle of the bottle
uniform vec3 uRoundAt;
uniform vec3 uSunTo;
uniform vec3 uSunLight;
uniform float uWaterline; // where the water stands against it, in its own measure
uniform float uBehind; // the plane the title stands in
uniform sampler2D uLetters;
uniform vec4 uWord[2]; // each word's middle and half its size
uniform vec4 uInk; // the title's colour, and how much of it is there
centroid varying vec3 vAt;
varying vec3 vEye;
centroid varying vec3 vFace;

// Which way a round thing faces, never away from the eye: at its very edge it seems to, by a hair.
vec3 turned(vec3 way) {
  vec3 face = normalize(vFace);
  return normalize(face - way * max(dot(way, face) + 0.05, 0.0));
}
vec3 around(vec3 at, vec3 way, float soft) {
  vec3 p = (modelMatrix * vec4(at, 1.0)).xyz, d = mat3(modelMatrix) * way;
  // Down, it meets the shore close by, and not where the picture of it was taken from.
  vec3 to = d;
  if (d.y < -0.001) to = p + d * min((p.y + 0.1 - min(p.y, 0.0)) / -d.y, 40.0) - uRoundAt;
  vec3 c = textureLod(uRound, to, soft).rgb;
  // Behind the visitor stands a dark card, as in a studio: without it clear glass has no edges.
  float toward = dot(d.xz, normalize(uSunTo.xz));
  c *= mix(vec3(0.10, 0.20, 0.17), vec3(1.0), smoothstep(-0.55, 0.55, toward + max(d.y, 0.0) * 0.6));
  if (uInk.a > 0.0 && d.z < -0.001 && p.z > uBehind) {
    vec2 on = (p + d * ((uBehind - p.z) / d.z)).xy;
    for (int i = 0; i < 2; i++) {
      vec2 uv = (on - uWord[i].xy) / uWord[i].zw;
      if (abs(uv.x) < 1.0 && abs(uv.y) < 1.0) c = mix(c, uInk.rgb, uInk.a * textureLod(uLetters, vec2(uv.x * 0.5 + 0.5, (uv.y * 0.5 + 0.5 + float(1 - i)) * 0.5), 1.5 + soft).a);
    }
  }
  float s = max(dot(d, uSunTo), 0.0);
  return c + uSunLight * (pow(s, 1500.0) * 26.0 / (1.0 + soft * 60.0) + pow(s, 80.0) * 0.55 + pow(s, 14.0) * 0.1);
}
`
export const seen = (part, { steps, taps }) => /* glsl */ `
#define STEPS ${steps}
#define TAPS ${taps}
${faces[part]}
${ROUND}
uniform sampler2D uMark; // the word etched on its front
uniform vec3 uFell; // where in it a drop has fallen, and how many seconds since; below 0 for none
${OPTICS}
// Where two faces meet the glass is polished round, by a hair: that line of light is what says it is
// cut and heavy.
vec3 eased(vec3 at, vec3 face) {
  vec3 sum = face;
  for (int i = 0; i < FACES; i++) {
    float gap = FACE[i].w - dot(FACE[i].xyz, at);
    if (gap < 0.009 && dot(FACE[i].xyz, face) < 0.999) { gap = 1.0 - max(gap, 0.0) / 0.009; sum += FACE[i].xyz * gap * gap; }
  }
  return normalize(sum);
}
void main() {
  vec3 across = dFdx(vAt), up = dFdy(vAt), face = normalize(vFace), sum = vec3(0.0);
  for (int i = 0; i < TAPS; i++) {
    // Four looks a pixel, turned a little off its square, each for a different part of the light.
    vec2 off = TAPS == 1 ? vec2(0.0) : vec2(i == 0 ? -0.125 : i == 1 ? 0.375 : i == 2 ? 0.125 : -0.375, i == 0 ? -0.375 : i == 1 ? -0.125 : i == 2 ? 0.375 : 0.125);
    vec3 at = vAt + across * off.x + up * off.y;
    vec3 way = normalize(at - vEye), side = eased(at, face);
    if (dot(way, side) > -0.02) side = face;
    vec3 share = TAPS == 1 ? vec3(1.0) : i == 0 ? vec3(2.0, 0.7, 0.1) : i == 1 ? vec3(1.2, 1.3, 0.7) : i == 2 ? vec3(0.7, 1.3, 1.2) : vec3(0.1, 0.7, 2.0);
    float bend = TAPS == 1 ? 1.52 : 1.514 + 0.004 * float(i);
    sum += share * min(through(at, way, side, bend), vec3(9.0));
  }
  sum /= float(TAPS);
  #ifdef WELL
    // Etched, the glass is white: it takes light from everywhere.
    vec2 on = vec2(vAt.x, vAt.y - 0.70) / vec2(0.62, 0.31) + 0.5;
    float mark = texture2D(uMark, on).a, under = texture2D(uMark, on + vec2(-0.004, 0.012)).a;
    if (vFace.z > 0.99) sum = mix(sum * (1.0 - 0.45 * under), vec3(0.94, 0.99, 0.93), mark * 0.94);
  #endif
  gl_FragColor = vec4(sum, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
// The collar: silver, brushed round and round, so what it gives back is drawn out up and down.
export const SILVER = /* glsl */ `
${ROUND}
// Uneven lines, -1 to 1, that fade out when they are finer than a pixel.
float marks(float y) {
  float at = floor(y), u = fract(y);
  uvec2 pick = uvec2(ivec2(at, at + 1.0)) * 1664525u + 1013904223u;
  pick = (pick ^ (pick >> 15)) * 2246822519u;
  vec2 two = vec2((pick ^ (pick >> 13)) & 65535u) / 32767.5 - 1.0;
  return mix(two.x, two.y, u * u * (3.0 - 2.0 * u)) * (1.0 - smoothstep(0.25, 0.8, fwidth(y)));
}
void main() {
  vec3 way = normalize(vAt - vEye), face = turned(way), sum = vec3(0.0);
  float all = 0.0;
  // The marks of the brush: lines round it, no two alike, each tipped a little its own way.
  float line = 0.0;
  for (int i = 0; i < 4; i++) line += marks(vAt.y * 310.0 * exp2(float(i)));
  for (int i = -4; i <= 4; i++) {
    float tilt = float(i) * 0.085, share = exp(-tilt * tilt * 13.0);
    sum += share * around(vAt, reflect(way, normalize(face + vec3(0.0, tilt + line * 0.035, 0.0))), mix(2.6, 5.5, (1.0 - smoothstep(-0.5, -0.1, face.y))));
    all += share;
  }
  sum /= all;
  sum = mix(vec3(dot(sum, vec3(0.2126, 0.7152, 0.0722))), sum, 0.55) * vec3(0.90, 0.92, 0.89) * (0.96 + 0.07 * line);
  // The sun lies along it as a soft upright bar.
  vec3 halfway = normalize(uSunTo - mat3(modelMatrix) * way), flat1 = normalize(vec3(halfway.x, 0.0, halfway.z));
  sum += uSunLight * 0.5 * pow(max(dot(normalize(vec3(face.x, 0.0, face.z)), flat1), 0.0), 60.0) * exp(-pow(halfway.y - face.y, 2.0) * 9.0);
  gl_FragColor = vec4(sum, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
// The plug under the stopper, ground rough so that it holds. Dry it is white: light goes in and comes
// out anywhere, more of it at the thin edges. Where it has stood in the scent it is clear again.
export const FROST = /* glsl */ `
${ROUND}
void main() {
  vec3 way = normalize(vAt - vEye), face = turned(way), sun = normalize(transpose(mat3(modelMatrix)) * uSunTo);
  float edge = 1.0 - max(dot(-way, face), 0.0), about = atan(vAt.z, vAt.x);
  float wet = 1.0 - smoothstep(-0.27, -0.19, vAt.y + 0.012 * sin(about * 3.0) + 0.006 * sin(about * 7.0 + 1.0));
  vec3 dry = around(vAt, refract(way, face, 0.8), 5.0) * mix(vec3(0.40, 0.53, 0.48), vec3(0.98, 1.0, 0.95), pow(edge, 1.4));
  dry += uSunLight * 0.16 * pow(max(dot(face, sun) * 0.5 + 0.5, 0.0), 3.0);
  vec3 clear1 = around(vAt, refract(way, face, 0.8), 2.4) * vec3(0.70, 0.86, 0.58) * mix(1.0, 0.40, smoothstep(0.25, 0.95, edge));
  vec3 sum = mix(dry, clear1, wet);
  sum = mix(sum, around(vAt, reflect(way, face), mix(4.0, 1.0, wet)), 0.04 + 0.6 * pow(edge, 5.0));
  gl_FragColor = vec4(sum, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
// The last of the scent, hanging from the plug: a clear drop, which bends what is behind it as a lens
// does, upside down. It hangs by a neck (`uHang` 1), and is round once it is let go (0); `uGrown` says
// how much of it has gathered.
export const DROP = {
  vertex: /* glsl */ `
attribute vec3 aFree; // where this corner is on the round drop, from its middle
uniform float uHang;
uniform float uGrown;
centroid varying vec3 vAt;
varying vec3 vEye;
centroid varying vec3 vFace;
void main() {
  vec3 size = vec3(mix(vec2(0.6, 0.14), vec2(1.0), uGrown), 1.0).xyx;
  vAt = mix(aFree - vec3(0.0, ${n(DRIP.middle)}, 0.0), position * size, uHang);
  vFace = mix(normalize(aFree), normalize(normal / size), uHang);
  vEye = transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vAt, 1.0);
}
`,
  fragment: /* glsl */ `
${ROUND}
void main() {
  vec3 way = normalize(vAt - vEye), face = turned(way);
  // In at the near side and out at the far one, as through a ball.
  vec3 within = refract(way, face, 1.0 / 1.36);
  float across = 2.0 * max(-dot(within, face), 0.0);
  vec3 out1 = refract(within, -normalize(face + within * across), 1.36);
  vec3 sum = around(vAt, out1, 2.4) * exp(-vec3(0.90, 0.20, 3.4) * across * 0.10);
  // Dark along its edge, as clear things are against the light, and one hard light on it.
  float edge = 1.0 - max(-dot(way, face), 0.0);
  sum = max(sum * mix(vec3(1.0), vec3(0.10, 0.26, 0.12), smoothstep(0.38, 0.86, edge)), vec3(0.05, 0.11, 0.03));
  vec3 back = reflect(way, face);
  sum = mix(sum, around(vAt, back, 2.0), 0.02 + 0.98 * pow(edge, 5.0));
  sum += vec3(2.2) * smoothstep(0.935, 0.955, dot(mat3(modelMatrix) * back, normalize(vec3(-0.30, 0.72, 0.62))));
  gl_FragColor = vec4(sum, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,
}

// ---------------------------------------------------------------- from the sun
// Light is let fall on the bottle in thousands of fine rays, and each is followed to the sand. A ray
// is two points on the map: one takes the light away where it would have landed, and one puts down what
// is left of it where it does.
export const thrown = (part) => /* glsl */ `
precision highp float;
precision highp int;
#define PHOTON
#define STEPS 9
${faces[part]}
uniform mat4 uStand;
uniform vec3 uSunTo;
uniform float uWaterline;
uniform vec4 uRect; // the middle of it, over its foot; half its width and height across the light; rays a side
uniform float uRound1; // which time round this is
uniform vec4 uThrownAt;
uniform vec4 uThrownSet;
uniform float uDry; // the height of the dry stone it stands on, or 0 for sand under water
uniform vec2 uMap; // the map, in px
out vec4 vLight;
${BED}
${OPTICS}
uint stir(uint a) {
  a = (a ^ 61u) ^ (a >> 16);
  a *= 9u;
  a ^= a >> 4;
  a *= 0x27d4eb2du;
  return a ^ (a >> 15);
}
// Where light going a way comes to rest.
bool lands(vec3 p, vec3 d, out vec2 at) {
  at = p.xz;
  if (d.y > -0.03) return false;
  if (uDry > 0.0) { at = (p + d * ((p.y - uDry) / -d.y)).xz; return p.y > uDry - 0.01; }
  if (p.y > 0.0) {
    p += d * (p.y / -d.y);
    d = refract(d, vec3(0.0, 1.0, 0.0), 1.0 / WATER);
  }
  at = (p + d * (max(bedAt(p.xz) + p.y, 0.0) / -d.y)).xz;
  return true;
}
void main() {
  int side = int(uRect.w), id = gl_VertexID / 2;
  uint seed = stir(uint(id) + stir(uint(uRound1) * 7919u + 11u));
  uint two = stir(seed + 1u), three = stir(two + 5u), four = stir(three + 9u);
  vec2 cell = (vec2(id % side, id / side) + vec2(float(seed & 65535u), float(two & 65535u)) / 65536.0) / float(side) * 2.0 - 1.0;
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), uSunTo)), up = cross(uSunTo, right);
  // The sun is not a point: its light comes from a little all round it.
  float round2 = 6.2831853 * float(three & 65535u) / 65536.0, off = 0.0085 * sqrt(float(four & 65535u) / 65536.0);
  vec3 way = normalize(-uSunTo + (right * cos(round2) + up * sin(round2)) * off);
  vec3 from = uStand[3].xyz + vec3(0.0, uRect.x, 0.0) + right * cell.x * uRect.y + up * cell.y * uRect.z - way * 4.0;
  mat3 turn = mat3(uStand);
  vec3 p = transpose(turn) * (from - uStand[3].xyz), d = transpose(turn) * way, face = vec3(0.0);
  float near = -1e9, far = 1e9;
  for (int i = 0; i < FACES; i++) {
    float across = dot(FACE[i].xyz, d), t = (FACE[i].w - dot(FACE[i].xyz, p)) / (abs(across) < 0.00001 ? 0.00001 : across);
    if (across < 0.0) { if (t > near) { near = t; face = FACE[i].xyz; } }
    else far = min(far, t);
  }
  bool hits = near < far;
  vec3 left = vec3(0.0);
  bool dull = false;
  #ifdef WELL
    // The collar lets nothing through.
    vec3 c = p - vec3(0.0, RING.y, 0.0);
    float a = dot(d.xz, d.xz), b = dot(c.xz, d.xz), s = b * b - a * (dot(c.xz, c.xz) - RING.x * RING.x);
    if (s > 0.0) {
      float t = (-b - sqrt(s)) / a, y = p.y + d.y * t;
      if (y > RING.y && y < RING.z && (!hits || t < near)) dull = true;
    }
  #endif
  vec2 at;
  bool shown;
  vec3 colour = vec3(0.0);
  if ((gl_VertexID & 1) == 0) {
    shown = (hits || dull) && lands(from, way, at);
  } else {
    shown = hits && !dull;
    if (shown) {
      p += d * near;
      int part = id % 3;
      if (through(p, d, face, 1.516 + 0.004 * float(part), left)) {
        shown = lands(uStand[3].xyz + turn * p, turn * d, at);
        colour = left * (part == 0 ? vec3(1.55, 1.15, 0.3) : part == 1 ? vec3(0.95, 1.1, 0.8) : vec3(0.5, 0.75, 1.9)) * (1.0 - giveBack(max(-(turn * d).y, 0.0), 1.0 / WATER));
      } else shown = false;
    }
  }
  vec2 to = at - uThrownAt.xy;
  vec2 uv = vec2((dot(to, uThrownAt.zw) - uThrownSet.x) / uThrownSet.y, dot(to, vec2(-uThrownAt.w, uThrownAt.z)) / uThrownSet.z + 0.5);
  float wide = 5.0;
  // The light it carries, against what falls on as much level ground.
  float carries = 4.0 * uRect.y * uRect.z / float(side * side) / (uThrownSet.y * uThrownSet.z / (uMap.x * uMap.y) * uSunTo.y) / (wide * wide * 0.2618);
  vLight = (gl_VertexID & 1) == 0 ? vec4(0.0, 0.0, 0.0, carries) : vec4(colour * carries, 0.0);
  gl_Position = shown ? vec4(uv * 2.0 - 1.0, 0.0, 1.0) : vec4(9.0, 9.0, 9.0, 1.0);
  gl_PointSize = wide;
}
`
export const THROWN_FRAGMENT = /* glsl */ `
precision highp float;
in vec4 vLight;
out vec4 outColor;
void main() {
  vec2 to = gl_PointCoord * 2.0 - 1.0;
  float r = max(1.0 - dot(to, to), 0.0);
  outColor = vLight * r * r;
}
`
