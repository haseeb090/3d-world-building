// How the glass is drawn. three.js sees only what is solid through its glass, never another piece of
// glass, and this app is glass behind glass behind glass. So its layers are drawn back to front, each
// one over a picture of everything behind it (Panes.js takes those pictures), and what is done with
// that picture is here:
//
//   the way through   the line of sight is bent going in, carried to the back of the slab, turned
//                     back wherever it meets a side (from inside, a side is a mirror), and bent
//                     again going out. That alone gives a slab its thickness.
//   the edges         rounded front and back, polished: thin bright lines where they turn the sun or
//                     the skylight to the visitor, and between them the cut side, deep blue-green in
//                     white glass, for there the light has come the long way through.
//   the frost         the back of a slab is etched up to a finger's breadth from its edge: it blurs
//                     what is behind it, by more the further off that is, and glows in the sun.
//   what it gives back   the tall window behind the visitor lies at a slant across every face, and
//                     slides over it as one goes round.
//   the light it lets through   each slab's outline is laid down the sun's way on the floor, in its
//                     colour, with its type, and with the bright line its rounded edge gathers.
//
// Every slab is one shape sized by numbers (slabGeometry), so a layer is one draw.
import * as THREE from "three"
import { HOLES } from "./slabs.js"

// One slab with nothing measured yet. `position` says which corner a point belongs to and which face
// (front +1, back -1), `aOut` the way out from the side there, `aLean` how much its normal leans that
// way and how much it faces out of the face. `long` cuts the long sides up, for one that is bent.
export function slabGeometry({ round = 12, rim = 4, long = 1 } = {}) {
  const outline = []
  const corner = (sx, sy, from) => {
    for (let step = 0; step <= round; step++) {
      const a = from + (step / round) * (Math.PI / 2)
      outline.push([sx, sy, Math.cos(a), Math.sin(a)])
    }
  }
  const side = (sx, sy) => {
    for (let step = 1; step < long; step++) outline.push([sx * (1 - (2 * step) / long), sy, 0, sy])
  }
  corner(1, 1, 0)
  side(1, 1)
  corner(-1, 1, Math.PI / 2)
  corner(-1, -1, Math.PI)
  side(-1, -1)
  corner(1, -1, Math.PI * 1.5)

  const [position, out, lean, index] = [[], [], [], []]
  const put = ([sx, sy, ox, oy], face, a) => {
    position.push(sx, sy, face)
    out.push(ox, oy)
    lean.push(Math.cos(a), Math.sin(a))
  }
  const rings = []
  for (let step = rim; step >= 0; step--) rings.push([-1, (step / rim) * (Math.PI / 2)])
  for (let step = 0; step <= rim; step++) rings.push([1, (step / rim) * (Math.PI / 2)])
  for (const [face, a] of rings) for (const point of outline) put(point, face, a)
  const many = outline.length
  for (let ring = 0; ring < rings.length - 1; ring++) {
    for (let at = 0; at < many; at++) {
      const [a, b] = [ring * many + at, ring * many + ((at + 1) % many)]
      index.push(a, b, a + many, b, b + many, a + many)
    }
  }
  // Each face is filled from a line down its middle.
  for (const [face, ring] of [[-1, 0], [1, rings.length - 1]]) {
    const middle = position.length / 3
    outline.forEach(([sx]) => put([sx, 0, 0, 0], face, Math.PI / 2))
    for (let at = 0; at < many; at++) {
      const next = (at + 1) % many
      const [a, b, c, d] = [middle + at, middle + next, ring * many + at, ring * many + next]
      if (face > 0) index.push(a, c, d, a, d, b)
      else index.push(a, d, c, a, b, d)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute("aOut", new THREE.Float32BufferAttribute(out, 2))
  geometry.setAttribute("aLean", new THREE.Float32BufferAttribute(lean, 2))
  geometry.setIndex(index)
  return geometry
}

// The numbers each slab carries, and how many of each.
export const NUMBERS = { iRow0: 4, iRow1: 4, iRow2: 4, iSize: 4, iForm: 4, iTint: 4, iCast: 4, iPrint: 4, iMore: 4 }

const NUMBERS_IN = /* glsl */ `
  attribute vec4 iRow0; // where it stands: the rows of its matrix
  attribute vec4 iRow1;
  attribute vec4 iRow2;
  attribute vec4 iSize; // half its width, height and depth; its corner
  attribute vec4 iForm; // its rounded edge, how far round it is bent (0: flat), its frost, its white
  attribute vec4 iTint; // its colour, and how far it is to the next glass behind
  attribute vec4 iCast; // the colour it throws, and how it gathers the light
  attribute vec4 iPrint; // where its type is in the picture of all of it
  attribute vec4 iMore; // light of its own; 1 where it has type; 1 where that is left clear in the frost; 1 with holes
  vec3 placed(vec3 p) { return vec3(dot(iRow0, vec4(p, 1.0)), dot(iRow1, vec4(p, 1.0)), dot(iRow2, vec4(p, 1.0))); }
  vec3 bent(vec3 p) {
    if (iForm.y <= 0.0) return p;
    float a = p.x / iForm.y;
    return vec3(vec2(sin(a), cos(a)) * (iForm.y + p.y), p.z);
  }
`
const SHAPE = /* glsl */ `
  uniform vec3 uHoles[${HOLES}];
  // How far outside a slab's outline a point is (inside, below 0), and the way out from there. With
  // "drilled" at 1 the holes are outside too.
  float outline(vec2 p, vec2 h, float r, float drilled) {
    vec2 q = abs(p) - h + r;
    float over = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
    if (drilled > 0.5) for (int i = 0; i < ${HOLES}; i++) over = max(over, uHoles[i].z - distance(p, uHoles[i].xy));
    return over;
  }
  vec2 outward(vec2 p, vec2 h, float r, float drilled) {
    vec2 way = vec2(0.0);
    if (drilled > 0.5) {
      float over = outline(p, h, r, 0.0);
      for (int i = 0; i < ${HOLES}; i++) {
        vec2 off = uHoles[i].xy - p;
        if (uHoles[i].z - length(off) > over) way = off / max(length(off), 1e-4);
      }
    }
    if (dot(way, way) > 0.0) return way;
    vec2 q = abs(p) - h + r;
    vec2 s = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
    if (q.x > 0.0 && q.y > 0.0) return s * normalize(q);
    return q.x > q.y ? vec2(s.x, 0.0) : vec2(0.0, s.y);
  }
  vec4 printAt(sampler2D prints, vec4 where, vec2 p, vec2 h, float lod) {
    vec2 at = vec2(p.x / h.x, -p.y / h.y) * 0.5 + 0.5;
    if (min(at.x, at.y) < 0.0 || max(at.x, at.y) > 1.0) return vec4(0.0);
    return textureLod(prints, where.xy + at * where.zw, lod);
  }
`

const VERTEX = /* glsl */ `
  attribute vec2 aOut;
  attribute vec2 aLean;
  ${NUMBERS_IN}
  flat varying vec4 vRow0;
  flat varying vec4 vRow1;
  flat varying vec4 vRow2;
  flat varying vec4 vSize;
  flat varying vec4 vForm;
  flat varying vec4 vTint;
  flat varying vec4 vPrint;
  flat varying vec4 vMore;
  centroid varying vec3 vAt;
  centroid varying vec3 vFacing;
  centroid varying vec3 vWorld;
  void main() {
    float round = iSize.w, rim = iForm.x;
    vec3 at = vec3(position.xy * (iSize.xy - round) + aOut * (round - rim * (1.0 - aLean.x)), position.z * (iSize.z - rim * (1.0 - aLean.y)));
    vRow0 = iRow0; vRow1 = iRow1; vRow2 = iRow2;
    vSize = iSize; vForm = iForm; vTint = iTint; vPrint = iPrint; vMore = iMore;
    vAt = at;
    vFacing = vec3(aOut * aLean.x, position.z * aLean.y);
    vWorld = placed(bent(at));
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
  }
`

const FRAGMENT = /* glsl */ `
  flat varying vec4 vRow0;
  flat varying vec4 vRow1;
  flat varying vec4 vRow2;
  flat varying vec4 vSize;
  flat varying vec4 vForm;
  flat varying vec4 vTint;
  flat varying vec4 vPrint;
  flat varying vec4 vMore;
  centroid varying vec3 vAt; // where on the slab, laid flat
  centroid varying vec3 vFacing;
  centroid varying vec3 vWorld;
  uniform sampler2D uBack;   // all that stands behind this layer; its alpha is 1 where that is the room
  uniform sampler2D uRoom;   // the room with no glass in it
  uniform sampler2D uPrints;
  uniform mat4 uSee;
  uniform vec3 uGauge;       // px of those pictures to a metre at a metre, and their size
  uniform vec4 uOpen;        // the opening in the wall: from x, to x, its top, and the wall's z
  uniform vec3 uSunWay;
  uniform vec3 uSunLight;
  uniform vec3 uSkyHigh;
  uniform vec3 uSkyLow;
  uniform vec3 uWhite;       // a white wall in the shade of the room
  uniform float uCut;        // metres to a texel of the type
  uniform vec4 uClick;       // where the tick set itself, and how long ago
  ${SHAPE}

  const vec3 FLAG = vec3(0.035, 0.075, 0.15);
  const vec3 DEEP = vec3(0.09, 0.42, 0.49); // the colour white glass has the long way through, at its cut edge
  const vec2 RING[8] = vec2[8](vec2(1.0, 0.0), vec2(0.707, 0.707), vec2(0.0, 1.0), vec2(-0.707, 0.707), vec2(-1.0, 0.0), vec2(-0.707, -0.707), vec2(0.0, -1.0), vec2(0.707, -0.707));

  vec3 toWorld(vec3 v) { return vec3(dot(vRow0.xyz, v), dot(vRow1.xyz, v), dot(vRow2.xyz, v)); }
  vec3 toSlab(vec3 v) { return vRow0.xyz * v.x + vRow1.xyz * v.y + vRow2.xyz * v.z; }
  vec3 bent(vec3 p) {
    if (vForm.y <= 0.0) return p;
    float a = p.x / vForm.y;
    return vec3(vec2(sin(a), cos(a)) * (vForm.y + p.y), p.z);
  }
  vec3 placedAt(vec3 p) {
    vec4 q = vec4(bent(p), 1.0);
    return vec3(dot(vRow0, q), dot(vRow1, q), dot(vRow2, q));
  }
  vec2 seenAt(vec3 world) {
    vec4 clip = uSee * vec4(world, 1.0);
    return clip.xy / clip.w * 0.5 + 0.5;
  }

  // A window from one place to another, and a narrow one beside it: paler as they are drawn softer.
  float window(float x, float from, float to, float edge) {
    float wide = smoothstep(from - edge, from + edge, x) * (1.0 - smoothstep(from - edge, to + edge, x));
    float thin = smoothstep(from - 0.05 - edge, from - 0.05 + edge, x) * (1.0 - smoothstep(from - 0.025 - edge, from - 0.025 + edge, x));
    return wide + 0.7 * thin * min(1.0, 0.02 / edge);
  }
  // The room as it is seen from where the glass is, looking any way: the sky in the opening, white
  // walls, the sunlit floor, and the sun. Edges as soft as asked.
  vec3 room(vec3 way, float soft) {
    vec3 white = uWhite * (way.z > 0.0 ? mix(1.0, 0.5, smoothstep(0.0, 0.8, way.z)) : 1.0) * (0.86 + 0.3 * way.y);
    // To either side stand dark screens, as in any studio that takes pictures of glass against the light:
    // without them its edges have nothing to be drawn with.
    white = mix(white, FLAG, 0.88 * (1.0 - smoothstep(0.3 - soft, 0.62, abs(way.z))) * (1.0 - smoothstep(0.35, 0.75, way.y)));
    // Overhead a long skylight: a thin white line along the top of every slab.
    white += uSkyLow.g * 8.0 * smoothstep(0.78 - soft, 0.94 + soft, way.y) / (1.0 + 7.0 * soft);
    float far = way.z < -0.02 ? (uOpen.w - vWorld.z) / way.z : 60.0;
    vec2 at = vWorld.xy + way.xy * far;
    float wide = 0.02 + soft * min(far, 12.0);
    float open = smoothstep(-wide, wide, at.x - uOpen.x) * smoothstep(-wide, wide, uOpen.y - at.x) * smoothstep(-wide, wide, uOpen.z - at.y) * smoothstep(0.02, 0.1, -way.z);
    vec3 sky = mix(uSkyLow, uSkyHigh, smoothstep(0.0, 0.7, way.y)) * 1.12;
    vec3 seen = mix(white, sky, open);
    vec2 floorAt = vWorld.xz + way.xz * (vWorld.y / max(-way.y, 0.001));
    float lit = (1.0 - smoothstep(2.6, 4.6, floorAt.y)) * (1.0 - smoothstep(3.5, 6.0, abs(floorAt.x)));
    float below = (1.0 - smoothstep(-0.03 - soft, 0.03, way.y));
    seen = mix(seen, uWhite * mix(0.8, 1.7, lit), below);
    // Behind the visitor, on either hand, tall windows, bright at one side and paler to the other, and
    // paler again in the polish of the floor. They lean, so that their edges lie across the faces at a slant.
    vec2 on = way.xy / max(way.z, 0.05);
    float across = abs(on.x - 0.6 * on.y);
    float edge = 0.018 + 5.0 * max(soft - 0.02, 0.0); // (round a rim the whole room goes by within a few px)
    float panes = window(across, 0.13, 0.36, edge) + window(across, 0.52, 1.05, edge);
    seen += uSkyLow.g * 10.0 * panes * smoothstep(0.02, 0.2, way.z) * (1.0 - 0.35 * below);
    // The sun, and the bright sky round it.
    float sun = max(dot(way, uSunWay), 0.0);
    return seen + uSunLight * (1.5 * pow(sun, 12.0) + 6.0 * pow(sun, 700.0)) * open;
  }

  // What is behind, blurred by so many px: the glass there, and what share of it is the room.
  vec4 blurred(sampler2D from, vec2 uv, float px) {
    float lod = max(log2(max(px, 1.0) * 0.55), 0.0);
    vec2 pace = px / uGauge.yz;
    vec4 mid = textureLod(from, uv, lod);
    vec3 glass = mid.rgb * (1.0 - mid.a) * 1.4;
    float open = mid.a * 1.4;
    for (int i = 0; i < 8; i += EVERY) {
      vec4 a = textureLod(from, uv + RING[i] * pace * 0.55, lod);
      vec4 b = textureLod(from, uv + RING[i].yx * vec2(0.924, -0.924) * pace + RING[i] * pace * 0.38, lod);
      glass += a.rgb * (1.0 - a.a) + b.rgb * (1.0 - b.a) * 0.55;
      open += a.a + b.a * 0.55;
    }
    return vec4(glass, open) / (1.4 + 12.4 / float(EVERY));
  }
  vec3 blurredRoom(vec2 uv, float px) {
    float lod = max(log2(max(px, 1.0) * 0.55), 0.0);
    vec2 pace = px / uGauge.yz;
    vec3 sum = textureLod(uRoom, uv, lod).rgb * 1.4;
    for (int i = 0; i < 8; i += EVERY) {
      sum += textureLod(uRoom, uv + RING[i] * pace * 0.55, lod).rgb;
      sum += textureLod(uRoom, uv + RING[i].yx * vec2(0.924, -0.924) * pace + RING[i] * pace * 0.38, lod).rgb * 0.55;
    }
    return sum / (1.4 + 12.4 / float(EVERY));
  }

  void main() {
    vec3 h = vSize.xyz;
    float round = vSize.w, rim = vForm.x, frost = vForm.z, milk = vForm.w, gap = vTint.a;
    vec3 tint = vTint.rgb;
    float px = uGauge.x / distance(vWorld, cameraPosition); // px to a metre, here
    float turn = vForm.y > 0.0 ? vAt.x / vForm.y : 0.0;
    vec2 cs = vec2(cos(turn), sin(turn));

    vec3 way = normalize(vWorld - cameraPosition);
    vec3 v = toSlab(way);
    v.xy = vec2(v.x * cs.x - v.y * cs.y, v.x * cs.y + v.y * cs.x);
    vec3 n = normalize(vFacing);
    vec3 at = vAt;
    float there = 1.0; // how much of this pixel is glass, at the edge of a hole
    float turns = 9.0; // the most the surface can turn from one pixel to the next
    if (vMore.w > 0.5) {
      for (int i = 0; i < ${HOLES}; i++) {
        vec2 off = at.xy - uHoles[i].xy;
        float r = uHoles[i].z, d = length(off), rimward = (d - r) * px * max(-v.z, 0.2);
        if (d < r + rim) turns = (d < r ? 2.0 / r : 1.57 / rim) / px; // (the next one may be of the wall, facing another way)
        if (rimward < 1.0 && n.z > 0.5) {
          // Through the air in the hole to its far wall, or out at the back. (Nothing smooths an edge that
          // is made by leaving pixels out, so the glass thins to nothing over the last of them.)
          vec2 from = off * min(1.0, r / d);
          float a = dot(v.xy, v.xy), b = dot(from, v.xy);
          float s = (sqrt(max(b * b - a * (dot(from, from) - r * r), 0.0)) - b) / max(a, 1e-5);
          float wall = (at.z + v.z * s + h.z) * px * sqrt(a) / max(-v.z, 0.05); // px of it before the back
          if (d < r) {
            if (wall < 0.0 || PLAIN == 1) discard;
            at += v * s;
            n = vec3((uHoles[i].xy - at.xy) / r, 0.0);
            there = min(wall, 1.0);
            break;
          }
          if (wall < 0.0) there = rimward;
        }
        float lean = clamp(1.0 - (d - r) / rim, 0.0, 1.0) * 1.57;
        if (lean > 0.0 && abs(n.z) > 0.9) n = vec3(-off / d * sin(lean), sign(n.z) * cos(lean));
      }
    }
    vec3 facing = toWorld(vec3(n.x * cs.x + n.y * cs.y, -n.x * cs.y + n.y * cs.x, n.z));
    float side = 1.0 - smoothstep(0.1, 0.6, abs(n.z)); // 1 on the wall between the two faces
    // On the flat of the front nothing turns, whatever the pixel beside it does, round the rim of a hole.
    float turned = step(n.z, 0.9995);

    // Type, on the front.
    vec2 printUv = vPrint.xy + (vec2(vAt.x / h.x, -vAt.y / h.y) * 0.5 + 0.5) * vPrint.zw;
    vec4 ink = texture2D(uPrints, printUv, -0.6) * vMore.y * (1.0 - vMore.z) * smoothstep(0.9, 1.0, n.z);
    vec3 inkColour = pow(ink.rgb / max(ink.a, 0.004), vec3(2.2));
    ink.a = min(ink.a * 1.2, 1.0);

    // The sun comes from behind, and the light of the room from in front.
    vec3 fromBehind = mix(uSunLight.ggg, uSunLight, 0.5) * max(dot(uSunWay, -toWorld(vec3(0.0, 0.0, 1.0))), 0.0);
    vec3 white = fromBehind * 0.68 + uWhite * 0.85;

    // How strongly it is dyed: 0 for white glass, 1 for a colour.
    float dyed = smoothstep(0.12, 0.4, max(tint.r, max(tint.g, tint.b)) - min(tint.r, min(tint.g, tint.b)));

    if (PLAIN == 1) {
      vec3 plain = mix(vec3(0.6, 0.8, 0.9), tint, max(dyed, frost));
      // Nothing is seen through it, so its edge says what it is: light on top, deep at the sides and below.
      vec3 deep = mix(vec3(0.2, 0.56, 0.62), tint * 0.62, dyed);
      vec3 edge = mix(deep, mix(vec3(1.0), pow(tint, vec3(0.5, 0.32, 0.45)), dyed), smoothstep(0.1, 0.8, facing.y));
      float cut = texture2D(uPrints, printUv, -0.6).a * vMore.y * vMore.z;
      plain = mix(mix(plain, deep, cut), edge, 1.0 - smoothstep(0.6, 0.95, n.z)) * mix(uWhite * 1.5, white, 0.5);
      gl_FragColor = vec4(mix(plain, inkColour * uWhite, ink.a), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      return;
    }

    // ---------------------------------------------- in at the front, and out at the back
    vec3 d = refract(v, n, 1.0 / 1.5);
    float down = max(-d.z, 0.2);
    float path = (at.z + h.z) / down;
    vec2 e = at.xy + d.xy * path;
    vec3 on = d;
    float over = outline(e, h.xy, round, vMore.w);
    float fine = max(1.4 / px, turned * min(0.8 * fwidth(over), rim)); // nothing is drawn finer than this
    float met = smoothstep(-fine, 0.003 + fine, over); // 1 where it has met a side
    float lit = dot(toWorld(vec3(outward(e, h.xy, round, vMore.w), 0.0)), uSunWay);
    for (int i = 0; i < 2; i++) {
      if (over > 0.0) {
        vec2 g = outward(e, h.xy, round, vMore.w);
        e -= 2.0 * over * g;
        on.xy -= 2.0 * dot(on.xy, g) * g;
        over = outline(e, h.xy, round, vMore.w);
      }
    }
    vec2 g = outward(e, h.xy, round, vMore.w);
    float lip = clamp(over / max(rim, 2.0 * fine) + 1.0, 0.0, 1.0); // 0 on the flat of the back, 1 at its very edge
    float bow = min(lip, 0.62);
    vec3 gone = refract(on, vec3(-g * bow, sqrt(1.0 - bow * bow)), 1.5);
    if (dot(gone, gone) < 0.1) gone = on;
    float lost = smoothstep(0.5, 0.8, lip) * min(1.0, 1.4 * rim / fine); // past this the light does not get out there at all
    vec3 trans = pow(tint, vec3(path / (2.0 * h.z)));

    vec2 uv = seenAt(placedAt(vec3(e, -h.z) + gone * (gap / max(-gone.z, 0.3))));
    // Where the glass squeezes much of what is behind into a pixel, as much of it is taken together.
    vec2 squeezed = turned * fwidth(uv) * uGauge.yz;
    float much = clamp(max(squeezed.x, squeezed.y), 1.0, 24.0);
    vec2 nudge = 0.35 * much / uGauge.yz;
    float lod = log2(much);
    vec4 clear = 0.25 * (textureLod(uBack, uv + nudge, lod) + textureLod(uBack, uv - nudge, lod) + textureLod(uBack, uv + nudge * vec2(1.0, -1.0), lod) + textureLod(uBack, uv - nudge * vec2(1.0, -1.0), lod));
    vec3 body = clear.rgb * trans;
    // The sun comes in at the back of coloured glass and goes down through it, and gathers along its
    // foot and the side away from the sun: there it is brightest, and its colour lightest.
    vec3 sunIn = toSlab(uSunWay);
    vec2 room1 = h.xy + e * sign(sunIn.xy); // how far it is to those two sides
    float foot = exp(-room1.y / min(0.08, 0.5 * h.y)) + 0.5 * exp(-room1.x / min(0.04, 0.5 * h.x));
    vec3 dye = pow(tint, vec3(0.5, 0.32, 0.45)); // (orange pales to gold and not to peach)
    body *= mix(1.0, 0.86, dyed * (1.0 - frost));
    body += dyed * (1.0 - frost) * dye * fromBehind * (0.03 + 0.5 * foot);

    float etched = frost * (1.0 - smoothstep(-(rim + 0.009) - fine, -(rim + 0.004) + fine, over));
    float open = 0.0;
    if (vMore.z > 0.5) {
      // Left clear, the type shows what is behind the slab, in the full colour of the glass.
      open = printAt(uPrints, vPrint, e, h.xy, max(log2(1.0 / (px * uCut)), 0.0)).a;
      etched *= 1.0 - open;
      body *= mix(vec3(1.0), pow(DEEP, vec3(0.8)), open);
    }
    if (etched > 0.0) {
      vec4 near = blurred(uBack, uv, (0.003 + gap * 0.16) * px);
      vec3 far = blurredRoom(seenAt(placedAt(vec3(e, -h.z) + gone * 2.6)), 0.34 * px);
      vec3 dim = (near.rgb + far * near.a) * trans;
      // What the frost throws forward of the sun is brighter looking toward it.
      float ahead = max(dot(way, uSunWay), 0.0);
      vec3 glow = white * tint * (0.72 + 0.8 * ahead * ahead * ahead * ahead);
      // It comes in by the sides toward the sun too, and is spent on its way across.
      glow *= 1.0 + 0.13 * dot(at.xy / h.xy, sunIn.xy);
      // The type's own shade, on the frost a slab's thickness behind it.
      float shade = vMore.y > vMore.z ? printAt(uPrints, vPrint, e, h.xy, 4.0).a : 0.0;
      // Toward its edge there is less white in the way, and what stands behind shows as a soft smear.
      float thick = milk * mix(0.2, 1.0, smoothstep(0.0, min(0.2, 0.4 * min(h.x, h.y)), -over));
      body = mix(body, mix(dim, glow, thick) * (1.0 - 0.2 * shade), etched);
    }
    // A side seen from inside: bright where the sun comes in by it, deeper where it does not.
    vec3 cut = mix(pow(DEEP, vec3(0.7)), pow(tint, vec3(0.45)), dyed);
    body *= mix(vec3(1.0), cut * mix(0.7, 1.35, smoothstep(-0.5, 0.6, lit)), met * (1.0 - side));

    // ---------------------------------------------- in at a side
    // The light goes round in the glass, from face to face, and comes out the far side.
    float across = min(2.0 * min(h.x, h.y), 7.0 * h.z) / max(-dot(d, n), 0.35) / (2.0 * h.z);
    vec3 deep = mix(pow(DEEP, vec3(clamp(0.3 + 0.16 * across, 0.8, 1.5))), tint * mix(vec3(0.9), tint, 0.3), dyed);
    float zig = abs(fract((at.z / h.z * 0.5 + 0.5 + abs(d.z) * across) * 0.5) * 2.0 - 1.0);
    vec3 flip = toWorld(vec3(v.x * cs.x + v.y * cs.y, -v.x * cs.y + v.y * cs.x, -v.z));
    float inside = white.g * (0.35 + 0.35 * frost); // (white light: a warm one comes out of the glass green)
    float sunward = dot(facing, uSunWay);
    vec3 wall = deep * (mix(room(way, 0.12), room(flip, 0.12), smoothstep(0.25, 0.75, zig)) * 0.6 + inside * mix(0.5, 1.0, smoothstep(-0.2, 0.5, sunward)));
    // The rounded edge of the back, seen through the front: dark, with a thin bright line where the sun
    // comes in by it.
    vec3 edge = mix(DEEP, tint * mix(vec3(0.95), tint, 0.35), dyed) * (inside + uWhite.g * 0.1);
    float hair = exp(-pow((over + rim) / max(0.22 * rim, 0.8 * fine), 2.0)) * smoothstep(-0.25, 0.4, lit);
    body = mix(body, edge, lost * 0.9 * (1.0 - side));
    body += mix(vec3(1.0), dye, dyed) * fromBehind * 0.5 * hair * (1.0 - side);
    body = mix(body, wall, side);

    // ---------------------------------------------- type, and what the polish gives back
    body = mix(body, inkColour * (uWhite * 1.35 + fromBehind * 0.2), ink.a);
    float grazing = 1.0 - max(-dot(v, n), 0.0);
    float shine = (0.05 + 0.95 * grazing * grazing * grazing * grazing) * (1.0 - 0.45 * side);
    vec3 back = reflect(way, facing);
    vec2 turning = turned * min(vec2(length(dFdx(n)), length(dFdy(n))), turns);
    float soft = min(0.02 + 0.5 * (turning.x + turning.y), 0.8);
    // A clear slab gives it back twice, from its front and from its back. On a colour it takes some of
    // that colour, for white over orange is peach, and it leaves the type alone, which has to be read.
    vec3 given = room(back, soft) * mix(vec3(1.0), dye, dyed * (1.0 - side) * 0.8);
    float flatly = smoothstep(0.9, 1.0, n.z);
    body = mix(body, given, shine * (1.0 + 0.8 * flatly * (1.0 - dyed)) * (1.0 - 0.9 * max(ink.a, 0.8 * open)) * (1.0 - 0.45 * dyed * flatly));
    // The skylight along the top, sharp on a colour.
    float brow = (h.y - at.y - 0.5 * rim) / max(0.42 * rim, 1.0 / px);
    body += white * 0.5 * exp(-brow * brow) * dyed * (1.0 - side) * (1.0 - smoothstep(0.7, 1.0, abs(at.x / h.x)));
    // The sun along a rounded edge. Where that edge is under a few px across, the line is spread to fit.
    float wide = min(0.02 + 1.2 * dot(turning, turning), 1.0);
    vec3 halfway = normalize(uSunWay - way);
    float line = pow(max(dot(facing, halfway), 0.0), 2.0 / wide) * (0.08 + shine) / wide;
    // And the sun that came in at the back, turned to the visitor by the rounding it leaves by.
    vec3 through = 1.5 * refract(-sunIn, vec3(0.0, 0.0, -1.0), 1.0 / 1.5) + v;
    float thrown = pow(max(dot(n, normalize(through)), 0.0), 10.0) * (1.0 - smoothstep(0.8, 0.985, n.z)) * (1.0 - side);
    body += uSunLight.g * line * 0.9;
    body += mix(vec3(1.0), dye, 0.8 * dyed) * fromBehind * thrown * 0.9;
    // The far edge of the cut side, where the glass turns away.
    body += white * 0.35 * side * smoothstep(0.75, 1.0, grazing);
    body = min(body, vec3(1.25)); // brighter, an edge a pixel wide comes out as a row of beads
    body += vMore.x * tint * (0.6 * side + 0.5 * lost + 0.08);
    // The tick's light goes out through the sheet it is set in, and shows where it meets the edge.
    float ring = (distance(vWorld, uClick.xyz) - uClick.w * 1.7) / (0.05 + 0.12 * uClick.w);
    body += vec3(0.2, 0.95, 0.35) * exp(-ring * ring - uClick.w * 2.4) * frost * (0.3 + 1.6 * max(side, lost));

    if (there < 1.0) body = mix(textureLod(uBack, seenAt(vWorld), 0.0).rgb, body, there);
    // Clear white glass counts as the room it shows, for the frost in front of it: that blurs by distance.
    gl_FragColor = vec4(body, clear.a * (1.0 - dyed) * (1.0 - etched) * (1.0 - side) * (1.0 - lost) * (1.0 - shine));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const MULTIPLY = { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false }

// On a machine drawing the lighter picture the frost is made of half as many looks at what is behind.
// `plain`: each slab in a flat colour of its own, with its type, and nothing seen through it.
export const createPane = (shared, lite, plain = false) => new THREE.ShaderMaterial({ defines: { EVERY: lite ? 2 : 1, PLAIN: Number(plain) }, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...shared, uBack: { value: null } } })

// ---------------------------------------------------------------- what a slab keeps from the glass behind it
// The room's light on the front of a sheet, less what a slab standing close over it takes: soft, in its
// colour, and gone once they are apart.
export const createLee = (shared) => new THREE.ShaderMaterial({
  ...MULTIPLY,
  uniforms: { uHoles: shared.uHoles },
  vertexShader: /* glsl */ `
    ${NUMBERS_IN}
    flat varying vec4 vSize;
    flat varying vec4 vForm;
    flat varying vec4 vTint;
    varying vec2 vAt;
    void main() {
      float wide = 0.012 + iTint.a * 0.7;
      vec2 most = (iForm.y > 0.0 ? vec2(iForm.y + iSize.y) : iSize.xy) + wide;
      vSize = iSize; vForm = iForm; vTint = iTint;
      vAt = position.xy * most;
      vec3 world = placed(vec3(vAt - vec2(0.0, 0.25 * wide), -iSize.z - iTint.a + 0.0006));
      gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
      if (iTint.a > 0.25) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    flat varying vec4 vSize;
    flat varying vec4 vForm;
    flat varying vec4 vTint;
    varying vec2 vAt;
    ${SHAPE}
    void main() {
      vec2 at = vForm.y > 0.0 ? vec2(atan(vAt.x, vAt.y) * vForm.y, length(vAt) - vForm.y) : vAt;
      float wide = 0.012 + vTint.a * 0.7;
      float over = 1.0 - smoothstep(-wide, wide, outline(at, vSize.xy, vSize.w, 0.0));
      float much = 0.62 * over * over * (1.0 - smoothstep(0.02, 0.25, vTint.a));
      gl_FragColor = vec4(mix(vec3(1.0), vec3(0.66, 0.72, 0.8) * mix(vec3(1.0), sqrt(vTint.rgb), 0.65), much), 1.0);
    }
  `,
})

// ---------------------------------------------------------------- what the sun brings through it to the floor
export const createFall = (shared) => new THREE.ShaderMaterial({
  ...MULTIPLY,
  depthTest: false,
  uniforms: { uSunWay: shared.uSunWay, uPrints: shared.uPrints, uFallBox: shared.uFallBox, uHoles: shared.uHoles },
  vertexShader: /* glsl */ `
    ${NUMBERS_IN}
    uniform vec3 uSunWay;
    uniform vec4 uFallBox; // x and z of the piece of floor it is worked out for, and one over its size
    flat varying vec4 vSize;
    flat varying vec4 vForm;
    flat varying vec4 vTint;
    flat varying vec4 vPrint;
    flat varying vec4 vMore;
    flat varying vec2 vThrough;
    varying vec2 vAt;
    varying float vFar;
    void main() {
      vec2 most = (iForm.y > 0.0 ? vec2(iForm.y + iSize.y) : iSize.xy) + 0.06 + iSize.z * 2.5;
      vSize = iSize; vForm = iForm; vTint = iCast; vPrint = iPrint; vMore = iMore;
      vAt = position.xy * most;
      vec3 sun = iRow0.xyz * uSunWay.x + iRow1.xyz * uSunWay.y + iRow2.xyz * uSunWay.z;
      vThrough = sun.xy / sun.z * iSize.z;
      vec3 world = placed(vec3(vAt, 0.0));
      vFar = world.y / uSunWay.y;
      vec2 at = world.xz - uSunWay.xz * vFar;
      gl_Position = vec4((at - uFallBox.xy) * uFallBox.zw * 2.0 - 1.0, 0.0, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    flat varying vec4 vSize;
    flat varying vec4 vForm;
    flat varying vec4 vTint;
    flat varying vec4 vPrint;
    flat varying vec4 vMore;
    flat varying vec2 vThrough;
    varying vec2 vAt;
    varying float vFar;
    uniform sampler2D uPrints;
    ${SHAPE}
    vec2 flatly(vec2 p) { return vForm.y > 0.0 ? vec2(atan(p.x, p.y) * vForm.y, length(p) - vForm.y) : p; }
    void main() {
      // The sun is not a point: an outline is softer the further it has to fall.
      float soft = 0.004 + max(vFar, 0.0) * 0.0105 + vForm.z * 0.014;
      vec2 at = flatly(vAt + vThrough);
      float front = outline(at, vSize.xy, vSize.w, vMore.w);
      float back = outline(flatly(vAt - vThrough), vSize.xy, vSize.w, vMore.w);
      float a = 1.0 - smoothstep(-soft, soft, front), b = 1.0 - smoothstep(-soft, soft, back);
      // Between its two faces the slab sweeps out all that is under it: the nearest it comes, on the
      // way from one to the other.
      float near = min(front, back);
      if (vMore.w > 0.5) for (int i = 1; i < 12; i++) near = min(near, outline(vAt + vThrough * (1.0 - float(i) / 6.0), vSize.xy, vSize.w, 1.0));
      else {
        float from = -1.0, to = 1.0;
        for (int i = 0; i < 7; i++) {
          float third = (to - from) / 3.0;
          if (outline(flatly(vAt + vThrough * (from + third)), vSize.xy, vSize.w, 0.0) < outline(flatly(vAt + vThrough * (to - third)), vSize.xy, vSize.w, 0.0)) to -= third;
          else from += third;
        }
        near = min(near, outline(flatly(vAt + vThrough * 0.5 * (from + to)), vSize.xy, vSize.w, 0.0));
      }
      float any = 1.0 - smoothstep(-soft, soft, near);
      float both = a * b, one = any - both;
      vec3 light = mix(vec3(1.0), vTint.rgb, both);
      light = mix(light, pow(vTint.rgb, vec3(1.2)) * 0.95, one) * mix(1.0, vTint.a, both + one);
      // Its rounded edge gathers some light to a line inside the outline, and throws some just past it.
      float off = (max(front, back) + vForm.x * 0.6 + soft) / (0.004 + soft * 0.9);
      light += both * exp(-off * off) * mix(vec3(1.0), vTint.rgb, 0.75) * 0.5 / (1.0 + soft * 60.0);
      float past = (near - soft * 1.2) / (0.012 + soft * 1.5);
      light += (1.0 - any) * exp(-past * past) * 0.1 * mix(vec3(1.0), vTint.rgb, 0.25);
      if (vMore.y > 0.5) {
        float type = both * printAt(uPrints, vPrint, at, vSize.xy, clamp(log2(soft * 700.0), 0.0, 5.0)).a;
        light = vMore.z > 0.5 ? mix(light, sqrt(vTint.rgb) * 1.04, type) : light * (1.0 - 0.72 * type);
      }
      gl_FragColor = vec4(light, 1.0);
    }
  `,
})

export const createCopy = () => new THREE.ShaderMaterial({
  uniforms: { uFrom: { value: null } },
  depthTest: false,
  depthWrite: false,
  vertexShader: "varying vec2 vUv;\nvoid main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: "varying vec2 vUv;\nuniform sampler2D uFrom;\nvoid main() { gl_FragColor = textureLod(uFrom, vUv, 0.0); }",
})
