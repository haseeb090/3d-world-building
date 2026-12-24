// The harbour's water: one sheet that stands wherever the tide has got to. (The engine's own
// WATER is cut to the ground at one height, and its MIRROR hangs at one, so neither can rise.)
//   ripples   how the face of the water leans at every place, drawn once a picture into a square
//             that repeats (SPAN metres): waves of every length at the pace waves of that length go.
//             Far off they are finer than a pixel; what is lost of them is kept as roughness.
//   above     the world as it is seen in the water, at the height the water has now. Each ripple
//             looks along its own way into it, so a mast bends as masts do and is never torn.
//   below     the world as it would be without the water: what is seen through it, with how deep it
//             lies, so that the water is clear over a stone and closes green over the deep.
// The lighter picture has the one above alone, smaller, and knows its depth from the ground; where
// that is too much for a machine as well (`off`) the water gives back the sky.
import * as THREE from "three"
import { SKY_GLSL, bounceUniforms } from "./bounce"
import { seeded } from "./build"
import { MIRROR } from "./mirror"
import { SECONDS } from "./style"
import { lines } from "./terrain"

const SPAN = 12
const TAU = Math.PI * 2
const n = (value) => Number(value).toFixed(5)

const WIDER = [1.1, 1.3] // how much more than the view both pictures take in: ripples look past its edge

// ---------------------------------------------------------------- the ripples
const random = seeded(20261223)
const WAVES = Array.from({ length: 36 }, (_, index) => {
  const long = 0.46 * 12 ** ((index + random()) / 36) // metres from crest to crest
  const turn = 0.8 + (random() + random() + random() - 1.5) * 1.5 // in from the sea, and glancing about
  const [x, z] = [Math.cos(turn), Math.sin(turn)].map((way) => (Math.round((way * SPAN) / long) * TAU) / SPAN)
  const far = Math.hypot(x, z)
  return { x, z, far, lean: 0.6 + 0.8 * random(), pace: Math.sqrt(9.81 * far), from: random() * TAU }
}).filter(({ far }) => far > 0)
const whole = Math.sqrt(WAVES.reduce((sum, { lean }) => sum + lean * lean, 0) / 4)

const RIPPLES = /* glsl */ `
precision highp float;
uniform float uSeconds;
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 at = vUv * ${n(SPAN)}, lean = vec2(0.0);
  ${WAVES.map(({ x, z, far, lean, pace, from }) => `lean += vec2(${n((x / far) * (lean / whole))}, ${n((z / far) * (lean / whole))}) * cos(dot(at, vec2(${n(x)}, ${n(z)})) - uSeconds * ${n(pace)} + ${n(from)});`).join("\n  ")}
  outColor = vec4(lean, lean * lean);
}
`

// ---------------------------------------------------------------- the sheet
// The swell from the open sea, that dies away behind the breakwater: [metres long, high, its way].
const SWELL = [[23, 0.2, 0.62], [15.5, 0.13, 1.05], [9.4, 0.07, 0.3], [6.1, 0.035, 1.4]].map(([long, high, turn], index) => {
  const far = TAU / long
  return { x: Math.cos(turn) * far, z: Math.sin(turn) * far, high, pace: Math.sqrt(9.81 * far), from: index * 1.9 }
})
const SWELL_GLSL = /* glsl */ `
  // How high the swell stands here, and how it leans.
  vec3 seaSwell(vec2 at) {
    vec3 sum = vec3(0.0);
    float turn;
    ${SWELL.map(({ x, z, high, pace, from }) => `turn = dot(at, vec2(${n(x)}, ${n(z)})) - uSeconds * ${n(pace)} + ${n(from)}; sum += vec3(sin(turn), cos(turn) * vec2(${n(x)}, ${n(z)})) * ${n(high)};`).join("\n    ")}
    return sum;
  }
`
// The same on the processor, for what floats on it.
export const swellAt = (x, z, seconds, open) => open * SWELL.reduce((sum, wave) => sum + Math.sin(x * wave.x + z * wave.z - seconds * wave.pace + wave.from) * wave.high, 0)

const HEAD = /* glsl */ `
  uniform float uSeconds;
  uniform sampler2D uSlopes;
  uniform sampler2D uAbove;
  uniform highp sampler2D uAboveDepth;
  uniform mat4 uAboveMatrix;
  uniform sampler2D uBelow;
  uniform highp sampler2D uBelowDepth;
  uniform mat4 uBelowMatrix;
  uniform mat4 uBelowBack;
  uniform vec4 uSea; // 1 when the two pictures are there, px high the one above, one pixel of the canvas
  uniform vec3 uTake; // what a metre of water takes of each colour
  uniform vec3 uDeep; // and what the water gives back of its own
  varying vec3 vSeaAt;
  varying vec2 vSeaSet; // how open to the sea it is here, and how high the ground lies
  ${SKY_GLSL}
  ${SWELL_GLSL}
  vec3 seaBed(vec2 uv) {
    // (Placed where that depth was drawn, or a flat step under the water comes out in stripes.)
    vec2 fine = vec2(textureSize(uBelowDepth, 0));
    uv = (floor(uv * fine) + 0.5) / fine;
    float far = textureLod(uBelowDepth, uv, 0.0).r;
    if (far > 0.99999) return vec3(0.0, -60.0, 0.0);
    vec4 p = uBelowBack * vec4(vec3(uv, far) * 2.0 - 1.0, 1.0);
    return p.xyz / p.w;
  }
  // Along the way a ripple looks, step by longer step, to the first thing that stands there.
  vec3 seaAbove(vec3 at, vec3 way, float spread, float far, float face, vec3 sky) {
    vec4 from = uAboveMatrix * vec4(at, 1.0), to = uAboveMatrix * vec4(way, 0.0), q;
    vec3 c;
    float along = 0.2, last = 0.0;
    bool met = false;
    for (int i = 0; i < 13; i++) {
      q = from + to * along; c = q.xyz / q.w;
      if (textureLod(uAboveDepth, c.xy, 0.0).r < c.z) { met = true; break; }
      last = along; along *= 1.8; // (longer strides pass through a tower)
    }
    if (met) for (int i = 0; i < 5; i++) {
      float half2 = 0.5 * (last + along);
      q = from + to * half2; c = q.xyz / q.w;
      if (textureLod(uAboveDepth, c.xy, 0.0).r < c.z) along = half2; else last = half2;
    }
    q = from + to * along;
    vec2 uv = q.xy / q.w;
    // The ripples too fine to be drawn smear it, upright.
    float wide = 2.2 * sqrt(spread) * along / (along + far);
    // (Upright over still water far off; looked down on, as much to the side.)
    float lod = clamp(log2(max(1.0, wide * uSea.y * max(0.5, 1.5 * face))), 0.0, 6.0);
    vec3 sum = vec3(0.0);
    float weigh = 0.0;
    for (int i = -3; i <= 3; i++) {
      float k = exp(-float(i * i) * 0.24);
      sum += k * textureLod(uAbove, clamp(uv + vec2(0.0, float(i) * wide * 0.5), 0.002, 0.998), lod).rgb;
      weigh += k;
    }
    vec2 edge = smoothstep(0.0, 0.05, min(uv, 1.0 - uv));
    return mix(sky, sum / weigh, edge.x * edge.y);
  }
  // Sunlight drawn together by the ripples over a place on the ground.
  float seaNet(vec2 at, float deep) {
    const float e = 0.035;
    vec2 a = texture2D(uSlopes, (at + vec2(e, 0.0)) / 5.2).xy - texture2D(uSlopes, (at - vec2(e, 0.0)) / 5.2).xy;
    vec2 b = texture2D(uSlopes, (at + vec2(0.0, e)) / 5.2).xy - texture2D(uSlopes, (at - vec2(0.0, e)) / 5.2).xy;
    float by = min(deep, 1.6) * 0.03 / (2.0 * e);
    float drawn = (1.0 + a.x * by) * (1.0 + b.y * by) - a.y * b.x * by * by;
    return 1.0 / max(abs(drawn), 0.4);
  }
`
const NORMAL = /* glsl */ `
  float seaFar = length(vViewPosition);
  vec2 seaXZ = vSeaAt.xz;
  // The wind comes down on it in patches: ruffled here, and there like glass.
  float seaGust = 0.5 + 0.5 * sin(seaXZ.x * 0.13 + 1.7 * sin(seaXZ.y * 0.071 + uSeconds * 0.05)) * sin(seaXZ.y * 0.1 + 1.4 * sin(seaXZ.x * 0.055 - uSeconds * 0.04));
  float seaOpen = vSeaSet.x;
  const mat2 seaTurn = mat2(0.8, 0.6, -0.6, 0.8);
  vec4 seaOne = texture2D(uSlopes, seaXZ / 12.0), seaTwo = texture2D(uSlopes, (seaTurn * seaXZ) / 4.3 + 0.31);
  float seaBroad = mix(0.013 + 0.018 * seaGust, 0.1, seaOpen), seaFine = mix(0.003 + 0.02 * seaGust, 0.07, seaOpen);
  // Far off, where the swell is finer than the picture, it is roughness too.
  float seaNear = exp(-seaFar * seaFar / 48000.0);
  vec2 seaSlope = seaOne.xy * seaBroad + (seaTwo.xy * seaTurn) * seaFine + seaSwell(seaXZ).yz * mix(0.16, 1.0, seaOpen) * seaNear;
  // (Over a shallow bottom the ripples lie down.)
  seaSlope *= mix(0.3, 1.0, smoothstep(0.0, 0.7, vSeaAt.y - vSeaSet.y));
  float seaSpread = 0.00002 + 0.5 * (max(0.0, seaOne.z + seaOne.w - dot(seaOne.xy, seaOne.xy)) * seaBroad * seaBroad + max(0.0, seaTwo.z + seaTwo.w - dot(seaTwo.xy, seaTwo.xy)) * seaFine * seaFine) + 0.004 * (1.0 - seaNear) * seaOpen;
  vec3 seaUp = normalize(vec3(-seaSlope.x, 1.0, -seaSlope.y));
  normal = normalize((viewMatrix * vec4(seaUp, 0.0)).xyz);
  roughnessFactor = clamp(pow(2.0 * seaSpread + 0.0006, 0.25), 0.12, 0.6);
`
const LIGHT = /* glsl */ `
  vec3 seaEye = normalize(cameraPosition - vSeaAt);
  float seaFace = clamp(dot(seaUp, seaEye) + sqrt(seaSpread) * 0.6, 0.0, 1.0);
  float seaGive = 0.02 + 0.98 * pow(1.0 - seaFace, 5.0);
  vec3 seaWay = reflect(-seaEye, seaUp);
  seaWay = normalize(vec3(seaWay.x, max(abs(seaWay.y), 0.012), seaWay.z));
  vec3 seaSeen = journeySky(seaWay, 0.05);
  if (uSea.x > 0.5) seaSeen = seaAbove(vSeaAt, seaWay, seaSpread, seaFar, seaFace, seaSeen);
  // What falls on it: the sun, where nothing stands in its way, and the sky.
  vec3 seaLit = reflectedLight.directDiffuse + irradiance * RECIPROCAL_PI;
  float seaDepth = max(vSeaAt.y - vSeaSet.y, 0.0), seaPath = seaDepth * 1.3;
  vec3 seaBody;
  #ifndef SEA_LITE
  if (uSea.x > 0.5) {
    vec2 here = 0.5 + (gl_FragCoord.xy * uSea.zw - 0.5) * vec2(${n(1 / WIDER[0])}, ${n(1 / WIDER[1])});
    vec3 bed = seaBed(here);
    seaDepth = max(vSeaAt.y - bed.y, 0.0);
    vec3 down = refract(-seaEye, seaUp, 0.75);
    vec4 q = uBelowMatrix * vec4(vSeaAt + down * (min(seaDepth, 3.4) / max(-down.y, 0.3)), 1.0);
    vec2 off = q.xy / q.w - here, room = min(here, 1.0 - here);
    // It never looks past the edge of the picture: there the water closes over what is not known.
    float known = min(1.0, min(room.x / max(abs(off.x), 1e-5), room.y / max(abs(off.y), 1e-5)));
    off *= known;
    vec3 bent = seaBed(here + off);
    if (bent.y > vSeaAt.y) { off = vec2(0.0); bent = bed; }
    float deep = max(vSeaAt.y - bent.y, 0.0);
    seaPath = deep / max(-down.y, 0.3);
    // (No sea is quite clear: the deeper a thing lies, the softer and the fainter it is seen.)
    vec3 under = textureLod(uBelow, here + off, clamp(deep * 1.2 - 0.8, 0.0, 4.5)).rgb * exp(-0.2 * max(deep - 0.8, 0.0));
    float net = seaNet(bent.xz - uSunWay.xz / max(uSunWay.y, 0.2) * deep * 0.7, deep);
    under *= mix(1.0, 0.62 + 0.38 * net, smoothstep(0.0, 0.3, deep) * exp(-deep * 0.5) * exp(-seaFar * 0.02));
    under = mix(uDeep * seaLit, under, smoothstep(0.35, 1.0, known));
    seaBody = under * exp(-uTake * (seaPath + deep * 0.7)) + uDeep * seaLit * (1.0 - exp(-0.55 * seaPath));
  } else
  #endif
  {
    // (With what a bottom of shingle would send back through it.)
    seaBody = uDeep * seaLit * (1.0 - exp(-0.55 * seaPath)) + 0.26 * seaLit * exp(-uTake * (seaPath + seaDepth * 0.7) - 0.2 * max(seaDepth - 0.8, 0.0));
    diffuseColor.a = mix(1.0 - exp(-0.5 * seaPath), 1.0, seaGive);
  }
  // The lip of the water, where it stands against a stone or a hull.
  float seaLip = 1.0 - smoothstep(0.0, 0.05 + 0.5 * seaOpen, seaDepth);
  float seaFoam = seaLip * mix(0.16, 0.9, seaOpen) * smoothstep(-0.6, 1.2, seaOne.x + seaTwo.y);
  // (The sun on it is many small lights and not one great one: never brighter than a picture holds.)
  vec3 seaSun = reflectedLight.directSpecular;
  outgoingLight = mix(seaBody, seaSeen, seaGive) + seaSun / (1.0 + 0.6 * max(seaSun.r, max(seaSun.g, seaSun.b)));
  outgoingLight = mix(outgoingLight, seaLit * 0.85, clamp(seaFoam, 0.0, 0.9));
`

const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)

// `open(x, z)` says how open to the sea a place is (0 behind the breakwater, 1 outside), `bed(x, z)`
// how high the ground lies; `sheet` where its lines run. Gives back the mesh, `rise(level)` for every
// picture, and `picture`, which draws what the water sees (Picture.js calls it as its `mirror`).
export function createSea({ gl, lite, open, bed, sheet, take, deep }) {
  // ---- the ripples
  const size = lite ? 256 : 512
  const slopes = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter })
  slopes.texture.anisotropy = lite ? 4 : 16
  const ripples = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: "in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: RIPPLES, uniforms: { uSeconds: SECONDS }, depthTest: false, depthWrite: false })
  const square = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ripples)
  square.frustumCulled = false
  const flat = new THREE.Scene().add(square)
  const plain = new THREE.Camera()

  // ---- the sheet
  const [xs, zs] = [lines(sheet.x), lines(sheet.z)]
  const [points, sets, corners] = [[], [], []]
  for (const z of zs) for (const x of xs) {
    points.push(x, 0, z)
    sets.push(open(x, z), bed(x, z))
  }
  for (let row = 0; row < zs.length - 1; row++) for (let column = 0; column < xs.length - 1; column++) {
    const at = row * xs.length + column
    corners.push(at, at + xs.length, at + 1, at + 1, at + xs.length, at + xs.length + 1)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(points.map((_, index) => (index % 3 === 1 ? 1 : 0)), 3))
  geometry.setAttribute("aSea", new THREE.Float32BufferAttribute(sets, 2))
  geometry.setIndex(corners)

  const { uSkyHigh, uSkyLow, uSkyGround, uSunWay, uSunColour } = bounceUniforms()
  const uniforms = {
    uSeconds: SECONDS, uSkyHigh, uSkyLow, uSkyGround, uSunWay, uSunColour,
    uSlopes: { value: slopes.texture },
    uAbove: { value: null }, uAboveDepth: { value: null }, uAboveMatrix: { value: new THREE.Matrix4() },
    uBelow: { value: null }, uBelowDepth: { value: null }, uBelowMatrix: { value: new THREE.Matrix4() }, uBelowBack: { value: new THREE.Matrix4() },
    uSea: { value: new THREE.Vector4(0, 540, 1, 1) },
    uTake: { value: new THREE.Vector3(...take) }, uDeep: { value: new THREE.Color(deep) },
  }
  const material = new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: 0, roughness: 0.2, transparent: lite })
  if (lite) material.defines = { ...material.defines, SEA_LITE: "" }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n  attribute vec2 aSea;\n  uniform float uSeconds;\n  varying vec3 vSeaAt;\n  varying vec2 vSeaSet;\n${SWELL_GLSL}`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed.y += seaSwell(position.xz).x * aSea.x;\n  vSeaSet = aSea;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n  vSeaAt = (modelMatrix * vec4(transformed, 1.0)).xyz;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${HEAD}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${NORMAL}`)
      // (Ripples break the edge of a shadow: by about a hand, of a map 120 m wide.)
      .replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin.replace("vDirectionalShadowCoord[ i ] )", "vDirectionalShadowCoord[ i ] + vec4( seaSlope.x * 0.05, 0.0, 0.0, 0.0 ) )"))
      .replace("#include <opaque_fragment>", `${LIGHT}\n  #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => `harbour-sea-${lite}`
  const mesh = new THREE.Mesh(geometry, material)
  mesh.receiveShadow = true
  mesh.frustumCulled = false

  // ---- what it sees
  const eye = new THREE.PerspectiveCamera()
  const diver = new THREE.PerspectiveCamera()
  const [turn, at, to, up, plane, clip, corner] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Plane(), new THREE.Vector4(), new THREE.Vector4()]
  let [above, below, sky] = [null, null, null]
  const target = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: lite ? 0 : 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthTexture: new THREE.DepthTexture(w, h) })
  const wider = ({ projectionMatrix: { elements } }) => {
    elements[0] /= WIDER[0]
    elements[5] /= WIDER[1]
    return elements
  }
  const drop = () => [above, below].forEach((one) => (one?.depthTexture.dispose(), one?.dispose()))

  // What the one or the other picture need not draw: things hidden from it, and geometries (`cut`) of
  // which it needs only the first so many points.
  let dry = { above: [], below: [], cut: { above: [], below: [] } }
  const without = (way, draw) => {
    const hidden = dry[way].filter((thing) => thing.visible)
    hidden.forEach((thing) => (thing.visible = false))
    dry.cut[way].forEach(([geometry, count]) => geometry.setDrawRange(0, count))
    draw()
    dry.cut[way].forEach(([geometry]) => geometry.setDrawRange(0, Infinity))
    hidden.forEach((thing) => (thing.visible = true))
  }

  const picture = {
    draw(renderer, scene, camera, width, height, off = false) {
      uniforms.uSea.value.set(off ? 0 : 1, uniforms.uSea.value.y, 1 / width, 1 / height)
      if (off) return
      const [w, h] = [width, height].map((side) => Math.max(16, Math.round(side * (lite ? 0.5 : 0.7))))
      if (above?.width !== w || above?.height !== h) {
        drop()
        ;[above, below] = [target(w, h), lite ? null : target(w, h)]
        uniforms.uAbove.value = above.texture
        uniforms.uAboveDepth.value = above.depthTexture
        uniforms.uBelow.value = below?.texture ?? null
        uniforms.uBelowDepth.value = below?.depthTexture ?? null
        uniforms.uSea.value.y = h
      }
      const y = mesh.position.y
      mesh.visible = false
      // The eye as far under the water as the camera is over it, looking up as it looks down.
      turn.extractRotation(camera.matrixWorld)
      at.copy(camera.position)
      to.set(0, 0, -1).applyMatrix4(turn).add(at)
      up.set(0, 1, 0).applyMatrix4(turn)
      at.y = 2 * y - at.y
      to.y = 2 * y - to.y
      up.y = -up.y
      eye.position.copy(at)
      eye.up.copy(up)
      eye.lookAt(to)
      eye.near = camera.near
      eye.far = camera.far
      eye.updateMatrixWorld()
      eye.projectionMatrix.copy(camera.projectionMatrix)
      const p = wider(eye)
      // What is under the water is cut away (Lengyel's oblique near plane), but for the few
      // centimetres a ripple may look past the edge of a hull.
      plane.setFromNormalAndCoplanarPoint(up.set(0, 1, 0), to.set(0, y - 0.07, 0)).applyMatrix4(eye.matrixWorldInverse)
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
      corner.set((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14])
      clip.multiplyScalar(2 / clip.dot(corner))
      p[2] = clip.x
      p[6] = clip.y
      p[10] = clip.z + 1
      p[14] = clip.w
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
      uniforms.uAboveMatrix.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).premultiply(BIAS)
      renderer.setRenderTarget(above)
      MIRROR.drawing = true
      without("above", () => renderer.render(scene, eye))
      MIRROR.drawing = false
      if (lite) {
        renderer.setRenderTarget(null)
        mesh.visible = true
        return
      }

      // And straight down through it, as far as anything can be seen in water, without the sky.
      sky ??= scene.children.find((thing) => thing.renderOrder === 1000)
      if (sky) sky.visible = false
      diver.copy(camera, false)
      diver.far = 140
      diver.updateProjectionMatrix()
      wider(diver)
      diver.updateMatrixWorld()
      diver.projectionMatrixInverse.copy(diver.projectionMatrix).invert()
      uniforms.uBelowMatrix.value.multiplyMatrices(diver.projectionMatrix, diver.matrixWorldInverse)
      uniforms.uBelowBack.value.copy(uniforms.uBelowMatrix.value).invert()
      uniforms.uBelowMatrix.value.premultiply(BIAS)
      renderer.setRenderTarget(below)
      without("below", () => renderer.render(scene, diver))
      renderer.setRenderTarget(null)
      if (sky) sky.visible = true
      mesh.visible = true
    },
  }

  return {
    mesh,
    picture,
    flat, // for the stage to build ahead
    leave: (list) => (dry = list),
    rise(level) {
      mesh.position.y = level
      const before = gl.getRenderTarget()
      gl.setRenderTarget(slopes)
      gl.render(flat, plain)
      gl.setRenderTarget(before)
    },
    dispose() {
      drop()
      slopes.dispose()
      ripples.dispose()
      square.geometry.dispose()
      geometry.dispose()
      material.dispose()
    },
  }
}
