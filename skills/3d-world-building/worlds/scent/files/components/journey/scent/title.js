// The title, standing in the scene behind the bottle: its glass bends the letters and the water gives
// them back. The page keeps the same words as its heading (site.css hides them while these are seen).
import * as THREE from "three"
import { site } from "@/data/site"
import { holdAsset } from "../store"
import { HOME_COPY } from "../routes/copy"

const BEHIND = -0.62 // metres behind the middle of the bottle
const [HIGH, WIDE] = [1024, 2048] // px of each word's sheet
const LETTER = 620 // px of the type on it

export function TITLE(u) {
  const words = HOME_COPY.hero.title.split(" ")
  const canvas = document.createElement("canvas")
  canvas.width = WIDE
  canvas.height = HIGH * 2
  const pen = canvas.getContext("2d")
  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 8
  const across = words.map(() => 0)
  const release = holdAsset()
  const family = getComputedStyle(document.documentElement).getPropertyValue("--display").trim() || "serif"
  const type = `300 ${LETTER}px ${family}`
  // And the word etched on the bottle: the site's own name.
  const etched = document.createElement("canvas")
  etched.width = 1024
  etched.height = 512
  const mark = new THREE.CanvasTexture(etched)
  mark.anisotropy = 8
  u.uMark.value = mark
  const draw = () => {
    pen.clearRect(0, 0, canvas.width, canvas.height)
    pen.font = type
    pen.fillStyle = "#fff"
    pen.textAlign = "center"
    pen.textBaseline = "alphabetic"
    words.forEach((word, index) => {
      across[index] = pen.measureText(word).width
      pen.fillText(word, WIDE / 2, HIGH * index + HIGH * 0.72)
    })
    texture.needsUpdate = true
    const needle = etched.getContext("2d")
    needle.clearRect(0, 0, 1024, 512)
    needle.font = `400 300px ${family}`
    needle.fillStyle = "#fff"
    needle.textAlign = "center"
    needle.letterSpacing = "16px"
    needle.fillText(site.name.toLowerCase(), 512 + 8, 330)
    mark.needsUpdate = true
  }
  const ready = document.fonts ? document.fonts.load(type, words.join("")).then(() => document.fonts.ready) : Promise.resolve()
  ready.catch(() => {}).then(draw).finally(release)
  u.uLetters.value = texture
  u.uBehind.value = BEHIND

  // One sheet for the two words, each put where uWord says.
  const geometry = new THREE.BufferGeometry()
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 1].flatMap((word) => corners.flatMap(([x, y]) => [x, y, word])), 3))
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    vertexShader: /* glsl */ `
uniform vec4 uWord[2];
uniform float uBehind;
varying vec2 vUv1;
void main() {
  vec4 word = position.z < 0.5 ? uWord[0] : uWord[1];
  vUv1 = vec2(position.x * 0.5 + 0.5, (position.y * 0.5 + 0.5 + (position.z < 0.5 ? 1.0 : 0.0)) * 0.5);
  gl_Position = projectionMatrix * viewMatrix * vec4(word.xy + position.xy * word.zw, uBehind, 1.0);
  // The water does not give it back: broken letters there would only be dirt.
  if (cameraPosition.y < 0.0) gl_Position = vec4(9.0, 9.0, 9.0, 1.0);
}`,
    fragmentShader: /* glsl */ `
uniform sampler2D uLetters;
uniform vec4 uInk;
varying vec2 vUv1;
void main() {
  float here = texture2D(uLetters, vUv1).a * uInk.a;
  if (here < 0.02) discard;
  gl_FragColor = vec4(uInk.rgb, here);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  const ink = new THREE.Color("#0d2b20")
  return {
    mesh,
    step(shows, aspect) {
      mesh.visible = shows > 0.001
      const tall = aspect < 1
      // Either side of the stopper; on a phone one over the other.
      const size = tall ? 1.6 : 1.62 * Math.min(1, aspect / 1.7) // metres to an em
      const scale = size / LETTER
      const gap = 0.27
      words.forEach((_, index) => {
        const half = (across[index] * scale) / 2
        const x = tall ? 0 : (index ? 1 : -1) * (gap + half)
        const line = tall ? 3.12 - index * 1.16 : 1.36
        u.uWord.value[index].set(x, line + (0.72 - 0.5) * HIGH * scale, (WIDE * scale) / 2, (HIGH * scale) / 2)
      })
      u.uInk.value.set(ink.r, ink.g, ink.b, shows)
    },
  }
}
