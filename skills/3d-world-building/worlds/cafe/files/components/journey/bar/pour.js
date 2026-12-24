// The pour, and the cup it falls into: two streams that twist as they fall, coffee rising in a
// glass, the crema closing over it in stripes, steam in the sun. All of it is worked out on the
// graphics card from two numbers: how full the cup is and how hard it runs.
import * as THREE from "three"
import { GROUP } from "./machine"
import { SEEN_HEAD, SUNLIT_GLSL, seenUniforms } from "./reflect"

// The glass, in metres from its own foot.
export const CUP = { high: 0.062, foot: 0.0226, lip: 0.0306, floor: 0.0088 }

const n1 = (value) => value.toFixed(5)
const SHARED = /* glsl */ `
  uniform float uLevel;
  uniform float uSeconds;
  uniform vec3 uSun;
  uniform vec3 uSunColour;
  uniform vec3 uDay;
  float wide(float y) { return mix(${n1(CUP.foot)}, ${n1(CUP.lip)}, pow(clamp(y / ${n1(CUP.high)}, 0.0, 1.0), 1.12)); }
`
const NOISE = /* glsl */ `
  uvec2 pcg(uvec2 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * 1664525u; v.y += v.x * 1664525u;
    v ^= v >> 16u;
    v.x += v.y * 1664525u; v.y += v.x * 1664525u;
    v ^= v >> 16u;
    return v;
  }
  vec2 hash(vec2 cell) { return vec2(pcg(uvec2(ivec2(cell) + 32768))) / 4294967295.0; }
  float vn(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(hash(i).x, hash(i + vec2(1, 0)).x, f.x), mix(hash(i + vec2(0, 1)).x, hash(i + vec2(1, 1)).x, f.x), f.y);
  }
  float fbm(vec2 p) {
    float sum = 0.5 * vn(p);
    p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + 11.7;
    sum += 0.25 * vn(p);
    p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.01 + 5.3;
    sum += 0.125 * vn(p);
    p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.02 + 3.1;
    return (sum + 0.0625 * vn(p)) / 0.9375;
  }
`
const OUT = /* glsl */ `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
`
// Light on something here: the room's, from all round, and the sun's.
const LIGHT = /* glsl */ `
  vec3 roomLight(vec3 at, vec3 n) { return seenRoom(at, n, 1.0) * 1.25 + uDay * 0.05; }
`

const PLACED = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vOwn;
`
const plainVertex = /* glsl */ `
  ${PLACED}
  void main() {
    vOwn = position;
    vec4 at = modelMatrix * vec4(position, 1.0);
    vAt = at.xyz;
    vFacing = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`

// Its foot, a finger of solid glass: the room upside down, the coffee's own brown from above, and
// the sun it gathers on the side away from the window.
const FOOT = /* glsl */ `
  ${PLACED}
  ${SHARED}
  ${SEEN_HEAD}
  ${SUNLIT_GLSL}
  void main() {
    vec3 way = normalize(vAt - cameraPosition);
    vec3 n = normalize(vFacing);
    float c = clamp(dot(-way, n), 0.0, 1.0);
    vec3 bent = refract(way, n, 0.66);
    vec3 through = seenRoom(vAt, normalize(vec3(bent.x, -bent.y * 2.2 + 0.1, bent.z)), 0.10);
    float up = vOwn.y / ${n1(CUP.floor)};
    vec3 colour = mix(through * vec3(0.62, 0.72, 0.66), vec3(0.030, 0.010, 0.003), 0.25 + 0.72 * smoothstep(0.30, 0.95, up));
    // (A bright line where the floor of the cup bends the light, and the sun drawn together.)
    float away = max(dot(n, normalize(vec3(-uSun.x, 0.0, -uSun.z))), 0.0);
    colour += uSunColour * sunThrough(vAt + vec3(0.0, 0.03, 0.0), uSun) * vec3(1.0, 0.72, 0.42) * (0.10 * pow(away, 3.0) * smoothstep(0.05, 0.3, up) * (1.0 - smoothstep(0.4, 0.75, up)));
    colour = mix(colour, seenRoom(vAt, reflect(way, n), 0.05), 0.05 + 0.6 * pow(1.0 - c, 5.0));
    colour *= mix(0.45, 1.0, smoothstep(0.0, 0.3, c));
    gl_FragColor = vec4(colour, 1.0);
    ${OUT}
  }
`
// How much of a point is its lip: two or three dots of the screen, however far off it is.
const LIP = /* glsl */ `
  float lipAt(float y) { return (1.0 - smoothstep(0.6, 1.0, (${n1(CUP.high)} - y) / max(0.0008, 2.5 * fwidth(y)))); }
`
// Its wall, near side and far: what it gives back, laid over what is behind it. Seen face on only
// what is bright shows in it; seen edge on it holds the light back; and its lip hides what is behind it.
const WALL = /* glsl */ `
  ${PLACED}
  ${SHARED}
  ${SEEN_HEAD}
  ${SUNLIT_GLSL}
  ${LIP}
  void main() {
    vec3 way = normalize(vAt - cameraPosition);
    vec3 n = normalize(vFacing);
    if (dot(way, n) > 0.0) n = -n;
    float c = clamp(dot(-way, n), 0.0, 1.0);
    float f = min(0.6, (0.04 + 0.96 * pow(1.0 - c, 5.0)) * 1.7);
    vec3 back = reflect(way, n);
    vec3 seen = min(seenRoom(vAt, back, 0.02), vec3(6.0));
    seen = mix(max(seen - 1.1, 0.0), seen, smoothstep(0.09, 0.3, f)) * f;
    float g = max(dot(back, uSun), 0.0);
    seen += uSunColour * (pow(g, 900.0) * 1.2 + pow(g, 60.0) * 0.02) * sunThrough(vAt, uSun);
    float edge = (1.0 - smoothstep(0.04, 0.34, c));
    vec4 wall = vec4(seen + vec3(0.012, 0.022, 0.016) * edge, clamp(f * smoothstep(0.06, 0.3, f) + 0.62 * edge, 0.0, 1.0));
    vec3 rim = min(seenRoom(vAt, back, 0.15), vec3(3.0)) * (0.16 + 0.6 * pow(1.0 - c, 2.0)) + vec3(0.024, 0.038, 0.030);
    gl_FragColor = mix(wall, vec4(rim, 1.0), 0.8 * lipAt(vOwn.y));
    ${OUT}
  }
`
// How far off the glass is, for the lens to rest on: only along its lip and where its wall is seen
// edge on, a hair outside it, so that what is seen through it stays as soft as it was.
const plainDepth = plainVertex.replace("vec4(position, 1.0)", "vec4(position + normal * 0.0001, 1.0)")
const NOTHING = /* glsl */ `
  ${PLACED}
  ${LIP}
  void main() {
    if (lipAt(vOwn.y) < 0.5 && abs(dot(normalize(vFacing), normalize(vAt - cameraPosition))) > 0.34) discard;
    gl_FragColor = vec4(0.0);
  }
`

// The coffee in it. Its mesh is one unit high and is drawn out to the level it has reached.
const coffeeVertex = /* glsl */ `
  ${PLACED}
  ${SHARED}
  void main() {
    float y = mix(${n1(CUP.floor - 0.0006)}, uLevel, position.y);
    float r = wide(y) - 0.0007;
    vec3 own = vec3(position.x * r, y, position.z * r);
    vOwn = vec3(uv.x * 6.2831853, y, 0.0);
    vec4 at = modelMatrix * vec4(own, 1.0);
    vAt = at.xyz;
    vFacing = mat3(modelMatrix) * normalize(vec3(position.x, -0.13, position.z));
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`
const COFFEE = /* glsl */ `
  ${PLACED}
  ${SHARED}
  uniform float uFlow;
  ${SEEN_HEAD}
  ${SUNLIT_GLSL}
  ${NOISE}
  ${LIGHT}
  void main() {
    vec3 way = normalize(vAt - cameraPosition);
    vec3 n = normalize(vFacing);
    float face = clamp(dot(n, -way), 0.0, 1.0);
    float a = vOwn.x, y = vOwn.y;
    vec2 round = vec2(cos(a), sin(a)) * 2.0;
    // Black where the eye goes through the whole of it, a dark amber where it goes through little.
    float thin = pow(1.0 - face, 2.6);
    float sun = sunThrough(vAt, uSun);
    float behind = pow(max(dot(way, uSun), 0.0), 2.0) + 0.25 * max(dot(n, uSun), 0.0);
    vec3 room = roomLight(vAt, n);
    vec3 colour = room * mix(vec3(0.0085, 0.0030, 0.0011), vec3(0.105, 0.030, 0.0055), thin);
    colour += uSunColour * sun * vec3(0.105, 0.030, 0.0045) * thin * (0.25 + behind);
    // Under the foam it is still parting from the coffee: a brown haze that hangs down in plumes
    // and sinks slowly.
    float foam = 0.0032 + 0.0050 * smoothstep(0.012, 0.045, uLevel);
    float wave = 0.0010 * (vn(round * 1.7 + uSeconds * 0.05) - 0.5) + 0.0007 * (vn(round * 5.0) - 0.5);
    float down = max(uLevel - foam - y, 0.0);
    float plume = vn(vec2(a * 3.6, y * 40.0 + uSeconds * 0.14) + 1.3 * fbm(round * 1.8 + y * 50.0)) * 0.7 + 0.3 * vn(vec2(a * 9.0, y * 70.0 + uSeconds * 0.2));
    float haze = exp(-down * mix(330.0, 80.0, smoothstep(0.15, 0.85, plume))) * (0.55 + 0.45 * uFlow);
    vec3 light = room + uSunColour * sun * (max(dot(n, uSun), 0.0) * 0.8 + 0.12) * 0.318;
    colour = mix(colour, light * vec3(0.120, 0.050, 0.0150), 0.85 * haze);
    // The foam against the glass: paler to its top, fine bubbles all through it, a few large.
    float in1 = smoothstep(-0.0008, 0.0008, y + wave - (uLevel - foam));
    vec3 cream = mix(vec3(0.128, 0.060, 0.0205), vec3(0.288, 0.166, 0.071), smoothstep(-foam, -foam * 0.1, y - uLevel));
    float grain = vn(vec2(a * 46.0, y * 1700.0)) * 0.55 + vn(vec2(a * 95.0, y * 3400.0)) * 0.45;
    vec2 cell = vec2(a * 34.0, y * 1250.0);
    vec2 own = hash(floor(cell));
    float bubble = step(0.72, own.x) * (1.0 - smoothstep(0.30, 0.42, length(fract(cell) - 0.5))) * smoothstep(0.10, 0.34, length(fract(cell) - 0.5));
    colour = mix(colour, light * cream * (0.72 + 0.56 * grain) * (1.0 - 0.45 * bubble), in1);
    gl_FragColor = vec4(colour, 1.0);
    ${OUT}
  }
`

// The crema from above: hazelnut foam, drawn into darker stripes by the way it is pushed.
const cremaVertex = /* glsl */ `
  ${PLACED}
  ${SHARED}
  void main() {
    float r = wide(uLevel) - 0.0007;
    vOwn = vec3(position.xz, r);
    float out1 = length(position.xz);
    // It climbs the glass a little where it meets it.
    vec3 own = vec3(position.x * r, uLevel - 0.0012 + 0.0012 * pow(out1, 9.0), position.z * r);
    vec4 at = modelMatrix * vec4(own, 1.0);
    vAt = at.xyz;
    vFacing = vec3(0.0, 1.0, 0.0);
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`
const CREMA = /* glsl */ `
  ${PLACED}
  ${SHARED}
  uniform float uFlow;
  uniform float uPushed;
  uniform vec2 uFall;
  ${SEEN_HEAD}
  ${SUNLIT_GLSL}
  ${NOISE}
  ${LIGHT}
  // How high the foam stands here (x), and how dark it is (y). It is carried out in rings from
  // under each stream and drawn into stripes along them, as a tiger's are.
  vec2 foam(vec2 p) {
    vec2 bend = vec2(fbm(p * 1.9 + 3.1), fbm(p * 1.9 + 9.7)) - 0.5;
    vec2 q = p + bend * 0.62;
    float one = length(q - uFall), two = length(q + uFall);
    float k = clamp(0.5 + 0.5 * (two - one) / 0.35, 0.0, 1.0);
    float out1 = mix(mix(two, one, k) - 0.35 * k * (1.0 - k), length(q), 0.35) - uPushed;
    float turn = atan(q.y, q.x);
    vec2 round = vec2(cos(turn), sin(turn));
    float stripe = fbm(vec2(out1 * 7.5, 0.0) + round * 1.15 + bend * 2.0);
    float fine = fbm(vec2(out1 * 27.0, 4.0) + round * 2.2 + bend * 6.0);
    float line = fbm(vec2(out1 * 46.0, 9.0) + round * 3.1 + bend * 11.0);
    float mottle = fbm(p * 4.2 + bend * 3.0 - uPushed * 0.6);
    // Broad bands, thin lines drawn along them, and pools where the foam has parted.
    float dark = 0.75 * smoothstep(0.44, 0.60, stripe) * (0.35 + 0.9 * mottle) + 0.62 * smoothstep(0.50, 0.62, fine) * smoothstep(0.28, 0.55, stripe) + 0.40 * smoothstep(0.52, 0.64, line);
    return vec2(0.35 * mottle + 0.2 * fine - 0.16 * dark, dark);
  }
  void main() {
    vec2 p = vOwn.xy;
    vec2 here = foam(p);
    float e = 0.012;
    vec2 slope = vec2(foam(p + vec2(e, 0.0)).x, foam(p + vec2(0.0, e)).x) - here.x;
    // Bubbles: fine all over, larger against the glass and where it falls.
    float rim = smoothstep(0.78, 0.99, length(p));
    float near1 = min(length(p - uFall), length(p + uFall));
    float struck = uFlow * (1.0 - smoothstep(0.05, 0.30, near1));
    vec2 bubbled = vec2(0.0);
    float glint = 0.0;
    for (int size = 0; size < 2; size++) {
      float many = size == 0 ? 26.0 : 60.0;
      vec2 cell = floor(p * many), f = fract(p * many);
      for (int k = 0; k < 9; k++) {
        vec2 by = vec2(k % 3, k / 3) - 1.0;
        vec2 h = hash(cell + by + float(size) * 91.0);
        float r = 0.16 + 0.30 * h.y;
        vec2 d = f - by - 0.25 - 0.5 * h;
        float wanted = size == 0 ? 0.10 + 0.75 * max(rim, struck) : 0.55;
        float on = step(hash(cell + by + 47.0).x, wanted);
        float in1 = on * (1.0 - smoothstep(r - 0.09, r, length(d)));
        bubbled += d / max(r, 0.05) * in1 * (size == 0 ? 0.55 : 0.28);
        glint += in1 * smoothstep(0.55, 1.0, length(d) / r) * (size == 0 ? 0.35 : 0.14);
      }
    }
    vec3 n = normalize(vec3(-slope.x * 2.6 + bubbled.x, 1.0, -slope.y * 2.6 + bubbled.y));
    n = normalize(mat3(modelMatrixOf) * n);
    vec3 gold = vec3(0.330, 0.192, 0.082), hazel = vec3(0.205, 0.103, 0.039), brown = vec3(0.058, 0.022, 0.0075);
    vec3 foamed = mix(mix(gold, hazel, smoothstep(0.20, 0.36, here.x)), brown, clamp(here.y, 0.0, 1.0));
    foamed = mix(foamed, gold * 1.22, clamp(glint * 0.7 + struck * 0.45 + rim * 0.12, 0.0, 1.0));
    foamed *= 1.0 - 0.45 * smoothstep(0.965, 1.0, length(p));
    vec3 way = normalize(vAt - cameraPosition);
    float sun = sunThrough(vAt, uSun);
    vec3 light = roomLight(vAt, n) + uSunColour * sun * max(dot(n, uSun), 0.0) * 0.318;
    // Light goes some way into foam and comes out warmer.
    light += uSunColour * sun * 0.035 * vec3(1.0, 0.66, 0.36);
    float c = clamp(dot(-way, n), 0.0, 1.0);
    float f = 0.03 + 0.6 * pow(1.0 - c, 5.0);
    vec3 back = reflect(way, n);
    vec3 colour = foamed * light + seenRoom(vAt, vec3(back.x, abs(back.y), back.z), 0.32) * f;
    colour += uSunColour * sun * pow(max(dot(back, uSun), 0.0), 70.0) * 0.06;
    gl_FragColor = vec4(colour, 1.0);
    ${OUT}
  }
`

// The streams: a tube one unit long, set down between the spout and what it falls on.
const streamVertex = /* glsl */ `
  ${PLACED}
  ${SHARED}
  uniform float uFrom;
  uniform vec2 uRun;
  uniform vec2 uFall;
  varying float vDown;
  void main() {
    // One mesh holds both: z is which.
    float side = position.z;
    float a = position.x * 6.2831853;
    float v = clamp(position.y, uRun.x, uRun.y);
    float land = uLevel - 0.0006;
    float y = mix(uFrom, land, v * v * 0.35 + v * 0.65);
    vec2 middle = mix(vec2(${n1(GROUP.apart)}, 0.0) * side, uFall * wide(uLevel) * side, smoothstep(0.0, 1.0, v) * 0.75 + 0.25 * v);
    float t = uSeconds;
    middle += vec2(sin(v * 5.0 - t * 2.1 + side), cos(v * 4.3 - t * 1.7 + side * 2.0)) * 0.00055 * v;
    // Thinner as it gathers speed; two strands wound about each other; a foot where it lands.
    float r = mix(0.00165, 0.00062, pow(v, 0.55)) * (1.0 + 0.07 * sin(v * 31.0 - t * 9.0 + side)) + 0.0009 * pow(v, 60.0) + 0.0021 * exp(-v * 30.0);
    float wound = a * 2.0 + side * (v * 23.0 - t * 4.4);
    float deep = 0.30 * smoothstep(0.03, 0.3, v);
    float ends = smoothstep(0.0, 0.012, v - uRun.x) * smoothstep(0.0, 0.03, uRun.y - v + 0.03 * step(0.999, uRun.y));
    float own = r * (1.0 + deep * cos(wound)) * mix(0.25, 1.0, ends) * step(uRun.x + 0.001, uRun.y);
    vec3 outward = vec3(sin(a), 0.0, cos(a));
    vec3 across = vec3(cos(a), 0.0, -sin(a));
    vec3 at1 = vec3(middle.x, y, middle.y) + outward * own;
    vec3 n = normalize(outward + across * (2.0 * deep * sin(wound)) / (1.0 + deep * cos(wound)));
    vOwn = vec3(wound, v, side);
    vDown = uFrom - y;
    vec4 at = modelMatrix * vec4(at1, 1.0);
    vAt = at.xyz;
    vFacing = mat3(modelMatrix) * n;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`
const STREAM = /* glsl */ `
  ${PLACED}
  ${SHARED}
  varying float vDown;
  ${SEEN_HEAD}
  ${SUNLIT_GLSL}
  ${NOISE}
  ${LIGHT}
  void main() {
    vec3 way = normalize(vAt - cameraPosition);
    vec3 n = normalize(vFacing);
    float face = clamp(dot(n, -way), 0.0, 1.0);
    float sun = sunThrough(vAt, uSun);
    vec3 room = roomLight(vAt, n);
    // As deep as a stream is thick: near black through its middle, amber at its edge, where what is
    // behind it shows.
    float thin = pow(1.0 - face, 1.5);
    vec3 body = mix(vec3(0.020, 0.0066, 0.0018), vec3(0.170, 0.060, 0.0130), thin);
    // Crema comes down in it, in long pale threads along the winding, more of it the lower.
    float thread = vn(vec2(vOwn.x * 0.8 + vOwn.z * 5.0, vDown * 42.0 - uSeconds * 3.6)) * 0.7 + vn(vec2(vOwn.x * 1.5, vDown * 105.0 - uSeconds * 8.0)) * 0.3;
    body = mix(body, vec3(0.255, 0.128, 0.044), smoothstep(0.50, 0.78, thread) * (0.15 + 0.50 * smoothstep(0.0, 0.09, vDown)));
    float through = pow(max(dot(way, uSun), 0.0), 3.0) * 0.9 + 0.35;
    vec3 colour = body * (room * 1.15 + uSunColour * sun * 0.318 * (max(dot(n, uSun), 0.0) + through * thin));
    float cover = 1.0 - 0.62 * smoothstep(0.35, 1.0, 1.0 - face);
    vec3 back = reflect(way, n);
    float f = 0.07 + 0.30 * pow(1.0 - face, 4.0);
    vec3 shine = min(seenRoom(vAt, back, 0.05), vec3(2.5)) * f;
    shine += uSunColour * sun * pow(max(dot(back, uSun), 0.0), 220.0) * 0.25;
    gl_FragColor = vec4(colour * cover + shine, cover);
    ${OUT}
  }
`

// Steam: a sheet that stands over the cup and turns to the eye, thin threads of it curling as they
// go up, lit by the sun and seen only against what is dark. The lens would melt it into the wall
// behind, which is out of focus and it is not: so where there is a lens it is drawn over the
// finished picture (LATE), and hides itself behind whatever stands nearer.
const steamVertex = /* glsl */ `
  uniform float uLevel;
  uniform vec2 uSheet;
  varying vec2 vOn;
  varying vec3 vAt;
  varying float vDeep;
  void main() {
    vOn = position.xy;
    vec3 foot = (modelMatrix * vec4(0.0, uLevel - 0.002, 0.0, 1.0)).xyz;
    vec3 to = cameraPosition - foot;
    vec3 side = normalize(vec3(to.z, 0.0, -to.x));
    // (Behind what falls, so that it is never drawn over it.)
    foot -= normalize(vec3(to.x, 0.0, to.z)) * 0.012;
    vAt = foot + side * position.x * uSheet.x + vec3(0.0, position.y * uSheet.y, 0.0);
    vec4 seen = viewMatrix * vec4(vAt, 1.0);
    vDeep = -seen.z;
    gl_Position = projectionMatrix * seen;
  }
`
const STEAM = /* glsl */ `
  uniform float uSeconds;
  uniform float uSteam;
  uniform float uLean;
  uniform vec3 uSun;
  uniform vec3 uSunColour;
  uniform vec3 uDay;
  #ifdef LATE
    uniform sampler2D uBehind;
    uniform vec2 uNearFar;
  #endif
  varying vec2 vOn;
  varying vec3 vAt;
  varying float vDeep;
  ${SUNLIT_GLSL}
  ${NOISE}
  // One ribbon, a sheet so thin that only its fold shows: a line there, fading off across it. It
  // leaves the cup broad, draws together, is bent this way and that, wider the higher, and tears.
  float ribbon(vec2 p, float foot, float seed, float t, float hand) {
    float y = p.y;
    float bend = uLean * y + 0.20 * y * y + (vn(vec2(y * 1.9 - t * 0.21, seed)) - 0.5) * 0.80 * y + (vn(vec2(y * 5.6 - t * 0.66, seed + 3.3)) - 0.5) * 0.34 * y;
    float wide1 = 0.045 + 0.050 * exp(-y * 9.0) + 0.24 * pow(y, 1.15);
    float d = hand * (p.x - foot * (1.0 - 0.8 * min(1.0, y * 1.7)) - bend) / wide1;
    float fold = smoothstep(-0.30, 0.02, d) * (0.55 * exp(-max(d, 0.0) * 6.0) + 0.45 * exp(-max(d, 0.0) * 1.5));
    float silk = 0.25 + 1.1 * vn(vec2(d * 2.6 + seed, y * 1.5 - t * 0.33));
    float rent = smoothstep(0.16 + 0.30 * y, 0.60 + 0.24 * y, vn(vec2(y * 3.0 - t * 0.44 + 0.4 * d, seed + 7.0)));
    return fold * silk * rent * sqrt(0.045 / wide1);
  }
  void main() {
    // (At the sheet's own edge a point may be asked for a hair outside it, and a power of less than
    // nothing is no number: it would shine as a white line.)
    vec2 on = clamp(vOn, vec2(-0.5, 0.0), vec2(0.5, 1.0));
    vec2 p = vec2(on.x * 1.6, on.y);
    float thick = ribbon(p, -0.10, 1.7, uSeconds, 1.0) + 0.9 * ribbon(p, 0.11, 6.1, uSeconds * 0.93 + 3.0, -1.0) + 0.6 * ribbon(p, 0.02, 11.9, uSeconds * 1.06 + 8.0, 1.0);
    thick *= smoothstep(0.0, 0.18, on.y) * pow(1.0 - on.y, 1.3) * (1.0 - smoothstep(0.38, 0.5, abs(on.x)));
    float sun = sunThrough(vAt, uSun);
    float a = 1.0 - exp(-thick * uSteam * 6.0);
    #ifdef LATE
      float z = texture2D(uBehind, gl_FragCoord.xy / vec2(textureSize(uBehind, 0))).x;
      a *= smoothstep(0.0, 0.006, uNearFar.x * uNearFar.y / (uNearFar.y - z * (uNearFar.y - uNearFar.x)) - vDeep);
      // (A quarter of white is as much as it ever is. The picture is finished: this is its colour as
      // the screen has it, and nothing more is done to it.)
      gl_FragColor = vec4(mix(vec3(0.78, 0.82, 0.78), vec3(1.0, 0.96, 0.87), sun), 1.0) * a * 0.25;
      return;
    #else
      vec3 light = uSunColour * (0.004 + 0.006 * sun) + uDay * 0.012;
      gl_FragColor = vec4(light * a, a * 0.2);
    #endif
    ${OUT}
  }
`

const disc = () => {
  const [ROUNDS, SIDES] = [10, 56]
  const points = [0, 0, 0]
  const index = []
  for (let round = 1; round <= ROUNDS; round++) for (let side = 0; side < SIDES; side++) {
    const a = (side / SIDES) * Math.PI * 2
    const r = Math.sqrt(round / ROUNDS)
    points.push(Math.sin(a) * r, 0, Math.cos(a) * r)
  }
  const at = (round, side) => (round ? 1 + (round - 1) * SIDES + (side % SIDES) : 0)
  for (let round = 0; round < ROUNDS; round++) for (let side = 0; side < SIDES; side++) index.push(at(round, side), at(round + 1, side), at(round + 1, side + 1), ...(round ? [at(round, side), at(round + 1, side + 1), at(round, side + 1)] : []))
  const built = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  return built.setIndex(index)
}
const tubes = () => {
  const [SIDES, STEPS] = [14, 110]
  const points = []
  const index = []
  for (const which of [-1, 1]) {
    const from = points.length / 3
    for (let step = 0; step <= STEPS; step++) for (let side = 0; side <= SIDES; side++) points.push(side / SIDES, step / STEPS, which)
    for (let step = 0; step < STEPS; step++) for (let side = 0; side < SIDES; side++) {
      const a = from + step * (SIDES + 1) + side
      index.push(a, a + SIDES + 1, a + 1, a + 1, a + SIDES + 1, a + SIDES + 2)
    }
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points, 3)).setIndex(index)
}
const turned = (profile, sides = 72) => new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), sides)
const wide = (y) => CUP.foot + (CUP.lip - CUP.foot) * (y / CUP.high) ** 1.12

let shapes = null
const shapesOnce = () => (shapes ??= {
  wall: turned(Array.from({ length: 13 }, (_, step) => CUP.floor + ((CUP.high - 0.0012 - CUP.floor) * step) / 12).map((y) => [wide(y), y])),
  foot: turned([[0.0001, 0], [0.0196, 0], [0.0214, 0.0006], [0.0224, 0.0022], [wide(0.005), 0.005], [wide(CUP.floor), CUP.floor], [wide(CUP.floor) - 0.002, CUP.floor]]),
  near: turned([[0.0214, 0.0006], [0.0224, 0.0022], ...Array.from({ length: 12 }, (_, step) => 0.005 + ((CUP.high - 0.0062) * step) / 11).map((y) => [wide(y), y]), [CUP.lip + 0.0002, CUP.high - 0.0004], [CUP.lip - 0.0002, CUP.high + 0.0003], [CUP.lip - 0.0009, CUP.high + 0.0005], [CUP.lip - 0.0016, CUP.high + 0.0001], [CUP.lip - 0.0019, CUP.high - 0.0009]]),
  solid: turned([[0.0001, 0.0005], [0.0205, 0.0005], [wide(0.045), 0.045], [0.0001, 0.045]], 28),
  body: new THREE.CylinderGeometry(1, 1, 1, 72, 24, true).translate(0, 0.5, 0),
  top: disc(),
  streams: tubes(),
  sheet: new THREE.PlaneGeometry(1, 1, 1, 1).translate(0, 0.5, 0),
})

// What the sun does on its way through a full cup, for whatever that stands on (a material made with
// inWorld): each point looks back along the light to where it passed the cup. The coffee stops it,
// all but an amber edge; the clear glass over it lets it by and lays it down in bright lines; and a
// little of it comes gathered through the foot.
export function throughCup(material, at, sun) {
  const { onBeforeCompile: before, customProgramCacheKey: key } = material
  const flat = Math.hypot(sun.x, sun.z)
  const chunk = /* glsl */ `
  vec3 cupLight(vec3 at) {
    vec3 q = at - vec3(${at.map(n1).join(", ")});
    vec2 sun = vec2(${n1(sun.x / flat)}, ${n1(sun.z / flat)});
    float off = -dot(q.xz, sun), s = abs(q.x * sun.y - q.z * sun.x);
    float h = q.y + off * ${n1(sun.y / flat)};
    if (s > 0.05 || off < 0.0 || h > 0.08) return vec3(1.0);
    float soft = 0.0006 + off * 0.0075;
    float x = s / mix(${n1(CUP.foot)}, ${n1(CUP.lip)}, clamp(h / ${n1(CUP.high)}, 0.0, 1.0));
    float r = s / max(x, 1e-4);
    float inside = (1.0 - smoothstep(-soft, soft, s - r)) * smoothstep(-soft, soft, h) * (1.0 - smoothstep(-soft, soft, h - ${n1(CUP.high)}));
    float full = (1.0 - smoothstep(-soft, soft, h - 0.0485));
    vec3 coffee = exp(-sqrt(max(0.0, 1.0 - x * x)) * vec3(5.5, 12.0, 28.0));
    coffee += vec3(1.0, 0.60, 0.24) * 1.0 * exp(-pow(s / (0.0026 + 0.07 * off), 2.0) - max(off - 0.024, 0.0) / 0.030);
    vec3 clear = vec3(0.90, 0.95, 0.92) * (1.0 - 0.62 * smoothstep(0.80, 0.97, x)) + 0.55 * exp(-pow((x - 0.70) / 0.09, 2.0));
    clear += 0.7 * exp(-pow((h - ${n1(CUP.high - 0.0016)}) / (0.0007 + soft), 2.0));
    vec3 seen = mix(clear, coffee * (1.0 - smoothstep(-soft, soft, h - 0.041)), full);
    return mix(vec3(1.0 + 0.22 * exp(-pow((s - r - 0.0022) / (0.0012 + soft), 2.0)) * smoothstep(0.0, 0.01, h)), seen, inside);
  }
`
  material.onBeforeCompile = (shader, gl) => {
    before.call(material, shader, gl)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${chunk}`)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse *= cupLight(journeyAt);")
  }
  material.customProgramCacheKey = () => `${key.call(material)}-cup`
  return material
}

// A cup, with what falls into it if `pours`. `light` is { sun, sunColour, day } as Bar.js has them.
// The steam stands in a `sheet` so wide and high and leans that much to the right as it is seen.
export function cup(light, { pours = false, served = false, seconds, sheet = [0.2, 0.25], lean = 0.8 }) {
  const parts = shapesOnce()
  const uniforms = {
    ...seenUniforms(),
    uLevel: { value: 0.045 }, uFlow: { value: 0 }, uPushed: { value: 0.2 }, uSteam: { value: 0.5 }, uLean: { value: lean }, uSeconds: seconds, uFall: { value: new THREE.Vector2(0.30, 0.02) },
    uFrom: { value: GROUP.spout - GROUP.grille }, uRun: { value: new THREE.Vector2(0, 1) }, uSheet: { value: new THREE.Vector2(...sheet) },
    uSun: { value: light.sun }, uSunColour: { value: light.sunColour }, uDay: { value: light.day },
  }
  const paint = (vertexShader, fragmentShader, more = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...more })
  const group = new THREE.Group()
  const add = (geometry, material, order = 0) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.renderOrder = order
    mesh.frustumCulled = false
    group.add(mesh)
    return mesh
  }
  const skin = { transparent: true, premultipliedAlpha: true, depthWrite: false }
  add(parts.wall, paint(plainVertex, WALL, { ...skin, side: THREE.BackSide }), 1)
  add(parts.foot, paint(plainVertex, FOOT))
  add(parts.body, paint(coffeeVertex, COFFEE))
  // What casts its shadow: the glass as it is when full. It is never seen itself. (On the table
  // the marble works the shadow out for itself: throughCup.)
  add(parts.solid, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })).castShadow = !served
  add(parts.top, paint(cremaVertex, CREMA.replace("mat3(modelMatrixOf)", "mat3(uOwn)"), {}))
  if (pours) add(parts.streams, paint(streamVertex, STREAM, { ...skin, depthWrite: true }), 2)
  add(parts.near, paint(plainVertex, WALL, skin), 3)
  add(parts.near, paint(plainDepth, NOTHING, { transparent: true, colorWrite: false, side: THREE.DoubleSide }), 5)
  const veil = { ...skin, side: THREE.DoubleSide }
  const steam = add(parts.sheet, paint(steamVertex, STEAM, veil), 4)
  const late = add(parts.sheet, paint(steamVertex, STEAM, { ...veil, defines: { LATE: "" }, depthTest: false }), 4)
  Object.assign(uniforms, { uBehind: { value: null }, uNearFar: { value: new THREE.Vector2() } })
  late.visible = false
  // (A fragment has no matrix of its own: the crema is told which way the cup is turned.)
  uniforms.uOwn = { value: new THREE.Matrix4() }
  for (const { material } of group.children) if (material.fragmentShader?.includes("uOwn")) material.fragmentShader = `uniform mat4 uOwn;\n${material.fragmentShader}`
  return {
    group,
    uniforms,
    late, // for the stage to build ahead
    settle(depth) {
      uniforms.uOwn.value.copy(group.matrixWorld)
      steam.visible = !depth
    },
    // The steam, over the finished picture: `depth` is how far off everything in it is.
    over(gl, camera, depth) {
      if (!group.visible || !uniforms.uSteam.value) return
      uniforms.uBehind.value = depth
      uniforms.uNearFar.value.set(camera.near, camera.far)
      late.visible = true
      gl.render(late, camera)
      late.visible = false
    },
    dispose: () => group.children.forEach(({ material }) => material.dispose()),
  }
}
export const dropShapes = () => {
  if (shapes) Object.values(shapes).forEach((shape) => shape.dispose())
  shapes = null
}
