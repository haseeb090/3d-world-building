// A picture palace opened along its centre line. The room keeps a deep axis from marquee to
// screen, so the visitor can understand the whole evening as one place rather than a stage set.
import * as THREE from "three"
import { createBuilder } from "./build.js"

const PAINT = {
  floor: "#344753",
  wall: "#326b72",
  teal: "#30797a",
  wine: "#862d4c",
  velvet: "#c34d63",
  shadow: "#2b4452",
  gold: "#c3a77a",
  paleGold: "#e7d5a2",
  ivory: "#fff9e9",
  brass: "#9e825f",
  marquee: "#fff0d7",
}

export const MARQUEE = { at: [0, 7.6, 22.1] }
export const AUDITORIUM = { at: [0, 2.2, -1.2] }
export const PROSCENIUM = { at: [0, 11.95, -17.14] }
export const SCREEN = { at: [0, 6.1, -18.55] }
export const EVERYTHING = 3.92

const b = createBuilder()

// The envelope has enough pale work to retain its depth in low light. A long set of coffered
// bays carries the eye from the lit facade through the audience to the stage.
b.box(42.4, 0.35, 44, { at: [0, 14.5, -7.6], color: "#4d7a7b", glow: 0.13 })
b.slab(44, 58, { at: [0, -0.04, -3], color: PAINT.floor })
b.wall([-21, -30], [-21, 24], 15, { thick: 0.45, color: PAINT.teal })
b.wall([21, -30], [21, 24], 15, { thick: 0.45, color: PAINT.teal })
b.wall([-21, -30], [21, -30], 15, { thick: 0.45, color: PAINT.teal })
for (let z = -25; z <= 12.9; z += 4.2) {
  b.box(40.4, 0.28, 0.34, { at: [0, 13.15, z], color: PAINT.gold })
  b.box(36.5, 0.14, 0.2, { at: [0, 12.82, z], color: PAINT.ivory, glow: 0.08 })
}
for (const x of [-18, -12, -6, 0, 6, 12, 18]) b.box(0.28, 0.26, 40.1, { at: [x, 13.15, -6.1], color: PAINT.gold })
for (let z = -24; z <= 12; z += 8.4) {
  for (const x of [-9, 3, 15]) {
    b.box(5.25, 0.12, 3.35, { at: [x, 12.91, z], color: PAINT.wall })
    b.box(4.78, 0.08, 2.9, { at: [x, 12.77, z], color: PAINT.wine, glow: 0.035 })
  }
}

// A stepped facade fronts the sidewalk. The entrance leaves an open door on the centre line.
b.slab(90, 36, { at: [0, -0.05, 34], color: "#3d4c58" })
b.box(71, 0.22, 9.8, { at: [0, -0.22, 24.2], color: "#99a7a4" })
b.wall([-20.8, 18.7], [20.8, 18.7], 10.5, { thick: 0.48, color: "#356f76", openings: [{ at: 15.25, width: 11.1, sill: 0, head: 6.6 }] })
b.box(24.0, 3.32, 0.9, { at: [0, 9.2, 18.71], color: "#549a95" })
b.box(17.7, 1.25, 1, { at: [0, 12.52, 18.7], color: "#3a777d" })
b.box(12.05, 0.5, 1.05, { at: [0, 13.77, 18.72], color: "#a3c7ba" })
for (const side of [-1, 1]) {
  for (let band = 0; band < 4; band++) {
    b.box(0.28, 4.15 - band * 0.38, 0.35, { at: [side * (6 + band * 0.48), 9.6, 19.25], color: band % 2 ? "#82b5ab" : "#e5d8b7", glow: 0.14 })
  }
  for (let floor = 0; floor < 3; floor++) {
    const width = 13.3 - floor * 1.35
    b.box(width, 2.5, 0.85, { at: [side * 14.1, 7.2 + 2.5 * floor, 18.7], color: floor % 2 ? "#4c8584" : "#69a29b" })
    b.box(width + 0.25, 0.16, 1.14, { at: [side * 14.1, 9.58 + 2.48 * floor, 18.7], color: "#e0bf81", glow: 0.22 })
    for (let j = -1; j <= 1; j++) b.box(0.74, 1.43, 0.12, { at: [side * 14.1 + j * 2.15, 7.75 + floor * 2.5, 19.18], color: "#c2dad0", glow: 0.28 })
  }
}
b.box(21.1, 0.32, 5.5, { at: [0, 6.38, 19.4], color: "#557c78" })
b.box(20.35, 1.95, 5.02, { at: [0, 6.69, 19.55], color: "#4a7775" })
b.box(20.85, 0.18, 5.46, { at: [0, 8.65, 19.51], color: "#f3c681", glow: 0.57 })
b.box(19.62, 1.48, 0.16, { at: [0, 6.91, 22.1], color: "#f7e9cf", glow: 0.83 })
for (const x of [-10.15, 10.15]) {
  for (let course = 0; course < 3; course++) b.box(0.15, 0.095, 5.1, { at: [x, 6.95 + course * 0.53, 19.55], color: "#f8d18b", glow: 0.6 })
}
for (const z of [17.15, 19.4, 21.98]) {
  for (let x = -9.8; x <= 9.8; x += 0.66) b.ball(0.109, { at: [x, 6.32, z], color: "#ffdf9c", glow: 1, detail: 0 })
}
const letters = {
  C: [
    [0.8, 0.92, 0.6, 1],
    [0.6, 1, 0.16, 1],
    [0.16, 1, 0, 0.79],
    [0, 0.79, 0, 0.21],
    [0, 0.21, 0.16, 0],
    [0.16, 0, 0.66, 0],
    [0.66, 0, 0.8, 0.12],
  ],
  I: [
    [0.16, 1, 0.66, 1],
    [0.41, 1, 0.41, 0],
    [0.16, 0, 0.66, 0],
  ],
  N: [
    [0, 0, 0, 1],
    [0, 1, 0.81, 0],
    [0.81, 0, 0.81, 1],
  ],
  E: [
    [0.8, 1, 0, 1],
    [0, 1, 0, 0],
    [0, 0, 0.8, 0],
    [0, 0.52, 0.63, 0.52],
  ],
  M: [
    [0, 0, 0, 1],
    [0, 1, 0.42, 0.48],
    [0.42, 0.48, 0.84, 1],
    [0.84, 1, 0.84, 0],
  ],
  A: [
    [0, 0, 0.4, 1],
    [0.4, 1, 0.8, 0],
    [0.13, 0.35, 0.67, 0.35],
  ],
}
for (const [i, letter] of [..."CINEMA"].entries()) {
  for (const [ax, ay, bx, by] of letters[letter]) {
    const x = -5.49 + i * 1.97
    b.tube(
      [
        [x + ax * 1.4, 7.07 + ay * 1.09, 22.24],
        [x + bx * 1.4, 7.07 + by * 1.09, 22.24],
      ],
      0.069,
      { color: "#38272d", sides: 5 },
    )
  }
}
for (const side of [-1, 1]) {
  const x = side * 8.15
  b.box(4.15, 1.03, 1.75, { at: [x, 0, 19.7], color: "#36807f" })
  b.box(4.38, 0.16, 1.96, { at: [x, 1.03, 19.7], color: "#dfa763" })
  b.box(3.8, 2.1, 0.19, { at: [x, 1.25, 20.38], color: "#70b1ad", glow: 0.22 })
  b.box(4.18, 0.27, 1.71, { at: [x, 3.42, 19.69], color: "#b59674" })
  for (const dx of [-1.92, -0.69, 0.69, 1.92]) b.box(0.08, 2.3, 0.14, { at: [x + dx, 1.16, 20.53], color: "#dbb67a", glow: 0.25 })
  b.box(4.02, 0.09, 0.12, { at: [x, 2.82, 20.55], color: "#e7c888" })
  b.box(1.23, 0.54, 0.1, { at: [x, 1.38, 20.52], color: "#2d505a" })
  b.box(1.37, 0.09, 0.48, { at: [x, 1.35, 20.66], color: "#c7ac85" })
  b.add(new THREE.CircleGeometry(0.244, 24), { at: [x, 2.4, 20.54], color: "#ad8e70" })
  for (let a = -1; a <= 1; a++)
    for (let c = -1; c <= 1; c++) {
      b.add(new THREE.CircleGeometry(0.025, 8), { at: [x + a * 0.085, 2.4 + c * 0.085, 20.55], color: "#35545b" })
    }
  b.box(0.29, 0.04, 0.17, { at: [x - 0.27, 1.44, 20.72], color: "#efdbb6" })
  const px = side * 13.34
  b.box(2.65, 3.26, 0.24, { at: [px, 0.87, 19.08], color: "#d5b16f" })
  b.box(2.38, 3.02, 0.13, { at: [px, 1.0, 19.27], color: "#245260", glow: 0.35 })
  b.add(new THREE.CircleGeometry(0.62, 32), { at: [px + 0.32, 2.9, 19.36], color: "#f3cc8e", glow: 0.77 })
  flatShape(
    [
      [px - 1.12, 1.13],
      [px + 1.12, 1.13],
      [px + 1.12, 2.23],
      [px + 0.48, 2.02],
      [px + 0.07, 2.86],
      [px - 0.5, 2.2],
      [px - 0.87, 2.36],
      [px - 1.12, 2.02],
    ],
    "#9a645e",
    19.4,
    0.3,
  )
  for (const xx of [side * 3.8, side * 4.8]) b.box(0.14, 5.6, 0.3, { at: [xx, 0, 18.9], color: "#d0ae76", glow: 0.16 })
  for (const px of [11.2, 15.6, 18.45]) b.box(0.25, 6.6, 0.4, { at: [px * side, 0, 19.02], color: "#75a6a0" })
  for (const z of [21.65, 24.5]) {
    b.cylinder(0.28, 0.37, 0.12, { at: [side * 4.05, 0, z], color: PAINT.brass, sides: 12 })
    b.cylinder(0.075, 0.1, 1.22, { at: [side * 4.05, 0.1, z], color: "#c0945b", sides: 9 })
    b.ball(0.15, { at: [side * 4.05, 1.37, z], color: "#e3be88", detail: 1 })
  }
  b.tube(
    [
      [side * 4.05, 1.27, 21.65],
      [side * 4.04, 0.93, 23.05],
      [side * 4.05, 1.27, 24.5],
    ],
    0.063,
    { color: "#9c3044", sides: 7 },
  )
}
b.slab(6.9, 12.1, { at: [0, 0.025, 19.3], color: "#ac3c59" })
for (const x of [-3.25, 3.25]) b.slab(0.075, 12.1, { at: [x, 0.035, 19.3], color: "#ddb578" })
for (const side of [-1, 1]) {
  for (let bay = 0; bay < 3; bay++) {
    const cx = side * (25.35 + bay * 8.5),
      h = [11.8, 16.3, 12.9][bay]
    b.box(8.4, h, 5.8, { at: [cx, 0, 13.9], color: ["#514c53", "#354753", "#625456"][bay] })
    b.box(8.65, 0.36, 6.1, { at: [cx, h, 13.9], color: "#8d8377" })
    for (let j = 0; j < 3; j++)
      for (let y = 3.1; y < h - 1; y += 3.2) {
        b.box(1.15, 1.72, 0.16, { at: [cx + (j - 1) * 2.18, y, 16.87], color: (j + bay) % 3 ? "#877d6f" : "#cdc19a", glow: 0.13 })
      }
  }
}

// Tiered pilasters and recessed wall boxes provide a middle layer between the chairs and shell.
for (const side of [-1, 1]) {
  for (let index = 0; index < 7; index++) {
    const z = 9.5 - index * 4.55
    const x = side * 19.25
    b.box(0.72, 9.4, 0.72, { at: [x, 0, z], color: PAINT.gold })
    b.box(1.22, 0.38, 1.18, { at: [x, 0, z], color: PAINT.brass })
    b.box(1.32, 0.32, 1.25, { at: [x, 9.42, z], color: PAINT.paleGold })
    b.box(0.22, 4.6, 2.8, { at: [side * 20.48, 2.0, z], color: index % 2 ? PAINT.wine : PAINT.shadow })
    b.add(new THREE.CapsuleGeometry(0.34, 0.52, 4, 12), { at: [side * 20.08, 5.08, z], turn: [0, 0, Math.PI / 2], color: PAINT.ivory, glow: 1 })
    b.cylinder(0.52, 0.52, 0.18, { at: [side * 19.96, 4.78, z], turn: [0, 0, Math.PI / 2], color: PAINT.gold, sides: 14 })
  }
}

// The same upholstered chair sits on each tier. Its back and cushion have different profiles.
const chair = createBuilder()
function upholsteredOutline(width, height, radius) {
  const a = width / 2,
    z = height / 2,
    s = new THREE.Shape()
  s.moveTo(-a + radius, -z)
  s.lineTo(a - radius, -z)
  s.quadraticCurveTo(a, -z, a, -z + radius)
  s.lineTo(a, z - radius)
  s.quadraticCurveTo(a, z, a - radius, z)
  s.lineTo(-a + radius, z)
  s.quadraticCurveTo(-a, z, -a, z - radius)
  s.lineTo(-a, -z + radius)
  s.quadraticCurveTo(-a, -z, -a + radius, -z)
  return s
}
const backShape = upholsteredOutline(1.3, 1.27, 0.28)
const padShape = upholsteredOutline(1.25, 1.02, 0.18)
const pad = new THREE.ExtrudeGeometry(padShape, {
  depth: 0.13,
  bevelEnabled: true,
  bevelSize: 0.06,
  bevelThickness: 0.045,
  bevelSegments: 2,
  curveSegments: 4,
}).rotateX(-Math.PI / 2)
chair.add(pad, { at: [0, 0.49, -0.04], color: "#c8435c" })
const back = new THREE.ExtrudeGeometry(backShape, {
  depth: 0.15,
  bevelEnabled: true,
  bevelSize: 0.055,
  bevelThickness: 0.065,
  bevelSegments: 2,
  curveSegments: 5,
}).rotateX(0.08)
chair.add(back, { at: [0, 1.0, 0.39], color: "#b23d57" })
chair.box(0.34, 0.47, 0.34, { at: [0, 0, -0.03], color: "#402d30" })
const piping = backShape.getPoints(5).map((p) => [p.x * 0.95, 1.0 + p.y * 0.94, 0.604 + p.y * 0.08])
chair.tube(piping, 0.02, { color: "#cf727f", sides: 4, closed: true })
for (const side of [-1, 1]) {
  chair.box(0.11, 0.55, 0.33, { at: [side * 0.73, 0.1, 0.04], color: "#5e4339" })
  chair.box(0.145, 0.12, 0.9, { at: [side * 0.73, 0.62, 0.03], color: "#af9073" })
}
const chairSpots = []
// Each tier starts at the floor and carries its own piece of the aisle runner.
for (let row = 0; row < 8; row++) {
  const z = -10.3 + row * 2.13
  const rise = 0.14 + row * 0.3
  b.box(34.6, rise, 2.15, { at: [0, -0.04, z], color: row % 2 ? "#285864" : "#32616a" })
  b.slab(3.15, 2.13, { at: [0, rise - 0.034, z], color: "#a43c56" })
  for (const side of [-1, 1]) {
    b.slab(0.055, 2.12, { at: [side * 1.46, rise - 0.025, z], color: "#d39e66" })
    b.box(0.42, 0.08, 0.08, { at: [side * 1.86, rise - 0.14, z - 1.08], color: "#f6c982", glow: 0.78 })
  }
  for (let column = -8; column <= 8; column++) {
    if (Math.abs(column) <= 1) continue
    const x = column * 1.78
    chairSpots.push({ at: [x, rise - 0.04, z - 0.32 * (x / 14) ** 2], turn: x * 0.0065, scale: 1 })
  }
}

// A genuine rear balcony has an underside, a shallow seating deck, face rails and a second row
// of lounge seats. A frontal bridge alone looked like it was hovering in the old room.
b.box(40.2, 0.55, 7.2, { at: [0, 7.7, 8.85], color: PAINT.teal })
b.box(40.5, 0.3, 0.74, { at: [0, 8.15, 5.28], color: PAINT.gold })
b.box(40.7, 0.12, 0.2, { at: [0, 9.25, 5.3], color: PAINT.brass })
for (let x = -18.6; x <= 18.6; x += 0.62) b.box(0.07, 1.0, 0.07, { at: [x, 8.25, 5.3], color: PAINT.paleGold })
for (const x of [-16.5, -11, -5.5, 0, 5.5, 11, 16.5]) b.ball(0.18, { at: [x, 8.22, 5.0], color: PAINT.ivory, glow: 0.75, detail: 1 })
for (let column = -7; column <= 7; column++) {
  if (Math.abs(column) < 1) continue
  const x = column * 1.88
  chairSpots.push({ at: [x, 8.25, 9.15], turn: x * 0.007, scale: 1 })
}

// Stacked opal diffusers cast a soft pool of light. Their bronze rims stay fine in silhouette.
for (const [x, z, scale] of [
  [0, -3.4, 1],
  [-10.7, -4.8, 0.72],
  [10.7, -4.8, 0.72],
]) {
  b.group({ at: [x, 12.2, z], scale }, () => {
    b.cylinder(0.036, 0.036, 2.9, { at: [0, 0.26, 0], color: PAINT.brass, sides: 8 })
    for (const [radius, y] of [
      [0.92, -0.12],
      [0.72, -0.39],
      [0.45, -0.63],
    ]) {
      b.lathe(
        [
          [radius * 0.72, 0],
          [radius, 0.13],
          [radius, 0.27],
          [radius * 0.9, 0.32],
        ],
        { at: [0, y, 0], color: "#f4edda", glow: 0.88, sides: 32 },
      )
      b.add(new THREE.TorusGeometry(radius, 0.035, 5, 32).rotateX(Math.PI / 2), { at: [0, y + 0.24, 0], color: "#c8ab7f" })
    }
    b.ball(0.09, { at: [0, -0.66, 0], color: "#e2c999", detail: 1 })
  })
}

// The pipes on each side of the screen step down under the grilles. Their outer casings meet
// the teal back wall, which catches light in the gap between the curtains and the side boxes.
b.box(40.8, 14.35, 0.36, { at: [0, 0, -20.2], color: "#397779" })
for (const side of [-1, 1]) {
  const cx = side * 15.62
  b.box(4.0, 8.8, 0.5, { at: [cx, 1.4, -18.0], color: "#244c5c" })
  for (const offset of [-1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35]) {
    const h = 7.3 - 1.9 * Math.abs(offset)
    b.cylinder(0.125, 0.125, h, { at: [cx + offset, 2.15, -17.62], color: Math.abs(offset) > 0.9 ? "#c9bd9e" : "#d2d6c4", sides: 12, glow: 0.15 })
  }
  b.box(4.35, 0.27, 0.64, { at: [cx, 1.47, -17.91], color: "#c9b68c" })
  b.box(4.25, 0.18, 0.6, { at: [cx, 10.0, -17.91], color: "#c9b68c" })
}
for (let i = -4; i <= 4; i++) {
  const h = 2.55 - Math.abs(i) * 0.34
  b.box(0.24, h, 0.25, { at: [i * 0.58, 9.71, 19.41], color: i % 2 ? "#b8dad0" : "#e6eee2", glow: 0.4 })
}

// The projection is a small original night skyline, built directly in the screen plane.
// Its separate depth layers keep the skyline, river and lit windows legible from the balcony.
function flatShape(outline, color, z, glow = 0) {
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))
  b.add(new THREE.ShapeGeometry(shape), { at: [0, 0, z], color, glow })
}

function projectCity() {
  const surface = -18.55
  const halfWidth = 7.15
  const bottom = 2.8
  b.box(halfWidth * 2 + 0.36, 6.9, 0.2, { at: [0, bottom - 0.18, surface - 0.18], color: "#442f38" })
  const sky = new THREE.PlaneGeometry(halfWidth * 2, 9.35 - bottom, 1, 5)
  const dusk = ["#8cabb2", "#7898a8", "#5d849c", "#4b718e", "#3b5d7c", "#314e71"]
  b.add(sky, {
    at: [0, (9.35 + bottom) / 2, surface],
    glow: 0.67,
    paint: (_, y) => dusk[Math.max(0, Math.min(5, Math.round((y / (9.35 - bottom) + 0.5) * 5)))],
  })
  b.add(new THREE.CircleGeometry(1.14, 64), { at: [3.92, 7.75, surface + 0.035], color: "#ffe5ac", glow: 0.86 })
  for (const [x, y, size] of [
    [-5.9, 8.4, 0.09],
    [-4.1, 7.6, 0.055],
    [-2.9, 8.85, 0.065],
    [-0.55, 7.95, 0.065],
    [1.25, 8.7, 0.08],
    [6.15, 8.5, 0.06],
  ]) {
    flatShape(
      [
        [x, y + size],
        [x + size * 0.5, y],
        [x, y - size],
        [x - size * 0.5, y],
      ],
      "#fff0c6",
      surface + 0.05,
      0.82,
    )
  }
  flatShape(
    [
      [-7.15, 2.8],
      [7.15, 2.8],
      [7.15, 5.7],
      [5.95, 6.0],
      [4.55, 5.63],
      [3.4, 6.35],
      [1.6, 5.65],
      [-0.1, 6.3],
      [-2.0, 5.68],
      [-3.4, 6.15],
      [-4.6, 5.35],
      [-6.1, 6.02],
      [-7.15, 5.78],
    ],
    "#78b4a8",
    surface + 0.065,
    0.62,
  )
  const blocks = [
    [-6.55, 0.97, 1.1],
    [-5.48, 0.82, 1.7],
    [-4.61, 0.65, 1.28],
    [-3.88, 0.62, 2.45],
    [-3.13, 0.82, 1.78],
    [-2.23, 0.84, 1.48],
    [-1.28, 1.05, 2.78],
    [-0.21, 0.87, 1.03],
    [0.66, 0.78, 1.6],
  ]
  for (const [x, width, height] of blocks) {
    const foot = 3.55,
      ledge = foot + height
    flatShape(
      [
        [x - width / 2, foot],
        [x + width / 2, foot],
        [x + width / 2, ledge],
        [x + width * 0.28, ledge],
        [x + width * 0.28, ledge + 0.2],
        [x - width * 0.28, ledge + 0.2],
        [x - width * 0.28, ledge],
        [x - width / 2, ledge],
      ],
      "#294754",
      surface + 0.09,
      0.42,
    )
    for (let row = 0; row < Math.floor(height / 0.46); row++) {
      const y = foot + 0.26 + row * 0.43
      for (const column of [-0.2, 0.2]) {
        const cx = x + width * column
        flatShape(
          [
            [cx - 0.045, y],
            [cx + 0.045, y],
            [cx + 0.045, y + 0.14],
            [cx - 0.045, y + 0.14],
          ],
          "#ebbb72",
          surface + 0.105,
          0.8,
        )
      }
    }
  }
  flatShape(
    [
      [-1.52, 6.35],
      [-1.03, 6.35],
      [-1.17, 6.65],
      [-1.25, 7.17],
      [-1.32, 6.65],
    ],
    "#294754",
    surface + 0.108,
    0.42,
  )
  flatShape(
    [
      [-7.15, 2.8],
      [7.15, 2.8],
      [7.15, 4.03],
      [5.2, 4.26],
      [2.6, 4.15],
      [-0.3, 3.9],
      [-3.1, 3.78],
      [-7.15, 3.91],
    ],
    "#285a67",
    surface + 0.13,
    0.57,
  )
  for (const [x, y, length] of [
    [2.7, 3.81, 1.7],
    [3.74, 3.58, 1.6],
    [2.98, 3.29, 2.24],
    [1.77, 3.02, 1.7],
    [-2.63, 3.48, 1.12],
  ]) {
    flatShape(
      [
        [x - length * 0.5, y],
        [x + length * 0.5, y],
        [x + length * 0.38, y + 0.052],
        [x - length * 0.38, y + 0.052],
      ],
      "#e3b57e",
      surface + 0.155,
      0.76,
    )
  }
  for (const [x, height] of [
    [2.03, 1.16],
    [5.87, 0.99],
  ]) {
    b.box(0.14, height, 0.035, { at: [x, 4.05, surface + 0.175], color: "#253848", glow: 0.32 })
  }
  const bridge = [
    [0.91, 4.15],
    [2.03, 4.28],
    [3.61, 4.18],
    [5, 4.25],
    [5.87, 4.26],
    [7.15, 4.18],
  ]
  flatShape(
    [
      ...bridge,
      ...bridge
        .slice()
        .reverse()
        .map(([x, y]) => [x, y - 0.1]),
    ],
    "#203e4e",
    surface + 0.19,
    0.45,
  )
  b.tube(
    [
      [0.94, 4.15, surface + 0.21],
      [1.55, 4.42, surface + 0.21],
      [2.03, 5.2, surface + 0.21],
      [3.0, 4.67, surface + 0.21],
      [3.95, 4.48, surface + 0.21],
      [4.9, 4.61, surface + 0.21],
      [5.87, 5.04, surface + 0.21],
      [6.5, 4.45, surface + 0.21],
      [7.13, 4.19, surface + 0.21],
    ],
    0.026,
    { color: "#f3d098", sides: 5, glow: 0.65 },
  )
}

// Pleats narrow at each tie and open again at the hem. The woven surface is continuous.
function curtainWing(side) {
  const cloth = new THREE.PlaneGeometry(1, 1, 44, 22)
  const points = cloth.attributes.position
  for (let i = 0; i < points.count; i++) {
    const v = points.getY(i) + 0.5
    const u = side > 0 ? points.getX(i) + 0.5 : 0.5 - points.getX(i)
    const gather = Math.exp(-(((v - 0.38) / 0.22) ** 2))
    const edge = 7.12 + 2.4 * gather + 0.28 * (1 - v)
    const x = side * (edge + (11.12 - edge) * u)
    const wave = Math.cos(u * Math.PI * 12 + 0.43 * Math.sin(v * Math.PI))
    points.setXYZ(i, x, 1.22 + v * 8.97 + 0.1 * wave * (1 - v), -17.05 + wave * (0.13 + 0.23 * (1 - gather)) + 0.18 * (1 - v))
  }
  cloth.computeVertexNormals()
  b.add(cloth, {
    paint: (_, y, z) => {
      const fold = z + 17.05 - 0.18 * (1 - (y - 1.22) / 8.97)
      return fold > 0.15 ? "#d9546c" : fold > -0.04 ? "#c53e5e" : "#a62f52"
    },
  })
  b.tube(
    [
      [side * 9.34, 4.65, -16.67],
      [side * 9.84, 4.48, -16.56],
      [side * 10.62, 4.77, -16.82],
    ],
    0.077,
    { color: "#f4bf68", sides: 7 },
  )
  b.tube(
    [
      [side * 9.7, 4.52, -16.6],
      [side * 9.42, 3.95, -16.48],
      [side * 9.43, 3.69, -16.47],
    ],
    0.046,
    { color: "#d5a347", sides: 6 },
  )
  b.cone(0.14, 0.35, { at: [side * 9.43, 3.36, -16.47], color: "#e9b65e", sides: 10 })
}

function topSwag(x, width) {
  const cloth = new THREE.PlaneGeometry(1, 1, 38, 8)
  const points = cloth.attributes.position
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i) + 0.5,
      v = points.getY(i) + 0.5
    const drop = Math.sin(u * Math.PI)
    const pleat = Math.cos(u * Math.PI * 15)
    points.setXYZ(i, x + (u - 0.5) * width, 9.95 + 1.15 * v - drop * (0.68 - 0.32 * v), -16.65 + pleat * 0.12 - drop * 0.08)
  }
  cloth.computeVertexNormals()
  b.add(cloth, { paint: (_, y, z) => (z > -16.68 ? "#cc4561" : "#a93051") })
  const fringe = Array.from({ length: 23 }, (_, i) => {
    const u = i / 22
    return [x + (u - 0.5) * width, 9.94 - 0.68 * Math.sin(u * Math.PI), -16.47]
  })
  b.tube(fringe, 0.045, { color: "#e2ad59", sides: 6 })
}

function theatreStage() {
  for (let step = 0; step < 3; step++) {
    const reach = 2.45 - step * 0.48,
      w = 23.5 - step * 0.82
    const lip = [
      [w / 2, -20.8],
      [-w / 2, -20.8],
      ...Array.from({ length: 21 }, (_, i) => {
        const angle = Math.PI - (i * Math.PI) / 20
        return [(Math.cos(angle) * w) / 2, -16 + reach * Math.sin(angle)]
      }),
    ]
    b.extrude(lip, 0.28, { at: [0, 0.24 + step * 0.28, 0], color: step % 2 ? "#9e8575" : "#314e54" })
  }
  for (const side of [-1, 1]) {
    curtainWing(side)
    for (let order = 0; order < 3; order++) {
      const x = side * (11.18 + 0.55 * order),
        h = 10.25 + 0.43 * order
      b.box(0.48, h, 0.56, { at: [x, 0.96, -17.35 - 0.17 * order], color: order % 2 ? "#cab28b" : "#528b87", glow: 0.18 })
      b.box(0.13, h, 0.18, { at: [x - 0.09, 0.98, -16.99 - 0.17 * order], color: "#f4cf88", glow: 0.36 })
      b.box(2 * Math.abs(x), 0.38, 0.55, { at: [0, h + 0.85, -17.35 - 0.17 * order], color: order % 2 ? "#638c86" : "#cbbda2", glow: 0.22 })
    }
  }
  for (const x of [-6.9, 0, 6.9]) topSwag(x, 7.05)
  projectCity()
  const crownY = 11.95,
    crownZ = -17.14
  for (let i = 0; i < 13; i++) {
    const a = Math.PI * (0.08 + (0.84 * i) / 13),
      bAngle = Math.PI * (0.08 + (0.84 * (i + 1)) / 13)
    const rim = (t) => [Math.cos(t) * 5.1, crownY + Math.sin(t) * 2.22]
    flatShape([[0, crownY], rim(a + 0.014), rim(bAngle - 0.014)], i % 2 ? "#dfad62" : "#b67e47", crownZ, 0.35)
  }
}
theatreStage()

export const BUILT = b.geometry()
export const TERRAIN = null
export const SCATTER = [{ geometry: chair.geometry(), spots: chairSpots }]
export const WATER = []
export const AIR = [
  { kind: "dust", count: 120, box: [39, 13, 46], band: [0.5, 11.5], size: 0.016, drift: 0.11, fall: -0.006, color: "#ffe4a5", opacity: 0.3, shy: 0.1 },
]
export const LAMPS = [
  { at: [0, 8.6, -8], color: "#ffd786", power: 46, reach: 26 },
  { at: [-10, 6, -3], color: "#ffbb74", power: 22, reach: 17 },
  { at: [10, 6, -3], color: "#ffbb74", power: 22, reach: 17 },
  { at: [0, 7.2, 14], color: "#ffe1a2", power: 34, reach: 18 },
  { at: [-16, 7.8, 7], color: "#fff0bf", power: 12, reach: 12 },
  { at: [16, 7.8, 7], color: "#fff0bf", power: 12, reach: 12 },
]
// The projector's throw, from its port high in the back wall to the picture: the one thing a
// picture palace has that no other room does.
export const BEAMS = [
  { from: [0, 10.7, 15.4], to: [0, SCREEN.at[1], SCREEN.at[2] + 0.3], size: [0.5, 0.23], grow: 28.6, color: "#cfe4ff", strength: 0.07, fade: 1.5 },
]
export const ASSETS = []
export const SETTING = {
  sun: 0.6,
  ambient: 1.38,
  fog: 0.16,
  evenFog: true,
  shadow: [24, 34],
  sunAt: 36,
  sunY: 0.82,
  bias: [-0.00025, 0.025],
  near: 0.08,
}
