"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { getRide } from "../store"

// Words of the page that stand in the scene, so that a thing in it can stand in front of them. What
// carries `data-behind` in the page is drawn here a second time, letter for letter where the page
// has it, at the depth of `to` (a place in the world): anything nearer than that covers it. The
// words in the page stay, unseen (site.css, html[data-behind-drawn]): they are what is read
// aloud, what is found by a search, and what shows where the scene does not run. The drawn words go
// with the page as it is scrolled, and fade when their beat's do (data-words, JourneyPage.js); under
// reduced motion they stand where they are, and are cut with the picture (site.css).
export default function Behind({ to }) {
  const { gl, size } = useThree()
  const holder = useRef()
  const made = useMemo(() => ({ lines: [], page: null, wide: 0, point: new THREE.Vector3(), shown: 1 }), [])
  const sheet = useMemo(() => new THREE.PlaneGeometry(1, 1), [])

  const clear = () => {
    for (const { mesh } of made.lines) {
      mesh.removeFromParent()
      mesh.material.uniforms.uWords.value.dispose()
      mesh.material.dispose()
    }
    made.lines = []
    delete document.documentElement.dataset.behindDrawn
  }
  useEffect(() => {
    let live = true
    // The page's letters are in their own face only once it has come.
    document.fonts?.ready.then(() => { if (live) made.page = null })
    return () => {
      live = false
      clear()
      sheet.dispose()
    }
  }, [])

  useFrame(({ camera }, delta) => {
    const ride = getRide()
    if (made.page !== ride.journey || made.wide !== size.width) {
      made.page = ride.journey
      made.wide = size.width
      clear()
      for (const element of document.querySelectorAll(".journey-main [data-behind]")) {
        const line = drawn(element, gl.getPixelRatio(), gl.capabilities.getMaxAnisotropy())
        if (!line) continue
        line.mesh.geometry = sheet
        holder.current.add(line.mesh)
        made.lines.push(line)
      }
      if (made.lines.length) document.documentElement.dataset.behindDrawn = ""
    }
    const far = -made.point.fromArray(to).applyMatrix4(camera.matrixWorldInverse).z
    const p = camera.projectionMatrix.elements
    const past = made.lines[0]?.element.closest("[data-journey-beat]").dataset.words === "past"
    made.shown = ride.still ? Number(!past) : THREE.MathUtils.damp(made.shown, past ? 0 : 1, 9, delta)
    for (const { mesh, element, box } of made.lines) {
      const at = element.getBoundingClientRect()
      const seen = made.shown > 0.01 && far > camera.near && at.bottom > 0 && at.top < size.height
      mesh.visible = seen
      if (!seen) continue
      const { uPlace, uDepth, uShown } = mesh.material.uniforms
      uShown.value = made.shown
      uPlace.value.set(((at.left + box[0]) / size.width) * 2 - 1, 1 - ((at.top + box[1]) / size.height) * 2, (box[2] / size.width) * 2, (box[3] / size.height) * 2)
      uDepth.value = (-p[10] * far + p[14]) / far
    }
  }, -2)

  return <group ref={holder} />
}

// One line of words as a picture of its letters, each where the page has set it (its kerning and
// spacing are the browser's), in the colour the page gives them.
function drawn(element, ratio, anisotropy) {
  const text = element.firstChild
  if (!text?.data?.trim()) return null
  const style = getComputedStyle(element)
  const canvas = document.createElement("canvas")
  const pen = canvas.getContext("2d")
  const face = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  const outer = element.getBoundingClientRect()
  const range = document.createRange()
  const letters = [...text.data].map((letter, index) => {
    range.setStart(text, index)
    range.setEnd(text, index + 1)
    return [letter, range.getBoundingClientRect()]
  }).filter(([letter, at]) => letter.trim() && at.width)
  const pad = parseFloat(style.fontSize) * 0.12
  const left = Math.min(...letters.map(([, at]) => at.left)) - pad
  const top = Math.min(...letters.map(([, at]) => at.top))
  const wide = Math.max(...letters.map(([, at]) => at.right)) + pad - left
  const high = Math.max(...letters.map(([, at]) => at.bottom)) - top
  canvas.width = Math.ceil(wide * ratio)
  canvas.height = Math.ceil(high * ratio)
  pen.scale(ratio, ratio)
  pen.font = face
  pen.fillStyle = "#ffffff"
  pen.textBaseline = "alphabetic"
  const rise = pen.measureText("H").fontBoundingBoxAscent
  for (const [letter, at] of letters) pen.fillText(letter, at.left - left, at.top - top + rise)
  const words = new THREE.CanvasTexture(canvas)
  words.generateMipmaps = false
  words.minFilter = words.magFilter = THREE.LinearFilter
  words.anisotropy = anisotropy
  const material = new THREE.ShaderMaterial({
    uniforms: { uWords: { value: words }, uPlace: { value: new THREE.Vector4() }, uDepth: { value: 0 }, uShown: { value: 1 }, uColour: { value: new THREE.Color(style.color) } },
    transparent: true,
    vertexShader: `
      uniform vec4 uPlace; // left and top, width and height, as the window is measured
      uniform float uDepth;
      varying vec2 vAt;
      void main() {
        vAt = uv;
        // Not in the floor: the page is not in the room.
        gl_Position = cameraPosition.y < 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(uPlace.x + uv.x * uPlace.z, uPlace.y - (1.0 - uv.y) * uPlace.w, uDepth, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D uWords;
      uniform vec3 uColour;
      uniform float uShown;
      varying vec2 vAt;
      void main() {
        float ink = texture2D(uWords, vAt).a * uShown;
        if (ink < 0.02) discard;
        gl_FragColor = vec4(uColour, ink);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new THREE.Mesh(undefined, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  return { mesh, element, box: [left - outer.left, top - outer.top, canvas.width / ratio, canvas.height / ratio] }
}
