"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { asset } from "../asset"
import { HOME } from "../journeys/home"
import { getRide, holdAsset } from "../store"
import { checkSprites, spriteCells, SPRITE_MOVES } from "./goods"
import { HAND_GLSL, handUniforms } from "./hand"
import { poseTrack } from "./pose"
import { LIVE } from "./Products"

// Cut-outs set round a thing: the slices, leaves and berries of a flavour, the beans of a
// coffee, the sparks of a launch. The world lists them in SPRITES, each a set of one picture
// sheet (an atlas: several cut-outs on one transparent picture, as the workshop's sprites.cjs
// packs them):
//
//   export const SPRITES = [{
//     id: "citrus-bits",             the name a journey's `poses` uses, unless `track` names another
//     atlas: "/product/bits.webp",   the picture, and where each cut-out lies on it:
//     grid: [3, 2],                  columns and rows, or cells: [[x, y, w, h], ...] (fractions from
//                                    the top left), or sheet: the packing tool's JSON
//     use: [0, 1],                   which cells this set draws (all of them if left out); a grid's
//                                    cells are numbered row by row from the top left (3 x 2: 0 1 2
//                                    along the top, 3 4 5 below)
//     count: 14,                     how many (half of them in lite)
//     move: "orbit",                 orbit round the thing, float about it, burst out from it,
//                                    fall past it, rise out of it (from the foot of `rise`,
//                                    fanning out to `radius` at its top: a box's top, a cup),
//                                    or whirl round it: a funnel that turns, the inner ones
//                                    faster, each climbing from the foot of `rise` to its top
//     around: "can",                 the product they go round, or at: [x, y, z]
//     radius: 1.1, rise: [0.1, 0.9], how far out (metres) and between which heights: fractions
//                                    of the product's height (around), or metres (at)
//     size: 0.26,                    how wide each is, in metres of the world
//     speed: 1, spin: 0.6,           how fast they go round and turn in their own plane
//     upright: true,                 kept upright with a slight sway, no turn of its own: steam,
//                                    smoke, a flame
//     shy: 0.12,                     they keep clear of the pointer, and a click scatters them
//                                    and they come back: how far from the line of sight under
//                                    the pointer for each metre they are away (world/hand.js)
//     variant: "citrus",             shown only while the product shows that picture (with `at`,
//                                    the product that has that variant)
//     track: "bits",                 several sets may share one track of `amount`
//     amount: 0,                     how many show where no journey says (0 to 1)
//   }]
//
// A journey brings them in with `poses: { bits: [[t, { amount: 1 }], ...] }`: as the amount
// rises they arrive one by one, and leave the same way. They thin out where the page's copy is
// (the column on a wide screen, the docked sheet on a phone). Every set of one atlas is one draw call,
// moved on the GPU by the scene's clock; the CPU sets a handful of numbers a set. Reduced
// motion holds the clock, so they stand where they are and still show.

const MOST = 12 // sets one atlas can carry

const VERTEX = /* glsl */ `
  attribute vec4 aCell;
  attribute vec4 aSeed;
  attribute float aSet;
  uniform vec4 uCentre[${MOST}];
  uniform vec4 uShape[${MOST}];
  uniform vec4 uLook[${MOST}];
  uniform float uShy[${MOST}];
  uniform float uTime;
  uniform float uAspect;
  uniform vec2 uKeep;
  varying vec2 vUv;
  varying float vShow;
  ${HAND_GLSL}
  void main() {
    int i = int(aSet + 0.5);
    vec4 centre = uCentre[i];
    vec4 shape = uShape[i];
    vec4 look = uLook[i];
    float amount = centre.w;
    // Each arrives in its own time as the amount rises.
    float show = smoothstep(aSeed.w * 0.6, aSeed.w * 0.6 + 0.3, amount);
    float t = uTime * look.y;
    float phase = aSeed.x * 6.2831853;
    float high = mix(shape.z, shape.w, aSeed.y);
    vec3 p;
    if (shape.x < 0.5) {
      float a = phase + t * (0.42 + 0.4 * aSeed.z);
      float r = shape.y * (0.8 + 0.4 * aSeed.z) * mix(0.6, 1.0, show);
      p = vec3(sin(a) * r, high + 0.05 * shape.y * sin(t * 1.3 + phase), cos(a) * r);
    } else if (shape.x < 1.5) {
      p = vec3((aSeed.x - 0.5) * 2.0 * shape.y, high, (aSeed.z - 0.5) * 2.0 * shape.y);
      p += 0.07 * shape.y * vec3(sin(t * 0.7 + phase), sin(t * 0.9 + phase * 2.0), cos(t * 0.6 + phase));
    } else if (shape.x < 2.5) {
      vec3 way = normalize(vec3(cos(phase), (aSeed.y - 0.45) * 1.4, sin(phase)));
      float spread = 1.0 - pow(max(0.0, 1.0 - amount), 3.0);
      p = way * shape.y * (0.4 + 0.6 * aSeed.z) * spread + vec3(0.0, mix(shape.z, shape.w, 0.5), 0.0);
      p += 0.04 * shape.y * vec3(sin(t + phase), cos(t * 0.8 + phase), 0.0);
    } else if (shape.x < 3.5) {
      float span = max(shape.w - shape.z, 0.001);
      float y = shape.w - mod(t * (0.3 + 0.35 * aSeed.z) * span * 0.25 + aSeed.y * span, span);
      float a = phase;
      p = vec3(sin(a) * shape.y * (0.5 + 0.5 * aSeed.z), y, cos(a) * shape.y * (0.5 + 0.5 * aSeed.z));
      show *= smoothstep(shape.z, shape.z + span * 0.12, y) * (1.0 - smoothstep(shape.w - span * 0.12, shape.w, y));
    } else if (shape.x < 4.5) {
      // Rising out of the thing's top: from its middle, fanning out as they climb, and gone at
      // the top of the climb to start again from inside it.
      float up = mod(t * (0.3 + 0.35 * aSeed.z) * 0.25 + aSeed.y, 1.0);
      float r = shape.y * (0.06 + 0.94 * pow(up, 0.75)) * (0.55 + 0.45 * aSeed.z);
      p = vec3(sin(phase) * r, mix(shape.z, shape.w, up), cos(phase) * r);
      show *= smoothstep(0.0, 0.1, up) * (1.0 - smoothstep(0.8, 1.0, up));
    } else {
      // A whirl round the thing: each on a ring of its own, the inner rings faster, climbing as
      // it goes round and its ring widening, and gone at the top to start again at the foot.
      float up = mod(t * (0.1 + 0.08 * aSeed.z) + aSeed.y, 1.0);
      float ring = 0.34 + 0.66 * sqrt(aSeed.z);
      float a = phase + t * 0.8 / pow(ring, 0.8);
      float r = shape.y * ring * mix(0.5, 1.0, up);
      p = vec3(sin(a) * r, mix(shape.z, shape.w, up), cos(a) * r);
      show *= smoothstep(0.0, 0.12, up) * (1.0 - smoothstep(0.82, 1.0, up));
    }
    // What is shy of the hand parts round the pointer and scatters from a click.
    vec3 place = centre.xyz + p;
    place += handPush(place, uShy[i], aSeed.z);
    vec4 view = viewMatrix * vec4(place, 1.0);
    // They thin out over the copy: none over the column it scrolls in on a wide screen (left of
    // uKeep.x), none over the foot of a phone's screen where its sheet stands (below uKeep.y).
    vec4 clip = projectionMatrix * view;
    vec2 seen = clip.xy / max(clip.w, 0.0001);
    show *= smoothstep(uKeep.x - 0.02, uKeep.x + 0.22, seen.x) * smoothstep(uKeep.y - 0.02, uKeep.y + 0.18, seen.y);
    float size = look.x * (0.78 + 0.44 * aSeed.z) * show;
    float wide = sqrt(max(aCell.z / aCell.w * uAspect, 0.01));
    vec2 corner = position.xy * vec2(wide, 1.0 / wide) * size;
    float turn = look.w > 0.5 ? 0.1 * sin(uTime * 0.5 + phase) : phase + uTime * look.z * (aSeed.y - 0.5) * 2.0;
    view.xy += mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * corner;
    gl_Position = projectionMatrix * view;
    vUv = vec2(aCell.x + (position.x + 0.5) * aCell.z, 1.0 - (aCell.y + (0.5 - position.y) * aCell.w));
    vShow = show;
  }
`

const FRAGMENT = /* glsl */ `
  uniform sampler2D uAtlas;
  uniform float uLit;
  varying vec2 vUv;
  varying float vShow;
  void main() {
    vec4 colour = texture2D(uAtlas, vUv);
    colour.a *= vShow;
    if (colour.a < 0.02) discard;
    gl_FragColor = vec4(colour.rgb * uLit, colour.a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const BLANK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1)
BLANK.needsUpdate = true

// The same cut-outs every time a page loads, so two pictures of one moment can be compared.
function seeded(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// One draw call: every set that shares the atlas.
function build(atlas, sets) {
  const random = seeded(4271 + atlas.length * 31)
  const round = []
  sets.forEach((set, index) => {
    const cells = spriteCells(set)
    const use = set.use || cells.map((_, at) => at)
    for (let k = 0; k < set.count; k++) round.push({ k, index, cell: cells[use[k % use.length]] })
  })
  // Every other one of each set first, so the lighter picture can draw half of each.
  round.sort((a, b) => (a.k % 2) - (b.k % 2) || a.index - b.index || a.k - b.k)
  const count = round.length
  const cell = new Float32Array(count * 4)
  const seed = new Float32Array(count * 4)
  const which = new Float32Array(count)
  round.forEach((sprite, at) => {
    cell.set(sprite.cell, at * 4)
    seed.set([random(), random(), random(), (sprite.k + random() * 0.5) / Math.max(1, sets[sprite.index].count)], at * 4)
    which[at] = sprite.index
  })
  const geometry = new THREE.InstancedBufferGeometry()
  const quad = new THREE.PlaneGeometry(1, 1)
  geometry.index = quad.index
  geometry.setAttribute("position", quad.attributes.position)
  geometry.setAttribute("aCell", new THREE.InstancedBufferAttribute(cell, 4))
  geometry.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 4))
  geometry.setAttribute("aSet", new THREE.InstancedBufferAttribute(which, 1))
  geometry.instanceCount = count
  const v4 = () => Array.from({ length: MOST }, () => new THREE.Vector4())
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { ...handUniforms(), uShy: { value: Array.from({ length: MOST }, (_, index) => sets[index]?.shy || 0) }, uCentre: { value: v4() }, uShape: { value: v4() }, uLook: { value: v4() }, uTime: { value: 0 }, uAspect: { value: 1 }, uKeep: { value: new THREE.Vector2(-2, -2) }, uAtlas: { value: BLANK }, uLit: { value: 1 } },
    transparent: true,
    depthWrite: false,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  const half = round.filter((sprite) => sprite.k % 2 === 0).length
  return { atlas, sets, mesh, material, geometry, count, half, tracks: new WeakMap(), shown: sets.map(() => 0), pose: sets.map(() => ({})) }
}

async function loadAtlas(url, px) {
  let texture
  if (/\.svg($|\?)/i.test(url)) {
    const image = new Image()
    image.src = asset(url)
    await image.decode()
    const canvas = document.createElement("canvas")
    canvas.width = px
    canvas.height = Math.round((px * (image.naturalHeight || 1)) / (image.naturalWidth || 1))
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height)
    texture = new THREE.CanvasTexture(canvas)
  } else {
    texture = await new THREE.TextureLoader().loadAsync(asset(url))
  }
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

const at = new THREE.Vector3()

export default function Sprites({ world, look, lite }) {
  const list = world.SPRITES
  const { gl } = useThree()
  const made = useMemo(() => {
    if (!list?.length) return null
    const wrong = checkSprites(list, world.PRODUCTS || [])
    if (wrong.length) {
      console.warn(`SPRITES left out: ${wrong.join("; ")}`)
      return null
    }
    const atlases = [...new Set(list.map((set) => set.atlas))]
    const draws = atlases.map((atlas) => build(atlas, list.filter((set) => set.atlas === atlas)))
    for (const draw of draws) draw.owners = draw.sets.map((set) => set.around || (world.PRODUCTS || []).find((product) => (product.variants || []).some((variant) => variant.id === set.variant))?.id)
    const group = new THREE.Group()
    draws.forEach((draw) => group.add(draw.mesh))
    return { draws, group }
    // A world's cut-outs are fixed: made once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!made) return
    let live = true
    const px = Math.min(lite ? 1024 : 2048, gl.capabilities.maxTextureSize)
    for (const draw of made.draws) {
      const release = holdAsset()
      loadAtlas(draw.atlas, px)
        .then((texture) => {
          if (!live) return texture.dispose()
          draw.material.uniforms.uAtlas.value = texture
          draw.material.uniforms.uAspect.value = texture.image.width / texture.image.height
        })
        .catch((error) => console.warn(`sprite atlas ${draw.atlas} was left out: ${error?.message || error}`))
        .finally(release)
    }
    return () => {
      live = false
      for (const draw of made.draws) {
        draw.geometry.dispose()
        draw.material.uniforms.uAtlas.value.dispose?.()
        draw.material.dispose()
      }
    }
  }, [made, gl, lite])

  useFrame((state, delta) => {
    if (!made) return
    const ride = getRide()
    const journey = ride.journey || HOME
    if (journey.film) return
    const dt = Math.min(delta, 0.1)
    const from = look.current
    const lit = THREE.MathUtils.clamp(from.light * 0.38 + from.ambient * 0.5, 0.45, 1.15)
    // Where the copy is, in the screen's -1 to 1: the column's right edge on a wide screen, the top
    // of the docked sheet on a phone (about the lower half; the page does not say exactly).
    const { width, height } = state.size
    const keepX = ride.clear[1] > 0 && width >= height ? (ride.clear[1] / width) * 2 - 1 : -2
    const keepY = width < height ? -0.1 : -2
    for (const draw of made.draws) {
      const uniforms = draw.material.uniforms
      uniforms.uKeep.value.set(keepX, keepY)
      uniforms.uTime.value = state.clock.elapsedTime
      uniforms.uLit.value = lit
      draw.sets.forEach((set, index) => {
        const name = set.track || set.id
        let track = draw.tracks.get(journey)?.[index]
        if (!track) {
          const tracks = draw.tracks.get(journey) || []
          track = tracks[index] = poseTrack(journey.poses?.[name] || [], { amount: set.amount ?? 0 })
          draw.tracks.set(journey, tracks)
        }
        let amount = track(ride.t, draw.pose[index]).amount
        const product = set.around ? LIVE.get(set.around) : null
        // A set placed `at` a point shows with the variant of whichever product has it.
        const owner = product || (set.variant ? LIVE.get(draw.owners[index]) : null)
        // A flavour's cut-outs come with its picture and go with it, a little slower than it.
        if (set.variant) {
          const wanted = owner && (owner.next ? owner.fade > 0.5 ? owner.next : owner.variant : owner.variant) === set.variant ? 1 : 0
          draw.shown[index] = ride.still ? wanted : draw.shown[index] + (wanted - draw.shown[index]) * (1 - Math.exp(-dt * 4))
          amount *= draw.shown[index]
        }
        const height = product?.height || 1
        if (product) at.copy(product.foot)
        else at.fromArray(set.at)
        const rise = set.rise || (set.around ? [0.15, 0.9] : [0, 1])
        const scaleRise = set.around ? height : 1
        uniforms.uCentre.value[index].set(at.x, at.y, at.z, amount)
        uniforms.uShape.value[index].set(SPRITE_MOVES.indexOf(set.move), set.radius ?? height * 0.9, rise[0] * scaleRise, rise[1] * scaleRise)
        uniforms.uLook.value[index].set(set.size, set.speed ?? 1, set.spin ?? 0.5, set.upright ? 1 : 0)
      })
      // Never hidden: a material first drawn mid-ride is compiled then, and the page waits.
      draw.geometry.instanceCount = lite || ride.light ? draw.half : draw.count
    }
  }, -3)

  return made ? <primitive object={made.group} /> : null
}
