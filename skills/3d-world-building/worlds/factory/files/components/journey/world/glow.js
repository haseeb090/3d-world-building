// What gives light on the line, and the hoses it falls on: the lamps with the lit air under them, the
// arcs with their sparks and smoke, each as few draws as can be. Line.js says how strong each is.
import * as THREE from "three"
import { seeded } from "./build"
import { createMaterial, SECONDS } from "./style"
import { whole } from "./surfaces"
import { BURN, FADE, RISE } from "./weld"
import { LAMP_BAYS, LAMP_HIGH, LAMP_ROWS } from "./world"

const FINISH = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`
const quad = () => new THREE.PlaneGeometry(2, 2)
const many = (geometry, count, sets) => {
  const built = new THREE.InstancedBufferGeometry()
  built.index = geometry.index
  for (const name of ["position", "normal", "uv", ...Object.keys(geometry.attributes)]) if (geometry.attributes[name]) built.setAttribute(name, geometry.attributes[name])
  for (const [name, [array, size]] of Object.entries(sets)) built.setAttribute(name, new THREE.InstancedBufferAttribute(array, size))
  built.instanceCount = count
  return built
}
const still = (mesh, order = 0) => { mesh.frustumCulled = false; mesh.renderOrder = order; return mesh }

// ---------------------------------------------------------------- the lamps
export function createLamps({ lite }) {
  const spots = LAMP_BAYS.flatMap((z, bay) => LAMP_ROWS.map((x) => ({ x, z, bay })))
  const at = new Float32Array(spots.flatMap(({ x, z }) => [x, LAMP_HIGH, z]))
  const levels = new Float32Array(spots.length)
  const disc = many(new THREE.CircleGeometry(0.345, 28).rotateX(Math.PI / 2).translate(0, 0.012, 0), spots.length, { aAt: [at, 3], aLevel: [levels, 1] })
  const face = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      attribute vec3 aAt;
      attribute float aLevel;
      varying float vLevel;
      varying vec2 vOn;
      void main() {
        vLevel = aLevel;
        vOn = position.xz / 0.345;
        gl_Position = projectionMatrix * viewMatrix * vec4(position + aAt, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vLevel;
      varying vec2 vOn;
      void main() {
        // Warm as it comes up, whiter as it burns; brightest at the middle, where the bulb is.
        vec3 lamp = mix(vec3(1.0, 0.5, 0.12), vec3(1.0, 0.86, 0.56), smoothstep(0.2, 1.0, vLevel));
        gl_FragColor = vec4(vec3(0.05, 0.055, 0.06) + lamp * vLevel * vLevel * (7.0 + 14.0 * exp(-dot(vOn, vOn) * 3.0)), 1.0);
        ${FINISH}
      }
    `,
  })
  // The air under each, lit: a cone, brightest where it is looked through longest.
  const high = 6.2
  const cone = many(new THREE.CylinderGeometry(0.38, 3.3, high, 28, 6, true).translate(0, -high / 2, 0), spots.length, { aAt: [at, 3], aLevel: [levels, 1] })
  const air = new THREE.ShaderMaterial({
    uniforms: { uSeconds: SECONDS },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 aAt;
      attribute float aLevel;
      varying float vLight;
      varying vec3 vFacing;
      varying vec3 vEye;
      varying vec3 vPlace;
      void main() {
        vec3 place = position + aAt;
        vLight = aLevel * pow(1.0 - clamp(-position.y / ${high.toFixed(1)}, 0.0, 1.0), 1.7);
        vFacing = normal;
        vEye = cameraPosition - place;
        vPlace = place;
        gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uSeconds;
      varying float vLight;
      varying vec3 vFacing;
      varying vec3 vEye;
      varying vec3 vPlace;
      void main() {
        float far = length(vEye);
        float through = abs(dot(normalize(vFacing), vEye / far));
        float drift = 0.85 + 0.15 * sin(vPlace.x * 1.3 + vPlace.y * 1.9 + uSeconds * 0.21) * sin(vPlace.z * 1.1 - uSeconds * 0.16);
        gl_FragColor = vec4(vec3(1.0, 0.84, 0.52) * vLight * through * through * through * drift * smoothstep(1.5, 7.0, far) * exp(-far * 0.012) * ${lite ? "0.12" : "0.2"}, 1.0);
        ${FINISH}
      }
    `,
  })
  const group = new THREE.Group()
  group.add(still(new THREE.Mesh(disc, face)), still(new THREE.Mesh(cone, air), 5))
  return {
    group,
    set(bays) {
      spots.forEach(({ bay }, index) => { levels[index] = bays[bay] })
      disc.attributes.aLevel.needsUpdate = cone.attributes.aLevel.needsUpdate = true
    },
    dispose: () => [disc, cone, face, air].forEach((thing) => thing.dispose()),
  }
}

// ---------------------------------------------------------------- the hoses
// One length of ribbed hose, drawn as many times as there are hoses, each along a curve of its own.
const HOSE_HEAD = /* glsl */ `
  #include <common>
  attribute vec4 aFrom;
  attribute vec3 aLeave;
  attribute vec3 aCome;
  attribute vec3 aTo;
  attribute vec3 aSide;
  attribute vec4 aLook; // its colour, and whether it is ribbed
  varying vec2 vHose;
  varying vec4 vLook;
  vec3 hoseAt(float u) { float w = 1.0 - u; return w * w * w * aFrom.xyz + 3.0 * w * w * u * aLeave + 3.0 * w * u * u * aCome + u * u * u * aTo; }
  vec3 hoseWay(float u) { float w = 1.0 - u; return normalize(3.0 * w * w * (aLeave - aFrom.xyz) + 6.0 * w * u * (aCome - aLeave) + 3.0 * u * u * (aTo - aCome) + 1e-5); }
`
const HOSE_NORMAL = /* glsl */ `
  #include <beginnormal_vertex>
  vec3 hoseAlong = hoseWay(position.y);
  vec3 hoseOver = normalize(aSide - hoseAlong * dot(aSide, hoseAlong));
  vec3 hoseOut = hoseOver * position.x + cross(hoseAlong, hoseOver) * position.z;
  objectNormal = hoseOut;
`
export function createHoses(count) {
  const blank = (size) => [new Float32Array(count * size), size]
  const geometry = many(whole(new THREE.CylinderGeometry(1, 1, 1, 9, 30, true).translate(0, 0.5, 0)), count, { aFrom: blank(4), aLeave: blank(3), aCome: blank(3), aTo: blank(3), aSide: blank(3), aLook: blank(4) })
  const bend = (shader, lit) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", HOSE_HEAD)
    if (lit) shader.vertexShader = shader.vertexShader.replace("#include <beginnormal_vertex>", HOSE_NORMAL)
    shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      ${lit ? "" : "vec3 hoseAlong = hoseWay(position.y); vec3 hoseOver = normalize(aSide - hoseAlong * dot(aSide, hoseAlong)); vec3 hoseOut = hoseOver * position.x + cross(hoseAlong, hoseOver) * position.z;"}
      transformed = hoseAt(position.y) + hoseOut * aFrom.w;
      vHose = vec2(position.y * distance(aFrom.xyz, aTo) * 1.25 / 0.021, aFrom.w);
      vLook = aLook;`)
  }
  const material = createMaterial("matte", { vertexColors: false, roughness: 0.5 })
  const own = material.onBeforeCompile
  material.onBeforeCompile = (shader, gl) => {
    own.call(material, shader, gl)
    bend(shader, true)
    // Its ribs, drawn in the light it takes, until they are finer than a pixel.
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n  varying vec2 vHose;\n  varying vec4 vLook;")
      .replace("#include <color_fragment>", "#include <color_fragment>\n  diffuseColor.rgb = vLook.rgb;")
      .replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
        {
          float seen = vLook.a * (1.0 - smoothstep(0.25, 0.7, fwidth(vHose.x)));
          vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
          vec3 qx = cross(py, normal), qy = cross(normal, px);
          vec3 way = normalize(qx * dFdx(vHose.x) + qy * dFdy(vHose.x) + 1e-9);
          float rib = 6.2831853 * vHose.x;
          normal = normalize(normal - way * cos(rib) * 0.75 * seen);
          diffuseColor.rgb *= mix(1.0 - 0.2 * vLook.a, 0.45 + 0.75 * smoothstep(-0.7, 0.5, sin(rib)), seen);
        }`)
  }
  const key = material.customProgramCacheKey
  material.customProgramCacheKey = () => `${key()}-hose`
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  depth.onBeforeCompile = (shader) => bend(shader, false)
  depth.customProgramCacheKey = () => "factory-hose-depth"
  const mesh = still(new THREE.Mesh(geometry, material))
  mesh.customDepthMaterial = depth
  mesh.castShadow = mesh.receiveShadow = true
  const { aFrom, aLeave, aCome, aTo, aSide, aLook } = geometry.attributes
  return {
    mesh,
    look(index, { color, r }) {
      aLook.setXYZW(index, ...(color || [0.0075, 0.008, 0.009]), color ? 0 : 1)
      aFrom.setW(index, r)
    },
    set(index, [from, leave, come, to], side) {
      aFrom.setXYZ(index, from.x, from.y, from.z)
      aLeave.setXYZ(index, leave.x, leave.y, leave.z)
      aCome.setXYZ(index, come.x, come.y, come.z)
      aTo.setXYZ(index, to.x, to.y, to.z)
      aSide.setXYZ(index, side.x, side.y, side.z)
    },
    done: () => [aFrom, aLeave, aCome, aTo, aSide].forEach((attribute) => (attribute.needsUpdate = true)),
    dispose: () => [geometry, material, depth].forEach((thing) => thing.dispose()),
  }
}

// ---------------------------------------------------------------- the arcs
const ARC = new THREE.Color(0.56, 0.75, 1)

// A little cloth of soft noise, for the smoke.
function noise(size = 128) {
  const random = seeded(9)
  const data = new Uint8Array(size * size)
  const cells = [4, 8, 16, 32].map((many) => ({ many, at: Array.from({ length: many * many }, () => random()) }))
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let sum = 0
    let weigh = 0
    cells.forEach(({ many, at }, octave) => {
      const [u, v] = [(x / size) * many, (y / size) * many]
      const [i, j] = [Math.floor(u), Math.floor(v)]
      const ease = (f) => f * f * (3 - 2 * f)
      const [a, b] = [ease(u - i), ease(v - j)]
      const read = (di, dj) => at[((j + dj) % many) * many + ((i + di) % many)]
      const share = 0.55 ** octave
      sum += share * ((read(0, 0) * (1 - a) + read(1, 0) * a) * (1 - b) + (read(0, 1) * (1 - a) + read(1, 1) * a) * b)
      weigh += share
    })
    data[y * size + x] = Math.round((sum / weigh) * 255)
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RedFormat)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

export function createArcs(count, { lite }) {
  const shared = { uArc: { value: Array.from({ length: count }, () => new THREE.Vector4()) }, uInto: { value: new Float32Array(count) }, uOn: { value: new Float32Array(count) }, uView: { value: 1 }, uSeconds: SECONDS }
  const which = (each) => new Float32Array(count * each).map((_, index) => Math.floor(index / each))
  const group = new THREE.Group()
  const kept = []
  const meshes = []
  const add = (geometry, material, order) => { kept.push(geometry, material); meshes.push(still(new THREE.Mesh(geometry, material), order)); group.add(meshes[meshes.length - 1]) }

  // The arc itself: a point too bright to look at, and the little of the air it lights close round it.
  add(many(quad(), count, { aWhich: [which(1), 1] }), new THREE.ShaderMaterial({
    uniforms: shared, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aWhich;
      uniform vec4 uArc[${count}];
      uniform float uView;
      varying vec2 vOn;
      varying float vLevel;
      void main() {
        vec4 arc = uArc[int(aWhich + 0.5)];
        vOn = position.xy;
        vLevel = arc.w;
        vec4 at = viewMatrix * vec4(arc.xyz, 1.0);
        // Its glare is the lens's own: far off, the point of it is never less than a pixel or two.
        at.xy += position.xy * 0.3 * max(1.0, -at.z * uView * 260.0);
        at.z += 0.05;
        gl_Position = arc.w > 0.001 ? projectionMatrix * at : vec4(2.0, 2.0, 2.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vOn;
      varying float vLevel;
      void main() {
        float r = length(vOn) * 0.3;
        float core = exp(-r * r / 0.00016) * 26.0 + exp(-r / 0.016) * 2.6 + 0.32 * exp(-r / 0.06);
        gl_FragColor = vec4(mix(vec3(0.42, 0.62, 1.0), vec3(1.0), clamp(core * 0.12, 0.0, 1.0)) * core * vLevel * (1.0 - smoothstep(0.6, 1.0, length(vOn))), 1.0);
        ${FINISH}
      }
    `,
  }), 8)

  // Its sparks: thrown from the arc while it burns, falling, off the floor once or twice, and out.
  const each = lite ? 60 : 170
  const random = seeded(31)
  add(many(quad(), count * each, { aWhich: [which(each), 1], aSeed: [new Float32Array(count * each * 4).map(() => random()), 4] }), new THREE.ShaderMaterial({
    uniforms: shared, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aWhich;
      attribute vec4 aSeed;
      uniform vec4 uArc[${count}];
      uniform float uInto[${count}];
      uniform float uOn[${count}];
      uniform float uView;
      varying vec3 vLight;
      varying vec2 vOn;
      const float DOWN = 9.0;
      // Thrown, slowed by the air, and off the floor with a third of the speed it came down at.
      vec3 flight(vec3 from, vec3 way, float t) {
        float run = (1.0 - exp(-1.1 * t)) / 1.1;
        vec3 p = from + way * run;
        float land = (way.y + sqrt(way.y * way.y + 2.0 * DOWN * max(from.y - 0.012, 0.0))) / DOWN;
        p.y = from.y + way.y * t - 0.5 * DOWN * t * t;
        if (t > land) {
          float up = (DOWN * land - way.y) * (0.24 + 0.2 * aSeed.x), after = t - land, hop = 2.0 * up / DOWN;
          if (after > hop) { after -= hop; up *= 0.3; }
          p.y = max(0.012, 0.012 + up * after - 0.5 * DOWN * after * after);
        }
        return p;
      }
      void main() {
        int own = int(aWhich + 0.5);
        vec4 arc = uArc[own];
        float born = ${(RISE * 0.5).toFixed(2)} + aSeed.w * ${(BURN + FADE * 0.7).toFixed(2)};
        float age = uInto[own] - born;
        float life = mix(0.35, 1.5, aSeed.x * aSeed.x);
        float left = 1.0 - age / life;
        float turn = 6.2831853 * aSeed.y;
        float rise = mix(-0.5, 1.25, aSeed.z);
        vec3 way = vec3(cos(turn) * cos(rise), sin(rise), sin(turn) * cos(rise)) * mix(0.7, 3.4, fract(aSeed.x * 5.7 + aSeed.y * 3.1));
        bool shown = age > 0.0 && left > 0.0 && uOn[own] > 0.5;
        vec4 head = viewMatrix * vec4(flight(arc.xyz, way, max(age, 0.0)), 1.0);
        vec4 tail = viewMatrix * vec4(flight(arc.xyz, way, max(age - 0.028, 0.0)), 1.0);
        vec4 at = mix(tail, head, position.y * 0.5 + 0.5);
        vec2 along = head.xy / -head.z - tail.xy / -tail.z;
        along = length(along) > 1e-6 ? normalize(along) : vec2(0.0, 1.0);
        // Never finer than a pixel: what a thinner one would lose in width it loses in light.
        float wide = 0.0034 * (0.6 + aSeed.z), drawn = max(wide, -at.z * uView * 0.75);
        at.xy += vec2(along.y, -along.x) * position.x * drawn + along * position.y * drawn;
        vOn = position.xy;
        vLight = mix(vec3(1.7, 0.72, 0.05), vec3(9.0, 7.0, 3.4), smoothstep(0.35, 0.95, left)) * smoothstep(0.0, 0.35, left) * (wide / drawn);
        gl_Position = shown ? projectionMatrix * at : vec4(2.0, 2.0, 2.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vLight;
      varying vec2 vOn;
      void main() {
        // Held above nothing: at the edge of so thin a thing it is read from outside it.
        gl_FragColor = vec4(vLight * max(0.0, 1.0 - vOn.x * vOn.x) * max(0.0, 1.0 - vOn.y * vOn.y * vOn.y * vOn.y), 1.0);
        ${FINISH}
      }
    `,
  }), 9)

  // The smoke over each, seen because the arc lights it from below.
  const puffs = lite ? 3 : 6
  const cloth = noise()
  kept.push(cloth)
  add(many(quad(), count * puffs, { aWhich: [which(puffs), 1], aSeed: [new Float32Array(count * puffs * 4).map(() => random()), 4] }), new THREE.ShaderMaterial({
    uniforms: { ...shared, uCloth: { value: cloth } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aWhich;
      attribute vec4 aSeed;
      uniform vec4 uArc[${count}];
      uniform float uSeconds;
      varying vec2 vOn;
      varying vec2 vCloth;
      varying float vLight;
      void main() {
        vec4 arc = uArc[int(aWhich + 0.5)];
        float up = fract(uSeconds * 0.07 + aSeed.x);
        float wide = 0.22 + 0.75 * up;
        vec3 place = arc.xyz + vec3((aSeed.y - 0.5) * 0.4 * up + 0.12 * sin(uSeconds * 0.3 + aSeed.z * 6.0) * up, 0.05 + 2.3 * up, (aSeed.z - 0.5) * 0.4 * up);
        vec4 at = viewMatrix * vec4(place, 1.0);
        at.xy += position.xy * vec2(wide, wide * 1.35);
        vOn = position.xy;
        vCloth = position.xy * vec2(0.16, 0.2) * (0.8 + up) + aSeed.zw * 7.0 - vec2(0.0, uSeconds * 0.03);
        // The further from the arc, the less of its light there is.
        vLight = arc.w * smoothstep(0.0, 0.12, up) * (1.0 - smoothstep(0.55, 1.0, up)) / (0.35 + 3.4 * up * up + up);
        gl_Position = arc.w > 0.001 ? projectionMatrix * at : vec4(2.0, 2.0, 2.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uCloth;
      varying vec2 vOn;
      varying vec2 vCloth;
      varying float vLight;
      void main() {
        float folds = texture2D(uCloth, vCloth + 0.12 * texture2D(uCloth, vCloth * 1.7 + 0.4).r).r;
        float body = smoothstep(0.38, 0.76, folds) * (1.0 - smoothstep(0.25, 1.0, length(vOn)));
        gl_FragColor = vec4(vec3(0.42, 0.6, 1.0) * body * vLight * 0.3, 1.0);
        ${FINISH}
      }
    `,
  }), 7)

  // The light it throws on what stands round it: the few nearest the visitor have a real one.
  const lights = Array.from({ length: lite ? 2 : 4 }, () => new THREE.PointLight(ARC, 0, 9, 2))
  group.add(...lights)
  const order = []
  return {
    group,
    // Out of the picture for a moment. (Its lights stay in the scene: a scene with fewer lights is
    // another set of shaders.)
    hide: (hidden) => { for (const mesh of meshes) mesh.visible = !hidden },
    set(arms, state) {
      const eye = state.camera.position
      order.length = 0
      arms.forEach((arm, index) => {
        shared.uArc.value[index].set(arm.tip.x, arm.tip.y, arm.tip.z, arm.arc)
        shared.uInto.value[index] = arm.into
        shared.uOn.value[index] = arm.awake > 0.98 ? 1 : 0
        order.push([arm, eye.distanceTo(arm.tip) + (arm.arc > 0 ? 0 : 1e3)])
      })
      order.sort((a, b) => a[1] - b[1])
      // One that is about to be passed over for a nearer one has faded by then.
      const last = order[lights.length][1]
      lights.forEach((light, index) => {
        const [arm, far] = order[index]
        light.position.copy(arm.tip)
        light.position.y += 0.02
        light.intensity = 12 * arm.arc * Math.min(1, Math.max(0, (last - far) / (last * 0.12)))
      })
      shared.uView.value = Math.tan(THREE.MathUtils.degToRad(state.camera.fov / 2)) / (state.size.height * state.gl.getPixelRatio() * 0.5) * 0.5
    },
    dispose: () => kept.forEach((thing) => thing.dispose()),
  }
}
