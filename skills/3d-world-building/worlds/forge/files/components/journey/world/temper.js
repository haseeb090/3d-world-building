// How the forge's own things are drawn: hot and cold steel, the worn face of the anvil, wet slate.
// Each is the world's own material (style.js inWorld: its lamps, softboxes, shadows, mirror), with
// what the thing is made of worked out here, so it stays sharp however close the camera comes.
import * as THREE from "three"
import { HEATS } from "./forging"
import { inWorld } from "./style"

// Numbers from places, the same on every graphics card, and the patterns made of them.
const NOISE = /* glsl */ `
  // Hot light and a cold sheen on one place add up to mauve: there the blue goes, and amber is left.
  vec3 fgAmber(vec3 c) {
    float warm = (c.r - c.g) / max(c.r, 0.0001);
    return vec3(c.rg, mix(c.b, min(c.b, mix(0.72, 0.28, smoothstep(0.3, 0.7, warm)) * c.g), smoothstep(0.04, 0.3, warm)));
  }
  uvec2 fgMix(uvec2 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * 1664525u; v.y += v.x * 1664525u;
    v ^= v >> 16u;
    v.x += v.y * 1664525u; v.y += v.x * 1664525u;
    v ^= v >> 16u;
    return v;
  }
  vec2 fgTwo(ivec2 p) { return vec2(fgMix(uvec2(p))) * (1.0 / 4294967295.0); }
  float fgOne(ivec2 p) { return fgTwo(p).x; }
  float fgNoise(vec2 p) {
    ivec2 i = ivec2(floor(p));
    vec2 f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(fgOne(i), fgOne(i + ivec2(1, 0)), f.x), mix(fgOne(i + ivec2(0, 1)), fgOne(i + ivec2(1, 1)), f.x), f.y);
  }
  // The same through a solid, for what has more sides than one.
  uvec3 fgMix3(uvec3 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
    return v;
  }
  float fgOne3(ivec3 p) { return float(fgMix3(uvec3(p)).x) * (1.0 / 4294967295.0); }
  float fgSolid(vec3 p) {
    ivec3 i = ivec3(floor(p));
    vec3 f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec4 low = vec4(fgOne3(i), fgOne3(i + ivec3(1, 0, 0)), fgOne3(i + ivec3(0, 1, 0)), fgOne3(i + ivec3(1, 1, 0)));
    vec4 high = vec4(fgOne3(i + ivec3(0, 0, 1)), fgOne3(i + ivec3(1, 0, 1)), fgOne3(i + ivec3(0, 1, 1)), fgOne3(i + ivec3(1, 1, 1)));
    vec4 four = mix(low, high, f.z);
    vec2 two = mix(four.xy, four.zw, f.y);
    return mix(two.x, two.y, f.x);
  }
  float fgSolidCloud(vec3 p) {
    mat3 turn = mat3(0.0, 1.62, 1.22, -1.62, 0.73, -0.97, -1.22, -0.97, 1.3);
    p = turn * p;
    float sum = 0.54 * fgSolid(p); p = turn * p + 17.3;
    sum += 0.29 * fgSolid(p); p = turn * p + 5.1;
    return sum + 0.17 * fgSolid(p);
  }
  float fgCloud(vec2 p) {
    mat2 turn = mat2(1.62, 1.22, -1.22, 1.62);
    float sum = 0.5 * fgNoise(p); p = turn * p + 17.3;
    sum += 0.26 * fgNoise(p); p = turn * p + 5.1;
    sum += 0.14 * fgNoise(p); p = turn * p + 41.7;
    return sum + 0.08 * fgNoise(p);
  }
  // Cells round scattered points: how far to the nearest, to the next, and a number of its own.
  vec3 fgCells(vec2 p) {
    ivec2 i = ivec2(floor(p));
    vec2 f = fract(p);
    vec3 found = vec3(9.0, 9.0, 0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      ivec2 o = ivec2(x, y);
      vec2 own = fgTwo(i + o);
      float d = length(vec2(o) + 0.1 + 0.8 * own - f);
      if (d < found.x) found = vec3(d, found.x, fract(own.x * 7.31 + own.y * 3.17)); else found.y = min(found.y, d);
    }
    return found;
  }
  // Plates that crack apart: how far inside its own this is, how nearly the crack beside it runs
  // across x, and a number of its own.
  vec3 fgPlates(vec2 p) {
    ivec2 i = ivec2(floor(p));
    vec2 f = fract(p), a = vec2(9.0), b = vec2(9.0);
    float near = 99.0, next = 99.0, own = 0.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      ivec2 o = ivec2(x, y);
      vec2 at = fgTwo(i + o + ivec2(401, 23)), to = vec2(o) + 0.06 + 0.88 * at - f;
      float d = dot(to, to);
      if (d < near) { next = near; b = a; near = d; a = to; own = fract(at.x * 7.31 + at.y * 3.17); } else if (d < next) { next = d; b = to; }
    }
    vec2 way = b - a;
    float apart = max(length(way), 0.0001);
    return vec3(0.5 * (next - near) / apart, abs(way.x) / apart, own);
  }
  // Bowls beaten side by side, \`cell\` apart: the way to here from the middle of the one this is in,
  // running over into the next at their ridges.
  vec2 fgBowl(vec2 p, float cell) {
    vec2 q = p / cell;
    ivec2 i = ivec2(floor(q));
    vec2 f = fract(q), sum = vec2(0.0);
    float all = 0.0001;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      ivec2 o = ivec2(x, y);
      vec2 to = f - vec2(o) - 0.1 - 0.8 * fgTwo(i + o + ivec2(71, 5));
      float own = exp(-18.0 * dot(to, to));
      sum += own * to;
      all += own;
    }
    return sum / all * cell;
  }
  // Water standing in beads: the way from the middle of the nearest (xy, metres), how far out this
  // is (1 at its rim) and how wide it is.
  vec4 fgBead(vec2 p, float cell, float keep) {
    vec2 q = p / cell;
    ivec2 i = ivec2(floor(q));
    vec2 f = fract(q);
    vec4 found = vec4(0.0, 0.0, 9.0, 0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      ivec2 o = ivec2(x, y);
      vec2 own = fgTwo(i + o), more = fgTwo(i + o + ivec2(911, 57));
      if (more.x > keep) continue;
      float wide = mix(0.1, 0.4, more.y * more.y * more.y);
      vec2 to = f - (vec2(o) + 0.5 + (own - 0.5) * 0.6);
      to.x *= 0.82 + 0.3 * own.x;
      float d = length(to) / wide;
      if (d < found.z) found = vec4(to * cell, d, wide * cell);
    }
    return found;
  }
  // A surface tipped by a height that is known only at each point drawn.
  vec3 fgTip(vec3 at, vec3 facing, float high) {
    vec3 sx = dFdx(at), sy = dFdy(at);
    vec3 r1 = cross(sy, facing), r2 = cross(facing, sx);
    float det = dot(sx, r1);
    return normalize(abs(det) * facing - sign(det) * (dFdx(high) * r1 + dFdy(high) * r2));
  }
`
const inside = (from, to) => (source) => {
  if (!source.includes(from)) throw new Error(`the shader has no ${from}`)
  return source.replace(from, `${from}\n${to}`)
}
const added = (source, pieces) => Object.entries(pieces).reduce((text, [name, piece]) => inside(`#include <${name}>`, piece)(text), source)

function made(key, material, uniforms, vertex, fragment, options) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = added(shader.vertexShader, vertex)
    shader.fragmentShader = added(shader.fragmentShader, { ...fragment, common: `${NOISE}\n${fragment.common}` })
  }
  material.customProgramCacheKey = () => `forge-${key}`
  return inWorld(material, options)
}
// What the finished parts of three's own steps are given: the skin of water over everything.
const WATER_SKIN = /* glsl */ `
  #ifdef USE_CLEARCOAT
    material.clearcoat = fgWet;
    material.clearcoatRoughness = max(fgWetRough, 0.045);
  #endif
`

// ---------------------------------------------------------------- the steel
// The colours steel goes through in the fire (forging.js HEATS), as the shader mixes them.
const number = (value) => value.toFixed(5)
const HEAT = /* glsl */ `
  vec3 fgHeat(float t) {
    vec3 c = vec3(0.0);
${HEATS.slice(1).map(([to, light], step) => `    c = mix(c, vec3(${light.map(number).join(", ")}), smoothstep(${number(HEATS[step][0])}, ${number(to)}, t));`).join("\n")}
    return c;
  }
`
export function createSteel(uniforms, { lite } = {}) {
  const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.05 })
  return made(`steel-${Boolean(lite)}`, material, uniforms, {
    common: /* glsl */ `
      attribute vec3 aCut;
      attribute vec2 aFire;
      attribute vec3 aRest;
      varying vec3 vCut;
      varying vec2 vFire;
      varying vec3 vRest;
      varying vec3 vAlong;
      varying vec3 vOver;
      varying vec3 vTurned;
    `,
    begin_vertex: /* glsl */ `
      vCut = aCut;
      vTurned = objectNormal;
      vFire = aFire;
      vRest = aRest;
      vAlong = normalMatrix * vec3(1.0, 0.0, 0.0);
      vOver = normalMatrix * vec3(0.0, 0.0, 1.0);
    `,
  }, {
    common: /* glsl */ `
      varying vec3 vCut;
      varying vec2 vFire;
      varying vec3 vRest;
      varying vec3 vAlong;
      varying vec3 vOver;
      varying vec3 vTurned;
      uniform vec3 uHeat;     // how hot it is at the tang, the middle and the tip
      uniform vec4 uBlow;     // the last blow: how far along the bar, how bright it still is; and how far the bar is worked, 0 to 1
      uniform vec4 uGround;   // how far the stone has got (along the knife), how soft its edge is, how wet it is
      uniform float uAge;     // seconds, for the slow life in the hot metal
      ${HEAT}
      float fgBare, fgBevel, fgScale, fgWet, fgWetRough, fgRough, fgHigh, fgHot;
      vec2 fgLean, fgSlope;
      vec3 fgShine;
      // The folded layers, where the grinding has cut down through them: the level lines of a sheet
      // that was forged uneven, with rungs pressed across it.
      float fgLayers(vec2 at) {
        vec2 warp = vec2(fgNoise(at * vec2(1.9, 3.1) + 7.0), fgNoise(at * vec2(2.3, 3.7) + 31.0)) - 0.5;
        vec2 p = at + warp * vec2(0.24, 0.13);
        float high = fgNoise(p * vec2(1.5, 5.2) + 3.0) + 0.46 * fgNoise(p * vec2(4.4, 11.0) + 13.0) + 0.17 * fgNoise(p * vec2(12.0, 24.0) + 57.0);
        float rung = sin(at.x * 21.0 + 4.0 * warp.x + 2.5 * warp.y + 0.6 * sin(at.y * 9.0));
        return (high + 0.2 * rung * rung * rung + 0.95 * at.y) * 19.0;
      }
    `,
    color_fragment: /* glsl */ `
      {
        vec2 at = vCut.xy;
        bool above = vCut.z > -1.0;
        // Where the stone has been: bare behind its edge, black before it.
        float ragged = 0.05 * (fgNoise(at * vec2(9.0, 14.0)) - 0.5) + 0.02 * (fgNoise(at * 60.0) - 0.5);
        fgBare = 1.0 - smoothstep(-uGround.y, uGround.y, at.x + ragged - uGround.x);
        fgBevel = smoothstep(0.0, 0.05, vCut.z);

        // ---- in the fire: black scale. The bar comes out of the hearth with old scale on it in patches,
        // and the first blows knock that off; what forms after it is thin, in plates that grow and close up
        // as the steel cools, with the glow of it in their cracks.
        // Worked out in the billet and carried along with the steel as it is drawn out.
        float worked = uBlow.z;
        vec3 skin = vRest * vec3(1.5, 1.0, 1.0);
        vec3 bent = skin + 0.07 * (vec3(fgSolid(skin * 6.0), fgSolid(skin * 6.0 + 20.0), fgSolid(skin * 6.0 + 40.0)) - 0.5);
        float broad = fgSolidCloud(bent * 2.3 + 3.0);
        float middling = fgSolidCloud(bent * 9.0 + 21.0);
        // The bar's skin laid out flat: across its top and down its two sides. Down the thin side of the
        // blade all of this would be finer than a pixel, and make a lattice of it: there is none there.
        vec2 sheet = vec2(vRest.x * 1.9, vRest.z + sign(vRest.z) * max(0.0, 0.28 - vRest.y));
        float px = length(fwidth(sheet)), known = 1.0 - smoothstep(0.012, 0.035, px);
        float fine = mix(0.5, fgSolid(skin * 66.0) * 0.6 + fgSolid(skin * 143.0) * 0.4, known);
        float s = vFire.x;
        vec3 way = normalize(vTurned);
        // The ridges between the marks of the hammer: they stand proud, and cool first.
        float ridge = smoothstep(0.05, 0.2, length(way.xz)) * smoothstep(0.7, 0.9, way.y) * (1.0 - smoothstep(0.4, 0.9, vFire.y));
        float heat = mix(mix(uHeat.x, uHeat.y, smoothstep(0.0, 0.55, s)), uHeat.z, smoothstep(0.42, 1.0, s));
        // How far inside a flake this is: 0 at its rim, 1 where it is thickest.
        float held = 0.6 * broad + 0.4 * middling + 0.05 * (fine - 0.5) + 0.04 * vFire.y - 0.05 * ridge - mix(0.47, 0.545, smoothstep(0.4, 1.0, heat)) - 0.24 * worked;
        fgScale = smoothstep(-0.008, 0.012, held);
        float deep = clamp(held / 0.085, 0.0, 1.0);
        // The thin side of the blade is worked last, and keeps the most of the fire.
        float keen = worked * smoothstep(0.05, 0.22, vRest.z) * smoothstep(0.27, 0.42, s);
        heat += 0.14 * (fgSolid(skin * 3.1 + 20.0) - 0.5) + mix(0.12, 0.05, worked) * (middling - 0.5) - 0.32 * vFire.y * (0.45 + 0.55 * broad) * (1.0 - keen) - mix(0.15, 0.07, worked) * ridge + 0.27 * keen * (1.0 - 0.75 * smoothstep(0.6, 1.0, heat));
        float cool = 1.0 - smoothstep(0.34, 0.9, heat); // before what comes and goes: the scale must not breathe
        heat += 0.022 * sin(uAge * 0.9 + 5.0 * s + 6.0 * broad) * smoothstep(0.2, 0.6, heat);
        float near = (s - uBlow.x) / 0.13;
        heat += uBlow.y * exp(-near * near) * smoothstep(0.1, 0.4, heat);
        // Scale is cooler than the steel under it, the cooler the thicker: redder as well as darker.
        float film = smoothstep(0.42, 0.6, middling + 0.12 * (fine - 0.5));
        sheet += 0.022 * (vec2(fgNoise(sheet * 11.0), fgNoise(sheet * 11.0 + 31.0)) - 0.5) + 0.005 * (vec2(fgNoise(sheet * 53.0 + 9.0), fgNoise(sheet * 53.0 + 57.0)) - 0.5);
        // It lies in sheets, wider the cooler it is, and is broken at their borders.
        float cover = 1.25 * cool + 1.5 * (fgSolidCloud(skin * vec3(1.6, 2.6, 2.6) + 60.0) - 0.5) + 0.35 * (middling - 0.5) - 0.12;
        vec3 chip = fgPlates(sheet * 36.0), slab = fgPlates(sheet * 15.0 + 5.0);
        // How far inside a plate this is, and how wide the cracks between them stand: some are shut.
        float open = mix(0.13, 0.05, cool) * (0.4 + slab.y) * smoothstep(0.3, 0.62, fgNoise(sheet * 7.0 + 90.0) + 0.12 * slab.y);
        float slabs = (slab.x - open - 0.7 * smoothstep(-0.16, 0.16, 0.3 + 0.36 * slab.z - cover)) / 15.0;
        float chips = (chip.x - 0.09 - 0.1 * chip.y - 0.7 * smoothstep(-0.1, 0.1, 0.24 + 1.2 * chip.z - cover)) / 36.0;
        float inside = max(chips, slabs), own = chips > slabs ? chip.z : slab.z;
        float soft = clamp(fwidth(inside), 0.6 * px, 2.5 * px);
        float plate = worked * known * smoothstep(-0.7 * soft, 0.7 * soft, inside);
        // Each is as thick as it is, and thinner at its rim: the thicker, the less gets through.
        float shut = (mix(0.17, 0.4, fract(own * 5.3)) + 0.16 * cool + 0.3 * (middling - 0.5)) * (0.55 + 0.45 * smoothstep(0.0, 0.006, inside));
        float crack = worked * known * smoothstep(-0.012, 0.0, slabs) * cool;
        fgShine = mix(fgHeat(heat - 0.1 * film * (1.0 - 0.6 * worked) + 0.1 * crack), fgHeat(heat - 0.15 - 0.42 * deep + 0.1 * (fine - 0.5)), fgScale);
        fgShine = mix(fgShine, fgHeat(heat - shut + 0.08 * (fine - 0.5)), plate) * (1.0 - mix(0.3, 0.12, worked) * ridge) * (1.0 - fgBare);
        // Where hardly any red gets through there is none: that little, under a cold sheen, is brown.
        fgShine *= smoothstep(0.004, 0.05, fgShine.r);
        fgScale = max(fgScale, plate);
        fgHot = smoothstep(0.01, 0.2, fgShine.r);

        // Black oxide: warm while there is red in it, and blue black once it is cold.
        vec3 black = mix(vec3(0.045, 0.046, 0.05), mix(vec3(0.085, 0.09, 0.102), vec3(0.05, 0.044, 0.04), smoothstep(0.15, 0.6, heat)), fgScale) * (0.55 + 0.9 * middling) * (0.85 + 0.3 * fine);
        // A flake stands proud of the steel, its rim eased wider than a pixel or it would glitter.
        // Where the skin was squeezed together, down the thin side, so was that.
        fgHigh = (0.0016 * smoothstep(-0.03, 0.05, held) + 0.0017 * worked * smoothstep(-0.004, 0.004, inside) + 0.0012 * middling + 0.0004 * fine) * known * smoothstep(0.45, 0.85, length(fwidth(vViewPosition)) / px);
        fgRough = 0.5 - 0.1 * fgScale + 0.2 * (fine - 0.5) + 0.2 * known * (middling - 0.5);
        // The marks of the hammer, which the mesh has lost once it is the ground knife.
        fgSlope = -1.5 * uGround.w * fgBowl(at + 0.05 * (broad - 0.5), 0.15);
        // No two plates lie quite level.
        fgSlope += 0.2 * plate * (vec2(fract(own * 13.7), fract(own * 29.3)) - 0.5);

        // ---- ground, polished and etched, with water standing on it
        vec4 drop = above ? fgBead(at, 0.075, 0.42) : vec4(0.0, 0.0, 9.0, 1.0);
        vec4 spot = above ? fgBead(at + 3.7, 0.031, 0.5) : vec4(0.0, 0.0, 9.0, 1.0);
        if (spot.z < 1.0 && drop.z > 1.15) drop = spot;
        float bead = (1.0 - smoothstep(0.97 - 0.5 * fwidth(drop.z), 0.97 + 0.5 * fwidth(drop.z), drop.z)) * uGround.z;
        vec2 dome = drop.z < 1.0 ? drop.xy / drop.w : vec2(0.0);
        vec2 seen = at - drop.xy * 0.42 * bead; // a bead is a lens: what lies under it is drawn larger
        float layers = fgLayers(seen);
        // How fast they change, felt a hair's breadth away: smooth, where the card's own answer is not.
        vec2 change = (vec2(fgLayers(seen + vec2(0.0012, 0.0)), fgLayers(seen + vec2(0.0, 0.0012))) - layers) / 0.0012;
        float wide = length(vec2(dot(change, dFdx(at)), dot(change, dFdy(at))));
        float fold = fract(layers) - 0.5;
        float wave = abs(fold) * 2.0 + 0.3 * (fgNoise(seen * vec2(7.0, 19.0)) - 0.5);
        float bright = smoothstep(0.5 - wide, 0.5 + wide, wave);
        bright = mix(bright, 0.52, smoothstep(0.35, 1.1, wide));
        // The acid has eaten the dark ones a little: a step along every line.
        vec2 etch = -0.0002 * (1.0 - smoothstep(0.1, 0.3, wide)) * smoothstep(0.24, 0.5, wave) * (1.0 - smoothstep(0.5, 0.76, wave)) * sign(fold) * change;
        float line = fgNoise(seen * vec2(8.0, 700.0)) * (1.0 - smoothstep(0.2, 1.0, fwidth(seen.y) * 700.0));
        vec3 etched = mix(vec3(0.07, 0.074, 0.084), vec3(0.62, 0.635, 0.655), bright);
        vec3 polished = vec3(0.86, 0.87, 0.89) * (0.94 + 0.06 * line);
        vec3 bare = mix(etched, polished, fgBevel);
        float smoothed = mix(mix(0.5, 0.23, bright), 0.13 + 0.05 * line, fgBevel);
        // The neck behind the heel is only filed.
        float neck = 1.0 - smoothstep(-0.612, -0.594, at.x);
        bare = mix(bare, vec3(0.2, 0.205, 0.215) * (0.8 + 0.4 * line), neck);
        smoothed = mix(smoothed, 0.42, neck);
        // The foot of a bead on the side away from the light is where that light gathers.
        float gather = bead * smoothstep(-0.2, 1.0, dot(dome, normalize(vec2(0.55, 0.83)))) * drop.z;
        bare = mix(bare, bare * (0.5 + 2.3 * gather), bead);

        // Where the steel turns away within a pixel (the rim of the ground blade from afar) it would
        // break into dashes: it is let go dark there.
        bare *= 1.0 - 0.8 * smoothstep(0.25, 0.9, length(fwidth(way)));
        diffuseColor.rgb = mix(black, bare, fgBare);
        fgRough = mix(fgRough, smoothed, fgBare);
        fgHigh *= 1.0 - fgBare;
        fgSlope = mix(fgSlope, etch * (1.0 - fgBevel) * (1.0 - neck), fgBare);
        bead *= fgBare;
        fgLean = dome * bead * 1.5;
        fgWet = bead;
        fgWetRough = 0.045;
      }
    `,
    roughnessmap_fragment: "roughnessFactor = fgRough;",
    metalnessmap_fragment: "metalnessFactor = mix(0.55, 1.0, fgBare);",
    normal_fragment_maps: "normal = fgTip(-vViewPosition, normal, fgHigh);\n  normal = normalize(normal + normalize(vAlong) * fgSlope.x + normalize(vOver) * fgSlope.y);",
    clearcoat_normal_fragment_maps: /* glsl */ `
      #ifdef USE_CLEARCOAT
        clearcoatNormal = normalize(clearcoatNormal + normalize(vAlong) * fgLean.x + normalize(vOver) * fgLean.y);
      #endif
    `,
    emissivemap_fragment: "totalEmissiveRadiance += fgShine;",
    // And where hardly any red gets through a plate it is cherry, not brown.
    opaque_fragment: /* glsl */ `
      gl_FragColor.rgb = fgAmber(gl_FragColor.rgb);
      gl_FragColor.g *= 1.0 - 0.5 * smoothstep(0.05, 0.3, (gl_FragColor.r - gl_FragColor.g) / max(gl_FragColor.r, 0.0001)) * (1.0 - smoothstep(0.08, 0.3, gl_FragColor.r));
    `,
    // Where it glows it gives nothing back: a cold sheen over the orange would be violet.
    lights_physical_fragment: `${WATER_SKIN}
    material.specularColorBlended *= 1.0 - fgHot;
    material.specularF90 *= 1.0 - fgHot;`,
  })
}

// ---------------------------------------------------------------- the anvil's face
// Steel worn bright by years of work: fine scratches every way, the marks of missed blows, darker
// where the hammer seldom comes. Measured in the anvil's own metres.
export function createWorn({ lite } = {}) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 1 })
  return made(`worn-${Boolean(lite)}`, material, {}, {
    common: "varying vec3 vPlace;\n  varying vec3 vTurned;",
    begin_vertex: "vPlace = position;\n  vTurned = normal;",
  }, {
    common: /* glsl */ `
      varying vec3 vPlace;
      varying vec3 vTurned;
      float fgRough, fgHigh, fgBright;
      // Scratches: one to a cell, each its own way, length and depth.
      float fgScratch(vec2 p, float cell) {
        vec2 q = p / cell;
        ivec2 i = ivec2(floor(q));
        vec2 f = fract(q);
        float px = fwidth(q.x) + fwidth(q.y);
        float sum = 0.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          ivec2 o = ivec2(x, y);
          vec2 own = fgTwo(i + o), more = fgTwo(i + o + ivec2(313, 77));
          vec2 from = vec2(o) + own - f;
          float turn = 0.5 * (more.x - 0.5) + (own.x > 0.7 ? 1.3 : own.x < 0.2 ? -0.8 : 0.1);
          vec2 way = vec2(cos(turn), sin(turn));
          float along = dot(-from, way), over = abs(dot(-from, vec2(-way.y, way.x)) + 0.05 * along * along * (more.y - 0.5));
          float reach = 0.2 + 0.7 * more.y * more.y;
          float wide = 0.0035 * (0.4 + own.y);
          sum += (0.3 + 0.7 * more.x) * (1.0 - smoothstep(0.35, 1.0, abs(along) / reach)) * (1.0 - smoothstep(wide, wide + max(px, 0.004), over)) * min(1.0, wide * 2.0 / max(px, 1e-5));
        }
        return min(sum, 1.0);
      }
    `,
    color_fragment: /* glsl */ `
      {
        vec2 p = vPlace.xz;
        float up = smoothstep(0.35, 0.9, normalize(vTurned).y);
        float broad = fgSolidCloud(vPlace * 0.85 + 11.0);
        float spots = fgSolidCloud(vPlace * 3.6 + 3.0);
        // Bright where it is worked: along the middle of the face, and wherever an edge stands proud.
        float steel = smoothstep(0.3, 0.9, vColor.r); // the welded face and the horn; the body under them is iron
        float worked = up * (1.0 - smoothstep(0.24, 0.66, abs(vPlace.z) + 0.5 * (broad - 0.45))) * smoothstep(-4.4, -1.1, vPlace.x);
        float edge = smoothstep(0.5, 0.8, 1.0 - abs(normalize(vTurned).y - 0.55) * 2.0);
        worked = max(worked, edge * (0.3 + 0.6 * smoothstep(0.38, 0.62, spots)));
        fgBright = clamp(worked * steel + 0.4 * (spots - 0.5) * steel, 0.0, 1.0);
        float marks = steel * up * max(fgScratch(p, 0.3), 0.8 * fgScratch(p + 3.7, 0.17));
        vec3 ding = fgCells(p * vec2(3.4, 4.6) + 5.0);
        float dent = steel * (1.0 - smoothstep(0.03, 0.1 + 0.1 * ding.z, ding.x)) * step(0.7, ding.z) * up;
        // Iron that has stood in the smoke for years: black, brown where the damp got at it.
        vec3 dark = mix(vec3(0.05, 0.051, 0.055), vec3(0.068, 0.054, 0.045), smoothstep(0.42, 0.66, broad + 0.3 * (spots - 0.5))) * (0.7 + 0.6 * spots);
        vec3 bright = vec3(0.5, 0.5, 0.505) * (0.82 + 0.3 * broad);
        diffuseColor.rgb = mix(dark, bright, smoothstep(0.1, 0.7, fgBright)) * (1.0 - 0.25 * dent) + 0.07 * marks * fgBright;
        float grit = fgSolidCloud(vPlace * 21.0);
        fgRough = mix(0.5 + 0.12 * (grit - 0.5), 0.35 + 0.1 * edge, fgBright) + 0.16 * (spots - 0.5) + 0.08 * dent - 0.05 * marks;
        fgHigh = -0.004 * dent + (1.0 - fgBright) * (0.02 * fgSolidCloud(vPlace * 1.7 + 40.0) + 0.0022 * grit);
      }
    `,
    roughnessmap_fragment: "roughnessFactor = clamp(fgRough, 0.12, 1.0);",
    metalnessmap_fragment: "metalnessFactor = mix(0.7, 1.0, fgBright);",
    normal_fragment_maps: "normal = fgTip(-vViewPosition, normal, fgHigh);",
    lights_physical_pars_fragment: /* glsl */ `
      #ifdef JOURNEY_MIRROR
        // The bar is all there is to see in the face, and it is always close: the mirror's own way
        // (mirror.js) asks how far off a thing is point by point, which leaves steps along the bar.
        vec3 fgReflected(vec3 at, vec3 facing, float rough) {
          vec4 place = uMirrorMatrix * vec4(at, 1.0);
          vec2 uv = place.xy / place.w + facing.xz * vec2(0.012, -0.012);
          float wide = rough * rough * 0.06, lod = clamp(log2(max(1.0, wide * uMirrorSet.w * 0.7)), 0.0, 4.0);
          vec3 sum = vec3(0.0);
          float all = 0.0;
          for (int y = -3; y <= 3; y++) for (int x = -1; x <= 1; x++) {
            float k = exp(-float(y * y) * 0.22 - float(x * x) * 0.5);
            sum += k * textureLod(uMirror, clamp(uv + vec2(float(x), float(y)) * wide * 0.6, 0.001, 0.999), lod).rgb;
            all += k;
          }
          return sum / all;
        }
        #define journeyReflected fgReflected
      #endif
    `,
    opaque_fragment: "gl_FragColor.rgb = fgAmber(gl_FragColor.rgb);",
  })
}

// ---------------------------------------------------------------- the slate
// Split stone with water standing in its hollows and a wet skin on the rest.
export function createSlate(uniforms, { lite } = {}) {
  const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1 })
  return made(`slate-${Boolean(lite)}`, material, uniforms, {
    common: "attribute float aDeep;\n  varying float vDeep;\n  varying vec3 vPlace;\n  varying vec3 vTurned;\n  varying vec3 vAlong;\n  varying vec3 vOver;",
    begin_vertex: "vDeep = aDeep;\n  vPlace = position;\n  vTurned = normal;\n  vAlong = normalMatrix * vec3(1.0, 0.0, 0.0);\n  vOver = normalMatrix * vec3(0.0, 0.0, 1.0);",
  }, {
    common: /* glsl */ `
      varying float vDeep;
      varying vec3 vPlace;
      varying vec3 vTurned;
      varying vec3 vAlong;
      varying vec3 vOver;
      uniform vec4 uRing; // where the last drop fell on the water, how long ago, how strongly
      uniform vec4 uOnions[2]; // where they stand, and how wide they are
      float fgWet, fgWetRough, fgRough, fgPool;
      vec2 fgSlope, fgLean, fgRipple;
      // The grain it splits along, and the small shelves the split leaves.
      float fgGrain(vec2 p) {
        float leaf = fgCloud(p * vec2(3.4, 5.6)) * 5.0;
        float shelf = floor(leaf) + smoothstep(0.55, 1.0, fract(leaf));
        return 0.0065 * shelf + 0.0034 * fgNoise(p * vec2(17.0, 31.0)) + 0.0016 * fgNoise(p * vec2(52.0, 74.0) + 9.0);
      }
    `,
    color_fragment: /* glsl */ `
      {
        vec2 p = vPlace.xz;
        float high = fgGrain(p);
        float step1 = 0.004;
        fgSlope = vec2(fgGrain(p + vec2(step1, 0.0)) - high, fgGrain(p + vec2(0.0, step1)) - high) / step1;
        float over = vDeep + 1.4 * (high - 0.018);
        float edge = fwidth(over) + 0.0004;
        fgPool = 1.0 - smoothstep(-edge, edge, over);
        // Where the stone is just out of the water the skin on it is thick and smooth.
        float damp = 1.0 - smoothstep(0.0, 0.014, over);
        float broad = fgCloud(p * 1.3 + 2.0);
        vec3 stone = mix(vec3(0.0085, 0.0098, 0.0115), vec3(0.034, 0.038, 0.043), smoothstep(0.25, 0.8, broad)) * (0.75 + 0.5 * fgNoise(p * 38.0));
        stone = mix(stone, vec3(0.05, 0.033, 0.021), 0.35 * smoothstep(0.58, 0.72, fgCloud(p * vec2(1.7, 2.6) + 30.0)));
        float steep = 1.0 - smoothstep(0.45, 0.85, normalize(vTurned).y);
        stone *= mix(1.0, 0.25 + 1.5 * fgNoise(vec2(p.x * 3.0 + p.y * 3.0, vPlace.y * 240.0)), steep);
        diffuseColor.rgb = mix(stone, stone * 0.12, fgPool);
        fgRough = mix(0.62, 0.035, fgPool);
        // Beads on what stands clear of the water.
        vec4 drop = fgBead(p, 0.09, 0.34);
        vec4 spot = fgBead(p + 5.3, 0.04, 0.4);
        if (spot.z < 1.0 && drop.z > 1.15) drop = spot;
        float bead = (1.0 - smoothstep(0.9, 1.0, drop.z)) * (1.0 - smoothstep(0.0, 0.4, fgPool + damp * 0.4)) * (1.0 - steep);
        fgLean = drop.z < 1.0 ? drop.xy / drop.w * bead * 1.4 : vec2(0.0);
        fgWet = (1.0 - fgPool) * mix(0.75, 1.0, max(damp, bead));
        fgWetRough = mix(mix(0.3, 0.1, damp), 0.045, bead);
        fgSlope *= (1.0 - fgPool) * (1.0 - 0.6 * bead) * (1.0 - 0.7 * steep);
        // Dark and dull where the onions stand on it.
        float under = 0.0;
        for (int onion = 0; onion < 2; onion++) under = max(under, 1.0 - smoothstep(0.3, 1.15, length(p - uOnions[onion].xy) / uOnions[onion].z));
        diffuseColor.rgb *= 1.0 - 0.85 * under;
        fgWet *= 1.0 - 0.9 * under;
        // Rings run out from where a drop fell, and die away.
        vec2 out2 = p - uRing.xy;
        float far = length(out2), behind = far - 0.62 * uRing.z;
        fgRipple = fgPool * uRing.w * out2 / max(far, 0.02) * sin(behind * 62.0) * exp(-behind * behind * 34.0) * exp(-uRing.z * 0.9) / (1.0 + 2.0 * far);
      }
    `,
    roughnessmap_fragment: "roughnessFactor = fgRough;",
    normal_fragment_maps: /* glsl */ `
      vec3 fgLevel = normalize(cross(vOver, vAlong));
      fgSlope += fgRipple;
      normal = normalize(mix(normal, fgLevel, fgPool) - normalize(vAlong) * fgSlope.x - normalize(vOver) * fgSlope.y);
    `,
    clearcoat_normal_fragment_maps: /* glsl */ `
      #ifdef USE_CLEARCOAT
        clearcoatNormal = normalize(mix(clearcoatNormal, fgLevel, fgPool) - normalize(vAlong) * (fgSlope.x * 0.45 - fgLean.x) - normalize(vOver) * (fgSlope.y * 0.45 - fgLean.y));
      #endif
    `,
    // Standing water shows what stands over it and no sheen of the lamps, which are softened too
    // wide for a mirror (style.js): it is kept from them, and given its shine back after. In the light
    // picture that is no mirror but an even sky, and black water would be grey with it.
    lights_physical_fragment: `${WATER_SKIN}\n  vec4 fgShown = vec4(material.specularColorBlended, material.specularF90);\n  material.specularColorBlended *= 1.0 - fgPool;\n  material.specularF90 *= 1.0 - fgPool;`,
    lights_fragment_maps: "material.specularColorBlended = fgShown.rgb;\n  material.specularF90 = fgShown.a;",
    aomap_fragment: lite ? "reflectedLight.indirectSpecular *= 1.0 - 0.85 * fgPool;" : "",
  })
}

// ---------------------------------------------------------------- the handle
// Oak that has been through the fire and was rubbed with oil: the rings of the tree run the length of
// it, open pores between them, charred toward its end. In the knife's own metres, as everything of it is.
export function createWood({ lite } = {}) {
  const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.3 })
  return made(`wood-${Boolean(lite)}`, material, {}, {
    common: "varying vec3 vPlace;",
    begin_vertex: "vPlace = position;",
  }, {
    common: "varying vec3 vPlace;\n  float fgWet, fgWetRough, fgRough, fgHigh;",
    color_fragment: /* glsl */ `
      {
        vec3 p = vPlace;
        // The tree stood along x, its heart a little below the handle and to one side.
        vec2 from = p.yz - vec2(-0.3, 0.16) + 0.07 * (vec2(fgSolid(p * vec3(1.1, 2.0, 2.0) + 4.0), fgSolid(p * vec3(1.3, 2.4, 2.4) + 9.0)) - 0.5);
        float ring = length(from) * 27.0 + 1.6 * (fgSolid(p * vec3(1.5, 5.0, 5.0) + 21.0) - 0.5);
        float part = fract(ring), wide = fwidth(ring), known = 1.0 - smoothstep(0.3, 0.9, wide);
        // From one ring to the next, never within less than a pixel and a half.
        float next = smoothstep(1.0 - max(0.14, 1.5 * wide), 1.0, part);
        float late = mix(0.45, smoothstep(0.25, 0.8, part) * (1.0 - next), known);
        float px = length(fwidth(p.yz));
        float pores = max(smoothstep(0.66, 0.9, fgSolid(p * vec3(9.0, 120.0, 120.0))), 0.7 * smoothstep(0.7, 0.95, fgSolid(p * vec3(17.0, 210.0, 210.0) + 60.0))) * (1.0 - 0.85 * late) * (1.0 - smoothstep(0.0025, 0.007, px));
        float fibre = mix(0.5, fgSolid(p * vec3(6.0, 230.0, 230.0) + 3.0), 1.0 - smoothstep(0.0012, 0.004, px));
        float broad = fgSolidCloud(p * vec3(1.2, 3.0, 3.0) + 30.0);
        float char_ = smoothstep(0.35, 0.8, broad + 0.5 * (1.0 - smoothstep(-2.0, -1.55, p.x)));
        vec3 wood = mix(vec3(0.32, 0.122, 0.041), vec3(0.09, 0.031, 0.011), late);
        wood *= (0.8 + 0.4 * fibre) * (0.8 + 0.4 * mix(fgOne(ivec2(floor(ring), 3)), fgOne(ivec2(floor(ring) + 1.0, 3)), next));
        wood = mix(wood, wood * 0.26 + vec3(0.004, 0.003, 0.0026), char_);
        diffuseColor.rgb = mix(wood, vec3(0.009, 0.005, 0.004), 0.8 * pores);
        fgRough = 0.6 - 0.12 * late + 0.1 * (fibre - 0.5);
        fgHigh = -0.0012 * pores + 0.0006 * late * known + 0.0002 * fibre;
        fgWet = 0.24 * (1.0 - 0.8 * pores);
        fgWetRough = 0.26 + 0.12 * (1.0 - late);
      }
    `,
    roughnessmap_fragment: "roughnessFactor = fgRough;",
    normal_fragment_maps: "normal = fgTip(-vViewPosition, normal, fgHigh);",
    clearcoat_normal_fragment_maps: /* glsl */ `
      #ifdef USE_CLEARCOAT
        clearcoatNormal = normalize(mix(clearcoatNormal, normal, 0.6));
      #endif
    `,
    // Under the oil the wood itself is dull, or a blue light would turn it grey.
    lights_physical_fragment: `${WATER_SKIN}\n  material.specularColorBlended *= 0.3;\n  material.specularF90 *= 0.3;`,
  })
}

// ---------------------------------------------------------------- the onion
// What the knife is for: papery skin with a sheen, veined from root to neck and torn where it has
// begun to come away, and a cut face still wet, whose rings answer the layers of the blade. `aBulb` is
// the place in the onion's own shape (1 its width), and 1 on the cut.
export function createOnion(uniforms, { lite } = {}) {
  const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.2 })
  return made(`onion-${Boolean(lite)}`, material, uniforms, {
    common: "attribute vec4 aBulb;\n  varying vec4 vBulb;\n  varying vec3 vAlong;\n  varying vec3 vOver;",
    begin_vertex: "vBulb = aBulb;\n  vAlong = normalMatrix * vec3(1.0, 0.0, 0.0);\n  vOver = normalMatrix * vec3(0.0, 0.0, 1.0);",
  }, {
    common: /* glsl */ `
      varying vec4 vBulb;
      varying vec3 vAlong;
      varying vec3 vOver;
      uniform vec3 uGleam; // the way to the softbox over the stone, as long as that is bright
      float fgWet, fgWetRough, fgRough, fgHigh;
      vec2 fgSlope, fgFilm;
    `,
    color_fragment: /* glsl */ `
      {
        float cut = step(0.5, vBulb.w);
        vec2 round = normalize(vBulb.xz + 1e-5);
        // ---- the skin
        vec3 grain = vec3(round * 7.0, vBulb.y * 1.7);
        float veins = fgSolid(grain * vec3(2.2, 2.2, 1.0));
        float hair = fgSolid(grain * vec3(6.0, 6.0, 1.3) + 9.0);
        float blotch = fgSolidCloud(vBulb.xyz * 3.0 + 4.0);
        vec3 skin = mix(vec3(0.44, 0.17, 0.028), vec3(0.17, 0.045, 0.01), smoothstep(0.3, 0.75, 0.6 * blotch + 0.4 * veins));
        skin *= 0.72 + 0.4 * veins;
        skin *= 1.0 - 0.45 * smoothstep(0.62, 0.74, hair);
        skin = mix(skin, vec3(0.46, 0.27, 0.1) * (0.6 + 0.6 * hair), smoothstep(0.7, 1.15, abs(vBulb.y)));
        // The outermost skin is torn: under it the next one is paler and shines more.
        float torn = fgSolidCloud(vec3(round * 1.5, vBulb.y * 1.1) + 71.0) + 0.05 * (hair - 0.5) - 0.53;
        float under = smoothstep(-0.004, 0.004, torn);
        skin = mix(skin, vec3(0.5, 0.2, 0.045) * (0.7 + 0.5 * veins), under);
        skin *= 1.0 - 0.6 * (1.0 - smoothstep(0.0, 0.03, torn)) * under;
        skin += vec3(0.2, 0.11, 0.04) * smoothstep(-0.022, -0.002, torn) * (1.0 - under);
        // ---- the cut: rings about two hearts
        vec2 p = vBulb.xz;
        float hearts = min(length((p - vec2(0.1, 0.02)) * vec2(1.25, 1.0)), length((p + vec2(0.12, 0.05)) * vec2(1.2, 1.0)) + 0.012);
        float from = mix(hearts + 0.03, length(p), smoothstep(0.1, 0.34, length(p)));
        from *= 1.0 + 0.1 * (fgNoise(round * 1.3 + 5.0) - 0.5) * from + 0.03 * (fgNoise(p * 4.0) - 0.5);
        // No two leaves are as thick as each other: the outer ones are the stoutest.
        float ring = pow(max(from, 0.0), 0.8) * 7.4;
        ring += 0.22 * sin(ring * 2.3 + 1.0);
        float part = fract(ring), wide = fwidth(ring), leaf = fgOne(ivec2(floor(ring), 7));
        // Between two leaves lies a thin clear skin, and each is whitest just inside its own.
        float seam = 1.0 - smoothstep(0.015, 0.05 + wide, min(part, 1.0 - part));
        vec3 flesh = mix(vec3(0.44, 0.56, 0.2), vec3(0.8, 0.84, 0.7), smoothstep(0.05, 0.5, from));
        float fibre = fgNoise(vec2(atan(p.y, p.x) * 34.0, floor(ring) * 5.0 + part * 0.7));
        // Clear flesh lets the light in and shows the dark behind it; toward its outer skin it is white.
        flesh *= mix(vec3(0.3, 0.38, 0.31), vec3(1.0), smoothstep(0.05, 0.95, part) * (0.75 + 0.25 * leaf)) * (0.9 + 0.2 * fibre);
        flesh = mix(flesh, vec3(0.16, 0.2, 0.09), 0.8 * seam);
        flesh = mix(flesh, vec3(0.32, 0.12, 0.025), smoothstep(0.955, 0.975, length(p)));
        // Its juice: beads of it, most of them along the seams.
        vec4 juice = fgBead(p, 0.13, 0.3 + 0.45 * seam);
        float bead = cut * (1.0 - smoothstep(0.9, 1.0, juice.z)) * (1.0 - smoothstep(0.88, 0.94, length(p)));
        flesh *= 1.0 - 0.3 * bead;
        diffuseColor.rgb = mix(skin, 0.72 * flesh, cut);
        fgRough = mix(0.42 - 0.1 * under + 0.2 * (hair - 0.5), 0.4, cut);
        fgHigh = (1.0 - cut) * (0.0024 * veins + 0.0007 * hair + 0.0016 * (1.0 - smoothstep(-0.01, 0.01, torn)));
        // Each leaf swells where it was cut, and the film of juice on it runs over from one to the next.
        fgSlope = cut * round * (0.2 * (part - 0.5) + 0.17 * seam * sign(0.5 - part));
        fgFilm = cut * mix(round * (0.28 * (part - 0.5) + 0.04 * (fibre - 0.5)), juice.z < 1.0 ? juice.xy / juice.w * 1.3 : vec2(0.0), bead);
        fgWet = mix(0.55 + 0.35 * under, 1.0, cut);
        fgWetRough = mix(0.26 - 0.08 * under, 0.05, cut);
      }
    `,
    roughnessmap_fragment: "roughnessFactor = fgRough;",
    normal_fragment_maps: "normal = fgTip(-vViewPosition, normal, fgHigh);\n  normal = normalize(normal + normalize(vAlong) * fgSlope.x + normalize(vOver) * fgSlope.y);",
    clearcoat_normal_fragment_maps: /* glsl */ `
      #ifdef USE_CLEARCOAT
        clearcoatNormal = normalize(mix(normal, clearcoatNormal, step(0.5, vBulb.w)) + normalize(vAlong) * fgFilm.x + normalize(vOver) * fgFilm.y);
      #endif
    `,
    // Juice shines more than water does: the softbox over the stone stands in it, leaf by leaf.
    emissivemap_fragment: /* glsl */ `
      #ifdef USE_CLEARCOAT
        {
          vec3 back = reflect(-normalize(vViewPosition), clearcoatNormal), box = (viewMatrix * vec4(uGleam, 0.0)).xyz;
          float strong = length(box);
          totalEmissiveRadiance += step(0.5, vBulb.w) * strong * vec3(0.42, 0.48, 0.54) * smoothstep(0.93, 0.985, dot(back, box / max(strong, 0.001)));
        }
      #endif
    `,
    lights_physical_fragment: WATER_SKIN,
  })
}

// ---------------------------------------------------------------- the coals
export function createCoals(uniforms) {
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec2 aCoal;
      varying vec2 vCoal;
      varying vec3 vPlace;
      varying vec3 vFacing;
      varying vec3 vToEye;
      void main() {
        vec4 at = modelMatrix * vec4(position, 1.0);
        vCoal = aCoal;
        vPlace = position;
        vFacing = normalize(mat3(modelMatrix) * normal);
        vToEye = cameraPosition - at.xyz;
        gl_Position = projectionMatrix * viewMatrix * at;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uFire;
      uniform float uAge;
      varying vec2 vCoal;
      varying vec3 vPlace;
      varying vec3 vFacing;
      varying vec3 vToEye;
      ${NOISE}
      ${HEAT}
      void main() {
        // A slow draught goes through the heap: each coal answers in its own time.
        float draught = 0.5 + 0.5 * sin(uAge * 0.8 + vCoal.x * 6.28 + vPlace.x * 1.4);
        float ash = fgSolidCloud(vPlace * 4.5);
        // The fire is in the gaps between them; their crowns are black and grey with ash.
        float under = 1.0 - smoothstep(-0.75, 0.75, vFacing.y);
        float heat = (0.24 + 0.2 * vCoal.y + 0.62 * under + 0.3 * (vCoal.x - 0.5) + 0.05 * draught) * uFire - 0.7 * (ash - 0.42) * (1.0 - 0.6 * under);
        vec3 light = fgHeat(heat) + vec3(0.014, 0.013, 0.013) * (0.3 + 0.7 * max(vFacing.y, 0.0)) * ash;
        gl_FragColor = vec4(light, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}
