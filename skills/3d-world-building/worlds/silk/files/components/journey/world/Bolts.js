"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { getRide } from "../store"
import { unpack } from "./cut"
import { FALL } from "./fall"
import { FLOOR } from "./floor"
import { createSatin, sheet } from "./satin"
import { BOARDS, BOLTS, SILKS, TABLE, TABLE_BOXES } from "./world"

// The silks as they come, on their rolls, and one of them running off its roll, down the table,
// over the edge and out on the floor. How many metres are off is the pose `bolt: { run }`.

// The cloth lies as it came to rest, and is there as far as it has run.
const RUNNING = /* glsl */ `
  #define WIDE ${BOLTS[0].long.toFixed(2)}
  ${FLOOR}
  uniform float uRun;
  attribute vec3 aDown;
  attribute vec3 aKind;
  attribute vec4 aOver;
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vDown;
  varying vec3 vKind;
  varying vec4 vOver;
  void main() {
    vec4 at = modelMatrix * vec4(position, 1.0);
    vAt = at.xyz;
    vFacing = normal;
    vDown = aDown;
    vKind = vec3(aKind.xy, min(uRun - aOver.y, 0.0));
    vOver = vec4(aOver.xyz, min(uRun - aOver.y, min(aOver.x, WIDE - aOver.x)));
    #ifdef FLOOR
      // The table hides what lies on it from the floor.
      vKind.z = min(vKind.z, ${(TABLE.top - 0.03).toFixed(2)} - vAt.y);
    #endif
    gl_Position = projectionMatrix * viewMatrix * vec4(drawnAt(vAt), 1.0);
  }
`
const SHADOW = "varying vec3 vKind; void main() { if (vKind.z < 0.0) discard; gl_FragColor = vec4(1.0); }"

// The table in the polish of the lighter picture (floor.js): black, and it hides what is behind it.
const UNDER = /* glsl */ `
  ${FLOOR}
  void main() {
    gl_Position = projectionMatrix * viewMatrix * vec4(drawnAt(vec3(position.x, max(position.y, 0.004), position.z)), 1.0);
  }
`
// Its boards touch there, or the light behind would show between them.
const boards = () => mergeGeometries(BOARDS.map(({ size: [wide, tall, long], at: [x, y, z] }) => new THREE.BoxGeometry(wide + 0.006, tall, long).translate(x, y + tall / 2, z)))

// A roll of cloth lying along x: wound a little loosely, so that its face has slack in it, its ends
// show every turn, and the edge of the last turn lies along the top.
function rolled({ radius, long, seed }) {
  const [around, rows, ends] = [112, 40, 14]
  const wave = (a) => Math.sin(a + seed * 9)
  // From one end to the other: out over the wound edges, along the face, and in again.
  const end = Array.from({ length: ends + 1 }, (_, i) => [0.5, 1 - (0.68 * i) / ends, 0.004 * wave(i * 2.3) + 0.003 * wave(i * 0.9 + 2)])
  const face = Array.from({ length: rows + 1 }, (_, i) => [i / rows - 0.5, 1, 0])
  const profile = [...end.slice().reverse().map(([x, r, off]) => [-x, r, -off, 1]), ...face, ...end.map((one) => [...one, 1])]
  const wide = around + 1
  const at = []
  const kind = []
  for (const [x, r, off, wound = 0] of profile) for (let a = 0; a <= around; a++) {
    const edge = 0.7 + 0.1 * wave(x * 5) + 0.05 * wave(x * 13 + 1) // where the last turn ends
    const turn = (a / around) * Math.PI * 2 + edge
    const slack = 0.0016 * wave(x * 11 + 2 * turn) + 0.0016 * wave(x * 27 - 3 * turn + 2) + 0.001 * wave(x * 58 + 4 * turn + 2 * Math.sin(9 * x))
    const lap = 0.005 * (1 - a / around)
    const out = radius * r + (wound ? 0 : slack) + lap * r
    at.push(x * long + off, out * Math.cos(turn), out * Math.sin(turn))
    kind.push(1, wound ? 0.8 : 0.45 + 0.55 * Math.min(1, (a / around) * 14 + 0.1), wound ? 1 + r * 20 + a / around : 0)
  }
  const faces = []
  for (let r = 0; r < profile.length - 1; r++) for (let a = 0; a < around; a++) {
    const i = r * wide + a
    faces.push(i, i + 1, i + wide, i + 1, i + wide + 1, i + wide)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(at, 3))
  geometry.setAttribute("aKind", new THREE.Float32BufferAttribute(kind, 3))
  // The shine runs the length of the roll.
  geometry.setAttribute("aDown", new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 ? 0 : 1)), 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

// The tube each is wound on, hollow, a finger longer than the cloth is wide.
function core({ radius, long }) {
  const [out, inside, half] = [radius * 0.33, radius * 0.24, long / 2 + 0.03]
  const tube = new THREE.LatheGeometry([[inside, -half + 0.1], [inside, -half], [out, -half], [out, half], [inside, half], [inside, half - 0.1]].map(([r, y]) => new THREE.Vector2(r, y)), 40).toNonIndexed().rotateZ(Math.PI / 2)
  tube.computeVertexNormals()
  tube.deleteAttribute("uv")
  const many = tube.attributes.position.count
  tube.setAttribute("aDown", new THREE.Float32BufferAttribute(Array.from({ length: many * 3 }, (_, i) => (i % 3 ? 0 : 1)), 3))
  tube.setAttribute("aKind", new THREE.Float32BufferAttribute(Array.from({ length: many * 3 }, (_, i) => [0, 1, 0][i % 3]), 3))
  tube.setIndex(Array.from({ length: many }, (_, i) => i))
  return tube
}

// Rolled, or lying on a table, no light comes through it: it is darker, and all in its shine.
const lying = (silk, gloss) => ({ ...SILKS[silk], body: SILKS[silk].body.map((part) => part * 0.62), gloss })

export default function Bolts({ lite, level }) {
  const group = useRef()
  const roll = useRef()
  const made = useMemo(() => {
    const rolls = BOLTS.map((bolt, index) => {
      const parts = [rolled({ ...bolt, seed: index * 0.37 }), core(bolt)]
      const geometry = mergeGeometries(parts)
      parts.forEach((part) => part.dispose())
      return { ...bolt, geometry, material: createSatin(lying(bolt.silk, 1), TABLE_BOXES) }
    })
    const lain = unpack(FALL)
    const strip = sheet({ ...lain, columns: lain.columns - 1, closed: false, across: BOLTS[0].long })
    const uniforms = { uRun: { value: 0 } }
    const running = [{}, ...(lite ? [{ defines: { FLOOR: "" }, polygonOffset: true, polygonOffsetUnits: -8 }] : [])].map((more) => createSatin(lying(BOLTS[0].silk, 0.8), TABLE_BOXES, { vertexShader: RUNNING, uniforms, ...more }))
    const shadow = new THREE.ShaderMaterial({ vertexShader: RUNNING, fragmentShader: SHADOW, uniforms, side: THREE.DoubleSide })
    const black = { fragmentShader: "void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); }", side: THREE.DoubleSide }
    const table = lite && { geometry: boards(), material: new THREE.ShaderMaterial({ vertexShader: UNDER, defines: { FLOOR: "" }, ...black }) }
    return { rolls, strip, running, shadow, table, run: uniforms.uRun }
  }, [lite])
  useEffect(() => () => {
    for (const { geometry, material } of [...made.rolls, ...(made.table ? [made.table] : [])]) {
      geometry.dispose()
      material.dispose()
    }
    for (const thing of [made.strip, made.shadow, ...made.running]) thing.dispose()
  }, [made])

  useFrame(() => {
    const { journey, t } = getRide()
    if (!journey) return
    group.current.visible = journey.id !== "home"
    made.run.value = level(journey, "bolt", t).run
    roll.current.rotation.x = made.run.value / BOLTS[0].radius
  }, -4)

  return (
    <group ref={group}>
      {made.rolls.map(({ silk, at, turn, geometry, material }, index) => (
        <group key={silk} position={at} rotation-y={turn}>
          <mesh ref={index ? undefined : roll} geometry={geometry} material={material} castShadow />
        </group>
      ))}
      {made.table && <mesh geometry={made.table.geometry} material={made.table.material} frustumCulled={false} />}
      {made.running.map((material, index) => <mesh key={index} geometry={made.strip} material={material} customDepthMaterial={made.shadow} position={[0, 0, TABLE.near]} castShadow={!index} frustumCulled={false} />)}
    </group>
  )
}
