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
//
// Whatever the style, a part is drawn as what it is made of (surface.js), in the light that
// reaches it from everything round it (bounce.js), and what is level and polished gives back what
// stands over it (mirror.js).
import * as THREE from "three"
import { BOUNCE, bounceHead, bounceUniforms } from "./bounce"
import { MIRROR, MIRROR_HEAD, mirrorUniforms } from "./mirror"
import { SHADE, SHADE_HEAD } from "./shade"
import { usedSurfaces } from "./surface"
import { SURFACE_COLOUR, SURFACE_HEAD, SURFACE_MAP, SURFACE_METAL, SURFACE_NORMAL, SURFACE_PASS, SURFACE_ROUGH, SURFACE_VERTEX } from "./surfaces"
import { THIN, thinning } from "./thin"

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
// sheet itself stays flat, so nothing pokes through it). It gives back what stands over it where
// the world has a mirror at its height (mirror.js), and the sky of the hour where it has none; it
// is clear and pale where it is shallow, takes its own colour as it deepens, and breaks white
// along what it washes against. How deep it is comes from the ground under it, so a sheet with no
// ground under it (`bed: false`, a tank, a trough) is all deep.
//   color    the deep water's own colour           shallow  the colour over the shallows
//   waves    0 a still pond, 1 a harbour, 2 open sea
//   foam     how much white there is at its edges (0.6; 0 none)
//   clear    metres of depth by which its colour has closed over the bed (2.5)
//   flow     [x, z] metres a second it runs (a river)
const WATER_VERTEX = /* glsl */ `
  attribute float aDeep;
  varying vec3 vWaterAt;
  varying float vDeep;
`
const WATER_FRAGMENT = /* glsl */ `
  uniform float uSeconds;
  uniform float uWaves;
  uniform vec3 uShallow;
  uniform vec4 uWater; // foam, clear, flow x, flow z
  uniform mediump sampler2DArray uSurfaces;
  uniform float uRipples;
  varying vec3 vWaterAt;
  varying float vDeep;
  vec4 waterRipple(vec2 at) { return texture(uSurfaces, vec3(at, uRipples)); }
`
const WATER_NORMAL = /* glsl */ `
  // Three sizes of ripple, each going its own way: none is seen to repeat. Far off, small waves are
  // finer than a pixel and only shimmer: the water calms with distance.
  float waterFar = length(vViewPosition);
  vec2 waterAt = vWaterAt.xz - uWater.zw * uSeconds;
  float waterWide = 1.0 + uWaves * 1.6;
  vec4 rippleOne = waterRipple(waterAt / (9.0 * waterWide) + uSeconds * vec2(0.011, 0.017));
  vec4 rippleTwo = waterRipple(waterAt.yx / (3.7 * waterWide) + uSeconds * vec2(-0.028, 0.021));
  vec4 rippleThree = waterRipple((waterAt * mat2(0.8, 0.6, -0.6, 0.8)) / (23.0 * waterWide) + uSeconds * vec2(0.006, -0.008));
  vec2 slope = ((rippleOne.xy - 0.5) * 1.1 + (rippleTwo.yx - 0.5) * 0.7 * (1.0 - smoothstep(20.0, 90.0, waterFar)) + (rippleThree.xy - 0.5) * 1.3) * (0.05 + 0.42 * uWaves);
  slope *= 1.0 - 0.82 * smoothstep(40.0, 420.0, waterFar);
  vec3 waterUp = normalize(vec3(slope.x, 1.0, slope.y));
  normal = normalize((viewMatrix * vec4(waterUp, 0.0)).xyz);
  roughnessFactor = mix(roughnessFactor, 0.24, smoothstep(20.0, 260.0, waterFar) * min(1.0, 0.3 + uWaves));
`
const WATER_COLOUR = /* glsl */ `
  float waterDepth = max(vDeep, 0.0);
  float waterShut = 1.0 - exp(-waterDepth * 2.4 / max(uWater.y, 0.05));
  diffuseColor.rgb = mix(uShallow, diffuseColor.rgb, waterShut);
  diffuseColor.a = mix(0.16, 0.985, waterShut);
`
const WATER_LIGHT = /* glsl */ `
  float waterFacing = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  float waterGive = 0.02 + 0.98 * pow(1.0 - waterFacing, 5.0);
  vec3 waterWay = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
  vec3 waterSky = journeySky(normalize(vec3(waterWay.x, abs(waterWay.y) + 0.02, waterWay.z)), 0.05);
  #ifdef JOURNEY_MIRROR
    float waterLevel = journeyLevel(vWaterAt, vec3(0.0, 1.0, 0.0));
    if (waterLevel > 0.0) waterSky = mix(waterSky, journeyReflected(vWaterAt, waterUp, 0.06 + 0.12 * uWaves), waterLevel);
  #endif
  outgoingLight = mix(outgoingLight, waterSky, waterGive);
  diffuseColor.a = mix(diffuseColor.a, 1.0, waterGive);
  // White where it washes against something: two bands that come and go, broken up by the ripples.
  float waterEdge = 1.0 - smoothstep(0.0, 0.28 + 0.4 * uWaves, waterDepth);
  float waterWash = smoothstep(0.42, 0.75, rippleTwo.z * 0.55 + rippleOne.z * 0.45 + 0.28 * sin(waterDepth * 16.0 - uSeconds * 1.1) * waterEdge);
  float waterWhite = uWater.x * waterEdge * waterWash + uWater.x * 0.4 * uWaves * smoothstep(0.78, 0.96, rippleOne.z * 0.5 + rippleThree.z * 0.5);
  outgoingLight = mix(outgoingLight, (irradiance + 0.4 * directionalLights[0].color) * RECIPROCAL_PI * 0.95, clamp(waterWhite, 0.0, 0.9));
  diffuseColor.a = max(diffuseColor.a, clamp(waterWhite, 0.0, 0.9));
`

export function createWater({ color = "#3f6f86", shallow, waves = 1, foam = 0.6, clear = 2.5, flow = [0, 0] } = {}) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 0.1, metalness: 0, transparent: true })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uSeconds: SECONDS, uWaves: { value: waves }, uShallow: { value: new THREE.Color(shallow || color).lerp(new THREE.Color("#dff3ee"), shallow ? 0 : 0.35) },
      uWater: { value: new THREE.Vector4(foam, clear, flow[0], flow[1]) }, uSurfaces: SURFACE_MAP, uRipples: { value: Math.max(0, usedSurfaces().indexOf("ripple")) }, ...bounceUniforms(),
    }, MIRROR.on ? mirrorUniforms() : {})
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${WATER_VERTEX}`)
      .replace("#include <project_vertex>", "#include <project_vertex>\n  vWaterAt = (modelMatrix * vec4(transformed, 1.0)).xyz;\n  vDeep = aDeep;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${MIRROR.on ? "#define JOURNEY_MIRROR\n" : ""}${bounceHead()}\n${MIRROR.on ? MIRROR_HEAD : ""}\n${WATER_FRAGMENT}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${WATER_COLOUR}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${WATER_NORMAL}`)
      .replace("#include <opaque_fragment>", `${WATER_LIGHT}\n  #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => `journey-water-${MIRROR.on}`
  return material
}

// The sheet it is drawn on, with how deep the water is at each of its points. Over ground it is
// cut from the ground's own mesh, so its edge runs exactly where the two meet, and there is none
// of it under the hills.
export function waterSheet({ at, size, bed = true }, terrain) {
  if (!bed || !terrain?.grid) {
    const flat = new THREE.PlaneGeometry(size[0], size[1])
    flat.setAttribute("aDeep", new THREE.BufferAttribute(new Float32Array(4).fill(50), 1))
    return flat
  }
  const { columns, rows, places } = terrain.grid
  const points = []
  const deep = []
  const corners = []
  const taken = new Map()
  const take = (index) => {
    if (!taken.has(index)) {
      taken.set(index, deep.length)
      points.push(places[index * 3] - at[0], at[2] - places[index * 3 + 2], 0)
      deep.push(at[1] - places[index * 3 + 1])
    }
    return taken.get(index)
  }
  for (let row = 0; row < rows - 1; row++) {
    for (let column = 0; column < columns - 1; column++) {
      const here = row * columns + column
      const square = [here, here + columns, here + 1, here + columns + 1]
      if (!square.some((index) => places[index * 3 + 1] < at[1] + 0.02)) continue
      if (!square.some((index) => Math.abs(places[index * 3] - at[0]) <= size[0] / 2 && Math.abs(places[index * 3 + 2] - at[2]) <= size[1] / 2)) continue
      const [a, b, c, d] = square.map(take)
      corners.push(a, b, c, c, b, d)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(points.map((_, index) => (index % 3 === 2 ? 1 : 0)), 3))
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(deep.length * 2), 2))
  geometry.setAttribute("aDeep", new THREE.Float32BufferAttribute(deep, 1))
  geometry.setIndex(corners)
  return geometry
}

export const GROWS = 0.22 // beats of the journey a thing takes to grow in
const GROW = /* glsl */ `
  attribute float aBorn;
  attribute vec3 aPivot;
  uniform float uT;
  float journeyGrow() {
    float grown = clamp((uT - aBorn) / ${GROWS}, 0.0, 1.0);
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

// Where the point is in the world and which way it faces there, asked for by everything below.
const PLACED = /* glsl */ `
  vec3 journeyAt = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz;
  vec3 journeyFacing = inverseTransformDirection(normal, viewMatrix);
`

// Shade where things meet (shade.js). The light that comes off things (bounce.js) already knows
// what stands round a place, so with it only the nearest corners are left to the shade.
const SHADED = /* glsl */ `
  float journeyLit = journeyShade(journeyAt, journeyFacing);
  #ifdef JOURNEY_FOOTED
    // A thing set down on the ground is darker toward its foot, however small it is.
    journeyLit *= mix(1.0 - 0.4 * min(uShade, 1.5), 1.0, smoothstep(0.0, 0.6, vJourneyRise));
  #endif
  reflectedLight.indirectDiffuse *= journeyLit;
  reflectedLight.indirectSpecular *= mix(1.0, journeyLit, 0.8);
  // The shadows say what the sun cannot reach: the shade only deepens them.
  reflectedLight.directDiffuse *= mix(1.0, journeyLit, 0.3);
`
// The light round a thing glancing off its edges. Level ground takes no glance: a plain would
// turn to sky at the horizon.
const RIMMED = /* glsl */ `
  float journeyEdge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  vec3 journeyRound = mix(uSky, irradiance * RECIPROCAL_PI, uBounce);
  outgoingLight += journeyRound * diffuseColor.rgb * journeyEdge * journeyEdge * journeyEdge * journeyLit * (1.0 - smoothstep(0.45, 0.95, journeyFacing.y)) * uRim;
`
// Cloth has a pile that catches the light at its edges, from wherever it comes.
const CLOTH = /* glsl */ `
  if (journeySheen > 0.0) {
    float journeyPile = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    outgoingLight += journeySheen * (diffuseColor.rgb + 0.08) * pow(journeyPile, 2.6) * (irradiance * RECIPROCAL_PI + reflectedLight.directDiffuse * 1.5) * 1.6;
  }
`

// three's own lighting, with this world's put in where it belongs: a lamp stopped by what stands
// in its way, light through what is thin, the light that comes off things in place of the even
// fill, and reflections of the world itself.
const LAMP_OPEN = /* glsl */ `
  // How much of a lamp's light gets here, felt through the cells of shade.js: soft-edged, as a
  // lamp with a shade is.
  float journeyOpen(vec3 from, vec3 facing, vec3 lamp) {
    from += facing * uShadeStep * 1.7;
    vec3 to = lamp - from;
    float far = length(to);
    to /= far;
    // Not its own bulb and shade: the last of the way is the lamp's (a lamp that lights only one
    // way is given an \`aim\`).
    far -= max(uShadeStep * 3.0, min(0.4, far * 0.4));
    float rise = dot(to, facing);
    float left = 1.0;
    // The same share of the way each step, so no step is seen on what it falls on.
    for (int i = 0; i < 14; i++) {
      float share = (float(i) + 0.5) / 14.0;
      float along = far * share * share + uShadeStep * 0.8 * float(i);
      if (along > far || left < 0.03) break;
      vec3 p = (from + to * along - uShadeMin) * uShadeInv;
      // As wide as the lamp looks from here, and never so wide that it takes in the surface the
      // light falls on.
      float wide = min(along * 0.1, (along * rise + uShadeStep * 1.7) * 0.55) / uShadeStep;
      left *= 1.0 - min(1.0, textureLod(uShadeMap, p, clamp(log2(max(wide, 1.0)), 0.0, 3.0)).r * (0.5 + 0.9 * share));
    }
    return left;
  }
`
const DIRECT = /* glsl */ `
  #ifdef STANDARD
    void journeyDirect(const in IncidentLight directLight, const in vec3 at, const in vec3 facing, const in vec3 eye, const in vec3 coat, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
      RE_Direct_Physical(directLight, at, facing, eye, coat, material, reflectedLight);
      if (journeyLetThrough > 0.0) {
        float behind = clamp(dot(-facing, directLight.direction) * 0.8 + 0.2, 0.0, 1.0);
        float into = pow(clamp(dot(-eye, directLight.direction), 0.0, 1.0), 6.0);
        reflectedLight.directDiffuse += journeyLetThrough * (behind + into) * directLight.color * material.diffuseColor * sqrt(max(material.diffuseColor, vec3(0.0))) * RECIPROCAL_PI * 1.6;
      }
    }
    #undef RE_Direct
    #define RE_Direct journeyDirect
  #endif
`
const lightsBegin = (lamps) => {
  let chunk = THREE.ShaderChunk.lights_fragment_begin
  const stopped = (kind, from, to) => `get${kind[0].toUpperCase()}${kind.slice(1)}LightInfo( ${kind}Light, geometryPosition, directLight );
		#if UNROLLED_LOOP_INDEX >= ${from} && UNROLLED_LOOP_INDEX < ${to}
		if ( directLight.visible && dot( geometryNormal, directLight.direction ) > 0.0 ) directLight.color *= journeyOpen( journeyAt, journeyPlain, cameraPosition + ( vec4( ${kind}Light.position, 0.0 ) * viewMatrix ).xyz );
		#endif`
  if (lamps.point) chunk = chunk.replace("getPointLightInfo( pointLight, geometryPosition, directLight );", stopped("point", 0, lamps.point))
  // A lamp with a shadow of its own (they come first) needs none from here.
  if (lamps.spot) chunk = chunk.replace("getSpotLightInfo( spotLight, geometryPosition, directLight );", stopped("spot", "NUM_SPOT_LIGHT_SHADOWS", lamps.spot))
  return `${chunk}
#if defined( RE_IndirectDiffuse )
  irradiance = journeyBounce(journeyAt, journeyFacing, irradiance);
#endif`
}
// Where panels stand round a thing, they are what it gives back. A lamp there is as wide and soft:
// on polished metal it leaves a sheen and not a hard white point.
const SOFT_LAMPS = [/* glsl */ `
  float journeyLampRough = material.roughness;
  material.roughness = max(material.roughness, 0.38);
  #ifdef USE_CLEARCOAT
    float journeyCoatRough = material.clearcoatRoughness;
    material.clearcoatRoughness = max(material.clearcoatRoughness, 0.38);
  #endif`, /* glsl */ `
  material.roughness = journeyLampRough;
  #ifdef USE_CLEARCOAT
    material.clearcoatRoughness = journeyCoatRough;
  #endif`]
const LIGHTS_MAPS = /* glsl */ `
  #include <lights_fragment_maps>
  #if defined( RE_IndirectSpecular )
    vec3 journeyWay = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix);
    #ifdef JOURNEY_SHARP
      vec3 journeySeen = material.roughness < 0.72 ? mix(journeyMirrored(journeyAt, journeyPlain, journeyWay, material.roughness), irradiance * RECIPROCAL_PI, smoothstep(0.5, 0.72, material.roughness)) : irradiance * RECIPROCAL_PI;
    #elif defined( JOURNEY_ROOM )
      // A painted set stands all round it, and what that looks like from here is known (the product kit's Set.js).
      vec3 journeySeen = journeySky(journeyWay, material.roughness) + journeyPanels(journeyAt, journeyWay, material.roughness);
    #else
      // Without a look along the reflection: the sky, as much of it as reaches here.
      vec3 journeySeen = mix((journeySky(journeyWay, material.roughness) + journeyPanels(journeyAt, journeyWay, material.roughness)) * clamp(dot(irradiance, vec3(0.3333)) / max(0.0001, dot(uSkyHigh + uSkyLow, vec3(0.5236))), 0.0, 1.0), irradiance * RECIPROCAL_PI, 0.35 + 0.65 * material.roughness);
    #endif
    #ifdef JOURNEY_MIRROR
      float journeyMirror = journeyLevel(journeyAt, journeyPlain);
      if (journeyMirror > 0.0 && material.roughness < 0.8) journeySeen = mix(journeySeen, journeyReflected(journeyAt, journeyFacing, material.roughness), journeyMirror * (1.0 - smoothstep(0.55, 0.8, material.roughness)));
    #endif
    radiance += journeySeen;
    #ifdef USE_CLEARCOAT
      // Lacquer: a smooth skin over the colour, with a reflection of its own.
      vec3 journeyCoat = inverseTransformDirection(reflect(-geometryViewDir, geometryClearcoatNormal), viewMatrix);
      #ifdef JOURNEY_SHARP
        clearcoatRadiance += journeyMirrored(journeyAt, journeyPlain, journeyCoat, material.clearcoatRoughness);
      #else
        clearcoatRadiance += journeySky(journeyCoat, material.clearcoatRoughness) + journeyPanels(journeyAt, journeyCoat, material.clearcoatRoughness);
      #endif
    #endif
  #endif
`

// Leaves and grass in the wind: `aSway` says how far a point is free to move (0 at the foot).
const SWAY = /* glsl */ `
  attribute float aSway;
  uniform float uSeconds;
  uniform float uWind;
  vec3 journeySway(vec3 point, vec3 stands) {
    float gust = 0.55 + 0.45 * sin(uSeconds * 0.37 + stands.x * 0.05 + stands.z * 0.035);
    float turn = uSeconds * 1.3 + stands.x * 0.35 + stands.z * 0.27;
    vec3 push = vec3(sin(turn) + 0.45 * sin(turn * 2.3 + point.y * 1.7), 0.16 * sin(turn * 1.7 + point.x * 3.0), 0.7 * cos(turn * 0.83) + 0.35 * sin(turn * 2.9 + point.z * 2.1));
    return push * aSway * uWind * gust;
  }
`
export const WIND = { value: 1 }

function shade({ reveal, footed, sway, thin, ground, toon, mirror }) {
  return (shader) => {
    const mirrored = MIRROR.on && mirror
    const shaded = SHADE.on
    const lamps = shaded && SHADE.map.value && SHADE.taps > 2 ? SHADE.lamps : { point: 0, spot: 0 }
    Object.assign(shader.uniforms, { uGlow: GLOW, uSurfaces: SURFACE_MAP, uSky: SKY, uRim: SHADE.rim }, bounceUniforms())
    if (shaded) Object.assign(shader.uniforms, { uShadeMap: SHADE.map, uShadeMin: SHADE.min, uShadeInv: SHADE.inv, uShadeStep: SHADE.step, uShadeReach: SHADE.reach, uShadeLod: SHADE.lod, uShadeWeigh: SHADE.weigh, uShade: SHADE.amount, uShadeBlock: SHADE.block })
    if (mirrored) Object.assign(shader.uniforms, mirrorUniforms())

    let vertex = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${SHINE_VERTEX}\n${SURFACE_VERTEX}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n  vJourneyGlow = aGlow;\n${SURFACE_PASS}`)
    if (shaded && footed) {
      vertex = vertex
        .replace("#include <common>", "#include <common>\n  attribute float aRise;\n  varying float vJourneyRise;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vJourneyRise = aRise;")
    }
    if (reveal) {
      shader.uniforms.uT = TIME
      vertex = vertex
        .replace("#include <common>", `#include <common>\n${GROW}`)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed = aPivot + (transformed - aPivot) * max(journeyGrow(), 0.0001);")
    }
    if (sway) {
      Object.assign(shader.uniforms, { uSeconds: SECONDS, uWind: WIND })
      vertex = swaying(vertex)
      // A leaf is lit as the crown it is part of, whichever of its sides is seen.
      shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("normal *= faceDirection;", ""))
    }
    // (After the wind, so that it goes in before it.)
    if (thin) {
      Object.assign(shader.uniforms, { uEye: THIN.eye, uDot: THIN.dot })
      vertex = thinning(vertex)
    }
    if (ground) {
      shader.uniforms.uGround = { value: ground }
      vertex = vertex.replace("#include <common>", "#include <common>\n  attribute vec2 aGround;\n  varying vec2 vGround;").replace("#include <begin_vertex>", "#include <begin_vertex>\n  vGround = aGround;")
    }
    shader.vertexShader = vertex

    // Where a sliver of a thing covers a corner of a dot and not its middle, its colour was read past its
    // own edge, below nothing: a lone black dot among leaves.
    const inside = (code, chunk) => code.replace(`#include <${chunk}>`, THREE.ShaderChunk[chunk].replace(/(centroid )?varying/, "centroid varying"))
    shader.vertexShader = inside(shader.vertexShader, "color_pars_vertex")
    shader.fragmentShader = inside(shader.fragmentShader, "color_pars_fragment")

    const defines = [
      `#define JOURNEY_SHADE ${shaded ? SHADE.taps : 0}`,
      shaded && footed ? "#define JOURNEY_FOOTED\n  varying float vJourneyRise;" : "",
      BOUNCE.on && BOUNCE.sharp && !toon ? "#define JOURNEY_SHARP" : "",
      mirrored ? "#define JOURNEY_MIRROR" : "",
      ground ? "#define JOURNEY_GROUND\n  uniform vec4 uGround[2];\n  varying vec2 vGround;" : "",
    ].join("\n")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${defines}\n${SHINE_FRAGMENT}\n${SURFACE_HEAD}\n  uniform vec3 uSky;\n  uniform float uRim;\n  float journeyLetThrough;\n${bounceHead()}\n${shaded ? SHADE_HEAD : ""}\n${lamps.point || lamps.spot ? LAMP_OPEN : ""}\n${mirrored ? MIRROR_HEAD : ""}`)
      .replace("#include <lights_physical_pars_fragment>", `#include <lights_physical_pars_fragment>\n${DIRECT}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${SURFACE_COLOUR}\n  journeyLetThrough = journeyThrough;`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${SURFACE_ROUGH}`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>\n${SURFACE_METAL}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n  vec3 journeyPlain = inverseTransformDirection(normal, viewMatrix);\n${SURFACE_NORMAL}\n${PLACED}`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  #ifdef USE_COLOR\n    totalEmissiveRadiance += vColor.rgb * vJourneyGlow * uGlow;\n  #endif")
      .replace("#include <lights_fragment_begin>", BOUNCE.panels && !toon ? `${SOFT_LAMPS[0]}\n${lightsBegin(lamps)}\n${SOFT_LAMPS[1]}` : lightsBegin(lamps))
      .replace("#include <lights_fragment_maps>", LIGHTS_MAPS)
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>\n${shaded ? SHADED : "  float journeyLit = 1.0;"}`)
      .replace("#include <opaque_fragment>", `${RIMMED}\n${CLOTH}\n  #include <opaque_fragment>`)
  }
}

// Shadows are drawn anew only as the ride moves, so they are those of the wood standing still, and a
// leaf asks for its own where it stands, not where it has blown to: it would find it in patches.
const swaying = (vertex) => vertex
  .replace("#include <common>", `#include <common>\n${SWAY}`)
  .replace("#include <shadowmap_vertex>", `vec4 journeyStill = vec4(journeyRest, 1.0);
  #ifdef USE_INSTANCING
    journeyStill = instanceMatrix * journeyStill;
  #endif
  journeyStill = modelMatrix * journeyStill;
  ${THREE.ShaderChunk.shadowmap_vertex.replace(/shadowWorldPosition = worldPosition/g, "shadowWorldPosition = journeyStill")}`)
  .replace("#include <begin_vertex>", `#include <begin_vertex>
  vec3 journeyRest = transformed;
  #ifdef USE_INSTANCING
    // Turned back into the thing's own measure, so that all of a wood leans the one way.
    vec3 journeyStands = instanceMatrix[3].xyz;
    mat3 journeyTurn = mat3(instanceMatrix);
    transformed += journeySway(transformed, journeyStands) * journeyTurn / dot(journeyTurn[1], journeyTurn[1]);
    #ifdef JOURNEY_NEAR
      // Drawn only round the visitor: each sinks into the ground before it is too far off.
      transformed *= 1.0 - smoothstep(0.78, 1.0, distance(cameraPosition.xz, journeyStands.xz) / JOURNEY_NEAR + 0.22 * fract(dot(journeyStands.xz, vec2(0.7549, 0.5698))));
    #endif
  #else
    transformed += journeySway(transformed, transformed);
  #endif`)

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
// darker toward its foot: for what is scattered. `sway`: it says how far each point is free to
// move in the wind (flora.js). `thin`: it is a plant's, with fewer leaves the further off (thin.js).
// What it takes from three's physical material makes it one: `transmission` (with `thickness`,
// `ior`, `attenuationColor`, `dispersion`) for glass that bends what is seen through it,
// `clearcoat` for lacquer, `iridescence` for a coated lens.
// `ground`: it is land, with a surface of its own where it is trodden and where it is steep (terrain.js). `near`: metres from
// the visitor beyond which it is not drawn (Scatter.js).
// Every geometry drawn with it must carry the numbers of surfaces.js: `whole(geometry)` gives them
// to one that does not.
export function createMaterial(style = "matte", { reveal = false, footed = false, sway = false, thin = false, ground = null, near = 0, ...rest } = {}) {
  const toon = style === "toon"
  const physical = PHYSICAL.some((key) => rest[key])
  const Material = physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial
  const material = toon ? new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonSteps() }) : new Material({ vertexColors: true, roughness: 0.92, metalness: 0, flatShading: style === "faceted", ...rest })
  // What a toon material has no word for (how rough, how much a metal, a coat of lacquer) it goes without.
  if (toon) material.setValues(Object.fromEntries(Object.entries(rest).filter(([key]) => key in material)))
  if (near) material.defines = { ...material.defines, JOURNEY_NEAR: near.toFixed(1) }
  return inWorld(material, { reveal, footed, sway, thin, ground, toon })
}
// The world's own light on any material: its lamps and softboxes, the light that comes off things,
// the shade where they meet, its reflections. A kit gives it to materials of its own, whose
// shaders may be added to as well (what was there stays, and goes in after). `whole(geometry)` first.
// `mirror: false` for what never lies level with the world's mirror and has many pictures of its own: a
// material may read sixteen at the most.
export function inWorld(material, options = {}) {
  const { reveal = false, footed = false, sway = false, thin = false, ground = null, toon = false, mirror = true } = options
  const light = shade({ reveal, footed, sway, thin, ground, toon, mirror })
  const { onBeforeCompile: own, customProgramCacheKey: key } = material
  material.onBeforeCompile = (shader, gl) => {
    light(shader)
    own.call(material, shader, gl)
  }
  // The kinds share one function, so three.js must be told they compile differently.
  material.customProgramCacheKey = () => ["journey", reveal, footed, sway, thin, Boolean(ground), SHADE.on, SHADE.taps, SHADE.lamps?.point, SHADE.lamps?.spot, BOUNCE.on, BOUNCE.sharp, BOUNCE.panels, MIRROR.on && mirror, key.call({ onBeforeCompile: own })].join("-")
  return material
}
const PHYSICAL = ["transmission", "clearcoat", "iridescence", "anisotropy"]

// Glass, by a few words of its own. Things seen through it are bent, and it takes on its colour
// with its thickness. On a machine drawing the lighter picture nothing is bent: it is a clear skin
// that gives back the light on it whole, and keeps some of what is behind it, the more the deeper
// its colour or its frosting.
//   color     what a thick piece of it looks like       deep     metres by which it has that colour
//   thick     metres of it the light goes through       bend     1.5 glass, 1.33 water, 2.4 diamond
//   rough     0 clear, 0.4 frosted                      split    how far it parts the colours (0; 1 crystal)
export function createGlass({ color = "#ffffff", deep = 0.3, thick = 0.02, bend = 1.5, rough = 0.02, split = 0, coat = 0, coatDepth = [120, 420], lite = false, ...rest } = {}) {
  const shared = { vertexColors: false, color: "#ffffff", roughness: rough, metalness: 0, ...rest }
  if (lite) {
    const own = new THREE.Color(color)
    const most = Math.max(own.r, own.g, own.b, 0.001)
    const full = 1 - Math.min(own.r, own.g, own.b) / most
    const keeps = 0.06 + 0.4 * rough + 0.4 * (1 - (own.r * 0.2126 + own.g * 0.7152 + own.b * 0.0722))
    const skin = createMaterial("matte", { ...shared, color: own.multiplyScalar(0.4 * (rough + full * full)), transparent: true, opacity: Math.min(keeps, 1), blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false })
    const { onBeforeCompile: made, customProgramCacheKey: key } = skin
    skin.onBeforeCompile = (shader, gl) => {
      made(shader, gl)
      // Seen along its face there is more of it to look through: that is what draws its outline.
      shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `diffuseColor.a = mix( diffuseColor.a, 1.0, 0.65 * pow( 1.0 - saturate( abs( dot( normal, normalize( vViewPosition ) ) ) ), 1.6 ) );
	#include <opaque_fragment>`)
    }
    skin.customProgramCacheKey = () => `${key()}-skin`
    return skin
  }
  return createMaterial("matte", { ...shared, transmission: 1, thickness: thick, ior: bend, attenuationColor: new THREE.Color(color), attenuationDistance: deep, dispersion: split, iridescence: coat, iridescenceIOR: 1.7, iridescenceThicknessMinimum: coatDepth[0], iridescenceThicknessMaximum: coatDepth[1] })
}

// What casts the shadow of a thing that grows in: the same growing, or its shadow would stand there
// before it does.
export function createDepth() {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uT = TIME
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${GROW}`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed = aPivot + (transformed - aPivot) * max(journeyGrow(), 0.0001);")
  }
  material.customProgramCacheKey = () => "journey-depth"
  return material
}

// three softens a shadow's edge with five reads turned by a different angle at every pixel, which
// shows as grain. Here nine reads are weighed so that the edge is smooth from the start (after
// Ignacio Castaño's shadow filtering for The Witness). They are written out one by one: inside a
// loop Direct3D complains of each. Written into three's own chunk, so all that
// takes a shadow takes this one. (The lighter picture reads four.)
// It is smooth on the map's own points and nowhere else: spread wider, by a light's `radius`, it broke
// into squares. So that is not read, and a light of your own whose shadows should be softer is given a
// smaller map (`shadow-mapSize`).
export function installShadows({ lite = false } = {}) {
  const chunk = THREE.ShaderChunk.shadowmap_pars_fragment
  const from = chunk.indexOf("float getShadow( sampler2DShadow")
  const to = chunk.indexOf("#elif defined( SHADOWMAP_TYPE_VSM )", from)
  if (from < 0 || to < 0 || chunk.includes("journeyRow")) return
  const reads = lite ? [0, 1] : [0, 1, 2]
  THREE.ShaderChunk.shadowmap_pars_fragment = `${chunk.slice(0, from)}float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			shadowCoord.xyz /= shadowCoord.w;
			shadowCoord.z += shadowBias;
			vec2 edge = min( shadowCoord.xy, 1.0 - shadowCoord.xy );
			if ( min( edge.x, edge.y ) <= 0.0 || shadowCoord.z > 1.0 ) return 1.0;
			vec2 at = shadowCoord.xy * shadowMapSize + 0.5;
			vec2 base = floor( at );
			vec2 part = at - base;
			${lite
				? `vec2 journeyRow = vec2( 3.0 - 2.0 * part.x, 1.0 + 2.0 * part.x );
			vec2 journeyColumn = vec2( 3.0 - 2.0 * part.y, 1.0 + 2.0 * part.y );
			vec2 across = vec2( ( 2.0 - part.x ) / journeyRow.x - 1.0, part.x / journeyRow.y + 1.0 );
			vec2 up = vec2( ( 2.0 - part.y ) / journeyColumn.x - 1.0, part.y / journeyColumn.y + 1.0 );`
				: `vec3 journeyRow = vec3( 4.0 - 3.0 * part.x, 7.0, 1.0 + 3.0 * part.x );
			vec3 journeyColumn = vec3( 4.0 - 3.0 * part.y, 7.0, 1.0 + 3.0 * part.y );
			vec3 across = vec3( ( 3.0 - 2.0 * part.x ) / journeyRow.x - 2.0, ( 3.0 + part.x ) / 7.0, part.x / journeyRow.z + 2.0 );
			vec3 up = vec3( ( 3.0 - 2.0 * part.y ) / journeyColumn.x - 2.0, ( 3.0 + part.y ) / 7.0, part.y / journeyColumn.z + 2.0 );`}
			base -= 0.5;
			vec2 px = 1.0 / shadowMapSize;
			float sum = ${reads.flatMap((i) => reads.map((j) => `journeyRow[ ${i} ] * journeyColumn[ ${j} ] * texture( shadowMap, vec3( ( base + vec2( across[ ${i} ], up[ ${j} ] ) ) * px, shadowCoord.z ) )`)).join(" + ")};
			// It fades out toward the edge of what the shadows are worked out for.
			return mix( 1.0, mix( 1.0, sum / ${lite ? "16.0" : "144.0"}, shadowIntensity ), smoothstep( 0.0, 0.06, min( edge.x, edge.y ) ) );
		}

	${chunk.slice(to)}`
}
