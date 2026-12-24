// Wet ground. The engine's own mirror (mirror.js) draws the street as the road sees it; here that
// picture is read as wet asphalt gives it back. Where water stands it is a mirror. Everywhere else
// the stone breaks the film of water, and seen from low down that smears a light up and down far
// more than from side to side: each lamp and window is drawn out into a streak toward the visitor.
// The rails are round across their heads, so they gather a whole row of lights into one line. And
// each shop window throws its own light on the ground before it, with the shadows of its bars.
//
// `floor` in world.js is the ground this is drawn on; POOLS is where the water stands deepest,
// besides the hollows that a slow noise finds.
//
// A phone has no mirror, nor has a machine that cannot keep up. There the road gives back stills
// (takeStills): the shops seen square from across the road, the hotel, and each sign, taken once with
// every lamp on. A look that meets the road is carried on to whichever of them stands in its way,
// and to the bulbs overhead and the street lamps, which are worked out.
import * as THREE from "three"
import { MIRROR } from "./mirror"
import { createMaterial } from "./style"
import { BEND, BULBS, END, LAMPS, POOLS, POSTS, SAG, SHOPS, SIGN, STRINGS, WALK } from "./world"

// Value noise, from a hash that every machine works out alike.
export const NOISE = /* glsl */ `
  float speck(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float cloud(vec2 p) {
    float sum = 0.0, share = 0.5;
    for (int i = 0; i < 4; i++) {
      vec2 cell = floor(p), within = fract(p);
      within = within * within * (3.0 - 2.0 * within);
      sum += share * mix(mix(speck(cell), speck(cell + vec2(1.0, 0.0)), within.x), mix(speck(cell + vec2(0.0, 1.0)), speck(cell + vec2(1.0, 1.0)), within.x), within.y);
      p = p * 2.03 + 17.1;
      share *= 0.5;
    }
    return sum;
  }
`
export const RINGS = 6 // drops that have landed in the road and still show

// The big window of each shop: its two ends along the street, how far behind it its lamp hangs, and
// how many lights it is divided into. And that lamp's own light.
const WINDOWS = SHOPS.map(({ from, windows, lamp: [, , deep] }) => {
  const [a, z] = windows.reduce((big, one) => (one[1] - one[0] > big[1] - big[0] ? one : big))
  return new THREE.Vector4(from - a, from - z, deep, Math.max(1, Math.round((z - a) / 1.25)))
})
const THROWN = SHOPS.map(({ lamp: [color, power] }) => new THREE.Color(color).multiplyScalar(power))
const HUNG = LAMPS[0].at[1]

// The stills, in one picture: where each is taken from, the metres it takes in, and where it lies.
const [FIRST, LAST] = [SHOPS[0].from, SHOPS.at(-1).from - SHOPS.at(-1).wide]
const ALL = [2048, 1024]
const FRONTS = { wide: FIRST - LAST, tall: 8, from: [-3.3, 4, (FIRST + LAST) / 2], turn: Math.PI / 2, deep: 7, on: [0, 0, 2048, 512] }
const HOTEL = { wide: 22, tall: 14, from: [3, 7, END + 4], turn: 0, deep: 15, on: [0, 512, 804, 512] }
const SIGNS = SHOPS.map(({ from, sign }, index) => ({ wide: SIGN.r * 2, tall: SIGN.r * 2, from: [-WALK + SIGN.x, SIGN.y, from - sign + 0.25], turn: 0, deep: 0.35, on: [820 + index * 240, 512, 232, 232] }))
export function takeStills(gl, scene) {
  const target = new THREE.WebGLRenderTarget(...ALL, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
  target.scissorTest = true
  const camera = new THREE.OrthographicCamera()
  for (const { wide, tall, from, turn, deep, on } of [FRONTS, HOTEL, ...SIGNS]) {
    Object.assign(camera, { left: -wide / 2, right: wide / 2, top: tall / 2, bottom: -tall / 2, near: 0, far: deep })
    camera.position.set(...from)
    camera.rotation.y = turn
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    target.viewport.set(...on)
    target.scissor.set(...on)
    gl.setRenderTarget(target)
    gl.render(scene, camera)
  }
  gl.setRenderTarget(null)
  return target
}
const f = (value) => value.toFixed(4)
const lies = ({ on: [x, y, w, h] }) => `vec4(${[x / ALL[0], y / ALL[1], w / ALL[0], h / ALL[1]].map(f).join(", ")})`

const HEAD = /* glsl */ `
  ${NOISE}
  uniform vec4 uPools[${POOLS.length}];
  uniform vec4 uWindows[${SHOPS.length}];
  uniform vec3 uThrown[${SHOPS.length}];
  uniform vec4 uLevels[${SHOPS.length}]; // Evening.js: in w, how far up its lamps are
  uniform vec4 uRings[${RINGS}]; // where one landed, and how long ago
  uniform sampler2D uStills;
  float roadPool; // how much water stands here
  vec2 roadRipple;
  void roadWater(vec3 at) {
    vec2 p = at.xz;
    float ragged = cloud(p * 2.1 + 4.0) - 0.47;
    float deep = cloud(p * vec2(0.62, 0.36) + 8.3) + 0.24 * ragged;
    float pool = smoothstep(0.575, 0.625, deep);
    for (int i = 0; i < ${POOLS.length}; i++) {
      vec2 q = (p - uPools[i].xy) / uPools[i].zw;
      pool = max(pool, (1.0 - smoothstep(0.86, 1.0, length(q) + 0.75 * ragged)));
    }
    // The pavement drains: only a little lies in its joints.
    roadPool = pool * (1.0 - smoothstep(0.02, 0.06, at.y) * 0.8);
    roadRipple = vec2(0.0);
    for (int i = 0; i < ${RINGS}; i++) {
      vec2 to = p - uRings[i].xy;
      float far = length(to), age = uRings[i].z;
      float wave = exp(-pow((far - age * 0.42) * 16.0, 2.0)) * sin((far - age * 0.42) * 90.0) * exp(-age * 2.4) * uRings[i].w;
      roadRipple += to / max(far, 0.001) * wave;
    }
  }
  // What the windows throw on the ground here. Seen from here a lamp has a size, so the edge of a
  // shadow is softer the further it falls.
  vec3 roadThrown(vec3 at) {
    vec3 sum = vec3(0.0);
    float out1 = at.x + ${WALK.toFixed(2)};
    if (out1 < 0.02) return sum;
    for (int i = 0; i < ${SHOPS.length}; i++) {
      vec4 pane = uWindows[i];
      float share = out1 / (out1 + pane.z); // how far toward the lamp the glass stands
      float along = mix(at.z, (pane.x + pane.y) * 0.5, share);
      float up = mix(at.y, ${HUNG.toFixed(2)}, share);
      float soft = 0.15 * share;
      // What stands in the window cuts the foot of it.
      float sill = 0.72 + 0.42 * cloud(vec2(along * 2.6, float(i) * 7.0));
      float open = smoothstep(-soft, soft, pane.x - along) * smoothstep(-soft, soft, along - pane.y) * smoothstep(-0.03 - soft, 0.03 + soft, up - sill);
      float wide = (pane.x - pane.y) / pane.w;
      float bar = abs(fract((pane.x - along) / wide + 0.5) - 0.5) * wide;
      open *= 1.0 - min(1.0, 0.03 / soft) * (1.0 - smoothstep(0.0, 0.03 + soft, bar));
      vec3 to = vec3(out1 + pane.z, ${HUNG.toFixed(2)} - at.y, (pane.x + pane.y) * 0.5 - at.z);
      float far2 = dot(to, to);
      sum += uThrown[i] * uLevels[i].w * open * to.y / (far2 * sqrt(far2));
    }
    return sum;
  }
  // What a look from the road meets, drawn out 'spread' up and down (as a share of the way it has gone).
  vec3 roadTaken(vec3 at, vec3 way, float spread) {
    float gone = way.x < -0.0001 ? (-${f(WALK)} - at.x) / way.x : 10000.0;
    float end = way.z < -0.0001 ? (${f(END)} - at.z) / way.z : 10000.0;
    bool front = gone < end;
    gone = min(gone, end);
    if (gone > 9000.0) return vec3(0.0);
    vec3 hit = at + way * gone;
    vec4 lies = front ? ${lies(FRONTS)} : ${lies(HOTEL)};
    vec2 size = front ? vec2(${f(FRONTS.wide)}, ${f(FRONTS.tall)}) : vec2(${f(HOTEL.wide)}, ${f(HOTEL.tall)});
    float across = front ? (${f(FIRST)} - hit.z) / size.x : (hit.x - ${f(HOTEL.from[0] - HOTEL.wide / 2)}) / size.x;
    float level = front ? 0.0 : 1.0;
    // The first sign that hangs in the way.
    float hung = 10000.0, lit = 0.0, aside = 0.0;
    vec4 board = vec4(0.0);
    ${SHOPS.map(({ from, sign }, index) => `{
      if (front && hit.z < uLevels[${index}].x && hit.z > uLevels[${index}].y) level = mix(0.04, 1.0, uLevels[${index}].w);
      float to = way.z < -0.0001 ? (${f(from - sign)} - at.z) / way.z : -1.0;
      float x = at.x + way.x * to + ${f(WALK - SIGN.x)};
      if (to > 0.0 && to < min(gone, hung) && abs(x) < ${f(SIGN.r)}) { hung = to; aside = x / ${f(SIGN.r)}; lit = mix(0.006, 1.0, uLevels[${index}].z); board = ${lies(SIGNS[index])}; }
    }`).join("\n    ")}
    vec3 sum = vec3(0.0);
    float weigh = 0.0;
    for (int i = -4; i <= 4; i++) {
      float u = float(i) / 4.0;
      float gap = (abs(u) * 0.5 + 0.03) * spread;
      float k = exp(-2.6 * u * u * u * u) * (abs(u) * 0.5 + 0.03);
      float off = sign(u) * u * u * spread;
      float y = (hit.y + off * gone) / size.y;
      vec3 one = across > 0.0 && across < 1.0 && y > 0.0 && y < 1.0 ? textureLod(uStills, lies.xy + vec2(across, y) * lies.zw, clamp(log2(max(1.0, gap * gone * ${f(FRONTS.on[3] / FRONTS.tall)})), 0.0, 4.0)).rgb * level : vec3(0.0);
      if (hung < 9000.0) {
        float up = (at.y + (way.y + off) * hung - ${f(SIGN.y)}) / ${f(SIGN.r)};
        if (pow(abs(aside), 5.0) + pow(abs(up), 5.0) < 1.0) one = textureLod(uStills, board.xy + (vec2(aside, up) * 0.5 + 0.5) * board.zw, clamp(log2(max(1.0, gap * hung * ${f(SIGNS[0].on[3] / SIGN.r / 2)})), 0.0, 3.0)).rgb * lit;
      }
      sum += k * one;
      weigh += k;
    }
    return sum / weigh;
  }
  // A small light: a dot in still water, drawn out on stone.
  float roadDot(vec2 off, float size, float gone, float spread) {
    vec2 wide = sqrt(size * size + pow(vec2(0.04, 0.62) * spread * gone, vec2(2.0)));
    off /= wide;
    return size * size / (wide.x * wide.y) * exp(-dot(off, off));
  }
  vec3 roadHung(vec3 at, vec3 way, float spread) {
    float bulbs = 0.0, lamps = 0.0, gone, u;
    vec2 to;
    if (way.z > -0.0001) return vec3(0.0);
    ${STRINGS.map(([z, y0, y1]) => {
      const shop = SHOPS.findIndex(({ from, wide }) => z + 4.5 <= from && z + 4.5 > from - wide)
      return `gone = (${f(z)} - at.z) / way.z;
    if (gone > 0.0) {
      to = at.xy + way.xy * gone;
      u = (floor(clamp(to.x / ${f(2 * WALK)} + 0.5, 0.0, 0.999) * ${f(BULBS)}) + 0.5) / ${f(BULBS)};
      bulbs += ${shop < 0 ? "1.0" : `uLevels[${shop}].w`} * roadDot(to - vec2((u - 0.5) * ${f(2 * WALK)}, mix(${f(y0)}, ${f(y1)}, u) - ${f(SAG)} * u * (1.0 - u) - 0.105), 0.036, gone, spread);
    }`
    }).join("\n    ")}
    ${POSTS.map(([x, z]) => `gone = (${f(z)} - at.z) / way.z;
    if (gone > 0.0) lamps += roadDot(at.xy + way.xy * gone - vec2(${f(x - 1.06)}, 4.32), 0.13, gone, spread);`).join("\n    ")}
    return bulbs * vec3(5.5, 3.0, 0.8) + lamps * vec3(1.15, 3.8, 3.2);
  }
  vec3 roadStill(vec3 at, vec3 facing) {
    vec3 way = reflect(normalize(at - cameraPosition), vec3(0.0, 1.0, 0.0));
    way += vec3(facing.x, facing.z, 0.0) * 0.12 * (1.0 - roadPool) + vec3(roadRipple.x, roadRipple.y, 0.0) * 0.05;
    float spread = 0.36 * (1.0 - roadPool);
    return roadTaken(at, way, spread) + roadHung(at, way, spread);
  }
  // Which way a rail runs here, as it is looked along.
  vec3 roadAlong(vec3 at) {
    vec3 along = vec3(0.0, 0.0, -1.0);
    if (at.z < ${BEND.z.toFixed(2)}) along = at.x < ${BEND.x.toFixed(2)} ? normalize(vec3(${BEND.z.toFixed(2)} - at.z, 0.0, at.x - ${BEND.x.toFixed(2)})) : vec3(1.0, 0.0, 0.0);
    return along * sign(dot(at - cameraPosition, along) + 0.0001);
  }
  // A rail gives back everything that lies round it at one angle, as one line.
  vec3 roadRailStill(vec3 at) {
    vec3 along = roadAlong(at);
    vec3 from = normalize(at - cameraPosition);
    float on = dot(from, along);
    float round1 = length(from - on * along);
    vec3 side = vec3(-along.z, 0.0, along.x);
    vec3 sum = vec3(0.0);
    for (int i = -3; i <= 3; i++) {
      float turn = float(i) / 3.0 * 1.4;
      sum += roadTaken(at, on * along + round1 * (cos(turn) * vec3(0.0, 1.0, 0.0) + sin(turn) * side), 0.2);
    }
    return sum / 7.0;
  }
  #ifdef JOURNEY_MIRROR
  // (The same, from that ring of the mirror's picture.)
  vec3 roadRail(vec3 at) {
    vec3 along = roadAlong(at);
    vec3 from = normalize(at - cameraPosition);
    float on = dot(from, along);
    float round1 = length(from - on * along);
    vec3 side = vec3(-along.z, 0.0, along.x);
    vec3 sum = vec3(0.0);
    for (int i = -7; i <= 7; i++) {
      float turn = float(i) / 7.0 * 1.5;
      vec4 place = uMirrorMatrix * vec4(at + (on * along + round1 * (cos(turn) * vec3(0.0, 1.0, 0.0) + sin(turn) * side)) * 9.0, 1.0);
      vec2 uv = place.xy / place.w;
      vec2 kept = step(vec2(0.0), uv) * step(uv, vec2(1.0));
      sum += step(0.0, place.w) * kept.x * kept.y * textureLod(uMirror, uv, 3.5).rgb;
    }
    return sum / 15.0;
  }
  vec3 roadSeen(vec3 at, vec3 facing) {
    vec4 place = uMirrorMatrix * vec4(at, 1.0);
    vec2 uv = place.xy / place.w;
    float far = distance(at, cameraPosition);
    // How far off what stands there is: at its foot a thing is drawn sharp in any road.
    float off = 0.0;
    for (int i = 0; i < 3; i++) {
      vec2 here = clamp(uv + vec2(0.0, (float(i) - 0.6) * 0.03), 0.002, 0.998);
      vec4 seen = uMirrorBack * vec4(vec3(here, textureLod(uMirrorDepth, here, 0.0).r) * 2.0 - 1.0, 1.0);
      off += min(distance(seen.xyz / seen.w, at), 60.0) / 3.0;
    }
    float share = off / (off + far);
    vec2 still = uv + (facing.xz * vec2(0.02, -0.06) * (1.0 - roadPool) + roadRipple * vec2(0.03, 0.05)) * share;
    vec3 clear = textureLod(uMirror, clamp(still, 0.001, 0.999), 0.0).rgb;
    if (roadPool > 0.995) return clear;
    // The smear: taps further apart, and each wider, the further they are from the middle.
    float spread = 0.4 * share;
    vec3 drawn = vec3(0.0);
    float weigh = 0.0;
    vec2 lean = uv + facing.xz * vec2(0.03, -0.12) * share;
    for (int i = -9; i <= 9; i++) {
      float u = float(i) / 9.0;
      float gap = (abs(u) * 0.222 + 0.0123) * spread;
      float k = exp(-3.2 * u * u * u * u) * gap;
      vec2 to = lean + vec2(0.0, sign(u) * u * u * spread);
      drawn += k * textureLod(uMirror, clamp(to, 0.001, 0.999), clamp(log2(max(1.0, gap * uMirrorSet.w * 0.62)), 0.0, 6.0)).rgb;
      weigh += k;
    }
    return mix(drawn / weigh, clear, roadPool);
  }
  #endif
`
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`road.js: the material no longer says ${from}`)
  return text.replace(from, to)
}

export function createRoad(rings, levels, stills) {
  const material = createMaterial("matte")
  const { onBeforeCompile: own, customProgramCacheKey: key } = material
  material.onBeforeCompile = (shader, gl) => {
    own.call(material, shader, gl)
    Object.assign(shader.uniforms, { uPools: { value: POOLS }, uRings: rings, uWindows: { value: WINDOWS }, uThrown: { value: THROWN }, uLevels: { value: levels }, uStills: stills })
    let text = swap(shader.fragmentShader, "float journeyLetThrough;", `float journeyLetThrough;\n  varying vec3 vRoad;\n  varying float vRoadUp;`)
    // After everything of the engine's that it reads, and before main.
    text = swap(text, "void main() {", `${HEAD}\nvoid main() {\n  roadWater(vRoad);`)
    text = swap(text, "journeyLetThrough = journeyThrough;", "journeyLetThrough = journeyThrough;\n  diffuseColor.rgb *= mix(1.0, 0.35, roadPool);")
    text = swap(text, "#include <metalnessmap_fragment>", "roughnessFactor = mix(roughnessFactor, 0.12, roadPool);\n#include <metalnessmap_fragment>")
    text = swap(text, "vec3 journeyAt = cameraPosition", "normal = normalize(mix(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, roadPool * 0.97));\n  vec3 journeyAt = cameraPosition")
    text = swap(text, "#include <opaque_fragment>", "outgoingLight += max(diffuseColor.rgb, vec3(0.035)) * roadThrown(journeyAt) * 0.8;\n#include <opaque_fragment>")
    if (MIRROR.on) text = swap(text, "radiance += journeySeen;", "radiance += vec3(0.0);")
    text = swap(text, "#include <opaque_fragment>", /* glsl */ `
      float roadFacing = clamp(normalize(cameraPosition - journeyAt).y, 0.0, 1.0);
      // (More than water would from this high up: the road has most of the picture to carry.)
      float roadGive = 0.12 + 0.88 * pow(1.0 - roadFacing, 2.3);
      // Stone stands through the film: what it gives back is broken up by its grain.
      roadGive *= mix(mix(0.5, 1.2, surfaceHere.z), 1.0, roadPool);
      // (The worn edge of a kerb would catch every window at once.)
      roadGive *= mix(1.0, 0.2, smoothstep(0.02, 0.1, journeyAt.y) * (1.0 - smoothstep(0.97, 0.998, vRoadUp)));
      bool roadIron = metalnessFactor > 0.5;
      vec3 roadBack;
      #ifdef JOURNEY_MIRROR
      if (uMirrorSet.y > 0.0) roadBack = roadIron ? roadRail(journeyAt) : roadSeen(journeyAt, journeyFacing);
      else
      #endif
      roadBack = roadIron ? roadRailStill(journeyAt) : roadStill(journeyAt, journeyFacing);
      outgoingLight = roadIron ? roadBack * 2.4 : outgoingLight - reflectedLight.directSpecular * 0.8 + roadBack * roadGive;
      #include <opaque_fragment>`)
    shader.fragmentShader = text
    shader.vertexShader = swap(swap(shader.vertexShader, "#include <common>", "#include <common>\n  varying vec3 vRoad;\n  varying float vRoadUp;"), "#include <begin_vertex>", "#include <begin_vertex>\n  vRoad = position;\n  vRoadUp = normal.y;")
  }
  material.customProgramCacheKey = () => `${key.call(material)}-road`
  return material
}
