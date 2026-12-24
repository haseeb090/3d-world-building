"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { getRide } from "../store"
import { band, bodice, collar, onForm, unpack } from "./cut"
import { DRAPE } from "./drape"
import { createSatin, sheet } from "./satin"
import { BOXES, DRESS, SILKS } from "./world"

// The dress on its stand, made from the crimson: it turns a little as the page is read and goes on
// turning, slowly, when nothing else moves.

const surface = (point, columns, rows, silk) => {
  const at = new Float32Array((rows + 1) * columns * 3)
  const shade = new Uint8Array((rows + 1) * columns)
  for (let r = 0; r <= rows; r++) for (let c = 0; c < columns; c++) {
    const [x, y, z, open = 1] = point(c / columns, r / rows)
    at.set([x, y, z], (r * columns + c) * 3)
    shade[r * columns + c] = open * 255
  }
  return sheet({ at, columns, rows, silk, shade })
}

export default function Gown({ lite, level }) {
  const group = useRef()
  const made = useMemo(() => {
    const fine = lite ? 0.6 : 1
    const n = (many) => Math.round(many * fine)
    const parts = [
      sheet({ ...unpack(DRAPE), across: 9 }),
      surface((s, v) => bodice(s, 1 - v), n(280), n(30), 1),
      surface(collar, n(180), n(40), 1),
      surface(band, n(140), n(14), 1),
      surface((s, v) => onForm(s * Math.PI * 2, 1.672 - 0.32 * v), 48, 36, 0),
    ]
    const geometry = mergeGeometries(parts)
    parts.forEach((part) => part.dispose())
    // The lighter picture's floor has no mirror: there it is drawn again in the polish.
    const materials = [{}, ...(lite ? [{ defines: { FLOOR: "" } }] : [])].map((more) => createSatin(SILKS.gown, BOXES, more))
    return { geometry, materials }
  }, [lite])
  useEffect(() => () => {
    made.geometry.dispose()
    made.materials.forEach((material) => material.dispose())
  }, [made])

  useFrame((state) => {
    const { journey, t } = getRide()
    if (!journey) return
    const { lit, turn } = level(journey, "gown", t)
    group.current.visible = lit > 0.001
    group.current.rotation.y = turn + 0.3 * Math.sin(state.clock.elapsedTime * 0.1)
    for (const { uniforms } of made.materials) uniforms.uLit.value = lit
  }, -4)

  return (
    <group ref={group} position={DRESS}>
      {made.materials.map((material, index) => <mesh key={index} geometry={made.geometry} material={material} frustumCulled={false} />)}
    </group>
  )
}
