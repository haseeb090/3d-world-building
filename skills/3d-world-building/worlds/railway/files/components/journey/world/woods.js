// The trees of these slopes, for where they are seen from: larches turned gold and dark spruce.
// Beside the line a tree is `conifer` with its twigs, spray by spray; across the gorge the same tree
// has boughs that are a hand of three broad blades, cut into twigs; and up the mountain, a few dots tall, it is
// `spire`.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"

export const GOLD = ["#5a3d0d", "#dcab3a"]
export const DARK = ["#0f1d17", "#436044"]
const TAU = Math.PI * 2

// Gathers triangles with a normal and a brightness (0 the first colour, 1 the second) at each corner.
function gather([shade, light], sways, through = 0, needles = null) {
  const [low, high, tint, out] = [new THREE.Color(shade), new THREE.Color(light), new THREE.Color(), new THREE.Vector3()]
  const [points, normals, colours, swaying, sprays] = [[], [], [], [], []]
  return {
    // `along` and `across`: where on its spray the corner is, 0 to 1 and -1 to 1 (needles.js).
    put(at, normal, bright, along = 0, across = 0) {
      points.push(...at)
      sprays.push(along, across)
      out.set(...normal).normalize()
      normals.push(out.x, out.y, out.z)
      tint.copy(low).lerp(high, Math.min(1, Math.max(0, bright)))
      colours.push(tint.r, tint.g, tint.b)
      swaying.push(0.012 * at[1] * at[1] + 0.05 * Math.hypot(at[0], at[2]) * at[1])
    },
    geometry() {
      const made = new THREE.BufferGeometry()
      made.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
      made.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
      const b = createBuilder({ sway: sways })
      b.add(made, { colours, ...(sways && { sways: swaying }), rough: 0.95, through })
      const built = b.geometry()
      if (needles) {
        built.setAttribute("aUv", new THREE.Float32BufferAttribute(sprays, 2))
        built.userData.needles = needles
      }
      return built
    },
  }
}

// A tree a metre tall. Boughs go round it by the golden angle, longest low down, each hung a little
// differently. `airy` is a larch: finer boughs held level with light between them; without it, a
// spruce, whose boughs hang and hide the trunk. `twigs` is how many stand along each bough.
export function conifer({ seed = 1, colors = DARK, spread = 0.16, boughs = 78, twigs = 0, airy = false, clear = 0.06 } = {}) {
  const random = seeded(seed * 733 + 11)
  const between = (a, b) => a + (b - a) * random()
  // How many needles a side of a spray (or twigs a side of a blade), and how much of the way between
  // them they fill at its rim.
  const { put, geometry } = gather(colors, true, airy ? 0.45 : 0.1, [twigs ? 17 : 6, airy ? 0.3 : 0.5])
  for (let side = 0; side < 3; side++) {
    const [a, c] = [(side / 3) * TAU, ((side + 1) / 3) * TAU]
    for (const [at, normal] of [[[Math.cos(a) * 0.013, 0, Math.sin(a) * 0.013], a], [[0, 0.94, 0], (a + c) / 2], [[Math.cos(c) * 0.013, 0, Math.sin(c) * 0.013], c]]) put(at, [Math.cos(normal), 0, Math.sin(normal)], airy ? 0.12 : 0.04)
  }
  const wideAt = (u) => spread * Math.min(1, u * 9 + 0.55) * (1 - u) ** (airy ? 0.78 : 0.9) + 0.01
  // Set as closely up the trunk as the boughs there are short.
  const gaps = Array.from({ length: boughs }, (_, k) => 0.35 + 0.65 * (1 - k / boughs) ** 0.8)
  const all = gaps.reduce((sum, gap) => sum + gap, 0)
  let run = 0
  for (let k = 0; k < boughs; k++) {
    run += gaps[k] / all
    const u = Math.min(0.995, run + between(-0.012, 0.012))
    const root = clear + (1 - clear) * u
    const turn = k * 2.39996 + between(-0.5, 0.5)
    const far = wideAt(u) * between(0.68, 1.24)
    const fall = airy ? between(-0.05, 0.42) : between(0.5, 0.95)
    // Which way this one catches the light.
    const [tilt, bright] = [between(-0.4, 0.4), 0.28 + 0.22 * u + between(-0.1, 0.16)]
    const hand = (swing, long, wide, up) => {
      const [c, s] = [Math.cos(turn + swing), Math.sin(turn + swing)]
      const reach = far * long
      const y = root + (swing && between(-0.022, 0.022))
      const normal = [c * 0.75 - s * tilt, airy ? 0.75 : 0.95, s * 0.75 + c * tilt]
      const low = y - reach * fall * up
      const half = reach * wide
      put([0, y + far * 0.1, 0], normal, bright - 0.26)
      put([c * reach * 0.5 + s * half, y - (y - low) * 0.42 - half * 0.5, s * reach * 0.5 - c * half], normal, bright + 0.12, 0.5, 0.5)
      put([c * reach, low, s * reach], normal, bright + 0.46, 1)
      put([0, y + far * 0.1, 0], normal, bright - 0.26)
      put([c * reach, low, s * reach], normal, bright + 0.46, 1)
      put([c * reach * 0.5 - s * half, y - (y - low) * 0.42 - half * 0.5, s * reach * 0.5 + c * half], normal, bright + 0.12, 0.5, -0.5)
    }
    if (twigs) {
      // Out along the bough, one side and then the other, shorter to the tip and hanging a little.
      const [c, s] = [Math.cos(turn), Math.sin(turn)]
      const on = (f) => [c * far * f, root + far * (0.1 * f - fall * f * f * (airy ? 0.8 : 1)), s * far * f]
      for (let j = 0; j <= twigs; j++) {
        const f = 0.16 + (0.84 * j) / twigs
        const side = j === twigs ? 0 : j % 2 ? 1 : -1
        const swing = turn + side * between(0.7, 1.05) * (1 - 0.4 * f)
        const long = far * (side ? 0.56 - 0.26 * f : 0.28) * between(0.8, 1.2)
        const [p, q] = [on(f - 0.11), on(Math.min(1, f + 0.11))]
        const base = on(f)
        const sag = airy ? between(-0.1, 0.35) : between(0.35, 0.8)
        const tipped = [base[0] + Math.cos(swing) * long, base[1] - long * sag, base[2] + Math.sin(swing) * long]
        const normal = [c * 0.55 + Math.cos(swing) * 0.3 + between(-0.3, 0.3), airy ? 0.8 : 1, s * 0.55 + Math.sin(swing) * 0.3 + between(-0.3, 0.3)]
        const lit = bright + (airy ? 0.08 : -0.1) + 0.34 * f + between(-0.12, 0.12)
        const corners = [[p, lit - 0.16, 0, -1], [tipped, lit + 0.22, 1, 0], [q, lit, 0, 1]]
        for (const [at, much, along, across] of side < 0 ? corners.toReversed() : corners) put(at, normal, much, along, across)
      }
      continue
    }
    hand(0, 1, airy ? 0.42 : 0.4, 1)
    if (u < 0.86) for (const side of [-1, 1]) hand(side * between(0.55, 0.85), between(0.62, 0.84), airy ? 0.4 : 0.38, 1.15)
  }
  return geometry()
}

// A low thing that has hold of a rock wall, a metre high and wider: a cushion of sprays that all
// turn up and out, the ones underneath dark. Dark green it is mountain pine; gold, a young birch.
// `fine` is how small its sprays are, for the ones that are seen close.
export function shrub({ seed = 1, colors = DARK, many = 150, full = 0.5, fine = 1 } = {}) {
  const random = seeded(seed * 577 + 19)
  const { put, geometry } = gather(colors, true, 0.3, [5, full])
  const [out, way, wide, at] = Array.from({ length: 4 }, () => new THREE.Vector3())
  for (let k = 0; k < many; k++) {
    const up = 1 - (k + 0.5) / many
    const turn = k * 2.39996
    const round = Math.sqrt(1 - up * up)
    out.set(Math.cos(turn) * round, up, Math.sin(turn) * round)
    // Lumps, as of several plants that have grown into one another.
    const lump = 0.78 + 0.26 * Math.sin(turn * 3 + seed) * Math.sin(up * 5 + turn) + 0.12 * (random() - 0.5)
    const deep = random() < 0.3 ? 0.62 : 1
    at.set(out.x * 0.82, out.y * 0.62 + 0.04, out.z * 0.82).multiplyScalar(lump * deep)
    way.set(out.x + random() - 0.5, out.y * 0.7 + 0.25 + 0.4 * random(), out.z + random() - 0.5).normalize()
    wide.crossVectors(way, out.set(out.x + 0.6 * (random() - 0.5), out.y, out.z + 0.6 * (random() - 0.5))).normalize().multiplyScalar((0.09 + 0.06 * random()) * fine)
    const long = (0.2 + 0.16 * random()) * fine
    const lit = (deep < 1 ? -0.12 : 0.1) + 0.42 * up + 0.24 * (random() - 0.5)
    const normal = [out.x, out.y + 0.25, out.z]
    put([at.x - wide.x, at.y - wide.y, at.z - wide.z], normal, lit, 0, -1)
    put([at.x + way.x * long, at.y + way.y * long, at.z + way.z * long], normal, lit + 0.36, 1, 0)
    put([at.x + wide.x, at.y + wide.y, at.z + wide.z], normal, lit, 0, 1)
  }
  return geometry()
}

// A far tree, a metre tall: feathers in rings, no two of a length, dark at the trunk.
export function spire({ seed = 1, colors = DARK, spread = 0.16, rings = 5, round = 5 } = {}) {
  const random = seeded(seed * 911 + 3)
  const { put, geometry } = gather(colors, false)
  for (let ring = 0; ring < rings; ring++) {
    const u = ring / rings
    const top = 1 - 0.84 * (1 - (ring + 1) / rings) ** 1.1
    const wide = spread * (1 - u) ** 0.8 + 0.015
    const turned = random() * TAU
    for (let k = 0; k < round; k++) {
      const turn = turned + ((k + 0.7 * (random() - 0.5)) / round) * TAU
      const far = wide * (0.66 + 0.7 * random())
      const low = Math.max(0.03, top - (0.36 - 0.15 * u) * (0.75 + 0.5 * random()))
      const half = 0.52 + 0.24 * random()
      const bright = 0.45 + 0.5 * random()
      const lean = 0.8 * (random() - 0.5)
      const rim = (side) => [Math.cos(turn + side * half) * far, low + side * 0.03 * lean, Math.sin(turn + side * half) * far]
      const normal = [Math.cos(turn + lean), 0.75, Math.sin(turn + lean)]
      put([0, top, 0], normal, 0.12 + 0.3 * u)
      put(rim(1), normal, bright)
      put(rim(-1), normal, bright)
    }
  }
  return geometry()
}
