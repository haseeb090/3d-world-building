# A whole product site: a tonic on stones at the tide line

Saltmarsh is an invented tonic of samphire, lime and sea salt. Five beats: the can at the opening, close to its cold wall, its top as
it opens, the range, and the case to order. Read it for how the parts fit together and for what a set needs. **Do not give an owner this site
with the names changed**: the place, the colours, the props, the drawing on the can and the order of the views all come from what
is sold.

What to notice:

- **Measures first.** The can's foot is at `[0, 0.75, 0.1]`, the stone's top is at 0.75, the camera's keys are written round 1.3 to 1.9. One
  unit is ten centimetres throughout.
- **The set says where it comes from**: cut stone, shallow water, samphire grown from beads along the stones, limes whole and cut.
- **One light and a shadow of leaves.** The branch that throws it is out of every view.
- **The range is drawn from one drawing** in three sets of colours, at each pack's own size.
- **The drops keep off the name** and off the line under it: `words`, measured on the drawing.
- **What moves**: the water, the can's tab with the scroll, and the can, which turns to the lens for the close view and by the visitor's hand.
- **On a phone** the range passes by, from the carton to the bottle: a tall window cannot take in all three (`focus` in `Home.js`).
- It needs these files besides its own: the engine, the light and picture files, `build.js`, `surface.js`, `patterns.js` (plaster, concrete,
  rock, leather), `ground.js` (for `boulder` and what `plants.js` takes from it), `plants.js` (for the branch), `water.js`, `product.js`, `studio.js` and
  `Turn.js`.

**`components/journey/theme.js`**

```js
// A studio: one hard warm light from the left as from a high window, and a wall in the drink's own colour.
export const theme = {
  sun: { from: [-0.62, 0.78, 0.5], color: "#fff0d6", power: 5 },
  sky: { top: "#cfe4df", low: "#a9d0c8", glow: "#fff0cf", power: 0.42, clouds: 0, stars: 0 },
  ground: "#8fb5a8",
  air: { far: 4000, mist: 0, top: 10 },
  picture: { exposure: 1, contrast: 1.08, colour: 1.08, dark: "#f0fbff", light: "#fffaf0", bloom: 0.4, corners: 0.95, reach: 0.4, frame: 0.3, lens: true },
}
```

**`components/journey/Home.js`**

```js
"use client"

import Journey from "./Journey"
import Turn from "./Turn"
import { key, smooth, stop, timeline } from "./rail"

const beats = [
  {
    name: "tide",
    chapter: "The tonic",
    words: (
      <>
        <Turn label="The can. The arrow keys turn it." />
        <h1>Tonic from the tide line</h1>
        <p>Samphire, lime and sea salt in a dry, sparkling tonic. Nothing sweet about it.</p>
      </>
    ),
  },
  {
    name: "cold",
    chapter: "Cold",
    words: (
      <>
        <h2>Cut at low water</h2>
        <p>The samphire is picked by hand between two tides and steeped the same day, while it still snaps.</p>
      </>
    ),
  },
  {
    name: "open",
    chapter: "Open",
    side: "right",
    words: (
      <>
        <h2>Green, then salt, then gone</h2>
        <p>Fine bubbles, a long dry finish, and a smell like the sea wall after rain.</p>
      </>
    ),
  },
  {
    name: "range",
    chapter: "The range",
    side: "top",
    words: (
      <>
        <h2>Can, bottle or four to carry</h2>
      </>
    ),
  },
  {
    name: "order",
    chapter: "Order",
    words: (
      <>
        <Turn label="The can. The arrow keys turn it." />
        <h2>A case of twelve, £26</h2>
        <p>Sent cold on Mondays and Thursdays. Keep it that way.</p>
        <a className="button" href="mailto:orders@example.com">Order a case</a>
      </>
    ),
  },
]
const at = timeline(beats)

const camera = [
  key(at("tide"), [-1.1, 1.62, 5.2], [-0.94, 1.3, 0], 30),
  ...stop([-1.05, 1.62, 2.05], [-0.92, 1.54, 1.95], [-0.42, 1.51, 0.1], 32, at("cold", 0.3), at("cold", 0.8)),
  ...stop([0.6, 2.92, 1.98], [0.55, 2.82, 1.84], [0.44, 1.92, 0.05], 32, at("open", 0.25), at("open", 0.85)),
  ...stop([-0.35, 2.1, 10.2], [0.05, 2.0, 9.7], [-0.38, 2.4, -1], 32, at("range", 0.3), at("range", 0.8)),
  ...stop([3.6, 1.2, 5.4], [3.75, 1.25, 5.6], [-1.2, 1.55, -0.4], 32, at("order", 0.45), at("order", 1)),
]
// What the lens is set on, and how soft the rest goes. Along the range it passes from the carton to the bottle: a tall
// window cannot take in all three, and its camera follows what the lens is set on.
const focus = (t) => {
  if (t > 3 && t < 4) {
    const along = -2.7 + 5.1 * smooth(3.25, 3.85, t)
    return { at: [along, 1.6, -1], tall: [along, 2.7, -1], soft: 0.4 } // (and all of it lower down a phone, under the header)
  }
  if (t > 2 && t < 3) return { at: [0, 1.88, 0.2], tall: [0, 1.45, 0.2], soft: 0.85 } // (the lid higher up a phone, clear of the words)
  if (t > 1 && t < 2) return { at: [0, 1.4, 0.4], tall: [0, 1.34, 0.1], soft: 0.85 } // (and the foot of the can)
  return { at: [0, 1.4, 0.4], tall: [0, 1.4, t < 2 ? 0.1 : 0.4], soft: 0.85 } // (a phone turned to the middle of the can, not to its face)
}

const journey = { beats, camera, focus, quickest: 0.9 }
export default function Home() {
  return <Journey journey={journey} />
}
```

**`components/journey/world/index.js`**

```js
// Saltmarsh: a tonic on stones at the tide line, in a studio. One unit is ten centimetres.
import * as THREE from "three"
import { builder, seeded } from "./build"
import { boulder } from "./ground"
import { leafMaterial, barkMaterial, tree } from "./plants"
import { MM, createProduct, drawn, typeOf } from "./product"
import { softboxes } from "./studio"
import { createStuff, drawPatterns } from "./surface"
import { createWater } from "./water"

const PALETTE = {
  wall: { is: "plaster", color: "#1d9d96", size: 14, bump: 0.7 },
  stone: { is: "concrete", color: "#d3c09a", size: 2.6, bump: 0.8 },
  rock: { is: "rock", color: "#a3967c", size: 3, bump: 0.6 },
  samphire: { color: "#7fa84a", rough: 0.38, coat: 0.5 },
  lime: { is: "leather", color: "#86a92e", rough: 0.42, coat: 0.35, size: 2.4, bump: 0.9 },
}
const SEA = "#0b4a50"
const FOAM = "#f6f1da"
const SUN = "#f6c92f"

// ---- The artwork, drawn in millimetres: the sun on the water, samphire before it, and the name.
function sprig(pen, x, y, tall, lean, width) {
  const joints = Math.round(tall / (width * 1.9))
  pen.lineCap = "round"
  pen.lineWidth = width
  for (let joint = 0; joint < joints; joint++) {
    const [dx, dy] = [Math.sin(lean) * width * 1.9, -Math.cos(lean) * width * 1.9]
    pen.beginPath()
    pen.moveTo(x + dx * 0.28, y + dy * 0.28)
    pen.lineTo(x + dx * 0.72, y + dy * 0.72)
    pen.stroke()
    ;[x, y] = [x + dx, y + dy]
    if (joint > 1 && joint % 2 === 0 && joint < joints - 1) for (const side of [-1, 1]) sprig(pen, x, y, (joints - joint) * width * 1.15, lean + side * 0.62, width * 0.86)
    pen.lineWidth = width
    lean *= 0.94
  }
}
function front(pen, x, y, size, { ink, sun, leaf, family }) {
  pen.save()
  pen.translate(x, y)
  pen.scale(size / 100, size / 100)
  pen.fillStyle = sun
  pen.beginPath()
  pen.arc(0, 27, 17, 0, 7)
  pen.fill()
  pen.strokeStyle = ink
  for (let line = 0; line < 5; line++) {
    pen.lineWidth = 0.9
    pen.beginPath()
    for (let at = -30 + line * 3; at <= 30 - line * 3; at += 1) pen.lineTo(at, 33 + line * 3.4 + 0.55 * Math.sin(at * 0.7 + line * 2))
    pen.stroke()
  }
  pen.strokeStyle = leaf
  for (const [at, tall, lean, width] of [[-16, 36, -0.1, 1.9], [-9, 24, 0.12, 1.6], [13, 31, 0.1, 1.8], [19, 21, 0.16, 1.5], [4, 17, -0.08, 1.4]]) sprig(pen, at, 51, tall, lean, width)
  pen.fillStyle = ink
  pen.textAlign = "center"
  pen.font = `700 23px ${family}`
  pen.letterSpacing = "-0.8px"
  pen.fillText("Salt", 0, 71)
  pen.fillText("marsh", 0, 88)
  pen.font = `600 4.1px ${family}`
  pen.letterSpacing = "0px"
  pen.fillText("Samphire and lime tonic", 0, 96.5)
  pen.restore()
}

export default async function createWorld({ lite, renderer }) {
  const group = new THREE.Group()
  const stuff = createStuff(PALETTE, { lite })
  const b = builder(stuff)
  const random = seeded(5)
  const family = await typeOf("--display", 700)

  // The wall, drawn round the back in one curve, and the water it stands in.
  b.skin([-0.2, 8, 17, 26].map((y) => Array.from({ length: 13 }, (_, step) => [19 * Math.sin((0.5 - step / 12) * 3), y, 3 - 19 * Math.cos((0.5 - step / 12) * 3)])), { is: "wall" })
  const water = createWater(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), { deep: "#0d5552", ripple: 0.55, lite })
  group.add(water.mesh)

  // Cut stones to stand things on, and the rough ones they were cut from.
  b.box(2.9, 1.1, 2.5, { is: "stone", at: [0, -0.35, 0], turn: 0.16, edge: 0.05 })
  b.box(2.3, 2.1, 2.2, { is: "stone", at: [2.5, -0.35, -1.9], turn: -0.22, edge: 0.05 })
  b.box(3.4, 1.35, 2.6, { is: "stone", at: [-3.1, -0.35, -2.5], turn: 0.3, edge: 0.05 })
  for (const [x, z, size, seed] of [[1.95, 0.55, 0.62, 2], [0.62, 1.72, 0.34, 5], [2.5, 1.1, 0.28, 8], [-4.9, -0.7, 0.9, 11], [4.5, -0.9, 0.85, 3], [-1.35, -2.1, 0.5, 6], [-1.1, -4.4, 0.9, 9]]) {
    b.add(boulder(seed), { is: "rock", at: [x, -size * 0.2, z], turn: seed, scale: size })
  }

  // Samphire, in beads: along the stones, where the water is shallow.
  const bead = new THREE.SphereGeometry(1, 10, 8)
  function grow(at, tall, lean, width) {
    const joints = Math.round(tall / (width * 3.1))
    const way = new THREE.Vector3(lean[0], 1, lean[1]).normalize()
    const place = new THREE.Vector3(...at)
    const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way), "YXZ")
    for (let joint = 0; joint < joints; joint++) {
      place.addScaledVector(way, width * 3.1)
      b.add(bead, { is: "samphire", at: place.toArray(), turn: [turn.x, turn.y, turn.z], scale: [width, width * 1.75, width], tint: joint > joints - 3 ? "#ffd9a0" : "#ffffff" }, [0.1, 0.1])
      if (joint > 0 && joint % 2 === 1 && joint < joints - 1 && width > 0.026) {
        const round = random(0, 6.28)
        for (const side of [0, Math.PI]) grow(place.toArray(), (joints - joint) * width * 2, [way.x + Math.cos(round + side) * 0.62, way.z + Math.sin(round + side) * 0.62], width * 0.84)
      }
    }
  }
  for (const [x, z, tall] of [[0.4, 1.6, 0.8], [0.88, 1.68, 0.6], [-1.62, -1.15, 1.1], [1.62, -0.5, 0.9], [1.78, 0.02, 0.7], [-4.2, -0.9, 1.1], [3.9, -0.6, 1]]) {
    for (let stem = 0; stem < 2; stem++) grow([x + random(-0.12, 0.12), -0.12, z + random(-0.12, 0.12)], tall * random(0.8, 1.1), [random(-0.2, 0.2), random(-0.12, 0.2)], 0.036)
  }

  // Limes, whole and cut.
  const lime = [[0, -0.27], [0.05, -0.262], [0.13, -0.235], [0.215, -0.14], [0.245, 0], [0.215, 0.14], [0.13, 0.235], [0.06, 0.262], [0.035, 0.288], [0, 0.292]]
  b.turned(lime, { is: "lime", at: [1.24, 0.99, -0.42], turn: [1.35, 1.9, 0.3], flowing: true })
  b.turned(lime, { is: "lime", at: [2.0, 0.08, 1.35], turn: [1.2, -0.7, 0], flowing: true })
  const cut = drawn([48, 48], (pen) => {
    pen.translate(24, 24)
    for (const [radius, tone] of [[24, "#6f9426"], [23.2, "#e9efc0"], [21, "#dbe79c"]]) (pen.fillStyle = tone), pen.beginPath(), pen.arc(0, 0, radius, 0, 7), pen.fill()
    for (let part = 0; part < 10; part++) {
      pen.save()
      pen.rotate((part / 10) * 6.2832 + random(-0.04, 0.04))
      const flesh = pen.createRadialGradient(0, 0, 2, 0, 0, 20)
      flesh.addColorStop(0, "#d6e78c")
      flesh.addColorStop(1, "#a9ca4c")
      pen.fillStyle = flesh
      pen.beginPath()
      pen.moveTo(0, -1.6)
      pen.quadraticCurveTo(5.9, -13, 5.2, -18.2)
      pen.quadraticCurveTo(0, -21.6, -5.2, -18.2)
      pen.quadraticCurveTo(-5.9, -13, 0, -1.6)
      pen.fill()
      pen.strokeStyle = "rgb(238 246 190 / 0.75)"
      for (let line = 0; line < 26; line++) {
        const [at, far] = [random(-0.24, 0.24), random(5, 17)]
        pen.lineWidth = random(0.12, 0.34)
        pen.beginPath()
        pen.moveTo(Math.sin(at) * far, -Math.cos(at) * far)
        pen.lineTo(Math.sin(at * 1.06) * (far + 2.4), -Math.cos(at * 1.06) * (far + 2.4))
        pen.stroke()
      }
      pen.restore()
    }
  })
  const half = new THREE.Group()
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.245, 48, 16, 0, 6.2832, Math.PI / 2, Math.PI / 2), stuff.lime)
  shell.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(shell.geometry.attributes.position.count * 3).fill(1), 3))
  half.add(shell, new THREE.Mesh(new THREE.CircleGeometry(0.244, 48).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ map: cut, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.25 })))
  half.position.set(0.98, 0.93, 0.36)
  half.rotation.set(1.02, -0.45, 0.15)
  half.traverse((part) => part.isMesh && (part.castShadow = part.receiveShadow = true))
  b.keep(half)
  group.add(b.done())

  // A branch between the lamp and the wall: only its shadow is seen.
  const branch = tree({ seed: 6, high: 7, spread: 0.9, size: 1.5, cards: 170 })
  for (const [geometry, material] of [[branch.wood, barkMaterial("#554433")], [branch.leaves, leafMaterial("#6d8a3a")]]) {
    const shade = new THREE.Mesh(geometry, material)
    shade.position.set(-11, 12.5, -8)
    shade.rotation.set(0.3, 0, -1.1)
    shade.castShadow = true
    shade.userData.fine = true
    group.add(shade)
  }

  // The range, each from the same drawing in its own colours.
  const dark = { ink: FOAM, sun: SUN, leaf: "#93bf62", family }
  const can = createProduct("can", {
    cold: true,
    words: [[79, 52, 50, 18], [70, 70, 68, 19], [78, 90, 52, 5.5]], // the name, and the line under it
    finish: { cap: { is: "aluminium", color: "#dfe6e4" } },
    label: drawn([208, 100], (pen, w, h) => {
      pen.fillStyle = SEA
      pen.fillRect(0, 0, w, h)
      for (const x of [w / 2, 0, w]) front(pen, x, 1, 96, dark)
    }, lite ? 8 : 16),
  })
  const bottle = createProduct("bottle", {
    drink: "#d9dc8e", lite, cold: true,
    finish: { cap: { is: "plastic", color: SUN } },
    label: drawn([190, 70], (pen, w, h) => {
      pen.fillStyle = FOAM
      pen.fillRect(0, 0, w, h)
      for (const x of [w / 2, 0, w]) front(pen, x, 1, 67, { ink: SEA, sun: SUN, leaf: "#5f8f45", family })
    }, lite ? 8 : 14),
  })
  const [wide, high] = [134, 120]
  const carton = createProduct("carton", {
    size: [wide, high, wide],
    label: drawn([4 * wide, high + 2 * wide], (pen, w, h) => {
      pen.fillStyle = SUN
      pen.fillRect(0, 0, w, h)
      for (const face of [0, 1, 2, 3]) front(pen, (face + 0.5) * wide, wide + 4, high - 8, { ink: SEA, sun: FOAM, leaf: "#3f8060", family })
    }, lite ? 3 : 6),
  })
  for (const [product, at, turn] of [[can, [0, 0.75, 0.1], -0.12], [bottle, [2.5, 1.75, -1.85], -0.3], [carton, [-3.1, 1, -2.5], 0.42]]) {
    product.group.scale.setScalar(MM)
    product.group.position.set(...at)
    product.group.rotation.y = turn
    product.group.userData.subject = product === can
    group.add(product.group)
  }
  group.add(softboxes([0, 0.75, 0], 1.6))

  let turned = 0
  await drawPatterns(renderer, lite)
  return {
    group,
    // Where the light is worked out: two corners of the set, how many probes each way, where what shines looks from.
    place: { min: [-8, -0.5, -7], max: [8, 7.5, 7], cells: [8, 5, 7], eye: [0, 1.35, 0.1], sharp: 512 },
    reach: 26, // the wider this is, the softer the shadows
    step({ time, delta, t, ride }) {
      water.time.value = time
      can.open(THREE.MathUtils.smoothstep(t, 2.28, 2.62))
      // It turns to whoever is looking, close to as well, so that its name can be read whole; and by the hand that takes hold of it.
      turned += ((ride.told.turn || 0) - turned) * (ride.still ? 1 : 1 - Math.exp(-9 * delta))
      const close = THREE.MathUtils.smoothstep(t, 0.7, 1.25) - THREE.MathUtils.smoothstep(t, 1.85, 2.3)
      can.group.rotation.y = -0.12 - 0.3 * close + 0.7 * THREE.MathUtils.smoothstep(t, 3.85, 4.5) + turned
    },
  }
}
```

**`app/layout.js`**

```js
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google"
import Link from "next/link"
import Stage from "@/components/journey/Stage"
import "@/components/journey/journey.css"
import "./globals.css"

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--display", axes: ["opsz", "wdth"] })
const text = Instrument_Sans({ subsets: ["latin"], variable: "--text" })

export const metadata = {
  title: "Saltmarsh: samphire and lime tonic",
  description: "A dry, sparkling tonic from the tide line, made with samphire, lime and sea salt.",
}
export const viewport = { themeColor: "#0c3f42" }

export default function Layout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${text.variable}`}>
      <body>
        <Stage />
        <header className="site-header">
          <Link href="/#top" className="site-name">Saltmarsh</Link>
          <Link href="/#order" className="site-order">Order a case</Link>
        </header>
        {children}
        <footer className="site-footer">
          <p>Saltmarsh, samphire and lime tonic</p>
          <p>Sent cold, Mondays and Thursdays</p>
          <a href="mailto:orders@example.com">orders@example.com</a>
        </footer>
      </body>
    </html>
  )
}
```

**`app/globals.css`**

```css
:root {
  --ink: #f8f6e4;
  --ground: #0c3f42;
  --shade: rgb(4 34 37 / 0.73);
  --poster: 82% 50%; /* the can, for a narrow window that shows the still picture */
  --sun: #f6cf3c;
  --edge: clamp(1.25rem, 5vw, 5rem);
}
* { box-sizing: border-box; }
html { background: var(--ground); color: var(--ink); scroll-behavior: smooth; -webkit-text-size-adjust: 100%; }
body { margin: 0; isolation: isolate; font: 400 1.0625rem/1.6 var(--text), sans-serif; }
h1, h2 { margin: 0 0 1rem; font-family: var(--display), sans-serif; font-weight: 640; font-stretch: 84%; letter-spacing: -0.03em; line-height: 0.94; text-wrap: balance; }
h1 { font-size: clamp(3.1rem, min(8.3vw, 14.5vh), 8rem); }
h2 { font-size: clamp(2.1rem, min(4.8vw, 9vh), 4.2rem); }
p { margin: 0 0 1.25rem; max-width: 32ch; text-wrap: pretty; }
h1 + p { font-size: 1.2rem; }
a { color: inherit; }
.site-header { position: fixed; z-index: 2; inset: 0 0 auto; display: flex; justify-content: space-between; align-items: center; padding: 1.1rem var(--edge); }
.site-name { font: 700 1.4rem/1 var(--display), sans-serif; font-stretch: 84%; letter-spacing: -0.03em; text-decoration: none; }
.site-order, .button { padding: 0.75rem 1.25rem; border-radius: 0.5rem; background: var(--sun); color: #14302b; font-weight: 650; font-size: 1rem; line-height: 1.1; text-decoration: none; transition: background 0.2s; }
.site-order:hover, .button:hover { background: #ffe27a; }
/* After the last beat, whose words go up with the page to make room for it: so it is one slim line on a phone held on its side. */
.site-footer { position: relative; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.2rem 2rem; padding: 1.4rem var(--edge) 1.5rem; background: var(--ground); font-size: 1rem; }
.site-footer p { margin: 0; max-width: none; }
@media (max-height: 520px) { .site-footer { padding-block: 0.5rem; } }
:focus-visible { outline: 2px solid var(--sun); outline-offset: 3px; }
/* Where the can may be taken hold of: under the words, and a swipe up or down still scrolls. */
.journey-turn { position: fixed; z-index: -1; inset: 6rem 12vw 12vh 42vw; touch-action: pan-y; user-select: none; cursor: grab; }
.journey-turn:active { cursor: grabbing; }
@media (max-width: 767px) and (min-height: 521px), (max-aspect-ratio: 1) { .journey-turn { inset: 5rem 0 45vh; } }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
```

`app/page.js` is one line: `export { default } from "@/components/journey/Home"`.
