"use client"

import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { hub } from "../effects/hub"
import { getRide } from "../store"
import { buildAhead } from "./once"
import { PICTURE } from "./Picture"

// What the effects kit adds to how the scene takes a picture (world/Picture.js):
//   before   while a change of page pushes on toward a doorway (passage/Passage.js), the camera
//            walks on first;
//   after    the page's pictures over it (world/Pictures.js), where the page has any.
// With no pictures and no leave, a picture is the same as without the kit.
const PUSH = 0.42 // seconds the camera walks on toward a doorway before the next page

export default function Overlay() {
  const made = useMemo(() => ({ point: new THREE.Vector3(), from: new THREE.Quaternion(), facing: new THREE.Quaternion(), leaving: null, start: 0 }), [])

  useEffect(() => {
    PICTURE.before = ({ camera, size, clock }) => {
      const journey = getRide().journey
      // A push: the camera walks on toward the doorway, gathering pace as a step through a door
      // does, and turns to face it. The world's own scene put it on its rail for this picture; the
      // walk is laid over that, and the next picture starts from the rail again.
      const leave = hub.leave
      if (leave?.by === "push" && leave.journey === journey && leave.toward) {
        if (made.leaving !== leave) {
          made.leaving = leave
          made.start = clock.elapsedTime
        }
        const u = Math.min(1, (clock.elapsedTime - made.start) / PUSH)
        const go = u * u
        made.point.fromArray(leave.toward)
        camera.position.lerp(made.point, go * 0.7)
        made.from.copy(camera.quaternion)
        camera.lookAt(made.point)
        made.facing.copy(camera.quaternion)
        camera.quaternion.copy(made.from).slerp(made.facing, Math.min(1, go * 1.6))
        camera.updateMatrixWorld()
      }
      // Where an iris would close: the point a journey leaves toward, on screen.
      if (journey?.leave?.toward) {
        const point = made.point.fromArray(journey.leave.toward).project(camera)
        hub.aim = point.z < 1 && Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1 ? [((point.x + 1) / 2) * size.width, ((1 - point.y) / 2) * size.height] : null
      } else hub.aim = null
    }
    PICTURE.after = ({ gl, camera }) => {
      if (!hub.overlay?.children.some((mesh) => mesh.visible)) return
      const clear = gl.autoClear
      gl.autoClear = false
      gl.render(hub.overlay, camera)
      gl.autoClear = clear
    }
    const built = buildAhead(() => hub.overlay, true)
    return () => {
      PICTURE.before = PICTURE.after = null
      hub.aim = null
      built()
    }
  }, [made])
  return null
}
