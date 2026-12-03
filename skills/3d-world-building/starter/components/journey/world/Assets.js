"use client"

import { useThree } from "@react-three/fiber"
import { useEffect, useRef } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import { holdAsset } from "../store"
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
        const object = place(loaded, asset)
        object.traverse((part) => {
          if (!part.isMesh) return
          part.castShadow = asset.shadow !== false && !asset.image
          part.receiveShadow = asset.shadow !== false
        })
        made.push(object)
        // Compiled before it is added: a material first met mid-ride holds the page.
        Promise.resolve(gl.compileAsync?.(object, camera, scene))
          .catch(() => {})
          .then(() => {
            if (live) holder.add(object)
            release()
          })
      }
      const fail = (error) => {
        console.warn(`world asset ${asset.model || asset.image} was left out: ${error?.message || error}`)
        release()
      }
      if (asset.model) loadModel(asset.model).then(done, fail)
      else if (asset.image) loadPicture(asset).then(done, fail)
      else fail("give it a model or an image")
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
    const loading = loader.loadAsync(url).then((gltf) => gltf.scene)
    loading.catch(() => models.delete(url))
    models.set(url, loading)
  }
  return models.get(url).then((scene) => scene.clone(true))
}

async function loadPicture({ image, width = 1, glow = false, px = 1024 }) {
  let texture
  if (/\.svg($|\?)/i.test(image)) {
    const img = new Image()
    img.src = image
    await img.decode()
    const canvas = document.createElement("canvas")
    canvas.width = px
    canvas.height = Math.round((px * (img.naturalHeight || 1)) / (img.naturalWidth || 1))
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height)
    texture = new THREE.CanvasTexture(canvas)
  } else {
    texture = await new THREE.TextureLoader().loadAsync(image)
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
