// What grows and lies beside the line, where one stands close to it: dry autumn grass, bilberry gone
// red, the last flowers, boulders. Everything is set down by its place along the line and out from it.
import { PlaneGeometry } from "three"
import { createBuilder, seeded } from "./build.js"
import { bush, flowers, grass } from "./flora.js"
import { DECK, HALT, nearLine, onLine } from "./line.js"
import { HOUSE } from "./halt.js"
import { RIVER, height, river } from "./relief.js"
import { createNoise } from "./terrain.js"
import { WORN, worn } from "./track.js"

const noise = createNoise(77)

function boulder(seed) {
  const b = createBuilder()
  b.ball(1, { color: "#8f8c84", detail: 3, is: "crag", size: 2.4, scale: [1.3, 0.85, 1] })
  const made = b.geometry()
  const points = made.attributes.position
  for (let index = 0; index < points.count; index++) {
    const [x, y, z] = [points.getX(index), points.getY(index), points.getZ(index)]
    // Broken along a few flat faces.
    let push = 0.8 + 0.45 * noise.layered(x * 1.2 + seed * 5 + y, z * 1.2 + y * 0.7, 2)
    for (let face = 0; face < 7; face++) {
      const [a, c] = [seed * 1.7 + face * 2.4, Math.sin(seed * 3 + face * 5.1) * 0.8]
      const along = (Math.cos(a) * x + c * y + Math.sin(a) * z) / Math.hypot(1, c)
      if (along * push > 0.72) push = 0.72 / along
    }
    points.setXYZ(index, x * push, y * push, z * push)
  }
  made.computeVertexNormals()
  return made
}

// Whether a place is taken: rails, platform, house, the way to its door.
function taken(s, off) {
  if (Math.abs(off) < 1.95) return true
  if (s > HALT[0] && s < HALT[1] + 4 && off > 0 && off < 11.9) return true
  if (s > WORN[0] && s < WORN[1] && off > 0 && off < worn(s) - 0.35) return true
  return Math.abs(s - HOUSE.s) < 5.2 && off > 0 && off < HOUSE.off + 7.4
}

// What the larches have let fall on the platform: a pinch of needles, flat.
function fallen(seed) {
  const random = seeded(seed * 97 + 5)
  const b = createBuilder()
  for (let k = 0; k < 22; k++) {
    const far = 0.34 * random() ** 0.7
    const turn = random() * 6.28
    b.add(new PlaneGeometry(0.028 + 0.03 * random(), 0.006).rotateX(-Math.PI / 2), { at: [Math.cos(turn) * far, 0.001 + 0.003 * random(), Math.sin(turn) * far], turn: random() * 6.28, color: ["#d9a22e", "#c98722", "#e6bb52", "#a9661c"][k % 4], rough: 0.8 })
  }
  return b.geometry()
}

// Stones the river has rolled down and left on its banks, the big ones by themselves.
export function shingle() {
  const random = seeded(909)
  return [3, 4].map((seed) => ({
    geometry: boulder(seed),
    spots: Array.from({ length: 330 }, () => {
      const z = -190 + 380 * random() ** 0.8
      const x = river(z) + (random() < 0.5 ? -1 : 1) * (9 + 17 * random())
      const size = 0.14 + 1.25 * random() ** 5
      return { at: [x, height(x, z) - 0.1 * size, z], turn: [random() - 0.5, random() * 6.28, random() - 0.5], scale: size, tint: ["#ffffff", "#dfe4e4", "#c9cfd0", "#e9e6dc"][Math.floor(random() * 4)] }
    }).filter(({ at }) => at[1] > RIVER - 0.7 && at[1] < RIVER + 9),
  }))
}

export function meadow(groundAt) {
  // `out`: from how far to how far from the rails, on either side of them; and as thickly over the
  // brow at the viaduct's end, wherever it is not too steep to stand on.
  const beside = ({ count, seed, along = [152, 362], out = [1.95, 17], keep = () => 1, size, tints = ["#ffffff"], sink = 0.03, tilt = 0 }) => {
    const random = seeded(seed * 613 + 7)
    const spots = []
    const more = count * 0.38
    for (let index = 0; index < count + more; index++) {
      const brow = index >= count
      const s = brow ? 126 + random() * 26 : along[0] + random() * (along[1] - along[0])
      const off = brow ? out[0] + 1 + random() * 32 : (random() < 0.62 ? 1 : -1) * (out[0] + random() * (out[1] - out[0]))
      const [x, , z] = onLine(s, off)
      const most = size[0] + random() ** 1.6 * (size[1] - size[0])
      if (taken(s, off) || random() > keep(x, z, Math.abs(off))) continue
      if (brow && Math.hypot(groundAt(x + 1.5, z) - groundAt(x - 1.5, z), groundAt(x, z + 1.5) - groundAt(x, z - 1.5)) > 2.9) continue
      spots.push({ at: [x, groundAt(x, z) - sink * most, z], turn: tilt ? [(random() - 0.5) * tilt, random() * 6.28, (random() - 0.5) * tilt] : random() * 6.28, scale: most, tint: tints[Math.floor(random() * tints.length)] })
    }
    return spots
  }
  const strewn = () => {
    const random = seeded(404)
    return Array.from({ length: 1700 }, () => {
      const [s, off] = [HALT[0] + random() * (HALT[1] - HALT[0]), 1.7 + random() ** 0.8 * 9.4]
      const [x, , z] = onLine(s, off)
      return { at: [x, DECK + 0.002, z], turn: random() * 6.28, scale: 0.7 + 0.8 * random() }
    })
  }
  const patch = (x, z, wide, from) => (noise(x / wide + from, z / wide) > 0.52 ? 1 : 0)
  // Bilberry: with leaves as small as they are where the eye goes by, fewer and larger further off.
  const berries = beside({ count: 2600, seed: 3, out: [4.4, 20], size: [0.6, 1.5], keep: (x, z) => patch(x, z, 7, 20), tints: ["#ffffff", "#ffd2a8", "#e6b0a0", "#ffe08a"] })
  const passed = ({ at: [x, , z] }) => Math.abs(nearLine(x, z).off - 7) < 7
  return [
    { geometry: fallen(1), near: 40, spots: strewn() },
    { geometry: grass({ seed: 1, blades: 26, height: 0.3, spread: 0.8, width: 0.016, colors: ["#3f4a1c", "#a3a044", "#d2b468"] }), near: 46, spots: beside({ count: 26000, seed: 1, size: [0.6, 1.25], keep: (x, z, off) => (off < 2.4 ? 0.3 : 1), tints: ["#ffffff", "#f3e3b8", "#dfe6b8", "#ffe2b0"] }) },
    { geometry: grass({ seed: 2, blades: 14, height: 0.62, spread: 0.5, heads: 6, colors: ["#4a4c1e", "#b3a24c", "#d8b96e"] }), near: 60, spots: beside({ count: 6500, seed: 2, out: [2.7, 18], size: [0.6, 1.15], keep: (x, z) => 0.15 + 0.85 * patch(x, z, 8, 0), tints: ["#ffffff", "#ffe9bf"] }) },
    { geometry: bush({ seed: 3, height: 0.36, spread: 0.85, leaves: 560, leaf: 0.042, colors: ["#4a120e", "#c0402a"] }), near: 60, spots: berries.filter(passed) },
    { geometry: bush({ seed: 3, height: 0.42, spread: 0.95, leaves: 150, leaf: 0.09, colors: ["#4a120e", "#c0402a"] }), near: 90, spots: berries.filter((spot) => !passed(spot)) },
    { geometry: flowers({ seed: 1, color: "#fbf6e6", middle: "#e3a92f", height: 0.36, size: 0.045 }), near: 34, spots: beside({ count: 1500, seed: 4, out: [3.4, 15], size: [0.7, 1.2], keep: (x, z) => patch(x, z, 6, 40) }) },
    { geometry: flowers({ seed: 2, color: "#3f63c4", middle: "#22305e", height: 0.3, petals: 5, size: 0.05 }), near: 34, spots: beside({ count: 1300, seed: 5, out: [3.4, 14], size: [0.7, 1.2], keep: (x, z) => patch(x, z, 5, 60) }) },
    ...[1, 2].map((seed) => ({ geometry: boulder(seed), spots: beside({ count: 150, seed: 6 + seed, along: [160, 380], out: [4.6, 24], size: [0.16, 1.15], sink: 0.32, tilt: 0.6, keep: (x, z) => 0.2 + 0.8 * patch(x, z, 9, 80), tints: ["#ffffff", "#e4ddd0", "#cfd2d4"] }) })),
  ]
}
