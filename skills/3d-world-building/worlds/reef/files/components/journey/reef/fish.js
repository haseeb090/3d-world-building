// Fish. One body, bent into each kind by a few numbers, and one drawing a kind however many swim.
// Nothing about them is kept between two pictures: where a fish is, which way it heads, how far it
// leans into a turn and how its body bends all follow from the clock, in the vertex shader.
import * as THREE from "three"
import { growth } from "../world/coral.js"
import { seeded } from "../world/build.js"
import { HAND_GLSL, handUniforms } from "../world/hand"
import { WATER_GLSL, waterUniforms } from "./water"

const WHITE = new THREE.Color("#ffffff")

// A body one metre long, nose toward +z. `form(u)` gives [above, below, half as wide] from the snout
// (0) to the root of the tail (1); `fins` where the upper and lower fin run and how tall; `fork` how
// deep the tail is cut; `on` where round it the first of its `sides` begins (0 at the flank). Where a
// point is on the fish goes with it (uv), for the pattern of its skin.
function body({ form, fins, fork = 0.6, tail = 0.17, rings = 8, sides = 6, on = 0.5 }) {
  const g = growth()
  const [front, long] = [0.5, 0.83]
  const point = (x, y, z, normal, fin = 0) => ({ at: new THREE.Vector3(x, y, z), normal, colour: WHITE, sway: fin, uv: [z, y] })
  const around = (u, a) => {
    const [above, below, wide] = form(u)
    return new THREE.Vector3(Math.cos(a) * wide, Math.sin(a) * (Math.sin(a) > 0 ? above : below), front - u * long)
  }
  const ring = (u) => Array.from({ length: sides }, (_, k) => {
    const a = ((k + on) / sides) * Math.PI * 2
    const at = around(u, a)
    const normal = around(u, a + 0.05).sub(around(u, a - 0.05)).cross(around(Math.min(1, u + 0.02), a).sub(around(Math.max(0, u - 0.02), a)))
    if (normal.x * Math.cos(a) < 0) normal.negate()
    return point(at.x, at.y, at.z, normal.normalize())
  })
  g.rows(Array.from({ length: rings + 1 }, (_, index) => ring((index / rings) ** 1.35)))
  const flat = new THREE.Vector3(1, 0, 0)
  const sheet = (a, b, c) => g.tri(...[a, b, c].map(([z, y, x = 0]) => point(x, y, z, flat, 1)))
  for (const [from, to, tall, sign] of fins) {
    const steps = 6
    const at = (k, up) => {
      const u = from + ((to - from) * k) / steps
      const y = form(u)[sign > 0 ? 0 : 1]
      return [front - u * long - up * 0.05, sign * (y * 0.94 + up * tall * Math.sin(Math.PI * Math.min(1, 0.22 + (k / steps) * 0.75)))]
    }
    for (let k = 0; k < steps; k++) {
      sheet(at(k, 0), at(k + 1, 0), at(k + 1, 1))
      sheet(at(k, 0), at(k + 1, 1), at(k, 1))
    }
  }
  const root = form(1)[0]
  const end = front - long
  for (const sign of [1, -1]) {
    sheet([end + 0.02, 0], [end - tail * (1 - fork), 0], [end - tail * 0.62, sign * tail * 0.62])
    sheet([end + 0.02, 0], [end - tail * 0.62, sign * tail * 0.62], [end + 0.01, sign * root])
    sheet([end - tail * (1 - fork), 0], [end - tail, sign * tail * 0.96], [end - tail * 0.62, sign * tail * 0.62])
    // The fins behind the gills, held out and back.
    const [, , wide] = form(0.3)
    sheet([0.24, -0.02, sign * wide], [0.1, -0.05, sign * (wide + 0.085)], [0.15, 0.01, sign * (wide + 0.07)])
  }
  const { geometry, sways } = g.done()
  geometry.setAttribute("aFin", new THREE.Float32BufferAttribute(sways, 1))
  return geometry
}
const swell = (u, rise, fall) => (Math.max(u, 0.0001) ** rise * (1 - u) ** fall) / ((rise / (rise + fall)) ** rise * (fall / (rise + fall)) ** fall)
const form = (deep, wide, root, rise = 0.62, fall = 0.95) => (u) => {
  const full = swell(u, rise, fall)
  return [deep * 0.5 * full + root * u, deep * 0.5 * full + root * u, wide * 0.5 * swell(u, 0.5, 0.9) + root * 0.3 * u]
}

// Each kind: its body, and its skin at a place on it (p: along, up). `silver` is how far it is a mirror.
const KINDS = {
  silver: {
    body: { form: form(0.27, 0.115, 0.018), fins: [[0.36, 0.98, 0.05, 1], [0.52, 0.98, 0.045, -1]], fork: 0.72, tail: 0.18, rings: 6 },
    skin: `float dark = smoothstep(0.035, 0.105, p.y); colour = mix(vec3(0.7, 0.8, 0.82), vec3(0.012, 0.07, 0.1), dark); silver = fin > 0.5 ? 0.0 : 1.0 - 0.75 * dark;
      if (fin > 0.5) colour = p.x < -0.3 ? vec3(0.5, 0.42, 0.06) : vec3(0.12, 0.22, 0.24);`,
  },
  flame: {
    body: { form: form(0.3, 0.13, 0.03), fins: [[0.2, 0.95, 0.09, 1], [0.6, 0.95, 0.07, -1]], fork: 0.8, tail: 0.24, rings: 5 },
    skin: `colour = mix(vec3(1.0, 0.36, 0.03), vec3(0.95, 0.13, 0.012), smoothstep(-0.02, 0.1, p.y)); if (fin > 0.5) colour = vec3(1.0, 0.45, 0.05);`,
  },
  tang: {
    body: { form: form(0.46, 0.13, 0.03, 0.66, 0.72), fins: [[0.16, 0.99, 0.07, 1], [0.36, 0.99, 0.065, -1]], fork: 0.35, tail: 0.17 },
    skin: `colour = vec3(0.008, 0.09, 0.85); float sweep = length((p - vec2(-0.03, 0.035)) * vec2(1.0, 2.1)), hole = length((p - vec2(0.03, 0.02)) * vec2(1.0, 1.5));
      float black = (1.0 - smoothstep(0.27, 0.285, sweep)) * smoothstep(0.1, 0.115, hole) * smoothstep(0.0, 0.02, p.y + 0.02 - 0.1 * p.x);
      colour = mix(colour, vec3(0.004, 0.006, 0.02), black); if (p.x < -0.325) colour = vec3(1.0, 0.6, 0.0);`,
  },
  gold: {
    body: { form: form(0.56, 0.12, 0.04, 0.95, 0.62), fins: [[0.24, 0.99, 0.09, 1], [0.44, 0.99, 0.085, -1]], fork: 0.12, tail: 0.13 },
    skin: `colour = mix(vec3(1.0, 0.56, 0.0), vec3(0.95, 0.84, 0.5), smoothstep(0.1, 0.32, p.x)); colour *= 1.0 - 0.22 * smoothstep(0.6, 1.0, sin((p.y + p.x * 0.55) * 95.0));
      colour = mix(colour, vec3(0.01), (1.0 - smoothstep(0.026, 0.034, abs(p.x - 0.335 + 0.12 * abs(p.y))))); colour = mix(colour, vec3(0.01), (1.0 - smoothstep(0.043, 0.05, length(p - vec2(-0.15, 0.17)))));`,
  },
  clown: {
    body: { form: form(0.38, 0.17, 0.05, 0.55, 0.7), fins: [[0.22, 0.95, 0.07, 1], [0.55, 0.95, 0.065, -1]], fork: 0.05, tail: 0.15 },
    skin: `colour = mix(vec3(1.0, 0.27, 0.005), vec3(1.0, 0.42, 0.02), (1.0 - smoothstep(-0.15, 0.0, p.y))); float band = min(abs(p.x - 0.27 + 0.12 * abs(p.y)) - 0.04, min(abs(p.x - 0.02 - 0.1 * abs(p.y)) - 0.05, abs(p.x + 0.255) - 0.024));
      colour = mix(colour, vec3(0.008), 1.0 - smoothstep(0.012, 0.02, band)); colour = mix(colour, vec3(0.9, 0.95, 0.95), 1.0 - smoothstep(-0.004, 0.004, band)); if (fin > 0.5) colour = mix(colour, vec3(0.008), (1.0 - smoothstep(-0.42, -0.36, p.x)));`,
  },
}

// Where a fish is at a time.
//   round: the school. All follow one line, out and back round the visitor, wide on the way out and close
//     on the way back, and between the two they turn within a second. Each keeps its own place beside
//     that line, so they turn together; a turn runs through them as it does through a real school.
//   home: small loops of its own about one place in the coral.
const PATHS = {
  round: /* glsl */ `
    uniform vec3 uMiddle;
    vec3 pathAt(float seconds) {
      float on = (seconds - aOwn.w) * 0.72 + 1.35, turn = sin(on);
      float lane = cos(on) / sqrt(1.0 - 0.955 * turn * turn);
      float round = asin(0.977 * turn) * 0.42 + aOwn.x;
      float out1 = 5.4 + 0.7 * lane + aOwn.y + 0.12 * sin(seconds * 0.6 + aSelf.y);
      return uMiddle + vec3(sin(round) * out1, aOwn.z + 0.32 * lane + 0.1 * sin(seconds * 0.5 + aSelf.y * 3.0), -cos(round) * out1);
    }`,
  home: /* glsl */ `
    vec3 pathAt(float seconds) {
      float on = seconds * aSelf.z + aSelf.y;
      return aHome + aOwn.xyz * vec3(sin(on) + 0.35 * sin(on * 2.3 + 1.0), 0.6 * sin(on * 0.7 + aOwn.w) + 0.3 * sin(on * 1.9), cos(on * 0.83 + aOwn.w) + 0.3 * cos(on * 2.1));
    }`,
}

const vertex = (path) => /* glsl */ `
  attribute float aFin;
  attribute vec4 aOwn;
  attribute vec3 aSelf; // how long, its own beat, its pace
  ${path === "home" ? "attribute vec3 aHome;" : ""}
  uniform float uSeconds;
  uniform float uShy;
  ${path === "round" ? "uniform float uRound;" : "const float uRound = 1.0;"} // how round its flanks look (Life.js)
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vOn; // along it, up it, fin
  ${HAND_GLSL}
  ${PATHS[path]}
  void main() {
    const float NEXT = 0.09;
    vec3 before = pathAt(uSeconds - NEXT), at = pathAt(uSeconds), after = pathAt(uSeconds + NEXT);
    vec3 way = (after - before) / (2.0 * NEXT), pull = (after + before - 2.0 * at) / (NEXT * NEXT);
    float pace = length(way);
    way.y *= 0.5;
    way = normalize(way + vec3(0.0, 0.0, 1e-5));
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), way));
    float lean = dot(pull, side) * ${path === "round" ? "0.34" : "0.12"};
    // It lies over into a turn, as a bird does.
    vec3 up = normalize(vec3(0.0, 1.0, 0.0) - way * way.y + side * clamp(lean, -1.3, 1.3));
    side = normalize(cross(up, way));

    // The body beats from side to side, hardly at the head and most at the tail, and bends with the turn.
    float back = 0.5 - position.z, beat = uSeconds * (4.5 + 3.0 * min(pace, 1.6)) + aSelf.y * 6.0;
    float wag = 0.022 + 0.085 * back * back;
    vec3 bent = position;
    bent.x += wag * sin(beat - back * 5.2) - 0.16 * clamp(lean, -1.0, 1.0) * position.z * position.z;
    float slope = 0.17 * back * sin(beat - back * 5.2) - wag * 5.2 * cos(beat - back * 5.2);
    vec3 facing = normalize(vec3(normal.x, normal.y * uRound, normal.z + slope * normal.x));

    at += handPush(at, uShy, fract(aSelf.y));
    // Room for the visitor.
    vec3 off = at - cameraPosition;
    at += normalize(off) * 1.5 * exp(-dot(off, off) * 0.5);
    vAt = at + (side * bent.x + up * bent.y + way * bent.z) * aSelf.x;
    vFacing = side * facing.x + up * facing.y + way * facing.z;
    vOn = vec3(uv, aFin);
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`
const fragment = (skin) => /* glsl */ `
  uniform vec3 uKey;
  uniform vec3 uFlashAt;
  uniform vec3 uFlash;
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vOn;
  ${WATER_GLSL}
  void main() {
    vec2 p = vOn.xy;
    float fin = vOn.z, silver = 0.0;
    vec3 colour = vec3(0.0);
    ${skin}
    // The eye.
    if (fin < 0.5) {
      float eye = length((p - vec2(0.395, 0.018)));
      colour = mix(colour, vec3(0.75, 0.72, 0.5), 1.0 - smoothstep(0.023, 0.028, eye));
      colour = mix(colour, vec3(0.004), 1.0 - smoothstep(0.014, 0.019, eye));
      silver *= smoothstep(0.02, 0.03, eye);
    }
    vec3 ray = vAt - cameraPosition, way = normalize(ray), facing = normalize(vFacing);
    if (dot(facing, way) > 0.0) facing = -facing;
    vec3 sun = uKey * reefSun(vAt);
    vec3 toFlash = uFlashAt - vAt;
    float far = length(toFlash);
    // Light through a fin as well as on it.
    float lit = mix(max(dot(facing, reefSea[5].xyz), 0.0), 0.35 + 0.65 * abs(dot(facing, reefSea[5].xyz)), fin);
    vec3 light = sun * lit * 0.3183 + mix(reefSea[2].rgb, reefSea[1].rgb, facing.y * 0.5 + 0.5) * 1.25 + (1.0 - 0.6 * silver) * uFlash * max(dot(facing, toFlash / far), 0.0) * 0.3183 / pow(far, 1.3);
    vec3 seen = colour * light;
    // A flank is a mirror stood on edge. Level, it gives back the blue beside it and the fish is
    // hardly there; laid over in a turn it gives back the surface, and flashes.
    vec3 back = reflect(way, facing);
    vec3 mirrored = mix(reefFar(back) * 1.15, sun * vec3(0.4, 0.5, 0.52) + reefSea[1].rgb, smoothstep(0.05, 0.8, back.y)) + sun * 1.3 * pow(max(dot(back, reefSea[5].xyz), 0.0), 14.0);
    seen = mix(seen, mirrored * vec3(0.94, 1.0, 1.02) + seen * 0.25, silver);
    gl_FragColor = vec4(reefThrough(seen, ray), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// `own`: for each fish four numbers its path reads; `self`: how long it is, its beat, its pace.
function shoal(kind, path, { own, self, home }, light, extra = {}, within) {
  const geometry = new THREE.InstancedBufferGeometry().copy(body(KINDS[kind].body))
  geometry.instanceCount = self.length / 3
  geometry.setAttribute("aOwn", new THREE.InstancedBufferAttribute(new Float32Array(own), 4))
  geometry.setAttribute("aSelf", new THREE.InstancedBufferAttribute(new Float32Array(self), 3))
  if (home) geometry.setAttribute("aHome", new THREE.InstancedBufferAttribute(new Float32Array(home), 3))
  const material = new THREE.ShaderMaterial({ vertexShader: vertex(path), fragmentShader: fragment(KINDS[kind].skin), uniforms: { ...waterUniforms, ...handUniforms(), ...light, uShy: { value: 0.05 }, ...extra }, side: THREE.DoubleSide })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = Boolean(within)
  geometry.boundingSphere = within ?? null
  return mesh
}

// The silver school round `middle`: a long cloud, thickest at its heart.
export function createSchool({ count, middle, light }) {
  const random = seeded(4211)
  const about = () => (random() + random() + random()) / 1.5 - 1
  const [own, self] = [[], []]
  for (let index = 0; index < count; index++) {
    const round = about() * 1.2
    const full = Math.sqrt(1 - Math.min(0.9, (round / 1.25) ** 2))
    // One in twelve swims close by, under the visitor's eyes.
    const close = index % 12 === 0
    own.push(round, close ? -2.1 - 0.9 * random() : about() * 1.7 * full, close ? -0.5 - 0.8 * random() : about() * 1.6 * full, round * 0.42 + random() * 0.16)
    self.push(0.36 + 0.16 * random(), random() * 6.28, 1)
  }
  const mesh = shoal("silver", "round", { own, self }, light, { uMiddle: { value: new THREE.Vector3(...middle) }, uRound: { value: 1 } }, new THREE.Sphere(new THREE.Vector3(...middle), 9))
  // Far off the same fish have a few faces each (Life.js changes one for the other).
  const far = new THREE.InstancedBufferGeometry().copy(body({ ...KINDS.silver.body, fins: [], rings: 5, sides: 4, on: 0 }))
  for (const name of ["aOwn", "aSelf"]) far.setAttribute(name, mesh.geometry.attributes[name])
  far.instanceCount = count
  far.boundingSphere = mesh.geometry.boundingSphere
  return Object.assign(mesh, { bodies: [mesh.geometry, far] })
}

// Fish of the reef: `homes` are [x, y, z, how many, how far they stray].
export function createDwellers(kind, homes, { long, pace = 0.5, light, seed = 1 }) {
  const random = seeded(seed * 97 + 5)
  const [own, self, home] = [[], [], []]
  for (const [x, y, z, count, stray] of homes) {
    for (let index = 0; index < count; index++) {
      const spread = count > 6 ? stray : stray * 0.3
      home.push(x + (random() - 0.5) * 2 * spread, y + (random() - 0.5) * 1.2 * spread, z + (random() - 0.5) * 2 * spread)
      const loop = count > 6 ? stray * 0.35 : stray
      own.push(loop * (0.6 + 0.6 * random()), loop * 0.35, loop * (0.5 + 0.5 * random()), random() * 6.28)
      self.push(long * (0.8 + 0.4 * random()), random() * 6.28, pace * (0.75 + 0.5 * random()))
    }
  }
  return shoal(kind, "home", { own, self, home }, light)
}
