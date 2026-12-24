// The colour leaving the leaves, worked out as water moves: a small fluid simulation on the graphics
// card, in four upright sheets that stand one behind another in the glass. Each leaf gives its colour to
// the sheets it hangs between. Tea is a little heavier than the water it comes into, so it sinks from
// the leaf in threads that curl and fold, and what is left of the pour draws them out.
//
// It goes by the pour's own seconds, in steps of one length, so a moment looks the same on every visit.
import * as THREE from "three"
import { FULL, LEAVES, placeLeaves, poured } from "./leaves"

const STEP = 1 / 30
const MOST = 5 // steps in one picture: a slow computer falls behind for a moment and catches up
const AT_ONCE = 40 // and where the pour is shown as one still moment
const { smoothstep } = THREE.MathUtils

const list = (values) => `vec4(${values.map((value) => value.toFixed(4)).join(", ")})`
// Where the sheets stand, back to front, and half as wide as each is there, in inside radii.
const SHEETS = [-0.6, -0.2, 0.2, 0.6]
export const SHEETS_GLSL = /* glsl */ `
  const vec4 SHEETS = ${list(SHEETS)};
  const vec4 WIDE = ${list(SHEETS.map((z) => Math.sqrt(1 - z * z)))};
`
const HEAD = /* glsl */ `
  precision highp float;
  precision highp sampler2D;
  in vec2 vUv;
  uniform sampler2D uAcross, uUp, uPress, uGap, uDye;
  uniform vec2 uCell;
  uniform float uKeep; // 0 on the first step, when there is nothing yet
  uniform vec4 uWater; // how high it stands, how hard it is poured, the seconds
  ${SHEETS_GLSL}
  const float TALL = ${FULL.toFixed(2)};
  const float STEP = ${STEP.toFixed(6)};
  // How much taller than wide a cell is, on each sheet.
  #define SHAPE (TALL * uCell.y / (2.0 * WIDE * uCell.x))
  // The water is held at the glass, and there is none above its surface.
  float held() {
    vec2 near = vec2(min(vUv.x, 1.0 - vUv.x), vUv.y) / (uCell * 3.0);
    return smoothstep(0.0, 1.0, min(near.x, near.y)) * smoothstep(0.0, 0.03, uWater.x - vUv.y * TALL);
  }
`
// Carried along by itself, and pushed: by the weight of the colour in it, by the pour, and by slow eddies.
const PUSH = /* glsl */ `
  layout(location = 0) out vec4 across;
  layout(location = 1) out vec4 up;
  void main() {
    vec4 x = texture(uAcross, vUv) * uKeep, y = texture(uUp, vUv) * uKeep, nx, ny;
    for (int i = 0; i < 4; i++) {
      vec2 from = vUv - STEP * vec2(x[i] / (2.0 * WIDE[i]), y[i] / TALL);
      nx[i] = texture(uAcross, from)[i];
      ny[i] = texture(uUp, from)[i];
    }
    nx *= uKeep; ny *= uKeep;
    ny -= STEP * 0.85 * min(texture(uDye, vUv) * uKeep, 1.0);
    float high = vUv.y * TALL, deep = max(uWater.x - high, 0.0);
    vec4 lane = ((vUv.x * 2.0 - 1.0) * WIDE - vec4(-0.05, 0.10, 0.02, 0.12)) / (0.07 + 0.17 * deep);
    ny -= STEP * uWater.y * vec4(2.0, 5.0, 5.0, 2.0) * exp(-lane * lane) * (1.0 - smoothstep(0.2, 1.7, deep));
    vec4 own = vec4(0.0, 1.9, 3.7, 5.2) + uWater.z * 0.10;
    nx += STEP * 0.07 * sin(high * 4.1 + own) * cos(vUv.x * 5.3 + own * 1.7);
    ny += STEP * 0.07 * sin(vUv.x * 7.1 + own * 2.3) * cos(high * 3.0 - own);
    float hold = (1.0 - 0.32 * STEP) * held();
    across = nx * hold;
    up = ny * hold;
  }
`
const GAP = /* glsl */ `
  out vec4 gap;
  void main() {
    gap = 0.5 * ((texture(uAcross, vUv + vec2(uCell.x, 0.0)) - texture(uAcross, vUv - vec2(uCell.x, 0.0))) * SHAPE + texture(uUp, vUv + vec2(0.0, uCell.y)) - texture(uUp, vUv - vec2(0.0, uCell.y)));
  }
`
const PRESS = /* glsl */ `
  out vec4 press;
  void main() {
    vec4 share = SHAPE * SHAPE;
    press = (share * (texture(uPress, vUv + vec2(uCell.x, 0.0)) + texture(uPress, vUv - vec2(uCell.x, 0.0))) + texture(uPress, vUv + vec2(0.0, uCell.y)) + texture(uPress, vUv - vec2(0.0, uCell.y))) * uKeep;
    press = (press - texture(uGap, vUv)) / (2.0 * (share + 1.0));
  }
`
// Water cannot be squeezed: what would squeeze it is taken out.
const SETTLE = /* glsl */ `
  layout(location = 0) out vec4 across;
  layout(location = 1) out vec4 up;
  void main() {
    float hold = held();
    across = (texture(uAcross, vUv) - 0.5 * SHAPE * (texture(uPress, vUv + vec2(uCell.x, 0.0)) - texture(uPress, vUv - vec2(uCell.x, 0.0)))) * hold;
    up = (texture(uUp, vUv) - 0.5 * (texture(uPress, vUv + vec2(0.0, uCell.y)) - texture(uPress, vUv - vec2(0.0, uCell.y)))) * hold;
  }
`
const DYE = /* glsl */ `
  out vec4 dye;
  uniform vec4 uLeaf[${LEAVES}];  // its middle, and half its length
  uniform vec2 uGives[${LEAVES}]; // how far forward it hangs, how much colour it gives
  // Read along a smooth curve through four cells, held to what is round it: thin threads stay thin.
  float carried(vec2 uv, int i) {
    vec2 size = vec2(textureSize(uDye, 0)), s = uv * size - 0.5, c = floor(s), f = s - c;
    vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f);
    vec2 w = w1 + w2, a = (c - 0.5) / size, b = (c + 0.5 + w2 / w) / size, e = (c + 2.5) / size;
    vec4 cross_ = vec4(w.x * w0.y, w0.x * w.y, w3.x * w.y, w.x * w3.y);
    float sum = texture(uDye, vec2(b.x, a.y))[i] * cross_.x + texture(uDye, vec2(a.x, b.y))[i] * cross_.y + texture(uDye, vec2(e.x, b.y))[i] * cross_.z + texture(uDye, vec2(b.x, e.y))[i] * cross_.w + texture(uDye, b)[i] * w.x * w.y;
    ivec2 k = ivec2(clamp(c, vec2(0.0), size - 2.0));
    vec4 round = vec4(texelFetch(uDye, k, 0)[i], texelFetch(uDye, k + ivec2(1, 0), 0)[i], texelFetch(uDye, k + ivec2(0, 1), 0)[i], texelFetch(uDye, k + ivec2(1, 1), 0)[i]);
    vec2 low = min(round.xy, round.zw), high = max(round.xy, round.zw);
    return clamp(sum / (dot(cross_, vec4(1.0)) + w.x * w.y), min(low.x, low.y), max(high.x, high.y));
  }
  void main() {
    vec4 x = texture(uAcross, vUv), y = texture(uUp, vUv), all;
    for (int i = 0; i < 4; i++) {
      float here = carried(vUv - STEP * vec2(x[i] / (2.0 * WIDE[i]), y[i] / TALL), i) * uKeep;
      vec2 p = vec2((vUv.x * 2.0 - 1.0) * WIDE[i], vUv.y * TALL);
      for (int k = 0; k < ${LEAVES}; k++) {
        float near = uGives[k].y * max(0.0, 1.0 - abs(uGives[k].x - SHEETS[i]) / 0.42);
        if (near <= 0.0) continue;
        vec2 q = p - uLeaf[k].xy, along = uLeaf[k].zw;
        float s = clamp(dot(q, along) / dot(along, along), -1.0, 1.0);
        q -= along * s;
        // Not evenly along its length: from the tip and the torn places more than the rest.
        float from = 0.12 + 0.88 * pow(0.5 + 0.5 * sin(s * 6.5 + float(k) * 2.3 + float(i)), 3.0);
        here += STEP * near * from * exp(-dot(q, q) * 2100.0) * max(0.0, 1.0 - here);
      }
      all[i] = here;
    }
    dye = all * smoothstep(-0.01, 0.01, uWater.x - vUv.y * TALL);
  }
`

// \`radius\` and \`floor\`: the glass's inside, metres, as placeLeaves wants them.
export function makeVeils({ radius, floor, lite }) {
  const wide = lite ? 88 : 144
  const target = (across, count = 1) => new THREE.WebGLRenderTarget(across, Math.round((across * FULL) / 2), { count, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false })
  const pair = (...sizes) => ({ now: target(...sizes), next: target(...sizes) })
  const [flow, press, gap, dye] = [pair(wide, 2), pair(wide), target(wide), pair(lite ? 200 : 400)]
  const uniforms = Object.fromEntries(["uAcross", "uUp", "uPress", "uGap", "uDye"].map((name) => [name, { value: null }]))
  Object.assign(uniforms, {
    uCell: { value: new THREE.Vector2(1 / flow.now.width, 1 / flow.now.height) }, uKeep: { value: 0 }, uWater: { value: new THREE.Vector4() },
    uLeaf: { value: Array.from({ length: LEAVES }, () => new THREE.Vector4()) }, uGives: { value: Array.from({ length: LEAVES }, () => new THREE.Vector2()) },
  })
  const material = (fragmentShader) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: "in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: HEAD + fragmentShader })
  const [push, part, even, settle, spread] = [PUSH, GAP, PRESS, SETTLE, DYE].map(material)
  const over = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)))
  over.frustumCulled = false
  const passes = new THREE.Group().add(...[push, part, even, settle, spread].map((pass) => new THREE.Mesh(over.geometry, pass)))
  const eye = new THREE.Camera()
  const numbers = new Float32Array(LEAVES * 16)
  let steps = 0

  const swap = (two) => ([two.now, two.next] = [two.next, two.now])
  const read = () => {
    ;[uniforms.uAcross.value, uniforms.uUp.value] = flow.now.textures
    uniforms.uPress.value = press.now.texture
    uniforms.uDye.value = dye.now.texture
  }
  function step(gl) {
    const at = steps * STEP
    const { water, open, stir, pour, turned } = poured(at)
    uniforms.uKeep.value = steps ? 1 : 0
    uniforms.uWater.value.set(water * FULL, pour, at, 0)
    placeLeaves(numbers, { radius, floor, water, open, stir, turned, seconds: at })
    for (let k = 0; k < LEAVES; k++) {
      const [x, y, z, , ax, ay, , half] = numbers.subarray(k * 16)
      uniforms.uLeaf.value[k].set(x / radius, (y - floor) / radius, (ax * half * 0.8) / radius, (ay * half * 0.8) / radius)
      // The higher it hangs, the further its colour has to fall.
      const from = 1 + 2.2 * ((k * 0.618) % 1)
      uniforms.uGives.value[k].set(z / radius, (2.2 + 3 * ((y - floor) / radius / FULL)) * smoothstep(at, from, from + 2.5) * Math.exp(-at / 12))
    }
    const draw = (pass, into) => {
      over.material = pass
      gl.setRenderTarget(into)
      gl.render(over, eye)
    }
    read()
    draw(push, flow.next)
    swap(flow)
    read()
    draw(part, gap)
    uniforms.uGap.value = gap.texture
    for (let i = 0; i < (lite ? 14 : 24); i++) {
      uniforms.uPress.value = press.now.texture
      draw(even, press.next)
      swap(press)
      uniforms.uKeep.value = 1
    }
    read()
    draw(settle, flow.next)
    swap(flow)
    read()
    uniforms.uKeep.value = steps ? 1 : 0
    draw(spread, dye.next)
    swap(dye)
    steps++
  }
  return {
    passes, // for the stage to build ahead
    // On to that second of the pour; from the start again when it has been gone back before.
    run(gl, seconds, still) {
      if (seconds < (steps - 2) * STEP) steps = 0
      const due = Math.min(still ? AT_ONCE : MOST, Math.floor(seconds / STEP) - steps)
      if (due < 1) return
      const before = gl.getRenderTarget()
      for (let i = 0; i < due; i++) step(gl)
      gl.setRenderTarget(before)
    },
    get texture() { return dye.now.texture },
    dispose() {
      for (const one of [flow.now, flow.next, press.now, press.next, gap, dye.now, dye.next, push, part, even, settle, spread, over.geometry]) one.dispose()
      steps = 0
    },
  }
}
