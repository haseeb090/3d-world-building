"use client"

// What is drawn as solid glass rather than followed ray by ray (optics.js): the pot's lid, its spout and
// its handle, the drops on the stone, and the hot water as it falls. Each point is taken as part of a round thing, bent into on
// this side and out of on the other, which is true of a rod and of a ball.
import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { bounceHead, bounceUniforms } from "../world/bounce"
import { seeded } from "../world/build"
import { CARTON, POT, TUMBLER } from "../world/world"
import { ROOM } from "./optics"
import { LIGHT } from "./light"

const VERTEX = /* glsl */ `
  uniform vec4 uFall; // where the water stands in the glass, how much is falling, the clock
  varying vec3 vAt;
  varying vec3 vOut;
  void main() {
    vec3 p = position;
    #ifdef FALLS
      // Its top is out of the picture; it draws in and out as the kettle tips.
      p.y = mix(uFall.x, 3.4, position.y);
      float swell = 1.0 + 0.10 * sin(p.y * 17.0 + uFall.z * 21.0) + 0.07 * sin(p.y * 31.0 + uFall.z * 34.0);
      p.xz *= uFall.y * swell * mix(0.030, 0.052, smoothstep(0.0, 0.6, position.y)) * (1.0 + 0.9 * exp(-40.0 * position.y));
      p.x += 0.010 * sin(p.y * 6.0 + uFall.z * 5.0);
    #endif
    vec4 at = modelMatrix * vec4(p, 1.0);
    vAt = at.xyz;
    vOut = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`
const FRAGMENT = (head) => /* glsl */ `
  precision highp float;
  precision highp int;
  uniform vec4 uFall;
  uniform float uBend;
  uniform float uTea; // up to here there is tea in it
  varying vec3 vAt;
  varying vec3 vOut;
  #define PI 3.14159265
  ${head}
  ${ROOM}
  void main() {
    vec3 d = normalize(vAt - cameraPosition), n = normalize(vOut);
    #ifdef FALLS
      #define SOFT 0.42
      // Falling water is never round for long: it is rope, turning as it comes.
      float turn = vAt.y * 9.0 + uFall.z * 9.0;
      n = normalize(n + 0.42 * vec3(sin(turn * 1.7 + 6.0 * n.x), 0.7 * sin(vAt.y * 33.0 + uFall.z * 38.0), cos(turn * 2.3)));
    #else
      #define SOFT 0.2
    #endif
    // Never quite edge on, where one hair's breadth would flash.
    n = normalize(n - d * max(0.0, dot(n, d) + 0.16));
    float look = -dot(n, d);
    float give = 0.04 + 0.7 * pow(1.0 - look, 5.0);
    vec3 way = refract(d, n, 1.0 / uBend);
    vec3 far = -(n - 2.0 * dot(n, way) * way);
    vec3 out_ = refract(way, far, uBend);
    if (dot(out_, out_) < 0.1) out_ = reflect(way, far);
    float tea = (1.0 - smoothstep(uTea - 0.012, uTea + 0.012, vAt.y));
    vec3 seen = teaRoom(vAt, normalize(out_), 0.85 * tea, SOFT) * mix(vec3(0.86, 0.92, 0.89), exp(-uTakes * 0.34), tea);
    #ifdef FALLS
      seen += vec3(0.10, 0.088, 0.070) * smoothstep(0.35, 0.95, sin(turn * 3.1 + 8.0 * n.x)) * look;
    #endif
    // A thin rod squeezes a softbox to a line finer than a pixel: it is blurred as far as it is squeezed.
    vec3 back = reflect(d, n), turns = fwidth(back);
    gl_FragColor = vec4(mix(seen, teaRoom(vAt, back, 0.0, clamp(sqrt(length(turns) * 1.4), 0.1, 0.9)), give), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function solid(geometry, { at, bend = 1.5, tea = -1, falls = false }) {
  const material = new THREE.ShaderMaterial({
    defines: falls ? { FALLS: "" } : {},
    uniforms: { ...LIGHT, uStands: { value: new THREE.Vector3(...at) }, uCard: { value: new THREE.Vector4(2.4, 0.4, 0.8, 1) }, uBend: { value: bend }, uTea: { value: tea }, uFall: { value: new THREE.Vector4() } },
    vertexShader: VERTEX, fragmentShader: "void main() {}",
  })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, bounceUniforms())
    shader.fragmentShader = FRAGMENT(bounceHead())
  }
  material.customProgramCacheKey = () => `tea-solid-${falls}`
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(...at)
  mesh.renderOrder = 2
  return mesh
}

// A tube along a line of points, its radius going from one to the other.
function tube(points, radii, steps = 48) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
  const geometry = new THREE.TubeGeometry(curve, steps, 1, 18, false)
  const { position, normal } = geometry.attributes
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * (radii.length - 1)
    const k = Math.min(radii.length - 2, Math.floor(t))
    const r = radii[k] + (radii[k + 1] - radii[k]) * (t - k)
    for (let j = 0; j <= 18; j++) {
      const v = i * 19 + j
      position.setXYZ(v, position.getX(v) + normal.getX(v) * (r - 1), position.getY(v) + normal.getY(v) * (r - 1), position.getZ(v) + normal.getZ(v) * (r - 1))
    }
  }
  return geometry
}

// Drops of water, each a low dome where it lies: [x, z, radius] on level stone, `y` its height.
function drops(y, count = 74) {
  const random = seeded(12)
  return mergeGeometries(Array.from({ length: count }, (_, k) => {
    const [a, far, r] = [random() * Math.PI * 2, 0.50 + 0.30 * random(), 0.006 + 0.020 * random() ** 3]
    // Round the glass, and a few before the carton.
    const [x, z] = k % 4 ? [TUMBLER.at[0] + Math.cos(a) * far, TUMBLER.at[2] + Math.sin(a) * far * 0.9] : [CARTON.at[0] + (random() - 0.4) * 0.9, CARTON.at[2] + 0.42 + 0.16 * random()]
    const drop = new THREE.SphereGeometry(r, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(1 + 0.25 * random(), 0.62, 1).rotateY(random() * 6).translate(x, y, z)
    drop.deleteAttribute("uv")
    return drop
  }))
}

export default function Glassware({ state }) {
  const { pot, water, wet } = useMemo(() => {
    const { lip, mouth, radius: R } = POT
    const turned = (list) => new THREE.LatheGeometry(list.map(([x, y]) => new THREE.Vector2(x, y)), 72)
    const lid = turned([[mouth + 0.012, lip], [mouth + 0.03, lip + 0.008], [mouth + 0.034, lip + 0.02], [mouth + 0.02, lip + 0.034], [mouth * 0.8, lip + 0.062], [mouth * 0.5, lip + 0.09], [mouth * 0.22, lip + 0.104], [0.032, lip + 0.112], [0.026, lip + 0.128], [0.034, lip + 0.142], [0.056, lip + 0.162], [0.064, lip + 0.19], [0.054, lip + 0.218], [0.03, lip + 0.236], [0.001, lip + 0.24]])
    // Out to the left and a little toward the visitor.
    const [x, z] = POT.spout
    const spout = tube([[R * 0.86, 0.33], [R + 0.10, 0.40], [R + 0.20, 0.56], [R + 0.27, 0.74], [R + 0.40, 0.86]].map(([far, y]) => [x * far, y, z * far]), [0.115, 0.080, 0.056, 0.044, 0.036])
    const handle = tube([[R * 0.80, 0.74], [R + 0.12, 0.82], [R + 0.26, 0.70], [R + 0.27, 0.48], [R + 0.14, 0.30], [R * 0.90, 0.24]].map(([far, y]) => [-x * far, y, -z * far]), [0.030, 0.034, 0.034, 0.034, 0.034, 0.030])
    const fall = new THREE.CylinderGeometry(1, 1, 1, 20, 90, true).translate(0, 0.5, 0)
    return {
      pot: solid(mergeGeometries([lid, spout, handle].map((part) => (part.deleteAttribute("uv"), part))), { at: POT.at, tea: POT.at[1] + POT.level }),
      wet: solid(drops(TUMBLER.at[1] + 0.001), { at: [0, 0, 0], bend: 1.333 }),
      water: solid(fall, { at: [TUMBLER.at[0] + 0.02, TUMBLER.at[1], TUMBLER.at[2] - 0.02], bend: 1.333, falls: true }),
    }
  }, [])
  useEffect(() => () => {
    for (const mesh of [pot, water, wet]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }, [pot, water, wet])
  useFrame(() => {
    water.material.uniforms.uFall.value.set(state.level, state.pour, state.seconds % 1000, 0)
    water.visible = state.pour > 0.08
  }, -1)
  return (
    <>
      <primitive object={pot} />
      <primitive object={water} />
      <primitive object={wet} />
    </>
  )
}
