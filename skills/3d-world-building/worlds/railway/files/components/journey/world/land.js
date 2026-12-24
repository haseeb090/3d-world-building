// What the mountains are painted with. The mesh knows the lie of the land to some thirty metres; the
// ribs and gullies finer than that are worked out once on the graphics card into one picture of the
// whole country seen from above, with where the sun reaches and how open each place is to the sky.
// The material reads that picture, and from how a place lies it says what is there: rock in its
// beds, scree under it, meadow, the floor of the wood and the wood itself far off, and snow where
// snow would lie.
import * as THREE from "three"
import { BORE } from "./portal"
import { drawOnce } from "./once"
import { LAND, height } from "./relief"
import { inWorld } from "./style"
import { usedSurfaces } from "./surface"
import { SURFACE_MAP } from "./surfaces"

const NET = 321 // heights a side handed to the card

const BAKE = /* glsl */ `
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 outColor;
uniform highp sampler2D uHeights;
uniform vec3 uSun;
uniform float uWide;
#define TAU 6.2831853
float at(ivec2 cell) { return texelFetch(uHeights, clamp(cell, ivec2(0), ivec2(${NET - 1})), 0).r; }
vec4 weights(float u) { float v = 1.0 - u; return vec4(v * v * v, 3.0 * u * u * u - 6.0 * u * u + 4.0, 3.0 * v * v * v - 6.0 * v * v + 4.0, u * u * u) / 6.0; }
float row(ivec2 i, vec4 w) { return dot(w, vec4(at(i + ivec2(-1, 0)), at(i), at(i + ivec2(1, 0)), at(i + ivec2(2, 0)))); }
float ground(vec2 p) {
  vec2 q = p * ${(NET - 1).toFixed(1)}, f = fract(q);
  ivec2 i = ivec2(floor(q));
  vec4 w = weights(f.x), v = weights(f.y);
  return dot(v, vec4(row(i + ivec2(0, -1), w), row(i, w), row(i + ivec2(0, 1), w), row(i + ivec2(0, 2), w)));
}
vec2 hash(ivec2 cell) {
  uvec2 v = uvec2(cell + 7000);
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  return vec2(v) / 4294967295.0;
}
// Ribs that run straight down the slope (\`side\` points along it): how high, and which way they lean.
vec3 ribs(vec2 p, vec2 side) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  vec3 sum = vec3(0.0);
  float weigh = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 own = hash(i + ivec2(x, y));
    vec2 off = f - vec2(x, y) - 0.15 - 0.7 * own;
    float w = max(0.0, 1.0 - dot(off, off) / 2.1);
    w *= w * w;
    float turn = dot(off, side) * TAU + own.x * 2.0;
    // Flat flanks meeting in an edge, not a wave: rock breaks so.
    float lean = sin(turn);
    sum += w * vec3(1.0 - 2.0 * abs(asin(clamp(cos(turn), -1.0, 1.0))) / 1.5708, side * lean / sqrt(lean * lean + 0.12));
    weigh += w;
  }
  return sum / max(weigh, 0.0001);
}
void main() {
  float step1 = 14.0 / uWide;
  float here = ground(vUv);
  vec2 lie = vec2(ground(vUv + vec2(step1, 0)) - ground(vUv - vec2(step1, 0)), ground(vUv + vec2(0, step1)) - ground(vUv - vec2(0, step1))) / 28.0;
  vec2 metres = vUv * uWide;
  vec2 lean = lie, tip = vec2(0.0);
  float high = 0.0, share = 1.0, size = 130.0;
  for (int octave = 0; octave < 4; octave++) {
    float steep = length(lean);
    vec2 side = steep > 0.0001 ? vec2(-lean.y, lean.x) / steep * min(1.0, steep * 1.7) : vec2(0.0);
    vec3 rib = ribs(metres / size + float(octave) * 17.3, side);
    float much = smoothstep(0.12, 0.75, length(lie)) * share;
    high += rib.x * much;
    tip += rib.yz * much * 0.62;
    lean += rib.yz * much * 0.62;
    size *= 0.47;
    share *= 0.82;
  }
  // The sun, past everything between here and it, from a hundred metres out: nearer things throw
  // shadows of their own.
  float open = 1.0;
  float from = here + 6.0;
  for (int i = 0; i < 44; i++) {
    float far = 90.0 * pow(1.075, float(i)) + float(i) * 16.0;
    vec2 p = vUv + uSun.xz * far / uWide;
    if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) break;
    open = min(open, (from + uSun.y * far - ground(p)) / (far * 0.028) + 0.5);
  }
  // The sky: how much of it the land round about leaves.
  float sky = 0.0;
  for (int i = 0; i < 10; i++) {
    float turn = float(i) / 10.0 * TAU;
    vec2 way = vec2(cos(turn), sin(turn));
    float most = 0.0;
    for (int j = 0; j < 4; j++) {
      float far = 40.0 * pow(2.3, float(j));
      most = max(most, (ground(vUv + way * far / uWide) - here) / far);
    }
    sky += 1.0 - most / sqrt(1.0 + most * most);
  }
  outColor = vec4(clamp(tip / 3.2 + 0.5, 0.0, 1.0), clamp(open, 0.0, 1.0), clamp(sky / 10.0 * 0.85 + high * 0.09, 0.0, 1.0));
}
`

// Draws that picture. `sun` is the way to it.
export function drawLand(gl, sun, size = 2048) {
  const heights = new Float32Array(NET * NET)
  const cell = LAND.wide / (NET - 1)
  for (let row = 0, index = 0; row < NET; row++) for (let column = 0; column < NET; column++, index++) heights[index] = height(LAND.x + column * cell, LAND.z + row * cell)
  const net = new THREE.DataTexture(heights, NET, NET, THREE.RedFormat, THREE.FloatType)
  net.needsUpdate = true
  const target = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()) })
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: "in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: BAKE,
    uniforms: { uHeights: { value: net }, uSun: { value: sun }, uWide: { value: LAND.wide } },
    depthTest: false,
    depthWrite: false,
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  mesh.frustumCulled = false
  drawOnce(gl, mesh, () => {
    gl.setRenderTarget(target)
    gl.render(mesh, new THREE.Camera())
  }, target).then(() => [mesh.geometry, material, net].forEach((thing) => thing.dispose()))
  return target
}

const layer = (name) => `${Math.max(0, usedSurfaces().indexOf(name))}.0`
const HEAD = /* glsl */ `
  uniform sampler2D uLand;
  uniform vec3 uLandBox;
  uniform vec4 uBore;
  uniform vec3 uLandSun;
  varying vec4 vLand;
  vec3 landTip;
  float landRough;
  vec4 landBaked;
  vec4 landRead(vec2 at, float layer) { return texture(uSurfaces, vec3(at, layer)); }
`
const COLOUR = () => /* glsl */ `
  vec3 landAt = cameraPosition + (vec4(-vViewPosition, 0.0) * viewMatrix).xyz;
  vec3 landUp = inverseTransformDirection(normalize(vNormal), viewMatrix);
  float landFar = length(vViewPosition);
  // Where the tunnel is driven there is no rock.
  vec2 bore = mat2(uBore.z, -uBore.w, uBore.w, uBore.z) * (landAt.xz - uBore.xy);
  if (bore.x < 3.0 && bore.x > -60.0 && abs(bore.y) < ${(BORE.half + 0.35).toFixed(2)} && landAt.y > -1.4 && landAt.y < ${BORE.spring.toFixed(2)} + sqrt(max(0.0, ${((BORE.half + 0.35) ** 2).toFixed(3)} - bore.y * bore.y))) discard;
  landBaked = texture(uLand, (landAt.xz - uLandBox.xy) / uLandBox.z);
  vec2 landRibs = (landBaked.xy - 0.5) * 3.2 * smoothstep(40.0, 260.0, landFar);
  // The rock, seen from the two sides it faces most, at three sizes: what lies in a hand's reach, a
  // cliff, a mountainside.
  vec3 landWay = abs(landUp);
  vec2 landSides = landWay.xz + 0.001;
  landSides = pow(landSides, vec2(3.0));
  landSides /= landSides.x + landSides.y;
  vec4 rockA = mix(landRead(landAt.xy / 6.4, ${layer("rock")}), landRead(landAt.zy / 6.4, ${layer("rock")}), landSides.x);
  // (From afar the smallest would repeat like a weave: only its mean is left there.)
  rockA = mix(rockA, textureLod(uSurfaces, vec3(0.5, 0.5, ${layer("rock")}), 12.0), smoothstep(200.0, 600.0, landFar));
  vec4 rockB = mix(landRead(landAt.xy / 47.0 + 0.3, ${layer("crag")}), landRead(landAt.zy / 47.0 + 0.6, ${layer("crag")}), landSides.x);
  vec4 rockC = mix(landRead(landAt.xy / 390.0 + 0.1, ${layer("crag")}), landRead(landAt.zy / 390.0 + 0.7, ${layer("crag")}), landSides.x);
  float afar = smoothstep(500.0, 2200.0, landFar);
  vec2 rockTip = (rockA.xy - 0.5) * 1.0 + (rockB.xy - 0.5) * 1.5 * (1.0 - 0.6 * afar) * (0.4 + 0.6 * smoothstep(30.0, 110.0, landFar)) + (rockC.xy - 0.5) * 0.9 * smoothstep(300.0, 1500.0, landFar) * (1.0 - 0.5 * afar);
  // Along the wall and up it, as a lean in the world.
  vec3 rockLean = vec3(rockTip.x * (1.0 - landSides.x), rockTip.y, rockTip.x * landSides.x);
  vec3 landFine = normalize(landUp + vec3(-landRibs.x, 0.0, -landRibs.y) * landUp.y + rockLean * 0.8);
  float rockTone = 0.42 * rockA.z + 0.36 * rockB.z + 0.3 * rockC.z;

  float broad = landRead(landAt.xz / 610.0, ${layer("crag")}).z;
  float patchy = landRead(landAt.xz / 83.0 + 0.4, ${layer("crag")}).z;
  float beds = landRead(vec2(0.31 + landAt.x / 2600.0, (landAt.y + 0.11 * landAt.x + 0.06 * landAt.z) / 150.0), ${layer("crag")}).z;
  vec3 rock = mix(vec3(0.115, 0.126, 0.146), vec3(0.345, 0.343, 0.332), clamp(rockTone * 1.75 - 0.42 + 0.6 * (beds - 0.5), 0.0, 1.0));
  // Rust and lichen, in patches and down the runs of water.
  rock = mix(rock, rock * vec3(1.16, 0.98, 0.72), smoothstep(0.42, 0.72, 0.6 * patchy + 0.4 * rockB.z) * 0.75);
  // Black runs of water, as on every limestone wall, and the dark of the clefts.
  float rockAlong = mix(landAt.x, landAt.z, landSides.x);
  float ink = smoothstep(0.52, 0.72, landRead(vec2(rockAlong / 58.0, landAt.y / 760.0 + 0.2), ${layer("turf")}).z + 0.3 * (rockB.z - 0.5)) * smoothstep(0.35, 0.8, 1.0 - landUp.y);
  rock *= mix(vec3(1.0), vec3(0.5, 0.52, 0.56), ink * 0.8);
  rock *= 1.0 - vec3(0.66, 0.62, 0.56) * vLand.w;

  // On the banks beside the line what shows through the grass is earth.
  rock = mix(rock, mix(vec3(0.07, 0.052, 0.03), vec3(0.23, 0.165, 0.09), rockA.z), (1.0 - smoothstep(0.36, 0.52, 1.0 - landUp.y)) * (1.0 - smoothstep(110.0, 260.0, landFar)) * smoothstep(-14.0, -4.0, landAt.y));

  // Meadow: straw and olive after the summer, browner on the dry shoulders.
  // (From above, and on a bank from the side, or it would run down it in streaks.)
  vec4 turf = mix(landRead(landAt.xz / 2.6, ${layer("turf")}), mix(landRead(landAt.xy / 2.6, ${layer("turf")}), landRead(landAt.zy / 2.6, ${layer("turf")}), landSides.x), smoothstep(0.12, 0.3, 1.0 - landUp.y));
  vec4 turfWide = landRead(landAt.xz / 21.0, ${layer("turf")});
  vec3 meadow = mix(vec3(0.085, 0.105, 0.025), vec3(0.4, 0.27, 0.06), clamp(0.55 * broad + 0.5 * patchy + 0.5 * (turfWide.z - 0.5) + landAt.y / 1500.0, 0.0, 1.0));
  meadow *= 0.55 + 0.9 * turf.z;
  // The wood's floor, and far off the wood itself, crown by crown.
  vec4 crowns = landRead(landAt.xz / 104.0, ${layer("crowns")});
  float woods = vLand.x;
  float asWood = woods * smoothstep(240.0, 700.0, landFar);
  float gold = smoothstep(0.3, 0.7, vLand.y + (crowns.w - 0.5) * 0.55);
  vec3 floorHere = mix(meadow * 0.7, vec3(0.2, 0.115, 0.035) * (0.5 + turf.z), 0.75);
  vec3 crown = mix(mix(vec3(0.014, 0.032, 0.02), vec3(0.055, 0.1, 0.045), crowns.z), mix(vec3(0.13, 0.066, 0.01), vec3(0.64, 0.4, 0.06), crowns.z), gold);
  // Scree, where rock has come down and lies as steep as it will.
  vec4 stones = landRead(landAt.xz / 3.4, ${layer("crag")});
  vec3 scree = mix(vec3(0.22, 0.215, 0.21), vec3(0.47, 0.455, 0.43), stones.z * 0.7 + 0.3 * patchy);

  float steep = 1.0 - landUp.y, steepHere = 1.0 - landFine.y;
  float bare = smoothstep(0.2, 0.34, steep + 0.22 * (rockTone - 0.5) + 0.1 * (patchy - 0.5) + 0.12 * smoothstep(420.0, 760.0, landAt.y));
  float loose = smoothstep(0.42, 0.7, vLand.z + 0.4 * (patchy - 0.5)) * smoothstep(0.1, 0.2, steep) * (1.0 - smoothstep(0.26, 0.36, steep)) * smoothstep(60.0, 260.0, landAt.y);
  vec3 land = mix(meadow, floorHere, woods);
  land = mix(land, crown, asWood);
  land = mix(land, scree, max(loose, smoothstep(520.0, 700.0, landAt.y + 160.0 * (patchy - 0.5)) * 0.85));
  // Gravel along the river: grey, in two sizes that lie across one another, so that no pattern shows.
  vec4 shingle = landRead(landAt.xz / 1.9, ${layer("gravel")}), shingleWide = landRead(mat2(0.8, 0.6, -0.6, 0.8) * landAt.xz / 13.0, ${layer("turf")});
  vec3 gravel = mix(vec3(0.17, 0.185, 0.185), vec3(0.42, 0.435, 0.425), clamp(shingle.z * 0.75 + 0.7 * (shingleWide.z - 0.5) + 0.35 * (patchy - 0.5), 0.0, 1.0));
  land = mix(land, gravel, 1.0 - smoothstep(-64.0, -60.0, landAt.y + 3.0 * (patchy - 0.5)));
  // Grass has hold of every ledge a hand wide.
  float tuft = smoothstep(0.46, 0.66, landFine.y + 0.5 * (turf.z - 0.5) + 0.3 * (rockB.z - 0.5)) * (1.0 - smoothstep(300.0, 900.0, landFar)) * (1.0 - smoothstep(120.0, 260.0, landAt.y)) * smoothstep(-62.0, -50.0, landAt.y);
  land = mix(land, mix(rock, meadow * 1.15, tuft * 0.85), bare * (1.0 - asWood * 0.85));
  // Snow: from a height that wanders, down the hollows further than on the ribs, and never on a
  // face too steep to hold it.
  float lies = smoothstep(420.0, 860.0, landAt.y + 260.0 * (vLand.z - 0.35) + 200.0 * (broad - 0.5) - 520.0 * (landBaked.w - 0.62));
  float ragged = landRead(landAt.xz / 170.0 + landAt.y / 260.0, ${layer("turf")}).z - 0.5;
  float ribbed = 1.0 - normalize(vec3(landUp.x - landRibs.x * landUp.y, landUp.y, landUp.z - landRibs.y * landUp.y)).y;
  float holds = 1.0 - smoothstep(0.32, 0.5, ribbed - 0.22 * lies + 0.2 * ragged);
  float snow = smoothstep(0.4, 0.6, lies * holds + 0.2 * ragged * step(0.02, lies));
  land = mix(land, vec3(0.84, 0.88, 0.94), snow);
  diffuseColor.rgb = land;
  landRough = mix(0.95, 0.72, snow);
  float flatTo = max(asWood * 0.9, snow * 0.72);
  vec3 soft = vec3((turf.xy - 0.5) * 0.7 * (1.0 - snow), 0.0).xzy;
  soft.xz += (crowns.xy - 0.5) * 2.4 * asWood;
  landTip = mix(soft, rockLean, bare * (1.0 - snow) * (1.0 - asWood)) + vec3(-landRibs.x, 0.0, -landRibs.y) * (1.0 - 0.45 * asWood) * (1.0 - 0.25 * snow);
`

// The land's own material: the engine's (its light, its shade, its air), with the above put in.
export function createLand(picture, sun) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uLand: { value: picture }, uLandBox: { value: new THREE.Vector3(LAND.x, LAND.z, LAND.wide) }, uSurfaces: SURFACE_MAP, uLandSun: { value: sun }, uBore: { value: new THREE.Vector4(BORE.at[0], BORE.at[2], Math.cos(BORE.turn), -Math.sin(BORE.turn)) } })
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\n  attribute vec4 aLand;\n  varying vec4 vLand;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vLand = aLand;")
    const put = (from, to) => {
      if (!shader.fragmentShader.includes(from)) throw new Error(`land: no "${from}" in the engine's shader`)
      shader.fragmentShader = shader.fragmentShader.replace(from, to)
    }
    put("vec4 surfaceHere;", `vec4 surfaceHere;\n${HEAD}`)
    put("journeyLetThrough = journeyThrough;", `journeyLetThrough = 0.0;\n${COLOUR()}`)
    put("#include <metalnessmap_fragment>", "roughnessFactor = landRough;\n#include <metalnessmap_fragment>")
    put("vec3 journeyAt = cameraPosition", "normal = normalize(normal + (viewMatrix * vec4(landTip, 0.0)).xyz);\n  vec3 journeyAt = cameraPosition")
    put("#include <aomap_fragment>", "#include <aomap_fragment>\n  // What a rib or a crack turns to the sun is still in the shade of the wall it is on.\n  reflectedLight.directDiffuse *= landBaked.z * smoothstep(-0.06, 0.24, dot(landUp, uLandSun));\n  reflectedLight.indirectDiffuse *= 0.5 + 0.85 * landBaked.w;\n  // The wall in the shade has the wall in the sun over against it, and light comes back from there.\n  reflectedLight.indirectDiffuse *= 1.0 + vec3(1.25, 1.05, 0.75) * clamp(0.25 - landUp.x, 0.0, 1.0) * smoothstep(10.0, 45.0, landAt.x) * (1.0 - smoothstep(12.0, 70.0, landAt.y)) * (1.0 - smoothstep(250.0, 600.0, abs(landAt.z)));")
  }
  material.customProgramCacheKey = () => "land"
  return inWorld(material)
}
