// What the sea, the weather and use leave on things, worked out for each pixel in the materials
// the scene already has, so that it is as fine as the picture and costs no geometry.
import * as THREE from "three"
import { surfaceOf } from "./surface"

export const LEVEL = { value: 0 } // how high the water stands now

const colour = (hex) => `vec3(${new THREE.Color(hex).toArray().map((n) => n.toFixed(4)).join(", ")})`
const layer = (is) => `abs(vSurf.x - ${surfaceOf({ is }).layer.toFixed(1)}) < 0.5`

const NOISE = /* glsl */ `
  float tideChance(ivec3 p) {
    uvec3 q = uvec3(p + 8192) * uvec3(1597334673u, 3812015801u, 2798796415u);
    return float(((q.x ^ q.y ^ q.z) * 1597334673u) >> 8) / 16777215.0;
  }
  float tideNoise(vec3 p) {
    ivec3 i = ivec3(floor(p));
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec4 near = vec4(tideChance(i), tideChance(i + ivec3(1, 0, 0)), tideChance(i + ivec3(0, 1, 0)), tideChance(i + ivec3(1, 1, 0)));
    vec4 far = vec4(tideChance(i + ivec3(0, 0, 1)), tideChance(i + ivec3(1, 0, 1)), tideChance(i + ivec3(0, 1, 1)), tideChance(i + ivec3(1, 1, 1)));
    vec4 a = mix(near, far, f.z);
    vec2 c = mix(a.xz, a.yw, f.x);
    return mix(c.x, c.y, f.y);
  }
`

// On whatever stands in the sea: weed as far up as it is under for half the day, a green slime over
// that, barnacles, the black line of the spray; and where the water has only just been, wet. The
// stuff's own pattern breaks up the edges: it is read at the size it is seen, so nothing glitters.
const tide = (grows) => /* glsl */ `
  if (vTideAt.y < 4.3) {
    float grit = surfaceHere.z;
    float broad = tideNoise(vTideAt * 0.9), mid = tideNoise(vTideAt * 3.7 + 11.0);
    float fine = clamp(0.5 * tideNoise(vTideAt * 13.0) + 1.1 * (grit - 0.25), 0.0, 1.0);
    float h = vTideAt.y + 0.7 * (broad - 0.5) + 0.4 * (mid - 0.5) + 0.5 * (grit - 0.5);
    ${grows ? /* glsl */ `
    float bright = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
    vec3 own = diffuseColor.rgb;
    own = mix(own, ${colour("#2b2c2a")} * (0.6 + 0.8 * fine), 0.8 * (1.0 - smoothstep(2.75, 3.15, h)));
    own = mix(own, ${colour("#8d897b")} * (0.45 + 0.9 * fine) * (0.5 + 1.6 * bright), 0.85 * (1.0 - smoothstep(2.1, 2.45, h)));
    own = mix(own, ${colour("#4a5223")} * (0.5 + fine), 0.9 * (1.0 - smoothstep(1.35, 1.85, h + 0.3 * (fine - 0.5))));
    // (Up to where the wrack is held, so that it hangs out of a mat of itself.)
    tideWeed = (1.0 - smoothstep(1.35, 1.75, h));
    own = mix(own, mix(${colour("#1c2010")}, ${colour("#4a4a20")}, fine * (0.4 + mid)), tideWeed);
    diffuseColor.rgb = own;` : ""}
    tideWet = max((1.0 - smoothstep(uLevel + 0.12, uLevel + 0.62, h)), 0.55 * (1.0 - smoothstep(0.7, 1.7, h)));
    diffuseColor.rgb *= mix(1.0, 0.52, tideWet);
  }
`
// On a house: boards faded and streaked, splashed at the foot, the paint gone in places to grey
// wood. On the lighthouse's plaster: what the rain has brought down it.
const WEATHER = /* glsl */ `
  if (${layer("planks")} || ${layer("plaster")}) {
    float up = vTideAt.y - vTideFoot;
    float broad = tideNoise(vTideAt * vec3(0.7, 0.45, 0.7) + 5.0);
    float runs = tideNoise(vTideAt * vec3(5.0, 0.3, 5.0) + 31.0);
    diffuseColor.rgb *= 0.86 + 0.12 * broad + 0.1 * runs;
    if (${layer("planks")}) {
      // (White lead goes in flakes; the earth colours only fade.)
      float pale = min(diffuseColor.r, diffuseColor.b) / max(diffuseColor.g, 0.05);
      float bare = smoothstep(0.0, 0.16, (0.5 - surfaceHere.z) * 0.8 + 0.55 * broad + 0.3 * runs - 0.68 + 0.3 * (1.0 - smoothstep(0.0, 1.1, up)));
      diffuseColor.rgb = mix(diffuseColor.rgb, ${colour("#87817a")} * (0.55 + 0.7 * surfaceHere.z), mix(0.12, 0.5, smoothstep(0.5, 0.85, pale)) * bare);
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.56, 0.6, 0.5), 0.75 * (1.0 - smoothstep(0.0, 0.7, up + 0.6 * (runs - 0.5))));
    } else {
      diffuseColor.rgb = mix(diffuseColor.rgb, ${colour("#8a8674")}, 0.34 * smoothstep(0.52, 0.8, runs) + 0.3 * (1.0 - smoothstep(1.2, 3.4, up + 1.6 * (broad - 0.5))));
    }
  }
`
// On a hull's planks (`vWorn`, 1 at the keel to 2 at the rail; boats.js): chalky where the sun has
// been on it, a skirt of slime at the waterline, rust run down from the fittings, and the paint
// chipped to the wood where she rubs against the quay.
const WORN = /* glsl */ `
  if (vWorn > 0.5) {
    float high = vWorn - 1.0, seen = fwidth(vHullAt.x) + fwidth(vHullAt.y);
    float broad = tideNoise(vHullAt * vec3(1.1, 2.2, 0.3) + 3.0);
    float runs = tideNoise(vec3(vHullAt.x * 8.0, vHullAt.y * 0.5, sign(vHullAt.z) * 7.0));
    float chip = 0.62 * tideNoise(vHullAt * vec3(15.0, 44.0, 0.0) + sign(vHullAt.z)) + 0.38 * tideNoise(vHullAt * vec3(47.0, 90.0, 0.0) + 2.0);
    chip = mix(chip, 0.5, smoothstep(0.006, 0.03, seen));
    vec3 own = diffuseColor.rgb;
    own = mix(own, vec3(dot(own, vec3(0.3, 0.6, 0.1))) * 1.1, 0.14 * broad) * (0.92 + 0.12 * broad);
    own = mix(own, ${colour("#5b3a22")}, 0.2 * smoothstep(0.62, 0.9, runs) * smoothstep(0.02, 0.35, vHullAt.y) * (1.0 - smoothstep(0.6, 0.9, high)));
    float rub = exp(-pow((high - 0.8) / 0.045, 2.0)) + 0.55 * exp(-pow((high - 0.62) / 0.12, 2.0)) * broad;
    float bare = smoothstep(0.0, 0.05, chip - 0.9 + 0.36 * rub);
    own = mix(own, ${colour("#7f705c")} * (0.6 + 0.7 * surfaceHere.z), bare);
    own = mix(own, ${colour("#2f3018")} * (0.7 + 0.6 * chip), 0.62 * (1.0 - smoothstep(-0.04, 0.17, vHullAt.y + 0.2 * (broad - 0.5) + 0.1 * (runs - 0.5))));
    diffuseColor.rgb = own * mix(0.55, 1.0, smoothstep(0.0, 0.05, vHullAt.y));
  }
`

function patch(material, name, { uniforms = {}, vertex: [asked, passed], head, paint, rough = "" }) {
  if (material.userData.marks) return
  material.userData.marks = name
  const { onBeforeCompile: before, customProgramCacheKey: key } = material
  material.onBeforeCompile = (shader, gl) => {
    before.call(material, shader, gl)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${asked}`)
      .replace("#include <project_vertex>", `#include <project_vertex>\n${passed}`)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${head}\n${NOISE}`)
      .replace("#include <roughnessmap_fragment>", `${paint}\n  #include <roughnessmap_fragment>`)
      .replace("#include <normal_fragment_begin>", `${rough}\n  #include <normal_fragment_begin>`)
  }
  material.customProgramCacheKey = () => `${key.call(material)}-${name}`
  material.needsUpdate = true
}

// `grows`: weed and shells hold on it (stone, timber); shingle, which rolls, is only wetted.
// `houses`: it is what was built, and its boards and plaster have stood in the weather.
export const tideMarks = (material, { grows = true, houses = false } = {}) => patch(material, `tide-${grows}-${houses}`, {
  uniforms: { uLevel: LEVEL },
  vertex: [`varying vec3 vTideAt;${houses ? "\n  varying float vTideFoot;" : ""}`, /* glsl */ `
  vec4 tideAt = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    tideAt = instanceMatrix * tideAt;
  #endif
  vTideAt = (modelMatrix * tideAt).xyz;${houses ? "\n  vTideFoot = aPivot.y;" : ""}`],
  head: `uniform float uLevel;\n  varying vec3 vTideAt;\n  ${houses ? "varying float vTideFoot;" : ""}\n  float tideWet = 0.0, tideWeed = 0.0;`,
  paint: `${tide(grows)}${houses ? WEATHER : ""}`,
  rough: "roughnessFactor = mix(roughnessFactor, 0.26 + 0.2 * tideWeed, tideWet * smoothstep(uLevel - 0.02, uLevel + 0.02, vTideAt.y));",
})

export const hullMarks = (material) => patch(material, "worn", {
  vertex: ["attribute float aWorn;\n  varying float vWorn;\n  varying vec3 vHullAt;", "vWorn = aWorn;\n  vHullAt = transformed;"],
  head: "varying float vWorn;\n  varying vec3 vHullAt;",
  paint: WORN,
})
