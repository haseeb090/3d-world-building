// What moves on the phone's own screen: the point on the tide's curve and the water it has passed,
// the hour and the height in words, and the notice that lifts off the glass. The picture under them
// (public/product/tide.webp) leaves their places empty. All of it is drawn from the same hour the
// sea stands by (tide.js), so the screen and the water can never say two things.
import * as THREE from "three"
import { asset } from "../asset"
import { holdAsset, stirScene } from "../store"
import { BRIGHT } from "./glow"
import { plate } from "./handset"
import { DRAWN, HIGH, LOWS, NIGHT, clock, doing, heightAt } from "./tide"

// The screen's points, in the millimetres of the kit's phone: 430 of them across 64.5 mm, counted
// down from the top of the picture, which stands 4.2 mm forward of the phone's middle.
const POINT = 64.5 / DRAWN.width
const onScreen = (x, y) => [(x - DRAWN.width / 2) * POINT, 143.2 - y * POINT]
const FRONT = 4.2

// A flat piece of the screen from one point to another, its uv counted in points.
function piece([x0, y0, x1, y1], z) {
  const [[left, top], [right, foot]] = [onScreen(x0, y0), onScreen(x1, y1)]
  const flat = new THREE.PlaneGeometry(right - left, top - foot).translate((left + right) / 2, (top + foot) / 2, z)
  flat.setAttribute("uv", new THREE.Float32BufferAttribute([x0, y0, x1, y0, x0, y1, x1, y1], 2))
  return flat
}

const PASS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const LAID = { transparent: true, depthWrite: false, premultipliedAlpha: true, vertexShader: PASS }

// The water passed, its line, and the point.
const curve = () => new THREE.ShaderMaterial({
  ...LAID,
  uniforms: { uHour: { value: NIGHT[0] }, uShown: { value: 1 }, uAmber: { value: new THREE.Color("#ffb03a") } },
  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    uniform float uHour;
    uniform float uShown;
    uniform vec3 uAmber;
    const float TURN = 6.2831853 / ${(LOWS[1] - LOWS[0]).toFixed(4)};
    const float HOURS = ${((NIGHT[1] - NIGHT[0]) / DRAWN.width).toFixed(6)};
    float angle(float x) { return (${NIGHT[0].toFixed(3)} + x * HOURS - ${HIGH.toFixed(3)}) * TURN; }
    float lies(float x) { return mix(${DRAWN.low.toFixed(1)}, ${DRAWN.high.toFixed(1)}, 0.5 + 0.5 * cos(angle(x))); }
    void main() {
      float fine = max(length(fwidth(vUv)) * 0.7, 0.001);
      float now = (uHour - ${NIGHT[0].toFixed(3)}) / HOURS;
      float passed = 1.0 - smoothstep(now - fine, now + fine, vUv.x);
      float slope = 0.5 * sin(angle(vUv.x)) * TURN * HOURS * ${(DRAWN.low - DRAWN.high).toFixed(1)};
      float down = vUv.y - lies(vUv.x);
      float off = abs(down) / sqrt(1.0 + slope * slope);
      // (Premultiplied: what adds light has no share of its own.)
      vec4 sum = vec4(vec3(0.16, 0.62, 0.47) * 0.5 * exp(-max(down, 0.0) / 62.0) * smoothstep(-fine, fine, down) * (1.0 - smoothstep(now - 70.0, now + 6.0, vUv.x)), 0.0);
      float line = (1.0 - smoothstep(1.9 - fine, 1.9 + fine, off)) * passed;
      sum = mix(sum, vec4(0.94, 1.0, 0.98, 1.0), line);
      float r = distance(vUv, vec2(now, lies(now)));
      sum.rgb += uAmber * 0.5 * exp(-r * r / 700.0);
      sum = mix(sum, vec4(1.0), 1.0 - smoothstep(15.0 - fine, 15.0 + fine, r));
      sum = mix(sum, vec4(uAmber, 1.0), 1.0 - smoothstep(10.4 - fine, 10.4 + fine, r));
      gl_FragColor = vec4(sum.rgb * ${BRIGHT.toFixed(2)}, sum.a) * uShown;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})

// The hour, large, and what the water is doing: set on a canvas in the page's own face.
const PAPER = { width: 390, height: 252, dots: 2 }
function words() {
  const canvas = document.createElement("canvas")
  canvas.width = PAPER.width * PAPER.dots
  canvas.height = PAPER.height * PAPER.dots
  const pen = canvas.getContext("2d")
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  const face = getComputedStyle(document.body).fontFamily
  let said = ""
  let last = 0
  // Every figure stands in a place as wide as a nought, so the hour does not shake as it runs.
  const figures = (text, x, y, size, weight, tight) => {
    pen.font = `${weight} ${size}px ${face}`
    pen.textAlign = "center"
    const wide = pen.measureText("0").width * tight
    for (const letter of text) {
      const place = letter === ":" ? wide * 0.46 : wide
      pen.fillText(letter, x + place / 2, letter === ":" ? y - size * 0.07 : y)
      x += place
    }
    return x
  }
  const set = (hour) => {
    last = hour
    const text = [clock(hour), `${heightAt(hour).toFixed(1)} m`, doing(hour)]
    if (text.join() === said) return
    said = text.join()
    pen.setTransform(PAPER.dots, 0, 0, PAPER.dots, 0, 0)
    pen.clearRect(0, 0, PAPER.width, PAPER.height)
    pen.fillStyle = "#f4fbfb"
    figures(text[0], 14, 16, 16, 700, 0.98)
    figures(text[0], 4, 190, 104, 600, 0.93)
    pen.textAlign = "left"
    pen.font = `600 25px ${face}`
    pen.fillText(text[1], 9, 232)
    const wide = pen.measureText(text[1]).width
    pen.globalAlpha = 0.72
    pen.font = `500 25px ${face}`
    pen.fillText(text[2], 9 + wide + 11, 232)
    pen.globalAlpha = 1
    texture.needsUpdate = true
  }
  // Set again once the face has come.
  document.fonts?.load(`600 104px ${face}`).then(() => {
    said = ""
    set(last)
    stirScene()
  }, () => {})
  return { set, texture }
}

// The notice: a card of its own, lying on the glass and then lifted off it.
const CARD = { wide: 366 * POINT, tall: 104 * POINT, x: 215, y: 104 }
function notice() {
  const group = new THREE.Group()
  const parts = plate(CARD.wide, CARD.tall, 27 * POINT, [0, 0.9], 0.24, 10)
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true })
  for (const part of parts) {
    const { position, normal } = part.attributes
    const [uv, tone] = [[], []]
    for (let index = 0; index < position.count; index++) {
      uv.push(position.getX(index) / CARD.wide + 0.5, position.getY(index) / CARD.tall + 0.5)
      // Its edges are lit from above, by the sky.
      const facing = normal.getZ(index)
      const shade = facing > 0.98 ? 1 : 0.5 + 0.3 * Math.max(0, facing) + 0.32 * normal.getY(index)
      tone.push(shade * 0.96, shade, shade * 1.02)
    }
    part.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
    part.setAttribute("color", new THREE.Float32BufferAttribute(tone, 3))
    group.add(new THREE.Mesh(part, material))
  }
  const release = holdAsset()
  new THREE.TextureLoader().loadAsync(asset("/product/notice.webp")).then((texture) => {
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    material.map = texture
    material.needsUpdate = true
    stirScene()
  }).catch((error) => console.warn(`the notice was left out: ${error?.message || error}`)).finally(release)
  for (const mesh of group.children) mesh.renderOrder = 4
  return { group, material }
}
// What it takes from the screen behind it: a soft dark place, wider the further off it hangs.
const under = () => new THREE.ShaderMaterial({
  ...LAID,
  uniforms: { uSoft: { value: 1 }, uDark: { value: 0 }, uAt: { value: new THREE.Vector2(CARD.x, CARD.y) } },
  fragmentShader: /* glsl */ `
    varying vec2 vUv;
    uniform float uSoft;
    uniform float uDark;
    uniform vec2 uAt;
    void main() {
      vec2 past = abs(vUv - uAt) - vec2(183.0, 52.0) + 27.0;
      float off = length(max(past, 0.0)) + min(max(past.x, past.y), 0.0) - 27.0;
      gl_FragColor = vec4(0.0, 0.0, 0.0, uDark * (1.0 - smoothstep(-uSoft, uSoft, off)));
    }
  `,
})

export function createLive() {
  const group = new THREE.Group()
  group.matrixAutoUpdate = false
  const line = new THREE.Mesh(piece([0, 372, DRAWN.width, 900], FRONT + 0.02), curve())
  const text = words()
  const [left, top] = [20, 20]
  const says = piece([left, top, left + PAPER.width, top + PAPER.height], FRONT + 0.03)
  says.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2))
  const said = new THREE.Mesh(says, new THREE.MeshBasicMaterial({ map: text.texture, transparent: true, depthWrite: false }))
  const card = notice()
  const dark = new THREE.Mesh(piece([0, 0, DRAWN.width, 330], FRONT + 0.04), under())
  for (const mesh of [line, said, dark]) mesh.renderOrder = 2
  group.add(line, said, dark, card.group)
  return {
    group,
    // `screen` is the kit's own mesh; `shown` how much of the tide's picture is up (0 to 1);
    // `show` and `off` how far the notice has come down, and how far it has lifted (0 to 1).
    step(screen, hour, shown, { show = 0, off = 0 }) {
      group.visible = shown > 0.001 || show > 0.001
      if (!group.visible) return
      group.matrix.copy(screen.matrixWorld)
      group.matrixWorldNeedsUpdate = true
      line.visible = said.visible = shown > 0.001
      line.material.uniforms.uHour.value = hour
      line.material.uniforms.uShown.value = shown
      said.material.opacity = shown
      said.material.color.setScalar(BRIGHT)
      if (shown > 0.001) text.set(hour)
      card.group.visible = dark.visible = show > 0.001
      const [x, y] = onScreen(CARD.x, CARD.y - 46 * (1 - show))
      card.group.position.set(x, y + off * 4, FRONT + 0.4 + off * 54)
      card.group.scale.setScalar(0.94 + 0.06 * show + 0.16 * off)
      card.group.rotation.y = -0.5 * off // it turns to whoever it is for
      card.material.opacity = show
      card.material.color.setScalar(1.04)
      dark.material.uniforms.uAt.value.set(CARD.x, CARD.y - 46 * (1 - show) + 10 + 26 * off)
      dark.material.uniforms.uSoft.value = 12 + 60 * off
      dark.material.uniforms.uDark.value = show * (0.55 - 0.2 * off)
    },
    dispose() {
      text.texture.dispose()
      card.material.map?.dispose()
    },
  }
}
