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

// The world's clock: how far the home journey has come, in its beats. The scene sets it on
// every picture, and parts built with `builder.at(t)` grow in as it passes their moment.
export const TIME = { value: 0 }

const GROW = /* glsl */ `
  attribute float aBorn;
  attribute vec3 aPivot;
  uniform float uT;
  float journeyGrow() {
    float grown = clamp((uT - aBorn) / 0.22, 0.0, 1.0);
    return grown * grown * (3.0 - 2.0 * grown);
  }
`
const grows = (shader) => {
  shader.uniforms.uT = TIME
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${GROW}`)
    .replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed = aPivot + (transformed - aPivot) * max(journeyGrow(), 0.0001);")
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
export function createMaterial(style = "matte", { reveal = false, ...rest } = {}) {
  const material = style === "toon"
    ? new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonSteps(), ...rest })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, flatShading: style === "faceted", ...rest })
  if (reveal) material.onBeforeCompile = grows
  return material
}

// What casts the shadow of a thing that grows in: the same growing, or its shadow would stand
// there before it does.
export function createDepth() {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  material.onBeforeCompile = grows
  return material
}
