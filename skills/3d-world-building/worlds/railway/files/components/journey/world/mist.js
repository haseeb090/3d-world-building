// The mist that lies in the gorge and at the tunnel's mouth: a handful of soft banks, each thinning
// from its middle. How much of one lies between the eye and a thing can be written down exactly
// (the bank thins as a bell curve, and what a line passes through of that is an `erf`), so it is
// worked out for every pixel of whatever is drawn, and a train comes out of it as one does.
// It is written into the air every material already has (haze.js): `installMist` after that.
import * as THREE from "three"
import { HAZE_CLOCK } from "./haze"

// Each bank: its middle, how far it reaches each way, how thick it is, and which of the page's
// strengths it goes by (HAZE_CLOCK holds them after its first number, the time).
export const BANKS = [
  [[-74, 0, -30], [15, 8, 15], 0.075, 1],
  [[-57, -13, -13], [20, 9, 17], 0.05, 1],
  [[-46, -46, 6], [28, 10, 38], 0.02, 2],
  [[34, -48, -30], [28, 10, 46], 0.014, 2],
  [[-10, -46, -190], [40, 13, 90], 0.008, 2],
  [[14, -26, -520], [80, 24, 170], 0.009, 2],
]
export const MIST = { colour: new THREE.Color("#dfe8ee") }

const n = (value) => Number(value).toFixed(5)
const HEAD = /* glsl */ `
float mistErf(float x) { float s = x < 0.0 ? -1.0 : 1.0; return s * sqrt(1.0 - exp(-1.2732395 * x * x)); }
// Wisps, drifting: sines bent by one another.
float mistWisp(vec3 p, float t) {
  p += 5.0 * vec3(sin(p.y * 0.11 + t * 0.05), 0.4 * sin(p.x * 0.07 - t * 0.06), sin(p.x * 0.06 + p.y * 0.05 + t * 0.03));
  float a = sin(p.x * 0.118 + 1.7 * sin(p.y * 0.17 - t * 0.07)) * sin(p.z * 0.097 + p.y * 0.21 + t * 0.045);
  float b = sin(p.x * 0.29 - t * 0.08 + 1.3 * sin(p.z * 0.23)) * sin(p.y * 0.47 + 1.1 * sin(p.x * 0.19 + t * 0.05));
  float c = sin(p.x * 0.71 + p.y * 0.9 + 1.4 * sin(p.z * 0.5 - t * 0.1)) * sin(p.y * 1.13 - p.z * 0.6);
  return clamp(0.5 + 0.36 * a + 0.16 * b + 0.06 * c, 0.0, 1.0);
}
float mistBank(vec3 eye, vec3 way, float far, vec3 middle, vec3 wide, float t) {
  vec3 o = (eye - middle) / wide, d = way / wide;
  float a = dot(d, d), b = dot(o, d), c = dot(o, o);
  float peak = c - b * b / a;
  if (peak > 5.0) return 0.0;
  float r = sqrt(a);
  float through = exp(-peak) * 0.8862269 / r * (mistErf(r * far + b / r) - mistErf(b / r));
  return through * (0.3 + 1.1 * smoothstep(0.1, 1.0, mistWisp(eye + way * clamp(-b / a, 0.0, far), t)));
}
`
const banks = (list, clock) => list.map(([middle, wide, thick, by]) => `mistBank(cameraPosition, mistWay, mistFar, vec3(${middle.map(n)}), vec3(${wide.map(n)}), ${clock}[0]) * ${n(thick)} * ${clock}[${by}]`).join("\n    + ")

export function installMist(lite) {
  const chunk = THREE.ShaderChunk
  if (chunk.fog_fragment.includes("mistBank")) return
  if (HAZE_CLOCK.value.length < 4) HAZE_CLOCK.value = new Float32Array([HAZE_CLOCK.value[0], 1, 1, 0])
  const list = lite ? BANKS.slice(0, 4) : BANKS
  const end = "gl_FragColor.rgb = mix( gl_FragColor.rgb, journeyFog, fogFactor );"
  if (!chunk.fog_fragment.includes(end)) throw new Error("mist: the engine's air has changed")
  chunk.fog_pars_fragment = chunk.fog_pars_fragment.replace("uniform float journeyClock[ 1 ];", `uniform float journeyClock[ 4 ];\n${HEAD}`)
  chunk.fog_fragment = chunk.fog_fragment.replace(end, `{
    float mistFar = length(vFogRay);
    vec3 mistWay = vFogRay / max(mistFar, 0.0001);
    float mistDeep = ${banks(list, "journeyClock")};
    float mistKeep = exp(-mistDeep);
    vec3 mistColour = vec3(${MIST.colour.toArray().map(n)});
    journeyFog = mix(mistColour, journeyFog, fogFactor * mistKeep / max(1.0 - (1.0 - fogFactor) * mistKeep, 0.0001));
    fogFactor = 1.0 - (1.0 - fogFactor) * mistKeep;
  }
  ${end}`)
}

// The same mist before the open sky, which has no fog of its own.
export function createVeil() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    uniforms: { mistClock: HAZE_CLOCK },
    vertexShader: "varying vec3 vWay; void main() { vWay = position; vec4 at = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = at.xyww; gl_Position.z *= 0.99999; }",
    fragmentShader: `varying vec3 vWay;\nuniform float mistClock[4];\n${HEAD}
  void main() {
    vec3 mistWay = normalize(vWay);
    float mistFar = 8000.0;
    float mistDeep = ${banks(BANKS, "mistClock")};
    gl_FragColor = vec4(${MIST.colour.toArray().map(n)}, 1.0 - exp(-mistDeep));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
  })
}
