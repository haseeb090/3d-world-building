// The pour by its own seconds, and the leaves in the glass: where each is, how it lies and how far it has
// opened, worked out from how far the water and the steeping have come, so a moment is the same each
// time it is come to. Plain JavaScript, so the tests can hold it.

// Where each leaf comes to rest (x, z in inside radii, y up from the floor of the glass).
const RESTS = [[-0.35, 1.66, 0.25], [0.3, 1.72, -0.15], [0.05, 1.6, 0.45], [-0.1, 1.74, -0.45], [0.55, 1.42, 0.2], [-0.58, 1.26, -0.1], [0.18, 1.08, -0.35], [-0.22, 0.9, 0.38], [0.45, 0.62, -0.25], [-0.4, 0.42, -0.3], [0.12, 0.28, 0.3], [0.5, 0.16, 0.3]]
export const LEAVES = RESTS.length
export const FULL = 1.9 // inside radii: how high the water stands when it is poured

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * t

// How far everything has come at a second of the pour. It goes on while the page rests on it, as it
// would on a table: five seconds of water, then the leaves open and their colour goes round.
export const LONG = 23
export const poured = (at) => ({
  pour: smooth(0.2, 0.7, at) * (1 - smooth(4.8, 5.3, at)),
  water: 0.35 * smooth(0.5, 5.6, at) + 0.65 * Math.min(1, Math.max(0, (at - 0.55) / 4.6)),
  steep: Math.min(1, Math.max(0, (at - 1) / (LONG - 1))),
  open: smooth(1.2, 14, at),
  stir: smooth(0.5, 1.4, at) * (1 - smooth(4.2, 10, at)),
  turned: 0.05 * at,
})

// The same numbers for a leaf on every load.
const luck = (index, which) => {
  const x = Math.sin(index * 127.1 + which * 311.7) * 43758.5453
  return x - Math.floor(x)
}

// Writes one leaf into `out`, sixteen numbers, as optics.js reads them: its middle and how far it
// reaches; the way it runs and its half length; the way its face looks and its half width; and how
// tightly it is rolled (1 / radius), twisted along its length, bent, and how far open it is (`wide`).
function lay(out, i, [x, y, z], { yaw, pitch, roll, wide, radius }) {
  const along = [Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch)]
  const flat = [-Math.cos(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.sin(yaw) * Math.sin(pitch)]
  const side = [along[1] * flat[2] - along[2] * flat[1], along[2] * flat[0] - along[0] * flat[2], along[0] * flat[1] - along[1] * flat[0]]
  const up = flat.map((value, k) => value * Math.cos(roll) + side[k] * Math.sin(roll))
  const size = 0.8 + 0.45 * luck(i, 10)
  const half = mix(0.25, 0.43, wide) * size * radius
  const broad = mix(0.15, 0.185, wide) * size * radius
  const curl = 1 / (radius * Math.exp(mix(Math.log(0.024), Math.log(0.22 + 0.5 * luck(i, 11)), wide)))
  const twist = (mix(9, 1.1 * (luck(i, 12) - 0.5), wide) / radius) * (i % 2 ? 1 : -1)
  const bend = (mix(0.5, 0.9, wide) * (luck(i, 13) - 0.35)) / radius
  out.set([x, y, z, half * 1.08, ...along, half, ...up, broad, curl, twist, bend, wide], i * 16)
}

// The leaves in the glass, metres from the middle of its foot.
//   radius, floor   the glass's inside              water  0 to 1, how full
//   open            0 to 1, how far they have opened      turned  how far the water has gone round (radians)
//   stir            0 to 1, how much the pour is still throwing them about      seconds  the clock
export function placeLeaves(out, { radius, floor, water, open, turned = 0, stir = 0, seconds = 0 }) {
  const level = water * FULL
  for (let i = 0; i < LEAVES; i++) {
    const [rx, ry, rz] = RESTS[i]
    // Dry, they lie in a heap on the floor of the glass.
    const [a, far] = [luck(i, 1) * Math.PI * 2, 0.62 * Math.sqrt(luck(i, 2))]
    const heap = [Math.cos(a) * far, 0.07 + 0.09 * (i % 3) + 0.05 * luck(i, 3), Math.sin(a) * far]
    // The water lifts each at its own moment, and none goes above it or through the floor.
    const lifted = smooth(0.03 + 0.16 * luck(i, 4), 0.3 + 0.3 * luck(i, 4), water)
    const bob = 0.02 * Math.sin(seconds * (0.21 + 0.1 * luck(i, 5)) + i * 2.1) * lifted
    const throwAbout = stir * lifted
    const swing = i * 1.7 + 5.5 * throwAbout
    const x = mix(heap[0], rx, lifted) + 0.3 * throwAbout * Math.sin(swing * 1.3 + 9 * water)
    const z = mix(heap[2], rz, lifted) + 0.3 * throwAbout * Math.cos(swing + 8 * water)
    const y = Math.min(Math.max(0.09, level - 0.1), Math.max(0.07, mix(heap[1], ry, lifted) + bob + 0.5 * throwAbout * Math.sin(swing + 11 * water) * (level / FULL)))
    const inside = Math.min(1, 0.74 / Math.max(0.74, Math.hypot(x, z)))
    const [c, s] = [Math.cos(turned * lifted), Math.sin(turned * lifted)]
    // Close under the surface it lies along it.
    const room = Math.min(1, Math.max(0.06, (level - y - 0.06) / 0.42))
    lay(out, i, [(x * c - z * s) * inside * radius, floor + y * radius, (x * s + z * c) * inside * radius], {
      radius,
      // How far open: those higher up, in the hottest of it, before the rest.
      wide: smooth(0.35 * luck(i, 6), 0.55 + 0.45 * luck(i, 6), open),
      // The way it lies: flat in the heap, any way in the water.
      yaw: luck(i, 7) * 6.283 + turned * lifted + 7 * throwAbout + 0.12 * Math.sin(seconds * 0.17 + i),
      pitch: (mix(0.1 * (luck(i, 8) - 0.5), (luck(i, 8) - 0.5) * 2.1, lifted) + 2.4 * throwAbout * Math.sin(6 * water + i)) * mix(1, room, lifted),
      roll: mix(luck(i, 9) * 6.283, ((luck(i, 9) - 0.5) * 2.2 + (i % 2 ? 1.1 : -0.5)) * room, lifted) + 4 * throwAbout * Math.cos(5 * water + i) + 0.1 * Math.sin(seconds * 0.23 + i * 1.3),
    })
  }
  return out
}

// Those in the pot have been there a while: most lie on its floor, a few still hang above them.
export function settledLeaves(out, { radius, floor, seconds = 0 }) {
  for (let i = 0; i < LEAVES; i++) {
    const hangs = i % 4 === 3
    const [a, far] = hangs ? [0.5 + 2.1 * (i >> 2) + 0.03 * seconds, 0.44] : [i * 2.399, 0.56 * Math.sqrt((i + 0.5) / LEAVES)]
    const y = hangs ? 0.40 + 0.16 * (i >> 2) + 0.012 * Math.sin(seconds * 0.23 + i) : 0.10 + 0.055 * (i % 4) + 0.05 * luck(i, 3)
    lay(out, i, [Math.cos(a) * far * radius, floor + y * radius, Math.sin(a) * far * radius], { radius: radius * 0.85, wide: 1, yaw: luck(i, 5) * 6.283, pitch: (luck(i, 8) - 0.5) * (hangs ? 1.6 : 0.9), roll: (luck(i, 9) - 0.5) * 2 })
  }
  return out
}
