// Ink: strokes (script.js) drawn once into a picture, as the pen lays them. Each short length of a
// stroke is one instance of a small rectangle with round ends. Where two cross, the picture keeps
// the greater of each of its four numbers, so one texel says
//   r  how much of it is ink         g  1 less when it was first inked
//   b  when it was last inked        a  how high the wet ink stands there, 0 at a stroke's edge
// (when: 0 to 1 over the whole of the writing).
import * as THREE from "three"
import { lay } from "./stuff"

const VERTEX = /* glsl */ `
  in vec3 position;
  in vec4 aFrom; // where this length starts, half its width, when
  in vec4 aTo;
  uniform vec4 uSheet; // the left and top of the sheet in the writing's metres, its width and height
  uniform float uSoft;
  out vec2 vAt;
  flat out vec4 vFrom;
  flat out vec4 vTo;
  void main() {
    vec2 along = aTo.xy - aFrom.xy;
    float far = length(along);
    along = far > 1e-7 ? along / far : vec2(1.0, 0.0);
    float room = max(aFrom.z, aTo.z) + uSoft * 2.0;
    vec2 at = mix(aFrom.xy - along * room, aTo.xy + along * room, position.x) + vec2(-along.y, along.x) * room * position.y;
    vAt = at;
    vFrom = aFrom;
    vTo = aTo;
    vec2 on = (at - uSheet.xy) / uSheet.zw;
    gl_Position = vec4(on.x * 2.0 - 1.0, 1.0 - on.y * 2.0, 0.0, 1.0);
  }
`
const FRAGMENT = /* glsl */ `
  precision highp float;
  in vec2 vAt;
  flat in vec4 vFrom;
  flat in vec4 vTo;
  uniform float uSoft;
  out vec4 outColor;
  void main() {
    vec2 run = vTo.xy - vFrom.xy;
    float u = clamp(dot(vAt - vFrom.xy, run) / max(dot(run, run), 1e-12), 0.0, 1.0);
    float half2 = mix(vFrom.z, vTo.z, u);
    float off = distance(vAt, vFrom.xy + run * u);
    float ink = clamp((half2 - off) / uSoft + 0.5, 0.0, 1.0);
    if (ink <= 0.0) discard;
    float when = mix(vFrom.w, vTo.w, u);
    float dome = sqrt(max(0.0, 1.0 - (off * off) / (half2 * half2)));
    outColor = vec4(ink, 1.0 - when, when, dome * min(1.0, half2 / 0.007));
  }
`

// `writings`: [{ strokes, at: [x, y], long }], each laid with its first line's foot at `at` on a sheet
// `[left, top, wide, high]` in metres. `long` is the whole length of it, or 0 for what is long dry.
export function layInk(gl, writings, sheet, [wide, high], timed) {
  const [from, to] = [[], []]
  for (const { strokes, at, long } of writings) {
    for (const stroke of strokes) {
      stroke.forEach(([x, y, half, when], index) => {
        const before = stroke[Math.max(0, index - 1)]
        if (!index) return
        from.push(before[0] + at[0], before[1] + at[1], before[2], long ? before[3] / long : 0)
        to.push(x + at[0], y + at[1], half, long ? when / long : 0)
      })
    }
  }
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute("aFrom", new THREE.InstancedBufferAttribute(new Float32Array(from), 4))
  geometry.setAttribute("aTo", new THREE.InstancedBufferAttribute(new Float32Array(to), 4))
  geometry.instanceCount = from.length / 4
  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide,
    uniforms: { uSheet: { value: new THREE.Vector4(...sheet) }, uSoft: { value: (sheet[2] / wide) * 1.25 } },
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  })
  const target = new THREE.WebGLRenderTarget(wide, high, { depthBuffer: false, type: timed ? THREE.HalfFloatType : THREE.UnsignedByteType, format: timed ? THREE.RGBAFormat : THREE.RedFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()) })
  lay(gl, target, new THREE.Mesh(geometry, material))
  return target
}
