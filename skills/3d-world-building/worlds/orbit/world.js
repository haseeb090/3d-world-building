// A station in orbit: a hub, a ring, wings of solar panels, and a capsule coming in to dock,
// over a planet that is painted point by point. It is here as an example of a world with no
// ground at all: no terrain, no water, one hard sun, and a sky that is black with stars (the
// "void" theme writes its one look by hand).
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres,
// y up. The station's long axis runs along z, and the home journey flies along it toward -z.
import * as THREE from "three"
import { createBuilder } from "./build.js"
import { createNoise } from "./terrain.js"

// The world's own colours: they belong to the place. The theme changes only the light on them.
const PAINT = {
  hull: "#d5dae0", hullDark: "#a9b1ba", foil: "#d8b25a", truss: "#8a929c", panel: "#1f3566", panelFrame: "#c9ced6",
  radiator: "#f4f6f8", window: "#ffe2a6", beacon: ["#ff5a4f", "#5aff9c"], port: "#3a3f48", shield: "#5b4a3a",
  ocean: "#1d4f86", deep: "#123460", shallow: "#3f8fb0", shore: "#c9b98a", land: "#5f8f4e", dry: "#b59a6a", high: "#7d7a6c",
  ice: "#eef3f7", cloud: "#f7f9fb", air: "#9fd4ff", airHigh: "#2f6fb8",
}

const noise = createNoise(31)
// Smooth noise over a sphere's surface, with no seam: three planes' worth, added.
const sphereNoise = (x, y, z, scale) => (noise.layered(x * scale, y * scale, 4) + noise.layered(y * scale + 9.1, z * scale, 4) + noise.layered(z * scale - 4.3, x * scale, 4)) / 3

export const HUB = { z: -55, from: -10, to: -100, radius: 3.5 }
export const RING = { z: -40, radius: 28 }
export const TRUSS = { z: -78, reach: 62 }
export const CAPSULE = { z: -116 }
export const PLANET = { at: [0, -6900, -900], radius: 6000 }
export const EVERYTHING = 3.9

const b = createBuilder()

// ---------------------------------------------------------------- the planet
// One ball, coloured at each of its points by where on the sphere that point is: deep water and
// shallow, a pale shore, green land that dries toward the middle and greys where it is high, ice
// at the poles, and cloud over all of it. Each colour runs into the next over a band a few points
// wide: a hard step from one to another would show every triangle along the coast. It is far
// below and large, so that it shows as a curved horizon. Its poles are put on the z axis: the
// part seen is the top of the ball, which would otherwise be a pole, all ice. Only that top is
// built (a cap of a sphere, finely divided), so the horizon is smooth for a fraction of the points.
const tone = Object.fromEntries(Object.entries(PAINT).filter(([, value]) => typeof value === "string").map(([name, value]) => [name, new THREE.Color(value)]))
const band = (value, from, to) => Math.min(1, Math.max(0, (value - from) / (to - from)))
b.add(new THREE.SphereGeometry(PLANET.radius, 320, 80, 0, Math.PI * 2, 0, 0.62), {
  at: PLANET.at,
  paint(x, y, z) {
    const r = PLANET.radius
    const [u, v, w] = [x / r, y / r, z / r]
    // The lie of the land, with a finer grain on it so that no coast is one smooth curve.
    const height = sphereNoise(u + 3, v, w - 2, 5) + (sphereNoise(u - 1, v + 5, w, 24) - 0.5) * 0.05
    const colour = new THREE.Color()
    if (height < 0.5) colour.copy(tone.deep).lerp(tone.ocean, band(height, 0.4, 0.47)).lerp(tone.shallow, band(height, 0.47, 0.5) * 0.85)
    else colour.copy(tone.shore).lerp(tone.land, band(height, 0.5, 0.515)).lerp(tone.dry, band(height, 0.54, 0.6) * band(0.42 - Math.abs(w), 0, 0.2)).lerp(tone.high, band(height, 0.62, 0.68))
    colour.lerp(tone.ice, band(Math.abs(w), 0.86, 0.92))
    return colour.lerp(tone.cloud, band(sphereNoise(u, v, w, 9), 0.54, 0.6) * 0.94)
  },
})
// The air: two thin shells just over the ball, turned inside out so that only their far side is
// drawn. From above, that far side shows nowhere but past the planet's edge, as a lit rim along
// the horizon: pale next to the ground, blue above it.
for (const [above, colour, glow] of [[42, PAINT.airHigh, 0.55], [16, PAINT.air, 1]]) {
  b.add(new THREE.SphereGeometry(PLANET.radius + above, 200, 8, 0, Math.PI * 2, 0.2, 0.62), { at: PLANET.at, scale: [-1, 1, 1], color: colour, glow })
}

// ---------------------------------------------------------------- the station
// The hub: a long cylinder along z. A cylinder stands up y; turned a quarter about x it lies
// along +z from its origin, so it is placed at its far end.
const along = (radius, length, z, options) => b.cylinder(radius, radius, length, { at: [0, 0, z - length], turn: [Math.PI / 2, 0, 0], sides: 20, ...options })
along(HUB.radius, HUB.from - HUB.to, HUB.from, { color: PAINT.hull })
along(HUB.radius + 0.3, 1.2, HUB.from - 14, { color: PAINT.hullDark })
along(HUB.radius + 0.3, 1.2, HUB.to + 16, { color: PAINT.hullDark })
// The front port, and a ring of windows round the hub near it.
along(2.2, 4, HUB.from + 4, { color: PAINT.port })
b.add(new THREE.TorusGeometry(2.4, 0.25, 8, 24), { at: [0, 0, HUB.from + 4], color: PAINT.window, glow: 1 })
for (let index = 0; index < 10; index++) {
  const angle = (index / 10) * Math.PI * 2
  b.box(0.7, 0.5, 0.9, { at: [Math.cos(angle) * (HUB.radius - 0.4), Math.sin(angle) * (HUB.radius - 0.4), HUB.from - 6], turn: [0, 0, angle - Math.PI / 2], color: PAINT.window, glow: 1 })
}

// The ring, and four spokes out to it.
b.add(new THREE.TorusGeometry(RING.radius, 2.6, 18, 120), { at: [0, 0, RING.z], color: PAINT.hull })
b.add(new THREE.TorusGeometry(RING.radius, 2.66, 4, 120, Math.PI * 2), { at: [0, 0, RING.z], scale: [1, 1, 0.2], color: PAINT.window, glow: 0.9 })
for (let spoke = 0; spoke < 4; spoke++) {
  const angle = (spoke / 4) * Math.PI * 2 + Math.PI / 4
  b.cylinder(0.9, 0.9, RING.radius - HUB.radius, { at: [Math.cos(angle) * HUB.radius, Math.sin(angle) * HUB.radius, RING.z], turn: [0, 0, angle - Math.PI / 2], color: PAINT.hullDark, sides: 10 })
}
// Beacons on the ring: red to port, green to starboard.
b.ball(0.5, { at: [-RING.radius, 0, RING.z], color: PAINT.beacon[0], glow: 1 })
b.ball(0.5, { at: [RING.radius, 0, RING.z], color: PAINT.beacon[1], glow: 1 })

// Two modules out to the sides, wrapped in foil, with a row of windows each.
for (const side of [-1, 1]) {
  b.cylinder(2.6, 2.6, 14, { at: [side * HUB.radius, 0, -62], turn: [0, 0, -side * Math.PI / 2], color: PAINT.foil, sides: 16 })
  for (let index = 0; index < 4; index++) b.box(0.9, 0.12, 0.7, { at: [side * (HUB.radius + 3 + index * 3), 2.6, -62], color: PAINT.window, glow: 1 })
}

// The truss across the back, with wings of panels set out along it in a loop, and radiators.
b.box(TRUSS.reach * 2, 1.2, 1.2, { at: [0, -0.6, TRUSS.z], color: PAINT.truss })
for (const side of [-1, 1]) {
  for (let wing = 0; wing < 3; wing++) {
    const x = side * (18 + wing * 15)
    for (const up of [1, -1]) {
      b.box(13, 0.12, 9, { at: [x, up * 5.5 - 0.06, TRUSS.z], color: PAINT.panel })
      b.box(13.2, 0.18, 0.3, { at: [x, up * 5.5 - 0.09, TRUSS.z - 4.6], color: PAINT.panelFrame })
      b.box(13.2, 0.18, 0.3, { at: [x, up * 5.5 - 0.09, TRUSS.z + 4.6], color: PAINT.panelFrame })
      b.box(0.4, Math.abs(up * 5.5), 0.4, { at: [x, up > 0 ? 0 : -5.5, TRUSS.z], color: PAINT.truss })
    }
  }
}
for (const side of [-1, 1]) b.box(0.12, 9, 5, { at: [side * 8, -4.5, TRUSS.z], color: PAINT.radiator })

// The back port, and a capsule coming in to it: the visitor's next step.
along(2.0, 4, HUB.to, { color: PAINT.port })
b.lathe([[0, 0], [2.4, 0], [2.2, 0.6], [1.3, 3.6], [0.8, 4.4], [0, 4.4]], { at: [0, 0, CAPSULE.z], turn: [Math.PI / 2, 0, 0], sides: 24, paint: (x, y) => (y < 0.5 ? PAINT.shield : PAINT.hull) })
for (const side of [-1, 1]) b.box(2.8, 0.08, 1.4, { at: [side * 3.6, 0, CAPSULE.z + 1.8], color: PAINT.panel })
b.ball(0.3, { at: [0, 2.0, CAPSULE.z + 2.2], color: PAINT.window, glow: 1 })

export const BUILT = b.geometry()

// No ground, no water, nothing set down by the hundred, and no lamps: one sun does it all.
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const LAMPS = []

// Clear space: no air at all, a hard sun, little light in the shadows, and shadows worked out
// over the station's size only. (Brought near, the sun's shadow stops short of the planet, which
// would otherwise show the station's shadow on a world hundreds of kilometres below.)
// Nothing in orbit stands on anything, so there is no shade where things meet.
export const ASSETS = []
export const SETTING = { sun: 0.72, ambient: 0.5, fog: 0, shadow: [60, 140], sunAt: 150, bias: [-0.0004, 0.2], near: 0.3, shade: 0 }
