// Clear glass with tea in it, drawn by following the light. A vessel is turned, so each of its walls is
// r² = a + b·y + c·y² (a tumbler's a cone, a pot's an ellipsoid) and every crossing is worked out exactly:
// into the glass, through its wall or its thick foot, into the tea, out again. What the light meets on
// the way out is the room as this world lights it: the cloth, the wet stone, the softboxes, the carton,
// and a card of light stood behind the glass where the camera cannot see it, as a photographer puts one
// there, so that tea glows.
//
// The colour in the water is the fluid of veils.js, met where the light goes through each of its sheets;
// the leaves are sheets too, that unroll.
import { CARTON_GLSL, CLOTH_GLSL } from "./light"
import { SHEETS_GLSL } from "./veils"

export const cone = (foot, spread) => [foot * foot, 2 * foot * spread, spread * spread]
export const egg = (radius, middle, high) => [radius * radius * (1 - (middle * middle) / (high * high)), (2 * radius * radius * middle) / (high * high), -(radius * radius) / (high * high)]
export const radiusAt = ([a, b, c], y) => Math.sqrt(Math.max(0, a + b * y + c * y * y))

export const VERTEX = /* glsl */ `
  varying vec3 vAt;
  void main() {
    vec4 at = modelMatrix * vec4(position, 1.0);
    vAt = at.xyz;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`

// The room as a thing of glass sees it from a place, looking one way. `lit`: how much of the card behind;
// `soft`: how blurred the softboxes are, more after every wall the light has met.
export const ROOM = /* glsl */ `
  ${CLOTH_GLSL}
  ${CARTON_GLSL}
  uniform vec3 uTakes;
  uniform vec3 uStands;
  uniform vec4 uCard; // how far behind, how high its middle, half its width, how bright
  uniform float uBrewed;
  vec3 teaRoom(vec3 at, vec3 way, float lit, float soft) {
    vec3 seen;
    if (way.y < -0.0005) {
      vec3 up = vec3(way.x, -way.y, way.z);
      vec3 spot = at + way * (at.y / -way.y);
      float give = 0.03 + 0.97 * pow(1.0 - up.y, 5.0);
      seen = vec3(0.0042, 0.0050, 0.0052) + teaFar(spot, up) * give;
      // The tea's own light on the stone round its foot.
      vec2 off = spot.xz - uStands.xz;
      seen += vec3(1.0, 0.80, 0.54) * exp(-uTakes * 0.6 * uBrewed) * mix(0.010, 0.055, uBrewed) * exp(-dot(off, off) * 2.6);
    } else seen = teaFar(at, way);
    seen += journeyPanels(at, way, soft);
    vec4 box = teaCarton(at, way);
    seen = mix(seen, box.rgb, box.a);
    if (lit > 0.0) {
      vec3 back = normalize(vec3(uStands.x - cameraPosition.x, 0.0, uStands.z - cameraPosition.z));
      float along = dot(way, back);
      if (along > 0.02) {
        vec3 middle = uStands + back * uCard.x + vec3(0.0, uCard.y, 0.0);
        vec3 p = at + way * (dot(middle - at, back) / along) - middle;
        vec2 on = vec2(dot(p.xz, vec2(-back.z, back.x)) / uCard.z - 0.22, p.y / uCard.z);
        float r = dot(on, on);
        seen += lit * uCard.w * vec3(1.0, 0.92, 0.78) * exp(-uTakes * 0.3) * (exp(-r * 1.3) + 0.10 * exp(-r * 0.25));
      }
    }
    return seen;
  }
`

const BENDS = /* glsl */ `
  const float BENDS[4] = float[4](1.0, 1.5, 1.0, 1.333); // the room, glass, the air inside, tea
  const vec2 LOOKS[4] = vec2[4](vec2(-0.125, -0.375), vec2(0.375, -0.125), vec2(0.125, 0.375), vec2(-0.375, 0.125));
`

// `leaves`: how many; `turns`: how many crossings are followed; `looks`: how many rays a pixel, for edges
// as clean as a photograph's.
export const fragment = ({ leaves, turns, looks, head }) => /* glsl */ `
  precision highp float;
  precision highp int;
  varying vec3 vAt;
  uniform vec3 uOuter;
  uniform vec3 uInner;
  uniform vec4 uSpan;   // its foot, its floor inside, the tea's level, its lip
  uniform vec3 uRound;  // how large the rounding is: at the foot, at the floor inside, at the lip
  uniform float uEven;  // how even the tea's colour has grown
  uniform vec2 uStir;   // how much the pour moves the surface, and the clock
  uniform float uFull;  // the level the veils were worked out for
  uniform float uLooks;
  uniform float uInside; // the radius the veils were worked out for
  uniform vec3 uLeafLit;
  uniform sampler2D uVeils;
  ${head}
  ${ROOM}
  ${BENDS}
  const float E = 0.0002;

  float across(vec3 wall, float y) { return sqrt(max(0.0, wall.x + y * (wall.y + wall.z * y))); }
  // Where a line meets a turned wall: the two crossings, nearest first.
  vec2 meets(vec3 o, vec3 d, vec3 wall) {
    float a = dot(d.xz, d.xz) - wall.z * d.y * d.y;
    float b = dot(o.xz, d.xz) - d.y * (0.5 * wall.y + wall.z * o.y);
    float c = dot(o.xz, o.xz) - wall.x - o.y * (wall.y + wall.z * o.y);
    a = abs(a) < 1e-5 ? 1e-5 : a;
    float s = b * b - a * c;
    if (s < 0.0) return vec2(1e5, -1e5);
    s = sqrt(s);
    vec2 t = vec2(-b - s, -b + s) / a;
    return t.x < t.y ? t : t.yx;
  }
  // How sharply the glass last met is rounded there (1 over the radius): in a tight round a whole softbox
  // is squeezed into less than a pixel, so it is blurred as far as it is squeezed.
  float curl = 0.0;
  float rolled(vec3 p, float s) { return step(0.001, abs(s)) / (p.y > 0.5 * uSpan.w ? uRound.z : uRound.x); }
  vec3 square(vec3 p, vec3 wall) { return normalize(vec3(p.x, -(0.5 * wall.y + wall.z * p.y), p.z)); }
  // Every edge of blown glass is rolled over: the surface turns there though the wall is worked out sharp.
  vec3 outside(vec3 p) {
    vec3 n = square(p, uOuter);
    float s = clamp(1.0 - (uSpan.w - p.y) / uRound.z, 0.0, 1.0) - clamp(1.0 - (p.y - uSpan.x) / uRound.x, 0.0, 1.0);
    curl = rolled(p, s);
    return normalize(vec3(n.xz * sqrt(1.0 - s * s), n.y + s).xzy);
  }
  vec3 inside(vec3 p) {
    vec3 n = -square(p, uInner);
    float s = max(clamp(1.0 - (uSpan.w - p.y) / uRound.z, 0.0, 1.0), clamp(1.0 - (p.y - uSpan.y) / uRound.y, 0.0, 1.0));
    curl = rolled(p, s);
    return normalize(vec3(n.xz * sqrt(1.0 - s * s), n.y + s).xzy);
  }
  vec3 bottom(vec3 p) {
    float r = length(p.xz);
    float e = clamp((r - across(uInner, uSpan.y) + uRound.y) / uRound.y, 0.0, 0.98);
    curl = rolled(p, e);
    vec3 n = vec3(-p.xz / max(r, 1e-4) * e, sqrt(1.0 - e * e));
    return normalize(vec3(n.x - p.x * 0.5, n.z, n.y - p.z * 0.5));
  }
  vec3 underneath(vec3 p) {
    float r = length(p.xz);
    float e = clamp((r - across(uOuter, uSpan.x) + uRound.x) / uRound.x, 0.0, 0.98);
    curl = rolled(p, e);
    vec2 out_ = p.xz / max(r, 1e-4) * e;
    return vec3(out_.x, -sqrt(1.0 - e * e), out_.y);
  }
  vec3 lip(vec3 p) {
    float r = length(p.xz);
    float a = across(uInner, uSpan.w), b = across(uOuter, uSpan.w);
    float e = clamp((2.0 * r - a - b) / (b - a), -0.98, 0.98);
    curl = 1.0 / uRound.z;
    vec2 out_ = p.xz / max(r, 1e-4) * e;
    return vec3(out_.x, sqrt(1.0 - e * e), out_.y);
  }
  // The tea's surface: it climbs the glass a little where they meet, and the pour sends rings over it.
  vec3 surface(vec3 p) {
    float r = length(p.xz);
    vec2 out_ = p.xz / max(r, 1e-4);
    float climb = (1.0 - smoothstep(0.0, 0.06, across(uInner, p.y) - r));
    float rings = uStir.x * (0.16 * sin(r * 62.0 - uStir.y * 11.0) + 0.10 * sin(p.x * 41.0 + p.z * 23.0 + uStir.y * 7.0));
    curl = 0.0;
    float rest = 0.010 * sin(p.x * 13.0 + uStir.y * 0.9) + 0.008 * sin(p.z * 17.0 - uStir.y * 0.7);
    return normalize(vec3(out_ * (rings - climb * climb * 1.5) + rest, 1.0).xzy);
  }

  ${SHEETS_GLSL}
  uniform vec4 uLeaf[${leaves * 4}];
  uniform vec3 uLeafEdge;
  // The air the falling water takes down with it: bubbles under where it comes in, each a bright ring.
  float bubbles(vec3 p, float which, float fine) {
    float deep = uSpan.z - p.y;
    vec2 grid = vec2(p.x, p.y - uStir.y * (0.10 + 0.05 * which)) * fine + which * 17.0;
    ivec2 id = ivec2(floor(grid));
    float own = teaCell(id), size = 0.13 + 0.27 * own * own;
    vec2 off = fract(grid) - 0.5 - (vec2(teaCell(id + 91), teaCell(id + 47)) - 0.5) * (0.92 - 2.0 * size);
    float r = length(off) / size, across_ = (p.x - 0.02) / (0.05 + 0.32 * deep);
    float many = uStir.x * exp(-across_ * across_) * (1.0 - smoothstep(0.06, 0.66, deep));
    float glint = (1.0 - smoothstep(0.1, 0.5, length(off / size - vec2(-0.35, 0.4))));
    return (1.0 - smoothstep(0.86, 1.0, r)) * (0.10 + 0.55 * smoothstep(0.55, 0.92, r) + glint) * smoothstep(0.0, 0.12, many - 0.9 * teaCell(id + 23));
  }
  // How much of the tea's colour the ray goes through while it is still in veils, as metres of brewed
  // tea; and in air, the bubbles on the way.
  float veils(vec3 o, vec3 d, float far, inout float air) {
    float sum = 0.0;
    if (abs(d.z) > 0.05) for (int i = 0; i < 4; i++) {
      float k = (SHEETS[i] * uInside - o.z) / d.z;
      if (k <= 0.0 || k >= far) continue;
      vec3 p = o + d * k;
      vec2 on = vec2(0.5 + 0.5 * p.x / (across(uInner, p.y) * WIDE[i]), (p.y - uSpan.y) / (uFull - uSpan.y));
      sum += textureLod(uVeils, on, 0.0)[i];
      if (uStir.x > 0.01) air += (1.0 - air) * max(bubbles(p, float(i), 30.0), 0.8 * bubbles(p + 0.31, float(i) + 0.5, 56.0));
    }
    return sum * 0.34;
  }
  // A leaf is a sheet, rolled, twisted and bent along its length: how far a place is off it, and
  // where on it that is (along and across, metres). Dry, it is wound tightest at its ends, and crooked.
  float sheet(vec3 q, vec4 how, float half_, out vec2 on) {
    float dry = 1.0 - how.w, tip = q.x / half_;
    q.yz -= vec2(how.z * q.x * q.x * 0.5, 0.0) + dry * 0.007 * vec2(sin(q.x * 44.0 + how.y), cos(q.x * 57.0 + how.y * 2.0));
    how.x *= 1.0 + dry * 3.0 * tip * tip * tip * tip;
    float a = how.y * q.x, c = cos(a), s = sin(a);
    q.yz = vec2(q.y * c + q.z * s, q.z * c - q.y * s);
    // Its sides are lifted from the rib, and their edges wave.
    q.y -= how.w * (0.24 * abs(q.z) + 0.30 * q.z * sin(q.x * 58.0 + how.y * 9.0) * smoothstep(0.0, 0.05, abs(q.z)));
    on = vec2(q.x, atan(q.z * how.x, 1.0 - q.y * how.x) / how.x);
    return 0.5 * how.x * (q.y * q.y + q.z * q.z) - q.y;
  }
  // What the leaves in the way let through; what the light in front of them shows goes into lit.
  vec3 leaves(vec3 o, vec3 d, float far, inout vec3 lit) {
    vec3 pass = vec3(1.0);
    for (int i = 0; i < ${leaves}; i++) {
      vec4 a = uLeaf[i * 4], b = uLeaf[i * 4 + 1], c = uLeaf[i * 4 + 2], how = uLeaf[i * 4 + 3];
      vec3 to = a.xyz - o;
      float mid = dot(to, d);
      float off = a.w * a.w - dot(to, to) + mid * mid;
      if (off <= 0.0) continue;
      off = sqrt(off);
      vec3 side = cross(b.xyz, c.xyz);
      vec3 q = -vec3(dot(to, b.xyz), dot(to, c.xyz), dot(to, side));
      vec3 w = vec3(dot(d, b.xyz), dot(d, c.xyz), dot(d, side));
      // Rolled up it is a thin thing: only the part of the way that passes close to its middle line.
      float reach = min(2.6 / how.x + abs(how.z) * b.w * b.w * 0.5, c.w + 0.5 * how.x * c.w * c.w + abs(how.z) * b.w * b.w * 0.5) + 0.004 + 0.007 * (1.0 - how.w);
      float ra = dot(w.yz, w.yz), rb = dot(q.yz, w.yz), rc = dot(q.yz, q.yz) - reach * reach;
      float rs = rb * rb - ra * rc;
      if (rs <= 0.0) continue;
      rs = sqrt(rs) / max(ra, 1e-5);
      float t0 = max(max(mid - off, -rb / max(ra, 1e-5) - rs), 0.0), t1 = min(min(mid + off, -rb / max(ra, 1e-5) + rs), far);
      if (t1 <= t0) continue;
      float stride = (t1 - t0) / 12.0;
      vec2 on, before;
      float was = sheet(q + w * t0, how, b.w, before);
      for (int j = 1; j <= 12; j++) {
        float t = t0 + stride * float(j);
        float now = sheet(q + w * t, how, b.w, on);
        if (was * now < 0.0) {
          float k = was / (was - now);
          vec2 at = mix(before, on, k);
          float tip = at.x / b.w;
          // Its outline: broadest below the middle, drawn to a point, its edge finely toothed.
          float wide = c.w * pow(max(0.0, 1.0 - tip * tip), 0.72) * (1.0 - 0.22 * tip) * (1.0 + 0.10 * abs(fract(at.x * 80.0) - 0.5) + 0.13 * teaNoise(vec2(at.x * 26.0 + float(i) * 7.0, sign(at.y) * 3.0)));
          float inset = wide - abs(at.y);
          float cover = smoothstep(0.0, 0.0035, inset);
          if (cover > 0.0) {
            float rib = (1.0 - smoothstep(0.0010, 0.0030, abs(at.y) + 0.0012 * (tip + 1.0)));
            float lean = at.x - abs(at.y) * 0.85 + 0.004 * teaNoise(at * 70.0);
            float vein = (1.0 - smoothstep(0.02, 0.11, abs(fract(lean * 46.0) - 0.5))) * smoothstep(0.0, 0.3, inset / wide) * (1.0 - rib);
            float edge = (1.0 - smoothstep(0.0, 0.010, inset));
            // Between the veins the leaf is blistered, thicker here and thinner there.
            float thick = 0.62 + 0.42 * teaNoise(at * vec2(95.0, 130.0) + float(i) * 9.0) + 0.5 * teaNoise(at * 28.0 + float(i) * 5.0);
            vec3 open = mix(uLeafLit, uLeafEdge, 0.6 * edge) * (1.0 - 0.24 * vein) * (1.0 - 0.6 * rib) * exp(-0.75 * thick);
            vec3 through = mix(vec3(0.016, 0.010, 0.006), open, how.w * how.w);
            // From the front it is wet, and lit a little: brown while it is dry, its own colour open.
            vec3 h = q + w * (t - stride * (1.0 - k));
            vec2 skip;
            vec3 face = vec3(sheet(h + vec3(0.002, 0.0, 0.0), how, b.w, skip), sheet(h + vec3(0.0, 0.002, 0.0), how, b.w, skip), sheet(h + vec3(0.0, 0.0, 0.002), how, b.w, skip)) - sheet(h, how, b.w, skip);
            face = normalize(b.xyz * face.x + c.xyz * face.y + side * face.z);
            face *= dot(face, d) > 0.0 ? -1.0 : 1.0;
            float key = max(0.0, dot(face, vec3(-0.45, 0.55, 0.70)));
            float shine = pow(max(0.0, dot(face, normalize(vec3(-0.45, 0.55, 0.70) - d))), 40.0) + 0.8 * pow(max(0.0, dot(face, normalize(vec3(0.50, 0.55, -0.67) - d))), 14.0);
            vec3 front = mix(vec3(0.120, 0.066, 0.032) * (0.7 + 0.5 * teaNoise(at * 90.0 + float(i))), uLeafLit * 0.11 * (1.0 - 0.3 * vein), how.w) * (0.08 + 1.1 * key) + mix(vec3(0.17, 0.13, 0.085), vec3(0.034, 0.030, 0.018), how.w) * shine;
            lit += cover * pass * front * exp(-uTakes * uBrewed * t);
            pass *= mix(vec3(1.0), through, cover);
          }
        }
        was = now;
        before = on;
      }
    }
    return pass;
  }

  // One ray: what it brings, and how much of what stands behind it hides.
  // fine: how wide a pixel is, a metre off.
  vec4 follow(vec3 eye, vec3 d, float fine) {
    vec3 first = d;
    // Where it comes in: through the side, over the lip, or from below.
    vec3 o, normal = vec3(0.0, 1.0, 0.0);
    int place = 0, next = 1;
    bool met = true;
    float t = meets(eye, d, uOuter).x;
    o = eye + d * t;
    if (t < 1e4 && o.y <= uSpan.w && o.y >= uSpan.x) normal = outside(o);
    else {
      float end = d.y < 0.0 ? uSpan.w : uSpan.x;
      t = (end - eye.y) / d.y;
      o = eye + d * t;
      met = t > 0.0 && length(o.xz) < across(uOuter, end);
      if (d.y < 0.0 && length(o.xz) < across(uInner, uSpan.w)) next = 2;
      normal = d.y > 0.0 ? underneath(o) : next == 2 ? normal : lip(o);
    }
    fine *= t;
    vec3 pass = vec3(1.0), sum = vec3(0.0);
    float lit = 0.0, done = 0.0, soft = 0.0, dry = 1.0;
    for (int i = 0; i < ${turns} && met; i++) {
      // Through the skin between what it is in and what it comes to.
      if (dot(normal, d) > 0.0) normal = -normal;
      float bend = BENDS[place] / BENDS[next];
      float c = clamp(-dot(normal, d), 0.0, 1.0);
      float s2 = bend * bend * (1.0 - c * c);
      float round_ = sqrt(0.45 * fine * curl);
      if (s2 >= 1.0) {
        // Light caught in the thick foot goes round it finer than a pixel: softer and less each time.
        d = reflect(d, normal);
        soft += 0.35;
        pass *= 0.68;
      } else {
        float e = sqrt(1.0 - s2);
        float rs = (bend * c - e) / (bend * c + e), rp = (c - bend * e) / (c + bend * e);
        float give = bend == 1.0 ? 0.0 : 0.5 * (rs * rs + rp * rp);
        // (From inside it is held down: just short of being caught, light flares in a line finer than a pixel.)
        if (i < 3 && give > 0.0) sum += pass * (i > 0 ? min(give, 0.16) : give) * (place + next == 5 ? 0.35 : 1.0) * teaRoom(o + uStands, reflect(d, normal), 0.0, max(0.02 + 0.16 * float(i), round_));
        pass *= 1.0 - give;
        d = normalize(bend * d + (bend * c - e) * normal);
        place = next;
      }
      if (place == 0) { done = 1.0; break; }
      soft += 0.10 + 0.5 * round_;
      // On to the next.
      float far = 1e5;
      next = 0;
      vec2 hollow = meets(o, d, uInner);
      if (place == 1) {
        float k = meets(o, d, uOuter).y;
        if (k > E) { far = k; normal = outside(o + d * k); }
        k = hollow.x > E ? hollow.x : hollow.y;
        float y = o.y + d.y * k;
        if (k > E && k < far && y > uSpan.y && y < uSpan.w) { far = k; next = 2; normal = inside(o + d * k); }
        if (d.y > 0.0) {
          k = (uSpan.y - o.y) / d.y;
          vec3 p = o + d * k;
          if (k > E && k < far && length(p.xz) < across(uInner, uSpan.y)) { far = k; next = 2; normal = bottom(p); }
          k = (uSpan.w - o.y) / d.y;
          if (k > E && k < far) { far = k; next = 0; normal = lip(o + d * k); }
        } else {
          k = (uSpan.x - o.y) / d.y;
          if (k > E && k < far) { far = k; next = 0; normal = underneath(o + d * k); }
        }
        far = min(far, 4.0);
        pass *= exp(-vec3(0.34, 0.10, 0.17) * far);
        o += d * far;
        if (next == 2 && o.y < uSpan.z) next = 3;
      } else {
        far = max(hollow.y, E);
        next = 1;
        normal = inside(o + d * far);
        float k;
        if (d.y < 0.0) {
          k = (uSpan.y - o.y) / d.y;
          if (k > E && k < far) { far = k; normal = bottom(o + d * k); }
        } else {
          k = (uSpan.w - o.y) / d.y;
          if (k > E && k < far) { far = k; next = 0; normal = vec3(0.0, 1.0, 0.0); }
        }
        k = (uSpan.z - o.y) / d.y;
        if (k > E && k < far && uSpan.z > uSpan.y + 0.004) { far = k; next = place == 3 ? 2 : 3; normal = surface(o + d * k); }
        far = min(far, 4.0);
        float depth = 0.0, deep = 0.0;
        if (place == 3) {
          depth = far;
          dry = 0.0;
          float air = 0.0, thin = 0.0;
          // A veil is strong tea, and there is little of it yet: deep in colour, with less light in it.
          if (uEven < 1.0) {
            thin = veils(o, d, far, air);
            depth = mix(thin, far, uEven);
            thin *= 1.0 - uEven;
          }
          // The card behind shows by the colour in the way: clear water shows the room, and as the tea
          // spreads the glass lights up.
          lit += (1.0 - lit) * (1.0 - exp(-depth * 3.6));
          // What little is scattered on the way: brewed tea is never quite clear, and air is bright.
          sum += pass * exp(-uTakes * 0.45) * 0.035 * (1.0 - exp(-depth * 2.0));
          sum += pass * exp(-uTakes * depth * 0.5) * vec3(0.66, 0.57, 0.44) * air;
          pass *= 1.0 - 0.6 * air;
          deep = 2.0 * thin;
        }
        vec3 shown = vec3(0.0), let_ = leaves(o, d, far, shown);
        sum += pass * shown;
        pass *= let_;
        pass *= exp(-uTakes * (depth + deep));
        o += d * far;
      }
    }
    // Light that has hardly been turned shows what stands behind, as it is.
    float bent = 1.0 - dot(d, first);
    float clear = done * dry * (1.0 - smoothstep(0.004, 0.02, bent));
    sum += pass * (1.0 - clear) * teaRoom(o + uStands, d, lit, max(0.02, soft - 0.2)) * mix(0.35, 1.0, done);
    return met ? vec4(sum, 1.0 - clear * dot(pass, vec3(0.3333))) : vec4(0.0);
  }

  void main() {
    vec3 eye = cameraPosition - uStands;
    vec3 d = normalize(vAt - cameraPosition), right = dFdx(d), down = dFdy(d);
    vec4 all = vec4(0.0);
    for (int k = 0; k < ${looks}; k++) {
      if (float(k) >= uLooks) break;
      vec2 off = uLooks > 1.5 ? LOOKS[k] : vec2(0.0);
      vec4 one = follow(eye, normalize(d + right * off.x + down * off.y), length(right));
      // Held to what a picture can show, or one ray in four on a lamp would stand as a speck.
      all += vec4(one.rgb * min(1.0, 1.25 / max(max(one.r, one.g), max(one.b, 1e-4))), one.a);
    }
    gl_FragColor = all / uLooks;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
