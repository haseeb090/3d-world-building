// One level surface that gives back what stands over it: a wet street, a polished floor, a still
// pool, a lacquered table. The world is drawn a second time as it is seen in that surface, and
// whatever faces up at its height reads the picture: sharp where a thing meets the surface and
// softer the further off it stands, as rough as the surface itself is (surface.js `rough`), drawn
// out toward the visitor as lights are in wet tarmac, and moved by its bumps.
//
//   export const MIRROR = { y: 0, strength: 1, scale: 0.5, reach: 0.03 }
//     y         the height of the surface, in metres
//     strength  how much of the picture shows (1 as much as such a surface gives back)
//     scale     how fine it is drawn against the canvas: 0.5, or 1 for a pool like glass
//     reach     metres above and below y that still belong to the surface
//
// One a world: every one is the whole world drawn again. The lighter picture has none, and what
// shines there gives back the sky.
import * as THREE from "three"
import { THIN } from "./thin"

export const MIRROR = {
  on: false,
  drawing: false, // true while the world is drawn as the mirror sees it
  map: { value: null },
  depth: { value: null },
  matrix: { value: new THREE.Matrix4() },
  back: { value: new THREE.Matrix4() },
  set: { value: new THREE.Vector4(0, 0, 0.03, 540) }, // its height, how much shows now, its reach, px high
}

export const MIRROR_HEAD = /* glsl */ `
  uniform sampler2D uMirror;
  uniform highp sampler2D uMirrorDepth;
  uniform mat4 uMirrorMatrix;
  uniform mat4 uMirrorBack;
  uniform vec4 uMirrorSet;
  // How much of what is seen here is the mirror's.
  float journeyLevel(vec3 at, vec3 plain) {
    return uMirrorSet.y * (1.0 - smoothstep(uMirrorSet.z, uMirrorSet.z * 1.6, abs(at.y - uMirrorSet.x))) * smoothstep(0.93, 0.99, plain.y);
  }
  vec3 journeyReflected(vec3 at, vec3 facing, float rough) {
    vec4 place = uMirrorMatrix * vec4(at, 1.0);
    vec2 uv = place.xy / place.w;
    float far = distance(at, cameraPosition);
    // What stands there, and how far off it is: near its foot it is sharp.
    float off = 0.0;
    for (int i = 0; i < 3; i++) {
      vec2 here = uv + vec2(0.0, float(i - 1) * 0.02);
      vec4 seen = uMirrorBack * vec4(vec3(here, textureLod(uMirrorDepth, here, 0.0).r) * 2.0 - 1.0, 1.0);
      off += min(distance(seen.xyz / seen.w, at), 60.0) / 3.0;
    }
    float share = off / (off + far);
    // Bumps turn the way it looks, by more the further off the thing is.
    uv += facing.xz * vec2(0.9, -0.9) * share * 0.35;
    float wide = rough * rough * share;
    float lod = clamp(log2(max(1.0, wide * uMirrorSet.w * 0.9)), 0.0, 6.0);
    vec3 sum = vec3(0.0);
    float weigh = 0.0;
    for (int i = -3; i <= 3; i++) {
      float k = exp(-float(i * i) * 0.22);
      vec2 to = uv + vec2(float(i & 1) * 0.35 - 0.17, float(i)) * wide * vec2(0.5, 0.62);
      sum += k * textureLod(uMirror, clamp(to, 0.001, 0.999), lod).rgb;
      weigh += k;
    }
    return sum / weigh;
  }
`

export const mirrorUniforms = () => ({ uMirror: MIRROR.map, uMirrorDepth: MIRROR.depth, uMirrorMatrix: MIRROR.matrix, uMirrorBack: MIRROR.back, uMirrorSet: MIRROR.set })

const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)

// Sets it up. Gives back { draw(gl, scene, camera, width, height, off), dispose }: `off` on a machine
// that cannot keep up, where it shows nothing.
export function createMirror({ y = 0, strength = 1, scale = 0.5, reach = 0.03 } = {}) {
  MIRROR.on = true
  MIRROR.set.value.set(y, 0, reach, 540)
  const eye = new THREE.PerspectiveCamera()
  const turn = new THREE.Matrix4()
  const at = new THREE.Vector3()
  const to = new THREE.Vector3()
  const up = new THREE.Vector3()
  const plane = new THREE.Plane()
  const clip = new THREE.Vector4()
  const corner = new THREE.Vector4()
  let target = null
  return {
    draw(gl, scene, camera, width, height, off = false) {
      const w = Math.max(16, Math.round(width * scale))
      const h = Math.max(16, Math.round(height * scale))
      if (!target || target.width !== w || target.height !== h) {
        target?.depthTexture?.dispose()
        target?.dispose()
        target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthTexture: new THREE.DepthTexture(w, h) })
        MIRROR.map.value = target.texture
        MIRROR.depth.value = target.depthTexture
      }
      // Seen from under it, nothing is reflected.
      if (off || camera.position.y <= y + 0.01) {
        MIRROR.set.value.y = 0
        return
      }
      // The eye as far below the surface as the camera is above it, looking up as it looks down.
      turn.extractRotation(camera.matrixWorld)
      at.copy(camera.position)
      to.set(0, 0, -1).applyMatrix4(turn).add(at)
      up.set(0, 1, 0).applyMatrix4(turn)
      at.y = 2 * y - at.y
      to.y = 2 * y - to.y
      up.y = -up.y
      eye.position.copy(at)
      eye.up.copy(up)
      eye.lookAt(to)
      eye.near = camera.near
      eye.far = camera.far
      eye.updateMatrixWorld()
      eye.projectionMatrix.copy(camera.projectionMatrix)
      // What is under the surface is cut away (Lengyel's oblique near plane).
      plane.setFromNormalAndCoplanarPoint(up.set(0, 1, 0), to.set(0, y + 0.0003, 0)).applyMatrix4(eye.matrixWorldInverse)
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
      const p = eye.projectionMatrix.elements
      corner.set((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14])
      clip.multiplyScalar(2 / clip.dot(corner))
      p[2] = clip.x
      p[6] = clip.y
      p[10] = clip.z + 1
      p[14] = clip.w
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
      turn.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
      MIRROR.matrix.value.multiplyMatrices(BIAS, turn)
      MIRROR.back.value.copy(turn).invert()
      // Nothing in the mirror reads the mirror.
      MIRROR.set.value.y = 0
      MIRROR.set.value.w = h
      gl.setRenderTarget(target)
      MIRROR.drawing = true
      const { x, z } = THIN.dot.value
      Object.assign(THIN.dot.value, { x: (x * 1.5) / scale, z: Math.max(z, 4 - 3 * scale) })
      gl.render(scene, eye)
      Object.assign(THIN.dot.value, { x, z })
      MIRROR.drawing = false
      gl.setRenderTarget(null)
      MIRROR.set.value.y = strength
    },
    dispose() {
      MIRROR.on = false
      MIRROR.map.value = MIRROR.depth.value = null
      target?.depthTexture?.dispose()
      target?.dispose()
    },
  }
}
