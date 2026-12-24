"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { getRide } from "../store"
import { CLOTH, FILMED, HUNG } from "./cloth"
import Bolts from "./Bolts"
import { FLOOR } from "./floor"
import Gown from "./Gown"
import { poseTrack } from "./pose"
import { SECONDS } from "./style"
import { DRESS, HALL, LENGTHS, RAIL, SILKS } from "./world"

// What hangs in the hall. Each row of silk is drawn over what is behind it, the furthest first: the
// layer nearest the eye colours the light that comes through it and adds the light of its own
// threads, and every layer behind that one colours both again. So where two lengths overlap, or a
// fold lies over itself, their dyes multiply.
const REST = { drawn: 0, lit: 1, turn: 0, run: 0.5, band: -20 }
const FALLS = RAIL + 0.012 // how long the cloth hangs: its hem rests on the floor until the air lifts it
const NEAR = 1 // a layer of the scene that the eye sees and the floor's mirror does not
const zOf = (name) => LENGTHS.find(({ row }) => row === name).z
const tracks = new WeakMap()
const poseAt = (journey, name, t) => {
  if (!tracks.has(journey)) tracks.set(journey, {})
  const known = tracks.get(journey)
  return (known[name] ??= poseTrack(journey.poses?.[name], REST))(t)
}

// From the back of the hall to the front, which is the order they are drawn in.
const ROWS = [...new Set(LENGTHS.map(({ row }) => row))].sort((one, other) => zOf(one) - zOf(other))

// The rail is where the ride puts it. The middle of the cloth follows the rail, and the hem follows
// the middle, each a little late and a little past, as something with weight does.
function swing(at, rail, delta) {
  at[0] = rail
  if (delta === Infinity) {
    at.set([rail, rail, 0, rail, 0])
    return
  }
  for (let left = delta; left > 0; left -= 1 / 120) {
    const step = Math.min(left, 1 / 120)
    at[2] += (20 * (at[0] - at[1]) - 5.6 * at[2]) * step
    at[1] += at[2] * step
    at[4] += (13 * (at[1] - at[3]) - 3.8 * at[4]) * step
    at[3] += at[4] * step
  }
}

const VERTEX = /* glsl */ `
  ${FLOOR}
  ${HUNG(LENGTHS.length)}
  attribute vec3 aClear;
  attribute vec4 aBody; // and how dense a silk it is
  attribute vec3 aShine;
  attribute vec4 aLamp; // where the lamp behind it is, and how soft its light falls away
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vAcross;
  varying vec4 vCloth;
  varying vec3 vDense;
  varying vec3 vBody;
  varying vec3 vShine;
  varying vec4 vLamp;
  varying vec4 vSelf;
  uniform float uBand[${LENGTHS.length}];
  void main() {
    float s = position.x;
    float v = position.y;
    vAt = silkAt(s, v);
    vAcross = silkAt(s + 0.001, v) - silkAt(s - 0.001, v);
    vFacing = normalize(cross(silkAt(s, v + 0.004) - silkAt(s, v - 0.004), vAcross));
    vCloth = vec4(s * aCut.x, v * aSelf.z, (1.0 - v) * aSelf.z, uMove[int(aSelf.x + 0.5)].w);
    vDense = -log(aClear);
    vBody = aBody.rgb;
    vShine = aShine;
    vLamp = vec4(mix(aLamp.x, aHang.x + aHang.z * aCut.z * 0.5, uMove[int(aSelf.x + 0.5)].x), aLamp.yzw);
    vSelf = vec4(aSelf.y, aHang.z, uBand[int(aSelf.x + 0.5)], aBody.w);
    vec3 here = drawnAt(vAt);
    #ifndef FLOOR
      // What the floor shows is a little softer than the eye, or a hair off it (floor.js): light from
      // behind would run in as a line between a hem and its image. So along the foot of a silk that
      // stands on the floor lies a strip of it, toward the eye, and in the mirror, which looks up from
      // under the floor, away from it.
      vec2 way = cameraPosition.xz - here.xz;
      here.xz += position.z * (1.0 - smoothstep(0.0, 0.03, here.y)) * (cameraPosition.y > 0.0 ? 0.004 / length(way) + 0.004 : -0.025) * way;
      here.y = max(here.y, 0.0006);
    #endif
    gl_Position = projectionMatrix * viewMatrix * vec4(here, 1.0);
  }
`

const CLEAR = /* glsl */ `
  ${FLOOR}
  ${CLOTH}
  void main() {
    vec3 toEye = normalize(EYE - vAt);
    float lean = dot(clothFacing(toEye), toEye);
    vec3 clear = exp(-vDense * clothThick(lean));
    #ifdef HIDDEN
      // Light on its way to the nearest layer goes through this one first: not to a dense satin, which
      // is seen by the light in front of it.
      clear = mix(clear, vec3(1.0), vSelf.w);
    #endif
    gl_FragColor = vec4(clear, 1.0);
    #include <colorspace_fragment>
  }
`

const GLEAM = /* glsl */ `
  ${FLOOR}
  ${FILMED}
  ${CLOTH}
  void main() {
    vec3 toEye = normalize(EYE - vAt);
    vec3 facing = clothFacing(toEye);
    float lean = dot(facing, toEye);
    // Edge on, light has a long way to go through the threads: a fold's flanks are nearly black, less
    // so in a pale silk. A dense satin lets little through at all, and is seen by the light that
    // falls on it.
    float satin = vSelf.w;
    float pale = max(0.8 - 0.25 * dot(vDense, vec3(1.0)), 0.0);
    float flank = mix(smoothstep(0.04, 0.78, lean), 1.0, pale);
    vec3 body = vBody * mix(exp(-vDense * 0.28 * (clothThick(lean) - 1.0)) * flank, vec3(threads() * smoothstep(-0.05, 0.5, lean)), satin);
    // The lamp behind it: what falls on the back and comes through, most of it straight on.
    vec3 to = vLamp.xyz - vAt;
    float far = dot(to, to);
    vec3 from = to * inversesqrt(far);
    float fall = 2.25 * vLamp.w / (vLamp.w + far);
    float through = max(mix(dot(-facing, from), 1.0, 0.2 + 0.45 * pale), 0.4 * pale);
    float ahead = pow(max(dot(-toEye, from), 0.0), 6.0);
    vec3 light = body * fall * (1.35 * through + 0.9 * ahead) * mix(1.0, 0.28, satin);
    // Light that runs down the cloth from the rail to the hem.
    float band = (vAt.y - vSelf.z) / 0.34;
    float running = exp(-band * band * (band > 0.0 ? 0.35 : 1.6));
    light += body * running * (0.25 + 0.75 * through) * 0.5;
    // A light from the aisle, and the shine of satin in the silk's own colour: a soft one over each
    // fold and a sharp one along its shoulder, never drawn thinner than the picture can hold.
    vec3 lamp = normalize(vec3(0.85 * vSelf.y, 0.3, 0.55));
    vec3 middle = normalize(lamp + toEye);
    vec3 weft = normalize(vAcross - facing * dot(vAcross, facing));
    vec2 off = vec2(dot(middle, weft), dot(middle, cross(facing, weft)) / 0.55);
    // No fold is quite straight: the sharp one wanders, and comes and goes on its way down.
    float down = vCloth.y + 0.4 * vCloth.x;
    float lies = off.x + 0.05 * sin(3.1 * down + 17.0 * vSelf.x) + 0.035 * sin(8.3 * down + 5.0 * vCloth.x) + 0.012 * sin(27.0 * down - 9.0 * vCloth.x);
    float thin = 0.06 + 1.5 * fwidth(off.x);
    float sharp = 0.06 / thin * exp(-lies * lies / (thin * thin)) * (0.55 + 0.45 * sin(2.3 * down + 3.0 * vCloth.x + 11.0 * vSelf.x));
    float sheen = mix(0.24, 0.3, satin) * exp(-off.x * off.x / 0.09) + 0.6 * sharp + 0.75 * satin * exp(-off.x * off.x / 0.011);
    float on = max(dot(facing, lamp), 0.0);
    light += body * mix(0.6 * on, 1.15 * on * on, satin) + vBody * (0.05 + 0.1 * vBody) * satin + vShine * stitch() * (0.1 + 0.5 * on);
    light += vShine * sheen * exp(-off.y * off.y) * smoothstep(0.0, 0.25, on) * (0.55 + 0.6 * running) * glisten();
    gl_FragColor = vec4(filmed(light * vCloth.w) * given(vAt), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// The rails, and the rings each length hangs by: one rides over every fold.
const RINGS = /* glsl */ `
  ${HUNG(LENGTHS.length)}
  attribute vec2 aRing; // where along the cloth, or -1 for the rail itself
  varying vec3 vFacing;
  varying vec3 vAt;
  varying float vLit;
  void main() {
    vec3 at = position;
    if (aRing.x > -0.5) at += vec3(silkAt(aRing.x, 0.0).x, aHang.w + 0.045, aHang.y);
    vAt = at;
    vFacing = normal;
    vLit = uMove[int(aSelf.x + 0.5)].w;
    gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
  }
`
const STEEL = /* glsl */ `
  varying vec3 vFacing;
  varying vec3 vAt;
  varying float vLit;
  void main() {
    vec3 facing = normalize(vFacing);
    vec3 toEye = normalize(cameraPosition - vAt);
    // Lit from below by the lamps behind the cloth, and by the soft light in front of it.
    float under = pow(max(dot(facing, normalize(vec3(0.0, -0.75, 0.65))), 0.0), 4.0);
    float front = pow(max(dot(facing, normalize(vec3(0.0, 0.35, 0.9) + toEye)), 0.0), 40.0);
    gl_FragColor = vec4(vec3(1.0, 0.86, 0.66) * (0.012 + 0.16 * under + 0.35 * front) * (0.25 + 0.75 * vLit), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// The side walls: tall black panels, which take a little of the colour of the silk beside them.
const WALL = /* glsl */ `
  varying vec3 vAt;
  void main() {
    vec4 at = modelMatrix * vec4(position, 1.0);
    vAt = at.xyz;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`
const SPILL = /* glsl */ `
  uniform vec3 uSpill[${LENGTHS.length}];
  uniform vec2 uFrom[${LENGTHS.length}];
  uniform vec4 uMove[${LENGTHS.length}];
  varying vec3 vAt;
  void main() {
    vec3 light = vec3(0.0);
    for (int i = 0; i < ${LENGTHS.length}; i++) {
      float along = vAt.z - uFrom[i].y;
      float near = step(0.0, uFrom[i].x * vAt.x) / (1.0 + (along > 0.0 ? 0.22 : 0.7) * along * along);
      light += uSpill[i] * uMove[i].w * near;
    }
    light *= 0.05 * exp(-0.045 * (vAt.y - 4.4) * (vAt.y - 4.4));
    // Panels a pace wide, set a finger apart: a dark joint with the light on one lip of it.
    float panel = abs(fract(vAt.z / 1.525) - 0.5) * 1.525;
    float wide = fwidth(vAt.z);
    float joint = smoothstep(0.012, 0.012 + wide * 1.5, panel);
    float lip = 1.0 - smoothstep(0.02, 0.02 + wide * 2.0, panel);
    gl_FragColor = vec4(light * joint * (1.0 + 1.6 * lip), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

function railsOf() {
  const parts = []
  const add = (geometry, length, ring) => {
    const many = geometry.attributes.position.count
    const { from, shut, drawn, cloth, folds, z, index } = length
    for (const [name, value] of [["aHang", [from, z, from < 0 ? 1 : -1, RAIL]], ["aCut", [cloth, Math.abs(shut - from), Math.abs(drawn - from), folds]], ["aSelf", [index, (index * 0.618034) % 1, FALLS, length.loose ?? 1]], ["aRing", [ring, 0]]]) {
      geometry.setAttribute(name, new THREE.Float32BufferAttribute(Array.from({ length: many }, () => value).flat(), value.length))
    }
    geometry.deleteAttribute("uv")
    parts.push(geometry)
  }
  LENGTHS.forEach((length, index) => {
    const { z, folds, row } = length
    if (row !== LENGTHS[index - 1]?.row || z !== LENGTHS[index - 1].z) add(new THREE.CylinderGeometry(0.02, 0.02, HALL.wide * 2, 10, 1).rotateZ(Math.PI / 2).translate(0, RAIL + 0.07, z), { ...length, index }, -1)
    for (let ring = 0; ring < folds * 2; ring++) add(new THREE.TorusGeometry(0.042, 0.006, 3, 8).rotateY(Math.PI / 2), { ...length, index }, (ring + 0.5) / (folds * 2))
  })
  return mergeGeometries(parts)
}

function lengthsOf(row, columns, rows) {
  const geometry = new THREE.InstancedBufferGeometry()
  const points = []
  const faces = []
  // One row more than the cloth has: the strip along its foot.
  for (let r = 0; r <= rows + 1; r++) for (let c = 0; c <= columns; c++) points.push(c / columns, Math.min(r / rows, 1), r > rows ? 1 : 0)
  for (let r = 0; r <= rows; r++) for (let c = 0; c < columns; c++) {
    const i = r * (columns + 1) + c
    faces.push(i, i + columns + 1, i + 1, i + 1, i + columns + 1, i + columns + 2)
  }
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  geometry.setIndex(faces)
  const put = (name, size, of) => geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(row.flatMap(of)), size))
  put("aHang", 4, ({ from, z }) => [from, z, from < 0 ? 1 : -1, RAIL])
  put("aCut", 4, ({ from, shut, drawn, cloth, folds }) => [cloth, Math.abs(shut - from), Math.abs(drawn - from), folds])
  put("aSelf", 4, ({ index, loose = 1 }) => [index, (index * 0.618034) % 1, FALLS, loose])
  put("aClear", 3, ({ silk, heavy = 1 }) => SILKS[silk].clear.map((clear) => clear ** heavy))
  put("aBody", 4, ({ silk, heavy = 1 }) => [...SILKS[silk].body, Math.min(1, (heavy - 1) / 6)])
  put("aShine", 3, ({ silk }) => SILKS[silk].shine)
  put("aLamp", 4, ({ lamp, shut, z }) => lamp ?? [shut * 0.55, 4.2, z - 2.8, 8])
  geometry.instanceCount = row.length
  return geometry
}

export default function Silks({ lite }) {
  const hung = useRef([])
  const made = useMemo(() => {
    const move = { value: LENGTHS.map(() => new THREE.Vector4(0, 0, 0, 1)) }
    const band = { value: LENGTHS.map(() => -20) }
    const shared = { vertexShader: VERTEX, side: THREE.DoubleSide, uniforms: { uSeconds: SECONDS, uMove: move, uBand: band }, transparent: true, depthWrite: false }
    const dyes = { ...shared, fragmentShader: CLEAR, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor }
    const light = { ...shared, fragmentShader: GLEAM, blending: THREE.CustomBlending, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor }
    // Drawn in this order, row by row. The first only says how near the nearest layer is.
    const layers = [
      new THREE.ShaderMaterial({ ...shared, fragmentShader: "void main() { gl_FragColor = vec4(1.0); }", colorWrite: false, depthWrite: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }),
      new THREE.ShaderMaterial(dyes),
      new THREE.ShaderMaterial(light),
      new THREE.ShaderMaterial({ ...dyes, depthFunc: THREE.GreaterDepth, defines: { HIDDEN: "" } }),
    ]
    // Where the picture has no mirror, the image of each in the floor is drawn after its row.
    const images = lite ? [dyes, light].map((one) => new THREE.ShaderMaterial({ ...one, defines: { FLOOR: "" } })) : []
    const steel = new THREE.ShaderMaterial({ vertexShader: RINGS, fragmentShader: STEEL, uniforms: shared.uniforms })
    const named = LENGTHS.map((length, index) => ({ ...length, index }))
    // The dense one is seen from a pace away: it is as fine in the lighter picture.
    const cut = (row) => (row[0].heavy ? lengthsOf(row, row[0].fine, 28) : lengthsOf(row, Math.round((row[0].fine ?? 120) * (lite ? 0.6 : 1)), lite ? 18 : 22))
    const sets = ROWS.map((name) => cut(named.filter(({ row }) => row === name)))
    // No depth keeps the images in order, so those that hang one behind another go one by one.
    const inFloor = ROWS.map((name) => {
      const row = named.filter((length) => lite && length.row === name)
      return [...new Set(row.map(({ z }) => z))].sort((one, other) => one - other).map((z) => cut(row.filter((length) => length.z === z)))
    })
    const walls = new THREE.ShaderMaterial({ vertexShader: WALL, fragmentShader: SPILL, uniforms: { uSpill: { value: LENGTHS.map(({ silk }) => new THREE.Vector3(...SILKS[silk].body)) }, uFrom: { value: LENGTHS.map(({ from, z }) => new THREE.Vector2(Math.sign(from), z)) }, uMove: move } })
    return { move, band, swing: ROWS.map(() => new Float64Array(5)), layers, images, steel, rails: railsOf(), sets, inFloor, walls, wall: new THREE.PlaneGeometry(HALL.back - HALL.end, HALL.tall) }
  }, [lite])
  useEffect(() => () => {
    for (const thing of [...made.layers, ...made.images, made.steel, made.rails, made.walls, made.wall, ...made.sets, ...made.inFloor.flat()]) thing.dispose()
  }, [made])

  useFrame(({ camera }, delta) => {
    const { t, journey, still } = getRide()
    if (!journey) return
    camera.layers.enable(NEAR)
    const jump = still || made.journey !== journey || Math.abs(t - made.t) > 0.5
    made.journey = journey
    made.t = t
    ROWS.forEach((row, index) => {
      const { drawn, lit, band } = poseAt(journey, row, t)
      swing(made.swing[index], drawn, jump ? Infinity : Math.min(delta, 0.1))
      const [rail, middle, , hem] = made.swing[index]
      // A row that is dark, or behind the visitor, is not drawn at all.
      const hangs = hung.current[index]
      hangs.visible = lit > 0.001 && zOf(row) < camera.position.z + 0.5
      // The last pass would fall on a solid thing that stands before the silk, too.
      hangs.children[3].visible = zOf(row) > DRESS[2] && journey.id === "home"
      LENGTHS.forEach((length, at) => {
        if (length.row !== row) return
        made.move.value[at].set(rail, middle, hem, lit)
        made.band.value[at] = band
      })
    })
  }, -4)

  return (
    <group>
      <Gown lite={lite} level={poseAt} />
      <Bolts lite={lite} level={poseAt} />
      <mesh geometry={made.rails} material={made.steel} frustumCulled={false} />
      {[-1, 1].map((side) => (
        <mesh key={side} geometry={made.wall} material={made.walls} position={[side * HALL.wide, HALL.tall / 2, (HALL.back + HALL.end) / 2]} rotation-y={(-side * Math.PI) / 2} />
      ))}
      {made.sets.map((geometry, index) => (
        <group key={ROWS[index]} ref={(group) => void (hung.current[index] = group)}>
          {made.layers.map((material, layer) => (
            <mesh key={layer} geometry={geometry} material={material} frustumCulled={false} renderOrder={10 + index * 20 + layer} layers={layer === 3 ? NEAR : 0} />
          ))}
          {made.inFloor[index].map((image, at) => made.images.map((material, layer) => (
            <mesh key={`${at} ${layer}`} geometry={image} material={material} frustumCulled={false} renderOrder={14 + index * 20 + at * 2 + layer} />
          )))}
        </group>
      ))}
    </group>
  )
}
