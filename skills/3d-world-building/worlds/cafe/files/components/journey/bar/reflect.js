// What polished things give back. The world's own reflections (world/bounce.js) are made of cells a
// hand wide, which is right for tile and marble; a chrome boiler shows the room itself. So the room
// is seen once, from where the machine stands, into a small cube of pictures: what is built, in a
// plain light of its own (the sun through the arches worked out by hand, the windows' daylight, the
// lamps), and everything polished on the bar looks its reflections up there. It is one shader and
// six small pictures as the page loads, the same in the lighter picture as in the full one.
import * as THREE from "three"
import { drawOnce } from "../world/once"
import { COUNTER, MACHINE, ROOM, WINDOWS } from "./room"

export const SEEN = {
  map: { value: null },
  at: { value: new THREE.Vector3() },
  low: { value: new THREE.Vector3(ROOM.west, COUNTER.high, ROOM.back - 3) },
  high: { value: new THREE.Vector3(ROOM.east, ROOM.high, ROOM.front) },
}
const SIDE = 512

// The windows as a shader knows them, and whether the sun comes through one to a point.
const SUNLIT = /* glsl */ `
  float sunThrough(vec3 at, vec3 sun) {
    float t = (${(ROOM.west - WINDOWS.thick * 0.6).toFixed(3)} - at.x) / sun.x;
    if (t <= 0.0) return 0.0;
    vec3 p = at + sun * t;
    float open = 0.0;
    ${WINDOWS.at.map((z) => `open = max(open, sunWindow(vec2(p.z - ${z.toFixed(3)}, p.y)));`).join("\n    ")}
    return open;
  }
`
const WINDOW = /* glsl */ `
  float sunWindow(vec2 q) {
    float soft = 0.012;
    float half1 = ${(WINDOWS.wide / 2 - 0.055).toFixed(3)};
    float open = smoothstep(0.0, soft, half1 - abs(q.x)) * smoothstep(0.0, soft, q.y - ${(WINDOWS.sill + 0.06).toFixed(3)});
    float up = q.y - ${WINDOWS.spring.toFixed(3)};
    if (up > 0.0) {
      float r = length(vec2(q.x, up));
      open *= smoothstep(0.0, soft, half1 - r) * smoothstep(0.0, soft, abs(r - 0.404) - 0.016);
      if (r > 0.42) open *= smoothstep(0.0, soft, min(abs(q.x), min(abs(q.x - up), abs(q.x + up)) * 0.7071) - 0.014);
    } else {
      open *= smoothstep(0.0, soft, abs(abs(q.x) - 0.29) - 0.016);
    }
    open *= smoothstep(0.0, soft, min(abs(q.y - 1.235), abs(q.y - 1.955)) - 0.015) * smoothstep(0.0, soft, abs(up + 0.02) - 0.03);
    return open;
  }
`

export const SUNLIT_GLSL = WINDOW + SUNLIT

const VERTEX = /* glsl */ `
  attribute float aGlow;
  attribute vec4 aSurf;
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vPaint;
  varying float vGlow;
  varying float vMetal;
  void main() {
    vec4 at = modelMatrix * vec4(position, 1.0);
    vAt = at.xyz;
    vFacing = mat3(modelMatrix) * normal;
    vPaint = color;
    vGlow = aGlow;
    vMetal = aSurf.z < 127.5 ? aSurf.z / 127.0 : 0.0;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`
const FRAGMENT = /* glsl */ `
  uniform vec3 uSun;
  uniform vec3 uSunColour;
  uniform vec3 uDay;
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vPaint;
  varying float vGlow;
  varying float vMetal;
  ${SUNLIT_GLSL}
  void main() {
    vec3 n = normalize(vFacing);
    // Daylight from each window, as a bright sheet, and what is left of it everywhere.
    vec3 light = uDay * (0.24 + 0.04 * n.y) + uSunColour * 0.05 * max(-n.y, 0.0);
    ${WINDOWS.at.map((z) => `{
      vec3 to = vec3(${ROOM.west.toFixed(2)}, 1.95, ${z.toFixed(2)}) - vAt;
      float far = dot(to, to);
      to *= inversesqrt(far);
      light += uDay * 2.4 * max(dot(n, to) * 0.85 + 0.15, 0.0) * max(-to.x, 0.0) * 5.0 / (far + 5.0);
    }`).join("\n    ")}
    light += uSunColour * max(dot(n, uSun), 0.0) * sunThrough(vAt, uSun);
    gl_FragColor = vec4(vPaint * light / 3.1416 * mix(1.0, 0.7, vMetal) + vPaint * vGlow * 1.6, 1.0);
  }
`
// The cube, and how it is drawn (Bar.js has it done as the scene loads, and again once what is outside has
// come). `geometry` is what is built, `sun` the way to the sun, `street` what is outside its windows.
export function roomSeen(geometry, { sun, sunColour, day, street }) {
  const uniforms = { uSun: { value: sun }, uSunColour: { value: sunColour }, uDay: { value: day } }
  const paint = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms, vertexColors: true })
  const target = new THREE.WebGLCubeRenderTarget(SIDE, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter })
  const eye = new THREE.CubeCamera(0.12, 60, target)
  // From the middle of the boiler, which stands out of its own way.
  eye.position.set(MACHINE.at[0], MACHINE.at[1] + 0.45, MACHINE.at[2])
  const scene = new THREE.Scene().add(new THREE.Mesh(geometry, paint), new THREE.Mesh(street.geometry, street.material), eye)
  scene.children.forEach((one) => (one.frustumCulled = false))
  eye.updateMatrixWorld()
  const draw = (gl) => drawOnce(gl, scene, () => {
    eye.update(gl, scene)
    SEEN.map.value = target.texture
    SEEN.at.value.copy(eye.position)
  }, target)
  return { draw, dispose: () => (target.dispose(), paint.dispose()) }
}

export const seenUniforms = () => ({ uSeen: SEEN.map, uSeenAt: SEEN.at, uSeenLow: SEEN.low, uSeenHigh: SEEN.high })
export const SEEN_HEAD = /* glsl */ `
  uniform samplerCube uSeen;
  uniform vec3 uSeenAt;
  uniform vec3 uSeenLow;
  uniform vec3 uSeenHigh;
  // The room from \`at\`, looking one way: the line is followed to the walls and the counter's top, so
  // that what is near stays where it stands.
  vec3 seenRoom(vec3 at, vec3 way, float rough) {
    vec3 side = way + vec3(lessThan(abs(way), vec3(1e-4))) * 1e-4;
    vec3 far = max((uSeenHigh - at) / side, (uSeenLow - at) / side);
    vec3 to = at + way * max(0.02, min(far.x, min(far.y, far.z))) - uSeenAt;
    // Softer the rougher it is, and never finer than the eye can hold still: a tight curve shows a
    // whole wall in one point of the picture.
    float lod = log2(max(1.0, max(rough * rough * 850.0, length(fwidth(way)) * 300.0)));
    return textureLod(uSeen, to, lod).rgb;
  }
`
// Gives a material (made with inWorld, style.js) the room in place of the cells, where it is
// smooth enough to show it.
export function polished(material) {
  const { onBeforeCompile: world, customProgramCacheKey: key } = material
  material.onBeforeCompile = (shader, gl) => {
    world.call(material, shader, gl)
    Object.assign(shader.uniforms, seenUniforms())
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${SEEN_HEAD}`)
      .replace("radiance += journeySeen;", "radiance += mix(seenRoom(journeyAt, journeyWay, roughnessFactor), journeySeen, smoothstep(0.3, 0.55, roughnessFactor));")
      // (The sun in polished metal is a point brighter than a screen, or the lens, can carry; on a
      // rod a few points across it would come out as a row of dots. three.js adds how tight the
      // curve is to the roughness, and that is what is left of the difference.)
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(3.0 / (1.0 + 12.0 * max(0.0, material.roughness - roughnessFactor))));")
  }
  material.customProgramCacheKey = () => `${key.call(material)}-seen`
  return material
}
