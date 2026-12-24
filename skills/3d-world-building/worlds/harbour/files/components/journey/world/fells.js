// The land over the water, too far off to walk on: each a sheet of its own, finer than the ground's
// one mesh could be out there. Ridged as ice leaves it, bare on top, with old snow in its gullies.
import * as THREE from "three"
import { noise } from "./bay.js"
import { createBuilder } from "./build.js"
import { clamp } from "./gear.js"
import { smoothstep } from "./terrain.js"
import { blend } from "./works.js"

// Ridges on the flanks of ridges: each size of them stands only where the one before stood high.
function ridged(x, z) {
  let [sum, weigh] = [0, 1]
  for (let octave = 0, scale = 1, share = 0.56; octave < 6; octave++, scale *= 2.07, share *= 0.48) {
    const crest = (1 - Math.abs(2 * noise(x * scale + octave * 19.7, z * scale - octave * 7.3) - 1)) ** 2 * weigh
    weigh = clamp(crest * 1.9)
    sum += crest * share
  }
  return sum
}

// `at` its middle, `wide` and `deep` how far it reaches from there, `high` about its top, `turn`
// which way it lies, `seed` which piece of the pattern it is cut from.
function fell(b, { at: [x, z], wide, deep, high, turn = 0, seed = 0, across = 120, back = 26, bare = true }) {
  const row = across + 1
  const lie = (column, line) => {
    const [u, v] = [(column / across) * 2 - 1, (line / back) * 2 - 1]
    const hill = Math.max(0, 1 - Math.abs(u) ** 2.2) ** 0.8 * Math.max(0, 1 - v * v) ** 0.75
    return high * (hill * (0.15 + 1.16 * ridged((u * wide) / (high * 1.9) + seed, (v * deep) / (high * 1.9) + seed * 1.7)) - 0.07)
  }
  const tops = Array.from({ length: row * (back + 1) }, (_, index) => lie(index % row, Math.floor(index / row)))
  const [run, step] = [(2 * wide) / across, (2 * deep) / back]
  const paint = (px, y, pz) => {
    const [column, line] = [Math.round(((px / wide + 1) / 2) * across), Math.round(((pz / deep + 1) / 2) * back)]
    const near = (i, j) => tops[clamp(line + j, 0, back) * row + clamp(column + i, 0, across)]
    const steep = Math.hypot((near(1, 0) - near(-1, 0)) / (2 * run), (near(0, 1) - near(0, -1)) / (2 * step))
    const own = noise.layered(px / (high * 0.22) + seed, pz / (high * 0.22), 3) - 0.5
    const up = y / high
    const ground = blend(blend("#4c5434", "#6a6640", own + 0.5), blend("#5d6264", "#3f474d", smoothstep(0.7, 1.5, steep)), bare ? smoothstep(0.12, 0.4, up + 0.35 * own) : smoothstep(0.8, 1.3, steep))
    if (!bare) return blend("#5c5b54", ground, smoothstep(1.2, 3, y))
    const hollow = ((near(2, 0) + near(-2, 0) + near(0, 1) + near(0, -1)) / 4 - y) / run
    return blend(ground, "#e6edf1", smoothstep(0.42, 0.66, up + 0.5 * own + clamp(hollow, -0.3, 0.5) * 0.8) * smoothstep(1.7, 1.0, steep))
  }
  const sheet = new THREE.PlaneGeometry(2 * wide, 2 * deep, across, back).rotateX(-Math.PI / 2)
  const points = sheet.attributes.position
  for (let index = 0; index < points.count; index++) points.setY(index, tops[index])
  sheet.computeVertexNormals()
  b.add(sheet, { at: [x, 0, z], turn, paint, is: "rock", size: high * 0.5, bump: 0.8, dark: 0.7, light: 1.2, rough: 0.95 })
}

export function fells() {
  const b = createBuilder()
  // Three ranges across the firth, and low skerries before them.
  fell(b, { at: [-300, -1230], wide: 520, deep: 190, high: 235, turn: 0.14, seed: 3.1 })
  fell(b, { at: [330, -900], wide: 420, deep: 170, high: 215, turn: -0.3, seed: 8.6 })
  fell(b, { at: [-640, -700], wide: 380, deep: 150, high: 190, turn: 0.72, seed: 14.2 })
  fell(b, { at: [-214, -500], wide: 105, deep: 26, high: 24, turn: 0.25, seed: 21.4, across: 56, back: 12, bare: false })
  fell(b, { at: [-64, -330], wide: 32, deep: 12, high: 9, turn: -0.2, seed: 27.9, across: 40, back: 10, bare: false })
  return b.geometry()
}
