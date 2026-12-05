import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { createNoise, createTerrain, smoothstep } from "./terrain.js"

const PAINT = {
  meadow: "#637f4e",
  lightMeadow: "#8da765",
  rock: "#536271",
  lightRock: "#728190",
  snow: "#e8eeee",
  river: "#438f9e",
  foam: "#eaf7df",
  stone: "#958a76",
  lightStone: "#afa48b",
  darkStone: "#6c665d",
  rail: "#28333b",
  sleeper: "#6c4933",
  red: "#c83d35",
  cream: "#f5d9a4",
  window: "#27536a",
  roof: "#263440",
  brass: "#d9a64a",
  timber: "#6b4932",
  pine: "#174941",
  lightPine: "#34735b",
}
const random = seeded(4717)
const between = (a, b) => a + (b - a) * random()
const noise = createNoise(92)
const DECK = 42
const RIVER_Y = -7.5
const STATION = { x: -10.5, y: DECK, z: 60 }
const SIGNAL = { x: 3.15, y: DECK, z: 19 }
export const EVERYTHING = 3.9

const riverCentre = (x) => -18 + 5.2 * Math.sin(x / 47) + 1.2 * Math.sin(x / 16)
function height(x, z) {
  const d = Math.abs(z - riverCentre(x))
  const ridges = noise.layered(x / 32, z / 28, 3)
  const approach = smoothstep(8, 75, d)
  const shoulder = smoothstep(0, 1, (d - 47 - 8 * Math.cos(x / 33)) / 14)
  const rolling = 7 * Math.sin(x / 46) + 13 * (ridges - 0.5)
  const farSpur = smoothstep(115, 219, -x) * (30 + 17 * Math.sin(z / 32))
  const land = -11 + (43 + rolling) * approach + 8 * shoulder + farSpur + 0.1 * Math.max(0, d - 82)
  const bed = (1 - smoothstep(3.5, 12, Math.abs(x))) * smoothstep(49, 84, d)
  return land * (1 - bed) + (DECK - 0.4) * bed
}
export const TERRAIN = createTerrain({
  centre: [0, -18],
  size: [540, 472],
  cell: 3.6,
  height,
  paint(x, z, y, steep) {
    const fleck = noise.layered(x / 13, z / 14, 3)
    if (steep > 0.97 || y < -3) return fleck > 0.5 ? "#668188" : "#486974"
    if (steep > 0.72) return fleck > 0.54 ? "#779384" : "#69857c"
    return fleck > 0.6 ? "#94a568" : fleck > 0.43 ? "#80995e" : "#69916b"
  },
})

const b = createBuilder()
function addMasonryProfile(points, color, width) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)))
  const shape3d = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false }).rotateY(-Math.PI / 2)
  b.add(shape3d, { at: [width / 2, 0, 0], color, flat: true })
}
// Each crag has an asymmetric ridge and fluted faces. The scalloped snowline follows gullies.
function mountain(cx, cz, radius, rise, azimuth, distant = false) {
  const sides = 15
  const angles = Array.from({ length: sides }, (_, i) => (i * Math.PI * 2) / sides + between(-0.07, 0.07))
  const flutes = angles.map(() => between(0.68, 1.15))
  const snowline = flutes.map((flute) => 0.48 + 0.44 * (flute - 0.67) + between(-0.035, 0.045))
  const leanX = 0.25 * Math.cos(azimuth),
    leanZ = 0.3 * Math.sin(azimuth)
  const rings = [0, 0.22, 0.42, 0.63, 0.8, 1].map((level, row) =>
    angles.map((a, i) => {
      const h = row === 3 ? snowline[i] : row === 1 || row === 2 || row === 4 ? level + 0.075 * Math.sin(i * 2.3 + row + azimuth) : level
      const r = radius * (1 - h) * flutes[i] * (1 + 0.15 * Math.sin(2 * a + azimuth))
      return [cx + radius * leanX * h + Math.cos(a) * r, -22 + h * (rise + 48), cz + radius * leanZ * h + Math.sin(a) * r]
    }),
  )
  for (let row = 0; row < rings.length - 1; row++) {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides
      const face = [rings[row][i], rings[row + 1][i], rings[row + 1][j], rings[row][j]]
      const shadow = Math.cos(angles[i] + azimuth) * 0.55 + flutes[i] - 0.9
      const color =
        row >= 3
          ? shadow > 0.22
            ? "#fff4da"
            : shadow > -0.18
              ? "#d4e9e5"
              : "#acc7d2"
          : distant
            ? shadow > 0
              ? "#98b4b9"
              : "#7798a6"
            : row === 0
              ? shadow > 0
                ? "#759789"
                : "#59847f"
              : shadow > 0.22
                ? "#99a7a6"
                : shadow > -0.18
                  ? "#778d98"
                  : "#587b8d"
      const geometry = new THREE.BufferGeometry().setFromPoints(face.map(([x, y, z]) => new THREE.Vector3(x, y, z)))
      geometry.setIndex(row === rings.length - 2 ? [0, 1, 3] : [0, 1, 3, 1, 2, 3])
      geometry.computeVertexNormals()
      b.add(geometry, { color, flat: true })
    }
  }
}
for (const [x, z, r, h, a] of [
  [-290, -145, 140, 145, 1.8],
  [-274, -49, 163, 185, 2.4],
  [-310, 80, 170, 158, 3],
  [-160, -225, 131, 135, 1.6],
  [-44, -252, 138, 152, 2.2],
  [93, -232, 141, 128, 1.3],
]) {
  mountain(x, z, r, h, a, true)
}
for (const [x, z, r, h, a] of [
  [-165, -135, 101, 102, 2],
  [-178, -66, 108, 142, 4],
  [-151, -4, 83, 102, 1.6],
  [-168, 62, 113, 135, 3.5],
  [-160, 136, 98, 90, 4.2],
  [-71, -169, 92, 82, 2.1],
  [28, -175, 82, 100, 5.2],
  [126, -161, 100, 89, 1.7],
]) {
  mountain(x, z, r, h, a)
}

const trackStart = -149,
  trackEnd = 123
const trackLength = trackEnd - trackStart,
  trackMiddle = (trackEnd + trackStart) / 2
b.box(9.4, 1.15, 144, { at: [0, DECK - 1.15, -18], color: PAINT.stone })
b.box(6.1, 0.43, trackLength, { at: [0, DECK, trackMiddle], color: "#958a79" })
const railY = DECK + 0.6
for (const x of [-1.55, 1.55]) b.box(0.17, 0.15, trackLength, { at: [x, railY, trackMiddle], color: PAINT.rail })
for (let z = trackStart; z <= trackEnd; z += 1.65) b.box(4.6, 0.14, 0.31, { at: [0, DECK + 0.43, z], color: PAINT.sleeper })
for (const x of [-4.45, 4.45]) {
  b.box(0.24, 0.25, 144, { at: [x, DECK + 0.04, -18], color: PAINT.lightStone })
  b.box(0.1, 0.11, 144, { at: [x, DECK + 1.05, -18], color: PAINT.rail })
  for (let z = -89; z <= 54; z += 3.4) b.box(0.1, 0.81, 0.1, { at: [x, DECK + 0.26, z], color: PAINT.rail })
}

// The vaults and their wedge-shaped stones share the same spring line.
const centres = [-78, -54, -30, -6, 18, 42]
const spring = DECK - 13.5
for (const centre of centres) {
  const foot = Math.min(spring - 1, ...[-3.4, 0, 3.4].flatMap((x) => [-3, 0, 3].map((dz) => height(x, centre + dz)))) - 0.65
  const topWidth = 6.6,
    width = 0.65,
    half = 2.35
  const outline = [
    [centre - half - width, foot],
    [centre + half + width, foot],
    [centre + half, spring],
    [centre - half, spring],
  ]
  addMasonryProfile(outline, PAINT.stone, topWidth)
  b.box(7.3, 0.92, 5.6, { at: [0, spring - 0.7, centre], color: PAINT.lightStone })
  for (let y = foot + 3; y < spring - 0.8; y += 3.45) {
    const depth = 4.7 + (2 * width * (spring - y)) / (spring - foot)
    b.box(topWidth + 0.06, 0.095, depth + 0.06, { at: [0, y, centre], color: "#ac9a80" })
  }
}
for (let i = 0; i < centres.length - 1; i++) {
  const mid = (centres[i] + centres[i + 1]) / 2,
    inner = 9.65,
    outer = 11.45,
    stones = 15
  const point = (r, a) => [mid + r * Math.cos(a), spring + r * Math.sin(a)]
  const opening = Array.from({ length: stones + 1 }, (_, k) => point(inner, Math.PI * (1 - k / stones)))
  addMasonryProfile([[mid - 12, spring], ...opening, [mid + 12, spring], [mid + 12, DECK - 0.78], [mid - 12, DECK - 0.78]], PAINT.stone, 6.8)
  for (let k = 0; k < stones; k++) {
    const a = (k * Math.PI) / stones,
      c = ((k + 1) * Math.PI) / stones
    const keystone = k === 7
    addMasonryProfile(
      [
        point(inner, a + 0.004),
        point(keystone ? outer + 0.36 : outer, a + 0.004),
        point(keystone ? outer + 0.36 : outer, c - 0.004),
        point(inner, c - 0.004),
      ],
      keystone ? "#d3c1a4" : ["#bdab90", "#c8b89a", "#ab9b83"][k % 3],
      keystone ? 7.65 : 7.28,
    )
  }
}
for (const [outer, inner] of [
  [-91, -78],
  [55, 42],
]) {
  const lo = Math.min(outer, inner),
    hi = Math.max(outer, inner)
  const foundation = Math.min(height(0, lo), height(0, hi)) - 0.8
  b.box(7.45, DECK - foundation, hi - lo, { at: [0, foundation, (lo + hi) / 2], color: PAINT.stone })
}

// The surface follows the same bends as the cut in the rock and extends into its banks.
const riverPoints = []
for (let x = -270; x <= 270; x += 5) riverPoints.push([x, riverCentre(x) - 12.0 - noise(x / 18, 2) * 3])
for (let x = 270; x >= -270; x -= 5) riverPoints.push([x, riverCentre(x) + 12.0 + noise(x / 18, 6) * 3])
const riverShape = new THREE.Shape(riverPoints.map(([x, z]) => new THREE.Vector2(x, -z)))
b.add(new THREE.ShapeGeometry(riverShape).rotateX(-Math.PI / 2), { at: [0, RIVER_Y, 0], color: PAINT.river })
for (let x = -170; x < 170; x += 9.4) {
  const z = riverCentre(x) + between(-6, 6),
    length = between(1.4, 5.0)
  b.tube(
    [
      [x, RIVER_Y + 0.03, z],
      [x + length * 0.55, RIVER_Y + 0.04, z + 0.18],
      [x + length, RIVER_Y + 0.04, z + 0.09],
    ],
    between(0.025, 0.065),
    { color: PAINT.foam, sides: 3 },
  )
}

function wheel(x, z) {
  b.add(new THREE.CylinderGeometry(0.72, 0.72, 0.25, 14).rotateZ(Math.PI / 2), { at: [x, railY + 0.72, z], color: "#20272c", flat: true })
  b.add(new THREE.CylinderGeometry(0.24, 0.24, 0.28, 12).rotateZ(Math.PI / 2), { at: [x, railY + 0.72, z], color: PAINT.brass, flat: true })
}
// A transverse section swept along each coach rounds the roof and narrows the lower sill.
function coachShell(z, length, base, rings, color) {
  const section = new THREE.Shape(rings.map(([x, y]) => new THREE.Vector2(x, y)))
  const shell = new THREE.ExtrudeGeometry(section, {
    depth: length,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.12,
    bevelThickness: 0.19,
    curveSegments: 4,
  })
  b.add(shell, { at: [0, base, z - length / 2], color })
}
function coach(z, engine = false) {
  const base = railY + 1.52,
    length = engine ? 15.4 : 17.9
  b.box(4.08, 0.66, length - 0.78, { at: [0, railY + 0.92, z], color: "#36454b" })
  const body = [
    [-2.01, 0],
    [2.01, 0],
    [2.55, 0.45],
    [2.55, 2.85],
    [2.48, 3.4],
    [2.12, 3.55],
    [-2.12, 3.55],
    [-2.48, 3.4],
    [-2.55, 2.85],
    [-2.55, 0.45],
  ]
  coachShell(z, length, base, body, PAINT.red)
  coachShell(
    z,
    length - 0.25,
    base + 3.45,
    [
      [-2.51, 0],
      [2.51, 0],
      [2.44, 0.25],
      [2.02, 0.56],
      [1.29, 0.7],
      [-1.29, 0.7],
      [-2.02, 0.56],
      [-2.44, 0.25],
    ],
    "#56636a",
  )
  for (const side of [-1, 1]) {
    const x = side * 2.58
    b.box(0.1, 0.17, length - 0.22, { at: [x, base + 0.9, z], color: PAINT.cream })
    b.box(0.11, 1.53, length - 0.53, { at: [x, base + 1.64, z], color: PAINT.cream })
    const spacing = engine ? 2.18 : 2.04,
      count = engine ? 5 : 8
    for (let i = 0; i < count; i++) {
      const wz = z + (i - (count - 1) / 2) * spacing
      b.box(0.12, 1.04, spacing - 0.35, { at: [x + side * 0.06, base + 1.91, wz], color: "#395e6c" })
      b.box(0.13, 0.061, spacing - 0.38, { at: [x + side * 0.07, base + 2.85, wz], color: "#a3c6c3" })
    }
    for (const end of [-1, 1]) {
      const doorZ = z + end * (length * 0.5 - 1.1)
      b.box(0.1, 2.77, 1.17, { at: [x + side * 0.13, base + 0.25, doorZ], color: engine ? "#b23b3a" : "#d25443" })
      b.box(0.1, 0.9, 0.7, { at: [x + side * 0.19, base + 2.0, doorZ], color: PAINT.window })
      b.box(0.12, 0.045, 0.28, { at: [x + side * 0.2, base + 1.46, doorZ - 0.29], color: PAINT.cream })
      b.box(0.53, 0.12, 1.16, { at: [side * 2.48, base - 0.08, doorZ], color: PAINT.rail })
    }
    if (engine) {
      b.box(0.11, 0.75, 0.24, { at: [x + side * 0.13, base + 0.54, z + 0.9], color: "#fff2d9" })
      b.box(0.11, 0.24, 0.75, { at: [x + side * 0.14, base + 0.8, z + 0.9], color: "#fff2d9" })
    }
  }
  for (const bogie of [-length * 0.3, length * 0.3]) {
    b.box(4.1, 0.32, 2.65, { at: [0, railY + 1.03, z + bogie], color: PAINT.rail })
    for (const x of [-1.55, 1.55]) for (const offset of [-0.82, 0.82]) wheel(x, z + bogie + offset)
  }
  if (!engine) {
    for (const side of [-1, 1]) b.box(3.66, 2.75, 0.54, { at: [0, base + 0.28, z + side * (length / 2 + 0.33)], color: "#35484f" })
    return
  }
  const face = z - length / 2 - 0.19
  b.box(4.45, 1.34, 0.12, { at: [0, base + 1.99, face], color: PAINT.cream })
  for (const x of [-1.03, 1.03]) {
    b.box(1.65, 0.94, 0.13, { at: [x, base + 2.13, face - 0.04], color: PAINT.window })
    b.add(new THREE.CylinderGeometry(0.22, 0.26, 0.15, 16).rotateX(Math.PI / 2), {
      at: [x * 1.37, base + 0.9, face - 0.07],
      color: "#fff0c0",
      glow: 0.45,
    })
    b.box(0.5, 0.3, 0.42, { at: [x * 1.47, base - 0.12, face - 0.08], color: "#36454a" })
  }
  b.box(0.34, 0.22, 0.9, { at: [0, base - 0.1, face - 0.4], color: "#323e43" })
  for (const x of [-0.84, 0.84]) {
    b.tube(
      [
        [x, base + 4.22, z - 0.4],
        [x, base + 5.18, z + 1.45],
        [x, base + 6.14, z - 0.54],
      ],
      0.11,
      { color: PAINT.rail, sides: 5 },
    )
    b.tube(
      [
        [x, base + 4.22, z + 0.96],
        [x, base + 5.18, z - 0.9],
        [x, base + 6.14, z + 0.25],
      ],
      0.09,
      { color: PAINT.rail, sides: 5 },
    )
  }
  b.box(2.7, 0.12, 0.38, { at: [0, base + 6.14, z - 0.2], color: PAINT.rail })
}
coach(-32, true)
coach(-14.13)
coach(4.92)

// The station platform has a full stone foundation down to its terrain floor.
const stationFoot = height(STATION.x, STATION.z) - 0.4
b.box(13.5, DECK - stationFoot, 24, { at: [STATION.x, stationFoot, STATION.z], color: PAINT.stone })
b.box(14, 0.55, 25, { at: [STATION.x, DECK, STATION.z], color: "#d7c8a9" })
b.group({ at: [STATION.x, DECK + 0.55, 60] }, () => {
  for (const x of [-2.9, 2.9])
    for (const z of [-8.25, 7.85]) {
      b.box(0.28, 4.25, 0.28, { at: [x, 0, z], color: "#74513f" })
      b.tube(
        [
          [x, 3.28, z],
          [x - 0.66 * Math.sign(x), 4.19, z],
        ],
        0.12,
        { color: "#916d4e", sides: 4 },
      )
    }
  b.box(7.0, 0.2, 20.4, { at: [0, 4.18, 0], color: "#ece2c1" })
  // Two roof planes give the shelter a continuous ridge along the track.
  for (const side of [-1, 1]) {
    b.box(4.31, 0.22, 20.6, { at: [side * 1.91, 4.98, 0], turn: [0, 0, -side * 0.36], color: "#b45447" })
    b.box(0.17, 0.26, 20.72, { at: [side * 3.91, 4.23, 0], color: "#76473d" })
  }
  b.box(5.94, 3.71, 5.65, { at: [0, 0, -6.15], color: "#dabf91" })
  b.box(0.09, 1.15, 2.35, { at: [3.02, 1.43, -6.5], color: "#6f989b", glow: 0.1 })
  for (const z of [-7.71, -6.5, -5.29]) b.box(0.1, 1.25, 0.11, { at: [3.08, 1.39, z], color: "#765441" })
  for (const z of [-3.15, 2.65]) {
    for (const leg of [-0.7, 0.7]) b.box(0.13, 0.48, 0.49, { at: [0.27, 0, z + leg], color: "#384b48" })
    b.box(0.73, 0.12, 2.06, { at: [0.26, 0.48, z], color: "#916a4d" })
    b.box(0.1, 0.39, 2.08, { at: [-0.12, 0.65, z], color: "#976b4d" })
  }
  const clock = new THREE.CylinderGeometry(0.71, 0.71, 0.13, 32).rotateZ(Math.PI / 2)
  b.add(clock, { at: [3.24, 3.07, -5.94], color: "#293e42" })
  b.add(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 32).rotateZ(Math.PI / 2), { at: [3.3, 3.07, -5.94], color: "#fff1d2", glow: 0.2 })
  b.tube(
    [
      [3.39, 3.51, -5.94],
      [3.39, 3.07, -5.94],
      [3.39, 3.04, -5.59],
    ],
    0.045,
    { color: "#314349", sides: 4 },
  )
})
b.cylinder(0.14, 0.2, 5.8, { at: [SIGNAL.x, DECK + 0.5, SIGNAL.z], color: PAINT.rail, sides: 8 })
b.box(0.78, 1.18, 0.32, { at: [SIGNAL.x, DECK + 5.35, SIGNAL.z], color: PAINT.roof })
b.cylinder(0.19, 0.19, 0.08, { at: [SIGNAL.x, DECK + 5.8, SIGNAL.z - 0.18], turn: [Math.PI / 2, 0, 0], color: PAINT.brass, glow: 1, sides: 12 })
for (let y = 0.9; y < 5; y += 0.55) b.box(0.55, 0.06, 0.06, { at: [SIGNAL.x - 0.36, DECK + y, SIGNAL.z], color: PAINT.darkStone })

const fir = createBuilder()
fir.cylinder(0.22, 0.34, 2.6, { color: "#46382d", sides: 7 })
for (let tier = 0; tier < 4; tier++)
  fir.cone(1.22 - tier * 0.16, 2.35, { at: [0, 1.55 + tier * 1.14, 0], color: tier % 2 ? PAINT.lightPine : PAINT.pine, sides: 8 })
const boulder = createBuilder()
boulder.ball(1, { color: PAINT.rock, detail: 0, scale: [1.45, 0.82, 1] })
const trees = [],
  rocks = []
for (let tries = 0; trees.length < 1030 && tries < 15000; tries++) {
  const x = between(-152, 150),
    z = between(-137, 145),
    y = height(x, z)
  if (
    Math.abs(z - riverCentre(x)) < 23 ||
    Math.abs(x) < 7 ||
    (Math.abs(x) < 23 && z > 36 && z < 98) ||
    (x > 8 && x < 115 && z > -13 && z < 85) ||
    y < 1 ||
    y > 43
  )
    continue
  trees.push({ at: [x, y - 0.2, z], turn: between(0, 6.3), scale: between(0.65, 1.55) })
}
for (let tries = 0; rocks.length < 170 && tries < 9000; tries++) {
  const x = between(-132, 132),
    z = between(-135, 106),
    y = height(x, z)
  if (Math.abs(z - riverCentre(x)) < 16 || Math.abs(x) < 9 || (Math.abs(x) < 21 && z > 42 && z < 95) || y < 1) continue
  rocks.push({ at: [x, y - 0.5, z], turn: between(0, 6.3), scale: between(0.38, 1.7), tint: random() > 0.5 ? PAINT.rock : PAINT.lightRock })
}

export const BUILT = b.geometry()
export const SCATTER = [
  { geometry: fir.geometry(), spots: trees },
  { geometry: boulder.geometry(), spots: rocks },
]
export const WATER = []
export const AIR = [
  { kind: "dust", count: 120, box: [170, 104, 170], band: [8, 108], size: 0.025, drift: 0.1, fall: -0.01, color: "#fff4d2", opacity: 0.34, shy: 0.1 },
]
export const LAMPS = [{ at: [SIGNAL.x, DECK + 5.8, SIGNAL.z - 0.4], color: "#ffcf78", power: 15, reach: 8 }]
export const ASSETS = []
// The shade where things meet is worked out along the line (the station, the signal, the
// viaduct) and not over the mountains, which would leave it cells of two and a half metres.
export const SETTING = { sun: 0.73, ambient: 1.24, fog: 0.95, shadow: [45, 100], sunAt: 125, bias: [-0.00035, 0.02], near: 0.12, shadeBox: [-24, -9, -100, 16, 52, 85] }
