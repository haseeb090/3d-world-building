// The wet slate the tea is photographed on. Its relief is worked out once, on the graphics card: sheets
// of stone lying one over another, each broken away along a line of its own, as slate splits. Water
// stands in what lies low (at y = 0, the world's MIRROR); the rest has a film of it, which gives back
// the lit cloth, the glass and the carton.
import { useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { drawOnce } from "../world/once"
import { inWorld } from "../world/style"
import { whole } from "../world/surfaces"
import { TUMBLER } from "../world/world"
import { CARTON_GLSL, CLOTH_GLSL, LIGHT, PATCH_GLSL } from "./light"
import { NOISE } from "./noise"

const BED = { x: 0.2, z: 0, wide: 9 } // the square it is worked out for; past it the stone runs on, mirrored
const n = (value) => Number(value).toFixed(4)

const HIGH = (feet) => /* glsl */ `
  precision highp float;
  precision highp int;
  uniform vec4 uFeet[${feet}];
  in vec2 vUv;
  out vec4 outColor;
  ${NOISE}
  // Straight between its points, so a line drawn at one height runs in short straight breaks.
  float broken(vec2 p) {
    ivec2 i = ivec2(floor(p));
    vec2 f = fract(p);
    return mix(mix(teaCell(i), teaCell(i + ivec2(1, 0)), f.x), mix(teaCell(i + ivec2(0, 1)), teaCell(i + ivec2(1, 1)), f.x), f.y) * 2.0 - 1.0;
  }
  // One sheet of the stone: 1 where it still lies, 0 where it has come away, in two or three thin leaves.
  float layer(vec2 p, float turn, float wide, float seed, float kept) {
    float c = cos(turn), s = sin(turn);
    vec2 q = vec2(p.x * c + p.y * s, p.y * c - p.x * s) / vec2(wide * 1.5, wide) + seed * vec2(7.31, 3.17);
    float f = 0.66 * teaNoise(q) + 0.26 * broken(q * 2.6 + 5.0) + 0.11 * broken(q * 6.1 + 9.0) + 0.035 * broken(q * 15.0) + 0.012 * teaNoise(q * 41.0) + kept;
    float soft = 0.013 / wide;
    float thin = 0.05 + 0.10 * (0.5 + 0.5 * teaNoise(q * 1.7 + 30.0));
    return 0.62 * smoothstep(-soft, soft, f) + 0.23 * smoothstep(-soft, soft, f - thin) + 0.15 * smoothstep(-soft, soft, f - 2.3 * thin);
  }
  float stone(vec2 p) {
    // High behind and to the left, low toward the visitor and the right.
    float lie = 0.42 * (1.0 - smoothstep(0.2, 1.9, p.y + 0.22 * p.x)) - 0.16;
    float high = -0.034;
    high += 0.026 * layer(p, 0.42, 1.25, 1.0, lie + 0.10);
    high += 0.020 * layer(p, -0.25, 0.95, 2.0, lie);
    high += 0.013 * layer(p, 0.9, 0.62, 3.0, lie - 0.02);
    high += 0.006 * layer(p, 0.1, 0.44, 4.0, -0.12);
    high += 0.004 * layer(p, 1.4, 0.3, 5.0, -0.2);
    // No sheet is quite flat, and each keeps the grain it split along.
    high += 0.011 * teaRough(p * vec2(0.8, 1.3) + 5.0, 4);
    high += 0.0006 * teaRough(p * vec2(9.0, 21.0), 3);
    return high;
  }
  float bed(vec2 p) {
    float high = stone(p);
    // Where something stands the stone is level, and where it is hollowed water stands.
    for (int i = 0; i < ${feet}; i++) {
      float gone = distance(p, uFeet[i].xy) / uFeet[i].z + 0.34 * teaRough(p * 1.7 + float(i) * 11.0, 4);
      high = mix(uFeet[i].w + (high - max(uFeet[i].w, 0.0)) * 0.10, high, smoothstep(0.92, 1.16, gone));
    }
    return high;
  }
  void main() { outColor = vec4(bed(vec2(${n(BED.x)}, ${n(BED.z)}) + (vUv - 0.5) * ${n(BED.wide)}), 0.0, 0.0, 1.0); }
`
// Then its slope, and how much lower it lies than what is round it: the foot of a step is dark. In a pass
// of its own, for the stone asked for at thirteen places in one shader takes Windows half a minute to build.
const LIE = /* glsl */ `
  precision highp float;
  precision highp sampler2D;
  uniform sampler2D uHigh;
  out vec4 outColor;
  float high(vec2 off) { return texelFetch(uHigh, clamp(ivec2(gl_FragCoord.xy + off), ivec2(0), textureSize(uHigh, 0) - 1), 0).r; }
  void main() {
    float here = high(vec2(0.0)), cell = ${n(BED.wide)} / float(textureSize(uHigh, 0).x), near = 0.0;
    vec2 slope = vec2(high(vec2(1.0, 0.0)) - high(vec2(-1.0, 0.0)), high(vec2(0.0, 1.0)) - high(vec2(0.0, -1.0))) / (2.0 * cell);
    for (int i = 0; i < 8; i++) { float t = float(i) * 0.7854; near += high(0.03 / cell * vec2(cos(t), sin(t))); }
    outColor = vec4(here, slope, near / 8.0 - here);
  }
`

const HEAD = /* glsl */ `
  uniform sampler2D uBed;
  varying vec2 vBed;
  vec2 bedUv(vec2 at) { return (at - vec2(${n(BED.x)}, ${n(BED.z)})) / ${n(BED.wide)} + 0.5; }
`
// What the film of water on it gives back.
const FILM = /* glsl */ `
  ${CLOTH_GLSL}
  ${CARTON_GLSL}
  ${PATCH_GLSL}
  vec3 bedSees(vec3 at, vec3 way) {
    way.y = abs(way.y);
    vec4 box = teaCarton(at, way);
    if (box.a > 0.0) return box.rgb;
    vec3 seen = teaFar(at, way);
    // The glass, with the light coming through it: little while the water is clear.
    vec2 o = at.xz - vec2(${n(TUMBLER.at[0])}, ${n(TUMBLER.at[2])}) - uAway;
    float a = dot(way.xz, way.xz), b = dot(o, way.xz), c = dot(o, o) - ${n(TUMBLER.radius ** 2)};
    float s = b * b - a * c;
    if (s > 0.0 && b < 0.0) {
      float y = at.y + way.y * (-b - sqrt(s)) / a;
      float round = sqrt(s / a) / ${n(TUMBLER.radius)};
      seen = mix(seen, exp(-uTakes * 0.68 * uBrewed) * mix(0.09, 0.80, uBrewed) * round, (1.0 - smoothstep(uLevel - 0.03, uLevel + 0.03, y)) * smoothstep(0.03, 0.12, y));
    }
    return seen;
  }
`

// Cells small where the camera comes close, larger away from there.
function sheet() {
  const line = (from, to, near, far, fine, grow) => {
    const list = []
    for (let at = near, step = fine; at > from; step *= grow, at -= step) list.unshift(at)
    for (let at = near; at < far; at += fine) if (at > near) list.push(at)
    for (let at = far, step = fine; at < to; step *= grow, at += step) list.push(at)
    return list
  }
  const xs = line(-12, 13, -2.4, 2.4, 0.021, 1.06)
  const zs = line(-14, 10, -1.5, 2.7, 0.019, 1.06)
  const places = new Float32Array(xs.length * zs.length * 3)
  const corners = new Uint32Array((xs.length - 1) * (zs.length - 1) * 6)
  let k = 0
  for (const z of zs) for (const x of xs) places.set([x, 0, z], 3 * k++)
  k = 0
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const a = j * xs.length + i
    const [b, c, d] = [a + 1, a + xs.length, a + xs.length + 1]
    corners.set([a, c, b, b, c, d], k)
    k += 6
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.BufferAttribute(places, 3))
  geometry.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(places.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  geometry.setIndex(new THREE.BufferAttribute(corners, 1))
  return whole(geometry)
}

// `feet`: the level places, each [x, z, radius, height]; one below 0 is a pool.
export default function Slate({ feet, lite }) {
  const made = useMemo(() => {
    const size = lite ? 1024 : 2048
    const target = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, anisotropy: 8, depthBuffer: false })
    const passes = [[HIGH(feet.length), { uFeet: { value: feet.map((foot) => new THREE.Vector4(...foot)) } }], [LIE, { uHigh: { value: null } }]].map(([fragmentShader, uniforms]) => {
      const pass = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms, vertexShader: "out vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader }))
      pass.frustumCulled = false
      return pass
    })

    const material = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4, metalness: 0 })
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, LIGHT, { uBed: { value: target.texture } })
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${HEAD}`)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vBed = position.xz;\n  transformed.y = max(textureLod(uBed, bedUv(vBed), 0.0).r, 0.0);")
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${HEAD}\n${FILM}`)
        // Where the lighter picture has no mirror, the pools give back what the film does.
        .replace("void main() {", `#ifdef JOURNEY_MIRROR\n  const float BED_POOLS = 1.0;\n#else\n  const float BED_POOLS = 0.0;\n#endif\nvoid main() {`)
        .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
          vec4 bedHere = texture2D(uBed, bedUv(vBed));
          float bedDrowned = 1.0 - smoothstep(-0.001, 0.0022, bedHere.r);
          float bedCloud = teaRough(vBed * 1.9 + 40.0, 3);
          vec3 bedStone = mix(vec3(0.0085, 0.0100, 0.0108), vec3(0.022, 0.025, 0.025), smoothstep(-0.35, 0.45, bedCloud));
          bedStone = mix(bedStone, vec3(0.026, 0.019, 0.012), 0.5 * smoothstep(0.12, 0.5, teaRough(vBed * 0.9 + 80.0, 4)));
          bedStone *= 0.8 + 0.4 * teaNoise(vBed * 41.0) * teaNoise(vBed * 17.0);
          // A broken edge is paler than the face it was split from.
          bedStone *= 1.0 + 1.6 * smoothstep(0.25, 1.1, length(bedHere.gb));
          float bedFoot = 1.0 - 0.85 * smoothstep(0.0, 0.006, bedHere.a);
          vec4 bedPatch = teaPatch(vBed);
          float bedNear = 1.0 - smoothstep(2.5, 6.5, length(vViewPosition));
          vec2 bedTooth = 0.035 * bedNear * vec2(teaNoise(vBed * vec2(120.0, 240.0)), teaNoise(vBed * vec2(130.0, 260.0) + 50.0));
          vec2 bedSlope = (bedHere.gb + bedTooth) * (1.0 - bedDrowned);
          // How much the slope changes within one pixel: that much rougher it is seen from here.
          vec2 bedAcross = dFdx(bedSlope), bedDown = dFdy(bedSlope);
          float bedSpread = min(0.5, 1.2 * (dot(bedAcross, bedAcross) + dot(bedDown, bedDown)));
          diffuseColor.rgb = bedStone * mix(1.0, 0.4, bedDrowned) * bedFoot;`)
        .replace("#include <roughnessmap_fragment>", /* glsl */ `#include <roughnessmap_fragment>
          float bedRough = mix(0.24 + 0.10 * bedCloud, 0.03, bedDrowned);
          roughnessFactor = pow(pow(bedRough, 4.0) + 2.0 * bedSpread * (1.0 - bedDrowned), 0.25);`)
        .replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
          vec3 bedUp = normalize(vec3(-bedSlope.x, 1.0, -bedSlope.y));
          normal = normalize((viewMatrix * vec4(bedUp, 0.0)).xyz);`)
        .replace("#include <emissivemap_fragment>", /* glsl */ `#include <emissivemap_fragment>
          {
            vec3 at = vec3(vBed.x, max(bedHere.r, 0.0) + 0.002, vBed.y);
            vec3 way = normalize(at - cameraPosition);
            // The film lies smoother than the stone under it.
            vec2 calm = mix(textureLod(uBed, bedUv(vBed), 2.2).gb, bedSlope, 0.35) * (1.0 - bedDrowned);
            vec3 film = normalize(vec3(-calm.x, 1.0, -calm.y));
            float look = clamp(-dot(way, film), 0.02, 1.0);
            float give = (0.03 + 0.97 * pow(1.0 - look, 5.0)) * (1.0 - bedDrowned * BED_POOLS) * mix(1.0, bedFoot, 0.8);
            totalEmissiveRadiance += give * bedSees(at, reflect(way, film));
            // The light through the tea, on the stone and in the water over it.
            totalEmissiveRadiance += bedPatch.rgb * (0.035 + 3.2 * diffuseColor.rgb) * (1.0 + 0.5 * bedCloud);
          }`)
        // Water takes a harder light than a product does: its lamps keep their points.
        .replace("max(material.roughness, 0.38)", "max(material.roughness, 0.2)")
        // What the tea throws on the stone is worked out above, so the lamp by the glass leaves it alone.
        .replace("( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )", "( 0 > 1 )")
        // The softboxes are not in the picture either; what still water shows is the mirror's.
        .replace("#include <lights_fragment_end>", /* glsl */ `radiance *= mix(0.03, 1.0, bedDrowned * BED_POOLS);
          #include <lights_fragment_end>
          vec3 bedKept = mix(vec3(1.0), 0.25 + 0.75 * bedPatch.rgb, bedPatch.a);
          reflectedLight.directDiffuse *= bedKept;
          // The lamp itself is not in the picture, so still water does not show it, nor does the film seen from above.
          float bedSteep = normalize(vViewPosition * mat3(viewMatrix)).y;
          reflectedLight.directSpecular *= bedKept * (1.0 - bedDrowned) * (1.0 - 0.8 * smoothstep(0.24, 0.55, bedSteep)) * vec3(0.46, 0.39, 0.29);`)
    }
    material.customProgramCacheKey = () => "tea-slate"
    const mesh = new THREE.Mesh(sheet(), inWorld(material))
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    return { mesh, target, passes }
    // The table is laid once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Worked out behind the loader, and again if the graphics card was made to forget it.
  const gl = useThree((state) => state.gl)
  useEffect(() => {
    const high = new THREE.WebGLRenderTarget(made.target.width, made.target.width, { format: THREE.RedFormat, type: gl.extensions.has("EXT_color_buffer_float") ? THREE.FloatType : THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false })
    made.passes[1].material.uniforms.uHigh.value = high.texture
    drawOnce(gl, new THREE.Group().add(...made.passes), () => {
      made.passes.forEach((pass, k) => {
        gl.setRenderTarget(k ? made.target : high)
        gl.render(pass, new THREE.Camera())
      })
    }, made.target).then(() => high.dispose())
    return () => {
      made.target.dispose()
      for (const { geometry, material } of [...made.passes, made.mesh]) {
        geometry.dispose()
        material.dispose()
      }
    }
  }, [gl, made])
  return <primitive object={made.mesh} />
}
