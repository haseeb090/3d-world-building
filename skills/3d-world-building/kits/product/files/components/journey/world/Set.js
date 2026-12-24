"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { asset } from "../asset"
import { HOME } from "../journeys/home"
import { THEME } from "../theme"
import { BOUNCE } from "./bounce"
import { inRoom, makeFinish, patch, ROOM } from "./finish"
import { getRide, holdAsset, stirScene, stirShadows } from "../store"
import { LIVE } from "./Products"
import { poseTrack } from "./pose"
import { createGlass, createMaterial, inWorld } from "./style"
import { whole } from "./surfaces"

// The set round a product, in the colours of the flavour on show: a sweep washed in it, a floor
// in a deeper tone of it, a prop or two in the same family. The world lists the pieces in SET:
//
//   export const SET = [{
//     geometry,                      with vertex colours: red is its light and shade (1 the
//                                    tone as it is), green how far it goes from the first tone
//                                    to the second (0 to 1). From the builder, a part's `color`
//                                    is "#ff0000" for the first tone and "#ffff00" for the
//                                    second, and what it is made of (`is`) shows as ever
//     tones: ["wash", "floor"],      the two tones it runs between, by name; the second may be
//                                    left out (then it is the first)
//     shadow: true,                  whether it casts a shadow (it always takes them)
//     finish: "gloss",               a prop made of something: a glazed cup, a brass spoon, a
//                                    glass (a finish of finish.js, a name or { kind, ... }), in
//                                    its first tone's colour; it needs no vertex colours
//     rough: 0.92,                   how the piece takes the light, where its geometry does not say
//     mottle: 0.07,                  a painted backdrop: its tone clouded a little, lighter and
//                                    deeper in soft patches (how much, 0 to about 0.15; or
//                                    [how much, patches a metre])
//     gobo: false,                   keeps the studio's cast shadow off this piece
//     variant: "citrus",             on the set only while that picture is on show: as the flavour
//                                    changes it drops in where it stands (`at`, its own origin),
//                                    and the last one's sinks away. `after`: seconds it waits
//     track: "props",                or while a page's own track says so (`poses.props`, its
//                                    `amount` 1 or 0): cleared away for a page about the thing
//     map: "/product/lemon.webp",    a picture on it, for what is too fine to build: a cut lemon, a
//     relief: "/product/cut.webp",   leaf, a woven label; and its ups and downs, light for high.
//     raise: 1,                      Built with createBuilder({ mapped: true }), which keeps each
//     cut: true,                     part's own uv. `raise`: how high the relief stands. `cut`
//     twice: true,                   drops what is clear in the picture; `twice`: seen from both
//                                    sides, a leaf
//     glass: { thick, bend, ... },   ice, a tumbler: it bends what is seen through it (style.js
//                                    createGlass)
//   }]
//
// A piece with no tones, no finish and no glass has its own colours, as the builder gave them:
// the fruit, the cloth, whatever is itself.
//
// In a set of one colour the light that comes off the wall and the floor is that colour too, so its
// shadows are deeper in it and not greyer: `STUDIO.bounce` (0.2) is how much of it there is. And what
// is polished gives back a room of that colour: round it the tone of the first piece, under it the
// tone of the last (finish.js ROOM).
//
// A studio may throw a shadow across the set, as a photographer does with a branch held before
// the lamp (world.js):
//
//   export const STUDIO = { gobo: {
//     map: "/product/gobo.webp",     a grey picture that repeats, white where the shadow falls
//     toward: [0.5, -0.6, -0.6],     the way the light travels
//     size: 6,                       metres one picture covers
//     strength: 0.3,                 how dark its darkest shadow is (0 to 1)
//     sway: 0.01,                    how far it stirs, by the scene's clock (none under reduced
//                                    motion)
//     above: 0.4,                    the height it starts at, full a little over a metre higher:
//                                    the floor round the product stays clean
//   } }
//
// A negative strength throws light and not shade: the bright net the sun draws through water.
//
// and names where things stand on the set, so the set is a little darker under and close round
// them, as it is under anything that stands on something (four at most):
//
//   export const STUDIO = { contact: [{ at: [x, y, z], radius: 1.1, strength: 0.25 }] }
//
// `at` is the middle of the thing's foot, at the height of what it stands on.
//
// A tone's colour is the theme's: THEME.variants[variant][name] for the variant the leading
// product shows (`accent: true` in PRODUCTS, else the first), else THEME[name]. So every colour
// of the set is in theme.js, and a change of flavour cross-fades the set with the label.
const DROP = 0.62 // seconds a piece takes to fall in, or to sink away
const FALL = 2.6 // metres it falls
const named = (variant, name) => THEME.variants?.[variant]?.[name] || THEME[name] || "#d8dcda"

const PICTURES = new Map()
// Each picture once, however many pieces wear it. The first picture of the page waits for it.
function picture(url, colour) {
  if (!PICTURES.has(url)) {
    const release = holdAsset()
    const here = () => {
      stirShadows()
      release()
    }
    const texture = new THREE.TextureLoader().load(asset(url), here, undefined, () => {
      console.warn(`the set's picture ${url} was left out: it could not be loaded`)
      release()
    })
    texture.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace
    texture.anisotropy = 8
    PICTURES.set(url, texture)
  }
  return PICTURES.get(url)
}
const NONE = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
NONE.needsUpdate = true
const SET_VERTEX = "#include <begin_vertex>\n  vSetAt = (modelMatrix * vec4(transformed, 1.0)).xyz;"
const SET_HEAD = /* glsl */ `#include <common>
  uniform vec3 uToneA;
  uniform vec3 uToneB;
  uniform vec2 uMottle;
  uniform sampler2D uGobo;
  uniform vec4 uGoboLook;
  uniform vec3 uGoboU;
  uniform vec3 uGoboV;
  uniform float uSetTime;
  uniform float uSetBounce;
  uniform vec4 uContact[4];
  uniform float uContactBy[4];
  varying vec3 vSetAt;
  vec3 setOwn = vec3(0.0);
  float setHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float setNoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(setHash(i), setHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(setHash(i + vec3(0.0, 1.0, 0.0)), setHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
      mix(mix(setHash(i + vec3(0.0, 0.0, 1.0)), setHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(setHash(i + vec3(0.0, 1.0, 1.0)), setHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
  }`
const SET_TONE = /* glsl */ `#if defined( USE_COLOR )
  vec3 setTone = mix(uToneA, uToneB, clamp(vColor.g, 0.0, 1.0)) * vColor.r;
  #if SET_MOTTLE > 0
    float cloud = setNoise(vSetAt * uMottle.y);
    #if SET_MOTTLE > 1
      cloud = cloud * 0.62 + setNoise(vSetAt * uMottle.y * 2.9 + 11.0) * 0.38;
    #endif
    setTone *= 1.0 + uMottle.x * (cloud - 0.5) * 2.0;
  #endif
  #ifdef SET_GOBO
    vec2 goboAt = vec2(dot(vSetAt, uGoboU), dot(vSetAt, uGoboV)) / uGoboLook.y;
    goboAt += uGoboLook.z * vec2(sin(uSetTime * 0.31 + goboAt.y * 5.0), cos(uSetTime * 0.23 + goboAt.x * 4.0));
    float thrown = texture2D(uGobo, goboAt).r;
    // (Thrown light is two nets crossing, so a line of it brightens and dies along its length.)
    if (uGoboLook.x < 0.0) thrown *= 0.3 + 1.5 * texture2D(uGobo, goboAt * 0.71 + vec2(0.37, 0.13) - uGoboLook.z * 9.0 * vec2(sin(uSetTime * 0.17), cos(uSetTime * 0.13))).r;
    setTone *= 1.0 - uGoboLook.x * thrown * smoothstep(uGoboLook.w, uGoboLook.w + 1.3, vSetAt.y);
  #endif
  for (int i = 0; i < SET_FEET; i++) {
    vec4 foot = uContact[i];
    setTone *= 1.0 - uContactBy[i] * (1.0 - smoothstep(foot.w * 0.45, foot.w, distance(vSetAt.xz, foot.xz))) * (1.0 - smoothstep(0.02, 0.1, abs(vSetAt.y - foot.y)));
  }
  setOwn = setTone * setTone * uSetBounce;
  diffuseColor.rgb *= setTone;
  #endif`

export default function Set({ world, lite }) {
  const pieces = world.SET
  const made = useMemo(() => {
    if (!pieces?.length) return null
    const group = new THREE.Group()
    // The studio's cast shadow, the same for every piece that takes it: laid across the light's
    // own way, so it falls on floor and wall as one shadow.
    const gobo = world.STUDIO?.gobo
    const way = new THREE.Vector3(...(gobo?.toward || [0, -1, 0])).normalize()
    const across = new THREE.Vector3().crossVectors(way, Math.abs(way.y) > 0.95 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0)).normalize()
    const feet = (world.STUDIO?.contact || []).slice(0, 4)
    const cast = {
      uContact: { value: [0, 1, 2, 3].map((index) => new THREE.Vector4(...(feet[index]?.at || [0, 0, 0]), feet[index]?.radius || 1)) },
      uContactBy: { value: [0, 1, 2, 3].map((index) => (feet[index] ? feet[index].strength ?? 0.25 : 0)) },
      uGobo: { value: NONE },
      uGoboU: { value: across },
      uGoboV: { value: new THREE.Vector3().crossVectors(across, way) },
      uSetTime: { value: 0 },
      uSetBounce: { value: world.STUDIO?.bounce ?? 0.2 },
    }
    const goboLook = new THREE.Vector4(gobo ? gobo.strength ?? 0.3 : 0, gobo?.size || 6, gobo?.sway ?? 0.01, gobo?.above ?? 0.4)
    // Put where it stands; a piece of one flavour starts away, and is there once its flavour is.
    const stand = (mesh, item, { at = [0, 0, 0], variant, track, after = 0 }) => {
      mesh.position.fromArray(at)
      group.add(mesh)
      if (!variant && !track) return item
      mesh.visible = false
      return { ...item, mesh, at, variant, track, tracks: new WeakMap(), after, there: 0, waited: 0, first: true }
    }
    const items = pieces.map((piece) => {
      const [mottle = 0, patches = 0.45] = [piece.mottle || 0].flat()
      const uniforms = {
        uToneA: { value: new THREE.Color() }, uToneB: { value: new THREE.Color() }, ...cast,
        uMottle: { value: new THREE.Vector2(mottle, patches) },
        uGoboLook: { value: piece.gobo === false ? new THREE.Vector4(0, 1, 0, 0) : goboLook },
      }
      if (piece.glass || (!piece.finish && !piece.tones)) {
        const pictures = Object.fromEntries([["map", piece.map], ["bumpMap", lite ? null : piece.relief]].filter(([, url]) => url).map(([slot, url]) => [slot, picture(url, slot === "map")]))
        const material = piece.glass ? inRoom(createGlass({ ...piece.glass, lite })) : createMaterial("matte", { side: piece.twice ? THREE.DoubleSide : THREE.FrontSide, ...pictures, bumpScale: piece.raise ?? 1, alphaTest: piece.cut ? 0.5 : 0 })
        const mesh = new THREE.Mesh(whole(piece.geometry), material)
        mesh.castShadow = piece.shadow !== false && !piece.glass
        mesh.receiveShadow = !piece.glass
        return stand(mesh, { material, own: true }, piece)
      }
      if (piece.finish) {
        // A prop's colour is its first tone's.
        const refract = lite ? null : ({ color, clear, rough }) => createGlass({ color, rough, thick: 0.02, deep: clear ? 0.9 : 0.09 })
        const material = inRoom(makeFinish(piece.finish, { light: inWorld, refract }))
        const mesh = new THREE.Mesh(whole(piece.geometry), material)
        mesh.receiveShadow = !material.transparent
        mesh.castShadow = piece.shadow !== false && !material.transparent && !material.transmission
        // A finish that glows with its own colour (a drink) keeps doing so in the tone it is given.
        const glow = material.emissive?.getHex() ? material.emissive.r / Math.max(material.color.r, 1e-4) : 0
        return stand(mesh, { material, uniforms, a: piece.tones?.[0], b: piece.tones?.[0], prop: !material.transmission, glow }, piece)
      }
      const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: piece.rough ?? 0.92, metalness: 0 })
      // Each piece pays only for what it has: no clouding, no cast shadow and no feet cost
      // nothing, and the lite picture clouds in one pass, not two.
      const has = `#define SET_MOTTLE ${mottle > 0 ? (lite ? 1 : 2) : 0}\n#define SET_FEET ${feet.length}\n${gobo && piece.gobo !== false ? "#define SET_GOBO\n" : ""}`
      patch(material, `set:${has}`, (shader) => {
        Object.assign(shader.uniforms, uniforms)
        shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n  varying vec3 vSetAt;").replace("#include <begin_vertex>", SET_VERTEX)
        shader.fragmentShader = has + shader.fragmentShader.replace("#include <common>", SET_HEAD).replace("#include <color_fragment>", SET_TONE).replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  totalEmissiveRadiance += setOwn;")
      })
      inWorld(material)
      const mesh = new THREE.Mesh(whole(piece.geometry), material)
      mesh.receiveShadow = true
      mesh.castShadow = piece.shadow !== false
      const [a, b = a] = piece.tones
      return stand(mesh, { material, uniforms, a, b }, piece)
    })
    const leader = (world.PRODUCTS || []).find((product) => product.accent) || world.PRODUCTS?.[0]
    const painted = items.filter((item) => item.a && !item.own && !item.prop)
    return { group, items, walls: painted[0], floor: painted[painted.length - 1], cast, gobo: gobo?.map, leader: leader?.id, first: leader?.variant ?? leader?.variants?.[0]?.id }
    // A world's set is fixed: made once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => () => made?.items.forEach((item) => item.material.dispose()), [made])
  // The cast shadow's picture: until it is here there is no shadow, and the set is whole without it.
  useEffect(() => {
    if (!made?.gobo) return undefined
    let gone = false
    let loaded = null
    new THREE.TextureLoader().loadAsync(asset(made.gobo)).then((texture) => {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      loaded = texture
      if (gone) texture.dispose()
      else made.cast.uGobo.value = texture
    }, () => {})
    return () => {
      gone = true
      loaded?.dispose()
    }
  }, [made])

  const from = useMemo(() => new THREE.Color(), [])
  const to = useMemo(() => new THREE.Color(), [])
  useFrame((state, delta) => {
    if (!made) return
    made.cast.uSetTime.value = state.clock.elapsedTime
    const live = LIVE.get(made.leader) || {}
    const shown = live.variant ?? made.first
    const fade = live.next ? live.fade || 0 : 0
    const ride = getRide()
    const journey = ride.journey || HOME
    for (const item of made.items) {
      if (item.mesh) {
        let there = !item.variant || item.variant === (live.next ?? shown)
        if (item.track) {
          if (!item.tracks.has(journey)) item.tracks.set(journey, poseTrack(journey.poses?.[item.track] || [], { amount: 1 }))
          there = there && item.tracks.get(journey)(ride.t, {}).amount > 0.5
        }
        come(item, there, Math.min(delta, 0.05), ride.still)
      }
      if (item.own) continue
      for (const [name, uniform] of [[item.a, item.uniforms.uToneA], [item.b, item.uniforms.uToneB]]) {
        from.set(named(shown, name))
        if (fade > 0) from.lerp(to.set(named(live.next, name)), fade)
        uniform.value.copy(from)
      }
      if (item.prop && item.a) {
        item.material.color.copy(item.uniforms.uToneA.value)
        if (item.glow) item.material.emissive.copy(item.uniforms.uToneA.value).multiplyScalar(item.glow)
      }
    }
    if (made.walls) {
      // Lit as the wall and the floor are: by the sky, and by the lamp as squarely as it meets them. (A
      // little under half of it: the softboxes are to stay the brightest thing in the metal.)
      const { high, low, sun, sunColour } = BOUNCE
      const lit = (uniform, item, share, facing) => {
        uniform.value.set("#ffffff").lerp(item.uniforms.uToneA.value, share)
        for (const channel of ["r", "g", "b"]) uniform.value[channel] *= low.value[channel] + (sunColour.value[channel] * Math.max(0, facing) * 0.55) / Math.PI
      }
      lit(ROOM.uSkyLow, made.walls, 0.6, sun.value.z)
      lit(ROOM.uSkyHigh, made.walls, 0.45, sun.value.z)
      lit(ROOM.uSkyGround, made.floor, 0.65, sun.value.y)
      ROOM.uRoomFront.value.copy(high.value)
    }
  }, -3)

  return made ? <primitive object={made.group} /> : null
}

// A piece of one flavour, coming or going: it falls in as a thing let go does, gives a little as
// it lands, and leaves by sinking. The first is simply there.
function come(item, wanted, dt, still) {
  const { mesh, at } = item
  const aim = wanted ? 1 : 0
  if (item.first || still) {
    if (item.there === aim && !item.first) return
    item.there = aim
    item.first = false
  } else {
    if (item.there === aim) return void (item.waited = 0)
    item.waited += dt
    if (wanted && item.there === 0 && item.waited < 0.18 + item.after) return stirScene()
    item.there = THREE.MathUtils.clamp(item.there + ((wanted ? 1 : -1.6) * dt) / DROP, 0, 1)
  }
  const { there } = item
  mesh.visible = there > 0
  if (wanted) {
    // Down it goes (two thirds of the time), then up a hand's breadth and home.
    const fall = Math.min(1, there / 0.66)
    const give = there > 0.66 ? Math.sin(((there - 0.66) / 0.34) * Math.PI) * 0.05 : 0
    mesh.position.y = at[1] + FALL * (1 - fall * fall) + give
  } else {
    mesh.position.y = at[1] - (1 - there) ** 2 * 1.1
  }
  stirScene()
  stirShadows()
}
