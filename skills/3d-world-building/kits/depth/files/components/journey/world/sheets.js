// The sheets a photograph in depth is made of (Depths.js): how a list of them is read, and how one
// is drawn. Nothing of three.js, so the tests load it in Node.
import { FILTER_GLSL } from "./darkroom.js"

// How far past the photograph's part a sheet's surface goes, as a share of the photograph: what is
// out of focus spreads that far beyond its own outline.
const BLEED = 0.07

// What is known of each sheet, far to near, from a photograph's entry in DEPTHS and its
// layers.json (none: the photograph is one sheet). Every distance is one over metres from here on,
// because that is what a depth map holds and what a lens's blur goes by.
//   box    the part of the photograph the sheet has: left, top, right, bottom, from 0 to 1 and
//          downward, and past 0 or 1 where more was painted than the photograph showed
//   near   [at white, at black, as a card]
//   past   how far each side is carried on, mirrored, before it ends, and
//   edge   over how much it fades there: both as shares of the sheet
//   grow   how far its surface goes beyond each side
//   front  whether it stays in front of the next photograph
//   tears  whether a leap in its depth is a torn edge (a sheet cut by depth alone)
export function sheetsOf(plate, list, aspect = list ? list.width / list.height : 1) {
  const layers = list?.layers || [{ image: plate.image, depth: plate.depth }]
  const white = 1 / (plate.near ?? 3)
  const black = 1 / (plate.far ?? 80)
  const cuts = [0, ...(list?.cuts || []), 255]
  const cut = cuts.length === layers.length + 1
  return layers.map((layer, index) => {
    const box = layer.box || [0, 0, 1, 1]
    const own = layer.near > 0
    const [high, low] = own ? [1 / layer.near, 1 / layer.far] : [white, black]
    // As a card it stands where it is told to, or at the middle of its own depth.
    const middle = !own && cut && list ? (cuts[index] + cuts[index + 1]) / 510 : 0.5
    const card = plate.cards ? 1 / plate.cards[index] : low + (high - low) * middle
    const wide = [box[2] - box[0], box[3] - box[1]]
    const sides = [box[0] <= 0, box[1] <= 0, box[2] >= 1, box[3] >= 1].map((border, side) => {
      const share = 1 / wide[side % 2]
      const past = border ? layer.past?.[side] ?? plate.past ?? 0 : 0
      // The fade is a share of the photograph's shorter side, the same width all round.
      const edge = border ? (plate.edge ?? 0.08) * Math.min(1, side % 2 ? aspect : 1 / aspect) : 0
      return { past: past * share, edge: Math.max(edge * share, 1e-4), grow: (past + BLEED) * share }
    })
    return {
      name: layer.name || String(index),
      image: layer.image,
      depth: layer.depth,
      flow: layer.flow,
      box,
      near: [high, low, card],
      past: sides.map((side) => side.past),
      edge: sides.map((side) => side.edge),
      grow: sides.map((side) => side.grow),
      front: Boolean(plate.front?.includes(layer.name)),
      tears: own ? 0 : layers.length === 1 ? plate.tear ?? 0 : index ? 0.12 : 0,
    }
  })
}

// Far sheets first, so the near ones blend over them, and the next photograph over the last one,
// but for the sheets that stay in front: they are drawn over everything that comes after them. All
// of it before what the scene draws of its own accord (0 and up).
export const orderOf = (plate, sheet, front) => (front ? -(plate + 1) * 16 + sheet : -1000 + plate * 16 + sheet)

// Each point of a sheet is put out along its own line of sight, as far as its depth says. Past the
// photograph's border the depth goes on as it was going there, so that ground runs on as ground.
export const VERTEX_HEAD = /* glsl */ `
uniform sampler2D uDepth;
uniform vec4 uBox;
uniform vec4 uGrow;
uniform vec2 uLens; // tan of half the angle the photograph saw, across and up
uniform vec3 uNear;
uniform float uRise;
uniform float uSpread;
uniform float uSize;
varying vec3 vAt; // metres from where the photograph was taken
varying vec3 vView;
varying float vFar; // metres in front of the lens
#ifdef TEARS
uniform vec2 uCell;
varying float vJump;
#endif
float outTo(vec2 at) {
  float near = clamp(2.0 * textureLod(uDepth, clamp(at, 0.0, 1.0), 0.0).r - textureLod(uDepth, at, 0.0).r, 0.0, 1.5);
  return uSpread / mix(uNear.z, mix(uNear.y, uNear.x, near), uRise);
}
`
// vJump is how far the distance leaps to the next point of the grid, as a share of itself: a near
// edge against the far, in a sheet cut by depth alone.
export const VERTEX_BODY = /* glsl */ `
vec2 sheet = mix(-uGrow.xy, 1.0 + uGrow.zw, vec2(uv.x, 1.0 - uv.y)); // across and down it, 0 to 1
float dist = outTo(sheet);
vec2 toward = mix(uBox.xy, uBox.zw, sheet) * 2.0 - 1.0;
vAt = vec3(toward.x * uLens.x, -toward.y * uLens.y, -1.0) * dist;
#ifdef TEARS
vJump = max(
  max(abs(outTo(sheet + vec2(uCell.x, 0.0)) - dist), abs(outTo(sheet - vec2(uCell.x, 0.0)) - dist)),
  max(abs(outTo(sheet + vec2(0.0, uCell.y)) - dist), abs(outTo(sheet - vec2(0.0, uCell.y)) - dist))) / dist;
#endif
vec3 transformed = vAt;
`
// A sky further off than the camera sees is drawn at the furthest it does see.
export const VERTEX_END = /* glsl */ `
#include <project_vertex>
vView = mvPosition.xyz;
vFar = -mvPosition.z / uSize;
gl_Position.z = min(gl_Position.z, gl_Position.w * 0.99999);
`

export const FRAGMENT_HEAD = /* glsl */ `
uniform sampler2D uMap;
uniform sampler2D uClouds;
uniform vec2 uTexels;
uniform vec4 uBox;
uniform vec4 uPast;
uniform vec4 uEdge;
uniform vec3 uFocus; // one over the distance that is sharp; px of blur for each unit off it; the most, px
uniform vec2 uLeave; // metres before the lens at which a thing has gone, and at which it is whole
uniform float uTaps;
uniform float uShow;
uniform float uSeconds;
uniform vec3 uEye;
uniform vec3 uMist; // how thick, the height of what it lies on, how high it stands
uniform vec3 uMistColour;
uniform vec4 uSun; // where in the photograph the light comes from, how strong its bars are, how far they reach
uniform vec3 uSunWay;
uniform vec3 uSunColour;
uniform float uDawn; // how far the light there has come up
uniform vec3 uDoor[DOOR]; // a line through the view: where it is, how far along
uniform vec3 uOpen; // 1: there is no door; 1: it is a shore and not a post; how soft it is
uniform float uOwn;
uniform vec2 uLens;
varying vec3 vAt;
varying vec3 vView;
varying float vFar;
#ifdef TEARS
uniform float uTear;
varying float vJump;
#endif
#ifdef FLOWS
uniform sampler2D uFlow;
#endif
vec4 within(vec4 c, vec2 at) {
  vec4 side = smoothstep(vec4(0.0), uEdge, vec4(at, 1.0 - at) + uPast);
  c.a *= min(min(side.x, side.y), min(side.z, side.w));
  return vec4(c.rgb * c.a, c.a);
}
// A point out of focus is a disc of light, as wide on the screen as it is far from what is sharp.
// It is gathered over the disc in a spiral, from a smaller copy of the photograph the more there is
// between one reading and the next. The outline spreads with the colour, so that what stands behind
// a leaf close to the lens is seen through its edge.
vec4 seen(vec2 at, vec2 across, vec2 down, float disc) {
  vec4 sharp = within(textureGrad(uMap, at, across, down), at);
  if (disc < 0.7) return sharp;
  float texels = max(length(across * uTexels), length(down * uTexels));
  float level = log2(max(1.0, disc * texels * 2.0 / sqrt(uTaps)));
  vec4 sum = vec4(0.0);
  for (int i = 0; i < 40; i++) {
    if (float(i) >= uTaps) break;
    float turn = float(i) * 2.39996323;
    float far = sqrt((float(i) + 0.5) / uTaps) * disc;
    vec2 to = at + (across * cos(turn) + down * sin(turn)) * far;
    sum += within(textureLod(uMap, to, level), to);
  }
  return mix(sharp, sum / uTaps, smoothstep(0.7, 1.8, disc));
}
// The tile of cloud, smooth between its texels however large it is seen.
float cloudAt(vec2 at) {
  at = at * 128.0 - 0.5;
  vec2 to = fract(at);
  return textureLod(uClouds, (floor(at) + to * to * (3.0 - 2.0 * to) + 0.5) / 128.0, 0.0).r;
}
// Mist, at the depths it lies at: four stretches of the line of sight, each further than the last,
// each with its own drift. What a stretch lies behind it does not cover. Toward the light it glows.
vec4 mistBefore() {
  vec3 way = vAt - uEye;
  float far = length(way);
  way /= far;
  float sum = 0.0;
  float from = 0.6;
  for (int i = 0; i < 4; i++) {
    float to = from * 3.6;
    vec3 at = uEye + way * from * 2.0;
    vec2 drift = vec2(at.x + at.z * 0.35, at.y * 1.7) / (from * 5.0) + float(i) * vec2(0.37, 0.61) + uSeconds * vec2(0.011, 0.0025);
    float cloud = cloudAt(drift) * 0.7 + cloudAt(drift * 2.7 - uSeconds * vec2(0.006, 0.0)) * 0.3;
    sum += clamp(far - from, 0.0, to - from) * smoothstep(0.22, 0.8, cloud) * exp(-max(at.y - uMist.y, 0.0) / uMist.z);
    from = to;
  }
  return vec4(mix(uMistColour, uSunColour, pow(max(dot(way, uSunWay), 0.0), 9.0)), 1.0 - exp(-sum * uMist.x * uMist.x * 2.0));
}
`
export const FRAGMENT_BODY = /* glsl */ `
{
  // Which point of the photograph this is, from where it stands: carried from corner to corner of the
  // grid it would be wrong between them, most of all where ground runs away to the horizon.
  vec2 photo = vec2(vAt.x, -vAt.y) / (uLens * -vAt.z) * 0.5 + 0.5;
  vec2 sheet = (photo - uBox.xy) / (uBox.zw - uBox.xy);
  vec2 across = dFdx(sheet);
  vec2 down = dFdy(sheet);
  float disc = min(abs(1.0 / max(vFar, 0.02) - uFocus.x) * uFocus.y, uFocus.z);
  // Most of a near sheet is clear: that is found out once, from a small copy, and left.
  if (textureLod(uMap, sheet, 1.0 + log2(max(1.0, (disc + 2.0) * 2.0 * length(across * uTexels)))).a < 0.002) discard;
  vec4 c;
#ifdef FLOWS
  // What flows is carried along a little way and starts again, twice over and half a round apart,
  // each seen only while the other starts again. Not all of it starts together.
  vec3 stream = texture2D(uFlow, sheet).rgb;
  vec2 push = (stream.rg - 0.50196) * vec2(0.12, 0.12 * uTexels.x / uTexels.y);
  float round1 = fract(uSeconds / 3.4 + textureLod(uClouds, sheet * 2.0, 0.0).g * 2.0);
  float round2 = fract(round1 + 0.5);
  if (dot(push, push) < 1e-8) c = seen(sheet, across, down, disc);
  else c = mix(seen(sheet - push * (round1 - 0.5), across, down, disc), seen(sheet - push * (round2 - 0.5), across, down, disc), abs(round1 * 2.0 - 1.0));
#else
  c = seen(sheet, across, down, disc);
#endif
  if (c.a < 0.003) discard;
  vec3 light = c.rgb / c.a;
#ifdef FLOWS
  // Light caught on moving water: here and there, only where the photograph has light to catch.
  float ripple = textureLod(uClouds, sheet * vec2(9.0, 21.0) + uSeconds * vec2(0.05, 0.02), 0.0).g * textureLod(uClouds, sheet * vec2(13.0, 17.0) - uSeconds * vec2(0.04, 0.03), 0.0).r;
  float soft = min(disc * 0.012, 0.28);
  light *= 1.0 + stream.b * (3.0 - soft * 6.0) * smoothstep(0.3 - soft, 0.5 + soft * 0.5, ripple) * smoothstep(3.0, 7.0, vFar);
#endif
  if (uSun.z > 0.0) {
    // The light in the air, in the bars the leaves cut it into, which shift as the leaves do.
    vec2 from = (photo - uSun.xy) * vec2(1.5, 1.0);
    float turn = atan(from.y, from.x);
    float bars = cloudAt(vec2(turn * 0.5, uSeconds * 0.006)) * 0.6 + cloudAt(vec2(turn * 1.3, 0.3 - uSeconds * 0.008)) * 0.4;
    light *= 1.0 + uSun.z * (bars - 0.45) * exp(-length(from) / uSun.w) * smoothstep(0.05, 0.4, length(from)) * smoothstep(4.0, 14.0, vFar);
  }
  if (uDawn > 0.0) {
    // The light comes up at one place: in the open sky it is nearly the sun, over the hills before it
    // a glow, and all the rest is a little lighter for it. Laid on as light is, it never burns out.
    vec2 from = (photo - uSun.xy) * vec2(uLens.x / uLens.y, 1.0);
    float off = length(from * vec2(0.75, 1.3));
    float sky = smoothstep(0.12, 0.5, light.r);
    vec3 up = uSunColour * (sky * (2.4 * exp(-off * off * 1600.0) + 0.8 * exp(-off * 11.0)) + 0.05 * exp(-off * 9.0));
    light = 1.0 - (1.0 - min(light * (1.0 + uDawn * (0.12 + 0.45 * exp(-off * 2.6))), 1.0)) * exp(-up * uDawn);
  }
  if (uMist.x > 0.0) {
    vec4 mist = mistBefore();
    light = mix(light, mist.rgb, mist.a);
  }
  float alpha = c.a * uShow * smoothstep(uLeave.x, uLeave.y, vFar);
  // Another place seen past the edge of a thing in this one: only on that side of it.
  if (uOpen.x < 1.0) {
    vec2 here = vView.xy / -vView.z;
    if (uOpen.y > 0.5) here = here.yx;
    float side = uDoor[0].x;
    for (int i = 1; i < DOOR; i++) side = mix(side, uDoor[i].x, clamp((here.y - uDoor[i - 1].y) / max(uDoor[i].y - uDoor[i - 1].y, 1e-4), 0.0, 1.0));
    alpha *= max(uOpen.x, smoothstep(-uOpen.z, uOpen.z, here.x - side));
  }
#ifdef TEARS
  alpha *= 1.0 - smoothstep(uTear, uTear * 2.0, vJump);
#endif
  if (alpha < 0.003) discard;
  diffuseColor = vec4(diffuse * light, alpha);
}
`
// A photograph that is the whole picture is laid down as a screen shows it, not as light, so that
// one sheet lies over another as they did in the photograph it was cut from. Depths.js puts it on
// the screen as it is.
export const FRAGMENT_END = /* glsl */ `
if (uOwn > 0.5) gl_FragColor.rgb = mix(gl_FragColor.rgb * 12.92, 1.055 * pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), gl_FragColor.rgb));
#include <premultiplied_alpha_fragment>
`

// A picture that is only photographs, from what it was drawn into to the screen. Half a step of a
// screen's 256 is stirred in, so that an evening sky has no bands. It covers what the darkroom made,
// so it lays the filter behind the words itself (in light, as FINISH does).
export const PRINT = /* glsl */ `
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uColor;
${FILTER_GLSL}
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec3 c = texture(uColor, vUv).rgb;
  c = journeyFilter(mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)), vUv, 1.0);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
  outColor = vec4(c + (grain(gl_FragCoord.xy) + grain(gl_FragCoord.xy + 47.0) - 1.0) / 255.0, 1.0);
}
`
