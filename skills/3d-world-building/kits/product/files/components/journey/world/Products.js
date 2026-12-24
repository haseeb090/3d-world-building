"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { asset } from "../asset"
import { HOME } from "../journeys/home"
import { showVariant } from "../product/accent"
import { besideVariant, choiceOf } from "../product/choice"
import { layFlat } from "../product/wrap"
import { atRest, springStep } from "../spring"
import { getRide, holdAsset, hushClick, stirScene, stirShadows, turnShadows } from "../store"
import { coldPatch, creasePatch, inRoom, labelPatch, lensHole, makeFinish, patch, pressedPatch, reliefMap } from "./finish"
import { labelGeometry, makeForm } from "./forms"
import { boxFlaps, fitLabel, frontTurn, glassOf, unionFit, wallOf } from "./shapes"
import { checkProducts } from "./goods"
import { applyPose, poseTrack } from "./pose"
import { createGlass, inWorld } from "./style"
import { whole } from "./surfaces"

// The product kit's scene part: the world's PRODUCTS, each a real thing on the stage, built from
// a form (forms.js) and the owner's flat artwork, in the world's own light and its PANELS (studio.js):
//
//   export const PRODUCTS = [{
//     id: "can",                     the name a journey's `poses` uses
//     form: "can",                   or { profile, band } of the owner's own (forms.js)
//     label: "/product/label.png",   the flat picture; a box may take one a face { front, back, ... }
//     wrap: [207, 100],              a turned form's label at print size (mm), from the printer's
//                                    drawing; without it the picture's own shape decides how it
//                                    lies (shapes.js fitLabel: all the way round, or a front label)
//     ground: "#f3efe6",             a flat form's ground round a picture not of its face's shape
//                                    (else the picture's edge colour); never stretched (wrap.js layFlat)
//     liquid: "#e9c46a",             what a bottle or jar holds, seen through its glass
//     variants: [{ id: "citrus", label }, ...],   other pictures it can change to (all load at once)
//     at: [x, y, z], turn: 0,        where it stands, the middle of its foot, and its turn
//     front: 0.5,                    the fraction across a turned form's label that faces the
//                                    camera at turn 0 (0.5 its middle); a positive turn brings
//                                    the part left of it round to the front (shapes.js frontTurn)
//     height: 1.15,                  how tall it stands, in metres of the world
//     finish: "brushed",             or { body, label, lid, cap, ... } (finish.js)
//     cold: true,                    beaded with drops, a drink from the fridge (turned forms)
//     drag: true,                    the visitor may turn it with the pointer or a sideways swipe
//     knock: true,                   a click or a tap on it knocks it: it hops, rocks away from
//                                    where it was struck and settles, on springs
//     under: "/product/inside.png",  a second picture under the label, the same shape as it,
//                                    seen through a round lens that follows the pointer over
//                                    the product: what is inside, the drawing under the print
//                                    (one picture: not for a box given a picture a face)
//     lens: 0.2,                     the lens's radius, as a part of the product's height
//     accent: true,                  the page's accent follows its variant (product/accent.js)
//     shadow: true,                  a soft shadow under it (or how dark, 0 to 1)
//     beside: ["can", 0],            one of a range standing by the lead product `can`: it shows
//                                    the first (0) or second (1) of the pictures the lead is not
//                                    showing, and is left out of the picture drawn with no WebGL
//     layers: ["/product/a.png"],    pictures over its screen or face, parted in depth by `apart`
//     maps: { roughness, metalness, normal },   the label's foil and embossing, as
//                                    scripts/finish.cjs writes them (label.roughness.png ...)
//     open: 1, ...                   any pose name, as its pose where no journey moves it
//   }]
//
// A journey moves each one by its id: `poses: { can: [[t, pose], ...] }` (world/pose.js), with
//   at, turn, scale   where it stands, its turn (radians, never wrapped) and a size against `height`
//   open              0 to 1: a lid, a cap, a tab, a laptop's screen
//   apart             0 to 1: each part goes its own way (forms.js `away`)
//   peel              0 to 1: the label unwinds from the seam and stands flat beside it; a box
//                     unfolds into its net
//   flip              radians end over end, about its own middle and the line across the view:
//                     Math.PI stands it on its head, its top coming toward the visitor first
//                     (a turn is about its foot and its upright; this is the tumble)
//   tilt              radians at most: it leans toward the pointer, turning its face to it and
//                     rocking on its foot, on a spring (a mouse only; none under reduced motion)
//   variant           which picture shows: changed by a short cross-fade, best set where a spin
//                     is fastest (pose.js changes it at the middle of a move)
//   drag              0 or 1: where on the ride the visitor may turn it (with `drag: true`)
//   pick              0 or 1: where on the ride the visitor's own choice of picture is the one
//                     shown (the page offers it with product/Variants.js)
//   rock              radians each way: a slow turn to and fro by the clock while the page is
//                     there, so light runs over foil and varnish (none under reduced motion)
//   spin              radians a second, on average: a slow turn of its own by the clock while the
//                     page is there, lingering on the view the pose gives and quick past the back
//                     (none under reduced motion); once a pose no longer asks for it, it comes
//                     home to the nearest whole turn, as a drag does
//
// Reduced motion: the scene shows each beat's midpoint, so the pose there; a drag turns it with
// no coasting, and a change of picture is a cut. Lite: glass that does not bend, and fewer drops.
// With no graphics card the shadow under it is a little darker, standing in for those not drawn.

// What each product is doing now, for the cut-outs (Sprites.js) and anyone else in the scene.
export const LIVE = new Map()

const BLANK = (() => {
  const texture = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  texture.needsUpdate = true
  return texture
})()

// A soft round shadow, drawn once on a canvas: what a thing stood on a floor leaves round its foot.
let blob = null
function shadowTexture() {
  if (blob || typeof document === "undefined") return blob
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 128
  const context = canvas.getContext("2d")
  const fall = context.createRadialGradient(64, 64, 0, 64, 64, 64)
  fall.addColorStop(0, "rgba(0,0,0,1)")
  fall.addColorStop(0.42, "rgba(0,0,0,0.62)")
  fall.addColorStop(1, "rgba(0,0,0,0)")
  context.fillStyle = fall
  context.fillRect(0, 0, 128, 128)
  blob = new THREE.CanvasTexture(canvas)
  return blob
}

// A picture as a texture. An SVG is drawn to a canvas `px` wide first, so it stays sharp.
async function loadPicture(url, px) {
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
    // A picture much larger than the screen can show is drawn down to size, for the memory it saves.
    const image = texture.image
    if (image?.width > px * 2) {
      const canvas = document.createElement("canvas")
      canvas.width = px * 2
      canvas.height = Math.round((px * 2 * image.height) / image.width)
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height)
      texture.dispose()
      texture = new THREE.CanvasTexture(canvas)
    }
  }
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

// A stand-in for a map still loading, so the material is compiled as it will be drawn: white
// leaves roughness and metalness as they are, and this blue is a flat surface.
const flat = (r, g, b) => {
  const texture = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1)
  texture.needsUpdate = true
  return texture
}
const MAP_SLOTS = { roughness: "roughnessMap", metalness: "metalnessMap", normal: "normalMap" }

const pictureOf = (product, id) => (product.variants?.find((variant) => variant.id === id) || product.variants?.[0] || product)?.label ?? product.label
const AXIS = new THREE.Vector3()
const PIVOT = new THREE.Vector3()
const UP = new THREE.Vector3(0, 1, 0)
const RIGHT = new THREE.Vector3()
const BACK = new THREE.Vector3()
const SEEN = new THREE.Vector3()
const LEAN = new THREE.Quaternion()
const TURN = new THREE.Quaternion()
const BUFFER = new THREE.Vector2()
const PEEK = 2.6 // seconds a tapped lens stays open

// Which of `items` lies under a point of the window (CSS px), as the camera sees them now.
function hit(items, x, y, camera) {
  for (const item of items) {
    const height = item.product.height * (typeof item.pose.scale === "number" ? item.pose.scale : 1)
    item.root.getWorldPosition(SEEN)
    SEEN.y += height / 2
    const distance = SEEN.distanceTo(camera.position)
    SEEN.project(camera)
    const size = window.innerHeight / 2 / Math.tan((camera.fov * Math.PI) / 360) / Math.max(distance, 0.01)
    const across = (Math.max(item.shape.size[0], item.shape.size[2]) / item.shape.size[1]) * height * 0.5 * size + 24
    const tall = height * 0.5 * size + 24
    const px = (SEEN.x * 0.5 + 0.5) * window.innerWidth
    const py = (0.5 - SEEN.y * 0.5) * window.innerHeight
    if (SEEN.z < 1 && Math.abs(x - px) < across && Math.abs(y - py) < tall) return item
  }
  return null
}

// Everything one product is drawn with, made once.
function build(product, { lite, shadows, room }) {
  const { shape, parts } = makeForm(product.form, product)
  const scale = product.height / shape.size[1]
  const root = new THREE.Group()
  const inner = new THREE.Group()
  inner.scale.setScalar(scale)
  root.add(inner)
  // Glass as thick as a bottle's, in the form's own millimetres; its colour deepens over the world's metres.
  const refract = ({ color, clear, rough }) => createGlass({ color, rough, thick: 4, deep: scale * (clear ? 90 : 14), lite, vertexColors: false })
  const finishes = typeof product.finish === "string" || product.finish?.kind ? { body: product.finish } : product.finish || {}
  const uniforms = {
    uPeel: { value: 0 },
    uWrap: { value: new THREE.Vector4(1, 0, 1, 14) },
    uArc: { value: 1 },
    uMapNext: { value: BLANK },
    uFade: { value: 0 },
    // How the picture on show and the next one lie on a turned form: arc, foot and top of the
    // band (mm), each its own (shapes.js fitLabel), within the label's geometry (uWrap, uArc).
    uFitNow: { value: new THREE.Vector4(1, 0, 1, 0) },
    uFitNext: { value: new THREE.Vector4(1, 0, 1, 0) },
    uBack: { value: new THREE.Color("#f1efe8") },
    uCold: { value: new THREE.Vector4(shape.size[0] / 2, product.cold ? 1 : 0, 0, (shape.band || [0, shape.size[1]])[1]) },
    uDrops: { value: lite ? 0.5 : 1 },
    // The picture under the label, and the lens it is seen through: where its middle is in the
    // picture drawn (px from the bottom left), its radius, and how far it has opened.
    uUnder: { value: BLANK },
    uLens: { value: new THREE.Vector4(0, 0, 1, 0) },
  }
  const item = { product, shape, scale, root, inner, parts: [], faces: new Map(), labels: [], layers: [], uniforms, pose: {}, tracks: new WeakMap(), textures: new Map(), fits: new Map(), shown: null, next: null, fade: 1, spin: { offset: 0, speed: 0 } }
  const rest = { at: product.at, turn: product.turn ?? 0, scale: 1, open: product.open ?? 0, apart: product.apart ?? 0, peel: product.peel ?? 0, flip: product.flip ?? 0, tilt: product.tilt ?? 0, variant: product.variant ?? product.variants?.[0]?.id, drag: product.drag ? 1 : 0 }
  item.rest = rest
  item.foot = new THREE.Vector3() // where it stands by its pose, before a flip or a knock moves it
  // What the visitor's hand has done to it, each a spring (spring.js): turned and tipped toward
  // the pointer, rocked and lifted by a knock, and how far its lens has opened.
  const still = () => ({ x: 0, v: 0 })
  item.hand = { yaw: still(), pitch: still(), roll: still(), hop: still(), lens: still() }
  for (const part of parts) {
    let spec = finishes[part.name] || finishes[part.role] || part.finish
    // A drink or a preserve: its own colour, as seen through the glass (shapes.js glassOf).
    if (part.role === "liquid" && !finishes.liquid) spec = { kind: "liquid", color: glassOf(product, shape)?.seen || product.liquid || shape.holds }
    const label = part.role === "label" || part.role === "screen"
    const maps = {}
    if (label && product.maps) for (const name of Object.keys(MAP_SLOTS)) if (product.maps[name]) maps[name] = name === "normal" ? flat(128, 128, 255) : flat(255, 255, 255)
    // (A printed face reads up to fourteen pictures as it is, and stands up: the floor's mirror is not for it.)
    const material = makeFinish(spec, { light: label ? (made) => inWorld(made, { mirror: false }) : inWorld, refract, maps })
    if (material.isMeshPhysicalMaterial && !material.transparent) material.side = THREE.DoubleSide
    if (part.relief) {
      material.normalMap = reliefMap(part.relief, lite ? 256 : 512)
      patch(material, "pressed", pressedPatch)
    }
    if (room && !label) inRoom(material)
    if (product.cold && shape.kind === "turned" && ["body", "label"].includes(part.role)) patch(material, part.wrap ? "cold-peel" : "cold", coldPatch(uniforms, { peel: Boolean(part.wrap) }))
    if (label) {
      material.map = BLANK
      material.transparent = true
      // A carton's panel: its board rounds over at each fold and cut edge.
      if (part.geometry.attributes.aEdge) patch(material, "crease", creasePatch())
      if (part.wrap) {
        uniforms.uWrap.value.set(part.wrap.radius, part.wrap.band[0], part.wrap.band[1], 14)
        uniforms.uArc.value = part.wrap.arc
        uniforms.uCold.value.w = part.wrap.band[1]
        item.fit = part.wrap.fit
        for (const fit of [uniforms.uFitNow, uniforms.uFitNext]) fit.value.set(part.wrap.arc, part.wrap.band[0], part.wrap.band[1], 0)
        patch(material, "label", labelPatch(uniforms))
      } else {
        patch(material, "picture", labelPatch(uniforms, { peel: false }))
      }
    }
    const mesh = new THREE.Mesh(whole(part.geometry), material)
    mesh.castShadow = product.shadow !== false && !label && !material.transparent && !material.transmission
    mesh.receiveShadow = true
    mesh.renderOrder = label ? 1 : 0
    // part -> its way apart -> its hinge -> the mesh, so each can be moved without the others.
    const away = new THREE.Group()
    const hinge = new THREE.Group()
    away.add(hinge)
    hinge.add(mesh)
    const entry = { part, mesh, away, hinge, material }
    if (part.open?.pivot) {
      hinge.position.fromArray(part.open.pivot)
      mesh.position.fromArray(part.open.pivot).negate()
    }
    if (part.face) {
      if (!item.faces.has(part.face)) {
        const group = new THREE.Group()
        group.position.fromArray(part.hinge.at)
        item.faces.set(part.face, { group, hinge: part.hinge, parent: part.parent, open: part.open })
      }
      item.faces.get(part.face).group.add(away)
    } else inner.add(away)
    if (label) item.labels.push(entry)
    item.parts.push(entry)
  }
  // A box's faces hang each on its parent's edge.
  for (const [, face] of item.faces) (face.parent ? item.faces.get(face.parent).group : inner).add(face.group)
  // Pictures set over the screen or a face, parted in depth by `apart`.
  const over = item.labels.find((entry) => entry.part.facing)
  for (const [index] of (product.layers || []).entries()) {
    const material = new THREE.MeshBasicMaterial({ map: BLANK, transparent: true, depthWrite: false })
    if (product.under) patch(material, "lens-hole", lensHole(uniforms))
    const mesh = new THREE.Mesh(over.part.geometry, material)
    mesh.renderOrder = 2 + index
    over.hinge.add(mesh)
    item.layers.push({ mesh, material, index, facing: new THREE.Vector3().fromArray(over.part.facing) })
  }
  // The soft shadow under its foot, on whatever it stands on.
  if (product.shadow !== false) {
    const dark = typeof product.shadow === "number" ? product.shadow : shadows ? 0.62 : 0.8
    const material = new THREE.MeshBasicMaterial({ map: shadowTexture(), color: "#000000", transparent: true, depthWrite: false, opacity: dark, toneMapped: false })
    const footprint = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material)
    const wide = shape.size[0] * scale * 1.9
    const deep = Math.max(shape.size[2], shape.size[0] * 0.35) * scale * 1.9
    footprint.scale.set(wide, 1, deep)
    footprint.renderOrder = -1
    item.shadow = { mesh: footprint, dark, floor: product.at[1] + 0.002, wide, deep }
    // Where no shadows are worked out a longer, fainter one laid away from the studio's key light
    // stands in for the one the thing would cast.
    if (!shadows) {
      const away = new THREE.Vector3(0.8, 0, -0.6)
      const cast = new THREE.Mesh(footprint.geometry, new THREE.MeshBasicMaterial({ map: shadowTexture(), color: "#000000", transparent: true, depthWrite: false, opacity: dark * 0.55, toneMapped: false }))
      cast.renderOrder = -2
      cast.rotation.y = Math.atan2(away.x, away.z)
      item.shadow.cast = { mesh: cast, away, long: product.height * 1.15, across: Math.max(wide, deep) * 0.95 }
    }
  }
  return item
}

export default function Products({ world, lite }) {
  const list = world.PRODUCTS
  const { gl, camera } = useThree()
  const made = useMemo(() => {
    if (!list?.length) return null
    const wrong = checkProducts(list)
    if (wrong.length) {
      console.warn(`PRODUCTS left out: ${wrong.join("; ")}`)
      return null
    }
    const items = list.map((product) => build(product, { lite, shadows: gl.shadowMap.enabled, room: world.SET?.some((piece) => piece.tones) }))
    const group = new THREE.Group()
    for (const item of items) {
      group.add(item.root)
      if (item.shadow) group.add(item.shadow.mesh)
      if (item.shadow?.cast) group.add(item.shadow.cast.mesh)
    }
    return { items, group, click: getRide().click }
    // A world's products are fixed: made once, like everything else in the scene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Every picture loads at once, held under the loader, so a change of flavour never waits.
  useEffect(() => {
    if (!made) return
    let live = true
    const px = Math.min(lite ? 1024 : 2048, gl.capabilities.maxTextureSize)
    for (const item of made.items) {
      const { product } = item
      const wanted = new Set()
      const pictures = product.variants?.length ? product.variants.map((variant) => variant.label) : [product.label]
      for (const picture of pictures) (typeof picture === "string" ? [picture] : Object.values(picture)).forEach((url) => wanted.add(url))
      for (const layer of product.layers || []) wanted.add(layer)
      if (product.under) wanted.add(product.under)
      // The label's foil and embossing: data, not colour, laid on every label part.
      for (const [name, slot] of Object.entries(MAP_SLOTS)) {
        const url = product.maps?.[name]
        if (!url) continue
        const release = holdAsset()
        new THREE.TextureLoader()
          .loadAsync(asset(url))
          .then((texture) => {
            if (!live) return texture.dispose()
            texture.anisotropy = lite ? 2 : 8
            for (const entry of item.labels) {
              entry.material[slot] = texture
            }
            stirScene()
          })
          .catch((error) => console.warn(`product map ${url} was left out: ${error?.message || error}`))
          .finally(release)
      }
      for (const url of wanted) {
        const release = holdAsset()
        loadPicture(url, px)
          .then((loaded) => {
            if (!live) return loaded.dispose()
            let texture = loaded
            // A flat form's label laid at the picture's own shape (product/wrap.js layFlat).
            const laid = pictures.includes(url) || url === product.under ? layFlat(product, loaded.image) : loaded.image
            if (laid !== loaded.image) {
              texture = new THREE.CanvasTexture(laid)
              texture.colorSpace = THREE.SRGBColorSpace
              loaded.dispose()
            }
            texture.anisotropy = lite ? 2 : 8
            item.textures.set(url, texture)
            if (url === product.under) item.uniforms.uUnder.value = texture
            // Each picture of a turned form lies as its own shape says: the label's geometry
            // takes in all of them, and each is laid inside it by its own fit (finish.js).
            const width = texture.image?.naturalWidth || texture.image?.width
            const height = texture.image?.naturalHeight || texture.image?.height
            if (pictures.includes(url) && item.shape.kind === "turned" && width > 0 && height > 0) item.fits.set(url, fitLabel(item.shape, { wrap: product.wrap, aspect: width / height }))
            layLabel(item)
            dress(item)
          })
          .catch((error) => console.warn(`product picture ${url} was left out: ${error?.message || error}`))
          .finally(release)
      }
    }
    return () => {
      live = false
    }
  }, [made, gl, lite])

  // The visitor turns a product by dragging across it (`drag: true`, where the pose allows).
  useEffect(() => {
    if (!made) return
    const spinning = made.items.filter((item) => item.product.drag)
    if (!spinning.length) return
    let held = null
    let last = [0, 0]
    let travelled = 0
    // Whether a point of the window lies on one of them that may be turned now.
    const under = (x, y) => hit(spinning.filter((item) => item.pose.drag > 0.5), x, y, camera)
    const page = (event) => event.target.closest?.("a, button, input, textarea, select, label, summary, [contenteditable]")
    const grab = (value) => {
      const root = document.documentElement
      if (value) root.dataset.journeyGrab = value
      else delete root.dataset.journeyGrab
    }
    const down = (event) => {
      if (event.button > 0 || page(event)) return
      held = under(event.clientX, event.clientY)
      if (!held) return
      event.preventDefault()
      last = [event.clientX, event.timeStamp]
      travelled = 0
      held.spin.speed = 0
      grab("held")
    }
    const move = (event) => {
      if (!held) {
        if (event.pointerType === "mouse") grab(under(event.clientX, event.clientY) && !page(event) ? "over" : null)
        return
      }
      const step = (event.clientX - last[0]) * 0.011
      const time = Math.max((event.timeStamp - last[1]) / 1000, 1 / 120)
      last = [event.clientX, event.timeStamp]
      travelled += Math.abs(step)
      held.spin.offset += step
      held.spin.speed = getRide().still ? 0 : held.spin.speed * 0.4 + (step / time) * 0.6
      stirShadows()
    }
    const up = () => {
      if (!held) return
      // The click that ends a drag is not a knock on the thing (`knock`), nor on the air.
      if (travelled > 0.07) hushClick()
      held = null
      grab(null)
      stirScene()
    }
    // A thing set apart for it on the page (`data-journey-turn`, focusable) turns it by the keys.
    const key = (event) => {
      if (!document.activeElement?.closest?.("[data-journey-turn]") || !["ArrowLeft", "ArrowRight"].includes(event.key)) return
      const way = event.key === "ArrowLeft" ? -1 : 1
      for (const item of spinning) {
        if (getRide().still) item.spin.offset += way * 0.5
        else item.spin.speed += way * 3
      }
      event.preventDefault()
      stirShadows()
    }
    window.addEventListener("pointerdown", down)
    window.addEventListener("pointermove", move, { passive: true })
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
    window.addEventListener("keydown", key)
    return () => {
      window.removeEventListener("pointerdown", down)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
      window.removeEventListener("keydown", key)
      grab(null)
      made.turns = document.documentElement.toggleAttribute("data-journey-turns", false)
    }
  }, [made, camera])

  useEffect(() => () => {
    if (!made) return

    for (const item of made.items) {
      item.parts.forEach((entry) => entry.material.dispose())
      item.layers.forEach((layer) => layer.material.dispose())
      item.textures.forEach((texture) => texture.dispose())
      LIVE.delete(item.product.id)
    }
  }, [made])

  useFrame((state, delta) => {
    if (!made) return
    const ride = getRide()
    const journey = ride.journey || HOME
    if (journey.film) return
    const dt = Math.min(delta, 0.1)
    // A page begins with each product as its own poses have it: with nothing only the last page's spoke of
    // (a `spin`), and not part of the way round a turn by the clock, or by the visitor's hand.
    if (made.journey !== journey) {
      for (const item of made.items) {
        item.pose = {}
        Object.assign(item.spin, { offset: 0, speed: 0 })
      }
    }
    made.journey = journey
    // A click not yet seen, where it fell in the window, and the product it fell on.
    const fresh = ride.click !== made.click
    made.click = ride.click
    const page = document.documentElement
    const tap = fresh && ride.click && !ride.still ? [((ride.click[0] + 1) / 2) * page.clientWidth, ((1 - ride.click[1]) / 2) * page.clientHeight] : null
    const struck = tap && hit(made.items.filter((item) => item.product.knock), tap[0], tap[1], camera)
    const lensed = made.items.filter((item) => item.product.under)
    const over = ride.pointerLive && !ride.still && hit(lensed, ((ride.pointer[0] + 1) / 2) * page.clientWidth, ((1 - ride.pointer[1]) / 2) * page.clientHeight, camera)
    // A finger has no hover: a tap on the product opens its lens there for a moment.
    const peeked = tap && !ride.pointerLive && hit(lensed, tap[0], tap[1], camera)
    if (peeked) peeked.peek = { until: state.clock.elapsedTime + PEEK, at: [ride.click[0], ride.click[1]] }
    state.gl.getDrawingBufferSize(BUFFER)
    let turns = false
    for (const item of made.items) {
      let track = item.tracks.get(journey)
      if (!track) {
        track = poseTrack(journey.poses?.[item.product.id] || [], item.rest)
        item.tracks.set(journey, track)
      }
      const pose = track(ride.t, item.pose)
      turns ||= Boolean(item.product.drag) && pose.drag > 0.5
      applyPose(item.root, pose)
      spin(item, pose, dt, ride.still)
      // The label's `front` faces the camera at turn 0: the picture on show's own arc.
      item.root.rotation.y += item.spin.offset + (item.shape.kind === "turned" ? frontTurn(item.product, item.uniforms.uFitNow.value.x) : 0)
      const yaw = item.root.rotation.y
      const foot = item.foot.copy(item.root.position)
      const peek = item.peek && item.peek.until > state.clock.elapsedTime ? item.peek.at : null
      touch(item, pose, dt, ride, camera, struck === item ? tap : null, over === item ? ride.pointer : peek, BUFFER)
      // How far open, apart and peeled.
      for (const entry of item.parts) {
        const { part } = entry
        entry.away.position.fromArray(part.away).multiplyScalar(pose.apart || 0)
        if (part.tip) {
          // Tipped about its own pivot: turn, then put the pivot back where it was.
          entry.away.quaternion.setFromAxisAngle(AXIS.fromArray(part.tip.axis), part.tip.angle * (pose.apart || 0))
          PIVOT.fromArray(part.tip.pivot)
          entry.away.position.add(PIVOT).sub(PIVOT.applyQuaternion(entry.away.quaternion))
        }
        if (part.open && !part.face) {
          const lift = part.open.lift
          if (part.open.pivot) {
            const open = openBy(part.open, pose.open)
            entry.hinge.position.fromArray(part.open.pivot)
            if (lift) entry.hinge.position.addScaledVector(AXIS.fromArray(lift), open)
            // `back`: there and back again, as a can's tab is lifted and pressed flat.
            entry.hinge.quaternion.setFromAxisAngle(AXIS.fromArray(part.open.axis), (part.open.folded || 0) + part.open.angle * (part.open.back ? Math.sin(Math.PI * open) : open))
          }
        }
        // What a carton holds is not part of its sheet: gone while it is unfolded (it is shut,
        // and so out of sight, when the unfolding starts).
        if (part.sheet === false) entry.mesh.visible = !(pose.peel > 0.001)
      }
      for (const [, face] of item.faces) {
        const opened = face.open ? face.open.angle * openBy(face.open, pose.open) : 0
        face.group.quaternion.setFromAxisAngle(AXIS.fromArray(face.hinge.axis), face.hinge.folded * (1 - (pose.peel || 0)) + opened)
      }
      item.uniforms.uPeel.value = pose.peel || 0
      // A varnished sheet standing flat mirrors one studio lamp as a hot spot: off the form its
      // varnish spreads the light, as a print laid on a table does.
      for (const entry of item.labels) {
        if (!entry.part.wrap || !entry.material.clearcoat) continue
        entry.coat ??= entry.material.clearcoatRoughness
        entry.material.clearcoatRoughness = entry.coat + (0.55 - entry.coat) * (pose.peel || 0)
      }
      // A box unfolded lies as its net, its bottom flap and that flap's tuck hanging below the
      // front: lifted clear.
      if (item.shape.kind === "box") item.inner.position.y = (item.shape.size[2] + boxFlaps(item.shape.size).tuck) * (pose.peel || 0) * item.scale
      item.uniforms.uCold.value.z = state.clock.elapsedTime
      item.uniforms.uDrops.value = lite || ride.light ? 0.5 : 1
      for (const layer of item.layers) layer.mesh.position.copy(layer.facing).multiplyScalar((layer.index + 1) * (0.35 + (pose.apart || 0) * (item.product.layerGap ?? 9)))
      // Where the pose lets the visitor choose (`pick`), their choice is the picture on show.
      // One of a range by the lead (`beside`) shows a picture the lead is not showing.
      const lead = item.product.beside && made.items.find((each) => each.product.id === item.product.beside[0])
      const others = lead && besideVariant(item.product.variants || [], lead.next || lead.shown, item.product.beside[1])
      change(item, others || (pose.pick > 0.5 && choiceOf(item.product.id)) || pose.variant, dt, ride.still)
      if (item.shadow) {
        const { mesh, dark, floor } = item.shadow
        const above = Math.max(0, item.root.position.y - floor) / item.product.height
        mesh.position.set(foot.x, floor, foot.z)
        mesh.rotation.y = yaw
        // A product set at no size (`scale` 0: not on this page) leaves no shadow either.
        const size = typeof pose.scale === "number" ? Math.min(1, pose.scale) : 1
        mesh.scale.set(item.shadow.wide * size, 1, item.shadow.deep * size)
        mesh.material.opacity = dark * (1 - THREE.MathUtils.smoothstep(above, 0, 0.6)) * (1 - 0.6 * (pose.apart || 0)) * Math.min(1, size * 4)
        if (item.shadow.cast) {
          const { mesh: cast, away, long, across } = item.shadow.cast
          cast.position.set(foot.x + away.x * long * 0.36 * size, floor - 0.0005, foot.z + away.z * long * 0.36 * size)
          cast.scale.set(across * size, 1, long * size)
          cast.material.opacity = mesh.material.opacity * 0.55 * (1 - (pose.peel || 0) * 0.6)
        }
      }
      const now = LIVE.get(item.product.id) || {}
      now.root = item.root
      now.foot = foot
      now.variant = item.shown
      now.next = item.next
      now.fade = item.fade
      now.height = item.product.height * (typeof pose.scale === "number" ? pose.scale : 1)
      LIVE.set(item.product.id, now)
    }
    // While one may be turned by hand, a finger's sideways stroke is left to it (product.css).
    if (turns !== made.turns) page.toggleAttribute("data-journey-turns", (made.turns = turns))
  }, -4)

  return made ? <primitive object={made.group} /> : null
}

// How far a part has opened: all the way with the pose, or from `from` of the way on (a dust
// flap waits for the lid over it).
const openBy = (open, amount = 0) => (open.from ? THREE.MathUtils.clamp((amount - open.from) / (1 - open.from), 0, 1) : amount)

// What the visitor's hand and the ride's `flip` do to a product, after its pose is on it: the
// tumble about its middle, then the lean toward the pointer and the rocking a knock leaves, both
// about its foot (it is lifted by what its foot's edge would otherwise sink), then its lens.
function touch(item, pose, dt, ride, camera, tap, at, buffer) {
  const { hand, root } = item
  const height = item.product.height * (typeof pose.scale === "number" ? pose.scale : 1)
  RIGHT.setFromMatrixColumn(camera.matrixWorld, 0)
  RIGHT.y = 0
  RIGHT.normalize()
  BACK.crossVectors(RIGHT, UP)
  if (pose.flip) {
    // About its middle: the foot goes round it, so the thing turns over where it stands.
    TURN.setFromAxisAngle(RIGHT, pose.flip)
    SEEN.set(0, height / 2, 0).applyQuaternion(TURN)
    root.position.x -= SEEN.x
    root.position.y += height / 2 - SEEN.y
    root.position.z -= SEEN.z
    root.quaternion.premultiply(TURN)
  }
  // Where its middle is on screen, and so which way the pointer lies from it.
  SEEN.copy(item.foot)
  SEEN.y += height / 2
  SEEN.project(camera)
  const lean = !ride.still && ride.pointerLive && SEEN.z < 1 ? pose.tilt || 0 : 0
  const toX = THREE.MathUtils.clamp((ride.pointer[0] - SEEN.x) / 0.7, -1, 1) * lean
  const toY = THREE.MathUtils.clamp((ride.pointer[1] - SEEN.y) / 0.7, -1, 1) * lean * -0.55
  if (tap) {
    // Struck left of its middle it rocks to the right, and the other way; always back, and up.
    const side = THREE.MathUtils.clamp(((tap[0] / window.innerWidth) * 2 - 1 - SEEN.x) / 0.1, -1, 1)
    hand.roll.v += side * 3
    hand.pitch.v -= 1.6
    hand.hop.v += 1.4
    item.spin.speed += side * 1.2
  }
  if (ride.still) for (const spring of Object.values(hand)) spring.x = spring.v = 0
  springStep(hand.yaw, toX, dt, 120, 15)
  springStep(hand.pitch, toY, dt, 120, 15)
  springStep(hand.roll, 0, dt, 150, 9)
  springStep(hand.hop, 0, dt, 210, 10)
  if (!atRest(hand.yaw, toX) || !atRest(hand.pitch, toY) || !atRest(hand.roll, 0) || !atRest(hand.hop, 0)) stirShadows()
  if (hand.yaw.x || hand.pitch.x || hand.roll.x || hand.hop.x) {
    LEAN.setFromAxisAngle(UP, hand.yaw.x)
    LEAN.premultiply(TURN.setFromAxisAngle(RIGHT, hand.pitch.x))
    LEAN.premultiply(TURN.setFromAxisAngle(BACK, hand.roll.x))
    root.quaternion.premultiply(LEAN)
    const [wide, , deep] = item.shape.size
    const size = item.scale * (typeof pose.scale === "number" ? pose.scale : 1)
    root.position.y += (Math.abs(Math.sin(hand.roll.x)) * wide + Math.abs(Math.sin(hand.pitch.x)) * deep) * 0.5 * size + Math.abs(hand.hop.x) * height
  }
  // The lens: open at `at` (the pointer while it is on the product, or where a finger tapped it,
  // for a moment), following it; shut, it costs nothing.
  if (item.product.under) {
    const lens = item.uniforms.uLens.value
    const open = Math.max(0, springStep(hand.lens, at ? 1 : 0, dt, 170, 17))
    if (at) lens.set(((at[0] + 1) / 2) * buffer.x, ((at[1] + 1) / 2) * buffer.y, lens.z, lens.w)
    const far = Math.max(item.foot.distanceTo(camera.position), 0.01)
    lens.z = Math.max(1, (item.product.lens ?? 0.2) * height * (buffer.y / 2 / Math.tan((camera.fov * Math.PI) / 360) / far) * open)
    lens.w = Math.min(1, open * 1.5)
    if (!atRest(hand.lens, at ? 1 : 0)) stirScene()
  }
}

// A drag's spin: it coasts and slows by the scene's clock; once the pose no longer lets it be
// turned it comes home to the nearest whole turn, so the ride's own turns read as written.
function spin(item, pose, dt, still) {
  const state = item.spin
  if (still) state.speed = 0
  if (!still && pose.rock > 0 && Math.abs(state.speed) <= 0.01) {
    // To and fro by the page's clock (`rock`, radians each way), slowly: light runs across foil
    // and varnish as it goes. It eases into the swing, so there is no jump where a pose asks.
    const aim = pose.rock * Math.sin(performance.now() / 1000 * 0.7)
    state.offset += (aim - state.offset) * (1 - Math.exp(-dt * 2))
    turnShadows()
  } else if (!still && pose.spin > 0 && Math.abs(state.speed) <= 0.01) {
    // A slow turn of its own, by the scene's clock, while the pose asks for one (`spin`). It
    // lingers on the view the pose gives, at half its pace there and twice it past the back,
    // so the face is what a visitor mostly sees.
    state.offset += pose.spin * 1.25 * (1 - 0.6 * Math.cos(state.offset)) * dt
    turnShadows()
  } else if (Math.abs(state.speed) > 0.01) {
    state.offset += state.speed * dt
    state.speed *= Math.exp(-dt * 2.4)
    stirShadows()
  } else if (!(pose.drag > 0.5) && state.offset !== 0) {
    state.speed = 0
    const home = Math.round(state.offset / (Math.PI * 2)) * Math.PI * 2
    state.offset = still || Math.abs(home - state.offset) < 1e-3 ? home : state.offset + (home - state.offset) * (1 - Math.exp(-dt * 3))
    if (state.offset === home) state.offset = 0
    stirShadows()
  }
}

// The picture on show, and a change of it: the next one fades in over a third of a second.
function change(item, wanted, dt, still) {
  if (!item.product.variants?.length || !item.labels.length) return
  if (item.shown === null) {
    // The pictures may have arrived before the first picture was asked for, and been laid as
    // the first of the list: lay the one that is wanted.
    item.shown = wanted
    dress(item)
  }
  if (wanted !== item.shown && wanted !== item.next) {
    if (item.next) item.shown = item.next
    item.next = wanted
    item.fade = 0
  }
  if (item.next) {
    item.fade = still ? 1 : Math.min(1, item.fade + dt / 0.32)
    if (item.fade >= 1) {
      item.shown = item.next
      item.next = null
      dress(item)
    } else {
      const next = item.textures.get(pictureOf(item.product, item.next))
      if (next) item.uniforms.uMapNext.value = next
      item.uniforms.uFade.value = next ? item.fade : 0
      setFit(item, item.uniforms.uFitNext, pictureOf(item.product, item.next))
    }
    stirScene()
  }
  if (item.product.accent) showVariant(item.next && item.fade > 0.5 ? item.next : item.shown)
}

// A turned form's label laid again to take in every picture's own fit (shapes.js fitLabel), when
// the product gives no `wrap`: the lowest foot and highest top of their bands, the widest arc.
// Each picture is then laid inside it by its own fit (`uFitNow`, `uFitNext`): a variant of
// another shape keeps its shape, all the way round or as a front label, wrapped and peeled.
function layLabel(item) {
  const entry = item.labels.find((each) => each.part.wrap)
  if (!entry || item.product.wrap || !item.fits.size) return
  const fits = [...item.fits.values()]
  const fit = unionFit(fits)
  const was = item.fit
  if (was && Math.abs(was.arc - fit.arc) < 1e-3 && Math.abs(was.band[0] - fit.band[0]) < 0.05 && Math.abs(was.band[1] - fit.band[1]) < 0.05) return
  // The form's own geometry is shared between products; this one gets a label of its own.
  if (entry.laid) entry.mesh.geometry.dispose()
  entry.mesh.geometry = whole(labelGeometry(item.shape, fit))
  entry.mesh.geometry.computeBoundingSphere()
  entry.laid = true
  item.fit = fit
  item.uniforms.uWrap.value.x = wallOf(item.shape, fit.band) + 0.15
  item.uniforms.uWrap.value.y = fit.band[0]
  item.uniforms.uWrap.value.z = fit.band[1]
  item.uniforms.uArc.value = fit.arc
  item.uniforms.uCold.value.w = fit.band[1]
}

// Sets a picture's own fit into one of the label's fit uniforms.
function setFit(item, uniform, url) {
  const fit = typeof url === "string" && item.fits.get(url)
  if (fit) uniform.value.set(fit.arc, fit.band[0], fit.band[1], 0)
}

// Puts the pictures that have arrived on the product: the label (or a face each), the layers.
function dress(item) {
  const { product } = item
  const picture = pictureOf(product, item.shown ?? item.rest.variant)
  for (const entry of item.labels) {
    const url = typeof picture === "string" ? picture : picture?.[entry.part.face]
    const texture = url && item.textures.get(url)
    if (!texture) continue
    let map = texture
    if (typeof picture === "object" && entry.part.net) {
      // One picture a face: the face's corner of the net takes the whole picture, laid at its own
      // shape on the face (product/wrap.js layFlat).
      entry.own = entry.own || new Map()
      if (!entry.own.has(url)) {
        const [u0, u1, v0, v1] = entry.part.net
        const face = ((u1 - u0) * item.shape.label[0]) / ((v1 - v0) * item.shape.label[1])
        const laid = layFlat(product, texture.image, face)
        const own = laid === texture.image ? texture.clone() : new THREE.CanvasTexture(laid)
        own.colorSpace = THREE.SRGBColorSpace
        own.repeat.set(1 / (u1 - u0), 1 / (v1 - v0))
        own.offset.set(-u0 / (u1 - u0), -v0 / (v1 - v0))
        own.needsUpdate = true
        entry.own.set(url, own)
      }
      map = entry.own.get(url)
    }
    entry.material.map = map
  }
  item.uniforms.uFade.value = 0
  item.uniforms.uMapNext.value = BLANK
  setFit(item, item.uniforms.uFitNow, picture)
  for (const layer of item.layers) {
    const texture = item.textures.get(product.layers[layer.index])
    if (texture) layer.material.map = texture
  }
}
