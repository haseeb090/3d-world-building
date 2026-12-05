"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { asset } from "../asset"
import { createLook, resolveLook } from "../shared/look"
import { THEME } from "../theme"
import { makeFinish } from "./finish"
import { LIVE } from "./Products"
import { sharedStudio } from "./studio"

// The set round a product, in the colours of the flavour on show: a sweep washed in it, a floor
// in a deeper tone of it, a prop or two in the same family. The world lists the pieces in SET:
//
//   export const SET = [{
//     geometry,                      with vertex colours: red is its light and shade (1 the
//                                    tone as it is), green how far it goes from the first tone
//                                    to the second (0 to 1)
//     tones: ["wash", "floor"],      the two tones it runs between, by name; the second may be
//                                    left out (then it is the first)
//     shadow: true,                  whether it casts a shadow (it always takes them)
//     finish: "gloss",               a prop made of something: a glazed cup, a brass spoon, a
//                                    glass (a finish of finish.js, a name or { kind, ... }). It
//                                    reflects the studio as the product does, in its first
//                                    tone's colour, and needs no vertex colours
//     mottle: 0.07,                  a painted backdrop: its tone clouded a little, lighter and
//                                    deeper in soft patches (how much, 0 to about 0.15; or
//                                    [how much, patches a metre])
//     gobo: false,                   keeps the studio's cast shadow off this piece
//   }]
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
const named = (variant, name) => THEME.variants?.[variant]?.[name] || THEME[name] || "#d8dcda"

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
  uniform vec4 uContact[4];
  uniform float uContactBy[4];
  varying vec3 vSetAt;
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
    setTone *= 1.0 - uGoboLook.x * texture2D(uGobo, goboAt).r * smoothstep(uGoboLook.w, uGoboLook.w + 1.3, vSetAt.y);
  #endif
  for (int i = 0; i < SET_FEET; i++) {
    vec4 foot = uContact[i];
    setTone *= 1.0 - uContactBy[i] * (1.0 - smoothstep(foot.w * 0.45, foot.w, distance(vSetAt.xz, foot.xz))) * (1.0 - smoothstep(0.02, 0.1, abs(vSetAt.y - foot.y)));
  }
  diffuseColor.rgb *= setTone;
  #endif`

export default function Set({ world, lite }) {
  const pieces = world.SET
  const { gl } = useThree()
  const made = useMemo(() => {
    if (!pieces?.length) return null
    const group = new THREE.Group()
    const look = resolveLook(createLook(), "journey", 1)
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
    }
    const goboLook = new THREE.Vector4(gobo ? gobo.strength ?? 0.3 : 0, gobo?.size || 6, gobo?.sway ?? 0.01, gobo?.above ?? 0.4)
    const items = pieces.map((piece) => {
      const [mottle = 0, patches = 0.45] = [piece.mottle || 0].flat()
      const uniforms = {
        uToneA: { value: new THREE.Color() }, uToneB: { value: new THREE.Color() }, ...cast,
        uMottle: { value: new THREE.Vector2(mottle, patches) },
        uGoboLook: { value: piece.gobo === false ? new THREE.Vector4(0, 1, 0, 0) : goboLook },
      }
      if (piece.finish) {
        // A prop of the studio's own light: its colour is its first tone's.
        const material = makeFinish(piece.finish, { envMap: sharedStudio(gl, { key: look.key, sky: look.skyHorizon, bounce: look.bounce }), envTurn: world.STUDIO?.turn || 0, lite })
        const mesh = new THREE.Mesh(piece.geometry, material)
        mesh.receiveShadow = !material.transparent
        mesh.castShadow = piece.shadow !== false && !material.transparent
        group.add(mesh)
        // A finish that glows with its own colour (a drink) keeps doing so in the tone it is given.
        const glow = material.emissive?.getHex() ? material.emissive.r / Math.max(material.color.r, 1e-4) : 0
        return { material, uniforms, a: piece.tones?.[0], b: piece.tones?.[0], prop: true, glow }
      }
      const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 })
      // Each piece pays only for what it has: no clouding, no cast shadow and no feet cost
      // nothing, and the lite picture clouds in one pass, not two.
      const has = `#define SET_MOTTLE ${mottle > 0 ? (lite ? 1 : 2) : 0}\n#define SET_FEET ${feet.length}\n${gobo && piece.gobo !== false ? "#define SET_GOBO\n" : ""}`
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms)
        shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n  varying vec3 vSetAt;").replace("#include <begin_vertex>", SET_VERTEX)
        shader.fragmentShader = has + shader.fragmentShader.replace("#include <common>", SET_HEAD).replace("#include <color_fragment>", SET_TONE)
      }
      material.customProgramCacheKey = () => "journey-set-cast:" + has
      const mesh = new THREE.Mesh(piece.geometry, material)
      mesh.receiveShadow = true
      mesh.castShadow = piece.shadow !== false
      group.add(mesh)
      const [a, b = a] = piece.tones
      return { material, uniforms, a, b }
    })
    const leader = (world.PRODUCTS || []).find((product) => product.accent) || world.PRODUCTS?.[0]
    return { group, items, cast, gobo: gobo?.map, leader: leader?.id, first: leader?.variant ?? leader?.variants?.[0]?.id }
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
  useFrame((state) => {
    if (!made) return
    made.cast.uSetTime.value = state.clock.elapsedTime
    const live = LIVE.get(made.leader) || {}
    const shown = live.variant ?? made.first
    const fade = live.next ? live.fade || 0 : 0
    for (const item of made.items) {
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
  }, -3)

  return made ? <primitive object={made.group} /> : null
}
