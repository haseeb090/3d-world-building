// Finishes: what a product's surfaces are made of, each a small function returning a three.js
// material. A form's parts name the finish they have unless the product says otherwise:
//
//   finish: "brushed"                                  the body's finish
//   finish: { body: "brushed", label: "matte", cap: { kind: "plastic", color: "#2c3034" } }
//
// A finish is a name, or { kind, ...options }:
//   aluminium  bare metal, a little soft                   { color }
//   brushed    the same, its light drawn out along the grain (anisotropy; not in lite)
//   gloss      printed and varnished; `metal` 0 to 1 for ink on metal, as on a can   { metal }
//   matte      printed, no varnish                         { metal }
//   paper      an uncoated paper label
//   card       board, the inside of a carton
//   plastic    moulded plastic                             { color, gloss, metal }
//   softTouch  a velvety coating that takes the light softly   { color }
//   glass      clear, amber, green, blue, frosted: reflection and edges that darken as they
//              turn away, no transmission pass             { tint, frosted }
//   liquid     what a bottle or jar holds                  { color, still }; `still` for the open
//              surface of a drink in a cup: smooth, and its own colour more than the studio's
//   screen     a screen lit from within: it glows a little and reflects the studio
//   dark       black glass, a device's front
//
// The label's picture is the material's `map`: where it is transparent, the pack's own
// material under it shows through, as bare metal does through the clear parts of a can's print.
// Optional maps from files, as scripts/finish.cjs makes them from the label: `roughness` and
// `metalness` (grey pictures: they then set the label's roughness and metalness outright, so foil
// shines where the ink does not) and `normal` (embossing).
//
// Every material is given the studio's light as its envMap (studio.js), and nothing else in the
// scene is: a world is lit as before. Plain three.js, so the playground uses the same.
import * as THREE from "three"
import { GLASS } from "./shapes.js"

// The colours the finishes start from: the pack's own, like a world's paints. The picture drawn
// with no WebGL (product/wrap.js) reads them too.
export const SWATCH = {
  aluminium: "#d5d8dc",
  brushed: "#c9cdd2",
  gloss: "#ffffff",
  matte: "#ffffff",
  paper: "#f3f1ea",
  card: "#ece8de",
  plastic: "#eef0ec",
  softTouch: "#30343a",
  liquid: "#e9c75e",
  screen: "#000000",
  dark: "#0c0e11",
  glass: "#e4efec",
}
export { GLASS }

const MAKE = {
  aluminium: ({ color = SWATCH.aluminium }) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: 0.24 }),
  brushed: ({ color = SWATCH.brushed }, { lite }) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: 0.34, anisotropy: lite ? 0 : 0.75 }),
  gloss: ({ metal = 0, color = SWATCH.gloss }) => new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: 0.3, clearcoat: 0.85, clearcoatRoughness: 0.1 }),
  matte: ({ metal = 0, color = SWATCH.matte }) => new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: 0.74 }),
  paper: ({ color = SWATCH.paper }) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.9, sheen: 0.25, sheenRoughness: 0.9 }),
  card: ({ color = SWATCH.card }) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.86 }),
  plastic: ({ color = SWATCH.plastic, gloss = 0.6, metal = 0 }) => new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: 0.62 - 0.5 * gloss, clearcoat: 0.4 * gloss, clearcoatRoughness: 0.2 }),
  softTouch: ({ color = SWATCH.softTouch }) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.72, sheen: 0.6, sheenRoughness: 0.75, sheenColor: new THREE.Color("#ffffff").multiplyScalar(0.25) }),
  // Light comes through a drink: it glows a little with its own colour, so it never reads as a
  // dark fill behind the glass.
  // It is lighter in the middle, where the light comes through least of it, and deeper at its
  // edges.
  liquid: ({ color = SWATCH.liquid, still = false }) => patch(new THREE.MeshPhysicalMaterial({ color, roughness: still ? 0.14 : 0.25, envMapIntensity: still ? 0.3 : 1, emissive: new THREE.Color(color).multiplyScalar(0.26) }), "liquid", (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;",
      `float journeyCore = pow(clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 0.7);
  vec3 outgoingLight = (totalDiffuse + totalSpecular + totalEmissiveRadiance) * mix(0.68, 1.14, journeyCore);`
    )
  }),
  dark: ({ color = SWATCH.dark }) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }),
  // Lit from within: the light of the scene does not darken it, and the studio shows faintly in it.
  screen: () => new THREE.MeshBasicMaterial({ color: "#f2f2f2", combine: THREE.MixOperation, reflectivity: 0.07 }),
  // What is inside shows through the face; the rim, where the glass turns away, is thicker and
  // reflects: light on clear glass, deeper in the tint on coloured glass.
  glass: ({ tint = "clear", frosted = false }) => {
    const frost = frosted || tint === "frosted"
    const clear = tint === "clear" || tint === "frosted"
    const material = new THREE.MeshPhysicalMaterial({
      color: GLASS[tint] || tint, roughness: frost ? 0.42 : 0.04, metalness: 0,
      transparent: true, opacity: frost ? 0.5 : clear ? 0.08 : 0.7, depthWrite: false, envMapIntensity: 1.6,
      // Light through coloured glass keeps its colour: a little of the tint is its own.
      emissive: clear ? new THREE.Color(0) : new THREE.Color(GLASS[tint] || tint).multiplyScalar(0.32),
    })
    patch(material, `glass-${clear ? "clear" : "tint"}`, glassEdge(clear ? { shade: 1.15, rim: 0.62, light: 0.3 } : { shade: 0.6, rim: 0.82, light: 0.08 }))
    return material
  },
}
export const FINISH_NAMES = Object.keys(MAKE)

// A material for a finish. `spec`: a name or { kind, ...options }. `envMap`, `envTurn`: the
// studio and its turn about the vertical. `lite`: the lighter picture (no anisotropy).
export function makeFinish(spec, { envMap = null, envTurn = 0, lite = false, maps = {} } = {}) {
  const { kind, ...options } = typeof spec === "string" ? { kind: spec } : spec
  const make = MAKE[kind]
  if (!make) throw new Error(`no finish called ${kind}: there are ${FINISH_NAMES.join(", ")}`)
  const material = make(options, { lite })
  material.envMap = envMap
  if (material.envMapRotation) material.envMapRotation.set(0, envTurn, 0)
  if (maps.roughness) {
    material.roughnessMap = maps.roughness
    material.roughness = 1
  }
  if (maps.metalness) {
    material.metalnessMap = maps.metalness
    material.metalness = 1
  }
  if (maps.normal) material.normalMap = maps.normal
  return material
}

// ---------------------------------------------------------------- shader additions
// A material may be given several additions (glass edges, a label that peels, cold drops): each
// is kept under a name, and three.js is told the names so differing ones compile apart.
export function patch(material, name, apply) {
  const list = material.userData.patches || (material.userData.patches = [])
  list.push([name, apply])
  material.onBeforeCompile = (shader) => list.forEach(([, each]) => each(shader))
  material.customProgramCacheKey = () => `journey-product:${list.map(([each]) => each).join(",")}`
  return material
}

// What lies over a label (a screen's layers) is not there inside the label's lens, so the lens
// shows the picture under the label and nothing between.
export function lensHole(uniforms) {
  return (shader) => {
    shader.uniforms.uLens = uniforms.uLens
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n  uniform vec4 uLens;")
      .replace("#include <map_fragment>", "#include <map_fragment>\n  diffuseColor.a *= 1.0 - (1.0 - smoothstep(uLens.z * 0.88, uLens.z, distance(gl_FragCoord.xy, uLens.xy))) * uLens.w;")
  }
}

// Glass: more of it is seen where it turns away from the eye (its edges are thicker), `shade`
// times as bright there, up to `rim` opaque, with `light` of white reflected on it; what it
// reflects is not thinned by its transparency.
function glassEdge({ shade, rim, light }) {
  return (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;",
        `float journeyFacing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  float journeyEdge = pow(1.0 - journeyFacing, 2.2);
  diffuseColor.a = mix(diffuseColor.a, ${rim.toFixed(2)}, journeyEdge);
  vec3 outgoingLight = totalDiffuse * mix(1.0, ${shade.toFixed(2)}, journeyEdge) + vec3(${light.toFixed(2)}) * journeyEdge + totalSpecular / max(diffuseColor.a, 0.2) + totalEmissiveRadiance;`
      )
  }
}

// A label: two pictures with a cross-fade between them (a change of flavour), a plain back
// where the sheet is seen from behind, and the peel. Wrapped, the label is a band round the
// form; peeled (`uPeel` 0 to 1) it unwinds from the seam the way tape leaves a roll, swings
// round the form like a door and stands flat beside it, leaning back a touch. The peel is done
// here, in the vertex shader, so the strip is the same geometry all the way.
//   uWrap   radius, foot of the band, top of the band, gap left beside the form (mm)
//   uArc    how far round the label goes, 0 to 1 (a front label is less than 1)
// A flat label (a card, a screen, a box's face) takes the cross-fade and the plain back only
// (`peel: false`).
export function labelPatch(uniforms, { peel = true } = {}) {
  return (shader) => {
    Object.assign(shader.uniforms, uniforms)
    if (peel) shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
  uniform float uPeel;
  uniform vec4 uWrap;
  uniform float uArc;
  vec3 journeyFlat;
  vec3 journeyFlatNormal;
  // Where a point of the label is at this much peel, and which way it faces. The label goes uArc
  // of the way round, centred on the front; u runs across it from its left edge.
  void journeyPeel(vec3 p, vec3 normal0, float u) {
    float R = uWrap.x;
    float W = 6.2831853 * R * uArc;
    float a = smoothstep(0.0, 0.6, uPeel);
    float b = smoothstep(0.5, 1.0, uPeel);
    // The angle round the form where the sheet leaves it (the angle of the point at u = 1 - a).
    float contact = 3.14159265 + (0.5 + (0.5 - a) * uArc) * 6.2831853;
    vec3 q = p;
    vec3 n = normal0;
    if (u > 1.0 - a) {
      // Each row leaves from its own radius (a can's print runs onto the narrower neck), the
      // sheet flat from there at the label's full width; all of it at the wall once it is off.
      float r = mix(length(p.xz), R, a);
      float s = (u - (1.0 - a)) * W;
      q = vec3(r * sin(contact), p.y, r * cos(contact)) + s * vec3(cos(contact), 0.0, -sin(contact));
      n = vec3(sin(contact), 0.0, cos(contact));
    }
    // Then a turn about the form's axis that brings the sheet's face to the front (half a turn
    // for a whole wrap), down to the foot, out to the side, and leaning back.
    float turn = b * 3.14159265 * uArc;
    float c = cos(turn);
    float s2 = sin(turn);
    q = vec3(q.x * c + q.z * s2, q.y, -q.x * s2 + q.z * c);
    n = vec3(n.x * c + n.z * s2, n.y, -n.x * s2 + n.z * c);
    q += b * vec3(R + uWrap.w, -uWrap.y, -R);
    float lean = b * 0.1;
    float cl = cos(lean);
    float sl = sin(lean);
    journeyFlat = vec3(q.x, q.y * cl + q.z * sl, -q.y * sl + q.z * cl);
    journeyFlatNormal = vec3(n.x, n.y * cl + n.z * sl, -n.y * sl + n.z * cl);
  }`
      )
      .replace("#include <beginnormal_vertex>", "journeyPeel(position, normal, uv.x);\n  vec3 objectNormal = journeyFlatNormal;\n  #ifdef USE_TANGENT\n  vec3 objectTangent = vec3( tangent.xyz );\n  #endif")
      .replace("#include <begin_vertex>", "vec3 transformed = journeyFlat;\n  #ifdef USE_ALPHAHASH\n  vPosition = vec3( position );\n  #endif")
    // On a turned form each picture lies by its own fit inside the label (uFitNow, uFitNext:
    // arc, foot and top of its band), clear round it: a variant of another shape is not
    // stretched to the label's geometry, which takes in every picture's fit.
    const fitted = peel
      ? `float journeyY = uWrap.y + vMapUv.y * (uWrap.z - uWrap.y);
  vec2 journeyNow = vec2(0.5 + (vMapUv.x - 0.5) * uArc / uFitNow.x, (journeyY - uFitNow.y) / (uFitNow.z - uFitNow.y));
  vec2 journeyNext = vec2(0.5 + (vMapUv.x - 0.5) * uArc / uFitNext.x, (journeyY - uFitNext.y) / (uFitNext.z - uFitNext.y));
  float journeyInNow = step(0.0, journeyNow.x) * step(journeyNow.x, 1.0) * step(0.0, journeyNow.y) * step(journeyNow.y, 1.0);
  float journeyInNext = step(0.0, journeyNext.x) * step(journeyNext.x, 1.0) * step(0.0, journeyNext.y) * step(journeyNext.y, 1.0);
  vec4 sampledDiffuseColor = mix(texture2D(map, journeyNow) * journeyInNow, texture2D(uMapNext, journeyNext) * journeyInNext, uFade);
  float journeyCover = mix(journeyInNow, journeyInNext, uFade);
  vec2 journeyAt = journeyNow;
  float journeyIn = journeyInNow;`
      : `vec4 sampledDiffuseColor = mix(texture2D(map, vMapUv), texture2D(uMapNext, vMapUv), uFade);
  float journeyCover = 1.0;
  vec2 journeyAt = vMapUv;
  float journeyIn = 1.0;`
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n  uniform sampler2D uMapNext;\n  uniform float uFade;\n  uniform vec3 uBack;\n  uniform sampler2D uUnder;\n  uniform vec4 uLens;${peel ? "\n  uniform vec4 uWrap;\n  uniform float uArc;\n  uniform vec4 uFitNow;\n  uniform vec4 uFitNext;" : ""}`)
      .replace(
        "#include <map_fragment>",
        `#ifdef USE_MAP
  ${fitted}
  // The picture under the label (a product with an under picture), seen through a round lens that follows the pointer:
  // uLens is its middle and radius in px of the picture drawn, and how far it has opened.
  if (uLens.w > 0.001) {
    float journeyFar = distance(gl_FragCoord.xy, uLens.xy);
    float journeyLens = (1.0 - smoothstep(uLens.z * 0.88, uLens.z, journeyFar)) * uLens.w;
    sampledDiffuseColor = mix(sampledDiffuseColor, texture2D(uUnder, journeyAt) * journeyIn, journeyLens);
    // Its rim a shade darker, as the edge of a glass is.
    sampledDiffuseColor.rgb *= 1.0 - 0.3 * uLens.w * smoothstep(uLens.z * 0.86, uLens.z * 0.95, journeyFar) * (1.0 - smoothstep(uLens.z * 0.97, uLens.z * 1.04, journeyFar));
  }
  // Seen from behind, a peeled sheet is plain stock. (A see-through material drawn on both
  // sides is drawn twice, its back with the faces flipped: FLIP_SIDED.)
  bool journeyFront = gl_FrontFacing;
  #ifdef FLIP_SIDED
  journeyFront = !journeyFront;
  #endif
  if (!journeyFront) sampledDiffuseColor = vec4(uBack, journeyCover);
  diffuseColor *= sampledDiffuseColor;
  #endif`
      )
  }
}

// Cold: a drink straight from the fridge, beaded with drops. Worked out in the fragment shader
// from where the point is round the form (no texture): drops of a few sizes on a fine mist, each
// a little dome that catches the studio, glossier than what it sits on and dark at its rim. One
// drop at a time runs down the front, by the scene's clock. `uDrops` is 1 for the full picture,
// 0.5 for the lighter one (the small drops go), 0 for none.
//   uCold   radius of the form, how strongly (0 to 1), seconds, height of the run (mm)
// On a label (`peel: true`) the drops dry off as it is peeled, so the flat sheet is clean.
export function coldPatch(uniforms, { peel = false } = {}) {
  return (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\n  varying vec3 vColdAt;\n  varying vec3 vColdT;\n  varying vec3 vColdB;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vColdAt = position;\n  vColdT = normalize(normalMatrix * vec3(position.z, 0.0, -position.x));\n  vColdB = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));")
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
  uniform vec4 uCold;
  uniform float uDrops;
  ${peel ? "uniform float uPeel;" : ""}
  varying vec3 vColdAt;
  varying vec3 vColdT;
  varying vec3 vColdB;
  float coldHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // The tallest drop over a point: x its height, yz its slope round and up (mm).
  vec3 coldDrops(vec2 q, float cell, float around, float seed, float fill) {
    vec2 id = floor(q / cell);
    vec3 best = vec3(0.0);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 c = id + vec2(float(i), float(j));
        vec2 key = vec2(mod(c.x, around), c.y) + seed;
        if (coldHash(key + 3.3) > fill) continue;
        vec2 centre = (c + 0.2 + 0.6 * vec2(coldHash(key), coldHash(key + 1.7))) * cell;
        float r = cell * (0.12 + 0.2 * coldHash(key + 7.1));
        vec2 d = (q - centre) * vec2(1.0, 0.86);
        float k = dot(d, d) / (r * r);
        if (k < 1.0) {
          float h = sqrt(1.0 - k) * r * 0.55;
          if (h > best.x) best = vec3(h, -0.55 * d / (r * max(sqrt(1.0 - k), 0.2)) * vec2(1.0, 0.86));
        }
      }
    }
    return best;
  }`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
  float coldOn = uCold.y${peel ? " * (1.0 - smoothstep(0.1, 0.6, uPeel))" : ""};
  float coldAngle = atan(vColdAt.x, vColdAt.z);
  vec2 coldAt = vec2(coldAngle * uCold.x, vColdAt.y);
  float coldWay = 6.2831853 * uCold.x;
  vec3 coldBig = coldDrops(coldAt, 4.2, floor(coldWay / 4.2), 0.0, 0.32);
  vec3 coldSmall = uDrops > 0.75 ? coldDrops(coldAt, 1.6, floor(coldWay / 1.6), 9.0, 0.42) : vec3(0.0);
  vec3 coldDrop = coldBig.x > coldSmall.x ? coldBig : coldSmall;
  // The runner: down the front, a few millimetres a second, leaving a clear wet trail.
  float coldRun = uCold.w - mod(uCold.z * 7.0, uCold.w + 30.0);
  vec2 coldOff = coldAt - vec2(0.35 * uCold.x, coldRun);
  float coldTrail = (1.0 - smoothstep(0.7, 1.3, abs(coldOff.x))) * step(0.0, coldOff.y) * (1.0 - smoothstep(10.0, 60.0, coldOff.y));
  vec2 coldD = coldOff * vec2(1.0, 0.7);
  float coldK = dot(coldD, coldD) / 4.4;
  if (coldK < 1.0) coldDrop = vec3(sqrt(1.0 - coldK) * 1.3, -0.8 * coldD / max(sqrt(1.0 - coldK), 0.2) * vec2(1.0, 0.7) / 2.1);
  float coldIn = step(0.001, coldDrop.x) * coldOn * step(0.01, uDrops);
  float coldMist = coldOn * step(0.01, uDrops) * (1.0 - coldIn) * (1.0 - coldTrail);
  roughnessFactor = mix(roughnessFactor, 0.04, coldIn);
  roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.42), coldMist * 0.35);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.92), coldMist * 0.04);`
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
  if (coldIn > 0.0) {
    normal = normalize(normal - 1.6 * (coldDrop.y * vColdT + coldDrop.z * vColdB));
    diffuseColor.rgb *= 1.0 - 0.2 * smoothstep(0.45, 0.95, 1.0 - coldDrop.x / 1.4);
  }`
      )
  }
}

// A carton's panel is board folded at its edges: the surface rounds over within a millimetre or
// so of each fold and cut edge, which is what puts the fine line of light down a real carton's
// corners and the score lines on its sheet. Worked out in the fragment shader from where the
// point is on its panel (`aEdge`, -1 to 1 each way, and `aHalf`, the panel's half size in mm:
// forms.js box), with no more geometry.
export function creasePatch(reach = 1.5, bend = 0.85) {
  return (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\n  attribute vec2 aEdge;\n  attribute vec2 aHalf;\n  varying vec2 vCreaseEdge;\n  varying vec2 vCreaseHalf;\n  varying vec3 vCreaseX;\n  varying vec3 vCreaseY;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vCreaseEdge = aEdge;\n  vCreaseHalf = aHalf;\n  vCreaseX = normalize(normalMatrix * vec3(1.0, 0.0, 0.0));\n  vCreaseY = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n  varying vec2 vCreaseEdge;\n  varying vec2 vCreaseHalf;\n  varying vec3 vCreaseX;\n  varying vec3 vCreaseY;")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
  vec2 creaseFrom = (1.0 - abs(vCreaseEdge)) * vCreaseHalf;
  vec2 creaseBy = (1.0 - smoothstep(0.0, ${reach.toFixed(2)}, creaseFrom)) * sign(vCreaseEdge);
  normal = normalize(normal + ${bend.toFixed(2)} * (creaseBy.x * vCreaseX + creaseBy.y * vCreaseY));`
      )
  }
}
