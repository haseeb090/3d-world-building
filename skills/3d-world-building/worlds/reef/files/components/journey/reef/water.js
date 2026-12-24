// The water. All that is drawn in it reads the same few numbers (SEA), so a coral ten metres off, the
// blue it fades into and the shafts of light between are one body of water:
//   a metre of it takes some of each colour out of what is seen through it, red first, and puts its
//   own colour in, which hangs on which way one looks: bright overhead and toward the sun, deep
//   blue level, dark below;
//   and the surface overhead bends the sun's light into a net that lies over everything (NET).
// The net is worked out and not drawn: a sheet of small squares is carried from the surface to the
// bed by the slope of the waves, and lies brightest where the waves crowd it together.
import * as THREE from "three"

const WAVES = 14
export const TILE = 6.4 // metres of the reef that one repeat of the net covers
const SURFACE = 9 // how high the water stands over the sand of the reef

// One array for every material: three.js copies a uniform's value for each, and shares a typed array.
export const SEA = { value: new Float32Array(7 * 4) }

// The waves: how many of each cross one repeat, how tall, where each begins.
const waves = new Float32Array(WAVES * 4)
{
  let state = 7
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647
  let bend = 0
  for (let index = 0; index < WAVES; index++) {
    const size = 3 + (5 * index) / (WAVES - 1)
    const turn = random() * Math.PI * 2
    const [x, y] = [Math.round(Math.cos(turn) * size), Math.round(Math.sin(turn) * size)]
    const long = Math.hypot(x, y)
    waves.set([x, y, long ** -2, random() * Math.PI * 2], index * 4)
    bend += (long ** -2 * (2 * Math.PI * long) ** 2) ** 2 / 2
  }
  for (let index = 0; index < WAVES; index++) waves[index * 4 + 2] *= 0.8 / Math.sqrt(bend)
}
export const WAVE_GLSL = /* glsl */ `
  uniform vec4 uWaves[ ${WAVES} ];
  uniform float uSeconds;
  float waveAt(vec4 wave, vec2 at) { return 6.2831853 * dot(wave.xy, at) + wave.w + uSeconds * 0.42 * sqrt(length(wave.xy)); }
  // How the surface leans, as how far it carries the light over one repeat.
  vec2 waveLean(vec2 at) {
    vec2 lean = vec2(0.0);
    for (int i = 0; i < ${WAVES}; i++) lean += uWaves[i].xy * uWaves[i].z * 6.2831853 * sin(waveAt(uWaves[i], at));
    return lean;
  }
`

export const NET = new THREE.WebGLRenderTarget(1024, 1024, {
  format: THREE.RedFormat, type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
  wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8,
})

export const WATER_GLSL = /* glsl */ `
  uniform vec4 reefSea[ 7 ];
  uniform sampler2D reefNet[ 1 ];
  // Water without an end, looking that way.
  vec3 reefFar(vec3 way) {
    float up = way.y;
    vec3 colour = mix(reefSea[0].rgb, reefSea[1].rgb, smoothstep(0.0, 1.0, up * 1.25));
    colour = mix(colour, reefSea[2].rgb, (1.0 - smoothstep(-0.55, 0.02, up)));
    float toward = max(dot(way, reefSea[5].xyz), 0.0);
    return colour + reefSea[3].rgb * (0.2 * toward * toward * toward + 0.5 * pow(toward, 12.0) + 1.7 * pow(toward, 60.0));
  }
  vec3 reefThrough(vec3 seen, vec3 ray) {
    float far = length(ray);
    return mix(reefFar(ray / max(far, 0.0001)), seen, exp(-reefSea[4].rgb * far));
  }
  // The net, followed up the sun's line to the surface it comes from.
  vec2 reefOver(vec3 at) { return (at.xz + reefSea[5].xz / reefSea[5].y * (reefSea[5].w - at.y)) / ${TILE.toFixed(2)}; }
  vec3 reefSun(vec3 at) {
    // It spreads as it comes down: a net on the shallows, a slow play of light on the deep.
    float net = texture2D(reefNet[0], reefOver(at), clamp(-1.1 * at.y, 0.0, 4.4)).r;
    // Less of it, and less red, the deeper it has come.
    return max(0.0, 1.0 + (net - 1.0) * reefSea[4].w) * exp(-reefSea[4].rgb * 1.5 * max(0.0, -at.y));
  }
`
// (Not an array: three.js would copy the picture in it for every material.)
export const waterUniforms = { reefSea: SEA, reefNet: { value: { 0: NET.texture, length: 1 } } }

// Everything three.js draws takes the water in place of its fog, in the light itself and not in the
// finished colour, and the net in place of an even sun.
export function installWater() {
  const { ShaderChunk, ShaderLib } = THREE
  Object.assign(ShaderChunk, {
    fog_pars_vertex: "#ifdef USE_FOG\n  varying vec3 vFogRay;\n#endif",
    fog_vertex: "#ifdef USE_FOG\n  vFogRay = mvPosition.xyz * mat3( viewMatrix );\n#endif",
    fog_pars_fragment: `#ifdef USE_FOG\n  varying vec3 vFogRay;\n${WATER_GLSL}\n#endif`,
    fog_fragment: "",
  })
  if (!ShaderChunk.opaque_fragment.includes("reefThrough")) {
    ShaderChunk.opaque_fragment = `#ifdef USE_FOG\n  outgoingLight = reefThrough( outgoingLight, vFogRay );\n#endif\n${ShaderChunk.opaque_fragment}`
    ShaderChunk.lights_fragment_begin = ShaderChunk.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight );\n#ifdef USE_FOG\n		directLight.color *= reefSun( cameraPosition + vFogRay );\n#endif")
  }
  // Nothing but metal has a gloss under water: it bends light as much as they do.
  if (!ShaderChunk.lights_physical_fragment.includes("USE_FOG")) {
    ShaderChunk.lights_physical_fragment += "\n#if defined( USE_FOG ) && ! defined( IOR )\n  material.specularColor = vec3( 0.004 );\n  material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );\n  material.specularF90 = mix( 0.1, 1.0, metalnessFactor );\n#endif"
  }
  for (const lib of Object.values(ShaderLib)) if (lib.uniforms?.fogColor) Object.assign(lib.uniforms, waterUniforms)
}

// What the look of the hour makes of the water. Called once a picture.
const dark = new THREE.Color()
export function pourWater(look, sunDir, seconds) {
  const put = (row, colour, last) => {
    colour.toArray(SEA.value, row * 4)
    SEA.value[row * 4 + 3] = last
  }
  put(0, look.fog, seconds)
  put(1, look.skyTop, 0)
  put(2, dark.copy(look.fog).multiplyScalar(0.3), 0)
  put(3, look.glow, 0)
  SEA.value.set([0.1, 0.052, 0.03, 0.85], 16)
  SEA.value.set([sunDir.x, sunDir.y, sunDir.z, SURFACE], 20)
  put(6, look.sun, 0)
}

// Draws the net for this moment.
export function createNet() {
  const sheet = new THREE.PlaneGeometry(1.26, 1.26, 116, 116).translate(0.5, 0.5, 0)
  const uniforms = { uWaves: { value: waves }, uSeconds: { value: 0 } }
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      ${WAVE_GLSL}
      void main() {
        vAt = position.xy;
        gl_Position = vec4((position.xy + waveLean(position.xy)) * 2.0 - 1.0, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vAt;
      ${WAVE_GLSL}
      void main() {
        // How much smaller a patch of light has become on its way down is how much brighter it is.
        vec3 bend = vec3(0.0);
        for (int i = 0; i < ${WAVES}; i++) {
          vec2 way = uWaves[i].xy;
          bend += vec3(way.x * way.x, way.y * way.y, way.x * way.y) * uWaves[i].z * 39.478418 * cos(waveAt(uWaves[i], vAt));
        }
        gl_FragColor = vec4(1.0 / max(abs((1.0 + bend.x) * (1.0 + bend.y) - bend.z * bend.z), 0.13));
      }
    `,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  })
  const mesh = new THREE.Mesh(sheet, material)
  mesh.frustumCulled = false
  const scene = new THREE.Scene().add(mesh)
  const camera = new THREE.Camera()
  const clear = new THREE.Color()
  return {
    uniforms,
    scene, // for the stage to build ahead
    draw(gl, seconds) {
      uniforms.uSeconds.value = seconds
      const before = gl.getRenderTarget()
      const alpha = gl.getClearAlpha()
      gl.getClearColor(clear)
      gl.setClearColor(0x000000, 0)
      gl.setRenderTarget(NET)
      gl.clear()
      gl.render(scene, camera)
      gl.setRenderTarget(before)
      gl.setClearColor(clear, alpha)
    },
    dispose() {
      sheet.dispose()
      material.dispose()
    },
  }
}
