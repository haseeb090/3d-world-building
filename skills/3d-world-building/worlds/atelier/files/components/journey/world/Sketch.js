"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { getRide } from "../store"
import { NOISE, added } from "./added"
import { CUT } from "./cut.data"
import { createMaterial } from "./style"
import { whole } from "./surfaces"
import { TABLE } from "./world"

// The tailor's drawing of the coat, in pencil on the pattern paper. The page's opening words stand on
// that sheet, and as they go it draws itself in their place, before the pieces get up from the table.
//
// Traced from the finished coat seen from the front: metres across from its middle and up from the
// floor. A line is how hard the pencil is pressed, and the points it runs through.
const [DRAWN, SCALE] = [[0.33, 0.6], 0.69] // when, on the ride's clock; and its size on the paper
const WIDE = 0.005 // half a ribbon, of which the line is the middle
const RULED = [
  [0.4, [0, 1.56], [0, 0.2]],
  ...[1.4955, 1.03, 0.2725].map((y) => [0.4, [-0.37, y], [0.37, y]]),
]
// The right-hand half, drawn along with its mirror image.
const BOTH = [
  [1, [0, 1.491], [0.045, 1.4945], [0.076, 1.496], [0.092, 1.486], [0.11, 1.466], [0.132, 1.452], [0.155, 1.441], [0.164, 1.413]],
  [1, [0.155, 1.4415], [0.186, 1.432], [0.216, 1.413], [0.236, 1.398], [0.248, 1.37], [0.256, 1.31], [0.27, 1.22], [0.287, 1.12], [0.305, 1.04], [0.314, 0.992], [0.309, 0.95]],
  [0.7, [0, 1.455], [0.04, 1.458], [0.076, 1.466]],
  [0.8, [0.076, 1.466], [0.072, 1.448], [0.088, 1.424], [0.104, 1.402], [0.117, 1.382]],
  [1, [0.164, 1.413], [0.146, 1.405], [0.129, 1.396], [0.117, 1.382]],
  [1, [0.117, 1.382], [0.14, 1.387], [0.164, 1.395]],
  [0.8, [0.217, 1.412], [0.214, 1.375], [0.198, 1.332], [0.185, 1.3], [0.179, 1.25], [0.18, 1.2]],
  [1, [0.18, 1.2], [0.188, 1.13], [0.188, 1.06], [0.183, 1], [0.188, 0.958], [0.2, 0.936]],
  [0.6, [0.187, 1.302], [0.203, 1.284], [0.207, 1.24], [0.204, 1.17], [0.212, 1.08], [0.222, 1.01], [0.224, 0.952]],
  [1, [0.18, 1.2], [0.17, 1.145], [0.157, 1.09], [0.151, 1.056]],
  [0.8, [0.185, 1.3], [0.15, 1.25], [0.117, 1.2], [0.099, 1.15], [0.087, 1.1], [0.0755, 1.054]],
  [1, [0.2, 0.936], [0.214, 0.947], [0.25, 0.949], [0.3, 0.9495], [0.3165, 0.938], [0.312, 0.905], [0.302, 0.868], [0.291, 0.838], [0.27, 0.8255], [0.246, 0.823], [0.215, 0.834], [0.2, 0.855], [0.19, 0.888], [0.2, 0.936]],
  [0.8, ...ring(0.2465, 0.86, 0.046, 0.0315)],
  [1, [0.158, 1], [0.17, 0.955], [0.187, 0.908]],
  [1, [0.202, 0.84], [0.22, 0.775], [0.242, 0.68], [0.262, 0.55], [0.286, 0.405], [0.309, 0.271]],
  [0.5, [0.183, 0.775], [0.184, 0.6], [0.193, 0.44], [0.2, 0.276]],
  [1, [0.309, 0.271], [0.25, 0.2735], [0.2, 0.275], [0.155, 0.279]],
  [1, [0.161, 1.062], [0.1615, 0.998]],
]
// What is not the same on both sides: the right front lies over the left, and the belt is tied.
const ONE = [
  [1, [-0.164, 1.395], [-0.15, 1.35], [-0.119, 1.287], [-0.076, 1.231], [-0.022, 1.172], [0.03, 1.124], [0.0745, 1.091]],
  [1, [0.164, 1.395], [0.15, 1.35], [0.117, 1.287], [0.076, 1.236], [0.035, 1.191]],
  [1, [-0.072, 1.448], [-0.038, 1.36], [0, 1.268], [0.038, 1.178], [0.0745, 1.091], [0.0755, 1.056]],
  [0.8, [0.072, 1.448], [0.038, 1.36], [0, 1.268]],
  [1, [-0.16, 1.056], [-0.08, 1.053], [0, 1.047]],
  [1, [0.041, 1.047], [0.09, 1.053], [0.16, 1.056]],
  [1, [-0.16, 1.003], [-0.08, 1], [0, 1.003]],
  [1, [0.076, 1], [0.12, 1.0015], [0.16, 1.003]],
  [1, [0, 1.003], [-0.001, 1.03], [0, 1.058]],
  [1, [0, 1.058], [0.02, 1.0565], [0.04, 1.058]],
  [1, [0.04, 1.058], [0.043, 1.02], [0.0445, 0.97]],
  [1, [0, 1.003], [-0.006, 0.93], [-0.012, 0.78], [-0.018, 0.643]],
  [1, [-0.018, 0.643], [0.007, 0.626]],
  [1, [0.007, 0.626], [0.033, 0.643]],
  [1, [0.033, 0.643], [0.04, 0.8], [0.0455, 0.97]],
  [1, [0.044, 1.03], [0.074, 1.004], [0.097, 0.955], [0.112, 0.86], [0.138, 0.7]],
  [1, [0.138, 0.7], [0.114, 0.681]],
  [1, [0.114, 0.681], [0.087, 0.694]],
  [1, [0.087, 0.694], [0.067, 0.85], [0.054, 0.945], [0.0455, 0.97]],
  [1, [-0.078, 0.891], [-0.135, 0.878], [-0.189, 0.863]],
  [1, [-0.189, 0.863], [-0.19, 0.83], [-0.182, 0.808]],
  [1, [-0.182, 0.808], [-0.135, 0.824], [-0.09, 0.834], [-0.077, 0.846], [-0.078, 0.891]],
  [1, [0.111, 0.885], [0.15, 0.876], [0.194, 0.863]],
  [1, [0.194, 0.863], [0.193, 0.835], [0.187, 0.81]],
  [1, [0.187, 0.81], [0.15, 0.822], [0.118, 0.83]],
  [0.8, [-0.076, 1], [-0.086, 0.94], [-0.093, 0.888]],
  [0.8, [-0.1, 0.83], [-0.12, 0.68], [-0.14, 0.49], [-0.161, 0.28]],
  [0.8, [0.121, 0.69], [0.134, 0.5], [0.149, 0.28]],
  [1, [0.0985, 0.686], [0.108, 0.49], [0.118, 0.284]],
  [1, [-0.161, 0.28], [-0.06, 0.2765], [0.04, 0.277], [0.118, 0.284]],
  // (The two buttons under the belt's end are not seen.)
  ...[0, 1, 2, 4].flatMap((index) => {
    const [x, y, , , , , r] = CUT.buttons[index]
    return [[0.9, ...ring(x, y, r * 0.85)], [0.9, [x - 0.0035, y], [x + 0.0035, y]]]
  }),
]

function ring(x, y, r, high = r) {
  return Array.from({ length: 13 }, (_, i) => [x + r * Math.sin((i / 6) * Math.PI), y + high * Math.cos((i / 6) * Math.PI)])
}

function sketchGeometry() {
  const [points, pencil, index] = [[], [], []]
  const order = [...RULED.map((line) => [line]), ...BOTH.map((line) => [line, [line[0], ...line.slice(1).map(([x, y]) => [-x, y])]]), ...ONE.map((line) => [line])]
  order.forEach((lines, turn) => lines.forEach(([hard, ...through]) => {
    const line = new THREE.CatmullRomCurve3(through.map(([x, y]) => new THREE.Vector3(x * SCALE, 0, (0.884 - y) * SCALE)), false, "centripetal")
    const steps = Math.max(4, Math.ceil(line.getLength() / 0.006))
    for (let i = 0; i <= steps; i++) {
      const u = i / steps
      const [at, way] = [line.getPointAt(u), line.getTangentAt(u)]
      for (const side of [-1, 1]) {
        points.push(at.x - way.z * WIDE * side, 0, at.z + way.x * WIDE * side)
        // Across the line, half its width (it is put down and lifted lightly), when it is drawn, and how dark.
        pencil.push(WIDE * side, (0.0009 + 0.0008 * hard) * (0.6 + 0.4 * Math.sqrt(Math.sin(Math.PI * Math.min(1, Math.max(0, u))) + 1e-9)), (0.8 * turn) / order.length + 0.2 * u, 0.3 + 0.65 * hard)
      }
      if (!i) continue
      const last = points.length / 3 - 1
      index.push(last - 3, last - 2, last - 1, last - 2, last, last - 1)
    }
  }))
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(points.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(points.map(() => 1), 3))
  geometry.setAttribute("aPencil", new THREE.Float32BufferAttribute(pencil, 4))
  geometry.setIndex(index)
  return whole(geometry)
}

function sketchMaterial(uDrawn) {
  const own = createMaterial("matte", { transparent: true, depthWrite: false })
  own.color.set("#26352d")
  return added(own, { uDrawn }, "atelier-sketch", (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aPencil;\nvarying vec4 vPencil;\nvarying vec2 vSheet;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vPencil = aPencil;\n  vSheet = position.xz;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec4 vPencil;\nvarying vec2 vSheet;\nuniform float uDrawn;\n${NOISE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
  {
    float px = fwidth(vPencil.x);
    float line = clamp((vPencil.y - abs(vPencil.x)) / px + 0.5, 0.0, 1.0) * min(1.0, 2.0 * vPencil.y / px);
    // The paper's tooth takes more of the lead here and less there.
    line *= vPencil.w * (0.72 + 0.28 * coatNoise(vSheet * 320.0 + 40.0)) * smoothstep(vPencil.z, vPencil.z + 0.02, uDrawn);
    if (line < 0.004) discard;
    diffuseColor.a *= line;
  }`)
  })
}

// On a tall window the table is seen from its end, and low: the drawing is turned to face that way, and
// drawn out a little so that it does not look squat.
export default function Sketch({ phone }) {
  const [geometry, material, drawn] = useMemo(() => {
    const uDrawn = { value: 0 }
    return [sketchGeometry(), sketchMaterial(uDrawn), uDrawn]
  }, [])
  useEffect(() => () => [geometry, material].forEach((thing) => thing.dispose()), [geometry, material])
  useFrame(() => {
    const { journey, t } = getRide()
    const now = journey?.coat ? journey.coat(t) : t
    drawn.value = 1.03 * THREE.MathUtils.clamp((now - DRAWN[0]) / (DRAWN[1] - DRAWN[0]), 0, 1)
  }, -4)
  const [x, z, turn, long] = phone ? [-1.68, -0.09, -Math.PI / 2, 1.2] : [-1.55, 0.21, 0, 1]
  return <mesh geometry={geometry} material={material} position={[TABLE.lay[0] + x, TABLE.top + 0.0026, TABLE.lay[1] + z]} rotation-y={turn} scale-z={long} receiveShadow />
}
