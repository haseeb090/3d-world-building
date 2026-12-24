// Silk that is worn or rolled: the threads give the light back in one long soft shine along each
// fold, in the silk's own colour. Lit by a few soft boxes, as a photographer would light a dress.
import * as THREE from "three"
import { CREASES, FILMED } from "./cloth"
import { FLOOR } from "./floor"

const VERTEX = /* glsl */ `
  ${FLOOR}
  attribute vec3 aDown;
  attribute vec3 aKind; // silk or what it is on, how open to the light it is, and which turn of a roll (or 0)
  attribute vec4 aOver; // metres across the cloth and down it, how creased it is, metres to its hem (0, 0, 0, 1 if it has none)
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vDown;
  varying vec3 vKind;
  varying vec4 vOver;
  void main() {
    vec4 at = modelMatrix * vec4(position, 1.0);
    vAt = at.xyz;
    vFacing = mat3(modelMatrix) * normal;
    vDown = mat3(modelMatrix) * aDown;
    vKind = aKind;
    vOver = aOver;
    gl_Position = projectionMatrix * viewMatrix * vec4(drawnAt(vAt), 1.0);
  }
`

const fragment = (boxes) => /* glsl */ `
  ${FLOOR}
  ${FILMED}
  ${CREASES}
  uniform vec3 uBoxAt[${boxes}];
  uniform vec3 uBoxAcross[${boxes}];
  uniform vec3 uBoxUp[${boxes}];
  uniform vec3 uBoxLight[${boxes}];
  uniform vec3 uBody;
  uniform vec3 uShine;
  uniform float uLit;
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vDown;
  varying vec3 vKind;
  varying vec4 vOver;

  // One soft box as it is seen in the silk: its edges as soft as the silk is rough.
  float boxSeen(int i, vec3 way, float rough) {
    vec3 across = uBoxAcross[i];
    vec3 up = uBoxUp[i];
    vec3 face = normalize(cross(across, up));
    float toward = dot(way, face);
    float far = dot(uBoxAt[i] - vAt, face) / (abs(toward) < 0.001 ? 0.001 : toward);
    if (far <= 0.0) return 0.0;
    vec3 hit = vAt + way * far - uBoxAt[i];
    vec2 size = vec2(length(across), length(up));
    vec2 place = abs(vec2(dot(hit, across), dot(hit, up)) / size);
    float blur = rough * far;
    vec2 seen = (1.0 - smoothstep(size - blur, size + blur, place));
    return seen.x * seen.y * size.x * size.y / ((size.x + blur * 0.5) * (size.y + blur * 0.5));
  }

  void main() {
    vec3 toEye = normalize(EYE - vAt);
    vec3 facing = normalize(vFacing);
    if (dot(facing, toEye) < 0.0) facing = -facing;
    float open = clamp(vKind.y, 0.0, 1.0);
    // The wound end of a roll: the edge of every turn, with a dark line between it and the next.
    float fine = 1.0 - smoothstep(0.2, 0.6, fwidth(vKind.z));
    float edge = abs(fract(vKind.z) - 0.5) * 2.0;
    open *= 1.0 - step(0.5, vKind.z) * mix(0.35, 0.8 * smoothstep(0.35, 0.9, edge), fine);
    vec3 warp = normalize(vDown - facing * dot(vDown, facing));
    // Creases down the cloth, and long low swells across it.
    facing = normalize(facing + vOver.z * (cross(warp, facing) * creased(vOver.xy, 1.0) + warp * 0.3 * creased(vOver.yx * 0.3 + 3.0, 2.0)));
    vec3 body = mix(vec3(0.012, 0.011, 0.011), uBody, vKind.x);
    vec3 shine = mix(vec3(0.05), uShine, vKind.x);
    float rough = mix(0.45, 0.2, vKind.x);
    vec3 light = vec3(0.0);
    vec3 gleam = vec3(0.0);
    for (int i = 0; i < ${boxes}; i++) {
      vec3 to = uBoxAt[i] - vAt;
      float far = dot(to, to);
      vec3 way = to * inversesqrt(far);
      vec3 box = cross(uBoxAcross[i], uBoxUp[i]);
      float size = length(box) * 4.0;
      float falls = size * abs(dot(way, box)) / length(box) / (3.1416 * far + size);
      float facingIt = dot(facing, way);
      float on = max(facingIt * 0.9 + 0.1, 0.0) * mix(0.06, 1.0, open * sqrt(open));
      float through = max(-facingIt, 0.0) * 0.16 * open;
      light += uBoxLight[i] * falls * body * (on + through);
      // The shine is spread along the threads that run down the cloth.
      float seen = 0.0;
      for (int k = -2; k <= 2; k++) {
        vec3 leaning = normalize(facing + warp * float(k) * 0.17);
        seen += boxSeen(i, reflect(-toEye, leaning), rough) * (k == 0 ? 0.3 : (k == 1 || k == -1 ? 0.22 : 0.13));
      }
      gleam += uBoxLight[i] * shine * seen * (0.35 + 0.65 * pow(clamp(1.0 - dot(facing, toEye), 0.0, 1.0), 3.0)) * open * open;
    }
    // A narrow hem, rolled and sewn: a dark line a finger in from an edge that catches the light.
    float soft = fwidth(vOver.w);
    float seam = (vOver.w - 0.013) / (0.0016 + soft);
    light *= 1.0 - 0.5 * exp(-seam * seam) * 0.0016 / (0.0016 + 0.5 * soft);
    light += body * (1.0 - smoothstep(0.0, 0.004 + soft, vOver.w)) * 0.6;
    if (vKind.z < 0.0) discard; // cloth that is still on the roll (last, or fwidth could not be trusted along its edge)
    gl_FragColor = vec4((filmed(light * uLit) + gleam * uLit) * given(vAt), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// The boxes stand still while what they light turns. Each looks at the middle of what it lights.
const placed = ({ at, to, size, color, power }) => {
  const from = new THREE.Vector3(...at)
  const face = new THREE.Vector3(...to).sub(from).normalize()
  const across = new THREE.Vector3(0, 1, 0).cross(face).normalize()
  const up = new THREE.Vector3().crossVectors(face, across)
  return { from, across: across.multiplyScalar(size[0] / 2), up: up.multiplyScalar(size[1] / 2), light: new THREE.Vector3(...new THREE.Color(color).toArray()).multiplyScalar(power) }
}

// A satin of one dye in the light of `boxes`; `gloss` is how much of it the shine gives back. A
// `vertexShader` of its own says where its points are (vAt), how they face (vFacing), the way the
// warp runs (vDown), what they are (vKind) and where in the cloth (vOver).
export function createSatin({ body, shine, gloss = 0.5 }, boxes, more = {}) {
  const set = boxes.map(placed)
  const { uniforms, ...rest } = more
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: fragment(boxes.length),
    side: THREE.DoubleSide,
    ...rest,
    uniforms: {
      uBoxAt: { value: set.map(({ from }) => from) },
      uBoxAcross: { value: set.map(({ across }) => across) },
      uBoxUp: { value: set.map(({ up }) => up) },
      uBoxLight: { value: set.map(({ light }) => light) },
      uBody: { value: new THREE.Vector3(...body) },
      uShine: { value: new THREE.Vector3(...shine).multiplyScalar(gloss) },
      uLit: { value: 1 },
      ...uniforms,
    },
  })
}

// A grid of points as a surface: the way each point faces, and the way its threads run, are worked
// out from its neighbours. `shade` is how open to the light it is; `across` how many metres of cloth go
// across it, if it is to be creased and hemmed.
export function sheet({ at, columns, rows, closed = true, silk = 1, shade, across = 0 }) {
  const wide = closed ? columns : columns + 1
  const facing = new Float32Array(at.length)
  const down = new Float32Array(at.length)
  const kind = new Float32Array(at.length)
  const over = new Float32Array((at.length / 3) * 4)
  const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const of = (r, c) => (r * wide + (closed ? (c + wide) % wide : Math.min(wide - 1, Math.max(0, c)))) * 3
  for (let r = 0; r <= rows; r++) for (let c = 0; c < wide; c++) {
    const i = of(r, c)
    p[0].fromArray(at, of(r, c - 1))
    p[1].fromArray(at, of(r, c + 1)).sub(p[0])
    p[2].fromArray(at, of(Math.max(0, r - 1), c))
    p[3].fromArray(at, of(Math.min(rows, r + 1), c)).sub(p[2]).normalize()
    p[3].toArray(down, i)
    p[1].cross(p[3]).normalize().negate().toArray(facing, i)
    kind.set([silk, shade ? shade[i / 3] / 255 : 1, 0], i)
  }
  // How long the cloth is, thread by thread: a train is longer than the front.
  const long = Array.from({ length: wide }, (_, c) => {
    let metres = 0
    for (let r = 1; r <= rows; r++) metres += p[0].fromArray(at, of(r - 1, c)).distanceTo(p[1].fromArray(at, of(r, c)))
    return metres
  })
  const most = long.reduce((sum, metres) => sum + metres, 0) / wide
  for (let r = 0; r <= rows; r++) for (let c = 0; c < wide; c++) {
    over.set(across ? [(c / columns) * across, (r / rows) * most, 2.2, (1 - r / rows) * long[c]] : [0, 0, 0, 1], (r * wide + c) * 4)
  }
  const faces = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    const [a, b, d, e] = [of(r, c) / 3, of(r + 1, c) / 3, of(r, c + 1) / 3, of(r + 1, c + 1) / 3]
    faces.push(a, b, d, d, b, e)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.BufferAttribute(at, 3))
  geometry.setAttribute("normal", new THREE.BufferAttribute(facing, 3))
  geometry.setAttribute("aDown", new THREE.BufferAttribute(down, 3))
  geometry.setAttribute("aKind", new THREE.BufferAttribute(kind, 3))
  geometry.setAttribute("aOver", new THREE.BufferAttribute(over, 4))
  geometry.setIndex(faces)
  return geometry
}
