// What the desk's own things are made of: pictures of stuff drawn once on the graphics card as the
// scene loads (nothing is downloaded), and the way the world's own material is added to.
import * as THREE from "three"
import { drawOnce } from "../world/once"
import { inWorld } from "../world/style"
import { whole } from "../world/surfaces"
import { BULB, LAMP, TOP, WINDOW } from "./plan"

// Noise that joins its own far side after `wrap` of its cells, from a hash that is the same on
// every machine (whole numbers, no sines).
const NOISE = /* glsl */ `
  uvec2 stir(uvec2 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * 1664525u; v.y += v.x * 1664525u;
    v ^= v >> 16u;
    v.x += v.y * 1664525u; v.y += v.x * 1664525u;
    return v ^ (v >> 16u);
  }
  vec2 dice(vec2 cell, float seed) { return vec2(stir(uvec2(ivec2(cell) + ivec2(int(seed) * 57 + 4096, int(seed) * 131 + 4096)))) / 4294967295.0; }
  float value(vec2 p, vec2 wrap, float seed) {
    vec2 i = floor(p), f = p - i;
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec2 a = mod(i, wrap), b = mod(i + 1.0, wrap);
    #define SLOPE(corner, away) dot(dice(corner, seed) * 2.0 - 1.0, away)
    vec2 g = p - i;
    float n = mix(mix(SLOPE(a, g), SLOPE(vec2(b.x, a.y), g - vec2(1.0, 0.0)), f.x), mix(SLOPE(vec2(a.x, b.y), g - vec2(0.0, 1.0)), SLOPE(b, g - 1.0), f.x), f.y);
    return clamp(0.5 + 0.78 * n, 0.0, 1.0);
  }
  float heaped(vec2 p, vec2 wrap, float seed) {
    float sum = 0.0, much = 0.5;
    for (int i = 0; i < 5; i++) { sum += much * value(p, wrap, seed + float(i)); p *= 2.0; wrap *= 2.0; much *= 0.5; }
    return sum / 0.96875;
  }
`
const FLAT = /* glsl */ `
  in vec3 position;
  out vec2 vAt;
  void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`

// Draws `fragment` (it writes outColor from vAt, 0 to 1 both ways) into a picture `wide` by `high`, and a
// mesh `over` it.
export function drawn(gl, wide, high, fragment, { uniforms = {}, over, mips = true, repeat = false, type = THREE.UnsignedByteType, format = THREE.RGBAFormat } = {}) {
  const target = new THREE.WebGLRenderTarget(wide, high, { type, format, depthBuffer: false, generateMipmaps: mips, minFilter: mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, wrapT: repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, anisotropy: mips ? Math.min(8, gl.capabilities.getMaxAnisotropy()) : 1 })
  const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FLAT, fragmentShader: `precision highp float;\nprecision highp int;\nin vec2 vAt;\nout vec4 outColor;\n${NOISE}\n${fragment}`, uniforms, depthTest: false, depthWrite: false })
  lay(gl, target, new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), over)
  return target
}

// Meshes drawn once into a picture, each over the one before, as the scene loads, and then thrown away.
export function lay(gl, target, ...given) {
  const meshes = given.filter(Boolean)
  for (const mesh of meshes) mesh.frustumCulled = false
  drawOnce(gl, new THREE.Group().add(...meshes), () => meshes.forEach((mesh, index) => render(gl, target, mesh, !index)), target).then(() => {
    for (const { geometry, material } of meshes) {
      geometry.dispose()
      material.dispose()
    }
  })
}

// One drawing outside the scene's own, leaving the renderer as it was found.
function render(gl, target, mesh, clear) {
  const [before, auto, shadows] = [gl.getRenderTarget(), gl.autoClear, gl.shadowMap.needsUpdate]
  const [colour, alpha] = [gl.getClearColor(new THREE.Color()), gl.getClearAlpha()]
  gl.shadowMap.needsUpdate = false
  gl.autoClear = false
  gl.setRenderTarget(target)
  gl.setClearColor("#000000", 0)
  if (clear) gl.clear()
  gl.render(mesh, new THREE.Camera())
  gl.setRenderTarget(before)
  gl.setClearColor(colour, alpha)
  gl.autoClear = auto
  gl.shadowMap.needsUpdate = shadows
}

// Unevenness for everything: slow and broad, middling, fine, and a scatter of small specks.
export const drawGrit = (gl) => drawn(gl, 512, 512, /* glsl */ `
  void main() {
    float speck = 1.0;
    vec2 p = vAt * 48.0, i = floor(p);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 cell = i + vec2(x, y), own = dice(mod(cell, 48.0), 40.0), size = dice(mod(cell, 48.0), 41.0);
      speck = min(speck, distance(p, cell + 0.2 + 0.6 * own) / (0.08 + 0.4 * size.x * size.x));
    }
    outColor = vec4(heaped(vAt * 4.0, vec2(4.0), 1.0), heaped(vAt * 14.0, vec2(14.0), 9.0), heaped(vAt * 70.0, vec2(70.0), 17.0), 1.0 - smoothstep(0.6, 1.0, speck));
  }`, { repeat: true })

// The desk's top, seen from above: leaves of walnut veneer cut one after another from the same
// piece and laid each the mirror of the one beside it, inside a line of boxwood and a border with
// its grain running out. r: light or dark, g: how much of a warm heart it has, b: the ripple that
// moves with the light, a: the inlaid line.
export const drawWalnut = (gl, [wide, deep]) => drawn(gl, 3072, 1536, /* glsl */ `
  uniform vec2 uTop;
  // The grain at a place on a leaf: x across it, y along it.
  vec3 grain(vec2 p, float leaf) {
    vec2 free = vec2(4096.0);
    float slow = heaped(p * vec2(0.7, 0.26) + 20.0 + leaf, free, 3.0) - 0.5;
    float bend = heaped(p * vec2(2.4, 0.6) + 60.0, free, 5.0) - 0.5;
    vec2 q = p + vec2(slow * 1.15 + bend * 0.24, 0.0);
    // The leaf is a flat cut through the rings of the trunk, which taper: arches one in another.
    float heart = 0.34 + 0.13 * sin(q.y * 0.8 + 0.6) + 0.1 * (q.y + 4.3) * 0.34;
    float ring = length(vec2(q.x - 0.24, heart)) * (6.4 + 1.6 * slow);
    ring += 0.35 * bend;
    float turn = floor(ring), part = ring - turn;
    vec2 own = dice(vec2(turn, 3.0), 7.0);
    float late = smoothstep(0.25, 0.93, part) * (1.0 - smoothstep(0.93, 1.0, part));
    float fine = heaped(q * vec2(34.0, 0.9) + 9.0, free, 11.0) - 0.5;
    float finer = heaped(q * vec2(90.0, 2.2) + 9.0, free, 14.0) - 0.5;
    float streak = smoothstep(0.55, 0.78, heaped(q * vec2(3.1, 0.16) + 33.0, free, 21.0));
    float tone = 0.66 - (0.34 + 0.22 * own.x) * late + 0.5 * fine + 0.3 * finer - 0.34 * streak + 0.55 * slow;
    float ripple = heaped(vec2(q.x * 1.5 + 5.0, q.y * 5.2 + 1.4 * slow), free, 27.0) + 0.3 * sin(q.y * 17.0 + 5.0 * bend + 2.0 * slow);
    return vec3(clamp(tone, 0.0, 1.0), clamp(0.5 + 1.1 * slow + 0.5 * bend, 0.0, 1.0), clamp(ripple * 0.7 + 0.1, 0.0, 1.0));
  }
  void main() {
    vec2 p = (vAt - 0.5) * uTop;
    vec2 in2 = uTop * 0.5 - abs(p);
    float edge = min(in2.x, in2.y);
    const float LEAF = 1.92;
    float across = p.x + LEAF * 20.0;
    float which = floor(across / LEAF);
    float x = mod(which, 2.0) < 0.5 ? across - which * LEAF : LEAF - (across - which * LEAF);
    vec3 wood = grain(vec2(x, p.y), 0.0);
    // The joint between two leaves is a hair.
    float joint = min(x, LEAF - x);
    wood.r *= 0.72 + 0.28 * smoothstep(0.0, 0.007, joint);
    // The border runs out to the edge, mitred at its corners.
    vec2 out2 = in2.x < in2.y ? vec2(p.y, p.x) : p;
    vec3 band = grain(vec2(out2.x * 0.6 + 7.0, out2.y * 1.0 + 3.0), 40.0);
    band.r *= 0.86;
    float border = ${TOP.border.toFixed(3)};
    vec3 all = mix(band, wood, smoothstep(-0.004, 0.004, edge - border));
    float line = 1.0 - smoothstep(0.011, 0.016, abs(edge - border));
    float dark = 1.0 - smoothstep(0.02, 0.026, abs(edge - border));
    all.r = mix(all.r, 0.02, dark);
    outColor = vec4(all, line);
  }`, { uniforms: { uTop: { value: new THREE.Vector2(wide, deep) } } })

// Walnut's pores: short dark scratches along the grain, thick in places and thin in others.
export const drawPores = (gl) => drawn(gl, 1024, 1024, /* glsl */ `
  void main() {
    float deep = 0.0;
    // Four sowings of them, each cell of a grid holding one or none.
    for (int layer = 0; layer < 4; layer++) {
      float f = float(layer);
      vec2 grid = vec2(56.0 + 22.0 * f, 5.0 + 2.0 * f);
      vec2 p = vAt * grid + vec2(0.0, 0.37 * f), i = floor(p);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 cell = i + vec2(x, y);
        vec2 own = dice(mod(cell, grid), 3.0 + f), more = dice(mod(cell, grid), 13.0 + f);
        vec2 d = p - cell - own;
        float long2 = 0.16 + 0.42 * more.x, wide = 0.06 + 0.1 * more.y;
        float bend = d.x + 0.05 * sin(d.y * 4.0 + own.x * 6.0);
        float in2 = (1.0 - smoothstep(wide * 0.4, wide, abs(bend))) * (1.0 - smoothstep(long2 * 0.6, long2, abs(d.y)));
        deep = max(deep, in2 * step(0.35, dice(mod(cell, grid), 23.0 + f).x) * (0.45 + 0.55 * more.y));
      }
    }
    float fibre = heaped(vAt * vec2(180.0, 6.0), vec2(180.0, 6.0), 31.0);
    outColor = vec4(deep, fibre, 0.0, 1.0);
  }`, { repeat: true })

// The blotter's goatskin: small round grains crowded together. rg: how it slopes, a texel at a time,
// b: how high it stands over the creases.
export const drawHide = (gl) => drawn(gl, 1024, 1024, /* glsl */ `
  const vec2 CELLS = vec2(44.0);
  float high(vec2 p) {
    p += 1.3 * vec2(heaped(p * 0.25, CELLS * 0.25, 3.0), heaped(p * 0.25, CELLS * 0.25, 5.0));
    vec2 i = floor(p);
    float one = 9.0, two = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 cell = i + vec2(x, y);
      float off = distance(p, cell + 0.1 + 0.8 * dice(mod(cell, CELLS), 7.0));
      if (off < one) { two = one; one = off; } else two = min(two, off);
    }
    return (1.0 - exp(-6.0 * (two - one))) * (1.0 - 0.35 * one);
  }
  void main() {
    vec2 p = vAt * CELLS, e = CELLS / 1024.0;
    vec2 slope = vec2(high(p + vec2(e.x, 0.0)) - high(p - vec2(e.x, 0.0)), high(p + vec2(0.0, e.y)) - high(p - vec2(0.0, e.y)));
    outColor = vec4(clamp(0.5 + slope, 0.0, 1.0), high(p), 1.0);
  }`, { repeat: true })

// ---------------------------------------------------------------- the world's material, added to
// The world's own light on a thing with a stuff of its own. `own` is GLSL that runs when colour,
// roughness, metal and the way the surface faces have all been worked out, and before any light
// falls on it: it may change diffuseColor, roughnessFactor, metalnessFactor, normal and
// totalEmissiveRadiance, and knows where it is (journeyAt, in the world). `after` runs on the
// finished light, outgoingLight. `vertex` runs once `transformed` is known.
export function dressed(name, options, { uniforms = {}, head = "", own = "", after = "", vertexHead = "", vertex = "" }) {
  const { clearcoat, ...rest } = options
  const Kind = clearcoat || options.transmission ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial
  const material = new Kind({ vertexColors: true, roughness: 0.9, metalness: 0, ...rest, ...(clearcoat ? { clearcoat } : {}) })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader.replace("#include <common>", `#include <common>\n${vertexHead}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${vertex}`)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${head}`)
      .replace("#include <lights_physical_fragment>", `${own}\n  journeyFacing = inverseTransformDirection(normal, viewMatrix);\n  #include <lights_physical_fragment>`)
      .replace("#include <opaque_fragment>", `${after}\n  #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => `desk-${name}`
  return inWorld(material)
}

// A shape as the world's material wants it. One that brings no colours of its own is white.
export function ready(geometry) {
  const count = geometry.attributes.position.count
  if (!geometry.attributes.color) geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3))
  return whole(geometry)
}

// Tips the way a surface faces by a height drawn on it, in metres.
export const RAISE = /* glsl */ `
  vec3 raised(vec3 plain, float high) {
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    vec3 a = cross(py, plain), b = cross(plain, px);
    float turn = dot(px, a);
    return normalize(abs(turn) * plain - sign(turn) * (dFdx(high) * a + dFdy(high) * b));
  }
`

const vec3 = (at) => `vec3(${at.map((value) => value.toFixed(4)).join(", ")})`
// What stands round the desk, for what gives it back sharply (the wet ink, the lenses, the coffee):
// the white under the shade with the tube in it, and the window with its bars.
export const ROOM = /* glsl */ `
  // How near a line of sight passes to the stretch from a to b, as a share of how far off that is.
  float passes(vec3 from, vec3 way, vec3 a, vec3 b, out float along) {
    vec3 run = b - a, off = from - a;
    float rr = dot(run, run), rw = dot(run, way), ro = dot(run, off), wo = dot(way, off);
    float s = clamp((ro - rw * wo) / max(rr - rw * rw, 1e-6), 0.0, 1.0);
    along = max(dot(a + run * s - from, way), 0.0);
    return distance(from + way * along, a + run * s);
  }
  float tubeSeen(vec3 from, vec3 way, float soft) {
    float along;
    float off = passes(from, way, ${vec3([BULB[0] - 0.55, BULB[1], BULB[2]])}, ${vec3([BULB[0] + 0.55, BULB[1], BULB[2]])}, along);
    return along > 0.0 ? 1.0 - smoothstep(0.0, soft, off / along) : 0.0;
  }
  // (night: how much of the window is wanted beside the lamp.)
  vec3 room(vec3 from, vec3 way, float night) {
    vec3 seen = vec3(0.0);
    if (way.y > 0.02) {
      float far = (${LAMP.shade[1].toFixed(3)} - from.y) / way.y;
      vec2 q = abs((from + way * far - ${vec3(LAMP.shade)}).xz) / vec2(${(LAMP.long / 2).toFixed(3)}, ${(LAMP.deep / 2).toFixed(3)});
      float inside = 1.0 - smoothstep(0.92, 1.02, pow(pow(q.x, 3.2) + pow(q.y, 3.2), 0.3125));
      if (far > 0.0) seen += vec3(1.0, 0.93, 0.78) * inside * (2.6 + 26.0 * tubeSeen(from, way, 0.05));
    }
    if (way.z < -0.02) {
      vec2 at = (from + way * ((${WINDOW.z.toFixed(3)} - from.z) / way.z)).xy;
      float bars = 1.0;
      ${WINDOW.bars.map((x) => `bars *= smoothstep(0.14, 0.2, abs(at.x - (${x.toFixed(2)})));`).join(" ")}
      bars *= smoothstep(0.12, 0.18, abs(at.y - ${WINDOW.rail.toFixed(2)})) * step(${WINDOW.sill.toFixed(2)}, at.y) * step(at.y, ${WINDOW.top.toFixed(2)}) * step(${WINDOW.from.toFixed(2)}, at.x) * step(at.x, ${WINDOW.to.toFixed(2)});
      seen += mix(vec3(0.1, 0.24, 0.34), vec3(0.03, 0.08, 0.14), smoothstep(1.0, 8.0, at.y)) * bars * 1.6 * night;
    }
    return seen;
  }
`
