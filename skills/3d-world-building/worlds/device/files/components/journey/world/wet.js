// The basalt's own shading: dry it is dull and grey; where the sea has been it is black and shines;
// where a top is dished it holds a pool; and under the water it is seen through the water's colour.
// Which of these a place is comes from its height and the tide's (tide.js), so the stone is wet
// exactly as far as the water on the page has climbed.
import * as THREE from "three"
import { glowHead } from "./glow.js"
import { SURFACE_MAP } from "./surfaces"
import { usedSurfaces } from "./surface.js"
import { PANELS } from "./world.js"

export const layerOf = (name) => usedSurfaces().indexOf(name)

// How the sea lies now, shared by the stone and the water: its level, how far up it has been, the
// clock, and whether there are surfaces to read (a machine drawing the plainest picture has none).
export const createTide = () => ({
  uLevel: { value: 0 },
  uBeen: { value: 0 },
  uSeconds: { value: 0 },
  uGrain: { value: 1 },
  uSurfaces: SURFACE_MAP,
  uDeep: { value: new THREE.Color() },
  uFog: { value: new THREE.Color() },
})

export const SEA_GLSL = /* glsl */ `
  uniform float uLevel;
  uniform float uBeen;
  uniform float uSeconds;
  uniform float uGrain;
  uniform mediump sampler2DArray uSurfaces;
  uniform vec3 uDeep;
  // The sea breathes: a slow swell, a few millimetres high.
  float swellAt(vec2 p) {
    return 0.0035 * sin(p.x * 0.9 + p.y * 1.7 - uSeconds * 0.8) + 0.0025 * sin(p.x * -1.9 + p.y * 0.8 - uSeconds * 1.13);
  }
`

const HEAD = (count) => /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vStone;
  varying vec3 vOut;
  ${SEA_GLSL}
  ${glowHead(count)}
  // One surface laid on from the world's three sides: which way it tips the light, and its tone.
  vec4 laid(vec3 at, vec3 by, float layer) {
    vec4 x = texture(uSurfaces, vec3(at.zy, layer)), y = texture(uSurfaces, vec3(at.xz, layer)), z = texture(uSurfaces, vec3(at.xy, layer));
    vec3 tip = by.x * vec3(0.0, x.y - 0.5, x.x - 0.5) + by.y * vec3(y.x - 0.5, 0.0, y.y - 0.5) + by.z * vec3(z.xy - 0.5, 0.0);
    return vec4(tip, by.x * x.z + by.y * y.z + by.z * z.z);
  }
`

// `span`: how much larger its breaks are drawn, for what stands far off: a cliff's faces, and not a
// column's, which would be too small to see there.
export function createStone(tide, glow, count, span = 1) {
  const material = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9 })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, tide, glow.uniforms, { uLayers: { value: new THREE.Vector3(layerOf("rock"), layerOf("hammered"), layerOf("cast")) }, uSpan: { value: span }, uKeyAt: { value: new THREE.Vector3(...PANELS[0].at) } })
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
  attribute vec3 aStone;
  varying vec3 vPlace;
  varying vec3 vStone;
  varying vec3 vOut;
  uniform float uLevel;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
  vPlace = position;
  vStone = aStone;
  vOut = normal;
  // Seen through water, what is under it looks nearer than it is.
  if (transformed.y < uLevel) transformed.y = uLevel + (transformed.y - uLevel) * 0.74;`)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n  uniform vec3 uLayers;\n  uniform float uSpan;\n  uniform vec3 uKeyAt;\n${HEAD(count)}`)
      .replace("#include <color_fragment>", /* glsl */ `
  vec3 stoneOut = normalize(vOut);
  vec3 stoneBy = pow(abs(stoneOut), vec3(5.0));
  stoneBy /= stoneBy.x + stoneBy.y + stoneBy.z;
  vec3 stoneAt = vPlace / uSpan + vStone.z * vec3(3.7, 1.3, 9.1);
  // A column's sides are rough where it broke as it cooled. Its top the sea has worn into shallow
  // cups, with only the longest cracks left and the small pits.
  float topped = smoothstep(0.3, 0.75, stoneBy.y);
  vec4 rough = laid(stoneAt * mix(vec3(0.9, 1.6, 0.9), vec3(0.52), topped), stoneBy, uLayers.x);
  vec4 cups = laid(stoneAt * 0.83, stoneBy, uLayers.y);
  vec4 broad = mix(vec4(0.0, 0.0, 0.0, 0.5), vec4(rough.xyz * mix(1.5, 0.24, topped) + cups.xyz * mix(0.12, 0.42, topped), rough.w), uGrain);
  vec4 fine = mix(vec4(0.0, 0.0, 0.0, 0.5), laid(stoneAt * 4.6, stoneBy, uLayers.z), uGrain);
  float level = uLevel + swellAt(vPlace.xz);
  // The mark the sea leaves is as uneven as the stone.
  float mark = max(uBeen, level + 0.035) + (broad.w - 0.5) * 0.05 + (fine.w - 0.5) * 0.012;
  float wet = 1.0 - smoothstep(mark - 0.006, mark + 0.012, vPlace.y);
  // (The tide before this one left all of it damp, wetter the lower it is, and its pools a little shrunk.)
  float reached = 1.0 - smoothstep(0.05, 0.16, vPlace.y + (broad.w - 0.5) * 0.12);
  float damp = reached * smoothstep(0.2, 0.55, broad.w * 0.8 + 0.45 * (1.0 - smoothstep(-0.32, 0.02, vPlace.y)));
  float under = level - vPlace.y;
  float pool = smoothstep(0.0006, 0.0028, vStone.x + (broad.w - 0.5) * 0.003 - 0.0022 * (1.0 - wet)) * reached * step(under, 0.0);
  float tone = (0.62 + 0.55 * broad.w) * (0.72 + 0.5 * fine.w) * (0.78 + 0.44 * vStone.z);
  // Dry basalt is a cool grey; weed and the sea's black lichen stain it lower down.
  vec3 dry = mix(vec3(0.052, 0.057, 0.063), vec3(0.09, 0.094, 0.094), smoothstep(0.35, 0.8, broad.w));
  dry = mix(dry, vec3(0.030, 0.042, 0.034), (1.0 - smoothstep(-0.42, -0.1, vPlace.y + (broad.w - 0.5) * 0.2)) * 0.7);
  diffuseColor.rgb = dry * tone * mix(1.0, 0.72, damp) * mix(1.0, 0.42, wet) * mix(1.0, 0.55, pool);`)
      .replace("#include <roughnessmap_fragment>", /* glsl */ `
  float roughnessFactor = mix(mix(0.9, 0.2 + 0.16 * fine.w, damp), 0.13 + 0.2 * fine.w, wet);
  roughnessFactor = mix(roughnessFactor, 0.035, pool);`)
      .replace("#include <normal_fragment_maps>", /* glsl */ `
  // Water fills the small pits, and a pool is as level as the sea.
  vec3 stoneUp = normalize(stoneOut + broad.xyz * mix(1.0, 0.7, wet) + fine.xyz * mix(2.2, 1.1, wet));
  vec3 still = normalize(vec3(0.004 * sin(vPlace.x * 23.0 + uSeconds * 1.1), 1.0, 0.004 * sin(vPlace.z * 27.0 - uSeconds * 0.9)));
  stoneUp = normalize(mix(stoneUp, still, pool));
  normal = normalize((viewMatrix * vec4(stoneUp, 0.0)).xyz);`)
      .replace("#include <aomap_fragment>", /* glsl */ `
  float open = vStone.y;
  reflectedLight.indirectDiffuse *= open;
  reflectedLight.directSpecular *= 0.0; // (the sun itself has set: what shines here is its sky)`)
      .replace("#include <opaque_fragment>", /* glsl */ `
  vec3 eyeTo = normalize(vPlace - cameraPosition);
  vec3 back = reflect(eyeTo, stoneUp);
  // (Grains too small to draw would flash one at a time as the view moves: they share their light.)
  float grain = min(0.7, length(fwidth(stoneUp)) * 1.3);
  roughnessFactor = sqrt(roughnessFactor * roughnessFactor + grain * grain);
  float faces = clamp(-dot(normalize(stoneUp + stoneOut * grain * 5.0), eyeTo), 0.0, 1.0);
  float smoothness = 1.0 - roughnessFactor;
  float wetness = max(wet, 0.8 * damp);
  float give = 0.03 + (max(smoothness, 0.03) - 0.03) * pow(1.0 - faces, 5.0);
  // (A pool is never quite still: what is written on a screen melts in it, and so do its edges. The
  // black stone takes the red out of what it gives back.)
  outgoingLight += screensSeen(skySeen(back, max(roughnessFactor, 0.11)) * 1.7, vPlace, back, max(roughnessFactor, 0.3)) * vec3(0.7, 1.0, 1.02) * give * open * mix(0.25, 1.0, wetness) * step(under, 0.0);
  // Every face has the light of the sky it is turned to, and by night the eye is open wide to it.
  outgoingLight += diffuseColor.rgb * skySeen(normalize(stoneUp + vec3(0.0, 0.4, 0.0)), 1.0) * open * 3.0;
  // The tall soft light that stands to the left of the phone (world.js PANELS) falls on the stones round it.
  vec3 toKey = uKeyAt - vPlace;
  float keyFar = dot(toKey, toKey);
  outgoingLight += diffuseColor.rgb * vec3(0.55, 0.82, 1.0) * max(dot(stoneUp, toKey) / sqrt(keyFar), 0.0) * 6.0 / (4.0 + keyFar) * open;
  // (A wet stone throws a near light back over all of its small faces, more than its colour alone.)
  outgoingLight += (diffuseColor.rgb * vec3(1.8, 2.2, 2.5) + vec3(0.046, 0.066, 0.078) * wetness) * screenLight(vPlace, stoneUp) * mix(0.4, 1.0, open);
  // Where the water meets the stone it curves up to it, and that thin edge catches the sky. (Not as the
  // water gives it back, from an eye below it: there it is too thin to draw, and breaks into dots.)
  float lip = (1.0 - smoothstep(0.0, 0.0045, abs(under))) * step(uLevel, cameraPosition.y);
  outgoingLight += (skySeen(vec3(0.0, 0.3, 0.0), 0.3) + 0.12 * screenLight(vPlace, stoneUp)) * lip * 0.35 * open;
  if (under > 0.0) {
    // Through the water: each colour goes at its own pace, red first.
    float way = under * 0.74 / max(0.3, -eyeTo.y) + under;
    outgoingLight = mix(uDeep, outgoingLight, exp(-way * vec3(7.0, 2.7, 2.2)));
  }
  #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => "device-stone"
  return material
}
