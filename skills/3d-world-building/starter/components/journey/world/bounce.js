// Light that has come off something. A white wall in the sun lights the ceiling, a red awning warms
// the paving under it, a sign at night colours the wet street, a room is dark at the back because
// little daylight gets that far: without this a world is lit evenly from everywhere, and looks
// it. three.js works out only the light that comes straight from a lamp or the sun.
//
// shade.js has already worked the world out into cells, with the colour of what is in each and
// the light it gives of its own. Here, on the graphics card and a few layers a picture:
//   1. every cell is lit: by the sun and the lamps where nothing stands between, by the light found
//      there the last time round (which is how light comes off a second wall, and a third), and
//      by its own glow;
//   2. through a coarser grid of points, all of the light arriving at each is gathered, from
//      every side, the sky wherever nothing is in the way.
// A pixel then reads the light arriving where it stands, for the way it faces (journeyBounce),
// in place of an even fill; and what shines looks out along its own reflection through the same
// cells (journeyMirrored), so a counter gives back the window behind it.
//
// It is worked out again only when the light has changed: the hour, the lamps. Where a world is
// too wide for the cells to say anything (a planet, a range of hills) there is none, and the sky
// fills the shadows evenly as it always did.
//
// A world may also set up PANELS: big soft lights, as a photographer stands round a product. What
// is polished gives them back as bright shapes with soft edges, which is what makes metal and
// glass read as metal and glass; what is matte is lit by them softly, from their side.
//
//   SETTING.bounce     how much of it there is (1; 0 for none, more than 1 for a lighter room)
//   PANELS = [{ at: [x, y, z], to: [x, y, z], size: [w, h], color, power }]
//                      where one stands, what it is turned toward, its size in metres
import * as THREE from "three"
import { drawOnce } from "./once"
import { GLOW_MOST, SHADE } from "./shade"

const LAMPS = 16 // the lamps whose light is followed; the rest light only what they fall on
const WAYS = 26 // the ways each point of the grid looks

// The uniforms every material reads it by.
export const BOUNCE = {
  on: false,
  sharp: false, // whether what shines looks along its reflection (the full picture)
  amount: { value: 0 },
  gain: { value: 1 },
  lit: { value: null },
  light: [{ value: null }, { value: null }, { value: null }, { value: null }],
  min: { value: new THREE.Vector3() },
  inv: { value: new THREE.Vector3(1, 1, 1) },
  cell: { value: 1 },
  high: { value: new THREE.Color() },
  low: { value: new THREE.Color() },
  ground: { value: new THREE.Color() },
  sun: { value: new THREE.Vector3(0, 1, 0) },
  sunColour: { value: new THREE.Color() },
  panels: 0,
  due: false, // the panels have been set anew
  panel: { at: { value: [] }, right: { value: [] }, up: { value: [] }, colour: { value: [] } },
  panelFloor: { value: -1e6 },
}

const PANELS = 6
// Stands the panels up. A panel's sides are found from the way it looks. The polished table or
// floor under the thing (`floor`, its height: a world's MIRROR) gives back the thing and not the
// lights, which a photographer keeps out of the picture.
export function setPanels(list = [], floor = -1e6) {
  const { panel } = BOUNCE
  BOUNCE.panelFloor.value = floor
  BOUNCE.panels = Math.min(PANELS, list.length)
  BOUNCE.due = true
  for (const key of Object.keys(panel)) panel[key].value = []
  for (const { at, to = [0, 0, 0], size = [1, 1], color = "#ffffff", power = 1 } of list.slice(0, PANELS)) {
    const from = new THREE.Vector3(...at)
    const face = new THREE.Vector3(...to).sub(from).normalize()
    const right = new THREE.Vector3(0, 1, 0).cross(face)
    if (right.lengthSq() < 1e-4) right.set(1, 0, 0)
    right.normalize()
    panel.at.value.push(from)
    panel.right.value.push(right.clone().multiplyScalar(size[0] / 2))
    panel.up.value.push(new THREE.Vector3().crossVectors(face, right).multiplyScalar(size[1] / 2))
    panel.colour.value.push(new THREE.Vector3(...new THREE.Color(color).toArray()).multiplyScalar(power))
  }
}
const panelUniforms = () => (BOUNCE.panels ? { uPanelAt: BOUNCE.panel.at, uPanelRight: BOUNCE.panel.right, uPanelUp: BOUNCE.panel.up, uPanelColour: BOUNCE.panel.colour, uPanelFloor: BOUNCE.panelFloor } : {})
const panelsGlsl = () => (BOUNCE.panels ? /* glsl */ `
  uniform vec3 uPanelAt[${BOUNCE.panels}];
  uniform vec3 uPanelRight[${BOUNCE.panels}];
  uniform vec3 uPanelUp[${BOUNCE.panels}];
  uniform vec3 uPanelColour[${BOUNCE.panels}];
  uniform float uPanelFloor;
  // The panels seen from a place, looking one way: blurred by how rough what gives them back is.
  vec3 journeyPanels(vec3 at, vec3 way, float rough) {
    vec3 sum = vec3(0.0);
    if (abs(at.y - uPanelFloor) < 0.01) return sum;
    for (int i = 0; i < ${BOUNCE.panels}; i++) {
      vec3 right = uPanelRight[i], up = uPanelUp[i];
      vec3 face = normalize(cross(right, up));
      float along = dot(way, face);
      float t = dot(uPanelAt[i] - at, face) / min(along, -0.0001);
      if (along >= -0.0001 || t <= 0.0) continue;
      vec3 p = at + way * t - uPanelAt[i];
      vec2 half2 = vec2(dot(right, right), dot(up, up));
      vec2 on = vec2(dot(p, right), dot(p, up)) / half2;
      vec2 soft = 0.05 + rough * rough * 1.6 * t / sqrt(half2);
      vec2 edge = (1.0 - smoothstep(1.0 - soft, 1.0 + soft, abs(on))) / max(vec2(1.0), soft);
      // Brightest at its middle, as a lamp behind cloth is.
      sum += uPanelColour[i] * edge.x * edge.y * (0.72 + 0.28 * (1.0 - min(1.0, dot(on, on) * 0.5)));
    }
    return sum;
  }
` : "  vec3 journeyPanels(vec3 at, vec3 way, float rough) { return vec3(0.0); }\n")

// The sky as light: what is seen where nothing stands in the way. The same three colours the
// scene fills its shadows with, and a glow round the sun for what is polished to find.
export const SKY_GLSL = /* glsl */ `
  uniform vec3 uSkyHigh;
  uniform vec3 uSkyLow;
  uniform vec3 uSkyGround;
  uniform vec3 uSunWay;
  uniform vec3 uSunColour;
  vec3 journeySky(vec3 way, float rough) {
    vec3 up = mix(uSkyLow, uSkyHigh, smoothstep(-0.05, 0.75, way.y));
    vec3 sky = mix(uSkyGround, up, smoothstep(-0.12 - rough * 0.4, 0.1 + rough * 0.4, way.y));
    float toward = max(dot(way, uSunWay), 0.0);
    return sky + uSunColour * (0.1 * pow(toward, mix(24.0, 3.0, rough)));
  }
`

// What a material is given (style.js).
export const bounceHead = () => /* glsl */ `
  uniform highp sampler3D uLight0;
  uniform highp sampler3D uLight1;
  uniform highp sampler3D uLight2;
  uniform highp sampler3D uLight3;
  uniform highp sampler3D uLit;
  uniform vec3 uBounceMin;
  uniform vec3 uBounceInv;
  uniform float uBounceCell;
  uniform float uBounce;
  uniform float uBounceGain;
  ${SKY_GLSL}
  ${panelsGlsl()}
  // The light arriving at a place, for the way it faces. \`even\` is what there is outside the grid.
  vec3 journeyBounce(vec3 at, vec3 facing, vec3 even) {
    vec3 p = (at + facing * uBounceCell * 1.5 - uBounceMin) * uBounceInv;
    vec3 edge = min(p, 1.0 - p);
    float known = smoothstep(0.0, 0.05, min(edge.x, min(edge.y, edge.z))) * uBounce;
    if (known <= 0.0) return even;
    vec4 mean = textureLod(uLight0, p, 0.0);
    float share = max(mean.a, 0.02);
    vec3 way = vec3(dot(textureLod(uLight1, p, 0.0).xyz, facing), dot(textureLod(uLight2, p, 0.0).xyz, facing), dot(textureLod(uLight3, p, 0.0).xyz, facing));
    vec3 light = PI * uBounceGain * max(mean.rgb + 2.0 * way, mean.rgb * 0.08) / share;
    return mix(even, light, known * smoothstep(0.0, 0.08, mean.a));
  }
  #ifdef JOURNEY_SHARP
  // What is seen from a place, looking one way, through a view as wide as the thing is rough.
  vec3 journeyMirrored(vec3 at, vec3 facing, vec3 way, float rough) {
    float wide = max(0.2, rough * 1.3);
    vec3 from = at + facing * uBounceCell * 1.2;
    vec3 seen = vec3(0.0);
    float shut = 0.0;
    float far = uBounceCell * 1.4;
    for (int i = 0; i < 14; i++) {
      vec3 p = (from + way * far - uBounceMin) * uBounceInv;
      if (any(lessThan(p, vec3(0.0))) || any(greaterThan(p, vec3(1.0)))) break;
      float across = max(uBounceCell, wide * far);
      vec4 found = textureLod(uLit, p, log2(across / uBounceCell));
      seen += (1.0 - shut) * found.rgb;
      shut += (1.0 - shut) * found.a;
      if (shut > 0.95) break;
      far += across * 0.8;
    }
    return seen + max(0.0, 1.0 - shut) * (journeySky(way, rough) + journeyPanels(at, way, rough));
  }
  #endif
`

export const bounceUniforms = () => ({
  uLight0: BOUNCE.light[0],
  uLight1: BOUNCE.light[1],
  uLight2: BOUNCE.light[2],
  uLight3: BOUNCE.light[3],
  uLit: BOUNCE.lit,
  uBounceMin: BOUNCE.min,
  uBounceInv: BOUNCE.inv,
  uBounceCell: BOUNCE.cell,
  uBounce: BOUNCE.amount,
  uBounceGain: BOUNCE.gain,
  uSkyHigh: BOUNCE.high,
  uSkyLow: BOUNCE.low,
  uSkyGround: BOUNCE.ground,
  uSunWay: BOUNCE.sun,
  uSunColour: BOUNCE.sunColour,
  ...panelUniforms(),
})

const VERTEX = /* glsl */ `
in vec3 position;
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`
const HEAD = /* glsl */ `
precision highp float;
precision highp int;
precision highp sampler3D;
#define PI 3.14159265
uniform vec3 uMin;
uniform vec3 uInv;
uniform float uCell;
uniform float uLayer;
bool outside(vec3 p) { return any(lessThan(p, vec3(0.0))) || any(greaterThan(p, vec3(1.0))); }
`

const LIGHT = /* glsl */ `
${HEAD}
uniform sampler3D uTint;
uniform sampler3D uGlowing;
uniform sampler3D uFull;
uniform sampler3D uLight0;
uniform sampler3D uLight1;
uniform sampler3D uLight2;
uniform sampler3D uLight3;
uniform vec3 uFullMin;
uniform vec3 uFullInv;
uniform float uVoxel;
uniform float uGlow;
uniform float uAgain;
uniform vec3 uSunWay;
uniform vec3 uSunColour;
uniform vec4 uLampAt[${LAMPS}];
uniform vec4 uLampColour[${LAMPS}]; // and the inner edge of its cone
uniform vec4 uLampAim[${LAMPS}]; // and the outer
uniform int uLamps;
out vec4 outColor;
float full(vec3 at, float lod) { return textureLod(uFull, (at - uFullMin) * uFullInv, lod).r; }
// How much of a light gets from there to here.
float open(vec3 from, vec3 way, float far) {
  float left = 1.0;
  float along = uVoxel * 2.0;
  for (int i = 0; i < 36; i++) {
    if (along > far) break;
    vec3 at = from + way * along;
    if (outside((at - uFullMin) * uFullInv)) break;
    float lod = clamp(log2(along * 0.05 / uVoxel), 0.0, 3.0);
    left *= 1.0 - min(1.0, full(at, lod) * 1.5);
    if (left < 0.02) return 0.0;
    along += uVoxel * exp2(lod) * 1.3;
  }
  return left;
}
void main() {
  ivec3 cell = ivec3(gl_FragCoord.xy, uLayer);
  vec4 tint = texelFetch(uTint, cell, 0);
  if (tint.a < 0.01) { outColor = vec4(0.0); return; }
  vec3 paint = tint.rgb * tint.rgb;
  vec3 at = uMin + (vec3(cell) + 0.5) * uCell;
  // The way it faces: toward where there is less of anything. A thin wall faces both ways.
  float d = uVoxel * 2.0;
  vec3 facing = vec3(full(at - vec3(d, 0, 0), 1.0) - full(at + vec3(d, 0, 0), 1.0), full(at - vec3(0, d, 0), 1.0) - full(at + vec3(0, d, 0), 1.0), full(at - vec3(0, 0, d), 1.0) - full(at + vec3(0, 0, d), 1.0));
  float sure = length(facing);
  facing = sure > 0.001 ? facing / sure : vec3(0.0);
  sure = smoothstep(0.05, 0.3, sure);
  vec3 from = at + facing * uVoxel * 1.5 * sure;
  vec3 light = vec3(0.0);
  float most = max(uSunColour.r, max(uSunColour.g, uSunColour.b));
  if (most > 0.001 && uSunWay.y > 0.0) {
    float square = mix(0.45, max(dot(facing, uSunWay), 0.0), sure);
    if (square > 0.01) light += uSunColour * square * open(from, uSunWay, 1e4);
  }
  for (int i = 0; i < ${LAMPS}; i++) {
    if (i >= uLamps) break;
    vec3 to = uLampAt[i].xyz - at;
    float far = max(length(to), 0.01);
    float reach = uLampAt[i].w;
    float fall = 1.0 / max(far * far, 0.01);
    if (reach > 0.0) { float k = clamp(1.0 - pow(far / reach, 4.0), 0.0, 1.0); fall *= k * k; }
    fall *= smoothstep(uLampAim[i].w, uLampColour[i].w, dot(-to / far, uLampAim[i].xyz));
    float square = mix(0.45, max(dot(facing, to / far), 0.0), sure);
    if (fall * square > 0.0005) light += uLampColour[i].rgb * fall * square * open(from, to / far, far - uVoxel * 2.0);
  }
  if (uAgain > 0.0) {
    vec3 p = (at + facing * uCell * sure - uMin) * uInv;
    vec4 mean = textureLod(uLight0, p, 0.0);
    vec3 way = vec3(dot(textureLod(uLight1, p, 0.0).xyz, facing), dot(textureLod(uLight2, p, 0.0).xyz, facing), dot(textureLod(uLight3, p, 0.0).xyz, facing));
    light += uAgain * PI * max(mean.rgb + 2.0 * way, vec3(0.0)) / max(mean.a, 0.05);
  }
  vec3 own = texelFetch(uGlowing, cell, 0).rgb;
  // (No more than the picture it is kept in can hold: a strong lamp a hand from a wall.)
  outColor = vec4(min((paint * light / PI + own * own * ${GLOW_MOST.toFixed(1)} * uGlow) * tint.a, vec3(6e4)), tint.a);
}
`

const gatherShader = () => /* glsl */ `
${HEAD}
uniform sampler3D uLit;
uniform sampler3D uFull;
uniform vec3 uFullMin;
uniform vec3 uFullInv;
${SKY_GLSL}
${panelsGlsl()}
layout(location = 0) out vec4 outMean;
layout(location = 1) out vec4 outRed;
layout(location = 2) out vec4 outGreen;
layout(location = 3) out vec4 outBlue;
void main() {
  vec3 at = uMin + (vec3(gl_FragCoord.xy, uLayer + 0.5)) * uCell * 2.0;
  // A point inside something solid knows nothing, and is left out where its neighbours are read.
  float inside = textureLod(uFull, (at - uFullMin) * uFullInv, 1.0).r;
  float sound = 1.0 - smoothstep(0.55, 0.9, inside) * 0.98;
  vec3 mean = vec3(0.0), red = vec3(0.0), green = vec3(0.0), blue = vec3(0.0);
  for (int i = 0; i < ${WAYS}; i++) {
    float y = 1.0 - (2.0 * float(i) + 1.0) / ${WAYS}.0;
    float turn = float(i) * 2.39996323;
    vec3 way = vec3(cos(turn) * sqrt(1.0 - y * y), y, sin(turn) * sqrt(1.0 - y * y));
    vec3 seen = vec3(0.0);
    float shut = 0.0;
    float far = uCell * 1.1;
    for (int j = 0; j < 20; j++) {
      vec3 p = (at + way * far - uMin) * uInv;
      if (outside(p)) break;
      float across = max(uCell, 0.72 * far);
      vec4 found = textureLod(uLit, p, log2(across / uCell));
      seen += (1.0 - shut) * found.rgb;
      shut += (1.0 - shut) * found.a;
      if (shut > 0.96) break;
      far += across * 0.7;
    }
    seen += max(0.0, 1.0 - shut) * journeySky(way, 0.6);
    mean += seen;
    red += seen.r * way; green += seen.g * way; blue += seen.b * way;
  }
  ${BOUNCE.panels ? `
  // The panels are looked for one by one: so few ways would pass a small one by.
  for (int i = 0; i < ${BOUNCE.panels}; i++) {
    vec3 across = cross(uPanelRight[i], uPanelUp[i]);
    float area = 4.0 * length(across);
    vec3 to = uPanelAt[i] - at;
    float gap = max(length(to), 0.001);
    vec3 way = to / gap;
    float share = area * max(-dot(way, normalize(across)), 0.0) / (gap * gap + area * 0.4);
    if (share < 0.0005) continue;
    float shut = 0.0;
    float far = uCell * 1.1;
    for (int j = 0; j < 24; j++) {
      vec3 p = (at + way * far - uMin) * uInv;
      if (far > gap || outside(p)) break;
      float wide = max(uCell, 0.5 * sqrt(area) * far / gap);
      shut += (1.0 - shut) * textureLod(uLit, p, log2(wide / uCell)).a;
      if (shut > 0.96) break;
      far += wide * 0.7;
    }
    vec3 seen = uPanelColour[i] * 0.86 * share * (1.0 - shut) * ${WAYS}.0 / (4.0 * PI);
    mean += seen;
    red += seen.r * way; green += seen.g * way; blue += seen.b * way;
  }` : ""}
  float share = sound / ${WAYS}.0;
  outMean = vec4(mean * share, sound);
  outRed = vec4(red * share, 0.0);
  outGreen = vec4(green * share, 0.0);
  outBlue = vec4(blue * share, 0.0);
}
`

const grid = (data, [w, h, d], filter) => {
  const texture = new THREE.Data3DTexture(data, w, h, d)
  texture.format = THREE.RGBAFormat
  texture.type = THREE.UnsignedByteType
  texture.minFilter = texture.magFilter = filter
  texture.unpackAlignment = 1
  texture.needsUpdate = true
  return texture
}

// A lamp's cone, as the cosines of its outer and its inner edge: all round, for one that is not aimed.
export const coneOf = ({ aim, wide = 0.7, soft = 0.6 }) => (aim ? [Math.cos(wide), Math.cos(wide * (1 - soft))] : [-3, -2])

// Sets it up from what shade.js worked out. Gives back { all, changed(light, cut), work(layers), dispose },
// or null where there is nothing to work with.
export function createBounce(gl, baked, { amount = 1, lamps = [], glow, sharp = false } = {}) {
  BOUNCE.on = false
  BOUNCE.amount.value = 0
  if (!baked?.tint || amount <= 0 || baked.voxel > 2.4 || !SHADE.map.value) return null
  if (!gl.extensions.has("EXT_color_buffer_float") && !gl.extensions.has("EXT_color_buffer_half_float")) return null
  const [w, h, d] = baked.wide
  const points = baked.wide.map((side) => side / 2)
  const cell = baked.voxel * 2
  const options = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping }
  const lit = new THREE.WebGL3DRenderTarget(w, h, d, { ...options, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true })
  const light = new THREE.WebGL3DRenderTarget(...points, { ...options, minFilter: THREE.LinearFilter, generateMipmaps: false })
  // Four values a point, so four textures drawn at once.
  light.textures = [light.texture, ...[1, 2, 3].map(() => {
    const texture = new THREE.Data3DTexture(null, ...points)
    Object.assign(texture, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false, isRenderTargetTexture: true })
    return texture
  })]
  const tint = grid(baked.tint, baked.wide, THREE.NearestFilter)
  const glowing = grid(baked.glowing || new Uint8Array(4), baked.glowing ? baked.wide : [1, 1, 1], THREE.NearestFilter)

  const min = new THREE.Vector3().fromArray(baked.min)
  const inv = new THREE.Vector3(1 / (w * cell), 1 / (h * cell), 1 / (d * cell))
  const seat = { uMin: { value: min }, uInv: { value: inv }, uCell: { value: cell }, uLayer: { value: 0 } }
  const full = { uFull: SHADE.map, uFullMin: SHADE.min, uFullInv: SHADE.inv }
  const shader = (fragmentShader, uniforms) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false })
  const lamp = { at: Array.from({ length: LAMPS }, () => new THREE.Vector4()), colour: Array.from({ length: LAMPS }, () => new THREE.Vector4()), aim: Array.from({ length: LAMPS }, () => new THREE.Vector4()) }
  lamps.slice(0, LAMPS).forEach((one, index) => {
    const colour = new THREE.Color(one.color).multiplyScalar(one.power)
    const [outer, inner] = coneOf(one)
    lamp.at[index].set(one.at[0], one.at[1], one.at[2], one.reach || 0)
    lamp.colour[index].set(colour.r, colour.g, colour.b, inner)
    lamp.aim[index].set(...(one.aim ? new THREE.Vector3(...one.aim).normalize().toArray() : [0, 0, 0]), outer)
  })
  const lightUp = shader(LIGHT, {
    ...seat, ...full,
    uTint: { value: tint }, uGlowing: { value: glowing }, uVoxel: { value: baked.voxel }, uGlow: glow, uAgain: { value: 0 },
    uLight0: { value: light.textures[0] }, uLight1: { value: light.textures[1] }, uLight2: { value: light.textures[2] }, uLight3: { value: light.textures[3] },
    uSunWay: BOUNCE.sun, uSunColour: BOUNCE.sunColour, uLampAt: { value: lamp.at }, uLampColour: { value: lamp.colour }, uLampAim: { value: lamp.aim }, uLamps: { value: Math.min(LAMPS, lamps.length) },
  })
  const gather = shader(gatherShader(), {
    ...seat, ...full, uLit: { value: lit.texture },
    uSkyHigh: BOUNCE.high, uSkyLow: BOUNCE.low, uSkyGround: BOUNCE.ground, uSunWay: BOUNCE.sun, uSunColour: BOUNCE.sunColour, ...panelUniforms(),
  })
  const geometry = new THREE.PlaneGeometry(2, 2)
  const sheet = new THREE.Mesh(geometry, lightUp)
  sheet.frustumCulled = false
  const pass = new THREE.Scene().add(sheet)
  const camera = new THREE.Camera()
  drawOnce(gl, new THREE.Group().add(new THREE.Mesh(geometry, lightUp), new THREE.Mesh(geometry, gather)))

  BOUNCE.on = true
  BOUNCE.sharp = sharp
  BOUNCE.amount.value = Math.min(1, amount)
  BOUNCE.gain.value = Math.max(1, amount)
  BOUNCE.lit.value = lit.texture
  BOUNCE.light.forEach((uniform, index) => (uniform.value = light.textures[index]))
  BOUNCE.min.value.copy(min)
  BOUNCE.inv.value.copy(inv)
  BOUNCE.cell.value = cell

  let rounds = 3 // times round still to do: light that has come off three things and more
  let done = 0 // times round there have been
  let layer = 0 // of the cells, then of the grid
  let was = null
  const all = d + points[2]
  return {
    all,
    // The light as it is now; when it is no longer what was last worked out, it is due again. Where the
    // view cuts it is worked out from the dark, with nothing left in it of the light there was before.
    changed(sign, cut) {
      if (was && !BOUNCE.due && sign.every((value, index) => Math.abs(value - was[index]) < 0.012 * Math.max(0.2, Math.abs(was[index])))) return
      was = sign.slice()
      BOUNCE.due = false
      rounds = cut ? 3 : Math.max(rounds, 2)
      if (cut) done = layer = 0
    },
    // Does this many layers of it, if any are due. Says whether any were.
    work(layers) {
      if (!rounds) return false
      const before = gl.getRenderTarget()
      const clear = gl.autoClear
      const shadows = gl.shadowMap.needsUpdate
      gl.autoClear = false
      gl.shadowMap.needsUpdate = false
      for (let count = 0; count < layers && rounds; count++) {
        const lighting = layer < d
        sheet.material = lighting ? lightUp : gather
        const at = lighting ? layer : layer - d
        lightUp.uniforms.uAgain.value = done ? 1 : 0
        seat.uLayer.value = at
        lit.texture.mipmapsAutoUpdate = at === d - 1
        gl.setRenderTarget(lighting ? lit : light, at)
        gl.render(pass, camera)
        layer += 1
        if (layer >= all) {
          layer = 0
          done += 1
          rounds -= 1
        }
      }
      gl.setRenderTarget(before)
      gl.autoClear = clear
      gl.shadowMap.needsUpdate = shadows
      return true
    },
    dispose() {
      BOUNCE.on = false
      BOUNCE.amount.value = 0
      for (const thing of [lit, light, tint, glowing, lightUp, gather, geometry]) thing.dispose()
    },
  }
}
