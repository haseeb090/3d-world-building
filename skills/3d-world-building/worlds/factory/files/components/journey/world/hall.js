// What polished steel and gloss paint give back: the hall they stand in. The engine's own
// reflections are felt through cells a hand wide, which is right for a floor or a column and says
// nothing about a car's door; so the hall is drawn once all round from the middle of a bay, dark and
// with its lamps lit, and what is polished looks along its own reflection to the wall, the roof or
// the floor it would meet, and reads the picture there. Every bay is like the last, so one picture
// serves the whole length of it.
import * as THREE from "three"
import { inWorld } from "./style"
import { DOOR, HALL } from "./world"

const FROM = new THREE.Vector3(-1.2, 2.6, -19)
export const SEEN = { dark: { value: null }, lit: { value: null }, share: { value: 0 }, door: { value: 0 } }

const HEAD = /* glsl */ `
  uniform samplerCube uHallDark;
  uniform samplerCube uHallLit;
  uniform float uHallShare;
  uniform float uHallDoor;
  varying float vHallBay;
  vec3 hallSeen(vec3 at, vec3 way, float rough) {
    vec3 from = at - vec3(0.0, 0.0, vHallBay);
    vec3 low = vec3(${(-HALL.wide).toFixed(1)}, 0.0, ${(FROM.z - 34).toFixed(1)}), high = vec3(${HALL.wide.toFixed(1)}, ${(HALL.gutter + 0.9).toFixed(1)}, ${(FROM.z + 34).toFixed(1)});
    vec3 to = (mix(low, high, step(0.0, way)) - from) / (abs(way) + 1e-4) * (step(0.0, way) * 2.0 - 1.0);
    vec3 look = from + way * max(0.0, min(to.x, min(to.y, to.z))) - vec3(${FROM.toArray().map((value) => value.toFixed(2)).join(", ")});
    // As blurred as the thing is rough: each smaller copy of the picture is twice as soft.
    // Where the sheet turns fast, a pixel takes in more of the hall than one of the picture's own.
    float soft = clamp(max(1.0 + log2(max(rough, 0.03) * 19.0), log2(length(fwidth(way)) * 330.0)), 0.0, 6.5);
    vec3 seen = mix(textureLod(uHallDark, look, soft).rgb, textureLod(uHallLit, look, soft).rgb, uHallShare);
    // And the dock's door, as far as it is up, with the morning in it.
    vec3 out2 = at + way * ((${HALL.dock.toFixed(1)} - at.z) / min(way.z, -1e-3));
    float edge = 0.05 + rough * 1.5;
    float open = step(way.z, -0.01) * smoothstep(-edge, edge, ${(DOOR.wide / 2).toFixed(2)} - abs(out2.x - ${DOOR.x.toFixed(2)})) * smoothstep(-edge, edge, uHallDoor * ${DOOR.high.toFixed(2)} - out2.y);
    // Sky over a wood, a wall, and wet ground that shines the more the flatter it is looked along.
    float side = way.x / max(-way.z, 1e-3), up = way.y / max(length(way.xz), 1e-3), blur = 0.01 + rough * 0.25;
    float wood = 0.15 + 0.035 * sin(side * 23.0) + 0.028 * sin(side * 57.0 + 1.0) + 0.016 * sin(side * 131.0);
    vec3 day = mix(vec3(1.15, 1.32, 1.42), vec3(0.42, 0.78, 1.35), smoothstep(0.1, 0.6, up));
    day = mix(vec3(0.11, 0.15, 0.145), day, smoothstep(-blur, blur, up - wood));
    day = mix(mix(vec3(0.05, 0.06, 0.065), vec3(0.62, 0.62, 0.56), smoothstep(-0.4, -0.02, up)), day, smoothstep(-blur, blur, up - 0.01));
    return mix(seen, day, open);
  }
`
const BAY = /* glsl */ `
  vec4 hallStands = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  #ifdef USE_BATCHING
    hallStands = modelMatrix * batchingMatrix[3];
  #endif
  #ifdef USE_INSTANCING
    hallStands = modelMatrix * instanceMatrix[3];
  #endif
  vHallBay = floor((hallStands.z - ${FROM.z.toFixed(1)}) / ${HALL.bay.toFixed(1)} + 0.5) * ${HALL.bay.toFixed(1)};
`
// Paint on a casting goes first where it is handled and knocked: along its edges, in chips, down to
// the primer and then the iron. Told by how sharply the surface turns there, and only near to,
// where that is wider than a pixel.
const WEAR = /* glsl */ `
  #include <normal_fragment_maps>
  {
    vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition), nx = dFdx(vNormal), ny = dFdy(vNormal);
    float curve = sqrt(max(dot(nx, nx) / max(dot(px, px), 1e-9), dot(ny, ny) / max(dot(py, py), 1e-9)));
    float isPaint = step(0.45, vColor.r) * step(vColor.b, 0.05);
    float layer = floor(max(vSurf.x - 0.5, 0.0));
    float patchy = textureLod(uSurfaces, vec3(vSurfUv * 0.31 + 0.17, layer), 0.0).z;
    float fine = textureLod(uSurfaces, vec3(vSurfUv * 2.3, layer), 0.0).z;
    float close = isPaint * (1.0 - smoothstep(3.5, 8.0, length(vViewPosition)));
    float chip = smoothstep(35.0, 75.0, curve) * 0.5 + patchy * 0.55 + fine * 0.45;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.03, 0.028), close * smoothstep(0.96, 0.99, chip));
    float bare = close * smoothstep(1.005, 1.03, chip);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.33, 0.32), bare);
    metalnessFactor = mix(metalnessFactor, 0.9, bare);
    roughnessFactor = mix(roughnessFactor, 0.4, bare);
  }
`

// Gloss paint with its edges worn, and what is bolted to it; or bare polished steel.
//   paint   "worn", "clean" (no chips: for a phone), or nothing for steel
export function createFinish({ paint = "", ...rest } = {}) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, ...rest })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uHallDark: SEEN.dark, uHallLit: SEEN.lit, uHallShare: SEEN.share, uHallDoor: SEEN.door })
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n  varying float vHallBay;").replace("#include <project_vertex>", `#include <project_vertex>\n${BAY}`)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${HEAD}`)
      .replace("radiance += journeySeen;", "radiance += hallSeen(journeyAt, journeyWay, material.roughness);")
    if (paint === "worn") shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_maps>", WEAR)
  }
  material.customProgramCacheKey = () => `factory-finish-${paint}`
  return inWorld(material)
}

// The two pictures. `take(gl, scene, which)` draws one; until then what is polished sees nothing.
export function createSeen() {
  const make = (size) => new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: size > 4, minFilter: size > 4 ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter })
  const none = make(4)
  const targets = { dark: make(512), lit: make(512) }
  const camera = { dark: new THREE.CubeCamera(0.2, 120, targets.dark), lit: new THREE.CubeCamera(0.2, 120, targets.lit) }
  for (const one of Object.values(camera)) one.position.copy(FROM)
  SEEN.dark.value = SEEN.lit.value = none.texture
  return {
    take(gl, scene, which) {
      const { dark, lit } = SEEN
      const was = [dark.value, lit.value]
      // Nothing may read a picture while it is being drawn into.
      dark.value = lit.value = none.texture
      const shadows = gl.shadowMap.needsUpdate
      camera[which].update(gl, scene)
      gl.shadowMap.needsUpdate = shadows
      ;[dark.value, lit.value] = was
      SEEN[which].value = targets[which].texture
    },
    dispose: () => [none, targets.dark, targets.lit].forEach((target) => target.dispose()),
  }
}
