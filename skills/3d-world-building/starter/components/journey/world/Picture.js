"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useMemo } from "react"
import * as THREE from "three"
import { getRide, setFlags } from "../store"
import { BLOOM_DOWN, BLOOM_UP, CORNERS, CURVE_GLSL, EDGES, EVEN, FINISH, FOCUS, LAY, LENS, SHAFTS, SMOOTH, SOFT, VERTEX } from "./darkroom"
import { filterUniforms, newFilter, setFilter, stepFilter } from "./filter"
import { BLUR_SHARE, lensAt, lensOn } from "./focus"
import { SECONDS } from "./style"

// How a picture is taken. The world is drawn in the light it really has, brighter than a screen
// can show, into a picture of its own; and from that, as a camera and a darkroom would:
//   1. the small corners that the world's shade (shade.js) is too coarse for are deepened;
//   2. the sun is seen in the air it crosses, where the world asks for it (`shafts`);
//   3. a page's lens pulls focus (a journey's `lens`, focus.js);
//   4. what is brighter than the screen spills a little light round itself (`bloom`);
//   5. and it is exposed, given its contrast and colour, and put on the screen, through a filter
//      where words stand on it (filter.js);
//   6. and edges that stand against a light too bright for the screen are evened out.
// The lighter picture, a phone's, takes 4 and 5. With no graphics card at all (`plain`) the world is
// drawn straight to the screen with the same exposure, contrast and colour (they are written into
// three's own tone mapping). A machine that cannot keep up lets go of 1, 2, 3 and 6.
//
//   export const SETTING = { picture: { ... } }   in world.js; every one may be left out
//     exposure    1; how bright the whole is
//     contrast    1.06; 1 is flat, 1.15 is strong
//     colour      1.04; how full colours are
//     shadows     "#rrggbb" the dark parts lean toward, and
//     lights      "#rrggbb" the bright ones do: a warm lamp-lit evening, a cold morning. Each
//                 only as far as it is from grey, so "#ffffff" and "#808080" do nothing
//     vignette    0.18; how much the corners darken
//     bloom       0.5; how much light spills round what is brighter than the screen
//     corners     0.7; how deep the small corners are
//     reach       0.5; metres over which a corner is felt (0.15 for a table top, 4 for a valley)
//     shafts      0; how much the sun shows in the air (0.3 a dusty room, 1 a misty wood)
//
// A kit adds to it through PICTURE: `before` runs once the camera is where the page's rail puts it
// and may move it on; `after` draws over the
// finished picture. `mirror` is the scene's own (mirror.js), and `target` what the world is drawn into.
// `rehearsal` while a picture is worked out and not drawn (Stage.js).
export const PICTURE = { before: null, after: null, mirror: null, target: null, rehearsal: false }

// A thing that arrives once the ride has begun has its materials compiled before it is shown: one first met
// on the way holds the page. three writes a material's program for where it will be drawn, so it is told.
export function compileAhead(gl, thing, camera, scene) {
  const before = gl.getRenderTarget()
  gl.setRenderTarget(PICTURE.target)
  const ready = Promise.resolve(gl.compileAsync?.(thing, camera, scene)).catch(() => {})
  gl.setRenderTarget(before)
  return ready
}

const wash = (hex) => {
  // How far a colour leans from grey of its own brightness: what the grade multiplies by.
  const colour = new THREE.Color(hex || "#808080")
  const grey = colour.r * 0.2126 + colour.g * 0.7152 + colour.b * 0.0722 || 1
  return new THREE.Vector3(colour.r / grey, colour.g / grey, colour.b / grey)
}

export function gradeOf(setting = {}) {
  const { exposure = 1, contrast = 1.06, colour = 1.04, shadows, lights } = setting
  return { uExposure: { value: exposure }, uContrast: { value: contrast }, uColourful: { value: colour }, uShadows: { value: wash(shadows) }, uLights: { value: wash(lights) } }
}

// The same curve for what is drawn straight to the screen: three asks for a function of this
// name, and every material it makes calls it.
export function installCurve(setting = {}) {
  const grade = gradeOf(setting)
  const number = (value) => Number(value).toFixed(5)
  const three = (value) => `vec3(${value.toArray().map(number).join(", ")})`
  const written = `
const float uExposure = ${number(grade.uExposure.value)};
const float uContrast = ${number(grade.uContrast.value)};
const float uColourful = ${number(grade.uColourful.value)};
const vec3 uShadows = ${three(grade.uShadows.value)};
const vec3 uLights = ${three(grade.uLights.value)};
${CURVE_GLSL}
vec3 CustomToneMapping( vec3 color ) { return journeyCurve( color ); }
`
  const chunk = THREE.ShaderChunk.tonemapping_pars_fragment
  THREE.ShaderChunk.tonemapping_pars_fragment = chunk.slice(0, chunk.search(/\n(const float uExposure|vec3 CustomToneMapping)/)) + written
}

const shader = (fragmentShader, uniforms, rest = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...rest })

export default function Picture({ lite, plain, setting = {}, sun }) {
  const gl = useThree((state) => state.gl)
  // A card that cannot be drawn on in light brighter than the screen has the plain picture too.
  const straight = plain || !(gl.extensions.has("EXT_color_buffer_float") || gl.extensions.has("EXT_color_buffer_half_float"))
  const made = useMemo(() => {
    const grade = gradeOf(setting)
    const size = { value: new THREE.Vector2() }
    const back = { value: new THREE.Matrix4() }
    const eye = { value: new THREE.Matrix4() }
    const depth = { value: null }
    const blur = { uDepth: depth, uNearFar: { value: new THREE.Vector2() }, uFocus: { value: 10 }, uMost: { value: 0 } }
    const scene = new THREE.Scene()
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
    sheet.frustumCulled = false
    scene.add(sheet)
    const last = {
      down: shader(BLOOM_DOWN, { uMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 }, uFrom: { value: 1.35 / (setting.exposure ?? 1) } }),
      up: shader(BLOOM_UP, { uMap: { value: null }, uTexel: { value: new THREE.Vector2() }, uShare: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true }),
      finish: shader(FINISH, { ...grade, uColor: { value: null }, uBloom: { value: null }, uSet: { value: new THREE.Vector2(setting.vignette ?? 0.18, setting.bloom ?? 0.5) }, uSize: size, ...filterUniforms() }),
    }
    const materials = straight ? {} : lite ? last : {
      ...last,
      corners: shader(CORNERS, { uDepth: depth, uBack: back, uTexel: { value: new THREE.Vector2() }, uReach: { value: setting.reach ?? 0.5 }, uLook: { value: new THREE.Vector2() } }),
      smooth: shader(SMOOTH, { uMap: { value: null }, uDepth: depth, uTexel: { value: new THREE.Vector2() }, uWay: { value: new THREE.Vector2() }, uNearFar: { value: new THREE.Vector2() } }),
      soft: shader(SOFT, { ...blur, uColor: { value: null }, uTexel: { value: new THREE.Vector2() } }),
      lens: shader(LENS, { uMost: blur.uMost, uMap: { value: null }, uTexel: { value: new THREE.Vector2() } }),
      evened: shader(EVEN, { uMost: blur.uMost, uMap: { value: null }, uReach: { value: null }, uTexel: { value: new THREE.Vector2() } }),
      focus: shader(FOCUS, { ...blur, uColor: { value: null }, uSoft: { value: null } }),
      shafts: shader(SHAFTS, { uDepth: depth, uBack: back, uEye: eye, uFrom: { value: new THREE.Vector3() }, uShadow: { value: null }, uShadowMatrix: { value: new THREE.Matrix4() }, uSunWay: { value: new THREE.Vector3() }, uSunColour: { value: new THREE.Color() }, uThick: { value: setting.shafts || 0 }, uSeconds: SECONDS, uFar: { value: 60 } }),
      edges: shader(EDGES, { uMap: { value: null }, uTexel: { value: new THREE.Vector2() } }),
      lay: shader(LAY, { uColor: { value: null }, uCorners: { value: null }, uAir: { value: null }, uSet: { value: new THREE.Vector2() } }),
    }
    return { size, back, eye, depth, scene, sheet, materials, camera: new THREE.Camera(), targets: null, filter: newFilter(), point: new THREE.Vector3(), was: new THREE.Vector2() }
  }, [lite, straight, setting])

  // Straight to the screen, three puts the curve on as it draws.
  useEffect(() => {
    gl.toneMapping = straight ? THREE.CustomToneMapping : THREE.NoToneMapping
  }, [gl, straight])

  // The picture everything is drawn into is there before anything is compiled: three writes a
  // material's program for where it is drawn (Stage.js compiles with this one bound).
  useLayoutEffect(() => {
    if (!straight) size(made, gl, lite)
    setFlags({ filter: !straight })
    return () => {
      setFlags({ filter: false })
      for (const material of Object.values(made.materials)) material.dispose()
      made.sheet.geometry.dispose()
      drop(made)
      PICTURE.target = null
    }
  }, [made, gl, lite, straight])

  // What only the full picture has: the small corners, the sun in the air, the lens.
  const finer = ({ camera }, ride, draw, colour) => {
    const { x, y } = made.size.value
    const { materials, targets } = made
    made.depth.value = targets.world.depthTexture
    made.back.value.copy(camera.projectionMatrixInverse)
    made.eye.value.copy(camera.matrixWorld)
    const corners = (setting.corners ?? 0.7) > 0 && !ride.light
    if (corners) {
      const u = materials.corners.uniforms
      u.uTexel.value.set(1 / targets.half[0].width, 1 / targets.half[0].height)
      u.uLook.value.set(camera.projectionMatrix.elements[0], camera.projectionMatrix.elements[5])
      draw(materials.corners, targets.half[0])
      const s = materials.smooth.uniforms
      s.uTexel.value.copy(u.uTexel.value)
      s.uNearFar.value.set(camera.near, camera.far)
      s.uMap.value = targets.half[0].texture
      s.uWay.value.set(1, 0)
      draw(materials.smooth, targets.half[1])
      s.uMap.value = targets.half[1].texture
      s.uWay.value.set(0, 1)
      draw(materials.smooth, targets.half[0])
    }

    const light = sun?.current
    const shafts = setting.shafts > 0 && !ride.light && light?.shadow?.map?.depthTexture
    if (shafts) {
      const u = materials.shafts.uniforms
      u.uFrom.value.copy(camera.position)
      u.uShadow.value = light.shadow.map.depthTexture
      u.uShadowMatrix.value.copy(light.shadow.matrix)
      u.uSunWay.value.subVectors(light.position, light.target.position).normalize()
      u.uSunColour.value.copy(light.color).multiplyScalar(light.intensity)
      u.uFar.value = light.shadow.camera.right * 2
      draw(materials.shafts, targets.air[0])
      const s = materials.smooth.uniforms
      s.uTexel.value.set(1 / targets.air[0].width, 1 / targets.air[0].height)
      s.uNearFar.value.set(camera.near, camera.far)
      s.uMap.value = targets.air[0].texture
      s.uWay.value.set(1, 0)
      draw(materials.smooth, targets.air[1])
      s.uMap.value = targets.air[1].texture
      s.uWay.value.set(0, 1)
      draw(materials.smooth, targets.air[0])
    }
    {
      const u = materials.lay.uniforms
      u.uColor.value = colour
      u.uCorners.value = targets.half[0].texture
      u.uAir.value = targets.air[0].texture
      u.uSet.value.set(corners ? setting.corners ?? 0.7 : 0, shafts ? 1 : 0)
      draw(materials.lay, targets.laid)
      colour = targets.laid.texture
    }

    const { focus, blur } = lensAt(ride.journey?.lens, ride.t, (point) => -made.point.fromArray(point).applyMatrix4(camera.matrixWorldInverse).z)
    if (lensOn(blur, { lite, light: ride.light, still: ride.still })) {
      const [soft, spread, evened] = targets.soft
      const u = materials.soft.uniforms
      u.uColor.value = colour
      u.uTexel.value.set(1 / x, 1 / y)
      u.uNearFar.value.set(camera.near, camera.far)
      u.uFocus.value = focus
      u.uMost.value = blur * BLUR_SHARE * soft.height
      draw(materials.soft, soft)
      materials.lens.uniforms.uMap.value = soft.texture
      materials.lens.uniforms.uTexel.value.set(1 / soft.width, 1 / soft.height)
      draw(materials.lens, spread)
      materials.evened.uniforms.uMap.value = spread.texture
      materials.evened.uniforms.uReach.value = soft.texture
      materials.evened.uniforms.uTexel.value.set(1 / soft.width, 1 / soft.height)
      draw(materials.evened, evened)
      materials.focus.uniforms.uColor.value = colour
      materials.focus.uniforms.uSoft.value = evened.texture
      draw(materials.focus, targets.lens)
      colour = targets.lens.texture
    }
    return colour
  }

  useFrame((state, delta) => {
    const { scene, camera } = state
    const ride = getRide()
    if (ride.journey?.film || PICTURE.rehearsal) return
    PICTURE.before?.(state)
    if (straight) {
      gl.setRenderTarget(null)
      gl.render(scene, camera)
      PICTURE.after?.(state)
      return
    }
    size(made, gl, lite)
    const { x, y } = made.size.value
    const { materials, targets } = made
    PICTURE.mirror?.draw(gl, scene, camera, x, y, ride.light)
    gl.setRenderTarget(targets.world)
    gl.render(scene, camera)

    const auto = gl.autoClear
    gl.autoClear = false
    const draw = (material, target) => {
      made.sheet.material = material
      gl.setRenderTarget(target)
      gl.render(made.scene, made.camera)
    }
    let colour = targets.world.texture
    if (!lite) colour = finer(state, ride, draw, colour)
    if ((setting.bloom ?? 0.5) > 0) {
      const down = materials.down.uniforms
      let from = colour
      let [w, h] = [x, y]
      targets.bloom.forEach((target, index) => {
        down.uMap.value = from
        down.uTexel.value.set(1 / w, 1 / h)
        down.uFirst.value = index ? 0 : 1
        draw(materials.down, target)
        from = target.texture
        w = target.width
        h = target.height
      })
      const up = materials.up.uniforms
      for (let index = targets.bloom.length - 1; index > 0; index--) {
        up.uMap.value = targets.bloom[index].texture
        up.uTexel.value.set(1 / targets.bloom[index].width, 1 / targets.bloom[index].height)
        // The tight sizes carry it: a lamp has a glow, not a fog.
        up.uShare.value = 0.62
        draw(materials.up, targets.bloom[index - 1])
      }
    }
    materials.finish.uniforms.uColor.value = colour
    materials.finish.uniforms.uBloom.value = targets.bloom[0].texture
    setFilter(materials.finish.uniforms, stepFilter(made.filter, ride.copy, delta, ride.still), state.size)
    const even = materials.edges && !ride.light
    draw(materials.finish, even ? targets.plate : null)
    if (even) {
      materials.edges.uniforms.uMap.value = targets.plate.texture
      materials.edges.uniforms.uTexel.value.set(1 / x, 1 / y)
      draw(materials.edges, null)
    }
    gl.autoClear = auto
    PICTURE.after?.(state)
  }, 1)

  // They stand in the scene, never shown, so that they are compiled with everything else.
  return Object.values(made.materials).map((material, index) => <mesh key={index} geometry={made.sheet.geometry} material={material} visible={false} frustumCulled={false} />)
}

function drop(made) {
  if (!made.targets) return
  made.targets.world.depthTexture?.dispose()
  for (const target of Object.values(made.targets).flat()) target.dispose()
  made.targets = null
}

function size(made, gl, lite) {
  const { x, y } = gl.getDrawingBufferSize(made.was)
  if (made.targets && made.size.value.equals(made.was)) return
  drop(made)
  made.size.value.set(x, y)
  const sheet = (w, h, more = {}) => new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: THREE.HalfFloatType, depthBuffer: false, ...more })
  const bloom = []
  for (let level = 1; level <= 6 && (level < 2 || Math.min(x, y) / 2 ** level > 6); level++) bloom.push(sheet(x / 2 ** level, y / 2 ** level))
  if (lite) made.targets = { world: new THREE.WebGLRenderTarget(x, y, { type: THREE.HalfFloatType, samples: 4, resolveDepthBuffer: false }), bloom }
  else made.targets = {
    world: new THREE.WebGLRenderTarget(x, y, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(x, y, THREE.UnsignedIntType) }),
    laid: sheet(x, y),
    lens: sheet(x, y),
    plate: sheet(x, y, { type: THREE.UnsignedByteType }),
    half: [sheet(x / 2, y / 2, { format: THREE.RedFormat, type: THREE.UnsignedByteType }), sheet(x / 2, y / 2, { format: THREE.RedFormat, type: THREE.UnsignedByteType })],
    air: [sheet(x / 2, y / 2), sheet(x / 2, y / 2)],
    soft: [sheet(x / 2, y / 2), sheet(x / 2, y / 2), sheet(x / 2, y / 2)],
    bloom,
  }
  PICTURE.target = made.targets.world
}
