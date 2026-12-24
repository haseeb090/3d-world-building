"use client"

import { useThree } from "@react-three/fiber"
import { useEffect, useRef } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js"
import { asset } from "../asset"
import { holdAsset } from "../store"
import { compileAhead } from "./Picture"
import { place } from "./place"

// What the world loads from files, because code cannot make it: the owner's own model of a
// product, a photograph hung on a wall, their logo painted on a sign. world.js lists them as
// ASSETS, each placed in metres like everything else:
//
//   { model: "/models/thing.glb", at: [x, y, z], turn, height, up: "z", shadow: true }
//       stood upright (`up: "z"` for a file exported Z-up), scaled so it stands `height` metres
//       tall (or by `scale`, 0.01 for centimetres), and set down with the middle of its foot at
//       `at`. Its own materials are kept: it takes the world's light, never its colours.
//   { image: "/images/photo.jpg", at, turn, width, glow: false, px: 1024 }
//       a picture on a plane `width` metres across, its height from the image. `glow` for a
//       screen or a lit sign, which the light does not darken. An SVG is drawn to a canvas
//       `px` wide first, so a logo stays sharp; outline its lettering, since an image cannot
//       use the page's fonts.
//   { text: "Words", at, turn, width, color: "#222222", font: "display", glow: false, weight, italic }
//       words on a plane `width` metres across (its height from the words), set in the page's
//       own fonts once they have loaded: `font` is one of the theme's (display, body, mono,
//       note) or any CSS font-family. A "\n" starts a new line. A plane faces +z: lay it on a
//       table with turn [-Math.PI / 2, 0, 0]. Drawn large and sharpened for a slant, so it holds
//       up close; `px` (the height of a line, 160) for words seen closer still.
//
// `turn` is radians about the vertical, or [x, y, z]. The stage waits for every file before
// its first picture (holdAsset in store.js), as it waits for shaders, up to its six seconds;
// one that arrives later is compiled before it is shown, and one that fails is left out with
// a warning: the page and the rest of the world carry on.
export default function Assets({ list }) {
  const group = useRef()
  const { gl, camera, scene } = useThree()
  useEffect(() => {
    const holder = group.current
    let live = true
    const made = []
    for (const asset of list) {
      const release = holdAsset()
      const done = (loaded) => {
        if (!live || !loaded) return release()
        // Words and pictures are planes, set down as they are; a model is stood on its foot.
        const object = place(loaded, asset.text ? { ...asset, image: true } : asset)

        object.traverse((part) => {
          if (!part.isMesh) return
          part.castShadow = asset.shadow !== false && !asset.image && !asset.text
          part.receiveShadow = asset.shadow !== false
        })
        made.push(object)
        // Compiled before it is added: a material first met mid-ride holds the page.
        compileAhead(gl, object, camera, scene)
          .then(() => {
            if (live) holder.add(object)
            release()
          })
      }
      const fail = (error) => {
        console.warn(`world asset ${asset.model || asset.image || asset.text} was left out: ${error?.message || error}`)
        release()
      }
      if (asset.model) loadModel(asset.model).then(done, fail)
      else if (asset.image) loadPicture(asset).then(done, fail)
      else if (asset.text) makeText(asset).then(done, fail)
      else fail("give it a model, an image or text")
    }
    return () => {
      live = false
      for (const object of made) {
        holder.remove(object)
        object.traverse((part) => {
          part.geometry?.dispose()
          for (const material of [part.material].flat().filter(Boolean)) {
            for (const value of Object.values(material)) if (value?.isTexture) value.dispose()
            material.dispose()
          }
        })
      }
    }
  }, [list, gl, camera, scene])
  return <group ref={group} />
}

// A file is fetched and decoded once however many times the world sets it down: each use is a
// copy that shares its geometry and materials.
let loader = null
const models = new Map()
function loadModel(url) {
  if (!loader) loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  if (!models.has(url)) {
    const loading = loader.loadAsync(asset(url)).then((gltf) => gltf.scene)
    loading.catch(() => models.delete(url))
    models.set(url, loading)
  }
  return models.get(url).then(clone)
}

async function loadPicture({ image, width = 1, glow = false, px = 1024 }) {
  let texture
  if (/\.svg($|\?)/i.test(image)) {
    const img = new Image()
    img.src = asset(image)
    await img.decode()
    const canvas = document.createElement("canvas")
    canvas.width = px
    canvas.height = Math.round((px * (img.naturalHeight || 1)) / (img.naturalWidth || 1))
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height)
    texture = new THREE.CanvasTexture(canvas)
  } else {
    texture = await new THREE.TextureLoader().loadAsync(asset(image))
  }
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const { width: w, height: h } = texture.image
  const cut = /\.(svg|png|webp)($|\?)/i.test(image) ? 0.5 : 0
  const material = glow
    ? new THREE.MeshBasicMaterial({ map: texture, alphaTest: cut, alphaToCoverage: cut > 0 })
    : new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9, metalness: 0, alphaTest: cut, alphaToCoverage: cut > 0 })
  return new THREE.Mesh(new THREE.PlaneGeometry(width, (width * h) / w), material)
}

// Words drawn in the page's own fonts, on a plane: a sign, a title on a wall, a label on a part.
// Also used by kits that put words on things of their own (world/Moving.js, for one).
const ROLES = { display: "--display", body: "--body", mono: "--mono", note: "--j-note-font" }
export async function makeText({ text, width = 1, color = "#222222", font = "display", glow = false, weight = 400, italic = false, px = 160 }) {
  const role = ROLES[font]
  const family = role ? getComputedStyle(document.documentElement).getPropertyValue(role).trim() || "serif" : font
  const face = `${italic ? "italic " : ""}${weight} ${px}px ${family}`
  // A web font is fetched only once something asks for it: ask for this face, then wait.
  if (document.fonts) {
    await document.fonts.load(face, String(text)).catch(() => {})
    await document.fonts.ready
  }
  const lines = String(text).split("\n")
  const canvas = document.createElement("canvas")
  const pen = canvas.getContext("2d")
  pen.font = face
  const pad = Math.round(px * 0.25)
  const rise = Math.round(px * 1.25)
  const across = Math.ceil(Math.max(...lines.map((line) => pen.measureText(line).width))) + pad * 2
  // Within what any graphics card takes: a long line is drawn smaller, never cut.
  const fit = Math.min(1, 4096 / across)
  canvas.width = Math.ceil(across * fit)
  canvas.height = Math.ceil((lines.length * rise + pad * 2) * fit)
  pen.scale(fit, fit)
  pen.font = face
  pen.fillStyle = color
  pen.textAlign = "center"
  pen.textBaseline = "middle"
  lines.forEach((line, index) => pen.fillText(line, across / 2, pad + rise * (index + 0.5)))
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  // Edges blend cleanly into whatever is behind, with no dark or pale fringe.
  texture.premultiplyAlpha = true
  const surface = { map: texture, transparent: true, premultipliedAlpha: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }
  const material = glow ? new THREE.MeshBasicMaterial(surface) : new THREE.MeshStandardMaterial({ ...surface, roughness: 0.85, metalness: 0 })
  return new THREE.Mesh(new THREE.PlaneGeometry(width, (width * canvas.height) / canvas.width), material)
}
