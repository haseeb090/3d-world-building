// Light the engine has no lamp for, worked out in the pixel it falls on: a tube of neon is a line and
// not a point; the underside of the marquee is four hundred bulbs, and what is polished gives back
// every one; a wet street gives back more than a dry one.
import { SECONDS } from "./style"
import { CANOPY, DOORS, NEON, RINGS, SOFFIT } from "./world"
import * as THREE from "three"

const n = (value) => value.toFixed(5)
const v3 = (list) => `vec3(${list.map(n).join(", ")})`
const linear = (hex, power = 1) => v3(new THREE.Color(hex).multiplyScalar(power).toArray())

// A phone has no mirror (the world is not drawn twice there). The road and the pavement give back this
// instead: the front, drawn once from the far side of the street as the page opens (Palace.js).
export const FRONT = { value: null }
const FROM = [0, 0.25, 22.2]
const [SIDE, OVER, UNDER] = [1.05, 0.6, -0.03] // how far it sees to each side, up and down, a metre off
export function createFront() {
  const eye = new THREE.PerspectiveCamera()
  eye.position.set(...FROM)
  eye.projectionMatrix.makePerspective(-0.1 * SIDE, 0.1 * SIDE, 0.1 * OVER, 0.1 * UNDER, 0.1, 200)
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
  const target = new THREE.WebGLRenderTarget(1008, 302, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
  return {
    draw(gl, scene) {
      FRONT.value = null
      gl.setRenderTarget(target)
      gl.render(scene, eye)
      gl.setRenderTarget(null)
      FRONT.value = target.texture
    },
    dispose() {
      FRONT.value = null
      target.dispose()
    },
  }
}

const STREET_HEAD = /* glsl */ `
  uniform float uSeconds;
  uniform sampler2D uFront;
  // That picture where a line of sight meets a wall at \`plane\`, drawn out as lights are on a wet road.
  vec3 palaceFront(vec3 at, vec3 way, float plane) {
    vec3 hit = at + way * (at.z - plane) / max(-way.z, 0.02) - ${v3(FROM)};
    vec2 on = (hit.xy / max(-hit.z, 0.1) - vec2(${n(-SIDE)}, ${n(UNDER)})) / vec2(${n(2 * SIDE)}, ${n(OVER - UNDER)});
    float off = clamp((at.z - plane) / 20.0, 0.04, 1.0);
    vec3 sum = vec3(0.0);
    for (int i = -2; i <= 2; i++) sum += textureLod(uFront, clamp(on + vec2(0.0, float(i) * 0.012 * off), 0.002, 0.998), 0.6 + 2.0 * off).rgb;
    return sum * 0.2 * smoothstep(0.0, 0.05, min(on.x, 1.0 - on.x));
  }
  // A line of light: what falls on a surface from it, and the streak it leaves in what shines.
  void palaceTube(vec3 a, vec3 b, vec3 colour, vec3 at, vec3 n, vec3 way, float alpha, inout vec3 soft, inout vec3 shine) {
    vec3 run = b - a;
    vec3 to = a - at;
    float long2 = dot(run, run);
    vec3 near = to + run * clamp(-dot(to, run) / long2, 0.0, 1.0);
    float d2 = dot(near, near) + 0.0016;
    float d = sqrt(d2);
    float fall = sqrt(long2) / (d * sqrt(d2 + 0.25 * long2));
    soft += colour * fall * max(dot(near, n) / d * 0.85 + 0.15, 0.0);
    float ahead = dot(way, run);
    float along = clamp((ahead * dot(way, to) - dot(run, to)) / max(long2 - ahead * ahead, 0.0001), 0.0, 1.0);
    vec3 seen = to + run * along;
    float far = length(seen);
    float wide = 0.026 / far;
    float spread = alpha * alpha * 0.5 + wide * wide;
    shine += colour * (wide / (wide + alpha * 0.9)) * exp((dot(seen, way) / far - 1.0) / spread);
  }
  float palaceUnder(vec2 p, float soft) {
    float half2 = p.y < 0.1 ? mix(3.95, 4.6, (p.y - ${n(DOORS)}) / ${n(-DOORS)}) : p.y < 1.0 ? 6.2 : mix(6.2, 4.0, (p.y - 1.0) / 2.3);
    vec3 past = vec3(abs(p.x) - half2, ${n(DOORS)} - p.y, p.y - ${n(CANOPY)});
    vec3 seen = 1.0 - smoothstep(-soft, soft, past);
    return seen.x * seen.y * seen.z;
  }
  // The bulb nearest a place on the underside: how far off it is, and how brightly it burns.
  vec2 palaceBulb(vec2 p) {
    vec2 q = p - vec2(0.0, ${n(DOORS)});
    float ring = ${n(RINGS.from)} + ${n(RINGS.step)} * max(0.0, floor((length(q) - ${n(RINGS.from)}) / ${n(RINGS.step)} + 0.5));
    float count = max(6.0, floor(PI * ring / ${n(RINGS.apart)} + 0.5));
    float turn = clamp(floor(atan(q.y, q.x) / PI * count + 0.5), 0.0, count) / count * PI;
    float wave = 0.5 + 0.5 * sin(ring * 0.924 - uSeconds * 1.1);
    return vec2(distance(q, vec2(cos(turn), sin(turn)) * ring), 0.62 + 0.38 * wave * wave);
  }
  // That underside, seen in what shines.
  vec3 palaceBulbs(vec3 at, vec3 way, float alpha) {
    float far = (${n(SOFFIT - 0.06)} - at.y) / max(way.y, 0.02);
    vec2 p = at.xz + way.xz * far;
    float blur = far * alpha * 0.55 + 0.5 * length(fwidth(p));
    vec2 bulb = palaceBulb(p);
    float size = 0.0022 + blur * blur;
    float dots = 0.0022 / size * exp(-bulb.x * bulb.x / size) * bulb.y;
    vec3 even = vec3(0.34, 0.16, 0.036);
    vec3 field = mix(even * 0.35 + vec3(4.2, 2.5, 0.9) * dots, even * 1.25, smoothstep(0.07, 0.2, blur));
    return field * palaceUnder(p, 0.02 + blur) * smoothstep(0.02, 0.1, way.y) * step(0.0, far);
  }
`
// The road after rain: a film of water over all of it, lying a little deeper here than there.
const ROAD = /* glsl */ `
  if (journeyAt.y < -0.05 && journeyAt.z > 5.0 && journeyPlain.y > 0.9) {
    vec2 q = journeyAt.xz * vec2(0.5, 0.9);
    float lies = 0.5 + 0.25 * sin(q.x * 1.1 + 1.9 * sin(q.y * 0.8 + 0.4)) + 0.25 * sin(q.y * 1.9 + 1.3 * sin(q.x * 1.7 + 2.0));
    roughnessFactor = mix(0.05, 0.12, smoothstep(0.2, 0.8, lies));
    diffuseColor.rgb *= mix(0.6, 1.0, lies);
  }
`
const STREET = /* glsl */ `
  if (journeyAt.z > -4.6 && journeyAt.y < 13.0) {
    vec3 palaceWay = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix);
    float palaceAlpha = max(material.roughness * material.roughness, 0.004);
    vec3 palaceGive = material.specularColorBlended + (1.0 - material.specularColorBlended) * pow(1.0 - saturate(dot(normal, geometryViewDir)), 5.0) * (1.0 - material.roughness);
    if (journeyAt.z > -0.4 && journeyAt.y > 3.0) {
      vec3 soft = vec3(0.0), shine = vec3(0.0);
      ${NEON.map(({ from, to, color, power }) => `palaceTube(${v3(from)}, ${v3(to)}, ${linear(color, power)}, journeyAt, journeyFacing, palaceWay, palaceAlpha, soft, shine);`).join("\n      ")}
      reflectedLight.directDiffuse += soft * 0.34 * material.diffuseContribution;
      reflectedLight.directSpecular += (shine * 3.2 + soft * 0.1 * material.roughness) * palaceGive;
    }
    // (Gold makes a warm light warmer still, and orange: in gold they are seen a little paler than they burn.)
    if (journeyAt.y < ${n(SOFFIT - 0.02)} && journeyPlain.y < 0.9) reflectedLight.directSpecular += palaceBulbs(journeyAt, palaceWay, palaceAlpha) * palaceGive * mix(vec3(1.0), vec3(0.96, 1.25, 1.8), material.metalness);
    // The brass the bulbs are set in, lit by each of them.
    if (journeyPlain.y < -0.9 && abs(journeyAt.y - ${n(SOFFIT)}) < 0.03) {
      vec2 bulb = palaceBulb(journeyAt.xz);
      totalEmissiveRadiance += vec3(0.95, 0.47, 0.1) * (0.1 + 0.85 * exp(-bulb.x * bulb.x * 75.0)) * bulb.y;
    }
    // Low over the pavement the sky is hidden by the houses.
    if (journeyPlain.y > 0.9 && journeyAt.y < 0.1 && palaceWay.z < 0.0) reflectedLight.indirectSpecular *= smoothstep(7.0, 12.0, palaceWay.y / -palaceWay.z * (journeyAt.z + 0.3));
    #ifndef JOURNEY_MIRROR
      if (journeyPlain.y > 0.9 && journeyAt.y < 0.03 && journeyAt.z > ${n(DOORS)}) {
        // From the pavement it is the doors that are seen, and over them the bulbs.
        bool close = journeyAt.z < 5.25;
        vec3 seen = palaceFront(journeyAt, palaceWay, close ? ${n(DOORS)} : 1.6);
        if (close) {
          float high = (journeyAt.z - ${n(DOORS)}) * palaceWay.y / max(-palaceWay.z, 0.02);
          seen = seen * (1.0 - smoothstep(${n(SOFFIT - 0.2)}, ${n(SOFFIT)}, high)) + palaceBulbs(journeyAt, palaceWay, palaceAlpha);
        }
        reflectedLight.indirectSpecular += seen * 1.9 * pow(1.0 - saturate(dot(normal, geometryViewDir)), 3.6);
      }
    #else
      // Water gives back most of what it meets at a glance, and little of what it meets steeply.
      // (A facet that leans away would look under the houses, where the mirror's picture is empty.)
      if (journeyMirror > 0.0 && journeyAt.z > ${n(DOORS)}) reflectedLight.indirectSpecular += journeyReflected(journeyAt, vec3(journeyFacing.xy, max(journeyFacing.z, 0.0)), material.roughness * (journeyAt.y < -0.05 ? 1.0 : 0.5)) * journeyMirror * 1.9 * pow(1.0 - saturate(dot(journeyFacing, inverseTransformDirection(geometryViewDir, viewMatrix))), 3.6);
    #endif
  }
`

// The hall with its lamps up, on what the engine draws of it: a warm light thrown on the gilding round
// the stage from a slot in the ceiling, and the pattern of the carpet.
const HOUSE_HEAD = /* glsl */ `
  uniform float uCoves[6];
  // What the lit ceiling comes to at a place under it: its bays go down one after another, and the
  // last rows lie in the shade of the projection room.
  vec3 palaceHouse(vec3 at, vec3 n) {
    float bay = clamp((at.z + 31.2) / 3.7 - 0.5, 0.0, 4.999);
    int i = int(bay);
    return vec3(1.0, 0.77, 0.42) * mix(uCoves[i], uCoves[i + 1], fract(bay)) * (0.6 + 0.4 * n.y) * mix(0.16, 1.0, (1.0 - smoothstep(-17.5, -12.6, at.z)));
  }
`
export const HALL_LIGHT = {
  head: HOUSE_HEAD + /* glsl */ `
    uniform float uHouse;
    // Scales of fans, each with rays and a rim, as deco carpets were woven.
    vec3 palaceCarpet(vec2 p, float wide) {
      vec2 cell = vec2(0.62, 0.31);
      vec3 cloth = vec3(0.16, 0.006, 0.016);
      vec3 seen = cloth;
      float row = floor(p.y / cell.y);
      for (int i = 1; i >= 0; i--) {
        float r = row - float(i);
        float shift = mod(r, 2.0) * 0.5;
        vec2 q = vec2((fract(p.x / cell.x + shift) - 0.5) * cell.x, p.y - r * cell.y);
        float far = length(q) / (cell.x * 0.5);
        if (far > 1.0) continue;
        float soft = wide / (cell.x * 0.5) + 0.01;
        float ray = abs(fract(atan(q.x, q.y) / 3.14159 * 11.0 + 0.5) - 0.5) * 2.0;
        vec3 fan = mix(cloth, vec3(0.42, 0.2, 0.045), smoothstep(0.62 - soft, 0.62 + soft, ray) * smoothstep(0.34, 0.36, far) * (1.0 - smoothstep(0.78, 0.8, far)));
        fan = mix(fan, vec3(0.008, 0.07, 0.075), (1.0 - smoothstep(0.34 - soft, 0.34 + soft, far)));
        fan = mix(fan, vec3(0.42, 0.2, 0.045), (1.0 - smoothstep(0.03, 0.045 + soft, abs(far - 0.92))) + (1.0 - smoothstep(0.02, 0.035 + soft, abs(far - 0.36))));
        seen = fan;
      }
      return mix(seen, vec3(0.15, 0.028, 0.018), smoothstep(0.05, 0.16, wide));
    }
  `,
  before: /* glsl */ `
    if (journeyAt.z < -3.6 && journeyAt.y < 0.05 && journeyPlain.y > 0.9 && journeySheen > 0.0) {
      vec2 on = journeyAt.z > -8.7 ? journeyAt.xz : vec2(atan(journeyAt.x, journeyAt.z + 38.0) * 18.0, length(journeyAt.xz + vec2(0.0, 38.0)));
      diffuseColor.rgb = palaceCarpet(on, max(fwidth(on.x), fwidth(on.y)) * 0.7) * mix(0.75, 1.15, surfaceHere.z);
    }
    // The floor of the projection room, laid in squares.
    if (journeyAt.z > -8.5 && journeyAt.z < -4.0 && abs(journeyAt.y - 4.86) < 0.02 && journeyPlain.y > 0.9) {
      vec2 square = journeyAt.xz / 0.32;
      vec2 side = clamp((abs(fract(square * 0.5) * 2.0 - 1.0) - 0.5) / max(fwidth(square), 0.0001), -0.5, 0.5);
      diffuseColor.rgb = mix(vec3(0.009, 0.016, 0.017), vec3(0.3, 0.215, 0.105), 0.5 + 2.0 * side.x * side.y);
    }
  `,
  body: /* glsl */ `
    if (journeyAt.z < -9.3 && journeyAt.y < 0.6) reflectedLight.directDiffuse += palaceHouse(journeyAt, journeyFacing) * 0.55 * material.diffuseContribution;
    if (journeyAt.z < -28.6 && uHouse > 0.0) {
      vec3 to = vec3(0.0, 10.2, -18.0) - journeyAt;
      float d = length(to);
      to /= d;
      vec3 light = vec3(1.0, 0.81, 0.45) * uHouse * 1.7;
      vec3 eye = inverseTransformDirection(geometryViewDir, viewMatrix);
      float alpha = max(material.roughness * material.roughness, 0.05);
      float peak = max(dot(journeyFacing, normalize(to + eye)), 0.0);
      float lobe = alpha * alpha / pow(peak * peak * (alpha * alpha - 1.0) + 1.0, 2.0);
      float square = max(dot(journeyFacing, to), 0.0);
      reflectedLight.directDiffuse += light * square * material.diffuseContribution;
      reflectedLight.directSpecular += light * square * material.specularColorBlended * min(lobe * 0.12, 1.6);
    }
  `,
  key: "hall",
}

// The hall's coves: each point is lit by the lamp hidden at the foot of its own bay, and by the glass
// lamp in the middle of it.
const COVE = "#ffeeb0"
export const COVE_LIGHT = {
  vertexHead: "attribute vec4 aCove; attribute float aBay; varying vec4 vCove; varying float vBay;",
  vertex: "vCove = aCove; vBay = aBay;",
  head: /* glsl */ `
    varying vec4 vCove;
    varying float vBay;
    uniform float uCoves[6];
    const vec3 COVE = ${linear(COVE)};
  `,
  body: /* glsl */ `
    int bay = int(vBay + 0.5);
    float lamp = uCoves[bay];
    totalEmissiveRadiance *= lamp;
    {
      vec2 to = vec2(-0.42 - vCove.x, -0.18 - vCove.y);
      float d = length(to);
      float square = max((to.x * vCove.z + to.y * vCove.w) / d, 0.0);
      float fall = square / (d + 0.12) * 1.5 + 0.5 * max(-vCove.z, 0.0) * exp(-0.75 * max(vCove.y, 0.0));
      vec3 light = COVE * lamp * fall * 0.9;
      // The glass lamp in the middle of the bay, on the wall round it.
      float low = -0.045 * (28.4 - length(journeyAt.xz + vec2(0.0, 38.0))) + 1.5;
      vec2 off = vec2(vCove.y - 1.72, journeyAt.y - clamp(journeyAt.y, low, low + 1.4));
      light += vec3(1.0, 0.72, 0.3) * lamp * 2.0 * smoothstep(-1.4, -0.2, vCove.x) / (1.0 + 7.0 * dot(off, off));
      reflectedLight.directDiffuse += light * material.diffuseContribution * RECIPROCAL_PI;
      reflectedLight.directSpecular += light * material.specularColorBlended * 0.3;
    }
  `,
  key: "cove",
}

// Adds chunks to a material of the engine's before it is first compiled.
export function lightBy(material, { vertexHead = "", vertexNormal, vertexPlace, vertex = "", head = "", before = "", body = "", uniforms, key }) {
  const { onBeforeCompile: own, customProgramCacheKey: known } = material
  material.onBeforeCompile = (shader, gl) => {
    own.call(material, shader, gl)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${vertexHead}`)
      .replace("#include <begin_vertex>", `${vertexPlace ?? "#include <begin_vertex>"}\n${vertex}`)
    if (vertexNormal) shader.vertexShader = shader.vertexShader.replace("#include <beginnormal_vertex>", vertexNormal)
    const declared = head.replace(/^\s*uniform \w+ (\w+);$/gm, (line, name) => (new RegExp(`uniform [\\w ]+ ${name};`).test(shader.fragmentShader) ? "" : line))
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <lights_physical_pars_fragment>", `#include <lights_physical_pars_fragment>\n${declared}`)
      .replace("#include <emissivemap_fragment>", `${before}\n#include <emissivemap_fragment>`)
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>\n${body}`)
  }
  material.customProgramCacheKey = () => `${known.call(material)}-${key}`
}
export const STREET_LIGHT = { head: STREET_HEAD, before: ROAD, body: STREET, uniforms: { uSeconds: SECONDS, uFront: FRONT }, key: "street" }

// A seat's back: drawn down by brass buttons, so that the velvet stands up in diamonds between them.
export const BUTTONED = {
  vertexHead: "varying vec3 vSeat; varying vec3 vSeatX; varying vec3 vSeatY; varying float vSeatBack;",
  vertex: /* glsl */ `
    vSeat = position;
    vSeatBack = normal.z;
    vSeatX = normalMatrix * (mat3(instanceMatrix) * vec3(1.0, 0.0, 0.0));
    vSeatY = normalMatrix * (mat3(instanceMatrix) * vec3(0.0, 1.0, 0.0));
  `,
  head: HOUSE_HEAD + /* glsl */ `
    varying vec3 vSeat;
    varying vec3 vSeatX;
    varying vec3 vSeatY;
    varying float vSeatBack;
    const vec2 TUFT = vec2(0.134, 0.138);
    float palaceTuft(vec2 p) {
      vec2 q = vec2(p.x, p.y - 0.665) / TUFT;
      return pow(abs(sin(PI * (q.x + q.y)) * sin(PI * (q.x - q.y))) + 0.003, 0.42);
    }
  `,
  before: /* glsl */ `
    float tufted = 0.0;
    if (journeySheen > 0.0 && abs(vSeatBack) > 0.3 && vSeat.y > 0.4) {
      vec2 p = vSeat.xy;
      float inside = (1.0 - smoothstep(0.205, 0.238, abs(p.x))) * smoothstep(0.42, 0.46, p.y) * (1.0 - smoothstep(0.88, 0.915, p.y));
      float e = 0.003 + fwidth(p.x);
      float here = palaceTuft(p);
      vec2 slope = vec2(palaceTuft(p + vec2(e, 0.0)) - palaceTuft(p - vec2(e, 0.0)), palaceTuft(p + vec2(0.0, e)) - palaceTuft(p - vec2(0.0, e))) / (2.0 * e);
      vec2 q = vec2(p.x, p.y - 0.665) / TUFT;
      vec2 near = vec2(floor(q.x + q.y + 0.5), floor(q.x - q.y + 0.5));
      vec2 off = (q - 0.5 * vec2(near.x + near.y, near.x - near.y)) * TUFT;
      float button = (1.0 - smoothstep(0.011 - fwidth(p.x) * 0.5, 0.011 + fwidth(p.x) * 0.5, length(off))) * inside;
      slope = mix(slope * 0.026, -off * 70.0, button);
      normal = normalize(normal - (normalize(vSeatX) * slope.x + normalize(vSeatY) * slope.y) * inside);
      tufted = inside * (1.0 - smoothstep(0.1, 0.72, here)) * (1.0 - button);
      journeyFacing = inverseTransformDirection(normal, viewMatrix);
    }
  `,
  body: /* glsl */ `
    // Low down between the rows little of the ceiling is seen.
    vec3 house = palaceHouse(journeyAt, journeyFacing) * smoothstep(-0.1, 0.95, vSeat.y);
    reflectedLight.directDiffuse += house * 0.62 * material.diffuseContribution;
    if (journeySheen > 0.0) reflectedLight.directDiffuse += house * material.diffuseContribution * 1.6 * pow(1.0 - saturate(dot(normal, geometryViewDir)), 3.0);
    else reflectedLight.directSpecular += house * material.specularColorBlended * 0.5;
    float deepen = 1.0 - 0.8 * tufted;
    reflectedLight.indirectDiffuse *= deepen;
    reflectedLight.directDiffuse *= deepen;
  `,
  key: "buttoned",
}
