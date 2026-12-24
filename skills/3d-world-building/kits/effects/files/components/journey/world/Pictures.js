"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { DROPS, LENS_TAP, RIPPLE, STEP, WIPE, canvasBox, coverCrop, leanToward, lensOpen, lensRadius, lensStep, nextDrop, rippling, showing, wiped } from "../effects/figures"
import { hub } from "../effects/hub"
import { getReady, getRide, stirScene, watchReady } from "../store"
import { THEME } from "../theme"

// The page's pictures, drawn by the scene's own canvas exactly where they lie in the page
// (<figure data-journey-picture> with an <img> inside: effects/Picture.js). Drawn by the scene,
// a picture can ripple like water where the pointer crosses it, bend and stretch with the speed
// of the scroll, and arrive with a wipe. One canvas: no second WebGL context, one draw a picture.
//
// The page's own <img> stays the picture whenever nothing is moving it: it is hidden only while
// the picture moves, and comes back once the last ripple has run and the scroll has stopped, so
// a picture at rest is the browser's, sharp at the screen's own resolution. A figure already on
// screen when the scene takes over is handed over as it is; one that comes into view later
// arrives with the wipe, and so does one whose words come up (`data-words` on its beat): between
// the beats it goes with them, and the scene draws nothing of it. Nothing here asks for pictures
// to be drawn: a ripple and a wipe run inside the time a pointer or a scroll already keeps the
// scene drawing (TAIL in store.js).
//
// A figure with a second picture under it (Picture's `under`) shows that one through a lens
// that follows the pointer while it is over the picture, or opens for LENS_TAP seconds where a
// finger taps it. While the lens is open the picture counts as moving, and the scene draws it.
//
// Where the scene is not drawing (no WebGL, a cut to another page, a lost context) and for a
// visitor who asks for reduced motion, the page's own images simply show.

// The picture's mesh is a fine grid, so it can bend. Its corners are placed in the canvas's own
// units, past the camera and its matrices: the picture lies on the glass, not in the world.
const VERTEX = /* glsl */ `
precision highp float;
in vec3 position;
in vec2 uv;
uniform vec4 uBox; // left, top, width, height in the canvas's units (y up)
uniform float uLean; // -1..1 with the scroll's speed: down the page is positive
out vec2 vUv;
void main() {
  vUv = uv;
  vec2 q = vec2(uv.x, 1.0 - uv.y); // 0..1 from the top left
  float y = (q.y - 0.5) * (1.0 + abs(uLean) * 0.08) + 0.5; // stretched about its middle
  y += uLean * 0.06 * sin(3.14159265 * q.x); // and its middle trails the scroll
  gl_Position = vec4(uBox.x + q.x * uBox.z, uBox.y - y * uBox.w, 0.0, 1.0);
}
`

// Each drop is a ring of small waves running out from where it fell, dying away as it goes. The
// waves push the image about a few px and catch the light on their slopes, as water does.
const FRAGMENT = /* glsl */ `
precision highp float;
#define DROPS ${DROPS}
uniform sampler2D uImage;
uniform vec2 uSize; // the picture's size in CSS px
uniform float uRadius; // its corners, px
uniform vec4 uDrops[DROPS]; // x, y in px from the top left, when it fell, how hard
uniform float uTime;
uniform float uWipe; // 0..1
uniform vec3 uEdge; // the wipe's leading band and the lens's rim: the theme's accent
uniform sampler2D uUnder; // the picture under this one, if it has one
uniform float uHasUnder;
uniform vec3 uLens; // its centre in px from the top left, and its radius in px: 0 is shut
in vec2 vUv;
out vec4 outColor;
void main() {
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uSize;
  vec2 push = vec2(0.0);
  float shine = 0.0;
  for (int i = 0; i < DROPS; i++) {
    vec4 drop = uDrops[i];
    float age = uTime - drop.z;
    if (drop.w <= 0.0 || age < 0.0 || age > ${RIPPLE.toFixed(2)}) continue;
    vec2 away = px - drop.xy;
    float r = length(away);
    float x = r - age * 260.0; // the ring runs out at 260 px a second
    float strength = drop.w * exp(-age * 1.7) * (1.0 - smoothstep(${(RIPPLE * 0.6).toFixed(2)}, ${RIPPLE.toFixed(2)}, age));
    float packet = exp(-x * x / 3200.0) * strength; // a few waves wide
    push += (r > 0.5 ? away / r : vec2(0.0)) * sin(x * 0.19) * packet * 5.0;
    shine += cos(x * 0.19) * packet;
  }
  vec2 at = (px + push) / uSize;
  // The image settles from a little large as it arrives.
  at = 0.5 + (at - 0.5) / (1.0 + 0.07 * (1.0 - uWipe));
  vec3 colour = texture(uImage, vec2(at.x, 1.0 - at.y)).rgb + shine * 0.07;
  // The lens: inside it the picture under this one, a touch magnified about its centre, with a
  // soft edge and a fine rim of the accent. It is set where the ripples have moved the pixel to,
  // so a ripple crosses its edge as it crosses the picture.
  if (uHasUnder > 0.5 && uLens.z > 0.0) {
    vec2 seen = at * uSize;
    float d = length(seen - uLens.xy);
    float inside = 1.0 - smoothstep(uLens.z - 10.0, uLens.z, d);
    vec2 through = (uLens.xy + (seen - uLens.xy) / 1.03) / uSize;
    vec3 under = texture(uUnder, vec2(through.x, 1.0 - through.y)).rgb + shine * 0.07;
    colour = mix(colour, under, inside);
    float rim = 1.0 - smoothstep(0.0, 1.5, abs(d - (uLens.z - 5.0)));
    colour = mix(colour, uEdge, rim * 0.7);
  }
  // Rounded corners, as the page's own image has them.
  vec2 corner = abs(px - 0.5 * uSize) - (0.5 * uSize - uRadius);
  float inside = 1.0 - clamp(length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - uRadius + 0.5, 0.0, 1.0);
  // The wipe: across from the left, slanting a little, a band of the accent at its front.
  float s = vUv.x * 0.8 + vUv.y * 0.2;
  float front = uWipe * 1.25 - 0.08;
  float shown = 1.0 - smoothstep(front - 0.035, front, s);
  float band = (1.0 - smoothstep(front, front + 0.045, s)) * (1.0 - shown);
  colour = mix(uEdge, colour, shown / max(shown + band, 1e-4));
  outColor = vec4(colour, clamp(shown + band, 0.0, 1.0) * inside);
}
`

const uniforms = () => ({
  uImage: { value: null },
  uBox: { value: new THREE.Vector4() },
  uLean: { value: 0 },
  uSize: { value: new THREE.Vector2(1, 1) },
  uRadius: { value: 0 },
  uDrops: { value: new Float32Array(DROPS * 4) },
  uTime: { value: 0 },
  uWipe: { value: 1 },
  uEdge: { value: new THREE.Color(THEME.accent) },
  uUnder: { value: null },
  uHasUnder: { value: 0 },
  uLens: { value: new THREE.Vector3() },
})

// An image as the page shows it, painted at the size the canvas draws it: cropped as
// `object-fit: cover` crops it, or whole. `old`, the texture it replaces, is let go.
function paint(img, rect, ratio, gl, old) {
  const width = Math.max(1, Math.min(2048, Math.round(rect.width * ratio)))
  const height = Math.max(1, Math.min(2048, Math.round(rect.height * ratio)))
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const fit = getComputedStyle(img).objectFit
  const crop = fit === "cover" ? coverCrop(img.naturalWidth, img.naturalHeight, rect.width, rect.height) : [0, 0, img.naturalWidth, img.naturalHeight]
  canvas.getContext("2d").drawImage(img, ...crop, 0, 0, width, height)
  old?.dispose()
  const texture = new THREE.CanvasTexture(canvas)
  // The bytes go to the screen as they are, the same colours as the page's own image.
  texture.colorSpace = THREE.NoColorSpace
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  // Sent to the graphics card now, not on the frame the picture first shows.
  gl.initTexture(texture)
  return texture
}

export default function Pictures() {
  const gl = useThree((state) => state.gl)
  const made = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1, 24, 24)
    // Every picture's material is a copy of this one, which stands (unseen) in the scene from the
    // start, so its shaders are compiled under the loader with everything else.
    const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: uniforms(), transparent: true, depthTest: false, depthWrite: false })
    return { geometry, material, overlay: new THREE.Scene(), items: new Map(), page: undefined, scrolled: null, lean: 0 }
  }, [])

  useEffect(() => {
    hub.overlay = made.overlay
    const show = (item) => {
      item.taken = false
      delete item.figure.dataset.journeyDrawn
      delete item.figure.dataset.journeyTaken
    }
    // The scene is hidden at once when it cuts to another page: the pictures are the page's again.
    const unwatch = watchReady((ready) => !ready && made.items.forEach(show))
    return () => {
      unwatch()
      hub.overlay = null
      made.items.forEach((item) => {
        show(item)
        item.texture?.dispose()
        item.underTexture?.dispose()
        item.material.dispose()
      })
      made.items.clear()
      made.geometry.dispose()
      made.material.dispose()
    }
  }, [made])

  useFrame((state, delta) => {
    const ride = getRide()
    const clock = state.clock.elapsedTime
    const { width, height } = state.size
    // A new page: find its pictures, and let go of the last page's.
    if (made.page !== ride.journey) {
      made.page = ride.journey
      const figures = new Set(document.querySelectorAll("figure[data-journey-picture]"))
      for (const figure of figures) {
        const img = figure.querySelector("img")
        if (!img || made.items.has(figure)) continue
        const material = made.material.clone()
        material.uniforms = uniforms()
        const mesh = new THREE.Mesh(made.geometry, material)
        mesh.frustumCulled = false
        mesh.visible = false
        made.overlay.add(mesh)
        // `under`, the picture under this one; `lens`, its lens's radius as a spring; `centre`,
        // where it is on the picture; `tap`, where a finger last opened it, and `held`, till when.
        const under = figure.querySelector("img[data-journey-under]")
        made.items.set(figure, { figure, img, material, mesh, texture: null, taken: false, wipe: -Infinity, drops: [], dropped: 0, last: null, lastAt: -Infinity, under, underTexture: null, lens: { x: 0, v: 0 }, centre: [0, 0], tap: null, held: -Infinity, timed: false })
      }
      for (const [figure, item] of made.items) {
        if (figures.has(figure)) continue
        made.overlay.remove(item.mesh)
        item.texture?.dispose()
        item.underTexture?.dispose()
        item.material.dispose()
        made.items.delete(figure)
      }
    }
    if (!made.items.size) return

    // The scroll's speed, px a second. A jump of more than a screen in one picture is a jump (a
    // link to a place on the page), not a scroll, and leans nothing.
    const y = window.scrollY
    const moved = made.scrolled === null ? 0 : y - made.scrolled
    made.scrolled = y
    made.lean = leanToward(made.lean, delta > 0 && Math.abs(moved) < height ? moved / delta : 0, delta)

    const on = getReady() && !ride.still
    const page = document.documentElement
    const pointer = ride.pointerLive ? [((ride.pointer[0] + 1) / 2) * page.clientWidth, ((1 - ride.pointer[1]) / 2) * page.clientHeight] : null
    const click = ride.click ? [((ride.click[0] + 1) / 2) * page.clientWidth, ((1 - ride.click[1]) / 2) * page.clientHeight] : null
    const ratio = gl.getPixelRatio()

    for (const item of made.items.values()) {
      const { figure, img, material, mesh } = item
      const rect = img.getBoundingClientRect()
      if (!img.complete || !img.naturalWidth || rect.width < 1) {
        mesh.visible = false
        continue
      }
      // Painted again only when the canvas draws it at a size a fifth or more off the painting.
      // The picture under it is painted the same way, once it has loaded.
      const want = Math.min(2048, rect.width * ratio)
      const stale = (texture) => !texture || Math.abs(want / texture.image.width - 1) > 0.2
      const u = material.uniforms
      if (stale(item.texture)) {
        item.texture = paint(img, rect, ratio, gl, item.texture)
        u.uImage.value = item.texture
        u.uRadius.value = parseFloat(getComputedStyle(img).borderTopLeftRadius) || 0
      }
      if (item.under?.complete && item.under.naturalWidth && stale(item.underTexture)) {
        item.underTexture = paint(item.under, rect, ratio, gl, item.underTexture)
        u.uUnder.value = item.underTexture
        u.uHasUnder.value = 1
      }

      if (!on) {
        if (item.taken) {
          item.taken = false
          delete figure.dataset.journeyDrawn
          delete figure.dataset.journeyTaken
        }
        mesh.visible = false
        continue
      }
      const words = figure.closest("[data-words]")
      const away = words && words.dataset.words !== "up"
      const seen = away ? 0 : showing(rect, width, height)
      if (!item.taken) {
        // On screen now: handed over as it is. Off screen: it will arrive with the wipe. Taken,
        // the figure no longer shows its second picture on a hover: the lens does that.
        item.taken = true
        item.wipe = seen > 0 ? -Infinity : null
        figure.dataset.journeyTaken = ""
      }
      if (away) {
        // Its words are down: the page's own image goes with them, and comes again with the wipe.
        item.wipe = null
        item.last = null
        mesh.visible = false
        delete figure.dataset.journeyDrawn
        continue
      }
      if (item.wipe === null && seen > 0.15) item.wipe = clock

      // Drops: one each STEP px the pointer travels over the picture, never more often than the
      // ring can hold them, and a hard one where it is clicked or tapped.
      const local = (point) => point && point[0] >= rect.left && point[0] <= rect.right && point[1] >= rect.top && point[1] <= rect.bottom && [point[0] - rect.left, point[1] - rect.top]
      const over = local(pointer)
      const tapped = local(click)
      if (tapped) ride.click = null
      if (over && !item.last) item.last = over
      const travelled = over && item.last ? Math.hypot(over[0] - item.last[0], over[1] - item.last[1]) : 0
      if (tapped || (travelled >= STEP && clock - item.lastAt >= RIPPLE / DROPS)) {
        const at = tapped || over
        item.drops[nextDrop(item.dropped++)] = [at[0], at[1], clock, tapped ? 1 : Math.min(1, 0.4 + travelled / 90)]
        item.last = at
        item.lastAt = clock
      }
      if (!over) item.last = null

      // The lens: open while the mouse is over the picture, or for LENS_TAP seconds where a finger
      // tapped it (a mouse's click opens nothing more than its hover has). A lens that was shut
      // opens where it is asked; an open one follows, eased. Shutting, it stays where it was.
      if (item.under) {
        if (tapped && !ride.pointerLive) {
          item.tap = tapped
          item.held = clock + LENS_TAP
          item.timed = true
        }
        const to = over || (clock < item.held ? item.tap : null)
        if (to && !lensOpen(item.lens)) item.centre = [...to]
        else if (to) {
          const ease = 1 - Math.exp(-Math.min(delta, 0.1) * 14)
          item.centre[0] += (to[0] - item.centre[0]) * ease
          item.centre[1] += (to[1] - item.centre[1]) * ease
        }
        lensStep(item.lens, to ? lensRadius(rect.width, rect.height, parseFloat(figure.dataset.journeyLens)) : 0, delta)
        // A tap's lens is no pointer's: the scene is kept drawing until it has shut again.
        if (item.timed && clock >= item.held && !lensOpen(item.lens)) item.timed = false
        if (item.timed) stirScene()
      }

      const arriving = item.wipe === null || clock - item.wipe < WIPE
      const moving = arriving || made.lean !== 0 || rippling(item.drops, clock) || lensOpen(item.lens)
      if (moving !== ("journeyDrawn" in figure.dataset)) {
        if (moving) figure.dataset.journeyDrawn = ""
        else delete figure.dataset.journeyDrawn
      }

      // Drawn while on screen, at rest too (under the page's own image), so that the moment it
      // moves the scene already has it. A lean can carry it a little past its box.
      mesh.visible = item.wipe !== null && rect.bottom > -height * 0.1 && rect.top < height * 1.1 && rect.right > 0 && rect.left < width
      if (!mesh.visible) continue
      u.uLens.value.set(item.centre[0], item.centre[1], Math.max(0, item.lens.x))
      u.uBox.value.fromArray(canvasBox(rect, width, height))
      u.uSize.value.set(rect.width, rect.height)
      u.uLean.value = made.lean
      u.uTime.value = clock
      u.uWipe.value = item.wipe === -Infinity ? 1 : wiped(clock - item.wipe)
      const drops = u.uDrops.value
      drops.fill(0)
      item.drops.forEach((drop, index) => drop && drops.set(drop, index * 4))
    }
  })

  return <mesh geometry={made.geometry} material={made.material} visible={false} frustumCulled={false} />
}
