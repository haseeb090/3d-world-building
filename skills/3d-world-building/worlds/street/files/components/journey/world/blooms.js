// What the florist sells: each kind is one bunch as it stands in its vase, its foot at the water, or
// one plant in its pot. rooms.js says where they stand, and world.js sets them down.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { fern, flowers, grow, leaf, tree } from "./flora.js"

const mix = (a, b, t) => a + (b - a) * t
const tint = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`

// Stems leaning out from the middle, each with a head drawn upright at the end of it.
function bunch(seed, { stems, tall = 0.34, spread = 0.3, dome = 0.32, stalk = "#4c7a3c", blades = 0 }, head) {
  const random = seeded(seed * 131 + 7)
  const b = createBuilder({ sway: true })
  for (let stem = 0; stem < stems; stem++) {
    const a = stem * 2.4 + random() * 0.6
    const out = Math.sqrt((stem + 0.3) / stems)
    const up = tall * (1 - dome * out * out) * mix(0.92, 1.08, random())
    const [x, z] = [(Math.cos(a) * out * spread) / 2, (Math.sin(a) * out * spread) / 2]
    b.tube([[x * 0.25, -0.05, z * 0.25], [x * 0.6, up * 0.5, z * 0.6], [x, up, z]], 0.0032, { steps: 3, sides: 3, color: stalk })
    b.group({ at: [x, up, z], turn: [out * 0.55, Math.PI / 2 - a, 0] }, () => head(b, random, up))
  }
  for (let blade = 0; blade < blades; blade++) grow(b, leaf({ length: tall * mix(0.6, 0.85, random()), width: 0.04, curl: 0.5, steps: 2, color: "#2f6438", tip: "#7fae5a", twice: false }), { at: [0, -0.02, 0], turn: [-1.15 - 0.2 * random(), blade * 2.4, 0] })
  return b.geometry()
}

const tulip = (color, foot) => (b) => b.lathe([[0.003, -0.003], [0.018, 0.003], [0.027, 0.021], [0.026, 0.041], [0.016, 0.06], [0.004, 0.05]], { sides: 6, color, rough: 0.45, through: 0.4, paint: (_, y) => (y < 0.012 ? foot : color) })
// Small florets of four petals, set close all over a ball.
const puff = (r, one, two) => (b, random) => {
  b.ball(r * 0.86, { rough: 0.8, color: tint(two, "#35502f", 0.5) })
  const [points, normals, colours] = [[], [], []]
  const [out, side, up] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  for (let floret = 0; floret < 34; floret++) {
    const y = 1 - (1.72 * (floret + 0.5)) / 34
    const round = Math.sqrt(1 - y * y)
    out.set(Math.cos(floret * 2.4) * round, y, Math.sin(floret * 2.4) * round)
    side.set(-out.z, 0, out.x).normalize().applyAxisAngle(out, random() * 1.6)
    const size = r * mix(0.36, 0.46, random())
    const colour = new THREE.Color(tint(one, two, random())).toArray()
    for (let petal = 0; petal < 4; petal++) {
      up.crossVectors(out, side)
      const at = (along, across, lift) => out.clone().multiplyScalar(r * lift).addScaledVector(side, along * size).addScaledVector(up, across * size)
      for (const corner of [at(0, 0, 0.93), at(0.56, -0.44, 1.02), at(1, 0, 0.97), at(0, 0, 0.93), at(1, 0, 0.97), at(0.56, 0.44, 1.02)]) {
        points.push(...corner.toArray())
        normals.push(...out.clone().addScaledVector(side, 0.45).normalize().toArray())
        colours.push(...colour)
      }
      side.applyAxisAngle(out, Math.PI / 2)
    }
  }
  const florets = new THREE.BufferGeometry()
  for (const [name, values] of [["position", points], ["normal", normals], ["uv", points.slice(0, (points.length / 3) * 2).fill(0)]]) florets.setAttribute(name, new THREE.Float32BufferAttribute(values, name === "uv" ? 2 : 3))
  b.add(florets, { rough: 0.7, through: 0.3, colours })
}
// Petals wrapped close, one inside another.
const rose = (color, deep) => (b) => b.lathe([[0.002, -0.006], [0.021, 0], [0.034, 0.015], [0.036, 0.031], [0.029, 0.038], [0.025, 0.024], [0.021, 0.037], [0.015, 0.043], [0.011, 0.03], [0.006, 0.039], [0.001, 0.036]], { sides: 8, color, rough: 0.5, through: 0.3, paint: (x, y, z) => (y < 0.026 && Math.hypot(x, z) < 0.03 ? deep : color) })
const spire = (one, two) => (b, random) => {
  for (let place = 0; place < 17; place++) {
    const t = place / 16
    const [a, r] = [place * 2.4, mix(0.007, 0.028, t)]
    b.ball(mix(0.007, 0.017, Math.sqrt(t)), { at: [Math.cos(a) * r, 0.09 - 0.26 * t, Math.sin(a) * r], detail: 0, rough: 0.6, through: 0.3, color: tint(one, two, t * 0.7 + 0.3 * random()) })
  }
}
const spray = (one, two) => (b, random) => {
  for (let ball = 0; ball < 13; ball++) b.ball(mix(0.007, 0.012, random()), { at: [(random() - 0.5) * 0.11, (random() - 0.7) * 0.13, (random() - 0.5) * 0.11], detail: 0, color: tint(one, two, random()), rough: 0.7, through: 0.3 })
}
const rounds = (color, tip) => (b, random, up) => {
  for (let pair = 0; pair < 8; pair++) for (const side of [0, Math.PI]) grow(b, leaf({ length: 0.03 + 0.004 * pair, width: 0.036 + 0.003 * pair, curl: 0.1, steps: 1, color, tip, twice: false }), { at: [0, -pair * up * 0.1, 0], turn: [-0.45, pair * 1.57 + side, 0] })
}
// A fern in a hanging basket, with long shoots over its edge.
function trailing() {
  const random = seeded(77)
  const b = createBuilder({ sway: true })
  b.keep(fern({ seed: 4, fronds: 11, length: 0.34, colors: ["#2c5a2c", "#8fb859"] }))
  for (let shoot = 0; shoot < 9; shoot++) {
    const a = shoot * 0.698 + random() * 0.3
    const long = mix(0.25, 0.62, random())
    for (let place = 0; place < 11; place++) {
      const u = place / 10
      const r = 0.15 + 0.05 * Math.sin(Math.min(1, u * 2) * 1.57)
      grow(b, leaf({ length: 0.05, width: 0.045, curl: 0.3, steps: 1, color: "#2f6a3a", tip: "#9cc46a", twice: false }), { at: [Math.cos(a) * r, 0.02 - u * u * long, Math.sin(a) * r], turn: [0.9, Math.PI / 2 - a + (place % 2 ? 0.7 : -0.7), 0] })
    }
  }
  return b.geometry()
}

export const BLOOMS = {
  puffs: () => bunch(1, { stems: 6, tall: 0.22, spread: 0.3 }, puff(0.066, "#fbf6e6", "#dfe8c4")),
  blues: () => bunch(2, { stems: 6, tall: 0.22, spread: 0.3 }, puff(0.064, "#bfe0ea", "#5fa3c4")),
  creams: () => bunch(3, { stems: 13, tall: 0.25, spread: 0.32 }, rose("#fbf0d2", "#e0c27a")),
  ambers: () => bunch(4, { stems: 13, tall: 0.25, spread: 0.32 }, rose("#f6b02c", "#b86a10")),
  whites: () => bunch(5, { stems: 12, tall: 0.36, spread: 0.34, blades: 7 }, tulip("#fdf8e8", "#a9bf6a")),
  yellows: () => bunch(6, { stems: 12, tall: 0.36, spread: 0.34, blades: 7 }, tulip("#f9d23a", "#a3a93a")),
  spires: () => bunch(7, { stems: 7, tall: 0.52, spread: 0.3 }, spire("#9fd4e6", "#2c6fb0")),
  sprays: () => bunch(8, { stems: 11, tall: 0.38, spread: 0.36, stalk: "#6d8f56" }, spray("#ffe27a", "#eeb01e")),
  rounds: () => bunch(9, { stems: 8, tall: 0.42, spread: 0.34, stalk: "#7b9a7c" }, rounds("#5f8f80", "#b4d0bd")),
  suns: () => flowers({ seed: 5, stems: 6, height: 0.44, spread: 0.34, color: "#f8b51e", middle: "#2f1c0c", size: 0.085, petals: 13 }),
  ferns: () => fern({ seed: 2, fronds: 11, length: 0.42, colors: ["#2c5a2c", "#8fb859"] }),
  baskets: trailing,
  fig: () => tree({ seed: 5, height: 1.75, spread: 1.0, clear: 0.3, trunk: 0.05, leaves: 130, leaf: 0.17, colors: ["#1f4f30", "#7fae5c"], bark: "#6b5a44" }),
}
