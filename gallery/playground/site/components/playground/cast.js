// The shadow of the product on the paper, as a softbox throws it: sharp at the foot, where the
// thing meets the paper, softer the further off it falls, and coloured where the light has come
// through glass or a drink. The engine's own shadows have one softness and take no colour, so the
// product is drawn twice more, small, as the light sees it: what gets past it, and how far along
// the light it stands. The paper (Studio.js) reads both, blurred by the way between them.
import * as THREE from "three"

const SIZE = 1024 // px
const WIDE = 1.7 // metres it takes in: a product a metre high or wide, turned any way
const FAR = 1.6 // metres from the product's middle to where it is seen from, away from the light

const VERTEX = /* glsl */ `
  varying float vFar;
  void main() {
    vec4 seen = modelViewMatrix * vec4(position, 1.0);
    vFar = -seen.z;
    gl_Position = projectionMatrix * seen;
  }
`
const plain = (fragmentShader, rest) => new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: `varying float vFar;\n${fragmentShader}`, side: THREE.DoubleSide, toneMapped: false, ...rest })

export const CAST = {
  light: { value: null },
  near: { value: null },
  view: { value: new THREE.Matrix4() },
}

export const CAST_GLSL = /* glsl */ `
  uniform sampler2D uCastLight;
  uniform sampler2D uCastNear;
  uniform mat4 uCastView;
  // How much of the key light gets to a point of the paper, in what colour.
  vec3 castLight(vec3 at) {
    vec3 p = (uCastView * vec4(at, 1.0)).xyz;
    if (any(lessThan(p.xy, vec2(0.0))) || any(greaterThan(p.xy, vec2(1.0)))) return vec3(1.0);
    const float dot0 = ${(WIDE / SIZE).toFixed(6)};
    // How far in front of the paper the thing stands, on average, looked for about as widely as its
    // shadow can be soft here.
    float look = 0.012 + max(${FAR.toFixed(1)} - p.z, 0.0) * 0.13;
    float lod = log2(look / dot0);
    vec2 found = vec2(0.0);
    for (int i = 0; i < 4; i++) found += textureLod(uCastNear, p.xy + (vec2(i & 1, i >> 1) - 0.5) * look / ${WIDE.toFixed(1)}, lod).rg;
    if (found.r < 0.002) return vec3(1.0);
    float wide = 0.005 + max(found.g / found.r - p.z, 0.0) * 0.17;
    float soft = max(0.0, log2(wide * 0.42 / dot0));
    vec3 sum = vec3(0.0);
    float weigh = 0.0;
    for (int i = -CAST_TAPS; i <= CAST_TAPS; i++) for (int j = -CAST_TAPS; j <= CAST_TAPS; j++) {
      vec2 to = vec2(i, j) / float(CAST_TAPS);
      float k = exp(-dot(to, to) * 1.5);
      sum += k * textureLod(uCastLight, p.xy + to * wide * 0.8 / ${WIDE.toFixed(1)}, soft).rgb;
      weigh += k;
    }
    return sum / weigh;
  }
`

// What of the light a material lets by: nothing (null), or its colour.
function through(material) {
  const liquid = material.userData.patches?.some(([name]) => name === "drink")
  const glass = material.transmission > 0 || material.blending === THREE.CustomBlending
  if (!glass && !liquid) return null
  const colour = (material.transmission > 0 ? material.attenuationColor : material.color).clone()
  const most = Math.max(colour.r, colour.g, colour.b, 0.001)
  // Thin glass takes a little of it, the drink a little more: neither ever all.
  const least = liquid ? 0.12 : 0.34
  const keep = (value) => least + (liquid ? 0.62 : 0.52) * Math.pow(value / most, 0.8)
  return new THREE.Color(keep(colour.r), keep(colour.g), keep(colour.b))
}

export function createCast(gl) {
  const type = gl.extensions.has("EXT_color_buffer_float") || gl.extensions.has("EXT_color_buffer_half_float") ? THREE.HalfFloatType : THREE.UnsignedByteType
  const target = () => new THREE.WebGLRenderTarget(SIZE, SIZE, { type, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter })
  const [light, near] = [target(), target()]
  CAST.light.value = light.texture
  CAST.near.value = near.texture
  const solid = plain("void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); }")
  const depth = plain("void main() { gl_FragColor = vec4(1.0, vFar, 0.0, 1.0); }")
  const tints = new Map() // one for each see-through material
  const scene = new THREE.Scene()
  scene.matrixWorldAutoUpdate = false
  const eye = new THREE.OrthographicCamera(-WIDE / 2, WIDE / 2, WIDE / 2, -WIDE / 2, 0.05, FAR * 2)
  const middle = new THREE.Vector3()
  const was = { root: null, sign: new Float32Array(21) }
  const clear = new THREE.Color()

  const tint = (material) => {
    if (!tints.has(material)) {
      const colour = through(material)
      tints.set(material, colour && plain("uniform vec3 uTint;\nvoid main() { gl_FragColor = vec4(uTint, 1.0); }", { uniforms: { uTint: { value: colour } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor }))
    }
    return tints.get(material)
  }

  return {
    target: near,
    // `root`: the product as it stands now, `way`: toward the light, `height`: its own, in metres,
    // `moved`: a number that changes while its parts move by themselves.
    draw(root, way, height, moved) {
      root.updateWorldMatrix(true, true)
      const sign = [...root.matrixWorld.elements, way.x, way.y, way.z, height, moved]
      if (root === was.root && sign.every((value, index) => Math.abs(value - was.sign[index]) < 1e-5)) return
      was.root = root
      was.sign.set(sign)
      middle.set(0, height / 2, 0)
      eye.position.copy(middle).addScaledVector(way, -FAR)
      eye.lookAt(middle)
      eye.updateMatrixWorld()
      // World metres to a place in the picture (0 to 1) and metres along the light.
      CAST.view.value.set(1 / WIDE, 0, 0, 0.5, 0, 1 / WIDE, 0, 0.5, 0, 0, -1, 0, 0, 0, 0, 1).multiply(eye.matrixWorldInverse)
      const parts = []
      root.traverseVisible((mesh) => mesh.isMesh && parts.push([mesh, mesh.material, mesh.castShadow]))
      const before = gl.getRenderTarget()
      const { autoClear } = gl
      const alpha = gl.getClearAlpha()
      const shadows = gl.shadowMap.needsUpdate
      gl.getClearColor(clear)
      gl.shadowMap.needsUpdate = false
      gl.autoClear = true
      scene.children = [root]
      const pass = (into, ground, pick) => {
        for (const [mesh, material] of parts) mesh.material = pick(material)
        gl.setClearColor(ground, 1)
        gl.setRenderTarget(into)
        gl.render(scene, eye)
      }
      pass(near, "#000000", () => depth)
      pass(light, "#ffffff", (material) => tint(material) || solid)
      for (const [mesh, material] of parts) mesh.material = material
      scene.children = []
      gl.setRenderTarget(before)
      gl.setClearColor(clear, alpha)
      gl.autoClear = autoClear
      gl.shadowMap.needsUpdate = shadows
    },
    dispose() {
      for (const thing of [light, near, solid, depth, ...tints.values()]) thing?.dispose()
    },
  }
}
