// What the stone and the water of this set are lit by, and what they give back: the sky of the
// hour, and the screens that stand over them. Written once here, for wet.js and water.js.
//
// A screen is a sheet of light. What it throws on a thing is added up from six patches of it, each
// in the colour that part of the picture has; what is wet shows the picture itself, found by
// following the reflection to the glass.
import * as THREE from "three"
import { moonAt } from "./tide.js"

const PATCHES = 6 // two across, three up
const LUMA = new THREE.Vector3(0.2126, 0.7152, 0.0722)
export const BRIGHT = 1.3 // how bright a screen is, as its own finish draws it (world.js)

export function createGlow(count) {
  const vectors = (many) => Array.from({ length: many }, () => new THREE.Vector3())
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  blank.needsUpdate = true
  const uniforms = {
    uBayTop: { value: new THREE.Color() },
    uBayHorizon: { value: new THREE.Color() },
    uBayGlow: { value: new THREE.Color() },
    uBaySun: { value: new THREE.Vector3(0, 0.1, -1) },
    uBayStars: { value: 0 },
    uBayMoon: { value: new THREE.Vector3(0, -1, 0) },
    uScreenAt: { value: vectors(count) },
    uScreenRight: { value: vectors(count) },
    uScreenUp: { value: vectors(count) },
    uPatch: { value: vectors(count * PATCHES) },
    ...Object.fromEntries(Array.from({ length: count }, (_, index) => [`uScreen${index}`, { value: blank }])),
  }
  const averages = new WeakMap()
  const colour = new THREE.Color()
  const wanted = new THREE.Vector3()
  const turn = new THREE.Matrix3()

  // The mean colour of each patch of a picture, worked out once.
  function average(texture) {
    if (averages.has(texture)) return averages.get(texture)
    const image = texture.image
    if (!image?.width || image.data) return null // (not here yet)
    const small = document.createElement("canvas")
    small.width = 64
    small.height = 96
    const drawing = small.getContext("2d", { willReadFrequently: true })
    drawing.imageSmoothingQuality = "high"
    drawing.drawImage(image, 0, 0, 64, 96)
    const dots = drawing.getImageData(0, 0, 64, 96).data
    const list = Array.from({ length: PATCHES }, () => new THREE.Vector3())
    for (let y = 0; y < 96; y++) {
      for (let x = 0; x < 64; x++) {
        const at = (y * 64 + x) * 4
        colour.setRGB(dots[at] / 255, dots[at + 1] / 255, dots[at + 2] / 255, THREE.SRGBColorSpace)
        // The picture's top row is the screen's highest patch, which comes last.
        const patch = (2 - Math.floor(y / 32)) * 2 + Math.floor(x / 32)
        list[patch].x += colour.r / 1024
        list[patch].y += colour.g / 1024
        list[patch].z += colour.b / 1024
      }
    }
    // By night the eye opens to a dark picture and closes to a white one: so does the light they throw.
    for (const patch of list) patch.divideScalar(0.3 + 1.2 * patch.dot(LUMA))
    averages.set(texture, list)
    return list
  }

  return {
    uniforms,
    sky(look, sunWay, hour) {
      const [aside, up] = moonAt(hour).map((degrees) => (degrees * Math.PI) / 180)
      uniforms.uBayMoon.value.set(Math.sin(aside) * Math.cos(up), Math.sin(up), -Math.cos(aside) * Math.cos(up))

      uniforms.uBayTop.value.copy(look.skyTop)
      uniforms.uBayHorizon.value.copy(look.skyHorizon)
      uniforms.uBayGlow.value.copy(look.glow)
      uniforms.uBaySun.value.copy(sunWay)
      uniforms.uBayStars.value = look.stars
    },
    // One screen as it stands now: its mesh, the size of its picture in the mesh's own units, and
    // how far its light has come round to a picture just chosen (`share`, 0 to 1).
    screen(index, mesh, [wide, high, middle, front], share = 1) {
      const { uScreenAt, uScreenRight, uScreenUp, uPatch } = uniforms
      const texture = mesh?.material.map
      const shown = texture && average(texture)
      if (!shown || mesh.matrixWorld.getMaxScaleOnAxis() < 1e-5) {
        uScreenRight.value[index].set(0, 0, 0)
        uScreenUp.value[index].set(0, 0, 0)
        for (let patch = 0; patch < PATCHES; patch++) uPatch.value[index * PATCHES + patch].set(0, 0, 0)
        return
      }
      turn.setFromMatrix4(mesh.matrixWorld)
      uScreenAt.value[index].set(0, middle, front).applyMatrix4(mesh.matrixWorld)
      uScreenRight.value[index].set(wide / 2, 0, 0).applyMatrix3(turn)
      uScreenUp.value[index].set(0, high / 2, 0).applyMatrix3(turn)
      uniforms[`uScreen${index}`].value = texture
      for (let patch = 0; patch < PATCHES; patch++) uPatch.value[index * PATCHES + patch].lerp(wanted.copy(shown[patch]).multiplyScalar(BRIGHT), share)
    },
    dispose: () => blank.dispose(),
  }
}

export const SKY_GLSL = /* glsl */ `
  uniform vec3 uBayTop;
  uniform vec3 uBayHorizon;
  uniform vec3 uBayGlow;
  uniform vec3 uBaySun;
  uniform vec3 uBayMoon;
  // The sky, seen by what is as rough as this: ink overhead, and the last light lying low where the
  // sun went down. The dome (shore.js) is drawn from it too, so all that shines agrees with it.
  vec3 skySeen(vec3 way, float rough) {
    float high = abs(way.y);
    float soft = 1.0 + 5.0 * rough;
    float toward = max(0.0, 0.5 + 0.5 * dot(normalize(way.xz + 0.00001), normalize(uBaySun.xz)));
    vec3 sky = mix(uBayTop, uBayHorizon * (0.34 + 0.66 * toward * toward), exp(-high * 5.4 / soft));
    sky += uBayGlow * exp(-high * 13.0 / soft) * mix(0.07, 1.0, pow(toward, 9.0 / soft)) / (1.0 + 1.5 * rough);
    // Brightest just where it set, behind the phone.
    sky += uBayGlow * 0.75 * pow(toward, 46.0 / (soft * soft)) * exp(-high * 34.0 / soft) / (1.0 + 2.0 * rough);
    float spread = 0.0006 + rough * rough * 0.5;
    float moon = max(0.0, dot(way, uBayMoon)) * smoothstep(-0.01, 0.03, uBayMoon.y);
    return sky + vec3(0.62, 0.72, 0.8) * exp((moon - 1.0) / spread) * 0.0055 / (0.0011 + spread) * step(0.02, rough);
  }
`
export const glowHead = (count) => /* glsl */ `
  ${SKY_GLSL}
  uniform vec3 uScreenAt[${count}];
  uniform vec3 uScreenRight[${count}];
  uniform vec3 uScreenUp[${count}];
  uniform vec3 uPatch[${count * PATCHES}];
  ${Array.from({ length: count }, (_, index) => `uniform sampler2D uScreen${index};`).join("\n  ")}

  // The light that falls from the screens on something here, facing this way.
  vec3 screenLight(vec3 at, vec3 facing) {
    vec3 sum = vec3(0.0);
    for (int one = 0; one < ${count}; one++) {
      vec3 across = cross(uScreenRight[one], uScreenUp[one]);
      float quarter = length(across);
      if (quarter < 0.0001) continue;
      vec3 front = across / quarter;
      if (dot(at - uScreenAt[one], front) < 0.0) continue;
      for (int patchAt = 0; patchAt < ${PATCHES}; patchAt++) {
        vec3 to = uScreenAt[one] + uScreenRight[one] * (float(patchAt % 2) - 0.5) + uScreenUp[one] * (float(patchAt / 2) - 1.0) * 0.6667 - at;
        float gap = dot(to, to);
        to /= sqrt(gap);
        float size = quarter * ${(4 / PATCHES).toFixed(4)};
        sum += uPatch[one * ${PATCHES} + patchAt] * max(dot(facing, to) * 0.94 + 0.06, 0.0) * max(-dot(to, front), 0.0) * size / (gap + size * 0.3);
      }
    }
    return sum;
  }

  // One screen seen from here looking that way: its picture, and how much of the sky it hides.
  vec4 screenSeen(int one, sampler2D picture, vec3 at, vec3 way, float rough) {
    vec3 across = cross(uScreenRight[one], uScreenUp[one]);
    float quarter = length(across);
    if (quarter < 0.0001) return vec4(0.0);
    vec3 front = across / quarter;
    float along = dot(way, front);
    float far = dot(uScreenAt[one] - at, front) / (abs(along) < 0.0001 ? 0.0001 : along);
    if (far <= 0.0) return vec4(0.0);
    vec3 from = at + way * far - uScreenAt[one];
    vec2 most = vec2(dot(uScreenRight[one], uScreenRight[one]), dot(uScreenUp[one], uScreenUp[one]));
    vec2 on = vec2(dot(from, uScreenRight[one]), dot(from, uScreenUp[one])) / most;
    float wide = rough * rough * 2.2 * far;
    vec2 blur = 0.006 + wide / sqrt(most);
    vec2 body = 1.0 - smoothstep(vec2(1.09, 1.045) - blur, vec2(1.09, 1.045) + blur, abs(on));
    vec2 lit = 1.0 - smoothstep(1.0 - blur, 1.0 + blur, abs(on));
    float share = lit.x * lit.y * step(along, 0.0) / max(1.0, blur.x * 0.8 + blur.y * 0.4);
    float level = log2(max(1.0, wide / sqrt(most.y) * 900.0));
    vec3 seen = share > 0.001 ? textureLod(picture, clamp(on * 0.5 + 0.5, 0.002, 0.998), level).rgb * ${BRIGHT.toFixed(2)} * share : vec3(0.0);
    return vec4(seen, body.x * body.y);
  }
  // The screens, wherever one stands before what is seen that way (the sky, say).
  vec3 screensSeen(vec3 seen, vec3 at, vec3 way, float rough) {
    vec4 found;
    ${Array.from({ length: count }, (_, index) => `found = screenSeen(${index}, uScreen${index}, at, way, rough);\n    seen = seen * (1.0 - found.a) + found.rgb;`).join("\n    ")}
    return seen;
  }
`
