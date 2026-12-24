// Clear things: the domes over the pastries and the cup under the machine. A pane is what it gives
// back (the room, from reflect.js) laid over what is behind it, more of it the more it is seen from
// the side; where its wall is seen edge on it holds back some of the light, a little green.
import * as THREE from "three"
import { SEEN_HEAD, SUNLIT_GLSL, seenUniforms } from "./reflect"

const VERTEX = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vFacing;
  void main() {
    vec4 at = modelMatrix * vec4(position, 1.0);
    vAt = at.xyz;
    vFacing = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`
const SKIN = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vFacing;
  uniform vec3 uSun;
  uniform vec3 uSunColour;
  uniform float uThick;
  ${SEEN_HEAD}
  ${SUNLIT_GLSL}
  void main() {
    vec3 way = normalize(vAt - cameraPosition);
    vec3 n = normalize(vFacing);
    if (dot(n, way) > 0.0) n = -n;
    float c = clamp(dot(-way, n), 0.0, 1.0);
    // Both faces of the wall give back.
    float f = min(1.0, (0.04 + 0.96 * pow(1.0 - c, 5.0)) * 1.8);
    vec3 back = reflect(way, n);
    vec3 seen = seenRoom(vAt, back, 0.03);
    // (Seen face on, only what is bright shows in it: a dull wall there would be a mist over the food.)
    seen = mix(max(seen - 0.9, 0.0), seen, smoothstep(0.08, 0.3, f)) * f;
    float glint = pow(max(dot(back, uSun), 0.0), 1800.0) * 26.0 + pow(max(dot(back, uSun), 0.0), 90.0) * 0.12;
    seen += uSunColour * glint * sunThrough(vAt, uSun) * 0.3;
    float edge = (1.0 - smoothstep(0.0, uThick, c));
    gl_FragColor = vec4(seen + vec3(0.012, 0.024, 0.017) * edge, clamp(f * smoothstep(0.05, 0.3, f) + edge * 0.5, 0.0, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
// A rim that the lens can find: it writes only how far off it is, and only where the wall is seen
// edge on, a hair outside it, so that a dome in focus before a soft wall keeps its line.
const LINE = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vFacing;
  uniform float uThick;
  void main() {
    if (abs(dot(normalize(vFacing), normalize(vAt - cameraPosition))) > uThick) discard;
    gl_FragColor = vec4(0.0);
  }
`
export function clearGlass({ sun, sunColour }, thick = 0.4) {
  const uniforms = { ...seenUniforms(), uSun: { value: sun }, uSunColour: { value: sunColour }, uThick: { value: thick } }
  return {
    skin: new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: SKIN, uniforms, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide }),
    line: new THREE.ShaderMaterial({ vertexShader: VERTEX.replace("vec4(position, 1.0)", "vec4(position + normal * 0.0003, 1.0)"), fragmentShader: LINE, uniforms: { uThick: { value: thick * 0.7 } }, colorWrite: false, transparent: true, side: THREE.DoubleSide }),
  }
}

// A dome, `r` wide and `high`, its foot at y = 0. (Its knob is of brass: furnish.js.)
export function dome(r, high) {
  const round = Math.min(r, high * 0.72)
  const straight = high - round
  const profile = [[r + 0.0035, 0], [r + 0.0045, 0.002], [r + 0.0035, 0.0045], [r, 0.0065], [r, straight]]
  for (let step = 1; step <= 22; step++) {
    const a = (step / 22) * (Math.PI / 2) * 0.955
    profile.push([r * Math.cos(a), straight + round * Math.sin(a)])
  }
  return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 72)
}
