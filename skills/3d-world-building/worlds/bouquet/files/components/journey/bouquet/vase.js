// The vase, traced. A ray is followed through what is there: the glass, the water standing in it, the heavy
// foot, and the stems, each a rod; it bends where one meets the next and is turned back where it must be.
// So the stems break at the water, swell behind it, and stand a second time under its skin, as they do.
// What lies beyond is a picture of the shop taken from the middle of the vase (`uRound`); above the water,
// where glass is thin and there is only air behind it, the scene itself shows through.
import * as THREE from "three"
import { asset } from "../asset"
import { MIRROR } from "../world/mirror"
import { SUN } from "../world/style"

const MOST = 32 // stems it can hold
const BASE = 0.1 // of solid glass
const n = (value) => value.toFixed(5)

const VERTEX = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vFace;
  void main() {
    vAt = position;
    vFace = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const ROUND = /* glsl */ `
  uniform samplerCube uRound;
  uniform vec3 uStand;
  uniform vec3 uSunWay;
  uniform vec3 uSunLight;
  uniform float uBright;
  varying vec3 vAt;
  varying vec3 vFace;
  const float HIGH = 0.6; // where the picture was taken from
  vec3 around(vec3 p, vec3 d, float soft) {
    vec3 to = d;
    // Down, it meets the counter close by.
    if (d.y < -0.001) to = p + d * min(p.y / -d.y, 30.0) - vec3(0.0, HIGH, 0.0);
    vec3 c = min(textureLod(uRound, to, soft).rgb, vec3(uBright));
    // The shop's front, behind whoever looks: a tall bright window with a bar across.
    if (d.z > 0.02) {
      vec2 on = (p + d * (9.0 / d.z)).xy;
      float in1 = smoothstep(-6.9, -6.5, on.x) * (1.0 - smoothstep(-2.8, -2.4, on.x)) * smoothstep(0.7, 1.1, on.y) * (1.0 - smoothstep(8.6, 9.2, on.y));
      in1 *= smoothstep(0.10, 0.22, abs(on.y - 5.6)) * smoothstep(0.08, 0.18, abs(on.x + 4.6));
      c += vec3(1.5, 1.52, 1.46) * in1;
    }
    return c + uSunLight * pow(max(dot(d, uSunWay), 0.0), 1400.0) * 14.0;
  }
`
const FRAGMENT = ({ rim, foot, tall, water }, taps) => /* glsl */ `
  #define TAPS ${taps}
  ${ROUND}
  uniform vec4 uTop[${MOST}]; // where each stem comes in, and how thick it is
  uniform vec4 uFoot[${MOST}]; // where it stands, and how light a green
  uniform int uCount;
  uniform float uSeconds;
  const float FOOT = ${n(foot)}, SLOPE = ${n((rim - foot) / tall)}, TALL = ${n(tall)}, LEVEL = ${n(water)}, BASE = ${n(BASE)};
  const float WATER = 1.333, GLASS = 1.5;
  const vec3 SEA = vec3(0.34, 0.12, 0.17); // what a metre of the water keeps
  // How much a face gives back, for light coming at it from a side \`eta\` times as dense as the other.
  float giveBack(float c, float eta) {
    float g = 1.0 - eta * eta * (1.0 - c * c);
    if (g <= 0.0) return 1.0;
    g = sqrt(g);
    float a = (eta * c - g) / (eta * c + g), b = (eta * g - c) / (eta * g + c);
    return 0.5 * (a * a + b * b);
  }
  float toWall(vec3 p, vec3 d) {
    float k = FOOT + SLOPE * p.y, m = SLOPE * d.y;
    float a = dot(d.xz, d.xz) - m * m, b = dot(p.xz, d.xz) - k * m, c = min(dot(p.xz, p.xz) - k * k, 0.0);
    return a < 0.0001 ? 100.0 : (-b + sqrt(max(b * b - a * c, 0.0))) / a;
  }
  vec3 wallFace(vec3 p) { return normalize(vec3(p.x, -SLOPE * (FOOT + SLOPE * p.y), p.z)); }
  // The nearest stem on the way, if there is one before \`far\`.
  float toStem(vec3 p, vec3 d, float far, out vec3 face, out float tone) {
    float near = far;
    face = vec3(0.0, 1.0, 0.0);
    tone = 0.0;
    for (int i = 0; i < ${MOST}; i++) {
      if (i >= uCount) break;
      vec3 a = uTop[i].xyz, ba = uFoot[i].xyz - a, oc = p - a;
      float r = uTop[i].w, bb = dot(ba, ba), bd = dot(ba, d), bo = dot(ba, oc);
      float k2 = bb - bd * bd, k1 = bb * dot(oc, d) - bo * bd, k0 = bb * dot(oc, oc) - bo * bo - r * r * bb;
      float h = k1 * k1 - k2 * k0;
      if (h < 0.0) continue;
      float t = (-k1 - sqrt(h)) / k2, y = bo + t * bd;
      if (t > 0.001 && t < near && y > 0.0 && y < bb) { near = t; face = (oc + d * t - ba * y / bb) / r; tone = uFoot[i].w; }
    }
    return near < far ? near : -1.0;
  }
  vec3 stemColour(vec3 p, vec3 face, float tone, float wet) {
    vec3 green = mix(vec3(0.040, 0.100, 0.020), vec3(0.170, 0.270, 0.060), tone);
    // Round, so one side of it is dark; ribbed along; and darker where they cross under the hand.
    float rib = 0.86 + 0.14 * sin(atan(face.z, face.x) * 7.0);
    vec3 c = green * rib * (uSunLight * (0.95 * max(dot(face, uSunWay), 0.0) + 0.08) + textureLod(uRound, face, 6.0).rgb * 1.15);
    c *= mix(1.0, 0.45, (1.0 - smoothstep(0.0, 0.30, length(p.xz))) * smoothstep(0.45, 1.0, p.y / TALL));
    // Air clings to it under water: a thin silver edge.
    return c + wet * 0.05 * smoothstep(0.55, 1.0, face.y + 0.5 * abs(face.x));
  }
  // rgb what is seen, a how much of the scene behind is covered by it.
  vec4 through(vec3 p, vec3 d, vec3 side) {
    float c = max(-dot(d, side), 0.0), f = giveBack(c, 1.0 / GLASS) * 1.6; // two skins to a wall
    f = min(f, 1.0);
    vec3 sum = around(p, reflect(d, side), 0.5) * f;
    // The wall is a hair thick: seen along, it is green and dark.
    float along1 = 0.022 / max(c, 0.06);
    vec3 left = (1.0 - f) * exp(-vec3(2.0, 0.75, 1.25) * along1);
    int within = p.y > LEVEL ? 0 : p.y > BASE ? 1 : 2; // air, water, the glass foot
    if (within > 0) d = refract(d, side, 1.0 / (within == 1 ? WATER : GLASS));
    bool only = within == 0; // nothing yet but thin glass and air
    for (int i = 0; i < 7; i++) {
      vec3 face = vec3(0.0, sign(d.y), 0.0);
      float t = toWall(p, d);
      int meets = 0; // the wall
      float low = within == 0 ? LEVEL : within == 1 ? BASE : 0.0, high = within == 0 ? TALL : within == 1 ? LEVEL : BASE;
      float flat1 = ((d.y > 0.0 ? high : low) - p.y) / (abs(d.y) < 0.00001 ? 0.00001 : d.y);
      if (flat1 > 0.0002 && flat1 < t) { t = flat1; meets = 1; }
      vec3 stem; float tone;
      if (within < 2) {
        float s = toStem(p, d, t, stem, tone);
        if (s > 0.0) {
          if (within == 1) left *= exp(-SEA * s);
          return vec4(sum + left * stemColour(p + d * s, stem, tone, within == 1 ? 1.0 : 0.0), 1.0);
        }
      }
      p += d * t;
      left *= exp(-(within == 1 ? SEA : within == 2 ? vec3(1.1, 0.4, 0.7) : vec3(0.0)) * t);
      if (meets == 0) {
        face = wallFace(p);
        if (within == 0) {
          // Out through the back of it, with the scene beyond as it is; or out after having been in the water.
          float g = giveBack(max(dot(d, face), 0.0), 1.0 / GLASS) * 1.4;
          if (only) { sum += left * g * around(p, reflect(d, face), 1.0) * 0.6; return vec4(sum, 1.0 - min(left.g * (1.0 - min(g, 0.9)), 1.0)); }
          return vec4(sum + left * around(p, d, 0.0), 1.0);
        }
        float eta = within == 1 ? WATER : GLASS;
        f = giveBack(max(dot(d, face), 0.0), eta);
        if (f < 1.0) sum += left * (1.0 - f) * around(p, refract(d, -face, eta), 0.3);
        left *= f;
        if (max(left.r, left.g) < 0.02) break;
        d = reflect(d, face);
        only = false;
        continue;
      }
      if (within == 0) {
        if (d.y > 0.0) return only ? vec4(sum, 1.0 - left.g) : vec4(sum + left * around(p, d, 0.0), 1.0);
        // The skin of the water, drawn up where it meets the glass, and never quite still.
        vec2 out1 = p.xz / (FOOT + SLOPE * LEVEL);
        out1 *= smoothstep(0.86, 1.0, length(out1)) * 1.2;
        vec2 wave = 0.006 * vec2(sin(p.x * 19.0 + uSeconds * 0.8) + sin(p.z * 23.0 - uSeconds * 0.6), sin(p.z * 17.0 + uSeconds * 0.7) + sin(p.x * 29.0 + uSeconds * 0.5));
        face = normalize(vec3(-out1.x + wave.x, 1.0, -out1.y + wave.y));
        if (dot(d, face) > -0.01) face = vec3(0.0, 1.0, 0.0);
        f = giveBack(-dot(d, face), 1.0 / WATER);
        sum += left * f * around(p, reflect(d, face), 0.4);
        left *= 1.0 - f;
        d = refract(d, face, 1.0 / WATER);
        within = 1;
        only = false;
      } else if (within == 1) {
        float to = d.y > 0.0 ? 1.0 : GLASS;
        f = giveBack(abs(d.y), WATER / to);
        if (f > 0.5) { d = reflect(d, vec3(0.0, 1.0, 0.0)); left *= f; }
        else { left *= 1.0 - f; vec3 bent = refract(d, vec3(0.0, -sign(d.y), 0.0), WATER / to); within = d.y > 0.0 ? 0 : 2; d = bent; }
      } else if (d.y > 0.0) {
        f = giveBack(abs(d.y), GLASS / WATER);
        if (f > 0.5) { d.y = -d.y; left *= f; }
        else { left *= 1.0 - f; d = refract(d, vec3(0.0, -1.0, 0.0), GLASS / WATER); within = 1; }
      } else {
        // Its foot stands on the zinc, ground a little hollow.
        return vec4(sum + left * around(p + vec3(0.0, 0.01, 0.0), normalize(vec3(d.x, -abs(d.y), d.z)), 2.0) * 0.85, 1.0);
      }
    }
    return vec4(sum + left * around(p, d, 1.5) * 0.6, 1.0);
  }
  void main() {
    vec3 eye = cameraPosition - uStand, across = dFdx(vAt), up = dFdy(vAt), face = normalize(vFace);
    vec4 sum = vec4(0.0);
    for (int i = 0; i < TAPS; i++) {
      vec2 off = TAPS == 1 ? vec2(0.0) : vec2(i == 0 ? -0.125 : i == 1 ? 0.375 : i == 2 ? 0.125 : -0.375, i == 0 ? -0.375 : i == 1 ? -0.125 : i == 2 ? 0.375 : 0.125);
      vec3 at = vAt + across * off.x + up * off.y;
      at.y = clamp(at.y, 0.001, TALL - 0.001);
      at.xz *= (FOOT + SLOPE * at.y) / max(length(at.xz), 0.001);
      vec3 way = normalize(at - eye), side = wallFace(at);
      if (dot(way, side) > -0.01) side = face;
      sum += min(through(at, way, side), vec4(8.0));
    }
    sum /= float(TAPS);
    // Where the water stands against the glass: a thin bright line with a dark one under it.
    float line = vAt.y - LEVEL;
    sum.rgb += vec3(0.30, 0.34, 0.31) * exp(-pow(line / 0.006, 2.0));
    sum.rgb *= 1.0 - 0.45 * exp(-pow((line + 0.016) / 0.007, 2.0));
    gl_FragColor = sum;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
// Its lip, polished round.
const LIP = /* glsl */ `
  ${ROUND}
  void main() {
    vec3 way = normalize(vAt - (cameraPosition - uStand)), face = normalize(vFace);
    float f = 0.05 + 0.4 * pow(1.0 - max(dot(-way, face), 0.0), 4.0);
    // It is a pixel or two across: what it gives back is taken broad, or it would break up into sparks.
    vec3 back = reflect(way, face), on = refract(way, face, 0.66);
    vec3 c = (textureLod(uRound, back, 3.5).rgb + uSunLight * 0.5 * pow(max(dot(back, uSunWay), 0.0), 24.0)) * f * 1.3 + textureLod(uRound, on, 3.0).rgb * vec3(0.52, 0.62, 0.56) * (1.0 - f);
    gl_FragColor = vec4(c, 1.0) * 0.86;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
// The light it throws on the zinc, worked out beforehand for the sun that stands there: 1 is the light that
// would have fallen anyway.
const THROWN = /* glsl */ `
  uniform sampler2D uThrown;
  varying vec2 vOn;
  void main() {
    float light = texture2D(uThrown, vOn).r;
    light = light * light * 9.0;
    vec2 rim = smoothstep(vec2(0.0), vec2(0.06), vOn) * (1.0 - smoothstep(vec2(0.94), vec2(1.0), vOn));
    light = mix(1.0, light, rim.x * rim.y);
    gl_FragColor = vec4(light > 1.0 ? 1.0 + (light - 1.0) * vec3(0.44, 0.42, 0.37) : vec3(mix(0.52, 1.0, light)), 1.0);
  }
`
// Where on the counter that picture lies: from the vase, how far along the light and across it.
export const THROW = { along: [-0.9, 3.1], across: 1.0 }

// `vase`: { at, rim, foot, tall, water }. `throws`: whether the light it gathers falls clear on the counter.
export function createVase(gl, vase, { lite, throws }) {
  const { at, rim, foot, tall } = vase
  const round = new THREE.WebGLCubeRenderTarget(lite ? 128 : 384, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
  const uniforms = {
    // In a small one the brightest things it sees are held: gathered to a hair by its curve they are a scratch.
    uBright: { value: throws ? 1000 : 0.8 },
    uRound: { value: round.texture }, uStand: { value: new THREE.Vector3(...at) }, uSunWay: SUN, uSunLight: { value: new THREE.Color(1, 1, 1) }, uSeconds: { value: 0 }, uCount: { value: 0 },
    uTop: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, uFoot: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) },
  }
  const clear = { transparent: true, premultipliedAlpha: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }
  const group = new THREE.Group()
  group.position.set(...at)
  const wall = new THREE.LatheGeometry([[foot, 0], [(foot + rim) / 2, tall / 2], [rim, tall]].map(([x, y]) => new THREE.Vector2(x, y)), 96)
  // It says how far off it is, or the lens would take it for the wall behind.
  const body = new THREE.Mesh(wall, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT(vase, lite ? 1 : 4), uniforms, ...clear, depthWrite: true }))
  body.renderOrder = 4
  const lip = new THREE.Mesh(new THREE.TorusGeometry(rim - 0.008, 0.014, 12, 96).rotateX(Math.PI / 2).translate(0, tall, 0), new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: LIP, uniforms, ...clear, depthWrite: true }))
  lip.renderOrder = 3
  const picture = new THREE.TextureLoader().load(asset("/bouquet/caustic.webp"))
  const [from, to] = THROW.along
  const thrown = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    vertexShader: "varying vec2 vOn;\nvoid main() { vOn = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: THROWN, uniforms: { uThrown: { value: picture } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }))
  thrown.geometry.setAttribute("position", new THREE.Float32BufferAttribute([from, 0.0015, -THROW.across, to, 0.0015, -THROW.across, to, 0.0015, THROW.across, from, 0.0015, THROW.across], 3))
  thrown.geometry.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
  thrown.geometry.setIndex([0, 2, 1, 0, 3, 2])
  thrown.renderOrder = 0
  thrown.visible = throws
  group.add(body, lip, thrown)

  const eyes = new THREE.CubeCamera(0.05, 200, round)
  eyes.position.set(at[0], at[1] + 0.6, at[2])
  return {
    group,
    uniforms,
    // The stems in it, as rods from its lip to its foot: [[from, to, how thick, how light a green]].
    fill(rods) {
      rods.slice(0, MOST).forEach(([from, to, thick, tone], index) => {
        uniforms.uTop.value[index].set(...from, thick)
        uniforms.uFoot.value[index].set(...to, tone)
      })
      uniforms.uCount.value = Math.min(MOST, rods.length)
    },
    // The shop from the middle of the vase, without what grows (`hide`), which stands in it.
    look(scene, hide) {
      const shown = hide.map((thing) => thing.visible)
      hide.forEach((thing) => (thing.visible = false))
      group.visible = false
      const [mirror, before, alpha] = [MIRROR.set.value.y, gl.getRenderTarget(), gl.getClearAlpha()]
      MIRROR.set.value.y = 0
      eyes.updateMatrixWorld()
      eyes.update(gl, scene)
      MIRROR.set.value.y = mirror
      gl.setRenderTarget(before)
      gl.setClearAlpha(alpha)
      group.visible = true
      hide.forEach((thing, index) => (thing.visible = shown[index]))
    },
    // The light it throws lies away from the sun.
    turn() {
      thrown.rotation.y = Math.atan2(SUN.value.z, -SUN.value.x)
    },
    dispose() {
      round.dispose()
      picture.dispose()
      group.traverse((part) => {
        part.geometry?.dispose()
        part.material?.dispose()
      })
    },
  }
}
