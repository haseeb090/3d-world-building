// The front of a strongroom's box, looked at from near: brass that has been handled for years, two
// keyholes that nobody left quite upright, and a number cut into a plate of blue enamel. There are
// hundreds, and one material for each size of them: what differs is four numbers that a box has of
// its own (`aOwn`): the one on its plate, where its grain and its stains fall, how old it looks (0 to
// 1), and which of its keyholes catches the light (1 or 2; 0 for neither).
import * as THREE from "three"
import { inWorld } from "./style"
import { GALLERY } from "./world"

// The ten figures side by side, in the page's own face.
export function figures() {
  const [wide, high] = [64, 96]
  const canvas = document.createElement("canvas")
  canvas.width = wide * 10
  canvas.height = high
  const pen = canvas.getContext("2d")
  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 8
  const draw = () => {
    pen.fillStyle = "#000000"
    pen.fillRect(0, 0, canvas.width, high)
    pen.fillStyle = "#ffffff"
    pen.textAlign = "center"
    pen.font = `600 ${high * 0.95}px ${getComputedStyle(document.body).fontFamily}`
    for (let figure = 0; figure < 10; figure++) pen.fillText(figure, (figure + 0.5) * wide, high * 0.835)
    texture.needsUpdate = true
  }
  draw()
  document.fonts?.ready.then(draw) // again, once the face has come
  return texture
}

const VERTEX = /* glsl */ `
  #ifdef USE_INSTANCING
    attribute vec4 aOwn;
  #else
    uniform vec4 uOwn;
  #endif
  uniform float uWay; // -1 where the front was built turned about
  varying vec3 vFront;
  varying vec3 vFacing; // which way it looks
  flat varying vec4 vOwn;
`
const PASS = /* glsl */ `
  vec3 frontOut = vec3(-uWay, 0.0, 0.0);
  #ifdef USE_INSTANCING
    vOwn = aOwn;
    frontOut = mat3(instanceMatrix) * frontOut;
  #else
    vOwn = uOwn;
  #endif
  vFacing = normalMatrix * frontOut;
  vFront = position * vec3(uWay, 1.0, uWay);
  vSurfUv = aUv + vOwn.y * vec2(3.1, 7.7); // no two cut from the same part of the sheet
`
const HEAD = /* glsl */ `
  uniform sampler2D uFigures;
  uniform vec2 uHalf; // half its width and its height
  uniform vec4 uPlate; // the plate: its middle, across and up, and half its size
  uniform vec4 uLocks; // the locks: how far across each is, how far up, and how big
  uniform vec4 uAsked; // the box on the left wall that is asked for now: where its middle is (z, y), its number, and how far its light is up
  uniform vec2 uAskedHalf; // half its size
  uniform vec3 uWarm;
  varying vec3 vFront;
  varying vec3 vFacing;
  flat varying vec4 vOwn;
  vec2 frontLean; // how far the surface leans, across and up
  float frontFlat; // how far its bevels lie down
  vec3 frontCaught;
  float frontHash(vec2 p) {
    uvec2 u = uvec2(ivec2(p) + 9000);
    uint x = u.x * 1664525u + u.y * 1013904223u;
    x ^= x >> 16u; x *= 2246822519u; x ^= x >> 13u; x *= 3266489917u; x ^= x >> 16u;
    return float(x) / 4294967295.0;
  }
  float frontNoise(vec2 p) {
    vec2 i = floor(p), f = p - i;
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(frontHash(i), frontHash(i + vec2(1.0, 0.0)), f.x), mix(frontHash(i + vec2(0.0, 1.0)), frontHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
`
const COLOUR = /* glsl */ `
  frontLean = vec2(0.0);
  frontFlat = 0.0;
  frontCaught = vec3(0.0);
  {
    vec2 here = vFront.zy;
    vec2 wide = max(fwidth(here), vec2(0.0001));
    float pixel = max(wide.x, wide.y);
    // The number: three figures, read along the slope of the page so that far ones go soft.
    vec2 on = (here - uPlate.xy) / uPlate.w;
    vec2 cell = vec2(on.x / 1.2 + 1.5, on.y / 1.8 + 0.5);
    float column = clamp(floor(cell.x), 0.0, 2.0);
    float number = floor(vOwn.x + 0.5);
    float figure = column < 0.5 ? floor(number / 100.0) : mod(column < 1.5 ? floor(number / 10.0) : number, 10.0);
    vec2 at = vec2((figure + clamp(cell.x - column, 0.0, 1.0)) / 10.0, cell.y);
    vec2 alongX = dFdx(cell) * vec2(0.1, 1.0), alongY = dFdy(cell) * vec2(0.1, 1.0);
    float inside = step(abs(cell.x - 1.5), 1.5) * step(abs(cell.y - 0.5), 0.5);
    float ink = textureGrad(uFigures, at, alongX, alongY).r * inside;
    float above = textureGrad(uFigures, at + vec2(0.0, 0.028), alongX, alongY).r * inside;
    bool plate = vFront.x < -0.017 && journeyMetal < 0.5;
    vec2 toOne = (here - uLocks.xz) / uLocks.w, toTwo = (here - uLocks.yz) / uLocks.w;
    float second = step(dot(toTwo, toTwo), dot(toOne, toOne));
    vec2 lock = mix(toOne, toTwo, second);
    if (plate) {
      // Cut in and filled with pale gold: its upper edge in shade, the lower one catching the light.
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.8, 0.5), ink);
      diffuseColor.rgb *= 1.0 - 0.6 * max(ink - above, 0.0);
      diffuseColor.rgb += vec3(0.3, 0.26, 0.17) * max(above - ink, 0.0);
      journeyRough = mix(journeyRough, 0.4, ink);
      journeyMetal = mix(journeyMetal, 0.8, ink); // so that it is seen in whatever light its brass is
    } else if (vFront.x < -0.019 && dot(lock, lock) < 1.0) {
      // A lock: turned, a little domed, with a keyhole left at whatever angle the key was drawn out.
      float hang = frontHash(vec2(vOwn.y * 977.0, second * 7.0)) - 0.5;
      hang = abs(hang) > 0.43 ? 1.5 : hang * 0.7;
      vec2 turned = vec2(cos(hang) * lock.x + sin(hang) * lock.y, cos(hang) * lock.y - sin(hang) * lock.x);
      float hole = min(length(turned - vec2(0.0, 0.2)) - 0.21, max(abs(turned.x) - 0.1 + 0.05 * turned.y, abs(turned.y + 0.14) - 0.36));
      float soft = pixel / uLocks.w;
      float dark = 1.0 - smoothstep(-soft, soft, hole);
      float groove = 1.0 - smoothstep(0.0, 0.05 + soft, abs(length(lock) - 0.72));
      diffuseColor.rgb *= 1.0 - 0.45 * groove;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.01, 0.008), dark);
      journeyMetal *= 1.0 - dark;
      journeyRough = mix(journeyRough, 0.7, dark);
      frontLean = lock * 0.3 * (1.0 - dark);
      // The one that catches the light does so along the near lip of its hole.
      if (abs(vOwn.w - 1.0 - second) < 0.5) {
        float lip = (1.0 - smoothstep(0.0, 0.05 + soft, abs(hole - 0.02))) * smoothstep(-0.4, 0.6, dot(normalize(turned + vec2(0.0, 0.1)), vec2(-0.75, -0.66)));
        frontCaught = vec3(1.0, 0.84, 0.5) * 3.6 * lip;
      }
      if (abs(vOwn.x - uAsked.z) < 0.5) frontCaught += uWarm * 2.4 * dark * uAsked.w;
    } else if (journeyMetal > 0.5 && vSurf.x > 0.5) {
      // The brass: gone brown in clouds and into its corners, kept bright about the locks by hands.
      float cloud = frontNoise(here * 8.0 + vOwn.y * 61.0) * 0.55 + frontNoise(here * 23.0 + vOwn.y * 37.0) * 0.3 + frontNoise(here * 67.0 + vOwn.y * 17.0) * 0.15;
      vec2 edge = uHalf - abs(here);
      float corner = (1.0 - smoothstep(0.0, 0.05, min(edge.x, edge.y)));
      float hands = (1.0 - smoothstep(1.4, 4.6, length(lock)));
      float brown = clamp(vOwn.z * (smoothstep(0.34, 0.72, cloud) + 0.4 * corner) * (1.0 - 0.8 * hands), 0.0, 1.0);
      diffuseColor.rgb *= mix(vec3(1.0 + 0.1 * hands * vOwn.z), vec3(0.6, 0.5, 0.4), brown);
      journeyRough += 0.16 * brown - 0.05 * hands * vOwn.z;
      // The line cut round it, and its bevel, are thinner than a dot of the picture from a few steps
      // off: their walls, each catching another light, would be a row of sparks that runs as the
      // visitor walks. They lie down by then, and the line is drawn as dark as it comes to.
      float line = min(0.02, uHalf.y * 0.26) + 0.0022;
      vec2 lies = smoothstep(vec2(0.0015), vec2(0.0035), wide);
      vec2 off = abs(edge - line);
      vec2 cut = clamp((min(edge + 0.5 * wide, line + 0.0022) - max(edge - 0.5 * wide, line - 0.0022)) / wide, 0.0, 1.0) * step(line, edge.yx) * lies;
      frontFlat = off.x < off.y ? lies.x : lies.y;
      diffuseColor.rgb *= 1.0 - 0.5 * max(cut.x, cut.y);
    } else if (all(lessThan(abs(here - uPlate.xy), uPlate.zw * 1.2))) frontFlat = smoothstep(0.0015, 0.0035, pixel); // so does the plate's rim
  }
`
const NORMAL = /* glsl */ `
  if (frontFlat > 0.0) {
    vec3 front = normalize(vFacing);
    float leans = (1.0 - smoothstep(0.9, 0.97, dot(normal, front)));
    normal = normalize(mix(normal, front, frontFlat * leans));
    diffuseColor.rgb *= 1.0 - 3.2 * leans * frontFlat * (1.0 - frontFlat); // half way down it would meet the lamps
  }
  if (dot(frontLean, frontLean) > 0.0) {
    // Its own two ways, as they lie on the screen.
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    vec2 hx = dFdx(vFront.zy), hy = dFdy(vFront.zy);
    vec3 qx = cross(py, normal), qy = cross(normal, px);
    vec3 across = qx * hx.x + qy * hy.x, rise = qx * hx.y + qy * hy.y;
    float most = max(dot(across, across), dot(rise, rise));
    if (most > 0.0) normal = normalize(normal + (across * frontLean.x + rise * frontLean.y) * inversesqrt(most));
  }
`

// Light from inside the one that is asked for finds the slit round it, and the sides of those next to
// it. Not the open drawer's, which stands out in front of them; nor is there a slit along the ledge.
const ASKED = /* glsl */ `
  #ifdef IN_THE_WALL
    if (uAsked.w > 0.0 && journeyAt.x < 0.0) {
      vec2 past = abs(journeyAt.zy - uAsked.xy) - uAskedHalf;
      float beyond = max(past.x, past.y);
      frontCaught += uWarm * 2.2 * uAsked.w * (1.0 - smoothstep(0.002, 0.011, beyond)) * smoothstep(-0.009, -0.002, beyond) * smoothstep(-0.0154, -0.0085, vFront.x) * smoothstep(0.012, 0.03, journeyAt.y - ${GALLERY.ledge.toFixed(3)});
    }
  #endif
`

// `half`, `plate`, `locks`: where things are on a front of this size (world.js FRONTS). `own` is for
// one that stands by itself. `asked`: the uniforms all of them share.
export function frontMaterial(texture, asked, { half, plate, locks }, { own, way = 1 } = {}) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 })
  if (!own) material.defines.IN_THE_WALL = "" // three tells only the vertices that they are instanced
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uFigures: { value: texture }, uHalf: { value: new THREE.Vector2(...half) }, uPlate: { value: new THREE.Vector4(...plate) }, uLocks: { value: new THREE.Vector4(...locks) },
      uOwn: { value: new THREE.Vector4(...(own || [])) }, uWay: { value: way }, ...asked,
    })
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${VERTEX}`)
      .replace("vSurfUv = aUv;", PASS)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${HEAD}`)
      .replace("journeyLetThrough = journeyThrough;", `journeyLetThrough = journeyThrough;\n${COLOUR}`)
      .replace("vec3 journeyAt = cameraPosition", `${NORMAL}\n  vec3 journeyAt = cameraPosition`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${ASKED}\n  totalEmissiveRadiance += frontCaught;`)
  }
  material.customProgramCacheKey = () => "vault-front"
  return inWorld(material)
}
