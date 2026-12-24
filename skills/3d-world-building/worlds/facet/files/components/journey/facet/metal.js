// Polished platinum: it is nothing but what it gives back. The room (room.js), the stone in the claws
// that hold it, and across the finger the band's own other side.
import * as THREE from "three"
import { INNER } from "./ring"
import { roomGlsl } from "./room"

export const metalMaterial = (uniforms, { band = false } = {}) =>
  new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
centroid varying vec3 vAt;
centroid varying vec3 vOut;
centroid varying vec3 vOwn;
void main() {
  vec4 at = modelMatrix * vec4(position, 1.0);
  vAt = at.xyz;
  vOut = mat3(modelMatrix) * normal;
  vOwn = position;
  gl_Position = projectionMatrix * viewMatrix * at;
}
`,
    fragmentShader: /* glsl */ `
centroid varying vec3 vAt;
centroid varying vec3 vOut;
centroid varying vec3 vOwn;
uniform vec4 uStone; // where the stone is, and how big
uniform vec3 uStoneColour;
uniform mat3 uTurn; // the ring's
${roomGlsl()}
vec3 seen(vec3 at, vec3 d, float soft) {
  vec3 sum = room(at, d, 1.0, soft) + 3.0 * uLamp.w * uSparkColour * (1.0 - smoothstep(0.001, 0.012 + 0.2 * soft, 1.0 - dot(d, uLamp.xyz)));
  vec3 to = uStone.xyz - at;
  float along = dot(to, d);
  float off = length(to - d * along) / uStone.w;
  return mix(sum, uStoneColour * (0.35 + 0.65 * smoothstep(0.2, 0.9, off)), smoothstep(-0.12, 0.12, along) * (1.0 - smoothstep(0.6, 1.0, off)));
}
void main() {
  vec3 out1 = normalize(vOut), way = normalize(vAt - cameraPosition);
  vec3 d = reflect(way, out1);
  // Where the metal turns quickly a pixel sees a wide piece of the room: seen soft, it does not crawl.
  float soft = 0.14 + min(0.5, length(fwidth(d)) * 0.8);
  vec3 white = vec3(0.72, 0.70, 0.665);
  // At its very outline a pixel holds more than the edge: it is not let flare there.
  float c0 = -dot(way, out1);
  vec3 give = white + (1.0 - white) * pow(1.0 - clamp(max(c0, fwidth(c0)), 0.0, 1.0), 5.0);
  vec3 sum = seen(vAt, d, soft);
  ${band ? `
  vec3 in1 = d * uTurn; // as the ring lies
  vec3 p = vOwn;
  float a = dot(in1.xy, in1.xy), b = dot(p.xy, in1.xy), c = dot(p.xy, p.xy) - ${(INNER * INNER).toFixed(5)};
  float under = b * b - a * c;
  if (c < 0.03 && under > 0.0) {
    float t = (-b + sqrt(under)) / max(a, 0.0001);
    vec3 q = p + in1 * t;
    float on = 1.0 - smoothstep(0.075, 0.1, abs(q.z));
    if (t > 0.05 && on > 0.0) {
      vec3 back = reflect(in1, vec3(-q.xy / ${INNER.toFixed(4)}, 0.0));
      sum = mix(sum, white * seen(vAt + uTurn * (in1 * t), uTurn * back, 0.3), on);
    }
  }` : ""}
  sum *= give;
  // White is white enough: brighter than this it would only glow round its edges.
  float peak = max(sum.r, max(sum.g, sum.b));
  sum *= (min(peak, 1.1) + 0.2 * max(peak - 1.1, 0.0)) / max(peak, 0.0001);
  gl_FragColor = vec4(sum, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,
  })
