// A turtle, a metre from beak to tail: a shell of thirteen plates with its rim of small ones, a pale
// underside, a head, and four flippers. Its fore flippers beat like wings, up and forward with the
// edge leading, down and back with the flat, and the tip a little behind the shoulder (the shader).
import * as THREE from "three"
import { growth, plant } from "../world/coral.js"
import { createBuilder } from "../world/build.js"
import { createMaterial } from "../world/style"

const vec = (x, y, z) => new THREE.Vector3(x, y, z)
const colour = (hex) => new THREE.Color(hex)
const smooth = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const [LONG, WIDE, HIGH] = [0.37, 0.29, 0.17] // half its length and width, and how high it is domed

// The outline of the shell, seen from above: broad at the shoulders, drawn in to a point behind.
const outline = (a) => {
  const [z, x] = [Math.cos(a), Math.sin(a)]
  return [x * WIDE * (1 + 0.1 * z - 0.12 * smooth(0, -1, z)), z * LONG * (z < 0 ? 1.08 : 0.94)]
}
// The middles of its plates: five down the back, four on each side, and the rim's.
const PLATES = [[0, 0.27], [0, 0.14], [0, 0], [0, -0.14], [0, -0.28], ...[-1, 1].flatMap((side) => [[0.135, 0.2], [0.165, 0.065], [0.16, -0.085], [0.115, -0.215]].map(([x, z]) => [side * x, z]))]
const [DARK, BROWN, AMBER, SEAM] = ["#1d0f06", "#5a3112", "#d98f2e", "#e8cf8e"].map(colour)

function shell(g) {
  const [rings, spokes] = [26, 88]
  const place = (r, a) => {
    const [x, z] = outline(a)
    const ridge = 0.012 * Math.exp(-((x * r) ** 2) / 0.0009)
    return vec(x * r, HIGH * (1 - r ** 2.3) ** 0.72 + ridge * (1 - r) - 0.012 + 0.016 * smooth(0.86, 1, r), z * r)
  }
  const paint = (at, r, a) => {
    const near = PLATES.map(([x, z]) => [Math.hypot((at.x - x) * 1.05, at.z - z), x, z]).sort((p, q) => p[0] - q[0])
    let seam = near[1][0] - near[0][0]
    // Streaks that run out from the hind corner of every plate.
    let turn = Math.atan2(at.x - near[0][1], at.z - near[0][2] + 0.05)
    if (r > 0.86) {
      const plates = 24
      seam = Math.min(0.5 - Math.abs(((a / 6.2832) * plates) % 1 - 0.5), (r - 0.86) * 4) * 0.12
      turn = a * 9
    }
    const streak = 0.5 + 0.5 * Math.sin(turn * 9 + 3 * Math.sin(turn * 4 + near[0][1] * 30))
    return DARK.clone().lerp(BROWN, 0.35 + 0.65 * streak).lerp(AMBER, 0.75 * streak * streak * smooth(0, 0.05, seam)).lerp(SEAM, 0.75 * (1 - smooth(0.004, 0.014, seam)))
  }
  const point = (r, a, off = 0) => {
    const at = place(r, a)
    const normal = place(r, a + 0.03).sub(place(r, a - 0.03)).cross(place(Math.min(1, r + 0.02), a).sub(place(Math.max(0, r - 0.02), a)))
    if (normal.y < 0) normal.negate()
    if (r < 0.01) normal.set(0, 1, 0) // at the top every spoke is one point
    return { at, normal: normal.normalize(), colour: paint(at, r, a), uv: [at.x + off, at.z] }
  }
  g.rows(Array.from({ length: rings + 1 }, (_, ring) => Array.from({ length: spokes }, (_, k) => point((1 - ring / rings) ** 0.8, (k / spokes) * Math.PI * 2))))
  // Beneath, pale and nearly flat.
  const under = (r, a) => {
    const [x, z] = outline(a)
    return { at: vec(x * r, -0.012 - 0.075 * (1 - r ** 3), z * r), normal: vec(x * r * 1.6, -1, z * r * 1.2).normalize(), colour: colour("#c9a85c").lerp(colour("#f0dfa6"), 1 - r), uv: [x * r, z * r] }
  }
  g.rows(Array.from({ length: 8 }, (_, ring) => Array.from({ length: 44 }, (_, k) => under(ring / 7, (k / 44) * Math.PI * 2))))
}

// Rings of an oval section along z.
function loft(g, list, sides, tint, move = (at) => at) {
  g.rows(list.map(([z, y, w, h]) => Array.from({ length: sides }, (_, k) => {
    const a = (k / sides) * Math.PI * 2
    const at = move(vec(Math.cos(a) * w, y + Math.sin(a) * h, z))
    return { at, normal: vec(Math.cos(a) * h, Math.sin(a) * w, 0).normalize(), colour: tint(at, Math.sin(a)), uv: [a * w, z] }
  })))
}

// A flipper from its root outward: where its middle runs, how broad and how thick it is.
function flipper(g, root, side, { reach, sweep, broad, thick, steps }) {
  const [top, below] = ["#2a190c", "#b9964e"].map(colour)
  const at = (u, a) => {
    const chord = broad * (0.62 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.8)) ** 1.2) * (1 - 0.86 * smooth(0.72, 1, u))
    const [x, z] = [side * reach * Math.sin(u * 1.35) * 0.98, -sweep * u ** 1.7 + 0.06 * Math.sin(u * 3.1)]
    return vec(root[0] + x, root[1] + Math.sin(a) * thick * (1 - 0.8 * u) - 0.02 * u, root[2] + z + (Math.cos(a) * chord) / 2)
  }
  const sides = 10
  g.rows(Array.from({ length: steps + 1 }, (_, step) => Array.from({ length: sides }, (_, k) => {
    const u = step / steps
    const a = (side > 0 ? 1 : -1) * (k / sides) * Math.PI * 2
    const p = at(u, a)
    return { at: p, normal: vec(0.1 * side, Math.sin(a) + 0.02, Math.cos(a) * 0.3).normalize(), colour: top.clone().lerp(below, smooth(0.25, -0.35, Math.sin(a))), sway: u, uv: [p.x * 0.9, p.z] }
  })))
}

export function createTurtle(seconds) {
  const b = createBuilder()
  const limbs = []
  const put = (make, options, limb = [0, 0, 0]) => {
    const g = growth()
    make(g)
    const grown = g.done()
    for (const u of grown.sways) limbs.push(limb[0] ? u : 0, ...limb)
    plant(b, { ...grown, sways: undefined }, options)
  }
  const skin = { is: "scales", with: "#dcc27c", rough: 0.55 }
  put(shell, { rough: 0.5, is: "leather" })
  put((g) => loft(g, [[0.2, 0.01, 0.1, 0.055], [0.32, 0.015, 0.075, 0.055], [0.4, 0.022, 0.062, 0.05], [0.45, 0.03, 0.066, 0.058], [0.5, 0.034, 0.064, 0.058], [0.55, 0.028, 0.05, 0.048], [0.59, 0.014, 0.03, 0.034], [0.612, 0.002, 0.012, 0.018], [0.616, 0, 0.002, 0.004]], 20, (at, up) => colour(up > -0.35 ? "#33200f" : "#cba85e")), { ...skin, size: 0.6 })
  for (const side of [-1, 1]) {
    put((g) => g.limb([vec(side * 0.05, 0.045, 0.505), vec(side * 0.06, 0.045, 0.507)], { r: () => 0.0165, sides: 10, colour: () => colour("#060302"), blunt: 0.5 }), { rough: 0.08 })
    put((g) => flipper(g, [side * 0.2, 0.0, 0.2], side, { reach: 0.5, sweep: 0.34, broad: 0.15, thick: 0.03, steps: 16 }), { ...skin, size: 0.8 }, [side, 0.2, 0.2])
    put((g) => flipper(g, [side * 0.13, -0.01, -0.27], side, { reach: 0.17, sweep: 0.2, broad: 0.12, thick: 0.02, steps: 9 }), { ...skin, size: 0.7 }, [side * 0.35, 0.13, -0.27])
  }
  const geometry = b.geometry()
  geometry.setAttribute("aLimb", new THREE.Float32BufferAttribute(limbs, 4))

  const material = createMaterial("matte", { side: THREE.DoubleSide })
  const { onBeforeCompile: made, customProgramCacheKey: key } = material
  material.onBeforeCompile = (shader, gl) => {
    made(shader, gl)
    shader.uniforms.uStroke = seconds
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", /* glsl */ `#include <common>
        attribute vec4 aLimb; // how far out along it, which side and how strongly it beats, its root
        uniform float uStroke;
        vec3 beat(vec3 p, float turnOnly) {
          float hard = abs(aLimb.y), side = sign(aLimb.y), on = uStroke * 1.5 - aLimb.x * 1.1;
          float lift = hard * (0.16 + 0.62 * sin(on)), twist = -hard * 0.75 * aLimb.x * cos(on + 0.3);
          vec3 root = vec3(side * aLimb.z, 0.0, aLimb.w) * turnOnly;
          p -= root;
          p.yz = mat2(cos(twist), sin(twist), -sin(twist), cos(twist)) * p.yz;
          p.xy = mat2(cos(lift), side * sin(lift), -side * sin(lift), cos(lift)) * p.xy;
          return p + root;
        }`)
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n  if (aLimb.y != 0.0) objectNormal = beat(objectNormal, 0.0);")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  if (aLimb.y != 0.0) transformed = beat(transformed, 1.0);")
  }
  material.customProgramCacheKey = () => `${key()}-turtle`
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  return mesh
}

// Round and round a slow oval, leaning into it, risen a little by every stroke, and higher to let a
// visitor pass below.
export function swimTurtle(mesh, [x, y, z, wide, deep, scale = 1], seconds, visitor) {
  const on = seconds * 0.17 + 0.9
  mesh.position.set(x + Math.sin(on) * wide, y + 0.18 * Math.sin(on * 2 + 1) - 0.035 * Math.sin(seconds * 1.5 + 0.6), z + Math.cos(on) * deep)
  mesh.position.y += 1.25 * Math.exp(-(((visitor.z - mesh.position.z) / 2.2) ** 2))
  mesh.rotation.set(-0.06 * Math.cos(on * 2 + 1) + 0.05 * Math.cos(seconds * 1.5 + 0.6), Math.atan2(Math.cos(on) * wide, -Math.sin(on) * deep), -0.3, "YXZ")
  mesh.scale.setScalar(scale)
}
