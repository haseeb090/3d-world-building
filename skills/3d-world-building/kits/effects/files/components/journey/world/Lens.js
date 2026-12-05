"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { hub } from "../effects/hub"
import { BLUR_SHARE, lensAt, lensOn } from "../effects/lens"
import { getRide } from "../store"

// The effects kit draws the picture itself, in three steps, each only when it has something to
// do:
//   1. the world, straight to the screen as the stage always drew it; or, where the page's
//      journey gives a `lens` and its blur is above nothing, into a picture of its own and then
//      to the screen through the lens (one extra pass);
//   2. the page's pictures over it (world/Pictures.js), where the page has any;
//   3. and while a change of page pushes on toward a doorway (passage/Passage.js), the camera
//      walks on first.
// Being drawn here means react-three-fiber leaves the drawing to this one place (a frame
// subscriber with a priority above 0). It runs only when the stage asks for a picture
// (frameloop "never", state.advance), and the shadows are worked out by the world's own render
// exactly as before: only when world/Scene.js said they were due. With no lens, no pictures and
// no leave, a picture is the same as without the kit.
//
// The lens. A journey says what it is focused on and how soft the rest is:
//   lens: { focus: [[t, metres or [x, y, z]], ...], blur: [[t, 0..1], ...] }
// Focus is how far along the view the sharp plane stands, or a point in the world that stands in
// it (measured as the camera moves). Blur 1 is the most: a share of the canvas's height
// (BLUR_SHARE). Nothing is drawn through the lens in `lite`, once the machine has shown it needs
// the lighter picture (`getRide().light`), or for reduced motion: there the world is sharp.

const VERTEX = /* glsl */ `
precision highp float;
in vec3 position;
out vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

// One pass, gathered in a spiral: each point takes in the points round it whose own blur reaches
// it. A sharp thing in front of a soft wall keeps its edge (what lies behind may not spread over
// it further than its own blur), and a soft thing in front spreads over what is behind it.
// (After Dennis Gustafsson's single-pass depth of field.)
const FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D uColor;
uniform sampler2D uDepth;
uniform vec2 uTexel;
uniform float uNear;
uniform float uFar;
uniform float uFocus;
uniform float uMost; // px of blur at the most
uniform float uStep;
in vec2 vUv;
out vec4 outColor;
float along(vec2 at) {
  float depth = texture(uDepth, at).x;
  return uNear * uFar / (uFar - depth * (uFar - uNear));
}
float spread(float z) {
  return uMost * clamp(abs(z - uFocus) / z * 1.4, 0.0, 1.0);
}
vec3 toScreen(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
void main() {
  vec3 sum = texture(uColor, vUv).rgb;
  float z = along(vUv);
  float own = spread(z);
  float count = 1.0;
  float radius = uStep;
  float angle = 0.0;
  for (int i = 0; i < 64; i++) {
    if (radius >= uMost) break;
    vec2 at = vUv + vec2(cos(angle), sin(angle)) * uTexel * radius;
    vec3 colour = texture(uColor, at).rgb;
    float there = along(at);
    float reach = spread(there);
    if (there > z) reach = min(reach, own * 2.0);
    sum += mix(sum / count, colour, smoothstep(radius - 0.5, radius + 0.5, reach));
    count += 1.0;
    angle += 2.39996323;
    radius += uStep / radius;
  }
  outColor = vec4(toScreen(sum / count), 1.0);
}
`

const PUSH = 0.42 // seconds the camera walks on toward a doorway before the next page

export default function Lens({ lite }) {
  const made = useMemo(() => {
    const material = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uColor: { value: null },
        uDepth: { value: null },
        uTexel: { value: new THREE.Vector2() },
        uNear: { value: 0.3 },
        uFar: { value: 1000 },
        uFocus: { value: 10 },
        uMost: { value: 0 },
        uStep: { value: 1 },
      },
      depthTest: false,
      depthWrite: false,
    })
    const geometry = new THREE.PlaneGeometry(2, 2)
    const quad = new THREE.Mesh(geometry, material)
    quad.frustumCulled = false
    return {
      material,
      geometry,
      pass: new THREE.Scene().add(quad),
      target: null,
      size: new THREE.Vector2(),
      point: new THREE.Vector3(),
      from: new THREE.Quaternion(),
      facing: new THREE.Quaternion(),
      leaving: null,
      start: 0,
    }
  }, [])
  useEffect(
    () => () => {
      made.target?.depthTexture?.dispose()
      made.target?.dispose()
      made.material.dispose()
      made.geometry.dispose()
      hub.aim = null
    },
    [made]
  )

  useFrame((state) => {
    const { gl, scene, camera, size } = state
    const ride = getRide()
    const journey = ride.journey
    const clock = state.clock.elapsedTime

    // A push: the camera walks on toward the doorway, gathering pace as a step through a door
    // does, and turns to face it. The world's own scene put it on its rail for this picture; the
    // walk is laid over that, and the next picture starts from the rail again.
    const leave = hub.leave
    if (leave?.by === "push" && leave.journey === journey && leave.toward) {
      if (made.leaving !== leave) {
        made.leaving = leave
        made.start = clock
      }
      const u = Math.min(1, (clock - made.start) / PUSH)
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

    // Focus is measured along the view, as the depth the pass reads is.
    const depth = (point) => -made.point.fromArray(point).applyMatrix4(camera.matrixWorldInverse).z
    const { focus, blur } = lensAt(journey?.lens, ride.t, depth)
    if (!lensOn(blur, { lite, light: ride.light, still: ride.still })) {
      gl.render(scene, camera)
    } else {
      const { x, y } = gl.getDrawingBufferSize(made.size)
      if (!made.target || made.target.width !== x || made.target.height !== y) {
        made.target?.depthTexture?.dispose()
        made.target?.dispose()
        // Kept in linear light at half float, as the screen would be before its last step, and
        // with the canvas's own antialiasing.
        made.target = new THREE.WebGLRenderTarget(x, y, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(x, y) })
      }
      const most = blur * BLUR_SHARE * y
      const u = made.material.uniforms
      u.uColor.value = made.target.texture
      u.uDepth.value = made.target.depthTexture
      u.uTexel.value.set(1 / x, 1 / y)
      u.uNear.value = camera.near
      u.uFar.value = camera.far
      u.uFocus.value = focus
      u.uMost.value = most
      // About fifty samples whatever the blur: the spiral's step grows with its reach.
      u.uStep.value = Math.max(0.5, (most * most) / 100)
      gl.setRenderTarget(made.target)
      gl.render(scene, camera)
      gl.setRenderTarget(null)
      gl.render(made.pass, camera)
    }
    if (hub.overlay?.children.some((mesh) => mesh.visible)) {
      const clear = gl.autoClear
      gl.autoClear = false
      gl.render(hub.overlay, camera)
      gl.autoClear = clear
    }
  }, 1)

  // The lens's material stands in the scene, never shown, so that it is compiled under the
  // loader with everything else and the first stop with a blur does not wait for it.
  return <mesh geometry={made.geometry} material={made.material} visible={false} frustumCulled={false} />
}
