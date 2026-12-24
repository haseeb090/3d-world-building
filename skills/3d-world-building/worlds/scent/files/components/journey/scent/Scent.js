"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useState } from "react"
import * as THREE from "three"
import { ramp } from "../journeys/rig"
import { getRide } from "../store"
import { createBuilder } from "../world/build"
import { MIRROR, mirrorUniforms } from "../world/mirror"
import { buildAhead, drawOnce } from "../world/once"
import { PICTURE } from "../world/Picture"
import { poseTrack } from "../world/pose"
import { SECONDS, SUN, inWorld } from "../world/style"
import { whole } from "../world/surfaces"
import { BODY, COLLAR, DRIP, HEAD, PLUG, STANDS, dripAt, solid } from "./bottle.js"
import { DROP, FROST, SEEN_VERTEX, SILVER, THROWN_FRAGMENT, seen, thrown } from "./glass"
import { MIST, threads } from "./mist"
import { bedAt } from "./shore.js"
import { STIRS, dewOn, leaves, limes, stones } from "./still.js"
import { DEW, FLESH, LEAF, STUFF } from "./stuff"
import { TITLE } from "./title"
import { AFAR, BEACH, FACE_VERTEX, FLAT_VERTEX, GRAIN, NET_FRAGMENT, NET_VERTEX, RINGS, RIPPLES, SAND, WADES, face } from "./water"

// What this site draws beside the world: the water and the sand under it, the bottle and what it
// smells of, and the light the one throws through the other. A journey says where the bottle stands
// (`stands`), how its stopper moves (`poses.stopper`), when the drop under it falls (`falls`) and when
// the title is there (`letters`).
//
// Each picture is made ready here before the scene is drawn: the ripples, the net of light they
// throw (water.js), what the bottle throws (glass.js, worked out over a few pictures whenever the
// sun or the bottle has moved, and then kept), and the shore as it is seen from the middle of the
// bottle, which is what its glass gives back and bends.

const ROUNDS = 14 // times the bottle's light is thrown before the map of it is smooth
const HOME = { at: [0, 0, 0], turn: [0, 0, 0] }
const WEIGHT = 7 // metres a second faster each second: at this size a drop falls slowly

function createScent(gl, lite) {
  const target = (w, h, format, more = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format, depthBuffer: false, ...more })
  const fine = { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 }
  const tiled = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, ...fine }
  const drawn = (size, more) => new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, ...more })
  const maps = {
    ripples: target(lite ? 512 : 1024, lite ? 512 : 1024, THREE.RGFormat, tiled),
    net: target(lite ? 1024 : 2048, lite ? 1024 : 2048, THREE.RedFormat, fine),
    thrown: target(lite ? 640 : 1280, lite ? 384 : 768, THREE.RGBAFormat),
    round: new THREE.WebGLCubeRenderTarget(lite ? 256 : 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }),
    // These are drawn once.
    sand: target(lite ? 1024 : 2048, lite ? 1024 : 2048, THREE.RGBAFormat, tiled),
    grain: drawn(lite ? 512 : 1024, tiled),
    flesh: drawn(lite ? 1024 : 1536, fine),
    leaf: drawn(lite ? 512 : 1536, fine),
  }
  const from = (map) => ({ value: map.texture })
  const u = {
    uSeconds: SECONDS, uStirred: SECONDS, uSunTo: SUN, uSunLight: { value: new THREE.Color() },
    uRipples: from(maps.ripples), uNet: from(maps.net), uThrown: from(maps.thrown), uRound: from(maps.round), uSand: from(maps.sand), uGrain: from(maps.grain), uFlesh: from(maps.flesh), uLeaf: from(maps.leaf),
    uNetAt: { value: new THREE.Vector4() },
    uRing: { value: Array.from({ length: RINGS }, () => new THREE.Vector4()) },
    uThrownAt: { value: new THREE.Vector4(0, 0, 0, 1) }, uThrownSet: { value: new THREE.Vector4(-1, 8, 4.4, 0) }, uThrownShare: { value: 1 }, uDry: { value: 0 }, uMap: { value: new THREE.Vector2(maps.thrown.width, maps.thrown.height) },
    uRoundAt: { value: new THREE.Vector3() }, uFoot: { value: new THREE.Vector4() }, uWet: { value: 1 },
    uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uBloomed: { value: new THREE.Color() }, uHaze1: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uClear: { value: new THREE.Vector3(0.44, 0.08, 0.075) }, // what a metre of the water takes out of the light
    uLetters: { value: null }, uMark: { value: null }, uWord: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uInk: { value: new THREE.Vector4() }, uBehind: { value: 0 },
    uNeck: { value: new THREE.Vector3() }, uMist: { value: 0 }, uPixels: { value: new THREE.Vector2() },
    uHang: { value: 1 }, uGrown: { value: 0 }, uFell: { value: new THREE.Vector3(0, 0, -1) },
    ...mirrorUniforms(),
  }

  // ---- drawn into the maps
  const raw = (vertexShader, fragmentShader, uniforms, more = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, ...more })
  const adds = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide }
  const square = new THREE.PlaneGeometry(2, 2)
  const nothing = new THREE.Camera()
  const makes = (object) => {
    const stage = new THREE.Scene()
    object.frustumCulled = false
    stage.add(object)
    return Object.assign((into) => {
      gl.setRenderTarget(into)
      gl.render(stage, nothing)
    }, { stage })
  }
  const flat = (shader) => makes(new THREE.Mesh(square, raw(FLAT_VERTEX, shader, u)))
  const drawRipples = flat(RIPPLES)
  const once = [[maps.sand, SAND], [maps.grain, GRAIN], [maps.flesh, FLESH], [maps.leaf, LEAF]].map(([into, shader]) => [into, flat(shader)])
  drawOnce(gl, new THREE.Group().add(...once.map(([, { stage }]) => stage)), () => once.forEach(([into, draw]) => draw(into)), maps.sand)
  const cells = lite ? 200 : 300
  const drawNet = makes(new THREE.Mesh(new THREE.PlaneGeometry(1, 1, cells, cells), raw(NET_VERTEX, NET_FRAGMENT, u, adds)))
  const rays = (part, side, rect) => {
    const none = new THREE.BufferGeometry()
    none.setDrawRange(0, side * side * 2)
    const own = { ...u, uStand: { value: new THREE.Matrix4() }, uRect: { value: new THREE.Vector4(...rect, side) }, uRound1: { value: 0 }, uWaterline: { value: 0 } }
    return { own, draw: makes(new THREE.Points(none, raw(thrown(part), THROWN_FRAGMENT, own, adds))) }
  }
  const beams = [rays("body", lite ? 300 : 620, [BODY.height / 2, 0.86, 1.02]), rays("head", lite ? 150 : 300, [HEAD.height / 2, 0.45, 0.42])]

  // ---- the scene's own
  const group = new THREE.Group()
  const add = (geometry, material, more = {}, parent = group) => {
    const mesh = Object.assign(new THREE.Mesh(geometry, material), more)
    parent.add(mesh)
    return mesh
  }
  // The world's own material with something of this site's put into it.
  const stuff = (key, { head, colour, rough = "", normal = "", sun = "", shade = "", glow = "", after = "" }, { wades = true, ...options } = {}) => inWorld(Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, alphaToCoverage: wades, ...options }), {
    onBeforeCompile(shader) {
      Object.assign(shader.uniforms, u)
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec4 aOwn;\nvarying vec4 vOwn;\nvarying vec3 vPlace;")
        .replace("#include <project_vertex>", `#include <project_vertex>\n  vOwn = aOwn;\n  vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;\n${wades ? WADES.vertex : ""}`)
      const light = "getDirectionalLightInfo( directionalLight, directLight );"
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${head}${wades ? WADES.head : ""}`)
        .replace("#include <color_fragment>", `#include <color_fragment>\n${wades ? WADES.colour : ""}${colour}`)
        .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${rough}`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${normal}`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${glow}`)
        .replace(light, `${light}\n${sun}${wades ? WADES.sun : ""}`)
        .replace("#include <opaque_fragment>", `${after}${wades ? WADES.after : ""}\n  #include <opaque_fragment>`)
      if (shade) shader.fragmentShader = shader.fragmentShader.replace("vDirectionalShadowCoord[ i ] )", `${shade} )`)
    },
    customProgramCacheKey: () => `scent-${key}`,
  }))
  const plain = (geometry) => {
    const { count } = geometry.attributes.position
    geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3))
    geometry.setAttribute("aGlow", new THREE.BufferAttribute(new Float32Array(count), 1))
    return whole(geometry)
  }

  const ground = new THREE.PlaneGeometry(90, 90, 120, 120).rotateX(-Math.PI / 2).translate(6, 0, 0)
  const places = ground.attributes.position
  for (let index = 0; index < places.count; index++) places.setY(index, -bedAt(places.getX(index), places.getZ(index)))
  add(plain(ground), stuff("beach", BEACH, { wades: false }), { receiveShadow: true })
  const lit = { castShadow: true, receiveShadow: true }
  add(plain(stones()), stuff("stone", STUFF.stone), lit)
  add(plain(limes()), stuff("lime", STUFF.lime), lit)
  const green = plain(leaves())
  add(green, stuff("leaf", STUFF.leaf, { side: THREE.DoubleSide }), lit)
  const beads = dewOn(green, lite ? 90 : 220)
  const dew = add(new THREE.SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: DEW.vertex, fragmentShader: DEW.fragment, uniforms: u }))
  const drops = new THREE.InstancedMesh(dew.geometry, dew.material, beads.length)
  group.remove(dew)
  beads.forEach((matrix, index) => {
    drops.setMatrixAt(index, matrix)
    drops.setColorAt(index, new THREE.Color().setRGB(0.10, 0.24, 0.035))
  })
  // Seen by the visitor alone: not by the water, nor by the glass, whose picture it is drawn with.
  drops.layers.set(1)
  group.add(drops)

  const mirrored = !lite
  const water = add(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ vertexShader: FACE_VERTEX, fragmentShader: face(mirrored), uniforms: u, transparent: true, premultipliedAlpha: mirrored, depthWrite: false }), { renderOrder: 1 })
  water.position.z = -200
  const afar = add(new THREE.CylinderGeometry(260, 260, 130, 128, 1, true), new THREE.ShaderMaterial({ vertexShader: FACE_VERTEX, fragmentShader: AFAR, uniforms: u, side: THREE.BackSide, transparent: true, premultipliedAlpha: true, depthWrite: false }), { renderOrder: -1 })
  afar.position.y = 50

  // ---- the bottle
  const bottle = new THREE.Group()
  const stopper = new THREE.Group()
  group.add(bottle)
  bottle.add(stopper)
  stopper.rotation.order = "ZYX" // it turns on itself, and then leans
  const clear = (fragmentShader) => {
    const own = { ...u, uWaterline: { value: -100 } }
    return new THREE.ShaderMaterial({ vertexShader: SEEN_VERTEX, fragmentShader, uniforms: own })
  }
  const glass = (part) => clear(seen(part, { steps: lite ? 6 : 9, taps: lite ? 1 : 4 }))
  const body = add(solid(BODY), glass("body"), {}, bottle)
  add(solid(HEAD), glass("head"), {}, stopper)
  const { from: foot, to: rim, radius } = COLLAR
  const collar = createBuilder()
  collar.lathe([[0.1, foot], [radius + 0.022, foot], [radius + 0.022, foot + 0.028], [radius, foot + 0.036], [radius, rim - 0.052], [radius + 0.014, rim - 0.036], [radius + 0.014, rim], [0.15, rim], [0.14, rim - 0.02], [COLLAR.mouth, foot]], { sides: 128, edge: 0.007, color: "#ffffff" })
  add(collar.geometry(), clear(SILVER), {}, bottle)
  const plug = createBuilder()
  plug.lathe([[0.00001, -PLUG], [0.07, -PLUG], [0.082, 0.012 - PLUG], [0.112, -0.06], [0.148, -0.02], [0.148, 0.0]], { sides: 96, edge: 0.006, color: "#ffffff" })
  add(plug.geometry(), clear(FROST), {}, stopper)
  // The last of the scent gathers under the end of it.
  const outline = new THREE.SplineCurve(DRIP.hangs.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(32).reverse()
  const drop = new THREE.LatheGeometry(outline, 32)
  drop.setAttribute("aFree", new THREE.Float32BufferAttribute(Array.from({ length: drop.attributes.position.count }, (_, index) => {
    const [round, down] = [(Math.floor(index / 33) / 32) * Math.PI * 2, (1 - (index % 33) / 32) * Math.PI]
    return [Math.sin(round) * Math.sin(down), Math.cos(down), Math.cos(round) * Math.sin(down)].map((value) => value * DRIP.round)
  }).flat(), 3))
  const drip = add(drop, new THREE.ShaderMaterial({ vertexShader: DROP.vertex, fragmentShader: DROP.fragment, uniforms: { ...u, uWaterline: { value: -100 } } }), { frustumCulled: false }, bottle)
  // Never shown with the rest: see `after`.
  const mist = add(threads(), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: MIST.vertex, fragmentShader: MIST.fragment, uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }), { frustumCulled: false, visible: false })

  const title = TITLE(u)
  group.add(title.mesh)

  // ---- what the glass sees
  const eyes = new THREE.CubeCamera(0.05, 2000, maps.round)
  const lookRound = (scene, faces) => {
    const shown = title.mesh.visible
    bottle.visible = title.mesh.visible = false
    const mirror = MIRROR.set.value.y
    MIRROR.set.value.y = 0
    if (faces === "all") eyes.update(gl, scene)
    else {
      gl.setRenderTarget(maps.round, faces)
      gl.render(scene, eyes.children[faces])
    }
    MIRROR.set.value.y = mirror
    bottle.visible = true
    title.mesh.visible = shown
  }

  const back = new THREE.Color()
  const was = { sun: new THREE.Vector3(), stand: null, turned: NaN, rounds: 0, faces: -1, seconds: NaN, journey: null }
  const tracks = new WeakMap()
  const pose = {}
  const ahead = new THREE.Vector3()
  const view = new THREE.Frustum()
  const seenFrom = new THREE.Matrix4()
  const room = new THREE.Sphere(new THREE.Vector3(), 1.4)
  // The drop under the plug: how much of it has gathered, and when it was let go (by the scene's clock,
  // or null while it hangs).
  let [grown, letGo] = [0, null]
  const dripStep = (journey, t, still) => {
    const now = SECONDS.value
    const hung = journey.falls !== undefined && t < journey.falls
    if (hung && (still || now - (letGo ?? now) > 2)) [grown, letGo] = [0, null]
    if (!hung && letGo === null) letGo = still || grown < 0.7 ? -100 : now
    const at = dripAt(pose)
    if (letGo === null) {
      const gathers = THREE.MathUtils.smoothstep(t, journey.falls - 0.44, journey.falls - 0.26)
      grown += (gathers - grown) * (still ? 1 : 1 - Math.exp(-Math.min(Math.max(now - was.seconds || 0, 0), 0.1) * 5))
    }
    const gone = letGo === null ? 0 : now - letGo
    const down = 0.5 * WEIGHT * gone * gone
    // In the scent, by now?
    const deep = at[1] - DRIP.middle - down - BODY.level
    drip.visible = letGo === null ? grown > 0.02 : deep > 0
    drip.position.set(at[0], at[1] - down, at[2])
    u.uGrown.value = grown
    u.uHang.value = 1 - THREE.MathUtils.smoothstep(gone, 0, 0.09)
    const lands = Math.sqrt((2 * (at[1] - DRIP.middle - BODY.level)) / WEIGHT)
    u.uFell.value.set(at[0], at[2], letGo !== null && gone > lands && gone < lands + 4 ? gone - lands : -1)
  }

  return {
    group, mist,
    ahead: [drawRipples, drawNet, ...beams.map(({ draw }) => draw)].map(({ stage }) => stage), // for the stage to build ahead
    step({ scene, camera, size }, look) {
      const ride = getRide()
      const journey = ride.journey
      if (!journey || journey.film) return
      const t = ride.t
      const all = ride.still || was.journey !== journey
      was.journey = journey
      const before = { target: gl.getRenderTarget(), alpha: gl.getClearAlpha(), auto: gl.autoClear }
      gl.getClearColor(back)
      gl.setClearColor(0x000000, 0)
      gl.autoClear = true

      // The light.
      u.uSunLight.value.copy(look.key).multiplyScalar(look.light)
      u.uTop.value.copy(look.skyTop)
      u.uHorizon.value.copy(look.skyHorizon)
      u.uBloomed.value.copy(look.glow)
      u.uHaze1.value.setRGB(0.06, 0.36, 0.40).multiplyScalar(look.ambient * 0.9)
      u.uDeep.value.setRGB(0.012, 0.27, 0.31).multiplyScalar(look.ambient * 0.9)

      // The bottle, where the page has it, and its stopper.
      const name = journey.stands?.(t) ?? "water"
      const stand = STANDS[name]
      bottle.position.set(...stand.at)
      bottle.rotation.y = stand.turn
      if (!tracks.has(journey)) tracks.set(journey, poseTrack(journey.poses?.stopper || [], HOME))
      tracks.get(journey)(t, pose)
      stopper.position.set(pose.at[0], HEAD.at + pose.at[1], pose.at[2])
      stopper.rotation.set(...pose.turn)
      bottle.updateMatrixWorld(true)
      body.material.uniforms.uWaterline.value = -stand.at[1]
      u.uFoot.value.set(stand.at[0], stand.at[2], Math.cos(stand.turn), Math.sin(stand.turn))
      u.uWet.value = stand.dry ? 0 : 1
      u.uDry.value = stand.dry || 0
      u.uNeck.value.set(0, COLLAR.to - 0.01, 0).applyMatrix4(bottle.matrixWorld)
      u.uMist.value = THREE.MathUtils.smoothstep(pose.at[1], 0.06, 0.4)
      dripStep(journey, t, ride.still)
      u.uRing.value.forEach((ring, index) => ring.set(...(STIRS[name][index] || [0, 0, 0, 0])))
      title.step(journey.letters ? ramp(journey.letters, t) : 0, size.width / size.height)

      // The ripples and the net, wherever the visitor looks: wider the higher they stand.
      camera.layers.enable(1)
      camera.getWorldDirection(ahead)
      const wide = THREE.MathUtils.clamp(5 + camera.position.y * 5.5, 8, 18)
      const step = wide / maps.net.width
      const [x, z] = [camera.position.x + ahead.x * wide * 0.33, camera.position.z + ahead.z * wide * 0.33]
      const moved = Math.abs(x - u.uNetAt.value.x) + Math.abs(z - u.uNetAt.value.y) + Math.abs(wide - u.uNetAt.value.z) > step
      if (moved) u.uNetAt.value.set(Math.round(x / step) * step, Math.round(z / step) * step, wide, 0)
      if (moved || was.seconds !== SECONDS.value) {
        drawRipples(maps.ripples)
        drawNet(maps.net)
      }
      was.seconds = SECONDS.value

      // What the bottle throws: begun again when the sun or the bottle has moved.
      const turned = pose.at[0] + pose.at[1] + pose.turn[1] + pose.turn[2]
      if (was.stand !== stand || was.sun.distanceToSquared(SUN.value) > 1e-9 || was.turned !== turned) {
        was.stand = stand
        was.sun.copy(SUN.value)
        was.turned = turned
        was.rounds = 0
        was.faces = -1
        const level = Math.hypot(SUN.value.x, SUN.value.z)
        u.uThrownAt.value.set(stand.at[0], stand.at[2], -SUN.value.x / level, -SUN.value.z / level)
        u.uThrownSet.value.set(-0.9, 1.6 + 2.35 / (SUN.value.y / level), 4.4, 0)
      }
      const goes = all ? ROUNDS : was.rounds < 2 ? 3 : 2
      for (let round = 0; round < goes && was.rounds < ROUNDS; round++) {
        gl.autoClear = was.rounds === 0
        for (const [index, { own, draw }] of beams.entries()) {
          own.uStand.value.copy(index ? stopper.matrixWorld : bottle.matrixWorld)
          own.uRound1.value = was.rounds
          own.uWaterline.value = index ? -100 : -stand.at[1]
          draw(maps.thrown)
          gl.autoClear = false
        }
        was.rounds += 1
        gl.autoClear = true
      }
      u.uThrownShare.value = 1 / was.rounds

      // The shore from the middle of the bottle: all round at first, then one side a picture.
      eyes.position.set(stand.at[0], stand.at[1] + 0.8, stand.at[2])
      eyes.updateMatrixWorld()
      u.uRoundAt.value.copy(eyes.position)
      room.center.copy(eyes.position)
      const near = view.setFromProjectionMatrix(seenFrom.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(room)
      if (was.faces < 0 || all) lookRound(scene, "all")
      else if (near) lookRound(scene, was.faces % 6)
      was.faces += 1

      gl.setRenderTarget(before.target)
      gl.setClearColor(back, before.alpha)
      gl.autoClear = before.auto
    },
    // Over the finished picture.
    after({ gl, camera }) {
      if (u.uMist.value <= 0 || !PICTURE.target) return
      gl.getDrawingBufferSize(u.uPixels.value)
      const auto = gl.autoClear
      gl.autoClear = false
      mist.visible = true
      gl.setRenderTarget(null)
      gl.render(mist, camera)
      mist.visible = false
      gl.autoClear = auto
    },
    dispose() {
      Object.values(maps).forEach((map) => map.dispose())
      group.traverse((part) => {
        part.geometry?.dispose()
        part.material?.dispose()
      })
    },
  }
}

export default function Scent({ look, lite }) {
  const gl = useThree((state) => state.gl)
  // Made and thrown away together, so that a scene that is put up twice has maps of its own each time.
  const [made, setMade] = useState(null)
  useLayoutEffect(() => {
    const next = createScent(gl, lite)
    setMade(next)
    const built = [...next.ahead.map((scene) => buildAhead(scene)), buildAhead(next.mist, true)]
    const before = PICTURE.after
    PICTURE.after = (state) => {
      next.after(state)
      before?.(state)
    }
    return () => {
      PICTURE.after = before
      built.forEach((drop) => drop())
      next.dispose()
    }
  }, [gl, lite])
  // After the scene has set its sun and its camera (-5), before the picture is drawn (1).
  useFrame((state) => made?.step(state, look.current), -3)
  return made && <primitive object={made.group} />
}
