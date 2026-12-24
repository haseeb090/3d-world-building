// Finishes: what a product's surfaces are made of, each a small function returning a three.js
// material. A form's parts name the finish they have unless the product says otherwise:
//
//   finish: "brushed"                                  the body's finish
//   finish: { body: "brushed", label: "matte", cap: { kind: "plastic", color: "#2c3034" } }
//
// A finish is a name, or { kind, ...options }:
//   aluminium  bare metal, a little soft                   { color }
//   brushed    the same, softer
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
// Products.js and Set.js hand every finish the world's own light (style.js `inWorld`): its lamps, its
// PANELS (studio.js stands a set of them round a product), the light that comes off things.
// Plain three.js, so the tests can load it in Node.
import * as THREE from "three"
import { GLASS } from "./shapes.js"

// The colours the finishes start from: the pack's own, like a world's paints. The picture drawn
// with no WebGL (product/wrap.js) reads them too.
export const SWATCH = {
  aluminium: "#eceef0",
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

const OUTGOING = "vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;"

// A round glass of a drink is a lens: what is behind it is seen bent through it, the deeper in its
// colour the more of it the light has crossed, and the key light gathers on the side away from the
// lamp. Worked out from the way the wall faces, in the world's own light (style.js inWorld), so
// the drink takes the colour of the room it stands in.
function throughDrink(shader) {
  if (!shader.fragmentShader.includes("vec3 journeySky(")) return
  shader.fragmentShader = shader.fragmentShader.replace(
    OUTGOING,
    `vec3 drinkEye = normalize(journeyAt - cameraPosition);
  vec3 drinkWall = dot(drinkEye, journeyFacing) > 0.0 ? -journeyFacing : journeyFacing;
  vec3 drinkIn = refract(drinkEye, drinkWall, 0.74);
  vec2 drinkWay = normalize(drinkIn.xz + 0.0001);
  vec2 drinkSide = normalize(drinkWall.xz + 0.0001);
  // The share of its whole width the light has crossed, and the wall it came in by.
  float drinkWide = clamp(-dot(drinkWay, drinkSide), 0.0, 1.0);
  vec3 drinkFar = normalize(vec3(drinkSide.x + 2.0 * drinkWide * drinkWay.x, drinkWall.y, drinkSide.y + 2.0 * drinkWide * drinkWay.y));
  vec3 drinkOut = refract(drinkIn, -drinkFar, 1.35);
  if (dot(drinkOut, drinkOut) < 0.5) drinkOut = drinkIn;
  // Straight behind it the backdrop is lit, brightest a little away from the key; off to the sides
  // a studio is dark, and that draws its edges.
  vec2 drinkKey = normalize(uSunWay.xz + 0.0001);
  vec2 drinkGone = normalize(drinkOut.xz + 0.0001);
  vec2 drinkSeen = normalize(drinkEye.xz + 0.0001);
  float drinkBehind = smoothstep(0.4, 0.98, dot(drinkGone, drinkSeen));
  float drinkCore = pow(max(dot(drinkGone, normalize(drinkSeen - 0.16 * drinkKey)), 0.0), 26.0);
  vec3 drinkBack = journeySky(vec3(drinkOut.x, abs(drinkOut.y) + 0.08, drinkOut.z), 0.4) * (mix(0.2, 1.2, drinkBehind) + 1.4 * drinkCore);
  // The white card stood behind a bottle: its middle is lit, whatever the colour of the room, and
  // a clear drink, which takes nothing from that light, the less.
  float drinkClear = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
  vec3 drinkLight = max(drinkBack, uSunColour * mix(0.55, 0.16, drinkClear) * drinkCore) + journeyPanels(journeyAt, drinkOut, 0.3) * 0.3;
  drinkLight += uSunColour * 0.4 * pow(max(dot(drinkFar.xz, -drinkKey), 0.0), 7.0) * drinkBehind;
  vec3 drinkTint = pow(max(diffuseColor.rgb, vec3(0.002)), vec3(mix(1.45, 0.72, drinkWide * drinkWide)));
  vec3 outgoingLight = drinkLight * drinkTint + totalDiffuse * 0.1;`
  )
}

const MAKE = {
  aluminium: ({ color = SWATCH.aluminium }) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: 0.24 }),
  brushed: ({ color = SWATCH.brushed }) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: 0.36 }),
  gloss: ({ metal = 0, color = SWATCH.gloss }) => new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: 0.3, clearcoat: 0.85, clearcoatRoughness: 0.1 }),
  matte: ({ metal = 0, color = SWATCH.matte }) => new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: 0.74 }),
  paper: ({ color = SWATCH.paper }) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.9, sheen: 0.25, sheenRoughness: 0.9 }),
  card: ({ color = SWATCH.card }) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.86 }),
  plastic: ({ color = SWATCH.plastic, gloss = 0.6, metal = 0 }) => new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: 0.62 - 0.5 * gloss, clearcoat: 0.4 * gloss, clearcoatRoughness: 0.2 }),
  softTouch: ({ color = SWATCH.softTouch }) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.72, sheen: 0.6, sheenRoughness: 0.75, sheenColor: new THREE.Color("#ffffff").multiplyScalar(0.25) }),
  // Light comes through a drink. In a cup its open surface glows a little with its own colour,
  // lighter in the middle; in glass the light behind it is seen through it (throughDrink).
  liquid: ({ color = SWATCH.liquid, still = false }) => patch(new THREE.MeshPhysicalMaterial({ color, roughness: still ? 0.14 : 0.25, emissive: new THREE.Color(color).multiplyScalar(0.26) }), still ? "liquid" : "drink", still ? (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      OUTGOING,
      `float packCore = pow(clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 0.7);
  vec3 outgoingLight = (totalDiffuse + totalSpecular + totalEmissiveRadiance) * mix(0.68, 1.14, packCore);`
    )
  } : throughDrink),
  dark: ({ color = SWATCH.dark }) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }),
  // Lit from within, behind glass: its picture is light of its own, and the softboxes show in it.
  screen: ({ bright = 1.15 }) => patch(new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.09 }), `screen-${bright}`, (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * ${bright.toFixed(2)};\n  diffuseColor.rgb = vec3(0.0);`)
  }),
  // What is inside shows through the face; the rim, where the glass turns away, is thicker and
  // reflects: light on clear glass, deeper in the tint on coloured glass.
  // Given the engine's own glass (`refract`) it bends what is seen through it, or in the lighter
  // picture is a skin that gives back the light and draws its own outline.
  glass: ({ tint = "clear", frosted = false }, { refract }) => {
    const frost = frosted || tint === "frosted"
    const clear = tint === "clear" || tint === "frosted"
    // Its wall is looked through edge on where it turns away: that draws a bottle's dark outline.
    const engine = refract?.({ color: clear ? "#d9ece6" : GLASS[tint] || tint, clear, rough: frost ? 0.42 : 0.03 })
    // The skin: the faint light it gives back everywhere would lie over the drink as a grey veil, so
    // it is dropped and the clean lines stay.
    if (engine && !engine.transmission) return frost ? engine : patch(engine, "glass-skin", (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(OUTGOING, "vec3 outgoingLight = totalDiffuse * 0.3 + totalSpecular * totalSpecular / (totalSpecular + 0.05);")
    })
    if (engine) return patch(engine, `glass-${frost ? "frosted" : clear}`, (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        OUTGOING,
        `float packEdge = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), ${frost ? "4.0" : "2.6"});
  vec3 outgoingLight = totalDiffuse * mix(vec3(1.0), ${clear ? "vec3(0.42, 0.52, 0.49)" : "attenuationColor"}, packEdge * ${frost ? "0.5" : "0.9"}) + totalSpecular + totalEmissiveRadiance;`
      )
    })
    const material = new THREE.MeshPhysicalMaterial({
      color: GLASS[tint] || tint, roughness: frost ? 0.42 : 0.04, metalness: 0,
      transparent: true, opacity: frost ? 0.5 : clear ? 0.08 : 0.7, depthWrite: false,
      // Light through coloured glass keeps its colour: a little of the tint is its own.
      emissive: clear ? new THREE.Color(0) : new THREE.Color(GLASS[tint] || tint).multiplyScalar(0.32),
    })
    patch(material, `glass-${clear ? "clear" : "tint"}`, glassEdge(clear ? { shade: 1.15, rim: 0.62, light: 0.3 } : { shade: 0.6, rim: 0.82, light: 0.08 }))
    return material
  },
}
export const FINISH_NAMES = Object.keys(MAKE)

// A material for a finish. `spec`: a name or { kind, ...options }. `light`: what puts the world's
// light on it (style.js inWorld). `refract`: what makes glass that bends (style.js createGlass).
export function makeFinish(spec, { light, refract, maps = {} } = {}) {
  const { kind, ...options } = typeof spec === "string" ? { kind: spec } : spec
  const make = MAKE[kind]
  if (!make) throw new Error(`no finish called ${kind}: there are ${FINISH_NAMES.join(", ")}`)
  const material = make(options, { refract })
  if (maps.roughness) {
    material.roughnessMap = maps.roughness
    material.roughness = 1
  }
  if (maps.metalness) {
    material.metalnessMap = maps.metalness
    material.metalness = 1
  }
  if (maps.normal) material.normalMap = maps.normal
  // The engine's glass is lit already.
  if (kind === "glass" && refract) return material
  additions(material)
  return light ? light(material) : material
}

// The ups and downs of a pressed part (forms.js `relief`) as a picture worked out once, however many
// wear it: the way each place faces, as a normal map has it, and in its alpha the light that reaches it.
const RELIEFS = new Map()
export function reliefMap({ size, at }, px = 512) {
  if (RELIEFS.has(at)) return RELIEFS.get(at)
  const step = size / px
  const place = (index) => (index + 0.5) * step - size / 2
  const height = new Float32Array((px + 2) * (px + 2))
  const data = new Uint8Array(px * px * 4)
  for (let row = -1; row <= px; row++) for (let column = -1; column <= px; column++) {
    const [up, light] = at(place(column), -place(row))
    height[(row + 1) * (px + 2) + column + 1] = up
    if (row >= 0 && column >= 0 && row < px && column < px) data[(row * px + column) * 4 + 3] = 255 * light
  }
  const way = new THREE.Vector3()
  for (let row = 0; row < px; row++) for (let column = 0; column < px; column++) {
    const here = (row + 1) * (px + 2) + column + 1
    way.set(height[here - 1] - height[here + 1], height[here - px - 2] - height[here + px + 2], 2 * step).normalize()
    for (let k = 0; k < 3; k++) data[(row * px + column) * 4 + k] = 127.5 + 127.5 * way.getComponent(k)
  }
  const texture = new THREE.DataTexture(data, px, px)
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 8
  texture.needsUpdate = true
  RELIEFS.set(at, texture)
  return texture
}
export const pressedPatch = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n  diffuseColor.rgb *= texture2D(normalMap, vNormalMapUv).a;")
}

// What polished metal, varnish and glass give back of a set painted round them: its wall behind
// (away from the visitor, -z) and its floor, as bright as the lamps make them, which Set.js keeps as
// the flavour changes, and the dark of the studio on the visitor's side, where the wall is not.
export const ROOM = { uSkyHigh: { value: new THREE.Color() }, uSkyLow: { value: new THREE.Color() }, uSkyGround: { value: new THREE.Color() }, uRoomFront: { value: new THREE.Color() } }
export function inRoom(material) {
  material.defines = { ...material.defines, JOURNEY_ROOM: "" }
  return patch(material, "room", (shader) => {
    Object.assign(shader.uniforms, ROOM)
    shader.fragmentShader = shader.fragmentShader
      .replace("vec3 journeySky(vec3 way, float rough) {", "uniform vec3 uRoomFront;\n  vec3 journeySky(vec3 way, float rough) {")
      // The floor ends a few steps in front of the thing, so it is seen in it only from a little below level.
      .replace("vec3 sky = mix(uSkyGround, up, smoothstep(-0.12 - rough * 0.4, 0.1 + rough * 0.4, way.y));", "up = mix(up, uRoomFront, smoothstep(-0.2 - rough * 0.4, 0.4 + rough * 0.4, way.z));\n    vec3 sky = mix(uSkyGround, up, smoothstep(-0.36 - rough * 0.4, -0.08 + rough * 0.2, way.y));")
  })
}

// ---------------------------------------------------------------- shader additions
// A material may be given several additions (glass edges, a label that peels, cold drops): each
// is kept under a name, and three.js is told the names so differing ones compile apart.
function additions(material) {
  if (material.userData.patches) return material.userData.patches
  const list = (material.userData.patches = [])
  // What is on the material already stays, and goes in first: the engine's own glass comes with its light.
  const { onBeforeCompile: own, customProgramCacheKey: key } = material
  material.onBeforeCompile = (shader, gl) => {
    own.call(material, shader, gl)
    list.forEach(([, each]) => each(shader))
  }
  material.customProgramCacheKey = () => `journey-product:${list.map(([each]) => each).join(",")}:${key.call({ onBeforeCompile: own })}`
  return list
}
export function patch(material, name, apply) {
  additions(material).push([name, apply])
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
        OUTGOING,
        `float packFacing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  float packEdge = pow(1.0 - packFacing, 2.2);
  diffuseColor.a = mix(diffuseColor.a, ${rim.toFixed(2)}, packEdge);
  vec3 outgoingLight = totalDiffuse * mix(1.0, ${shade.toFixed(2)}, packEdge) + vec3(${light.toFixed(2)}) * packEdge + totalSpecular / max(diffuseColor.a, 0.2) + totalEmissiveRadiance;`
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
  vec3 packFlat;
  vec3 packFlatNormal;
  // Where a point of the label is at this much peel, and which way it faces. The label goes uArc
  // of the way round, centred on the front; u runs across it from its left edge.
  void packPeel(vec3 p, vec3 normal0, float u) {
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
    packFlat = vec3(q.x, q.y * cl + q.z * sl, -q.y * sl + q.z * cl);
    packFlatNormal = vec3(n.x, n.y * cl + n.z * sl, -n.y * sl + n.z * cl);
  }`
      )
      .replace("#include <beginnormal_vertex>", "packPeel(position, normal, uv.x);\n  vec3 objectNormal = packFlatNormal;\n  #ifdef USE_TANGENT\n  vec3 objectTangent = vec3( tangent.xyz );\n  #endif")
      .replace("#include <begin_vertex>", "vec3 transformed = packFlat;\n  #ifdef USE_ALPHAHASH\n  vPosition = vec3( position );\n  #endif")
    // On a turned form each picture lies by its own fit inside the label (uFitNow, uFitNext:
    // arc, foot and top of its band), clear round it: a variant of another shape is not
    // stretched to the label's geometry, which takes in every picture's fit.
    const fitted = peel
      ? `float packY = uWrap.y + vMapUv.y * (uWrap.z - uWrap.y);
  vec2 packNow = vec2(0.5 + (vMapUv.x - 0.5) * uArc / uFitNow.x, (packY - uFitNow.y) / (uFitNow.z - uFitNow.y));
  vec2 packNext = vec2(0.5 + (vMapUv.x - 0.5) * uArc / uFitNext.x, (packY - uFitNext.y) / (uFitNext.z - uFitNext.y));
  float packInNow = step(0.0, packNow.x) * step(packNow.x, 1.0) * step(0.0, packNow.y) * step(packNow.y, 1.0);
  float packInNext = step(0.0, packNext.x) * step(packNext.x, 1.0) * step(0.0, packNext.y) * step(packNext.y, 1.0);
  vec4 sampledDiffuseColor = mix(texture2D(map, packNow) * packInNow, texture2D(uMapNext, packNext) * packInNext, uFade);
  float packCover = mix(packInNow, packInNext, uFade);
  vec2 packAt = packNow;
  float packIn = packInNow;`
      : `vec4 sampledDiffuseColor = mix(texture2D(map, vMapUv), texture2D(uMapNext, vMapUv), uFade);
  float packCover = 1.0;
  vec2 packAt = vMapUv;
  float packIn = 1.0;`
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n  uniform sampler2D uMapNext;\n  uniform float uFade;\n  uniform vec3 uBack;\n  uniform sampler2D uUnder;\n  uniform vec4 uLens;${peel ? "\n  uniform vec4 uWrap;\n  uniform float uArc;\n  uniform vec4 uFitNow;\n  uniform vec4 uFitNext;" : ""}`)
      .replace(
        "#include <map_fragment>",
        `#ifdef USE_MAP
  ${fitted}
  // The picture under the label (a product with an under picture), seen through a round lens that follows the pointer:
  // uLens is its middle and radius in px of the picture drawn, and how far it has opened.
  if (uLens.w > 0.001) {
    float packFar = distance(gl_FragCoord.xy, uLens.xy);
    float packLens = (1.0 - smoothstep(uLens.z * 0.88, uLens.z, packFar)) * uLens.w;
    sampledDiffuseColor = mix(sampledDiffuseColor, texture2D(uUnder, packAt) * packIn, packLens);
    // Its rim a shade darker, as the edge of a glass is.
    sampledDiffuseColor.rgb *= 1.0 - 0.3 * uLens.w * smoothstep(uLens.z * 0.86, uLens.z * 0.95, packFar) * (1.0 - smoothstep(uLens.z * 0.97, uLens.z * 1.04, packFar));
  }
  // Seen from behind, a peeled sheet is plain stock. (A see-through material drawn on both
  // sides is drawn twice, its back with the faces flipped: FLIP_SIDED.)
  bool packFront = gl_FrontFacing;
  #ifdef FLIP_SIDED
  packFront = !packFront;
  #endif
  if (!packFront) sampledDiffuseColor = vec4(uBack, packCover);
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
    // A hair off the axis: a direction of no length there would spoil every picture the glass is seen in.
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\n  varying vec3 vColdAt;\n  varying vec3 vColdT;\n  varying vec3 vColdB;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vColdAt = position;\n  vColdT = normalize(normalMatrix * vec3(position.z + 0.0001, 0.0, -position.x));\n  vColdB = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));")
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
  float coldHash(vec2 p) {
    vec3 q = fract(p.xyx * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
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
  // From far off a drop is smaller than a pixel, and would only sparkle: it goes before that.
  float coldPixel = fwidth(coldAt.y);
  coldSmall *= 1.0 - smoothstep(0.16, 0.34, coldPixel);
  coldBig *= 1.0 - smoothstep(0.5, 1.0, coldPixel);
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
