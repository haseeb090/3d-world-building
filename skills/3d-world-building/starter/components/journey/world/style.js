// How things are shaded. A world's shapes and colours are one decision and the way they are
// drawn is another, so the same world can be tried in more than one style. The theme names the
// style (theme.js); add one here when the brief asks for a look these do not give.
//
//   matte     soft, even surfaces under real light and shadow. The quiet default.
//   faceted   every face flat: low-poly, cut-paper, crystalline.
//   toon      light in a few flat steps, like an illustration or an animated film.
//
// These are three.js's own materials with vertex colours. A custom look (outlines, hatching,
// watercolour, a blueprint) is a material written here and handed back the same way.
import * as THREE from "three"
import { SHADE, SHADE_HEAD } from "./shade"

// The world's clock: how far the home journey has come, in its beats. The scene sets it on
// every picture, and parts built with `builder.at(t)` grow in as it passes their moment.
export const TIME = { value: 0 }

// How strongly things that give light of their own show: full at night, faint by day. The scene
// sets it from the hour (the look's `glowLife`).
export const GLOW = { value: 1 }

// The scene's clock in seconds, for what moves of its own accord (water), and the sky the water
// gives back. The scene sets both on every picture.
export const SECONDS = { value: 0 }
export const SKY = { value: new THREE.Color() }

// The way to the sun, for light that is seen in the air (Beams.js). The scene sets it.
export const SUN = { value: new THREE.Vector3(-0.5, 0.6, 0.62).normalize() }

// Water: a level sheet whose surface moves. Its waves are only in how it catches the light (the
// sheet itself stays flat, so nothing pokes through it), and toward the horizon it gives back
// the sky of the hour. `waves`: 0 for a still pond, 1 for a harbour, 2 for open sea.
const WATER_VERTEX = /* glsl */ `
  varying vec3 vWaterAt;
`
const WATER_FRAGMENT = /* glsl */ `
  uniform float uSeconds;
  uniform float uWaves;
  uniform vec3 uSky;
  varying vec3 vWaterAt;
  // The slope of a few travelling waves, their crests bent by a slow warp so none runs in a ruled
  // line across the whole sheet.
  vec2 waterSlope(vec2 q, float t) {
    q += 3.0 * vec2(sin(q.y * 0.071 + t * 0.13), cos(q.x * 0.083 - t * 0.11));
    vec2 g = vec2(0.0);
    g += vec2(0.8, 0.3) * cos(dot(q, vec2(0.8, 0.3)) * 0.61 + t * 0.9) * 0.7;
    g += vec2(-0.45, 0.9) * cos(dot(q, vec2(-0.45, 0.9)) * 1.37 + t * 1.4) * 0.55;
    g += vec2(0.2, -1.0) * cos(dot(q, vec2(0.2, -1.0)) * 2.93 + t * 2.1) * 0.35;
    g += vec2(-0.9, -0.25) * cos(dot(q, vec2(-0.9, -0.25)) * 5.17 + t * 3.2) * 0.2;
    g += vec2(0.55, -0.8) * cos(dot(q, vec2(0.55, -0.8)) * 8.9 + t * 4.1) * 0.12;
    return g;
  }
`

export function createWater({ color = "#3f6f86", waves = 1 } = {}) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.88 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSeconds = SECONDS
    shader.uniforms.uWaves = { value: waves }
    shader.uniforms.uSky = SKY
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${WATER_VERTEX}`)
      .replace("#include <project_vertex>", "#include <project_vertex>\n  vWaterAt = (modelMatrix * vec4(transformed, 1.0)).xyz;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${WATER_FRAGMENT}`)
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
  // Far off, small waves are finer than a pixel and only shimmer: the sea calms with distance.
  float near = 1.0 - 0.75 * smoothstep(60.0, 420.0, length(vViewPosition));
  vec2 slope = waterSlope(vWaterAt.xz, uSeconds) * 0.085 * uWaves * near;
  normal = normalize((viewMatrix * vec4(normalize(vec3(-slope.x, 1.0, -slope.y)), 0.0)).xyz);`
      )
      .replace(
        "#include <opaque_fragment>",
        `float facing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  outgoingLight = mix(outgoingLight, uSky, pow(1.0 - facing, 4.0) * 0.75);
  #include <opaque_fragment>`
      )
  }
  material.customProgramCacheKey = () => "journey-water"
  return material
}

const GROW = /* glsl */ `
  attribute float aBorn;
  attribute vec3 aPivot;
  uniform float uT;
  float journeyGrow() {
    float grown = clamp((uT - aBorn) / 0.22, 0.0, 1.0);
    return grown * grown * (3.0 - 2.0 * grown);
  }
`

// Light of a thing's own, in its own colour. A geometry without the attribute (terrain) reads 0.
const SHINE_VERTEX = /* glsl */ `
  attribute float aGlow;
  varying float vJourneyGlow;
`
const SHINE_FRAGMENT = /* glsl */ `
  uniform float uGlow;
  varying float vJourneyGlow;
`

// Shade where things meet (shade.js), and the sky's light glancing off the edges of what is round
// or upright: with both, a form reads as a form where the sun does not reach it. Level ground
// takes no glance: a plain would turn to sky at the horizon.
const SHADED = /* glsl */ `
  vec3 journeyFacing = inverseTransformDirection(normal, viewMatrix);
  float journeyLit = journeyShade(cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz, journeyFacing);
  #ifdef JOURNEY_FOOTED
    // A thing set down on the ground is darker toward its foot, however small it is.
    journeyLit *= mix(1.0 - 0.4 * min(uShade, 1.5), 1.0, smoothstep(0.0, 0.6, vJourneyRise));
  #endif
  reflectedLight.indirectDiffuse *= journeyLit;
  // Where shadows are drawn they say what the sun cannot reach, and the shade only deepens them.
  // Where none are (the lighter picture) the shade is all there is to say it.
  #ifdef USE_SHADOWMAP
    reflectedLight.directDiffuse *= mix(1.0, journeyLit, 0.3);
  #else
    reflectedLight.directDiffuse *= mix(1.0, journeyLit, 0.75);
  #endif
`
const RIMMED = /* glsl */ `
  float journeyEdge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  outgoingLight += uSky * diffuseColor.rgb * journeyEdge * journeyEdge * journeyEdge * journeyLit * (1.0 - smoothstep(0.45, 0.95, journeyFacing.y)) * uRim;
`

function shade(reveal, footed) {
  return (shader) => {
    shader.uniforms.uGlow = GLOW
    if (SHADE.on) {
      Object.assign(shader.uniforms, { uShadeMap: SHADE.map, uShadeMin: SHADE.min, uShadeInv: SHADE.inv, uShadeStep: SHADE.step, uShadeReach: SHADE.reach, uShadeLod: SHADE.lod, uShadeWeigh: SHADE.weigh, uShade: SHADE.amount, uShadeBlock: SHADE.block, uSky: SKY, uRim: SHADE.rim })
      if (footed) {
        shader.vertexShader = shader.vertexShader
          .replace("#include <common>", "#include <common>\n  attribute float aRise;\n  varying float vJourneyRise;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vJourneyRise = aRise;")
      }
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n#define JOURNEY_SHADE ${SHADE.taps}\n${footed ? "#define JOURNEY_FOOTED\n  varying float vJourneyRise;\n" : ""}${SHADE_HEAD}\n  uniform vec3 uSky;\n  uniform float uRim;`)
        .replace("#include <aomap_fragment>", `#include <aomap_fragment>\n${SHADED}`)
        .replace("#include <opaque_fragment>", `${RIMMED}\n  #include <opaque_fragment>`)
    }
    let vertex = shader.vertexShader.replace("#include <common>", `#include <common>\n${SHINE_VERTEX}`)
    vertex = vertex.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vJourneyGlow = aGlow;")
    if (reveal) {
      shader.uniforms.uT = TIME
      vertex = vertex
        .replace("#include <common>", `#include <common>\n${GROW}`)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed = aPivot + (transformed - aPivot) * max(journeyGrow(), 0.0001);")
    }
    shader.vertexShader = vertex
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${SHINE_FRAGMENT}`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * vJourneyGlow * uGlow;")
  }
}

// Light in four flat steps, for the toon style.
let steps = null
const toonSteps = () => {
  if (!steps) {
    steps = new THREE.DataTexture(new Uint8Array([70, 140, 205, 255]), 4, 1, THREE.RedFormat)
    steps.minFilter = steps.magFilter = THREE.NearestFilter
    steps.needsUpdate = true
  }
  return steps
}

// A material for anything with vertex colours. `reveal`: the geometry came from the builder and
// its parts may grow in on the journey (terrain and scattered things do not, and must not ask).
// `footed`: the geometry says how far up itself each point is (shade.js `footed`), and is drawn
// darker toward its foot: for what is scattered.
export function createMaterial(style = "matte", { reveal = false, footed = false, ...rest } = {}) {
  const material = style === "toon"
    ? new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonSteps(), ...rest })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, flatShading: style === "faceted", ...rest })
  material.onBeforeCompile = shade(reveal, footed)
  // The kinds share one function, so three.js must be told they compile differently.
  material.customProgramCacheKey = () => `journey-${reveal ? "grow" : "still"}-${SHADE.on ? SHADE.taps : 0}${footed ? "-footed" : ""}`
  return material
}

// What casts the shadow of a thing that grows in: the same growing, or its shadow would stand
// there before it does.
export function createDepth() {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uT = TIME
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${GROW}`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed = aPivot + (transformed - aPivot) * max(journeyGrow(), 0.0001);")
  }
  return material
}
