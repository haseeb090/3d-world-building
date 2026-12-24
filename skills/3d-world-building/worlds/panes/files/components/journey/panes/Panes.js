"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useState } from "react"
import * as THREE from "three"
import { plainPicture } from "../renderer"
import { getRide, holdAsset, stirScene } from "../store"
import { createBuilder } from "../world/build"
import { MIRROR } from "../world/mirror"
import { buildAhead } from "../world/once"
import { poseTrack } from "../world/pose"
import { BOUNCE } from "../world/bounce"
import { SUN, createMaterial } from "../world/style"
import { whole } from "../world/surfaces"
import { DEEP, FLOOR, OPENING } from "../world/world"
import { NUMBERS, createCopy, createFall, createLee, createPane, slabGeometry } from "./glass"
import { drawPrints } from "./prints"
import { PLUGS, SCREENS, SLAB } from "./screens"
import { HOLES, PASSES, PX, REST, STUFF, clear, placeSlab } from "./slabs"

// The app in the room: its slabs put where the ride has them, the pictures each layer of glass is
// seen over, and the floor with the sun coming through the glass on to it.
//
// On every frame, before the page's own picture is taken (world/Picture.js, at 1): the room with no
// glass in it, then that with the first layer drawn over it, then the second over that. In the page's
// picture each layer then draws itself over the one made for it. A layer that is out of the picture is
// left out of all this. In the floor's own picture of them, which is soft, and with no graphics card
// every slab is a flat colour with its type on it, and all of them are one draw.

const BOARDS = { home: SCREENS, about: [SLAB, ...PLUGS] }
const SLABS = Object.values(BOARDS).flat().flatMap((board) => board.slabs)
const FALL = { box: [-3.2, -2.6, 10.4, 9], px: 2048 } // the piece of floor the light is worked out for, in metres
// A headset's browser is the one where three lets go of a picture with smooth edges once it is drawn.
const LETS_GO = typeof navigator !== "undefined" && navigator.userAgent.includes("OculusBrowser")
const COLOUR = Object.fromEntries(Object.entries(STUFF).map(([name, { tint, cast }]) => [name, [tint, cast].map((colour) => new THREE.Color(colour).toArray())]))

// The floor, lit through the glass.
function createFloor(shared) {
  const b = createBuilder({ edge: 0 })
  b.box(FLOOR.size[0], 0.02, FLOOR.size[1], { at: [FLOOR.at[0], -0.02, FLOOR.at[1]], ...FLOOR.made, edge: 0 })
  const material = createMaterial("matte")
  const [compile, key] = [material.onBeforeCompile, material.customProgramCacheKey]
  material.onBeforeCompile = (shader, gl) => {
    compile(shader, gl)
    Object.assign(shader.uniforms, { uFall: shared.uFall, uFallBox: shared.uFallBox })
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n  uniform sampler2D uFall;\n  uniform vec4 uFallBox;")
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>
  {
    vec3 fall = texture2D(uFall, (journeyAt.xz - uFallBox.xy) * uFallBox.zw).rgb;
    // Laid in large slabs, with a hair's breadth between them. (Thinner than a pixel, it is paler.)
    const vec2 LAID = vec2(2.4, 1.2);
    vec2 slab = journeyAt.xz / LAID + 0.27;
    vec2 edge = (0.5 - abs(fract(slab) - 0.5)) * LAID, fine = fwidth(journeyAt.xz);
    vec2 joint = (1.0 - smoothstep(vec2(0.003), 0.003 + 1.5 * fine, edge)) * 0.006 / (0.006 + fine);
    float laid = (1.0 - 0.22 * max(joint.x, joint.y)) * (0.99 + 0.02 * fract(sin(dot(floor(slab), vec2(12.99, 78.23))) * 43758.5));
    fall *= laid;
    reflectedLight.indirectDiffuse *= laid;
    // The sun comes in by the opening and nowhere else. The shadow map ends short of the walls' ends, and
    // lets a line of light in along their feet: so where a ray of it goes through the wall is worked out
    // here, at the wall's outer face and at its inner one.
    const vec4 WALL = vec4(${OPENING.map((n) => n.toFixed(2)).join(", ")});
    const float THICK = ${DEEP.toFixed(2)};
    float sun = 1.0, off = journeyAt.z - WALL.w + THICK;
    if (off > 0.0) {
      vec2 lean = uSunWay.xy / -uSunWay.z;
      vec2 outer = vec2(journeyAt.x, 0.0) + lean * off, inner = vec2(journeyAt.x, 0.0) + lean * max(off - THICK, 0.0);
      float soft = 0.008 + 0.012 * off;
      sun = smoothstep(-soft, soft, outer.x - WALL.x) * smoothstep(-soft, soft, WALL.y - inner.x) * smoothstep(-soft, soft, WALL.z - outer.y);
    }
    reflectedLight.directDiffuse *= fall * sun;
    reflectedLight.directSpecular = fall * sun * 0.6 * reflectedLight.directSpecular.ggg; // the sun's gleam, white
    // White walls all round: what they send back is whiter than the sky.
    reflectedLight.indirectDiffuse = 1.1 * mix(reflectedLight.indirectDiffuse, vec3(dot(reflectedLight.indirectDiffuse, vec3(0.3, 0.5, 0.2))), 0.8);
    // Glass that stands so near colours the light of the room too, and keeps its colours from paling.
    reflectedLight.indirectDiffuse *= min(fall, 1.0);
    reflectedLight.indirectSpecular *= mix(vec3(1.0), min(fall, 1.0), 0.8);
  }`)
  }
  material.customProgramCacheKey = () => `${key()}-panes`
  const mesh = new THREE.Mesh(whole(b.geometry()), material)
  mesh.receiveShadow = true
  return mesh
}

function createScene(gl, lite) {
  const plain = lite && plainPicture()
  const shared = {
    uRoom: { value: null }, uPrints: { value: null }, uSee: { value: new THREE.Matrix4() }, uGauge: { value: new THREE.Vector3() },
    uOpen: { value: new THREE.Vector4(...OPENING) }, uSunWay: SUN, uSunLight: { value: new THREE.Color() },
    uSkyHigh: { value: new THREE.Color() }, uSkyLow: { value: new THREE.Color() }, uWhite: { value: new THREE.Color() }, uClick: { value: new THREE.Vector4(0, 0, 0, 100) },
    uHoles: { value: SLABS.flatMap((slab) => slab.holes).slice(0, HOLES).map((hole) => new THREE.Vector3(...hole)) }, uCut: { value: 1 },
    uFall: { value: null }, uFallBox: { value: new THREE.Vector4(FALL.box[0], FALL.box[1], 1 / FALL.box[2], 1 / FALL.box[3]) },
  }
  const shapes = { flat: slabGeometry(), long: slabGeometry({ round: 8, rim: 3, long: 72 }), quad: new THREE.PlaneGeometry(2, 2) }
  const [lee, fall, flat] = [createLee(shared), createFall(shared), createPane(shared, lite, true)]
  // Some of the slabs, those that lie flat and those that are bent, with their numbers and two shapes to
  // draw them with: the slab, and a sheet for what it does to whatever it stands over.
  const gather = (some) => ["flat", "long"].map((shape, long) => {
    const takes = (slab) => some(slab) && Number(!!slab.bend) === long
    const most = Math.max(1, ...Object.values(BOARDS).map((boards) => boards.flatMap((one) => one.slabs).filter(takes).length))
    const numbers = Object.fromEntries(Object.entries(NUMBERS).map(([name, size]) => [name, new THREE.InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(THREE.DynamicDrawUsage)]))
    const dress = (source) => {
      const geometry = new THREE.InstancedBufferGeometry()
      geometry.setIndex(source.index)
      for (const [name, attribute] of Object.entries(source.attributes)) if (name !== "uv" && name !== "normal") geometry.setAttribute(name, attribute)
      for (const [name, attribute] of Object.entries(numbers)) geometry.setAttribute(name, attribute)
      geometry.instanceCount = 0
      return geometry
    }
    return { takes, numbers, solid: dress(shapes[shape]), sheet: dress(shapes.quad), slabs: [] }
  })
  const add = (parent, geometry, material, at = 0) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.renderOrder = at
    parent.add(mesh)
    return mesh
  }
  const [glass, plainly, shade, falling] = [new THREE.Group(), new THREE.Group(), new THREE.Group(), new THREE.Scene()]
  const all = gather(() => true)
  for (const { solid, sheet } of all) {
    add(plainly, solid, flat)
    add(shade, sheet, lee)
    add(falling, sheet, fall)
  }
  const layers = Array.from({ length: PASSES }, (_, order) => {
    const pane = createPane(shared, lite)
    const scene = new THREE.Scene()
    const kinds = gather((slab) => slab.pass === order)
    const drawn = kinds.map(({ solid, sheet }) => {
      if (order) add(scene, sheet, lee)
      add(scene, solid, pane, 1)
      return add(glass, solid, pane, -order) // the nearest first: what it hides is not worked out
    })
    return { pane, scene, kinds, drawn, back: null, seen: true }
  })
  const copy = createCopy()
  const copying = new THREE.Scene().add(new THREE.Mesh(shapes.quad, copy))
  copying.children[0].frustumCulled = false
  const floor = createFloor(shared)
  const px = lite ? FALL.px / 2 : FALL.px
  const pool = new THREE.WebGLRenderTarget(px, Math.round((px * FALL.box[3]) / FALL.box[2]), { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 })
  shared.uFall.value = pool.texture
  const world = new THREE.Group().add(glass, plainly, shade, floor)
  const made = { bare: false }
  // (three calls this as it begins a picture: the floor's own comes in the middle of the page's.)
  world.updateMatrixWorld = (force) => {
    plainly.visible = !made.bare && (plain || MIRROR.drawing)
    glass.visible = !made.bare && !plainly.visible
    shade.visible = !made.bare && !MIRROR.drawing
    THREE.Group.prototype.updateMatrixWorld.call(world, force)
  }
  return Object.assign(made, { plain, shared, layers, kinds: [...all, ...layers.flatMap(({ kinds }) => kinds)], falling, copy, copying, floor, pool, world, camera: new THREE.Camera(), size: new THREE.Vector2(), frustum: new THREE.Frustum(), ball: new THREE.Sphere(), tracks: new WeakMap(), stands: {}, journey: null, was: "", spots: new Map(), clear: new THREE.Color(), grey: new THREE.Color(), tick: { on: false, from: -100 }, disposables: [...Object.values(shapes), lee, fall, flat, copy] })
}

// Which layers are in the picture: those of a board the camera sees.
function sight(made, boards) {
  made.frustum.setFromProjectionMatrix(made.shared.uSee.value)
  const seen = new Set(boards.filter(({ id, size }) => {
    const { at, apart } = made.stands[id]
    made.ball.center.set(...at)
    made.ball.radius = Math.hypot(...size) / 2 + apart
    return made.frustum.intersectsSphere(made.ball)
  }).map(({ id }) => id))
  for (const layer of made.layers) {
    layer.seen = layer.kinds.some(({ slabs }) => slabs.some((slab) => seen.has(slab.board)))
    for (const mesh of layer.drawn) mesh.visible = layer.seen
  }
}

// The pictures of what stands behind each layer, as large as the page's own up to a limit, and made
// the first time the layer is seen. The first is the room alone.
function sizeBacks(made, gl, lite) {
  const { x, y } = gl.getDrawingBufferSize(made.size)
  const share = Math.min(1, 1920 / x) * (getRide().light ? 0.5 : lite ? 0.8 : 1)
  const [w, h] = [Math.max(2, Math.round(x * share)), Math.max(2, Math.round(y * share))]
  const fits = (target) => target?.width === w && target.height === h
  made.layers.forEach((layer, order) => {
    if (fits(layer.back) || (order && !layer.seen)) return
    layer.back?.dispose()
    layer.back = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })
    layer.pane.uniforms.uBack.value = layer.back.texture
  })
  made.shared.uRoom.value = made.layers[0].back.texture
  if (fits(made.wet)) return
  made.wet?.dispose()
  made.wet = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 })
}

// Puts every slab where the ride has it. Says whether anything has moved. A tall window may have stands
// of its own (`boardsPortrait`).
function place(made, ride, seconds, tall) {
  const { journey } = ride
  const boards = BOARDS[journey.id] || []
  if (made.journey !== journey) {
    made.journey = journey
    made.was = ""
    for (const kind of made.kinds) {
      kind.slabs = boards.flatMap(({ slabs }) => slabs).filter(kind.takes)
      kind.solid.instanceCount = kind.sheet.instanceCount = kind.slabs.length
    }
  }
  const poses = (tall && journey.boardsPortrait) || journey.boards
  if (!made.tracks.has(poses)) made.tracks.set(poses, Object.fromEntries(boards.map(({ id }) => [id, poseTrack(poses[id], REST)])))
  const tracks = made.tracks.get(poses)
  const stands = (made.stands = Object.fromEntries(boards.map(({ id }) => [id, tracks[id](ride.t)])))

  // The tick sets itself once the visitor is there: down it goes, a hair too far, and light runs out
  // through the glass from where it lands. Going back up the page it lifts off again.
  const { tick } = made
  const due = journey.ticks !== undefined && ride.t >= journey.ticks
  if (due !== tick.on) Object.assign(tick, { on: due, from: ride.still || made.was === "" ? -100 : seconds })
  const since = seconds - tick.from
  const set = due ? Math.min(1, since / 0.6) : Math.max(0, 1 - since / 0.2)
  const own = [0, 0, set >= 1 ? 0 : due ? 0.34 * Math.exp(-7 * set) * Math.cos(2.2 * Math.PI * set) : 0.1 * (1 - set)]
  const big = Math.min(1, set * (due ? 4 : 1))
  const lands = due ? since - 0.13 : 100
  const flash = lands > 0 ? Math.exp(-lands * 2.2) : 0

  const now = JSON.stringify([stands, own, big, flash > 0.004 ? flash : 0, made.spots.size])
  if (now === made.was) return false
  made.was = now
  let aside = Infinity
  for (const { numbers, slabs } of made.kinds) {
    const { iRow0, iRow1, iRow2, iSize, iForm, iTint, iCast, iPrint, iMore } = Object.fromEntries(Object.entries(numbers).map(([name, attribute]) => [name, attribute.array]))
    const rows = new Array(12)
    slabs.forEach((slab, index) => {
      const stand = stands[slab.board]
      const at = index * 4
      const ticks = slab.id === "tick"
      const size = ticks ? big : 1
      placeSlab(slab, stand, ticks ? own : null, rows)
      // (Two screens have one. The light is where the one on the stage is, not the one that waits outside.)
      if (ticks && Math.abs(rows[3]) < aside) {
        aside = Math.abs(rows[3])
        made.shared.uClick.value.set(rows[3], rows[7], rows[11], lands > 0 ? lands : 100)
      }
      iRow0.set(rows.slice(0, 4), at)
      iRow1.set(rows.slice(4, 8), at)
      iRow2.set(rows.slice(8, 12), at)
      iSize.set([...slab.half, slab.corner].map((n) => n * size), at)
      const { frost, milk } = STUFF[slab.stuff]
      iForm.set([slab.bevel * size, slab.bend ? slab.bend / PX : 0, frost, milk], at)
      const gap = clear(slab, stand.apart) + (ticks ? own[2] : 0)
      iTint.set([...COLOUR[slab.stuff][0], gap], at)
      iCast.set([...COLOUR[slab.stuff][1], STUFF[slab.stuff].gathers ?? 1], at)
      const spot = made.spots.get(slab)
      iPrint.set(spot || [0, 0, 0, 0], at)
      iMore.set([ticks ? flash * 1.6 : 0, spot ? 1 : 0, slab.cut ? 1 : 0, slab.holes.length ? 1 : 0], at)
    })
    for (const attribute of Object.values(numbers)) attribute.needsUpdate = true
  }
  return true
}

export default function Panes({ look, lite }) {
  const gl = useThree((state) => state.gl)
  const [made, setMade] = useState(null)
  // (In an effect: strict mode makes a memo twice, and clears away the pictures that are in use.)
  useLayoutEffect(() => {
    const next = createScene(gl, lite)
    const release = holdAsset()
    let live = true
    setMade(next)
    const built = [next.falling, next.copying, ...next.layers.map(({ scene }) => scene)].map((scene) => buildAhead(scene))
    drawPrints(SLABS, { scale: lite ? 1.6 : 2.4, wide: lite ? 2048 : 3072 }).then(({ texture, spots }) => {
      if (!live) return texture.dispose()
      next.shared.uPrints.value = texture
      next.shared.uCut.value = 1 / (PX * (lite ? 1.6 : 2.4))
      next.spots = spots
    }).catch((error) => console.warn(`the type on the glass was left out: ${error?.message || error}`)).finally(release)
    return () => {
      live = false
      release()
      built.forEach((drop) => drop())
      next.shared.uPrints.value?.dispose()
      next.pool.dispose()
      next.wet?.dispose()
      for (const { back, pane } of next.layers) for (const one of [back, pane]) one?.dispose()
      for (const { solid, sheet } of next.kinds) for (const one of [solid, sheet]) one.dispose()
      for (const one of next.disposables) one.dispose()
      next.floor.geometry.dispose()
      next.floor.material.dispose()
    }
  }, [gl, lite])

  useFrame(({ scene, camera, clock, size }) => {
    const ride = getRide()
    if (!made || !ride.journey || !look.current) return
    const { shared, layers } = made
    const from = look.current
    // In a window as low as a phone held sideways the words take more of it: the glass is smaller there, and lower.
    const low = 1 - THREE.MathUtils.smoothstep(size.height, 400, 560)
    if (low > 0) {
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (1 + 0.15 * low)))
      camera.updateProjectionMatrix()
      camera.projectionMatrix.elements[9] += 0.07 * low
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    }
    // As three has them: a white surface square to it gives back this much.
    shared.uSunLight.value.copy(from.key).multiplyScalar((from.light * 2.7) / Math.PI)
    shared.uSkyHigh.value.copy(from.skyTop)
    shared.uSkyLow.value.copy(from.skyHorizon)
    // White walls send back a whiter light than the sky's own.
    const { r, g, b } = BOUNCE.low.value
    shared.uWhite.value.copy(BOUNCE.low.value).lerp(made.grey.setScalar(0.3 * r + 0.5 * g + 0.2 * b), 0.8)
    const moved = place(made, ride, clock.elapsedTime, camera.aspect < 1)
    if (moved && !ride.still) stirScene() // (the tick goes on by itself after the visitor has stopped)
    const auto = gl.autoClear
    gl.getClearColor(made.clear)
    const alpha = gl.getClearAlpha()
    if (moved) {
      gl.setClearColor("#ffffff", 1)
      gl.setRenderTarget(made.pool)
      gl.render(made.falling, made.camera)
      gl.setClearColor(made.clear, alpha)
      gl.setRenderTarget(null)
    }
    if (made.plain) return

    shared.uSee.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    sight(made, BOARDS[ride.journey.id] || [])
    sizeBacks(made, gl, lite)
    const { width, height } = layers[0].back
    shared.uGauge.value.set(0.5 * height * camera.projectionMatrix.elements[5], width, height)
    // Each is drawn with smooth edges over the one before (`wet`), then laid by to be looked at, blurred or not.
    const lay = (from, to) => {
      made.copy.uniforms.uFrom.value = from.texture
      gl.setRenderTarget(to)
      gl.render(made.copying, made.camera)
    }
    made.bare = true
    gl.setRenderTarget(made.wet)
    gl.render(scene, camera)
    made.bare = false
    lay(made.wet, layers[0].back)
    let under = layers[0]
    for (const layer of layers.slice(1).filter(({ seen }) => seen)) {
      gl.autoClear = false
      if (LETS_GO) lay(under.back, made.wet)
      gl.setRenderTarget(made.wet)
      gl.render(under.scene, camera)
      gl.autoClear = auto
      lay(made.wet, layer.back)
      under = layer
    }
    gl.autoClear = auto
    gl.setRenderTarget(null)
  }, 0.5)

  return made && <primitive object={made.world} />
}
