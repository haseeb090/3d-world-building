// The net of light a cut stone throws. The lamp's light on it is cut in small three-cornered beams.
// Each is sent through the facets its middle meets (cut.js), once for each colour and each facet
// that lets some of it go, and lands on the table: the smaller it lands, the brighter it is. Its
// corners go by the same facets as its middle, so a beam is never torn between two.
// The band adds what its inner side turns down: the bright curve inside any ring on a table.
import * as THREE from "three"
import { INNER } from "./ring"
import { list, optics } from "./stone"

const WIDE = 1.2 // how far the beams reach round the stone's middle, in its own half widths

// Every three corners know their middle.
function beams(across, down, kinds = 1) {
  const [own, middle] = [[], []]
  const at = (x, y) => [(x / across) * 2 - 1, (y / down) * 2 - 1]
  for (let y = 0; y < down; y++) {
    for (let x = 0; x < across; x++) {
      for (const three of [[at(x, y), at(x + 1, y), at(x, y + 1)], [at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)]]) {
        const mean = [0, 1].map((axis) => (three[0][axis] + three[1][axis] + three[2][axis]) / 3)
        for (const corner of three) {
          own.push(...corner, 0)
          middle.push(...mean)
        }
      }
    }
  }
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(own, 3))
  geometry.setAttribute("aMiddle", new THREE.Float32BufferAttribute(middle, 2))
  geometry.instanceCount = kinds
  return geometry
}

const LANDS = /* glsl */ `
uniform vec4 uTable; // the piece of table the net is kept for: its middle (x, height, z), half its width
varying vec2 vIn;
flat varying vec3 vLight;
// Where a ray comes down on the table.
vec2 lands(vec3 p, vec3 d) { return (p + d * ((uTable.y - p.y) / d.y)).xz; }
void put(vec2 at) { gl_Position = vec4((at.x - uTable.x) / uTable.w, (uTable.z - at.y) / uTable.w, 0.0, 1.0); }
void lose() { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vIn = vec2(0.0); vLight = vec3(0.0); }
`
const LIT = /* glsl */ `
uniform float uPixel;
varying vec2 vIn;
flat varying vec3 vLight;
void main() {
  vec2 across = dFdx(vIn), up = dFdy(vIn);
  gl_FragColor = vec4(vLight * min(abs(across.x * up.y - across.y * up.x) / (uPixel * uPixel), 14.0), 1.0);
}
`

const throughStone = (planes) => /* glsl */ `
attribute vec2 aMiddle;
attribute vec2 aBeam; // its colour, and which facet lets it go
uniform vec3 uFrom; // the lamp, and the two ways across its light, as the stone lies
uniform vec3 uRight;
uniform vec3 uUp;
uniform mat4 uStand;
uniform float uHalf;
uniform vec3 uBend;
uniform vec3 uDrinks;
${list("FACE", planes)}
${optics(planes)}
${LANDS}
void main() {
  vec3 d = normalize((uRight * aMiddle.x + uUp * aMiddle.y) * ${WIDE.toFixed(2)} - uFrom);
  vec3 e = normalize((uRight * position.x + uUp * position.y) * ${WIDE.toFixed(2)} - uFrom);
  float into = -1e9, out1 = 1e9, far = 0.0;
  vec3 skin = vec3(0.0);
  for (int i = 0; i < FACE.length(); i++) {
    float a = dot(FACE[i].xyz, d), t = (FACE[i].w - dot(FACE[i].xyz, uFrom)) / a;
    if (a < 0.0) { if (t > into) { into = t; skin = FACE[i].xyz; far = FACE[i].w; } }
    else out1 = min(out1, t);
  }
  int colour = int(aBeam.x), last = int(aBeam.y);
  float bend = uBend[colour], drink = uDrinks[colour];
  vec3 p = uFrom + d * into, q = uFrom + e * ((far - dot(skin, uFrom)) / dot(skin, e));
  float power = into < out1 ? 1.0 - giveBack(-dot(d, skin), 1.0 / bend) : 0.0;
  d = refract(d, skin, 1.0 / bend);
  e = refract(e, skin, 1.0 / bend);
  for (int i = 0; i < 5; i++) {
    float t = toSkin(p, d, skin);
    p += d * t;
    q += e * (dot(skin, p - q) / dot(skin, e));
    power *= exp(-drink * t);
    float back = giveBack(dot(d, skin), bend);
    if (i == last) {
      power *= 1.0 - back;
      d = refract(d, -skin, bend);
      e = refract(e, -skin, bend);
      break;
    }
    power *= back;
    d = reflect(d, skin);
    e = reflect(e, skin);
  }
  mat3 turn = mat3(uStand);
  d = turn * d;
  e = turn * e;
  if (power < 0.004 || dot(e, e) < 0.01 || d.y > -0.03 * length(d) || e.y > -0.03 * length(e)) { lose(); return; }
  vIn = position.xy * ${WIDE.toFixed(2)} * uHalf;
  vLight = vec3(0.0);
  vLight[colour] = power;
  put(lands((uStand * vec4(q, 1.0)).xyz, e));
}
`

// Once round the inside of the band, a little of its width to either side.
const offBand = /* glsl */ `
attribute vec2 aMiddle;
uniform vec3 uLamp;
uniform mat4 uRing;
uniform float uBand;
${LANDS}
void main() {
  float a = position.x * 3.14159, m = aMiddle.x * 3.14159;
  mat3 turn = mat3(uRing);
  vec3 at = (uRing * vec4(sin(a) * ${INNER.toFixed(4)}, cos(a) * ${INNER.toFixed(4)}, position.y * 0.085, 1.0)).xyz;
  vec3 middle = (uRing * vec4(sin(m) * ${INNER.toFixed(4)}, cos(m) * ${INNER.toFixed(4)}, 0.0, 1.0)).xyz;
  vec3 face = turn * -vec3(sin(a), cos(a), 0.0), plain = turn * -vec3(sin(m), cos(m), 0.0);
  float c = dot(normalize(uLamp - middle), plain);
  // The near side of the band stands in the way of what would fall on the far side from low down.
  vec3 local = transpose(turn) * normalize(middle - uLamp);
  float b = dot(vec2(sin(m), cos(m)) * ${INNER.toFixed(4)}, local.xy) / max(dot(local.xy, local.xy), 0.0001);
  float over = abs(-local.z * 2.0 * b);
  vec3 d = reflect(normalize(at - uLamp), face);
  if (c < 0.02 || d.y > -0.03) { lose(); return; }
  vIn = vec2(a * ${INNER.toFixed(4)} * c, position.y * 0.085);
  vLight = vec3(0.62, 0.6, 0.57) * uBand * smoothstep(0.09, 0.14, over);
  put(lands(at, d));
}
`

// The part of the table it falls on: laid over the table's own light.
const OVER = {
  vertexShader: "varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: /* glsl */ `
uniform sampler2D uNet;
uniform vec3 uGive;
uniform float uSoft;
uniform vec2 uUnder; // where the stone is over it
varying vec2 vUv;
void main() {
  vec2 off = abs(vUv - 0.5) * 2.0;
  // The lamp is not a point, so the net has no hard edge, and less of one the further it falls from
  // the stone: twelve looks round each place.
  float soft = uSoft * (0.55 + 3.2 * length(vUv - uUnder));
  vec3 net = vec3(0.0);
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 12.0) * soft;
    net += texture2D(uNet, vUv + vec2(cos(a), sin(a)) * r, 1.0).rgb / 12.0;
  }
  gl_FragColor = vec4(net * uGive * (1.0 - smoothstep(0.75, 1.0, max(off.x, off.y))), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,
}

const [LAMP, WAY, SIDE, UP, INVERSE] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion()]

export function createNet(gl, planes, stone, { lite, table, half }) {
  const fine = gl.extensions.has("EXT_color_buffer_float") || gl.extensions.has("EXT_color_buffer_half_float")
  const size = lite ? 512 : 1280
  const target = new THREE.WebGLRenderTarget(size, size, { type: fine ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 })
  const shared = { uTable: { value: new THREE.Vector4(...table, half) }, uPixel: { value: (2 * half) / size } }
  const adds = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, side: THREE.DoubleSide }
  const uniforms = { ...shared, uBend: stone.uBend, uDrinks: stone.uDrinks, uFrom: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uStand: { value: new THREE.Matrix4() }, uHalf: { value: 1 } }
  const grid = lite ? 60 : 104
  const kinds = [0, 1, 2].flatMap((colour) => (lite ? [0, 1] : [0, 1, 2]).map((last) => [colour, last]))
  const cut = beams(grid, grid, kinds.length)
  cut.setAttribute("aBeam", new THREE.InstancedBufferAttribute(new Float32Array(kinds.flat()), 2))
  const scene = new THREE.Scene()
  const add = (geometry, vertexShader, values) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader: LIT, uniforms: values, ...adds }))
    mesh.frustumCulled = false
    scene.add(mesh)
    return values
  }
  add(cut, throughStone(planes), uniforms)
  const band = add(beams(lite ? 160 : 360, 6), offBand, { ...shared, uLamp: { value: new THREE.Vector3() }, uRing: { value: new THREE.Matrix4() }, uBand: { value: 1 } })
  const camera = new THREE.Camera()
  const over = new THREE.Mesh(
    new THREE.PlaneGeometry(half * 2, half * 2).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({ ...OVER, uniforms: { uNet: { value: target.texture }, uGive: { value: new THREE.Vector3() }, uSoft: { value: 0.011 / half }, uUnder: { value: new THREE.Vector2(0.5, 0.5) } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true, depthWrite: false }),
  )
  over.position.set(table[0], table[1] + 0.004, table[2])
  const black = new THREE.Color(0, 0, 0)
  const clear = new THREE.Color()
  return {
    over,
    scene,
    // Works the net out again for where the lamp, the ring and its stone are now.
    throws(lamp, ring, gem) {
      LAMP.copy(lamp)
      WAY.copy(gem.position).sub(LAMP).normalize()
      SIDE.set(0, 1, 0).cross(WAY).normalize()
      UP.crossVectors(WAY, SIDE)
      INVERSE.copy(gem.quaternion).invert()
      uniforms.uFrom.value.copy(LAMP).sub(gem.position).divideScalar(gem.scale.x).applyQuaternion(INVERSE)
      uniforms.uRight.value.copy(SIDE).applyQuaternion(INVERSE)
      uniforms.uUp.value.copy(UP).applyQuaternion(INVERSE)
      uniforms.uStand.value.copy(gem.matrixWorld)
      uniforms.uHalf.value = gem.scale.x
      over.material.uniforms.uUnder.value.set(0.5 + (gem.position.x - table[0]) / (2 * half), 0.5 - (gem.position.z - table[2]) / (2 * half))
      band.uLamp.value.copy(LAMP)
      band.uRing.value.copy(ring.matrixWorld)
      const [before, auto, alpha] = [gl.getRenderTarget(), gl.autoClear, gl.getClearAlpha()]
      const shadows = gl.shadowMap.needsUpdate
      gl.getClearColor(clear)
      gl.shadowMap.needsUpdate = false
      gl.autoClear = true
      gl.setClearColor(black, 1)
      gl.setRenderTarget(target)
      gl.render(scene, camera)
      gl.setRenderTarget(before)
      gl.setClearColor(clear, alpha)
      gl.autoClear = auto
      gl.shadowMap.needsUpdate = shadows
    },
    dispose() {
      target.dispose()
      for (const mesh of [...scene.children, over]) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    },
  }
}
