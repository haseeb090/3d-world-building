// The room the ring stands in, for what is polished: the same soft lights the rest of the site gives
// back (PANELS), a pale card on the table before the ring, whoever is looking, and a ceiling of
// small lamps. The stone (stone.js) and the platinum (metal.js) both look into it.
import * as THREE from "three"
import { BOUNCE } from "../world/bounce"

export const createRoom = () => ({
  uPanelAt: BOUNCE.panel.at, uPanelRight: BOUNCE.panel.right, uPanelUp: BOUNCE.panel.up, uPanelColour: BOUNCE.panel.colour,
  uHigh: { value: new THREE.Vector3(0.18, 0.2, 0.21) }, uLow: { value: new THREE.Vector3(0.045, 0.05, 0.055) }, uUnder: { value: new THREE.Vector3(0.004, 0.005, 0.007) },
  uCard: { value: new THREE.Vector4(-0.8, 0.8, 1.35, 0.9) }, uCardColour: { value: new THREE.Vector3(0.62, 0.68, 0.74) },
  uLooker: { value: new THREE.Vector3(0, 0, 1) }, uDark: { value: 0.9 }, uWide: { value: 1 },
  uLamp: { value: new THREE.Vector4(-0.58, 0.63, -0.53, 0) },
  uDrift: { value: new THREE.Vector2() }, uSparkColour: { value: new THREE.Vector3(1, 0.98, 0.94) },
})

export const roomGlsl = () => /* glsl */ `
#define PANELS ${BOUNCE.panels}
uniform vec3 uPanelAt[PANELS];
uniform vec3 uPanelRight[PANELS];
uniform vec3 uPanelUp[PANELS];
uniform vec3 uPanelColour[PANELS];
uniform vec3 uHigh;
uniform vec3 uLow;
uniform vec3 uUnder;
uniform vec4 uCard; // where its middle is (x, z), how far it reaches each way
uniform vec3 uCardColour;
uniform vec3 uLooker; // the way to the eye
uniform float uDark; // and how dark whoever stands there is
uniform float uWide; // how much wider than they are the soft lights are seen
uniform vec4 uLamp; // the way to the lamp that throws the shadows, and how bright it is
uniform vec2 uDrift;
uniform vec3 uSparkColour;
// The room from a place, looking one way. air is how much is seen of what is not a light, soft how
// much of a light's edge is lost.
vec3 room(vec3 from, vec3 d, float air, float soft) {
  vec3 sum = mix(uUnder, mix(uLow, uHigh, smoothstep(0.0, 0.9, d.y)), smoothstep(-0.06 - soft, 0.03 + soft, d.y)) * air;
  for (int i = 0; i < PANELS; i++) {
    vec3 right = uPanelRight[i], up = uPanelUp[i];
    vec3 face = normalize(cross(right, up)), to = uPanelAt[i] - from;
    float along = dot(d, face);
    float t = dot(to, face) / min(along, -0.0001);
    vec3 p = d * t - to;
    vec2 on = vec2(dot(p, right) / dot(right, right), dot(p, up) / dot(up, up)) / vec2(uWide, 1.0);
    vec2 edge = 1.0 - smoothstep(vec2(0.98 - soft), vec2(1.02 + soft), abs(on));
    // Brightest at its middle, as a lamp behind cloth is.
    sum += uPanelColour[i] * edge.x * edge.y * step(along, -0.0001) * step(0.0, t) * mix(1.25, 0.35, min(1.0, dot(on, on)));
  }
  float t = (0.02 - from.y) / min(d.y, -0.0001);
  vec2 q = (from.xz + d.xz * t - uCard.xy) / uCard.zw;
  sum += uCardColour * step(d.y, -0.0001) * (1.0 - smoothstep(0.45, 1.0, dot(q, q)));
  // Whoever is looking stands in the light, and is dark: half of what makes a stone's pattern.
  return sum * (1.0 - uDark * smoothstep(0.90, 0.97, dot(d, uLooker)));
}
// That lamp, and a ceiling of small ones, as over a jeweller's counter, going by very slowly.
float spark(vec3 d) {
  float lamp = uLamp.w * (1.0 - smoothstep(0.002, 0.011, 1.0 - dot(d, uLamp.xyz)));
  if (d.y < 0.2) return lamp;
  vec2 cell = floor(d.xz / d.y / 0.46 + uDrift);
  vec2 kind = mod(vec2(cell.x * 3.0 + cell.y * 5.0, cell.x * 2.0 + cell.y * 7.0), vec2(7.0, 5.0));
  vec2 seat = (cell + 0.3 + 0.4 * kind / vec2(6.0, 4.0) - uDrift) * 0.46;
  float off = 1.0 - dot(d, normalize(vec3(seat.x, 1.0, seat.y)));
  return lamp + max(kind.x - 2.0, 0.0) * 0.25 * (1.0 - smoothstep(0.0005, 0.0018, off));
}
`
