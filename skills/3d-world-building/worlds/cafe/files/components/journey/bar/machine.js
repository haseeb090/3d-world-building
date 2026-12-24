// The lever machine: a domed column boiler with its groups round it, as the grand ones of the
// 1920s stood on a bar, and with a crest of its own. In metres, standing on y = 0, its front to +z.
// Only geometry, so the tests can load it; Bar.js gives it its chrome and works its levers.
import * as THREE from "three"
import { createBuilder } from "../world/build.js"
import { grow, leaf } from "../world/flora.js"
import { write } from "../world/letters.js"

const TAU = Math.PI * 2
export const CHROME = { color: "#d6d9d9", metal: 1, rough: 0.05 }
export const BRASS = { color: "#e0b566", metal: 1, rough: 0.13 }
export const BLACK = { color: "#15110f", rough: 0.2 }
export const PORCELAIN = { color: "#f3f0e7", rough: 0.12 }
export const ENAMEL = { color: "#0e4a35", rough: 0.1 }
const DARK = { color: "#0a0908", rough: 0.5 }
const [INK, PASTE] = [ENAMEL, PORCELAIN].map(({ color }) => new THREE.Color(color))

// Each group: its angle round the boiler, and how far round its handle is turned. Then what is the
// same for both: how far out they stand, and the heights that matter to what is poured under them.
export const GROUPS = [{ angle: -0.92, twist: -0.5 }, { angle: 0.92, twist: 1.42 }]
export const GROUP = { out: 0.266, pivot: 0.548, grille: 0.0595, spout: 0.2045, apart: 0.0142 }

const ring = (b, r, thick, y, part, sides = 96, round = 8) => b.add(new THREE.TorusGeometry(r, thick, round, sides).rotateX(Math.PI / 2), { at: [0, y, 0], ...part })

// A profile with its corners drawn into one curve, for what shows a room in it.
const eased = (profile) => new THREE.CatmullRomCurve3(profile.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, "centripetal").getPoints(profile.length * 3).map(({ x, y }) => [x, y])

// A turned length whose surface is reeded: `ribs` round it, each `deep` metres proud.
function reeded(b, profile, ribs, deep, part) {
  const rows = eased(profile).map(([r, y]) => Array.from({ length: ribs * 6 }, (_, step) => {
    const a = (step / (ribs * 6)) * TAU
    const out = r + deep * Math.abs(Math.sin((a * ribs) / 2)) ** 0.8
    return [Math.sin(a) * out, y, Math.cos(a) * out]
  }))
  b.skin(rows, { closed: true, fine: 1, ...part })
}

// A small cup, standing or turned over to warm.
export function demitasse(b, options = {}) {
  const outer = [[0.0001, 0.002], [0.0165, 0.002], [0.0178, 0], [0.0194, 0.0006], [0.0192, 0.0042], [0.0214, 0.0086], [0.0246, 0.0165], [0.0272, 0.026], [0.0291, 0.036], [0.03, 0.0428], [0.03006, 0.0431], [0.0303, 0.0466], [0.03034, 0.0469], [0.0308, 0.0525]]
  const inner = [[0.0304, 0.0538], [0.0296, 0.0538], [0.0289, 0.0524], [0.0276, 0.038], [0.0252, 0.0238], [0.019, 0.0118], [0.0001, 0.0092]]
  b.group(options, () => {
    b.lathe([...outer, ...inner], { sides: 32, ...PORCELAIN, paint: (_, y) => (y > 0.043 && y < 0.04675 ? INK : PASTE) })
    b.tube([[0.0285, 0.0425, 0], [0.04, 0.0455, 0], [0.0468, 0.039, 0], [0.0445, 0.028, 0], [0.034, 0.0205, 0], [0.0252, 0.0195, 0]], (u) => 0.0033 - 0.0006 * Math.sin(u * Math.PI), { sides: 8, steps: 14, ...PORCELAIN })
  })
}

// The crest: a bean in enamel, the sun behind it, a branch of coffee either side.
function crest(b) {
  b.lathe([[0.0001, 0], [0.018, 0], [0.019, 0.003], [0.0135, 0.007], [0.0075, 0.012], [0.0085, 0.018], [0.0062, 0.026], [0.0042, 0.034], [0.0042, 0.05], [0.0001, 0.05]], { sides: 22, edge: 0.0008, ...BRASS })
  const middle = 0.094
  b.group({ at: [0, middle, 0] }, () => {
    b.add(new THREE.TorusGeometry(0.0315, 0.0029, 10, 64), BRASS)
    for (const side of [0, Math.PI]) {
      b.group({ turn: side }, () => {
        b.round(0.0305, 0.003, { turn: [Math.PI / 2, 0, 0], sides: 32, edge: 0.001, ...ENAMEL })
        // A bean: two halves with the crease between them.
        for (const half of [-1, 1]) b.ball(1, { at: [half * 0.0058, 0, 0.0032], scale: [0.0064, 0.0165, 0.0048], turn: [0, 0, -0.32], detail: 3, ...BRASS })
      })
    }
    for (let ray = 0; ray < 28; ray++) {
      const a = (ray / 28) * TAU
      const long = ray % 2 ? 0.019 : 0.03
      b.group({ turn: [0, 0, -a] }, () => b.cone(0.0034, long, { at: [0, 0.0335, 0], scale: [1, 1, 0.5], sides: 6, ...BRASS }))
    }
    for (const side of [-1, 1]) {
      b.group({ scale: [side, 1, 1] }, () => {
        const along = (u) => {
          const a = -1.45 + u * 2.15
          const r = 0.069 + 0.006 * Math.sin(u * Math.PI)
          return [Math.cos(a) * r, Math.sin(a) * r]
        }
        b.tube(Array.from({ length: 9 }, (_, step) => [...along(step / 8), 0]), (u) => 0.0023 - 0.0014 * u, { sides: 8, steps: 32, ...BRASS })
        for (let index = 0; index < 9; index++) {
          const u = 0.12 + (index / 9) * 0.9
          const [x, y] = along(u)
          const [x2, y2] = along(u + 0.02)
          const way = Math.atan2(y2 - y, x2 - x)
          for (const lean of [-0.75, 0.75]) {
            const long = 0.021 * (1 - 0.3 * u)
            // Laid in the plane of the crest: from +z, up its own length, to the way it grows.
            b.group({ at: [x, y, lean > 0 ? 0.0012 : -0.0012], turn: [0, 0, way + lean - Math.PI / 2] }, () => grow(b, leaf({ length: long, width: long * 0.44, color: BRASS.color, fold: 0.35, curl: 0.12, steps: 3 }), { turn: [-Math.PI / 2, 0, 0], ...BRASS, rough: 0.3, glow: 0.1, through: 0 }))
          }
          if (index % 2) b.ball(0.0036, { at: [x + 0.004, y + 0.002, 0.0035], detail: 2, ...BRASS })
        }
      })
    }
  })
}

// A gauge on the front of the boiler: its case, its face, its marks and its needle.
function gauge(b, at, needle) {
  b.group({ at }, () => {
    b.group({ turn: [Math.PI / 2, 0, 0] }, () => {
      b.lathe([[0.034, -0.03], [0.034, 0.012], [0.0385, 0.015], [0.0405, 0.019], [0.0395, 0.024], [0.0362, 0.0258], [0.0342, 0.0235], [0.0342, 0.019]], { sides: 48, edge: 0.0007, ...BRASS })
      b.cylinder(0.0345, 0.0345, 0.001, { at: [0, 0.018, 0], sides: 32, color: "#f4efdf", rough: 0.45 })
    })
    const mark = (a, from, to, wide, color) => b.box(wide, to - from, 0.0004, { edge: 0, at: [Math.sin(a) * from, Math.cos(a) * from, 0.0192], turn: [0, 0, -a], color, rough: 0.5 })
    for (let step = 0; step <= 24; step++) mark(-2.2 + (step / 24) * 4.4, step % 6 ? 0.0282 : 0.0262, 0.0315, step % 6 ? 0.0006 : 0.0011, "#1c1a17")
    // The part of the scale it is worked in.
    for (let step = 0; step < 16; step++) mark(0.55 + (step / 16) * 0.85, 0.0232, 0.0248, 0.0017, "#1b6b49")
    ;["0", "4", "8", "12", "16"].forEach((figure, index) => {
      const a = -2.2 + index * 1.1
      write(b, figure, { size: 0.0052, weight: 0.17, deep: 0.0003, at: [Math.sin(a) * 0.0212, Math.cos(a) * 0.0212 - 0.0026, 0.0191], color: "#1c1a17", rough: 0.5 })
    })
    b.group({ turn: [0, 0, -needle] }, () => {
      b.extrude([[-0.0011, 0.008], [0.0011, 0.008], [0.0003, -0.0275], [-0.0003, -0.0275]], 0.0005, { turn: [Math.PI / 2, 0, 0], at: [0, 0, 0.0203], color: "#15110f", rough: 0.4 })
    })
    b.round(0.0036, 0.0022, { at: [0, 0, 0.0195], turn: [Math.PI / 2, 0, 0], sides: 20, edge: 0.0006, ...BRASS })
  })
}

// One group: its neck, its cylinder, and the handle locked under it with its two spouts.
function group(b, twist) {
  const { out, spout, apart } = GROUP
  b.group({ at: [0, 0.386, 0.17], turn: [Math.PI / 2, 0, 0] }, () => {
    b.lathe([[0.036, 0], [0.036, 0.008], [0.031, 0.011], [0.0265, 0.018], [0.0255, 0.075]], { sides: 32, edge: 0.001, ...CHROME })
    b.lathe([[0.0385, 0.0285], [0.041, 0.031], [0.041, 0.0405], [0.0385, 0.043], [0.026, 0.043]], { sides: 6, flat: true, ...BRASS })
  })
  b.group({ at: [0, 0, out] }, () => {
    // The bell, the cylinder above it with its rings, and the cap the rod comes out of.
    b.lathe([[0.0001, 0.307], [0.0335, 0.307], [0.0385, 0.3005], [0.0432, 0.3005], [0.0468, 0.304], [0.0472, 0.312], [0.0466, 0.32], [0.0445, 0.3265], [0.0438, 0.338], [0.0418, 0.352], [0.0372, 0.364], [0.0332, 0.372], [0.0318, 0.384], [0.0312, 0.47], [0.0326, 0.473], [0.0345, 0.4765]], { sides: 48, edge: 0.0007, ...CHROME })
    for (let fin = 0; fin < 6; fin++) ring(b, 0.0322, 0.0022, 0.397 + fin * 0.0098, CHROME, 40, 6)
    b.lathe([[0.0335, 0.4765], [0.0365, 0.4785], [0.0372, 0.4835], [0.0365, 0.4885], [0.0335, 0.4905]], { sides: 40, edge: 0.0005, ...BRASS })
    b.lathe([[0.0342, 0.4905], [0.034, 0.496], [0.029, 0.503], [0.018, 0.507], [0.0135, 0.5085], [0.0128, 0.5155], [0.0001, 0.5155]], { sides: 40, edge: 0.0008, ...CHROME })
    b.cylinder(0.0062, 0.0062, 0.032, { at: [0, 0.514, 0], sides: 18, ...CHROME })
    b.box(0.017, 0.026, 0.02, { at: [0, 0.533, 0], edge: 0.0025, ...CHROME })
    // What is locked under it.
    b.group({ turn: twist }, () => {
      b.lathe([[0.0001, 0.2515], [0.0098, 0.2515], [0.0112, 0.2535], [0.013, 0.2572], [0.024, 0.2602], [0.0338, 0.2638], [0.0384, 0.2685], [0.0404, 0.2745], [0.041, 0.2855], [0.0428, 0.2875], [0.0432, 0.2955], [0.0415, 0.2985], [0.0001, 0.2985]], { sides: 48, edge: 0.0006, ...CHROME })
      for (const side of [0.9, 0.9 + Math.PI]) b.group({ turn: side }, () => b.box(0.017, 0.006, 0.009, { at: [0, 0.291, 0.0455], edge: 0.0015, ...CHROME }))
      b.group({ at: [0, 0.2825, 0], turn: [Math.PI / 2 + 0.09, 0, 0] }, () => {
        b.lathe([[0.013, 0.036], [0.0118, 0.044], [0.0092, 0.055], [0.0086, 0.075], [0.0094, 0.081]], { sides: 22, ...CHROME })
        b.lathe([[0.0095, 0.0805], [0.0128, 0.0815], [0.0133, 0.0875], [0.0122, 0.0935], [0.01, 0.0945]], { sides: 22, edge: 0.0006, ...BRASS })
        b.lathe([[0.0105, 0.094], [0.0118, 0.096], [0.0134, 0.112], [0.0152, 0.135], [0.0166, 0.16], [0.0168, 0.18], [0.0156, 0.196], [0.0122, 0.2055], [0.006, 0.2095], [0.0001, 0.21]], { sides: 26, ...BLACK })
        b.lathe([[0.0001, 0.2085], [0.0052, 0.2085], [0.0058, 0.2105], [0.0046, 0.2128], [0.0001, 0.2135]], { sides: 18, ...BRASS })
      })
      // The spouts part under the basket, turn down, and are cut off square.
      b.lathe([[0.0001, 0.2365], [0.0052, 0.2368], [0.0088, 0.2395], [0.0098, 0.244], [0.0094, 0.2525]], { sides: 22, ...CHROME })
      for (const side of [-1, 1]) {
        b.group({ scale: [side, 1, 1] }, () => {
          b.tube([[0.001, 0.2448, 0], [0.0068, 0.2425, 0], [0.0122, 0.2358, 0], [apart - 0.0008, 0.2255, 0], [apart, 0.2145, 0], [apart, spout, 0]], (u) => 0.0073 - 0.0013 * u, { sides: 18, steps: 36, ...CHROME })
          ring2(b, apart, spout, 0.0053, 0.0009)
          b.cylinder(0.0048, 0.0048, 0.0004, { at: [apart, spout + 0.0008, 0], sides: 18, color: "#2a1409", rough: 0.12 })
        })
      }
    })
  })
}
const ring2 = (b, x, y, r, thick) => b.add(new THREE.TorusGeometry(r, thick, 8, 28).rotateX(Math.PI / 2), { at: [x, y, 0], ...CHROME })

// A steam pipe: its valve, its black wheel, the ball it swings on and the pipe itself.
function steamer(b) {
  b.group({ at: [0, 0.5, 0.17], turn: [Math.PI / 2 - 0.18, 0, 0] }, () => {
    b.lathe([[0.024, 0], [0.024, 0.006], [0.0155, 0.01], [0.0135, 0.016], [0.0135, 0.05], [0.0175, 0.053], [0.0175, 0.064], [0.0125, 0.068], [0.0088, 0.071], [0.0088, 0.09], [0.0001, 0.09]], { sides: 26, edge: 0.0007, ...CHROME })
    b.lathe([[0.0092, 0.0885], [0.0138, 0.09], [0.0138, 0.096], [0.0092, 0.0975]], { sides: 22, edge: 0.0005, ...BRASS })
    reeded(b, [[0.0105, 0.0965], [0.0195, 0.098], [0.0232, 0.102], [0.0238, 0.111], [0.0222, 0.1165], [0.016, 0.119]], 10, 0.0032, BLACK)
    b.lathe([[0.0001, 0.1175], [0.0185, 0.1185], [0.0185, 0.1192], [0.0112, 0.1205], [0.0098, 0.1235], [0.0001, 0.1245]], { sides: 22, ...BRASS })
  })
  b.ball(0.0148, { at: [0, 0.4745, 0.2285], detail: 4, ...CHROME })
  b.tube([[0, 0.468, 0.2305], [0, 0.445, 0.246], [0, 0.405, 0.264], [0, 0.335, 0.279], [0, 0.255, 0.2835], [0, 0.185, 0.277], [0, 0.142, 0.266]], 0.0049, { sides: 18, steps: 64, ...CHROME })
  b.group({ at: [0, 0.147, 0.2675], turn: [Math.PI + 0.26, 0, 0] }, () => b.lathe([[0.0052, 0], [0.0068, 0.003], [0.0072, 0.013], [0.006, 0.0175], [0.0034, 0.0195], [0.0001, 0.02]], { sides: 18, ...CHROME }))
}

// The whole of it but the levers.
export function machine() {
  const b = createBuilder({ edge: 0.001 })
  // The foot, the tray let into it and the rings the cups stand on.
  b.lathe([[0.26, 0], [0.285, 0], [0.291, 0.003], [0.2925, 0.008], [0.2925, 0.024], [0.289, 0.03], [0.2835, 0.034], [0.281, 0.04], [0.281, 0.058], [0.2785, 0.0625], [0.2745, 0.0625], [0.2725, 0.059], [0.2725, 0.036]], { sides: 96, edge: 0.0012, ...CHROME })
  b.lathe([[0.2725, 0.036], [0.12, 0.036]], { sides: 72, ...DARK })
  for (let r = 0.1395; r < 0.271; r += 0.0119) ring(b, r, 0.0023, 0.0572, { ...CHROME, rough: 0.1 }, 88, 8)
  for (let bar = 0; bar < 12; bar++) b.group({ turn: (bar / 12) * TAU + 0.13 }, () => b.box(0.0032, 0.006, 0.142, { at: [0, 0.0495, 0.2015], ...CHROME, rough: 0.1 }))
  // The column.
  b.lathe([[0.137, 0.036], [0.137, 0.0615], [0.1335, 0.066], [0.124, 0.0685], [0.1175, 0.074], [0.1165, 0.083]], { sides: 80, edge: 0.0012, ...BRASS })
  reeded(b, [[0.112, 0.082], [0.1065, 0.1], [0.1025, 0.135], [0.1025, 0.17], [0.1065, 0.2], [0.1125, 0.219]], 34, 0.0045, CHROME)
  b.lathe([[0.1165, 0.217], [0.1215, 0.22], [0.1235, 0.226], [0.1215, 0.232], [0.1165, 0.235]], { sides: 80, edge: 0.0008, ...BRASS })
  // The boiler, its bands and their rivets.
  b.lathe([[0.114, 0.234], [0.13, 0.2365], [0.149, 0.2435], [0.1655, 0.256], [0.1755, 0.272], [0.1795, 0.291], [0.181, 0.33], [0.1815, 0.43], [0.181, 0.545], [0.1795, 0.585], [0.177, 0.617]], { sides: 112, ...CHROME })
  for (const [y, r] of [[0.279, 0.1785], [0.5915, 0.1795]]) {
    b.lathe([[r, y], [r + 0.0045, y + 0.0015], [r + 0.0052, y + 0.005], [r + 0.0052, y + 0.021], [r + 0.0045, y + 0.0245], [r, y + 0.026]], { sides: 96, edge: 0.0006, ...BRASS })
    for (let rivet = 0; rivet < 36; rivet++) b.group({ turn: (rivet / 36) * TAU }, () => b.lathe([[0.0044, 0], [0.004, 0.0015], [0.0025, 0.0028], [0.0001, 0.0033]], { at: [0, y + 0.013, r + 0.0048], turn: [Math.PI / 2, 0, 0], sides: 12, ...BRASS }))
  }
  // The gallery: a shelf, its rail, and cups turned over on it to warm.
  b.lathe([[0.177, 0.615], [0.2, 0.6165], [0.236, 0.6225], [0.2465, 0.6255], [0.249, 0.6305], [0.2465, 0.636], [0.24, 0.6375], [0.15, 0.6375]], { sides: 96, edge: 0.0008, ...CHROME })
  ring(b, 0.239, 0.0042, 0.6885, BRASS, 96, 8)
  for (let post = 0; post < 16; post++) b.group({ turn: ((post + 0.5) / 16) * TAU }, () => b.lathe([[0.0062, 0.637], [0.0062, 0.6395], [0.0034, 0.642], [0.0028, 0.655], [0.0042, 0.662], [0.0028, 0.669], [0.003, 0.6835], [0.0064, 0.687], [0.0066, 0.6915], [0.0046, 0.6955], [0.0062, 0.699], [0.0066, 0.7035], [0.0046, 0.708], [0.0001, 0.7095]], { at: [0, 0, 0.239], sides: 14, ...BRASS }))
  for (let cup = 0; cup < 14; cup++) {
    if (cup === 5 || cup === 9) continue
    const a = (cup / 14) * TAU + 0.2
    demitasse(b, { at: [Math.sin(a) * 0.1965, 0.6918, Math.cos(a) * 0.1965], turn: [Math.PI, a * 2.7 + cup, 0], scale: 1.0 })
  }
  // The dome and its crest.
  const dome = Array.from({ length: 27 }, (_, step) => {
    const a = (step / 26) * (Math.PI / 2) * 0.93
    return [0.1465 * Math.cos(a) ** 0.92, 0.664 + 0.158 * Math.sin(a)]
  })
  b.lathe([[0.1545, 0.6375], [0.1545, 0.6455], [0.1515, 0.6505], [0.148, 0.6535], [0.1465, 0.659], ...dome], { sides: 112, ...CHROME })
  ring(b, 0.1495, 0.0036, 0.6545, BRASS, 80, 6)
  b.lathe([[0.024, 0.8195], [0.029, 0.8215], [0.0295, 0.8265], [0.025, 0.8305], [0.0165, 0.8335], [0.0145, 0.8395], [0.0185, 0.8445], [0.0185, 0.8485], [0.0001, 0.8485]], { sides: 32, edge: 0.0008, ...BRASS })
  b.group({ at: [0, 0.8485, 0], scale: 1.12 }, () => crest(b))
  // Its face: two gauges, the name on enamel, and the glass that shows the water.
  for (const [side, needle] of [[-1, 0.86], [1, 1.02]]) b.group({ turn: side * 0.268 }, () => gauge(b, [0, 0.527, 0.1845], needle))
  const oval = (r, wide, high) => Array.from({ length: 64 }, (_, step) => {
    const a = (step / 64) * TAU
    const x = Math.cos(a) * wide
    return [Math.sin(x / r) * r, Math.sin(a) * high, Math.cos(x / r) * r]
  })
  b.group({ at: [0, 0.4175, 0] }, () => {
    b.skin([oval(0.1815, 0.079, 0.0385), oval(0.1852, 0.0785, 0.038), oval(0.1862, 0.077, 0.0365), oval(0.1862, 0.0755, 0.035), oval(0.185, 0.0745, 0.034)], { closed: true, fine: 1, ...BRASS })
    // (The plate is bent to the boiler: rows of it, across.)
    b.skin(Array.from({ length: 13 }, (_, row) => {
      const v = -1 + (row / 12) * 2
      const half = 0.0748 * Math.sqrt(Math.max(0.0004, 1 - v * v))
      return Array.from({ length: 17 }, (_, step) => {
        const x = half * (-1 + (step / 16) * 2)
        return [Math.sin(x / 0.1852) * 0.1852, v * 0.0342, Math.cos(x / 0.1852) * 0.1852]
      })
    }), { fine: 1, flip: true, ...ENAMEL })
    write(b, "OTTIMITTO", { size: 0.0156, weight: 0.17, space: 0.35, deep: 0.0013, round: 0.1852, at: [0, -0.0078, 0], color: "#f0dca4", rough: 0.4 })
    for (const [x, y] of [[0, 0.0212], [0, -0.0212]]) b.ball(1, { at: [x, y, 0.1856], scale: [0.021, 0.0009, 0.0011], detail: 2, ...BRASS })
  })
  b.group({ turn: -0.545 }, () => {
    for (const y of [0.352, 0.548]) {
      b.group({ at: [0, y, 0.17], turn: [Math.PI / 2, 0, 0] }, () => b.lathe([[0.0125, 0], [0.0125, 0.012], [0.0085, 0.015], [0.0085, 0.028]], { sides: 18, edge: 0.0006, ...BRASS }))
      b.lathe([[0.0001, -0.013], [0.0078, -0.012], [0.0098, -0.009], [0.0098, 0.009], [0.0078, 0.012], [0.0001, 0.013]], { at: [0, y, 0.2035], sides: 6, flat: true, ...BRASS })
    }
    b.cylinder(0.0052, 0.0052, 0.118, { at: [0, 0.362, 0.2035], sides: 20, color: "#8fa3a0", rough: 0.05 })
    b.cylinder(0.0053, 0.0053, 0.062, { at: [0, 0.48, 0.2035], sides: 20, color: "#d7dedb", rough: 0.05 })
  })
  for (const { angle, twist } of GROUPS) b.group({ turn: angle }, () => group(b, twist))
  for (const angle of [-1.62, 2.3]) b.group({ turn: angle }, () => steamer(b))
  return b.geometry()
}

// One lever, its pin at the origin, standing straight up.
export function lever() {
  const b = createBuilder({ edge: 0.001 })
  for (const side of [-1, 1]) {
    b.box(0.0046, 0.046, 0.0165, { at: [side * 0.0112, -0.0125, 0], edge: 0.0018, ...CHROME })
    b.group({ at: [side * 0.0128, 0, 0], turn: [0, 0, (-side * Math.PI) / 2] }, () => b.lathe([[0.0062, 0], [0.0062, 0.0035], [0.004, 0.0055], [0.0001, 0.006]], { sides: 20, edge: 0.0005, ...BRASS }))
  }
  b.box(0.027, 0.013, 0.0165, { at: [0, 0.029, 0], edge: 0.003, ...CHROME })
  b.lathe([[0.0105, 0.041], [0.0092, 0.049], [0.0072, 0.06], [0.0066, 0.12], [0.0063, 0.238], [0.0082, 0.243]], { sides: 18, ...CHROME })
  b.lathe([[0.0082, 0.242], [0.0118, 0.2435], [0.0124, 0.2495], [0.0112, 0.2555], [0.0095, 0.257]], { sides: 22, edge: 0.0005, ...BRASS })
  b.lathe([[0.0098, 0.2565], [0.0112, 0.2585], [0.0128, 0.275], [0.0148, 0.3], [0.0166, 0.328], [0.0171, 0.35], [0.0161, 0.369], [0.0128, 0.3815], [0.0064, 0.3868], [0.0001, 0.3874]], { sides: 26, ...BLACK })
  b.lathe([[0.0001, 0.3855], [0.0056, 0.3855], [0.0062, 0.388], [0.0048, 0.3905], [0.0001, 0.3912]], { sides: 18, ...BRASS })
  return b.geometry()
}

// The place under a group, `y` above the machine's own foot.
export function underGroup({ angle }, { at, turn }, y = 0) {
  return [at[0] + Math.sin(turn + angle) * GROUP.out, at[1] + y, at[2] + Math.cos(turn + angle) * GROUP.out]
}
