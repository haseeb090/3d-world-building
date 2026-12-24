// The steps a picture is taken through (Picture.js says what each is for), as the graphics card is
// told them. Each reads the picture so far and draws the next over the whole of it.
export const VERTEX = /* glsl */ `
precision highp float;
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const HEAD = /* glsl */ `
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 outColor;
`
const PLACE = /* glsl */ `
uniform highp sampler2D uDepth;
uniform mat4 uBack;
// (The middle of a point at half the size lies on the corner of four at the full one, and which of
// them a card reads there is chance: so one is chosen, and its own middle is where it is taken to be.)
vec3 place(vec2 uv) {
  vec2 size = vec2(textureSize(uDepth, 0));
  vec2 one = floor(uv * size + 0.25);
  float deep = texelFetch(uDepth, ivec2(clamp(one, vec2(0.0), size - 1.0)), 0).r;
  vec4 p = uBack * vec4(vec3((one + 0.5) / size, deep) * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}
// Sixteen different starts in every square of four by four, the same ones in every picture: the
// smoothing after it covers one such square, so nothing of the pattern is left, and nothing moves.
float start() {
  ivec2 c = ivec2(gl_FragCoord.xy) & 3;
  int one = (c.x ^ c.y) & 3;
  return (float((one & 1) * 8 + (c.y & 1) * 4 + (one >> 1) * 2 + (c.y >> 1)) + 0.5) / 16.0;
}
`

// The small corners. Every point looks about it across the picture, and is darker for what rises
// over the plane it lies in, close by.
export const CORNERS = /* glsl */ `
${HEAD}
${PLACE}
uniform vec2 uTexel;
uniform float uReach;
uniform vec2 uLook;
void main() {
  if (textureLod(uDepth, vUv, 0.0).r >= 0.999999) { outColor = vec4(1.0); return; }
  vec3 at = place(vUv);
  vec3 left = at - place(vUv - vec2(uTexel.x, 0.0)), right = place(vUv + vec2(uTexel.x, 0.0)) - at;
  vec3 down = at - place(vUv - vec2(0.0, uTexel.y)), up = place(vUv + vec2(0.0, uTexel.y)) - at;
  vec3 facing = normalize(cross(abs(left.z) < abs(right.z) ? left : right, abs(down.z) < abs(up.z) ? down : up));
  vec2 wide = uReach * uLook * 0.5 / max(-at.z, 0.01);
  // Held to a part of the picture close to, and let go of where it is finer than a pixel.
  float held = min(1.0, 0.16 / max(wide.y, 0.00001));
  float reach = uReach * held;
  wide *= held;
  float seen = smoothstep(1.0, 4.0, wide.y / uTexel.y);
  float from = start();
  float shut = 0.0;
  for (int i = 0; i < 6; i++) {
    float turn = (float(i) + from) * 1.0471976;
    vec2 way = vec2(cos(turn), sin(turn));
    for (int j = 0; j < 4; j++) {
      float out1 = (float(j) + 0.35 + 0.6 * fract(from * 7.0 + float(i) * 0.38)) / 4.0;
      vec3 to = place(vUv + way * wide * out1 * out1) - at;
      float far = length(to);
      shut += max(dot(facing, to) / max(far, 0.0001) - 0.12, 0.0) * max(0.0, 1.0 - far * far / (reach * reach));
    }
  }
  outColor = vec4(1.0 - min(1.0, shut / 24.0 * 3.4) * seen);
}
`

// A square of four by four made even, one way and then the other, without crossing an edge.
export const SMOOTH = /* glsl */ `
${HEAD}
uniform sampler2D uMap;
uniform highp sampler2D uDepth;
uniform vec2 uTexel;
uniform vec2 uWay;
uniform vec2 uNearFar;
float along(vec2 at) { return uNearFar.x * uNearFar.y / (uNearFar.y - textureLod(uDepth, at, 0.0).r * (uNearFar.y - uNearFar.x)); }
void main() {
  float here = along(vUv);
  vec4 sum = texture(uMap, vUv);
  float weigh = 1.0;
  for (int i = -2; i <= 2; i++) {
    if (i == 0) continue;
    vec2 at = vUv + uWay * uTexel * float(i);
    float k = (abs(i) == 2 ? 0.5 : 1.0) * (1.0 - smoothstep(0.01, 0.05, abs(along(at) - here) / here));
    sum += texture(uMap, at) * k;
    weigh += k;
  }
  outColor = sum / weigh;
}
`

// The sun in the air: how much of the line from the eye to what is seen lies in its light, by the
// shadows already worked out. (Its steps are written out: see installShadows in style.js.)
export const SHAFTS = /* glsl */ `
${HEAD}
${PLACE}
uniform highp sampler2DShadow uShadow;
uniform mat4 uShadowMatrix;
uniform mat4 uEye;
uniform vec3 uFrom;
uniform vec3 uSunWay;
uniform vec3 uSunColour;
uniform float uThick;
uniform float uFar;
uniform float uSeconds;
float lit(vec3 at) {
  vec4 seen = uShadowMatrix * vec4(at, 1.0);
  vec3 p = seen.xyz / seen.w;
  float open = texture(uShadow, vec3(p.xy, p.z - 0.0005));
  vec2 edge = min(p.xy, 1.0 - p.xy);
  if (min(edge.x, edge.y) <= 0.0 || p.z >= 1.0) open = 1.0;
  // Slow drifts in it: thicker here than there.
  return open * (0.8 + 0.2 * sin(at.x * 0.9 + at.y * 1.3 + uSeconds * 0.17) * sin(at.z * 1.1 - at.y * 0.7 + uSeconds * 0.11));
}
void main() {
  vec3 to = (uEye * vec4(place(vUv), 1.0)).xyz - uFrom;
  float far = length(to);
  vec3 way = to / far;
  far = min(far, uFar);
  float pace = far / 28.0;
  float along = pace * start();
  float sum = 0.0;
  ${"sum += lit(uFrom + way * along); along += pace;\n  ".repeat(28)}
  // Brightest looking toward the sun.
  float toward = max(dot(way, uSunWay), 0.0);
  // A share of its light, the same in a room and in a valley.
  outColor = vec4(uSunColour * (sum / 28.0) * (1.0 - exp(-2.2 * far / uFar)) * uThick * 0.3 * (0.12 + 0.9 * pow(toward, 9.0) + 0.3 * toward * toward), 1.0);
}
`

// The corners and the sun in the air, laid into the picture before a lens blurs it.
export const LAY = /* glsl */ `
${HEAD}
uniform sampler2D uColor;
uniform sampler2D uCorners;
uniform sampler2D uAir;
uniform vec2 uSet;
void main() {
  vec3 c = texture(uColor, vUv).rgb;
  // One point that is not a number would spread through every blur after this.
  if (!(c.r + c.g + c.b >= 0.0)) c = vec3(0.0);
  c = min(c, vec3(60.0));
  // What shines of itself has no dark corners.
  float bright = smoothstep(0.9, 2.2, max(c.r, max(c.g, c.b)));
  c *= mix(1.0, texture(uCorners, vUv).r, uSet.x * (1.0 - bright));
  if (uSet.y > 0.0) c += texture(uAir, vUv).rgb * uSet.y;
  outColor = vec4(c, 1.0);
}
`

// The lens, at half the size, where it costs little and leaves no gaps. First how far out of focus
// each point is goes in beside its colour: below 0 in front of what is sharp, above it behind.
export const SOFT = /* glsl */ `
${HEAD}
uniform sampler2D uColor;
uniform highp sampler2D uDepth;
uniform vec2 uTexel;
uniform vec2 uNearFar;
uniform float uFocus;
uniform float uMost; // px of blur at the most, here
float along(vec2 at) { return uNearFar.x * uNearFar.y / (uNearFar.y - textureLod(uDepth, at, 0.0).r * (uNearFar.y - uNearFar.x)); }
void main() {
  vec3 sum = vec3(0.0);
  float nearest = 1e9;
  for (int i = 0; i < 4; i++) {
    vec2 at = vUv + (vec2(i & 1, i >> 1) - 0.5) * uTexel;
    sum += min(textureLod(uColor, at, 0.0).rgb, vec3(26.0));
    nearest = min(nearest, along(at));
  }
  outColor = vec4(sum * 0.25, uMost * clamp((nearest - uFocus) / nearest * 1.4, -1.0, 1.0));
}
`
// Then each point takes in, in a spiral, the points round it whose own blur reaches it. A sharp
// thing in front of a soft wall keeps its edge (what lies behind may not spread over it further
// than its own blur), and a soft thing in front spreads over what is behind it. In light brighter
// than the screen, so a lamp out of focus is a bright disc and not a smear. (After Dennis
// Gustafsson's single-pass depth of field.)
export const LENS = /* glsl */ `
${HEAD}
uniform sampler2D uMap;
uniform vec2 uTexel;
uniform float uMost;
void main() {
  vec4 here = textureLod(uMap, vUv, 0.0);
  float own = abs(here.a);
  vec3 sum = here.rgb;
  float count = 1.0;
  float over = 0.0;
  float pace = max(0.7, uMost * uMost / 150.0);
  float radius = pace;
  float angle = 0.0;
  for (int i = 0; i < 84; i++) {
    if (radius >= uMost) break;
    vec4 there = textureLod(uMap, vUv + vec2(cos(angle), sin(angle)) * uTexel * radius, 0.0);
    float reach = abs(there.a);
    bool behind = there.a > here.a;
    if (behind) reach = min(reach, own * 2.0);
    float takes = smoothstep(radius - 0.6, radius + 0.6, reach);
    sum += mix(sum / count, there.rgb, takes);
    if (!behind) over += takes;
    count += 1.0;
    angle += 2.39996323;
    radius += pace / radius;
  }
  outColor = vec4(sum / count, min(1.0, over / count * 2.2));
}
`
// A small bright thing shows every point of that spiral, as a disc of dots. So the soft picture is
// evened out by as much as the points stand apart, among what is as soft: a sharp thing beside it
// gives it none of its colour.
export const EVEN = /* glsl */ `
${HEAD}
uniform sampler2D uMap;
uniform sampler2D uReach;
uniform vec2 uTexel;
uniform float uMost;
float wide(vec2 at, vec4 c) { return max(abs(textureLod(uReach, at, 0.0).a), c.a * uMost); }
void main() {
  vec4 here = textureLod(uMap, vUv, 0.0);
  float apart = 0.075 * uMost * min(1.0, wide(vUv, here) / (0.35 * uMost));
  vec4 sum = here * 9.0;
  float count = 9.0;
  if (apart > 0.25) for (int i = 0; i < 25; i++) {
    vec2 to = vec2(i % 5 - 2, i / 5 - 2);
    if (i == 12) continue;
    vec2 at = vUv + to * apart * uTexel;
    vec4 there = textureLod(uMap, at, 0.0);
    float share = (3.0 - abs(to.x)) * (3.0 - abs(to.y)) * min(1.0, wide(at, there) / (length(to) * apart + 0.5));
    sum += there * share;
    count += share;
  }
  outColor = sum / count;
}
`
// And the soft picture is laid over the sharp one where it belongs.
export const FOCUS = /* glsl */ `
${HEAD}
uniform sampler2D uColor;
uniform sampler2D uSoft;
uniform highp sampler2D uDepth;
uniform vec2 uNearFar;
uniform float uFocus;
uniform float uMost;
float blur(vec2 at) {
  float z = uNearFar.x * uNearFar.y / (uNearFar.y - textureLod(uDepth, at, 0.0).r * (uNearFar.y - uNearFar.x));
  return uMost * min(1.0, abs(z - uFocus) / z * 1.4);
}
void main() {
  // The edge of a sharp thing is part of it: taken for the blurred wall behind, it is cut in steps.
  vec2 x = vec2(1.0 / float(textureSize(uDepth, 0).x), 0.0), y = vec2(0.0, 1.0 / float(textureSize(uDepth, 0).y));
  float own = min(blur(vUv), min(min(blur(vUv + x), blur(vUv - x)), min(blur(vUv + y), blur(vUv - y))));
  vec4 soft = texture(uSoft, vUv);
  outColor = vec4(mix(texture(uColor, vUv).rgb, soft.rgb, max(smoothstep(0.4, 1.3, own), soft.a)), 1.0);
}
`

// What is brighter than the screen, halved again and again...
export const BLOOM_DOWN = /* glsl */ `
${HEAD}
uniform sampler2D uMap;
uniform vec2 uTexel;
uniform float uFirst;
uniform float uFrom;
vec3 take(vec2 to) {
  vec3 c = texture(uMap, vUv + to * uTexel).rgb;
  if (uFirst < 0.5) return c;
  if (!(c.r + c.g + c.b >= 0.0)) return vec3(0.0);
  c = min(c, vec3(40.0));
  float most = max(c.r, max(c.g, c.b));
  float over = most - uFrom;
  // Nothing begins at a line; and one very bright point counts for less, or it would sparkle.
  return c * smoothstep(0.0, uFrom * 0.8, over) * over / max(most, 0.0001) / (1.0 + most * 0.08);
}
void main() {
  vec3 near = take(vec2(-1, -1)) + take(vec2(1, -1)) + take(vec2(-1, 1)) + take(vec2(1, 1));
  vec3 cross1 = take(vec2(0, -2)) + take(vec2(-2, 0)) + take(vec2(2, 0)) + take(vec2(0, 2));
  vec3 far = take(vec2(-2, -2)) + take(vec2(2, -2)) + take(vec2(-2, 2)) + take(vec2(2, 2));
  outColor = vec4(near * 0.125 + take(vec2(0)) * 0.125 + cross1 * 0.0625 + far * 0.03125, 1.0);
}
`
// ...and laid back over itself, softly.
export const BLOOM_UP = /* glsl */ `
${HEAD}
uniform sampler2D uMap;
uniform vec2 uTexel;
uniform float uShare;
void main() {
  vec3 sum = texture(uMap, vUv).rgb * 4.0;
  sum += (texture(uMap, vUv + uTexel * vec2(-1, 0)).rgb + texture(uMap, vUv + uTexel * vec2(1, 0)).rgb + texture(uMap, vUv + uTexel * vec2(0, -1)).rgb + texture(uMap, vUv + uTexel * vec2(0, 1)).rgb) * 2.0;
  sum += texture(uMap, vUv + uTexel * vec2(-1, -1)).rgb + texture(uMap, vUv + uTexel * vec2(1, -1)).rgb + texture(uMap, vUv + uTexel * vec2(-1, 1)).rgb + texture(uMap, vUv + uTexel).rgb;
  outColor = vec4(sum / 16.0 * uShare, 1.0);
}
`

// From light to a colour a screen can show. Up to about three quarters of the way colours are
// left as they were chosen; past that they are eased toward white and never clipped (after the
// Khronos neutral tone mapper).
export const CURVE_GLSL = /* glsl */ `
vec3 journeyCurve(vec3 c) {
  c = max(c * uExposure, vec3(0.0));
  c = 0.18 * pow(c / 0.18 + 0.00001, vec3(uContrast));
  float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(grey), c, uColourful), vec3(0.0));
  c *= mix(uShadows, uLights, smoothstep(0.02, 0.62, grey));
  float peak = max(c.r, max(c.g, c.b));
  if (peak > 0.72) {
    float eased = 1.0 - 0.0784 / (peak - 0.44);
    // Brighter still, a colour goes to white by way of its lighter neighbour, as it does on film:
    // orange through gold, and not through salmon.
    float white = 1.0 - 1.0 / (0.12 * (peak - eased) + 1.0);
    c = eased * pow(mix(c / peak, vec3(1.0), 0.2 * white), vec3(1.0 - white));
  }
  return clamp(c, 0.0, 1.0);
}
`

// The filter in front of the lens (filter.js), for a shader that puts a picture on the screen: light in
// and light out, `at` a place in the window.
export const FILTER_GLSL = /* glsl */ `
// The middle of the words and 1 / how far round it reaches; how deep it is there, how deep at the head
// of the window, 1 / how far down that goes, and, on a phone, 1 where it is laid from the words down to
// the foot and -1 where it is laid up to the head; what it leans to.
uniform vec4 uWhere;
uniform vec4 uDeep;
uniform vec3 uTint;
vec3 journeyFilter(vec3 c, vec2 at, float exposure) {
  vec2 to = (at - uWhere.xy) * uWhere.zw;
  if (uDeep.w != 0.0) to = vec2(0.0, max(to.y * uDeep.w, 0.0));
  float words = uDeep.x * (1.0 - smoothstep(0.2, 1.0, length(to)));
  float head = uDeep.y * smoothstep(0.0, 1.0, 1.0 - (1.0 - at.y) * uDeep.z);
  float deep = words + head - words * head;
  c *= exp2(-2.9 * deep) * pow(uTint, vec3(0.5 * deep));
  // (On a phone the words lie on the picture from edge to edge, so what is bright there gives way more.)
  return c / (1.0 + (6.0 + 12.0 * abs(uDeep.w) * words) * deep * exposure * dot(c, vec3(0.2126, 0.7152, 0.0722)));
}
`

export const FINISH = /* glsl */ `
${HEAD}
uniform sampler2D uColor;
uniform sampler2D uBloom;
uniform vec2 uSet; // corners of the frame, bloom
uniform vec2 uSize;
uniform float uExposure;
uniform float uContrast;
uniform float uColourful;
uniform vec3 uShadows;
uniform vec3 uLights;
${CURVE_GLSL}
${FILTER_GLSL}
float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec3 c = texture(uColor, vUv).rgb;
  c = c.r + c.g + c.b >= 0.0 ? min(c, vec3(60.0)) : vec3(0.0);
  if (uSet.y > 0.0) c += texture(uBloom, vUv).rgb * uSet.y * 0.34;
  vec2 from = (vUv - 0.5) * vec2(min(uSize.x / uSize.y, 1.9), 1.0);
  c *= 1.0 - uSet.x * smoothstep(0.12, 1.05, dot(from, from) * 1.25);
  c = journeyCurve(journeyFilter(c, vUv, uExposure));
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
  // Half a step of a screen's 256, so that a sky has no bands. None in the black, which stays off.
  float grain = noise(gl_FragCoord.xy) + noise(gl_FragCoord.xy + 47.0) - 1.0;
  c += grain / 255.0 * smoothstep(0.0, 0.02, c);
  outColor = vec4(c, 1.0);
}
`

// Last of all, in the full picture: where something dark stands against a light far brighter than a
// screen can show, four samples to a dot are all white but the last, and its edge is a flight of
// steps. Each such edge is followed to its two ends, and a dot on it takes as much of its neighbour
// as it is far along (after Timothy Lottes's FXAA). What is not an edge is left as it is.
export const EDGES = /* glsl */ `
${HEAD}
uniform sampler2D uMap;
uniform vec2 uTexel;
float light(vec2 at) { return dot(textureLod(uMap, at, 0.0).rgb, vec3(0.299, 0.587, 0.114)); }
void main() {
  outColor = vec4(textureLod(uMap, vUv, 0.0).rgb, 1.0);
  vec2 x = vec2(uTexel.x, 0.0), y = vec2(0.0, uTexel.y);
  float here = light(vUv), up = light(vUv + y), down = light(vUv - y), right = light(vUv + x), left = light(vUv - x);
  float most = max(here, max(max(up, down), max(right, left))), least = min(here, min(min(up, down), min(right, left)));
  float range = most - least;
  if (range < max(0.07, most * 0.16)) return;
  float a = light(vUv + y - x), b = light(vUv + y + x), c = light(vUv - y - x), d = light(vUv - y + x);
  bool level = abs(a + c - 2.0 * left) + 2.0 * abs(up + down - 2.0 * here) + abs(b + d - 2.0 * right) >= abs(a + b - 2.0 * up) + 2.0 * abs(left + right - 2.0 * here) + abs(c + d - 2.0 * down);
  vec2 over = level ? y : x, along = level ? x : y;
  float one = level ? down : left, two = level ? up : right;
  if (abs(one - here) >= abs(two - here)) { over = -over; two = one; }
  float middle = 0.5 * (here + two), steep = 0.25 * abs(two - here);
  vec2 from = vUv + 0.5 * over - along, to = vUv + 0.5 * over + along;
  float first = light(from) - middle, last = light(to) - middle;
  for (int i = 0; i < 8; i++) {
    bool more = abs(first) < steep, on = abs(last) < steep;
    if (!more && !on) break;
    float stride = i < 2 ? 1.0 : i < 5 ? 2.0 : 4.0;
    if (more) { from -= along * stride; first = light(from) - middle; }
    if (on) { to += along * stride; last = light(to) - middle; }
  }
  float back = dot(vUv - from, along) / dot(along, along), on = dot(to - vUv, along) / dot(along, along);
  float share = (here < middle) != ((back < on ? first : last) < 0.0) ? 0.5 - min(back, on) / (back + on) : 0.0;
  // A lone dot, that no edge runs through, gives way a little to those round it.
  float lone = smoothstep(0.0, 1.0, clamp(abs((2.0 * (up + down + left + right) + a + b + c + d) / 12.0 - here) / range, 0.0, 1.0));
  outColor.rgb = textureLod(uMap, vUv + over * max(share, 0.4 * lone * lone), 0.0).rgb;
}
`
