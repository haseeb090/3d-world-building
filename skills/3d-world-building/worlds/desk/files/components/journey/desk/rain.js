// The window: a town at evening, seen far out of focus through glass with rain on it.
import * as THREE from "three"
import { SECONDS } from "../world/style"
import { LAMP, WINDOW } from "./plan"
import { drawn } from "./stuff"

// The town is far enough off to stand still however the visitor moves, so it is one picture, looked up
// by the way one looks: across and up from straight ahead, as slopes. This is how much it holds.
const VIEW = [-1.5, -0.42, 3, 1.2] // left, foot, wide, high

function seeded(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), state | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Every light is a soft-edged disc, all of one size, a little brighter at its rim, as a lens leaves
// them. They stand where a town's do: strings of them along streets, some windows, a few signs.
function lights() {
  const random = seeded(77)
  const out = []
  const tint = { gold: [1.0, 0.72, 0.3], cream: [1.0, 0.88, 0.62], white: [0.72, 0.9, 1.0], aqua: [0.16, 0.74, 0.8], leaf: [0.12, 0.76, 0.42] }
  const put = (x, y, kind, power, size = 1) => out.push([x, y, 0.0215 * size, ...tint[kind].map((value) => value * power)])
  const street = (x0, y0, x1, y1, count, kinds, power) => {
    for (let at = 0; at < count; at++) {
      const u = (at + random() * 0.5) / count
      put(x0 + (x1 - x0) * u ** 1.25 + (random() - 0.5) * 0.02, y0 + (y1 - y0) * u ** 1.25 + (random() - 0.5) * 0.012, kinds[Math.floor(random() * kinds.length)], power * (0.45 + random() * 0.75), 0.85 + random() * 0.25)
    }
  }
  street(-1.2, 0.02, -0.2, 0.1, 17, ["gold", "gold", "cream"], 0.75)
  street(-0.42, -0.03, 0.34, 0.16, 20, ["gold", "cream", "gold", "white"], 1.15)
  street(0.1, 0.0, 1.3, 0.07, 24, ["cream", "gold", "white", "aqua"], 0.8)
  street(-0.9, 0.12, 0.1, 0.21, 12, ["gold", "gold", "aqua"], 0.42)
  street(0.3, 0.13, 1.1, 0.22, 11, ["gold", "aqua", "gold"], 0.42)
  for (let at = 0; at < 30; at++) put(-1.3 + random() * 2.6, 0.0 + random() ** 1.6 * 0.2, ["gold", "gold", "leaf", "aqua"][Math.floor(random() * 4)], 0.14 + random() * 0.4, 0.8 + random() * 0.35)
  for (const [x, y, kind, power] of [[-0.31, 0.035, "leaf", 0.9], [-0.18, 0.02, "aqua", 0.9], [0.23, 0.06, "aqua", 1.1], [0.05, 0.118, "leaf", 0.8], [0.52, 0.035, "leaf", 0.8], [0.71, 0.09, "aqua", 0.8], [-0.62, 0.075, "aqua", 0.7], [0.36, 0.1, "white", 1.0]]) put(x, y, kind, power, 1.1)
  return out
}

export function drawTown(gl) {
  const [wide, high] = [2048, 820]
  const all = lights()
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute("aPlace", new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap(([x, y, r]) => [x, y, r])), 3))
  geometry.setAttribute("aTint", new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap((one) => one.slice(3))), 3))
  geometry.instanceCount = all.length
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    uniforms: { uView: { value: new THREE.Vector4(...VIEW) } },
    vertexShader: /* glsl */ `
      in vec3 position; in vec3 aPlace; in vec3 aTint; uniform vec4 uView; out vec2 vAt; out vec3 vTint;
      void main() { vAt = position.xy * 1.15; vTint = aTint; vec2 on = (aPlace.xy + vAt * aPlace.z - uView.xy) / uView.zw; gl_Position = vec4(on * 2.0 - 1.0, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      precision highp float; in vec2 vAt; in vec3 vTint; out vec4 outColor;
      void main() { float r = length(vAt); float disc = 1.0 - smoothstep(0.93, 1.05, r); outColor = vec4(vTint * disc * (0.62 + 0.38 * smoothstep(0.55, 0.96, r)), 0.0); }`,
  })
  return drawn(gl, wide, high, /* glsl */ `
    uniform vec4 uView;
    void main() {
      vec2 at = uView.xy + vAt * uView.zw;
      // The last of the light, low and to the right; hills in front of it, and nearer ones darker.
      vec3 sky = mix(vec3(0.085, 0.2, 0.3), vec3(0.012, 0.032, 0.068), smoothstep(0.02, 0.62, at.y));
      sky += vec3(0.06, 0.1, 0.1) * exp(-pow((at.x - 0.35) / 0.8, 2.0)) * exp(-pow(max(at.y, 0.0) / 0.16, 2.0));
      vec2 free = vec2(4096.0);
      sky *= 0.86 + 0.34 * heaped(vec2(at.x * 1.4 + 3.0, at.y * 4.5), free, 3.0);
      float far = 0.2 + 0.07 * sin(at.x * 2.1 + 0.4) + 0.03 * sin(at.x * 5.3 + 2.0);
      float near = 0.055 + 0.05 * sin(at.x * 1.7 + 2.4) + 0.02 * sin(at.x * 6.1);
      vec3 col = mix(sky, vec3(0.016, 0.043, 0.064), 1.0 - smoothstep(far - 0.03, far + 0.03, at.y));
      col = mix(col, vec3(0.008, 0.022, 0.034), 1.0 - smoothstep(near - 0.045, near + 0.045, at.y));
      outColor = vec4(col, 1.0);
    }`, { type: THREE.HalfFloatType, mips: true, over: new THREE.Mesh(geometry, material), uniforms: { uView: { value: new THREE.Vector4(...VIEW) } } })
}

// Drops that hang on the glass, as a tile of it: which way each faces (r, g), how much of a drop is
// there (b) and how near its edge (a). `fine` has the small ones, which are lost at a distance.
const BEADS = 3.4 // metres the tile covers
export const drawBeads = (gl, fine) => drawn(gl, 2048, 2048, /* glsl */ `
  void main() {
    vec4 best = vec4(0.5, 0.5, 0.0, 0.0);
    for (int layer = 0; layer < 3; layer++) {
      float f = float(layer);
      ${fine ? "float grid = layer == 0 ? 46.0 : layer == 1 ? 71.0 : 112.0, there = layer == 0 ? 0.26 : layer == 1 ? 0.3 : 0.34;" : "float grid = layer == 0 ? 11.0 : layer == 1 ? 17.0 : 27.0, there = layer == 0 ? 0.13 : layer == 1 ? 0.12 : 0.12;"}
      f += ${fine ? "3.0" : "0.0"};
      vec2 p = vAt * grid, i = floor(p);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 cell = i + vec2(x, y), key = mod(cell, grid);
        vec2 own = dice(key, 3.0 + f * 5.0), more = dice(key, 4.0 + f * 5.0);
        if (dice(key, 5.0 + f * 5.0).x > there) continue;
        float r = 0.13 + 0.2 * more.x * more.x;
        vec2 d = p - cell - mix(vec2(r), vec2(1.0 - r), own);
        // None is quite round: the wet glass holds some of its edge, and its weight draws it down.
        float a = atan(d.y, d.x);
        float uneven = 1.0 + 0.09 * sin(a * 2.0 + more.y * 6.3) + 0.06 * sin(a * 3.0 + own.x * 6.3);
        d.y *= d.y > 0.0 ? 0.84 : 1.04;
        float off = length(d) / (r * uneven);
        if (off < 1.0) {
          float in2 = 1.0 - smoothstep(0.9, 1.0, off);
          if (in2 >= best.z) best = vec4(d / (r * uneven) * 0.5 + 0.5, in2, off);
        }
      }
    }
    outColor = best;
  }`, { repeat: true })

export function rainMaterial(town, beads, mist, grit) {
  const [fx, , fz] = LAMP.shade
  return new THREE.ShaderMaterial({
    uniforms: {
      uTown: { value: town }, uBeads: { value: beads }, uMist: { value: mist }, uGrit: { value: grit }, uSeconds: SECONDS,
      uView: { value: new THREE.Vector4(...VIEW) }, uShade: { value: new THREE.Vector4(fx, LAMP.shade[1], 2 * WINDOW.z - fz, LAMP.high) }, uLong: { value: LAMP.long / 2 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPane;
      void main() { vPane = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vPane, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTown;
      uniform sampler2D uBeads;
      uniform sampler2D uMist;
      uniform sampler2D uGrit;
      uniform float uSeconds;
      uniform vec4 uView;
      uniform vec4 uShade;
      uniform float uLong;
      varying vec3 vPane;
      vec3 town(vec2 look, float lod) { return textureLod(uTown, clamp((look - uView.xy) / uView.zw, 0.002, 0.998), lod).rgb; }
      vec2 pick(vec2 cell, float seed) {
        uvec2 v = uvec2(ivec2(cell) + ivec2(4096 + int(seed) * 57, 4096 + int(seed) * 131));
        v = v * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v.y += v.x * 1664525u;
        return vec2(v ^ (v >> 16u)) / 4294967295.0;
      }
      // One column of a sheet of glass and the drop that runs down it: it hangs, gathers, runs a way
      // and hangs again. Gives which way the water faces, how much of it there is, and how clear the
      // drop has wiped the glass behind it.
      vec4 runs(vec2 p, float wide, float seed, out float wiped) {
        wiped = 0.0;
        float column = floor(p.x / wide);
        vec4 found = vec4(0.0);
        for (int side = -1; side <= 1; side++) {
          float which = column + float(side);
          vec2 own = pick(vec2(which, seed), 1.0), more = pick(vec2(which, seed), 2.0);
          float takes = 17.0 + 22.0 * own.x;
          float clock = uSeconds / takes + own.y * 7.0;
          float turn = floor(clock), t = clock - turn;
          vec2 now = pick(vec2(which, turn), 3.0 + seed);
          if (now.y < 0.24) continue;
          const float HIGH = 9.4;
          // Four falls and four rests.
          float step4 = t * 4.0, fall = floor(step4), part = step4 - fall;
          float gone = (fall + smoothstep(0.35 + 0.3 * more.x, 1.0, part)) / 4.0;
          float y = 9.8 - gone * HIGH - 0.02 * part;
          float hurry = smoothstep(0.35 + 0.3 * more.x, 0.7, part) * (1.0 - smoothstep(0.75, 1.0, part));
          float x = (which + 0.24 + 0.52 * now.x) * wide;
          float wander = 0.05 * sin(p.y * 1.9 + own.x * 40.0) + 0.02 * sin(p.y * 5.3 + own.y * 50.0);
          float r = 0.052 + 0.03 * more.y;
          vec2 d = vec2(p.x - x - wander, p.y - y);
          vec2 shape = vec2(d.x, d.y > 0.0 ? d.y / (1.35 + 1.9 * hurry) : d.y) / r;
          float off = length(shape);
          float head = 1.0 - smoothstep(0.9, 1.0, off);
          if (head > found.z) found = vec4(shape, head, off);
          // Its trail: glass wiped clear, and small drops left hanging in it.
          float above = step(0.0, d.y) * (1.0 - smoothstep(0.0, 3.6, d.y));
          float path = (1.0 - smoothstep(r * 0.55, r * 0.95, abs(d.x))) * above;
          wiped = max(wiped, path);
          float every = 0.15 + 0.08 * own.x;
          float row = floor(p.y / every);
          vec2 left = pick(vec2(which, row), 9.0 + seed);
          float small = r * (0.2 + 0.34 * left.x) * smoothstep(0.0, 0.25, d.y) * (1.0 - smoothstep(1.4, 3.4, d.y));
          vec2 e = vec2(d.x - (left.y - 0.5) * r * 0.5, p.y - (row + 0.5) * every);
          if (small > 0.002) {
            float near = length(e) / small;
            float bead = 1.0 - smoothstep(0.88, 1.0, near);
            if (bead > found.z) found = vec4(e / small, bead, near);
          }
        }
        return found;
      }
      void main() {
        vec3 way = normalize(vPane - cameraPosition);
        vec2 look = way.xy / max(-way.z, 0.05);
        vec2 p = vPane.xy;
        float px = max(length(dFdx(vPane)), length(dFdy(vPane)));

        // The bare glass: the town, softened by a breath of damp that lies thickest low on each pane.
        float damp = (0.42 + 0.6 * (1.0 - smoothstep(0.0, 0.95, (p.y - ${WINDOW.sill.toFixed(2)}) / 2.6))) * (0.45 + 0.8 * texture2D(uGrit, p * 0.11).r);
        float wipedA, wipedB;
        vec4 one = runs(p, 0.62, 1.0, wipedA);
        vec4 two = runs(p + vec2(0.27, 3.1), 0.43, 2.0, wipedB);
        float wiped = max(wipedA, wipedB);
        damp *= 1.0 - wiped;
        vec3 seen = mix(town(look, 0.0), town(look, 5.4) * 0.95 + vec3(0.008, 0.024, 0.032), clamp(damp, 0.0, 0.75));

        // What hangs on it, less where a drop has run.
        vec2 tile = p / ${BEADS.toFixed(2)};
        float dry = 1.0 - smoothstep(0.1, 0.5, wiped);
        vec4 hang = texture2D(uBeads, tile);
        vec4 drop = vec4(hang.xy * 2.0 - 1.0, hang.z * dry, hang.w);
        vec4 tiny = texture2D(uMist, tile * 1.31 + 0.2);
        tiny.z *= dry * (1.0 - smoothstep(0.0022, 0.0055, px));
        if (tiny.z > drop.z) drop = vec4(tiny.xy * 2.0 - 1.0, tiny.zw);
        if (one.z > drop.z) drop = one;
        if (two.z > drop.z) drop = two;

        // A drop is a small strong lens: it holds the whole view, upside down.
        float lens = smoothstep(0.0, 0.6, drop.w);
        vec2 upside = vec2(look.x * 0.4, 0.13) - drop.xy * vec2(0.62, 0.34) * (0.7 + 0.5 * drop.w * drop.w);
        float lod = clamp(log2(0.5 * 2048.0 / 3.0 * px / 0.05), 0.0, 7.0);
        vec3 held = town(upside, lod) * 1.25;
        // Toward its edge it turns the dark of the room into view, thinly, and at its head the lamp shows.
        held *= 1.0 - 0.82 * smoothstep(0.72, 1.0, drop.w);
        held += vec3(0.03, 0.055, 0.07) * (0.5 + 0.5 * drop.y) * (1.0 - smoothstep(0.6, 1.0, drop.w));
        vec2 lit = drop.xy - vec2(clamp((uShade.x - p.x) * 0.12, -0.45, 0.45), 0.42);
        held += vec3(1.0, 0.94, 0.78) * 1.5 * (1.0 - smoothstep(0.06, 0.16, length(lit * vec2(1.0, 1.4)))) * (1.0 - smoothstep(0.0022, 0.005, px));
        // From across the room a drop is too small to look into: it only keeps back the light behind it.
        held = mix(held, seen * (0.5 + 0.35 * drop.w), smoothstep(0.003, 0.0085, px));
        vec3 all = mix(seen, held, drop.z);

        // The lamp gives itself back in the pane, faintly, and soft: it stands as far behind the
        // glass as the lamp does before it.
        vec3 there = cameraPosition + way * ((uShade.z - cameraPosition.z) / min(way.z, -0.001));
        vec2 q = vec2((there.x - uShade.x) / uLong, (there.y - uShade.y) / uShade.w);
        float glass = (1.0 - smoothstep(0.7, 1.16, pow(pow(abs(q.x), 2.6) + pow(max(q.y, 0.0), 2.2), 0.42))) * smoothstep(-0.12, 0.12, q.y);
        float foot = exp(-pow(q.y / 0.1, 2.0)) * (1.0 - smoothstep(0.72, 1.06, abs(q.x)));
        all += (vec3(0.01, 0.3, 0.14) * glass * exp(-q.x * q.x * 1.6) + vec3(0.42, 0.42, 0.33) * foot) * 0.3 * (1.0 - 0.7 * drop.z);

        gl_FragColor = vec4(all, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

// The panes, one sheet behind the frame.
export const paneShape = () => new THREE.PlaneGeometry(WINDOW.to - WINDOW.from, WINDOW.top - WINDOW.sill).translate((WINDOW.from + WINDOW.to) / 2, (WINDOW.top + WINDOW.sill) / 2, WINDOW.z)
