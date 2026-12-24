// What light does on a record. Its groove is one long line cut round and round, so a lamp shines back
// only from where the line runs square to the light: two thin wedges through the middle that stay put
// while the disc turns under them. Loud passages spread the wedge, quiet ones draw it in, and
// the smooth rings between songs shine as one bright line.
import * as THREE from "three"
import { createMaterial } from "../world/style"

export const EDGE = 1.5 // the disc's radius, in decimetres

const HEAD = /* glsl */ `
uniform vec3 uMid;
uniform vec3 uUp;
uniform vec3 uKey;
uniform vec3 uCool;
uniform vec3 uKeyTone;
uniform vec3 uCoolTone;
float discDie(float n) {
  uint h = uint(int(n) + 4096) * 747796405u + 2891336453u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return float(h) / 4294967295.0;
}
// How loud the groove is at a radius: a few sizes of change, each let go before it is finer than a pixel.
float discRing(float r, float often, float px) {
  float x = r * often;
  float i = floor(x);
  float f = x - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(0.5, mix(discDie(i + often), discDie(i + 1.0 + often), f), (1.0 - smoothstep(0.2, 0.55, px * often)));
}
// The light of one lamp: a bright thin wedge, and round it a wide faint one in which every ring shows.
vec3 discFan(vec3 here, vec3 from, vec3 tone, vec3 view, vec3 up, vec3 along, float spread, float gain, float grain) {
  vec3 h = normalize(normalize(from - here) + view);
  float off = dot(h, along);
  float at = off / spread;
  float line = exp(-at * at);
  float haze = exp(-off * off / 0.06) * 0.07 * grain;
  vec3 prism = vec3(1.0) + clamp(at, -1.4, 1.4) * vec3(0.16, 0.02, -0.18);
  return tone * (line * prism * gain + haze) * smoothstep(0.3, 0.72, dot(h, up));
}
`
const SHINE = /* glsl */ `
{
  vec3 away = journeyAt - uMid;
  away -= uUp * dot(away, uUp);
  float r = length(away);
  vec3 view = normalize(cameraPosition - journeyAt);
  vec3 up = dot(view, uUp) < 0.0 ? -uUp : uUp;
  vec3 along = cross(uUp, away / max(r, 0.0001));
  float px = max(fwidth(r), 0.00001);
  // Between songs, and before the first and after the last, the groove runs wide and smooth.
  vec4 near = abs(vec4(r) - vec4(1.262, 1.084, 0.921, 0.758));
  float gap = 1.0 - smoothstep(0.0045, 0.0055 + px, min(min(near.x, near.y), min(near.z, near.w)));
  float plain = max(gap, max(1.0 - smoothstep(0.640, 0.640 + px + 0.002, r), smoothstep(1.442 - px, 1.445, r)));
  float fine = 0.55 * discRing(r, 47.0, px) + 0.45 * discRing(r, 101.0, px);
  float finer = 0.5 * discRing(r, 223.0, px) + 0.5 * discRing(r, 391.0, px);
  float loud = smoothstep(0.24, 0.76, 0.30 * discRing(r, 9.0, px) + 0.46 * fine + 0.24 * finer);
  float spread = mix(mix(0.014, 0.098, loud * loud), 0.012, plain);
  float gain = mix(mix(0.42, 1.5, 0.6 * fine + 0.4 * finer), 0.9, plain);
  outgoingLight -= reflectedLight.directSpecular;
  float grain = mix(0.15 + 1.5 * fine * fine, 0.1, plain);
  outgoingLight += discFan(journeyAt, uKey, uKeyTone, view, up, along, spread, gain, grain) + discFan(journeyAt, uCool, uCoolTone, view, up, along, spread * 1.15, gain, grain);
}
#include <opaque_fragment>
`

export function vinyl() {
  const uniforms = {
    uMid: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3(0, 1, 0) },
    uKey: { value: new THREE.Vector3() }, uCool: { value: new THREE.Vector3() },
    uKeyTone: { value: new THREE.Color("#ffe6b4") }, uCoolTone: { value: new THREE.Color("#4da6ff") },
  }
  const material = createMaterial("matte", { color: "#ffffff", roughness: 0.34 })
  const light = material.onBeforeCompile
  material.onBeforeCompile = (shader, gl) => {
    light.call(material, shader, gl)
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", `${HEAD}\nvoid main() {`).replace("#include <opaque_fragment>", SHINE)
  }
  const key = material.customProgramCacheKey
  material.customProgramCacheKey = () => `${key.call(material)}-vinyl`
  return { material, uniforms }
}

// The platter: turned metal, with four rows of dots round its rim. They run into bands as it gathers
// speed; at full speed the little lamp beside it flashes in time with them, and they seem to stand still.
export function platterMetal(strobe) {
  const uniforms = { uBlur: { value: 0 }, uLock: { value: 0 }, uSpin: { value: 0 }, uFlash: { value: 0 } }
  const material = createMaterial("matte", {})
  const light = material.onBeforeCompile
  material.onBeforeCompile = (shader, gl) => {
    light.call(material, shader, gl)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader.replace("void main() {", "varying vec3 vOwn;\nvoid main() {").replace("#include <begin_vertex>", "#include <begin_vertex>\n  vOwn = position;")
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "varying vec3 vOwn;\nuniform float uBlur;\nuniform float uLock;\nuniform float uSpin;\nuniform float uFlash;\nfloat platterDot = 0.0;\nvoid main() {")
      .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
  if (length(vOwn.xz) > 1.553 && vOwn.y > -0.37 && vOwn.y < -0.07) {
    float turn = atan(vOwn.z, vOwn.x) / 6.2831853;
    float row = (vOwn.y + 0.37) / 0.075;
    vec2 cell = vec2((fract((turn - uLock) * 132.0) - 0.5) * 0.0745, (fract(row) - 0.5) * 0.075);
    float soft = max(fwidth(vOwn.y), 0.0012);
    platterDot = mix((1.0 - smoothstep(-soft, soft, length(cell) - 0.024)), 0.44 * (1.0 - smoothstep(0.018, 0.034, abs(cell.y))), uBlur);
    diffuseColor.rgb *= mix(0.12, 1.0, platterDot);
    // Nearest the lamp they are lit by it.
    float off = fract(turn - uSpin - ${(Math.atan2(strobe[1], strobe[0]) / (Math.PI * 2)).toFixed(5)} + 0.5) - 0.5;
    platterDot *= uFlash * exp(-off * off * 620.0);
  }`)
      .replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight, vec3(1.5, 0.5, 0.03), platterDot);\n#include <opaque_fragment>")
  }
  const key = material.customProgramCacheKey
  material.customProgramCacheKey = () => `${key.call(material)}-platter`
  return { material, uniforms }
}
