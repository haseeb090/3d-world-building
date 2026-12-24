// The brown paper and the twine, drawn from the numbers of wrap.js. The paper is one sheet whose points are
// moved as it closes; it wears the engine's own paper, laid on it flat, so the grain goes with it. The twine
// is laid in three strands and appears along its own length.
import * as THREE from "three"
import { seeded } from "../world/build"
import { inWorld } from "../world/style"
import { surfaceOf } from "../world/surface"
import { whole } from "../world/surfaces"
import { HAND, KRAFT, TWINE } from "../world/world"
import { ACROSS, OUT, sheet, tail, twine } from "./wrap"

const colour = new THREE.Color()

// The numbers a part made by the world's builder carries (world/build.js), for a geometry made here.
function dress(geometry, options, lie, shade = () => 1) {
  const surface = surfaceOf(options)
  const count = geometry.attributes.position.count
  const fill = (bytes, normalized) => new THREE.BufferAttribute(new Uint8Array(Array.from({ length: count }, () => bytes).flat()), 4, normalized)
  colour.set(options.color)
  const tint = colour.toArray()
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: count }, (_, index) => tint.map((value) => value * shade(index))).flat(), 3))
  geometry.setAttribute("aUv", new THREE.Float32BufferAttribute(Array.from({ length: count }, (_, index) => lie(index).map((value) => value / surface.span)).flat(), 2))
  geometry.setAttribute("aSurf", fill([surface.layer, Math.round(surface.rough * 255), 0, Math.round(surface.bump * 64)], false))
  geometry.setAttribute("aTone", fill([Math.round(surface.dark * 100), Math.round(surface.light * 100), 4 * Math.round((options.through || 0) * 60), Math.round(surface.vary * 200)], false))
  return whole(geometry)
}

// Paper that has been handled: folds that run out from where it is gathered, and a few across them. Each is
// [the way over it, how far off the foot of the bunch, where along it, how long, how sharp].
const random = seeded(23)
const FOLDS = Array.from({ length: 15 }, (_, one) => {
  const radial = one < 8
  const turn = radial ? 0.14 + (one / 8) * 2.9 + random() * 0.24 : random() * Math.PI
  const far = radial ? (random() - 0.5) * 0.16 : (random() - 0.5) * 1.5
  const share = radial ? 0.75 + random() * 0.35 : (random() - 0.5) * 1.2
  return [Math.cos(turn), Math.sin(turn), far, share, radial ? 0.34 + random() * 0.2 : 0.14 + random() * 0.2, (0.16 + random() * 0.2) * (random() < 0.5 ? -1 : 1)].map((value) => value.toFixed(3))
})
const CREASED = /* glsl */ `
  {
    vec2 tilt = vec2(0.0), way, off;
    float edge, soft, by, worn = 0.0, turned = 0.0;
    ${FOLDS.map(([x, z, far, share, long, sharp], one) => `
    way = vec2(${x}, ${z}), off = vec2(dot(vFlat, way) - ${far} + 0.012 * sin(dot(vFlat, vec2(-way.y, way.x)) * 13.0 + ${one}.0), abs(dot(vFlat, vec2(-way.y, way.x))) - ${share.replace("-", "")});
    soft = max(fwidth(off.x), 0.0015), edge = clamp(off.x / soft, -1.0, 1.0), by = exp(-abs(off.x) * 11.0) * exp(-off.y * off.y / (${long} * ${long}));
    tilt += way * edge * by * ${sharp}, worn += (1.0 - abs(edge)) * by, turned += edge * by * ${sharp};`).join("")}
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    vec2 sx = dFdx(vFlat), sy = dFdy(vFlat);
    vec3 qx = cross(py, normal), qy = cross(normal, px);
    float area = dot(px, qx);
    if (area > 1e-12) normal = normalize(normal - ((qx * sx.x + qy * sy.x) * tilt.x + (qx * sx.y + qy * sy.y) * tilt.y) / area * faceDirection * uCreased);
    diffuseColor.rgb *= 1.0 + (0.16 * min(worn, 1.0) + 0.3 * turned) * uCreased;
  }
`

// Lying flat it would shade itself in stripes: its shadow is asked for well clear of it, on the side the sun is.
const SHADED = THREE.ShaderChunk.shadowmap_vertex.replace(/(vec3 shadowWorldNormal = transform[^;]+;)/, "$1\n    shadowWorldNormal *= dot(shadowWorldNormal, uSunWay) < 0.0 ? -4.0 : 3.5;")

function createSheet() {
  const geometry = new THREE.BufferGeometry()
  const flat = sheet(0)
  geometry.setAttribute("position", new THREE.BufferAttribute(flat.slice(), 3))
  const index = []
  for (let row = 0; row < OUT; row++) for (let column = 0; column < ACROSS; column++) {
    const a = row * (ACROSS + 1) + column
    index.push(a, a + 1, a + ACROSS + 1, a + 1, a + ACROSS + 2, a + ACROSS + 1)
  }
  geometry.setIndex(index)
  dress(geometry, { ...KRAFT, through: 0.55 }, (at) => [flat[at * 3], flat[at * 3 + 2]])
  geometry.setAttribute("aFlat", new THREE.Float32BufferAttribute(Array.from({ length: flat.length / 3 }, (_, at) => [flat[at * 3], flat[at * 3 + 2]]).flat(), 2))
  geometry.computeVertexNormals()
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.92 })
  const creased = { value: 0 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCreased = creased
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aFlat;\nuniform vec3 uSunWay;\nvarying vec2 vFlat;").replace("#include <begin_vertex>", "#include <begin_vertex>\n  vFlat = aFlat;").replace("#include <shadowmap_vertex>", SHADED)
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uCreased;\nvarying vec2 vFlat;").replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${CREASED}`)
  }
  material.customProgramCacheKey = () => "bouquet-paper"
  const mesh = new THREE.Mesh(geometry, inWorld(material))
  mesh.creased = creased
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  return mesh
}

// Three strands laid round one another along a line. `from`, `to`: which share of the whole it is.
const THICK = 0.0165
function rope(points, from, to) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)))
  curve.arcLengthDivisions = 1200
  const long = curve.getLength()
  const steps = Math.ceil(long / 0.012)
  const { normals, binormals } = curve.computeFrenetFrames(steps, false)
  const SIDES = 9
  const [position, along, lie, index] = [[], [], [], []]
  const at = new THREE.Vector3()
  for (let step = 0; step <= steps; step++) {
    const u = step / steps
    curve.getPointAt(u, at)
    for (let side = 0; side <= SIDES; side++) {
      const turn = (side / SIDES) * Math.PI * 2 + u * long * 56
      const out = THICK * (side % 3 ? 1 : 0.7)
      position.push(...[0, 1, 2].map((axis) => at.getComponent(axis) + out * (Math.cos(turn) * normals[step].getComponent(axis) + Math.sin(turn) * binormals[step].getComponent(axis))))
      along.push(from + (to - from) * u)
      lie.push([u * long, side * 0.012])
      if (step === steps || side === SIDES) continue
      const a = step * (SIDES + 1) + side
      index.push(a, a + 1, a + SIDES + 1, a + 1, a + SIDES + 2, a + SIDES + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute("aAlong", new THREE.Float32BufferAttribute(along, 1))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return dress(geometry, { ...TWINE, bump: 0.6 }, (one) => lie[one], (one) => ((one % (SIDES + 1)) % 3 ? 1 : 0.45))
}

// Only as much of it is drawn as has been let out.
const letOut = (material, shown) => {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uShown = shown
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nattribute float aAlong;\nvarying float vAlong;").replace("#include <begin_vertex>", "#include <begin_vertex>\n  vAlong = aAlong;")
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uShown;\nvarying float vAlong;").replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n  if (vAlong >= uShown) discard;")
  }
  material.customProgramCacheKey = () => "bouquet-twine"
  return material
}

export function createPaper() {
  const group = new THREE.Group()
  group.position.set(...HAND)
  const paper = createSheet()
  const shown = { value: 0 }
  const material = inWorld(letOut(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.92 }), shown))
  const depth = letOut(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), shown)
  for (const geometry of [rope(twine(), 0, 1), rope(tail(), 0.8, 1)]) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.customDepthMaterial = depth
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    group.add(mesh)
  }
  group.add(paper)
  paper.creased.value = 0.25
  let last = 0
  return {
    group,
    // How far the sheet has closed, how wide it stands and how far the twine is out, 0 to 1: whether
    // anything moved.
    pose(shut, open, tied) {
      const now = shut + open * 10 * Math.min(1, shut * 50)
      const moved = now !== last || tied !== shown.value
      if (now !== last) {
        sheet(shut, paper.geometry.attributes.position.array, open)
        paper.geometry.attributes.position.needsUpdate = true
        paper.geometry.computeVertexNormals()
        // Lying flat it is all but smooth.
        paper.creased.value = 0.25 + 0.75 * shut
        last = now
      }
      shown.value = tied
      return moved
    },
    dispose: () => depth.dispose(),
  }
}
