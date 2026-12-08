"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js"
import { asset } from "../asset"
import { getRide, holdAsset } from "../store"
import { HAND_GLSL, handUniforms } from "./hand"
import { poseTrack } from "./pose"
import { finish, formShape, pictureShape, seeded } from "./shapes"

// Clouds of points that take shapes: a brand's word becomes a turning galaxy, the galaxy the
// product, the product a photograph made of its own dust. Each cloud is one draw call of points;
// every shape it takes is made once, as it loads, into a texture, and where each point is, is
// worked out on the GPU from the ride, so the CPU never moves a point. The world file lists them:
//
//   PARTICLES = [{
//     id: "swarm",                what a journey's `poses` call it
//     count: 40000,               points (half on a machine that cannot keep up). 20,000 reads
//                                 as a cloud, 60,000 as a surface; past 100,000, measure.
//     at: [x, y, z], turn, scale, where the cloud's middle stands, its turn about the vertical
//     look: "bead",               "bead": each point a small lit ball, solid, in the hour's light
//                                 (the default: reads as made of something); "glow":
//                                 light of its own, added together where points crowd (night
//                                 and space); "dust": soft and fine, lit by nothing (a haze that
//                                 takes shape)
//     size: 0.04,                 metres across a point
//     color: "#e9e4d8",           its colour where a shape has none of its own
//     shapes: [ ... ],            what it can be, in order: below
//     sweep: [1, 0, 0],           the way a change crosses the cloud: points further along it
//                                 go later, so a change runs across as a wave
//     stagger: 0.45,              how much of a change the wave takes (0: all go at once)
//     flight: 0.6,                how far points swing off the straight line on their way, as a
//                                 share of how far they travel: 0 goes straight, 1 swirls
//     drift: 0.012,               metres they stir by while the scene is moving (0: still)
//     shy: 0.06,                  they part round the pointer and scatter from a click
//                                 (world/hand.js): how far, for each metre from the eye
//     maxPx: 14,                  the most CSS pixels across a point is drawn; nearer, it fades
//   }]
//
// A shape is one of these, each with any of `at`, `turn`, `scale` (where it stands in the
// cloud), `color`, or `colors: [middle, rim]` for a form, and `round` (0 to 1: how much each
// point is shaded as a ball in the bead look; 1, but 0.3 for a photograph, which is already lit
// and reads as itself when its points are nearly flat):
//   { text: "NORTHWIND", width: 9, depth: 0.3, font: "700 200px serif" }
//                               a word, `width` metres across, its points `depth` deep. The font
//                               is the page's own unless given; it is loaded before it is used.
//   { image: "/brand/mark.svg", width: 4, depth: 0.2, keep: "alpha" }
//                               a logo or a picture: its pixels where it is not clear ("alpha"),
//                               light ("light") or dark ("dark"), in its own colours unless
//                               `color` is given
//   { photo: "/depth/lake.webp", depth: "/depth/lake-depth.png", width: 10, deep: 3 }
//                               a photograph as dust, every point a pixel of it in its own
//                               colour, set out by its depth map `deep` metres front to back
//   { model: "/models/bottle.glb" }   a model's surface, in its own paint
//   { geometry }                a built thing's surface (world/build.js), in its own paint
//   { form: "galaxy", radius: 6 }     a form worked out from numbers: sphere, scatter, galaxy,
//                               torus, ring, helix, wave, cube, grid (world/shapes.js says what
//                               each takes)
//
// The journey's `poses.<id>` move it along the ride (world/pose.js):
//   shape    which shape, by its place in `shapes`; between two numbers it is on its way (1.5
//            is half way from the second to the third). Ease it over a beat or more.
//   scatter  0 to 1: blown apart into a loose cloud, wherever it is
//   turn, at, scale   the whole cloud
//   show     0 to 1: how much it shows
//
// Nothing moves while nothing moves the scene: a cloud at rest is a still picture and costs
// nothing to keep. Reduced motion: points go straight between shapes and do not stir or shy.
const NONE = []
const WIDE = 512 // texels across the shape textures
const REST = { shape: 0, scatter: 0, show: 1, turn: 0, at: [0, 0, 0], scale: 1 }
const LOOKS = { bead: 0, glow: 1, dust: 2 }

const VERTEX = /* glsl */ `
uniform sampler2D uPlaces;
uniform sampler2D uColors;
uniform float uRows;
uniform float uShapes;
uniform float uShape;
uniform float uStagger;
uniform float uFlight;
uniform float uScatter;
uniform float uDrift;
uniform float uClock;
uniform float uSize;
uniform float uScale;
uniform float uMaxPx;
uniform float uShy;
varying vec4 vColor;
varying float vFade;
${HAND_GLSL}
float hash(float n) { return fract(sin(n) * 43758.5453123); }
ivec2 texel(int id, float shape) { return ivec2(id % ${WIDE}, id / ${WIDE} + int(shape) * int(uRows)); }
void main() {
  int id = gl_VertexID;
  float seed = hash(float(id) * 0.61803 + 0.137);
  float s = clamp(uShape, 0.0, uShapes - 1.0);
  float a = floor(s);
  float b = min(a + 1.0, uShapes - 1.0);
  vec4 from = texelFetch(uPlaces, texel(id, a), 0);
  vec4 to = texelFetch(uPlaces, texel(id, b), 0);
  // A point waits its turn along the sweep (a little out of turn, so the wave front is soft),
  // then goes, easing away and home.
  float wait = uStagger * mix(from.w, seed, 0.2);
  float k = clamp(((s - a) - wait) / max(1.0 - uStagger, 0.001), 0.0, 1.0);
  k = k * k * (3.0 - 2.0 * k);
  vec3 p = mix(from.xyz, to.xyz, k);
  // On the way it swings out to one side of its path and back, and is stirred.
  vec3 path = to.xyz - from.xyz;
  float away = sin(3.14159265 * k);
  vec3 side = cross(path, vec3(0.0, 1.0, 0.0));
  side = length(side) > 1e-4 ? normalize(side) : vec3(1.0, 0.0, 0.0);
  p += side * away * uFlight * (seed - 0.5) * 1.6 * min(length(path), 6.0);
  p += sin(vec3(p.y * 1.7 + seed * 6.28, p.z * 1.3 + seed * 12.1, p.x * 1.5 + seed * 3.7) + uClock * 0.5) * (away * uFlight * 0.5 + uDrift);
  // Scattered: thrown out from the middle, each its own way and distance.
  vec3 out3 = normalize(vec3(hash(seed * 13.1) - 0.5, hash(seed * 7.7) - 0.5, hash(seed * 3.3) - 0.5) + 1e-4);
  p += out3 * uScatter * (1.5 + 5.0 * hash(seed * 17.3)) + sin(vec3(seed * 40.0, seed * 31.0, seed * 23.0) + uClock * 0.3) * uScatter * 0.6;
  vec4 world = modelMatrix * vec4(p, 1.0);
  world.xyz += handPush(world.xyz, uShy, seed);
  vec4 view = viewMatrix * world;
  float depth = -view.z;
  vColor = mix(texelFetch(uColors, texel(id, a), 0), texelFetch(uColors, texel(id, b), 0), k);
  float px = uSize * uScale / max(depth, 0.001);
  // Too close to the lens a point would be a blot across the view: it fades as it nears.
  vFade = 1.0 - smoothstep(uMaxPx * 0.7, uMaxPx * 1.4, px);
  gl_Position = projectionMatrix * view;
  gl_PointSize = clamp(px, 1.0, uMaxPx * 1.4);
}
`

const FRAGMENT = /* glsl */ `
uniform float uLook;
uniform vec3 uKey;
uniform float uLight;
uniform float uAmbient;
uniform float uOpacity;
varying vec4 vColor;
varying float vFade;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  c.y = -c.y;
  float r2 = dot(c, c);
  if (r2 > 1.0) discard;
  vec4 color;
  if (uLook < 0.5) {
    // A bead: a small ball lit from the upper left and the front, with a point of shine.
    if (vFade * uOpacity < 0.5) discard;
    vec3 n = vec3(c, sqrt(1.0 - r2));
    vec3 l = normalize(vec3(-0.45, 0.6, 0.66));
    float lit = max(dot(n, l), 0.0);
    float shine = pow(max(dot(n, normalize(l + vec3(0.0, 0.0, 1.0))), 0.0), 36.0);
    vec3 light = mix(vec3(1.0), uAmbient + uKey * uLight * lit, vColor.a);
    color = vec4(vColor.rgb * light + uKey * shine * 0.3 * uLight * vColor.a, 1.0);
  } else if (uLook < 1.5) {
    // Light of its own, bright in the middle and gone well inside its square: no halo.
    float a = exp(-r2 * 5.0) * (1.0 - r2) * vFade * uOpacity;
    color = vec4(vColor.rgb * a, a);
  } else {
    float a = (1.0 - smoothstep(0.15, 1.0, sqrt(r2))) * vFade * uOpacity;
    color = vec4(vColor.rgb, a);
  }
  if (color.a < 0.01) discard;
  gl_FragColor = color;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

const pageFont = () => getComputedStyle(document.body).fontFamily || "sans-serif"

function canvasOf(width, height) {
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  return canvas
}

const pixelsOf = (canvas) => ({ pixels: canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, canvas.width, canvas.height).data, width: canvas.width, height: canvas.height })

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = "anonymous"
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`could not load ${url}`))
    image.src = asset(url)
  })
}

// A picture drawn no wider than `most` px, as pixels.
async function drawn(url, most = 1024) {
  const image = await loadImage(url)
  const scale = Math.min(1, most / Math.max(image.naturalWidth || image.width, 1))
  const canvas = canvasOf(Math.max(1, Math.round((image.naturalWidth || image.width) * scale)), Math.max(1, Math.round((image.naturalHeight || image.height) * scale)))
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height)
  return pixelsOf(canvas)
}

const KEEP = {
  alpha: (r, g, b, a) => a > 127,
  light: (r, g, b, a) => a > 127 && r * 0.299 + g * 0.587 + b * 0.114 > 140,
  dark: (r, g, b, a) => a > 127 && r * 0.299 + g * 0.587 + b * 0.114 < 110,
}

// Points over the surface of some meshes, as many on each as its share of the whole area.
function surfaceOf(meshes, count, random) {
  const areas = meshes.map((mesh) => {
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
    const at = geometry.attributes.position
    let area = 0
    const a = new THREE.Vector3()
    const b = new THREE.Vector3()
    const c = new THREE.Vector3()
    for (let i = 0; i < at.count; i += 3) {
      a.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld)
      b.fromBufferAttribute(at, i + 1).applyMatrix4(mesh.matrixWorld)
      c.fromBufferAttribute(at, i + 2).applyMatrix4(mesh.matrixWorld)
      area += b.sub(a).cross(c.sub(a)).length() / 2
    }
    return area
  })
  const total = areas.reduce((sum, area) => sum + area, 0) || 1
  const points = []
  const p = new THREE.Vector3()
  const color = new THREE.Color()
  meshes.forEach((mesh, index) => {
    const sampler = new MeshSurfaceSampler(mesh).setRandomGenerator(random).build()
    const paint = mesh.geometry.attributes.color
    const own = mesh.material?.color || new THREE.Color("#ffffff")
    const many = index === meshes.length - 1 ? count - points.length : Math.round((count * areas[index]) / total)
    for (let n = 0; n < many; n++) {
      sampler.sample(p, undefined, paint ? color : undefined)
      if (!paint) color.copy(own)
      p.applyMatrix4(mesh.matrixWorld)
      const bytes = color.clone().convertLinearToSRGB()
      points.push([p.x, p.y, p.z, null, bytes.r * 255, bytes.g * 255, bytes.b * 255])
    }
  })
  return points
}

// One shape as finished points; words, pictures and models are read in the browser.
async function make(shape, cloud, index) {
  const count = cloud.count ?? 40000
  const sweep = cloud.sweep ?? [1, 0, 0]
  const own = { color: cloud.color, ...shape }
  if (shape.form) return formShape(own, count, sweep, 101 + index * 31)
  if (shape.text !== undefined) {
    const font = shape.font || `700 220px ${pageFont()}`
    await document.fonts?.load(font).catch(() => {})
    const probe = canvasOf(8, 8).getContext("2d")
    probe.font = font
    const box = probe.measureText(shape.text)
    const high = Math.ceil((box.actualBoundingBoxAscent || 180) + (box.actualBoundingBoxDescent || 40)) + 20
    const canvas = canvasOf(Math.ceil(box.width) + 40, high)
    const draw = canvas.getContext("2d")
    draw.font = font
    draw.fillStyle = "#fff"
    draw.textBaseline = "alphabetic"
    draw.fillText(shape.text, 20, high - 10 - (box.actualBoundingBoxDescent || 40))
    return pictureShape(pixelsOf(canvas), count, { width: 9, ...own }, sweep, { keep: KEEP.alpha, own: false, seed: 11 + index })
  }
  if (shape.image) {
    const picture = await drawn(shape.image)
    let keep = KEEP[shape.keep]
    if (!keep) {
      let clear = false
      for (let at = 3; at < picture.pixels.length; at += 4) if (picture.pixels[at] < 250) (clear = true), (at = picture.pixels.length)
      keep = clear ? KEEP.alpha : KEEP.dark
    }
    return pictureShape(picture, count, { width: 4, ...own }, sweep, { keep, own: !shape.color, seed: 13 + index })
  }
  if (shape.photo) {
    const [picture, depth] = await Promise.all([drawn(shape.photo, 1024), shape.depth ? drawn(shape.depth, 1024) : null])
    const near = depth ? (u, v) => depth.pixels[(Math.min(depth.height - 1, Math.floor(v * depth.height)) * depth.width + Math.min(depth.width - 1, Math.floor(u * depth.width))) * 4] / 255 : null
    return pictureShape(picture, count, { width: 10, round: 0.3, ...own, depth: shape.deep ?? 3 }, sweep, { keep: () => true, near, seed: 17 + index })
  }
  const random = seeded(19 + index)
  if (shape.geometry) {
    const mesh = new THREE.Mesh(shape.geometry, new THREE.MeshBasicMaterial({ color: shape.color || cloud.color || "#ffffff" }))
    mesh.updateMatrixWorld()
    return finish(surfaceOf([mesh], count, random), count, own, sweep)
  }
  if (shape.model) {
    const gltf = await new GLTFLoader().loadAsync(asset(shape.model))
    gltf.scene.updateMatrixWorld(true)
    const meshes = []
    gltf.scene.traverse((part) => part.isMesh && meshes.push(part))
    if (!meshes.length) throw new Error(`${shape.model} has no meshes`)
    return finish(surfaceOf(meshes, count, random), count, own, sweep)
  }
  throw new Error("a shape is a text, image, photo, model, geometry or form")
}

// Every shape of a cloud, stacked in two textures: places (float) and colours (bytes).
function stack(made, count) {
  const rows = Math.ceil(count / WIDE)
  const places = new Float32Array(WIDE * rows * made.length * 4)
  const colors = new Uint8Array(WIDE * rows * made.length * 4)
  made.forEach((shape, index) => {
    places.set(shape.places, index * WIDE * rows * 4)
    colors.set(shape.colors, index * WIDE * rows * 4)
  })
  const placeTexture = new THREE.DataTexture(places, WIDE, rows * made.length, THREE.RGBAFormat, THREE.FloatType)
  const colorTexture = new THREE.DataTexture(colors, WIDE, rows * made.length, THREE.RGBAFormat, THREE.UnsignedByteType)
  colorTexture.colorSpace = THREE.SRGBColorSpace
  for (const texture of [placeTexture, colorTexture]) {
    texture.minFilter = texture.magFilter = THREE.NearestFilter
    texture.generateMipmaps = false
    texture.needsUpdate = true
  }
  return { placeTexture, colorTexture, rows }
}

function Cloud({ cloud, look, lite }) {
  const points = useRef()
  const [made, setMade] = useState(null)
  const count = cloud.count ?? 40000
  const pose = useRef({})
  const clock = useRef(0)
  const tracks = useMemo(() => new WeakMap(), [])
  const size = useThree((state) => state.size)

  useEffect(() => {
    let live = true
    const release = holdAsset()
    Promise.all((cloud.shapes || []).map((shape, index) => make(shape, cloud, index)))
      .then((shapes) => {
        if (!live || !shapes.length) return
        const { placeTexture, colorTexture, rows } = stack(shapes, count)
        const geometry = new THREE.BufferGeometry()
        // Where each point is comes from the textures; three still wants a position to count.
        geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3))
        const kind = LOOKS[cloud.look] ?? 0
        const material = new THREE.ShaderMaterial({
          vertexShader: VERTEX,
          fragmentShader: FRAGMENT,
          uniforms: {
            uPlaces: { value: placeTexture },
            uColors: { value: colorTexture },
            uRows: { value: rows },
            uShapes: { value: shapes.length },
            uShape: { value: 0 },
            uStagger: { value: cloud.stagger ?? 0.45 },
            uFlight: { value: cloud.flight ?? 0.6 },
            uScatter: { value: 0 },
            uDrift: { value: cloud.drift ?? 0.012 },
            uClock: { value: 0 },
            uSize: { value: cloud.size ?? 0.04 },
            uScale: { value: 600 },
            uMaxPx: { value: cloud.maxPx ?? 14 },
            uShy: { value: cloud.shy ?? 0.06 },
            ...handUniforms(),
            uLook: { value: kind },
            uKey: { value: new THREE.Color("#ffffff") },
            uLight: { value: 1 },
            uAmbient: { value: 0.4 },
            uOpacity: { value: 1 },
          },
          transparent: kind !== 0,
          depthWrite: kind === 0,
          blending: kind === 1 ? THREE.AdditiveBlending : THREE.NormalBlending,
        })
        setMade({ geometry, material, textures: [placeTexture, colorTexture] })
      })
      .catch((error) => console.warn(`particles ${cloud.id || ""}: ${error.message}`))
      .finally(release)
    return () => {
      live = false
    }
  }, [cloud, count])

  useEffect(() => () => {
    if (!made) return
    made.geometry.dispose()
    made.material.dispose()
    made.textures.forEach((texture) => texture.dispose())
  }, [made])

  useFrame((state, delta) => {
    if (!made || !points.current) return
    const ride = getRide()
    const journey = ride.journey
    let read = journey && tracks.get(journey)
    if (journey && !read) {
      read = poseTrack((journey.poses || {})[cloud.id], REST)
      tracks.set(journey, read)
    }
    const now = read ? read(ride.t, pose.current) : REST
    const u = made.material.uniforms
    // The stir's own clock runs only while pictures are drawn, so after a rest it goes on from
    // where it stopped instead of jumping.
    clock.current += Math.min(delta, 0.1)
    u.uClock.value = clock.current
    u.uShape.value = now.shape
    u.uScatter.value = now.scatter
    u.uOpacity.value = now.show
    u.uFlight.value = ride.still ? 0 : cloud.flight ?? 0.6
    u.uDrift.value = ride.still ? 0 : cloud.drift ?? 0.012
    u.uShy.value = ride.still ? 0 : cloud.shy ?? 0.06
    const camera = state.camera
    u.uScale.value = (size.height * state.viewport.dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360))
    u.uMaxPx.value = (cloud.maxPx ?? 14) * state.viewport.dpr
    const from = look.current
    u.uKey.value.copy(from.key || u.uKey.value)
    u.uLight.value = THREE.MathUtils.clamp(from.light * 0.55, 0.2, 1.4)
    u.uAmbient.value = THREE.MathUtils.clamp(from.ambient * 0.4, 0.12, 0.8)
    const base = cloud.at || [0, 0, 0]
    points.current.position.set(base[0] + now.at[0], base[1] + now.at[1], base[2] + now.at[2])
    points.current.rotation.y = (cloud.turn || 0) + (Array.isArray(now.turn) ? now.turn[1] : now.turn)
    points.current.scale.setScalar((cloud.scale ?? 1) * now.scale)
    points.current.visible = now.show > 0.01
    made.geometry.setDrawRange(0, lite || ride.light ? Math.ceil(count / 2) : count)
  })

  if (!made) return null
  return <points ref={points} geometry={made.geometry} material={made.material} frustumCulled={false} renderOrder={3} />
}

export default function Particles({ world, look, lite }) {
  const clouds = world.PARTICLES || NONE
  return clouds.map((cloud, index) => <Cloud key={cloud.id || index} cloud={cloud} look={look} lite={lite} />)
}
