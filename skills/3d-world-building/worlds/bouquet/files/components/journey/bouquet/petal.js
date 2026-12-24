// How petals and leaves take the light. They are thin: the sun comes through them, stronger between the
// veins, and what falls on one from behind shows on its face. They lie in layers: a point deep in a
// flower sees little of the sky (plant.js worked out how much), and in a bunch or a full bucket what is
// under the heads sees less still (MASSES). Light that has been about among petals takes their colour,
// so the folds of a white flower stay white and those of a yellow one turn gold.
//
// The rest is the world's own light (world/style.js inWorld).
import * as THREE from "three"
import { asset } from "../asset"
import { holdAsset } from "../store"
import { inWorld } from "../world/style"
import { HAND } from "../world/world"
import { SHEET } from "./wrap"

// Where flowers stand close: [x, y, z] the middle of the heads, and how far they reach round it. What
// is within, and under, is in their shade.
export const MASSES = { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, -100, 0, 0.001)) }

let skins = null
function loadSkins() {
  if (skins) return skins
  const release = holdAsset()
  skins = new THREE.TextureLoader().load(asset("/bouquet/skins.webp"), release, undefined, release)
  skins.colorSpace = THREE.NoColorSpace
  skins.anisotropy = 8
  return skins
}

const VERTEX = /* glsl */ `
  attribute vec2 aSkin;
  attribute vec4 aPetal;
  attribute vec4 aHold;
  uniform vec4 uPaper;
  uniform vec4 uMasses[10];
  varying vec2 vSkin;
  varying vec4 vPetal;
  varying vec4 vPetalAt; // where it is, and what is left of it
  varying float vDeep;
`
// `aHold` is a stem's own: the height it is cut at, how far its foot is drawn in under the point it is held
// by, so that a wide bunch stands in a narrow vase, how far that point is below its origin, and how far the
// paper has closed on it: PAPER is where that is tied, and its cone (wrap.js) presses in what it goes round.
// A leaf well outside the cone is under the paper, out of sight, and is not drawn.
// The last of its four numbers is how wide the paper stands (wrap.js `open`).
export const PAPER = { value: new THREE.Vector4(HAND[0], SHEET.high, HAND[2], 0) }
const HOLD = /* glsl */ `
  vec4 petalAt = vec4(transformed, 1.0);
  float petalLeft = 1000.0; // what is below nothing is not drawn
  #ifdef USE_INSTANCING
    petalAt = instanceMatrix * petalAt;
    vec3 grip = instanceMatrix[3].xyz - instanceMatrix[1].xyz * aHold.z;
    if (petalAt.y < grip.y) petalAt.xz = mix(grip.xz, petalAt.xz, aHold.y);
    if (aHold.w > 0.0) {
      vec2 off = petalAt.xz - uPaper.xz;
      float rise = petalAt.y - uPaper.y, up = max(rise, 0.0), far = max(length(off), 0.0001), side = off.x / far;
      float most = 0.12 + (0.1 + 0.18 * uPaper.w + (0.5 + 0.28 * uPaper.w) * up) * up, free = 0.7 * most;
      float kept = far < free ? far : min(most, free + (far - free) * 0.45);
      // Its edge is low in front and stands up at the sides.
      float edge = 0.55 + 0.45 * side * side;
      float held = aHold.w * smoothstep(-0.3, -0.05, rise) * (1.0 - smoothstep(edge, edge + 0.2, up));
      petalAt.xz = uPaper.xz + off * mix(1.0, kept / far, held);
      petalLeft = mix(4.0, 1.38, held) - far / most;
    }
    petalLeft = min(petalLeft, petalAt.y - aHold.x);
  #endif
  petalAt = modelMatrix * petalAt;
  gl_Position = projectionMatrix * viewMatrix * petalAt;
`
const PLACE = /* glsl */ `
  ${HOLD}
  mvPosition = viewMatrix * petalAt;
  vSkin = aSkin;
  vPetal = aPetal;
  vPetalAt = vec4(petalAt.xyz, petalLeft);
  vDeep = 1.0;
  for (int i = 0; i < 10; i++) {
    vec3 off = petalAt.xyz - uMasses[i].xyz;
    off.y = max(off.y, 0.0);
    float within = 1.0 - length(off) / uMasses[i].w;
    vDeep *= 1.0 - 0.74 * smoothstep(0.02, 0.85, within);
  }
`
const HEAD = /* glsl */ `
  uniform sampler2D uSkins;
  varying vec2 vSkin;
  varying vec4 vPetal;
  varying vec4 vPetalAt;
  varying float vDeep;
  vec3 petalSkin;
  vec3 petalLeak;
  float petalDetail; // how much lighter or darker its veins and folds make it here
  // How tall the relief of each skin stands, in the scene's metres: SKINS (plant.js), in their order.
  float petalRelief(vec2 at) {
    float cell = floor(at.x * 4.0) + 4.0 * floor((1.0 - at.y) * 3.0);
    if (cell < 3.5) return cell < 0.5 ? 0.0006 : cell < 1.5 ? 0.0011 : cell < 2.5 ? 0.002 : 0.0016;
    if (cell < 7.5) return cell < 4.5 ? 0.0058 : cell < 5.5 ? 0.0014 : cell < 6.5 ? 0.0022 : 0.0014;
    return cell < 8.5 ? 0.0026 : cell < 9.5 ? 0.0009 : cell < 10.5 ? 0.0016 : 0.0022;
  }
  // Shade that has come and gone between coloured petals (after Jimenez and others, 2016).
  vec3 petalShade(float open, vec3 tint) {
    vec3 a = 2.0404 * tint - 0.3324, b = -4.7951 * tint + 0.6417, c = 2.7552 * tint + 0.6903;
    return max(vec3(open), ((open * a + b) * open + c) * open);
  }
`
const COLOUR = /* glsl */ `
  if (vPetalAt.w < 0.0) discard;
  petalSkin = texture2D(uSkins, vSkin).rgb;
  petalDetail = mix(0.62, 1.38, petalSkin.r);
  diffuseColor.rgb *= petalDetail;
  float petalFace = clamp(gl_FrontFacing ? vPetal.y : vPetal.z, 0.0, 1.0), petalBack = clamp(gl_FrontFacing ? vPetal.z : vPetal.y, 0.0, 1.0);
  // The more petals stand behind it, the less has come this far.
  journeyLetThrough = vPetal.x * (0.45 + 1.1 * petalSkin.g) * mix(0.3, 1.0, petalBack);
  petalLeak = 0.3 * vPetal.x * diffuseColor.rgb;
`
const NORMAL = /* glsl */ `
  {
    vec2 e = max(vec2(1.0 / 1024.0, 1.0 / 1536.0), fwidth(vSkin) * 0.7);
    float across = (texture2D(uSkins, vSkin + vec2(e.x, 0.0)).b - texture2D(uSkins, vSkin - vec2(e.x, 0.0)).b) / (2.0 * e.x);
    float up = (texture2D(uSkins, vSkin + vec2(0.0, e.y)).b - texture2D(uSkins, vSkin - vec2(0.0, e.y)).b) / (2.0 * e.y);
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    vec2 sx = dFdx(vSkin), sy = dFdy(vSkin);
    vec3 qx = cross(py, normal), qy = cross(normal, px);
    float area = dot(px, qx);
    if (area > 1e-12) {
      vec3 slope = ((qx * sx.x + qy * sy.x) * across + (qx * sx.y + qy * sy.y) * up) / area * petalRelief(vSkin) * faceDirection;
      float steep = length(slope);
      vec3 toSun = (viewMatrix * vec4(uSunWay, 0.0)).xyz;
      float flatly = 0.35 + abs(dot(normal, toSun));
      normal = normalize(normal - slope * min(1.0, 0.9 / max(steep, 0.0001)));
      petalDetail *= clamp((0.35 + abs(dot(normal, toSun))) / flatly, 0.75, 1.3);
    }
  }
`
const LIGHT = /* glsl */ `
  float petalOpen = petalFace * clamp(vDeep, 0.0, 1.0);
  float petalBehind = petalBack * clamp(vDeep, 0.0, 1.0);
  vec3 petalTint = min(diffuseColor.rgb, vec3(0.95));
  reflectedLight.indirectDiffuse *= petalShade(petalOpen, petalTint);
  reflectedLight.indirectSpecular *= petalOpen;
  reflectedLight.directDiffuse *= petalShade(mix(1.0, petalOpen, 0.45), petalTint);
  reflectedLight.directSpecular *= smoothstep(0.1, 0.7, petalOpen);
  // What falls on its other side, come through.
  vec3 petalOther = journeyBounce(journeyAt, -journeyFacing, getHemisphereLightIrradiance(hemisphereLights[0], -normal));
  reflectedLight.indirectDiffuse += journeyLetThrough * petalOther * petalShade(petalBehind, petalTint) * diffuseColor.rgb * sqrt(petalTint) * RECIPROCAL_PI * 0.9;
`
// What the sun falls on, or comes through, is far past what a picture can show. It is eased in here, and not its
// veins and folds, which stay as they are however bright it is; and its colour is kept, where the picture's own
// curve would pale it, and take orange to coral.
const HELD = /* glsl */ `
  float petalMost = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)), petalLeast = min(outgoingLight.r, min(outgoingLight.g, outgoingLight.b));
  float petalLit = petalMost / petalDetail, petalRoom = mix(0.6, 0.35, petalLeast / max(petalMost, 0.0001));
  float petalOver = max(petalLit - 0.6, 0.0) / petalRoom;
  outgoingLight *= (min(petalLit, 0.6) + petalRoom * petalOver / (1.0 + petalOver)) / max(petalLit, 0.0001);
`
export function petalMaterial() {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, metalness: 0 })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uSkins: { value: loadSkins() }, uMasses: MASSES, uPaper: PAPER })
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${VERTEX}`)
      .replace("#include <project_vertex>", `#include <project_vertex>\n${PLACE}`)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${HEAD}`)
      .replace("journeyLetThrough = journeyThrough;", `journeyLetThrough = journeyThrough;\n${COLOUR}`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor = clamp(vPetal.w * mix(1.12, 0.9, petalSkin.b), 0.1, 1.0);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${NORMAL}`)
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>\n${LIGHT}`)
      .replace("#include <opaque_fragment>", `${HELD}\n#include <opaque_fragment>`)
      .replace("getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0", "mix( petalLeak, vec3( 1.0 ), getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) ) : vec3( 1.0 )")
  }
  material.customProgramCacheKey = () => "bouquet-petal"
  return inWorld(material)
}

// What casts their shadow: the same stems, drawn in and cut the same.
export function petalDepth() {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPaper = PAPER
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aHold;\nuniform vec4 uPaper;\nvarying float vOver;")
      .replace("#include <project_vertex>", `#include <project_vertex>\n${HOLD}\n  vOver = petalLeft;`)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vOver;")
      .replace("#include <map_fragment>", "#include <map_fragment>\n  if (vOver < 0.0) discard;")
  }
  material.customProgramCacheKey = () => "bouquet-petal-depth"
  return material
}
