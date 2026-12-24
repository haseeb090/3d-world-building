// What stands about the bar: tables, chairs, bottles and jars, plants, stands for the pastries.
// Each is put into a builder (world/build.js) standing on y = 0 at `at`.
import * as THREE from "three"
import { seeded } from "../world/build.js"
import { grow, leaf } from "../world/flora.js"

const TAU = Math.PI * 2
export const MARBLE = { color: "#dcd8cc", is: "marble", with: "#8d9189" }
export const BRASS = { color: "#d8ac5c", metal: 1, rough: 0.2 }
const CHINA = { color: "#f3f0e6", rough: 0.12 }
const BAND = new THREE.Color("#14523a")
const [GILT, PAPER, PASTE] = ["#c9a24a", "#efe8d3", CHINA.color].map((colour) => new THREE.Color(colour))
const WOOD = { color: "#6a4726", is: "wood", rough: 0.4, size: 0.4 }
const IRON = { color: "#15231c", rough: 0.36 }

const ring = (b, r, thick, at, part, sides = 56, round = 10) => b.add(new THREE.TorusGeometry(r, thick, round, sides).rotateX(Math.PI / 2), { at, ...part })

// A small table on a cast foot, a brass band round its top. (Its marble, and the plates of the
// stands below, are cut with the counter's: world.js.)
export const TABLE = { high: 0.745, wide: 0.33 }
export function table(b, at) {
  const { high, wide } = TABLE
  b.group({ at }, () => {
    b.lathe([[wide - 0.004, high - 0.028], [wide + 0.0045, high - 0.027], [wide + 0.0045, high - 0.0035], [wide - 0.001, high - 0.002]], { sides: 72, edge: 0.0012, ...BRASS })
    b.lathe([[0.0001, high - 0.05], [0.1, high - 0.05], [0.12, high - 0.04], [0.12, high - 0.026]], { sides: 32, ...IRON })
    b.lathe([[0.03, 0.17], [0.036, 0.2], [0.03, 0.225], [0.021, 0.25], [0.018, 0.34], [0.022, 0.4], [0.03, 0.425], [0.022, 0.45], [0.0165, 0.52], [0.0175, 0.62], [0.027, 0.67], [0.05, high - 0.05]], { sides: 28, ...IRON })
    for (let foot = 0; foot < 3; foot++) {
      b.group({ turn: (foot / 3) * TAU + 0.5 }, () => {
        b.tube([[0, 0.21, 0.02], [0, 0.225, 0.08], [0, 0.17, 0.155], [0, 0.075, 0.2], [0, 0.03, 0.255], [0, 0.022, 0.29]], (u) => 0.0165 - 0.004 * u, { sides: 12, steps: 26, ...IRON })
        b.lathe([[0.0001, 0], [0.02, 0], [0.022, 0.006], [0.017, 0.018], [0.0001, 0.024]], { at: [0, 0, 0.285], sides: 18, ...IRON })
      })
    }
  })
}

// A bentwood chair. Its seat and back are woven, with holes the light comes through, so they are
// drawn by Bar.js (`WOVEN` says where in the chair they are).
export const WOVEN = { seat: { y: 0.467, r: 0.186 }, back: { wide: 0.125, low: 0.56, high: 0.83, z: -0.196, lean: 0.2 } }
export function chair(b, { at, turn = 0 }) {
  b.group({ at, turn }, () => {
    b.add(new THREE.TorusGeometry(0.2, 0.0165, 10, 48).rotateX(Math.PI / 2), { at: [0, 0.462, 0], scale: [1, 1.15, 1], ...WOOD })
    ring(b, 0.152, 0.0085, [0, 0.235, 0], WOOD, 40, 8)
    for (const side of [-1, 1]) {
      b.tube([[side * 0.128, 0.458, 0.148], [side * 0.137, 0.3, 0.16], [side * 0.156, 0.12, 0.185], [side * 0.178, 0, 0.212]], (u) => 0.0165 - 0.0055 * u, { sides: 10, steps: 14, ...WOOD })
    }
    // Both back legs and the hoop of the back are one length of wood.
    const half = [[0.182, 0, -0.25], [0.168, 0.14, -0.212], [0.158, 0.3, -0.18], [0.158, 0.46, -0.158], [0.166, 0.6, -0.172], [0.163, 0.74, -0.2], [0.128, 0.855, -0.226], [0.068, 0.908, -0.238]]
    b.tube([...half, [0, 0.922, -0.241], ...half.slice().reverse().map(([x, y, z]) => [-x, y, z])], (u) => 0.0142 - 0.0035 * Math.abs(u * 2 - 1) ** 5, { sides: 10, steps: 64, ...WOOD })
    // The frame of the woven back.
    const { wide, low, high, z, lean } = WOVEN.back
    const [middle, tall] = [(low + high) / 2, (high - low) / 2]
    b.tube(Array.from({ length: 24 }, (_, step) => {
      const a = (step / 24) * TAU
      const y = Math.sin(a) * tall
      return [Math.cos(a) * wide, middle + y, z - y * lean]
    }), 0.0088, { sides: 8, steps: 48, closed: true, ...WOOD })
    for (const side of [-1, 1]) b.tube([[side * 0.118, 0.63, -0.183], [side * 0.142, 0.63, -0.18], [side * 0.163, 0.625, -0.176]], 0.0075, { sides: 8, steps: 6, ...WOOD })
  })
}

// A tall stool for the counter: a pad of green leather on four splayed legs, brass where feet rest.
export function stool(b, at) {
  b.group({ at }, () => {
    b.lathe([[0.0001, 0.7], [0.164, 0.7], [0.172, 0.708], [0.172, 0.726], [0.164, 0.734], [0.0001, 0.734]], { sides: 44, ...WOOD })
    b.lathe([[0.169, 0.733], [0.1715, 0.735], [0.1715, 0.742], [0.169, 0.744]], { sides: 44, ...BRASS })
    b.lathe([[0.163, 0.734], [0.1685, 0.748], [0.1665, 0.766], [0.152, 0.781], [0.11, 0.7885], [0.0001, 0.791]], { sides: 44, color: "#1a523b", is: "leather", rough: 0.34 })
    for (let leg = 0; leg < 4; leg++) b.group({ turn: (leg + 0.5) * (TAU / 4) }, () => b.tube([[0, 0.71, 0.128], [0, 0.42, 0.176], [0, 0, 0.246]], (u) => 0.0168 - 0.005 * u, { sides: 10, steps: 10, ...WOOD }))
    ring(b, 0.205, 0.0085, [0, 0.265, 0], BRASS, 44, 8)
  })
}

// A small spoon along +z, from the tip of its bowl to the end of its handle: rows across it, each
// [how far along, half its width, how deep it is hollowed, how high its edge lies].
const SPOON = [[0, 0.0006, 0, 0.003], [0.001, 0.0034, 0.0006, 0.0026], [0.004, 0.0067, 0.0019, 0.0016], [0.009, 0.0092, 0.0032, 0.0006], [0.015, 0.01, 0.0038, 0.0002], [0.021, 0.009, 0.0032, 0.0008], [0.026, 0.0063, 0.0018, 0.0022], [0.03, 0.0034, 0.0005, 0.0042], [0.034, 0.0021, 0, 0.006], [0.042, 0.0017, 0, 0.0082], [0.06, 0.0017, 0, 0.0096], [0.08, 0.0021, 0, 0.0092], [0.094, 0.0032, 0, 0.0082], [0.101, 0.0041, 0, 0.0074], [0.105, 0.004, 0, 0.0069], [0.1075, 0.0027, 0, 0.0066], [0.1082, 0.0006, 0, 0.0065]]
function spoon(b, options) {
  b.skin(SPOON.map(([z, wide, deep, high]) => Array.from({ length: 20 }, (_, step) => {
    const a = (step / 20) * TAU
    return [Math.cos(a) * wide, high + Math.sin(a) * 0.0008 - deep * Math.sin(a) ** 2, z]
  })), { closed: true, fine: 1, color: "#d6d9d9", metal: 1, rough: 0.08, ...options })
}

// A long bench without a back, in green leather on a walnut plinth, `long` metres from its middle.
export function bench(b, { at, long }) {
  b.group({ at }, () => {
    b.box(long - 0.12, 0.09, 0.4, { color: "#14110e", rough: 0.6 })
    b.box(long, 0.27, 0.46, { at: [0, 0.09, 0], edge: 0.006, color: "#4a2d1c", is: "wood", rough: 0.4 })
    b.box(long + 0.02, 0.012, 0.475, { at: [0, 0.355, 0], edge: 0.003, ...BRASS })
    const pads = Math.round(long / 0.6)
    for (let pad = 0; pad < pads; pad++) b.box(long / pads - 0.006, 0.14, 0.5, { at: [((pad + 0.5) / pads - 0.5) * long, 0.366, 0], edge: 0.045, color: "#1a523b", is: "leather", rough: 0.42 })
  })
}

// A saucer, a spoon lying on it to +x of the cup with its handle to +z.
export function saucer(b, { at, turn = 0 }) {
  b.group({ at, turn }, () => {
    // (The green line round it: its rows lie close, so that its borders are soft and not a stair.)
    b.lathe([[0.0001, 0.0045], [0.028, 0.0045], [0.03, 0], [0.034, 0], [0.036, 0.004], [0.052, 0.0085], [0.067, 0.0158], [0.0682, 0.0172], [0.0672, 0.0182], [0.0656, 0.0176], [0.0648, 0.0172], [0.0628, 0.0163], [0.062, 0.0159], [0.051, 0.0118], [0.034, 0.0072], [0.0001, 0.0068]], { sides: 72, ...CHINA, paint: (x, y, z) => (Math.abs(Math.hypot(x, z) - 0.0638) < 0.0012 && y > 0.0155 ? BAND : PASTE) })
    spoon(b, { at: [0.037, 0.0163, -0.045], turn: [0.042, 0, 0] })
  })
}

// Bottles. Glass with the light behind it is as bright as what is in it: `glow` carries that.
const BOTTLES = {
  tall: [[0.0001, 0.004], [0.03, 0.002], [0.0355, 0], [0.0372, 0.006], [0.0372, 0.19], [0.0355, 0.21], [0.026, 0.232], [0.0155, 0.25], [0.0132, 0.27], [0.0128, 0.318], [0.0152, 0.321], [0.0152, 0.331], [0.0125, 0.333]],
  round: [[0.0001, 0.004], [0.038, 0.002], [0.0445, 0], [0.0475, 0.008], [0.0478, 0.12], [0.044, 0.146], [0.031, 0.166], [0.0165, 0.178], [0.0145, 0.194], [0.014, 0.238], [0.0172, 0.241], [0.0172, 0.252], [0.0135, 0.254]],
  slim: [[0.0001, 0.004], [0.022, 0.002], [0.0275, 0], [0.0292, 0.006], [0.0292, 0.225], [0.0275, 0.245], [0.019, 0.272], [0.0135, 0.292], [0.0122, 0.352], [0.0148, 0.355], [0.0148, 0.364], [0.0118, 0.366]],
  flask: [[0.0001, 0.004], [0.042, 0.002], [0.05, 0], [0.056, 0.012], [0.056, 0.05], [0.049, 0.085], [0.034, 0.12], [0.022, 0.15], [0.0165, 0.185], [0.0155, 0.225], [0.0185, 0.229], [0.0185, 0.24], [0.0145, 0.242]],
}
export const GLASSES = { green: ["#0f3b22", "#2f7a48"], amber: ["#52280c", "#ab6d20"], lemon: ["#c79a1d", "#f0dc8a"], brown: ["#2a1307", "#8a5420"], clear: ["#a9bdb1", "#dfe9dd"], olive: ["#4a5a16", "#a5b04a"] }
export function bottle(b, { at, kind = "tall", glass = "green", level = 0.6, label = true, top = "cork", turn = 0, light = 0.32 }) {
  const profile = BOTTLES[kind]
  const [full, empty] = GLASSES[glass].map((colour) => new THREE.Color(colour))
  const tall = profile.at(-1)[1]
  const wide = Math.max(...profile.map(([r]) => r))
  const tone = new THREE.Color()
  b.group({ at, turn }, () => {
    b.lathe(profile, { sides: 24, rough: 0.04, glow: light, paint: (x, y) => tone.copy(y < tall * level ? full : empty).multiplyScalar(y < 0.012 ? 0.5 : 1) })
    if (label) {
      const [low, high] = [tall * 0.16, tall * (kind === "flask" ? 0.2 : 0.46)]
      const r = wide + 0.0006
      if (kind !== "flask") {
        const arc = (y) => Array.from({ length: 13 }, (_, step) => [Math.sin(-0.95 + (step / 12) * 1.9) * r, y, Math.cos(-0.95 + (step / 12) * 1.9) * r])
        const [edge, lines] = [(high - low) * 0.1, (high - low) * 0.42]
        b.skin([low, low + edge, low + edge + 0.0001, high - lines, high - lines + 0.0001, high - edge, high - edge + 0.0001, high].map(arc), { fine: 1, rough: 0.7, paint: (x, y) => (y < low + edge || y > high - edge ? BAND : y > high - lines && Math.abs(x) < r * 0.45 ? GILT : PAPER) })
      }
    }
    const lip = profile.at(-1)
    if (top === "cork") b.lathe([[lip[0] * 0.8, tall - 0.004], [lip[0] * 0.86, tall + 0.014], [lip[0] * 0.7, tall + 0.016], [0.0001, tall + 0.016]], { sides: 18, color: "#b98d56", rough: 0.85 })
    else b.lathe([[lip[0] * 0.5, tall - 0.003], [lip[0] * 0.5, tall + 0.003], [lip[0] * 1.25, tall + 0.005], [lip[0] * 1.25, tall + 0.014], [lip[0] * 0.6, tall + 0.017], [lip[0] * 0.42, tall + 0.028], [0.0001, tall + 0.03]], { sides: 20, ...BRASS })
  })
}

// Jars, with what they hold.
const HELD = { beans: ["#2b1509", "#4a2712"], almonds: ["#8a5a2a", "#c08a4a"], sugar: ["#efe9da", "#fbf7ea"], pistachio: ["#6f8a34", "#a9bd5a"], biscuits: ["#a96f2c", "#d9a95a"], lemon: ["#d8a81c", "#f2d048"] }
export function jar(b, { at, r = 0.056, high = 0.15, held = "beans", level = 0.8, seed = 1, light = 0.16 }) {
  const random = seeded(seed * 71)
  const [dark, pale] = HELD[held].map((colour) => new THREE.Color(colour))
  const tone = new THREE.Color()
  const top = high * level
  b.group({ at }, () => {
    b.lathe([[0.0001, 0.004], [r * 0.94, 0.0015], [r, 0.008], [r, top]], { sides: 26, rough: 0.1, glow: light * 0.5, paint: () => tone.copy(dark).lerp(pale, random()) })
    b.lathe([[r, top], [r, high * 0.93], [r * 0.9, high]], { sides: 26, rough: 0.05, color: "#b9c9bd", glow: light })
    b.lathe([[r * 0.88, high - 0.002], [r * 0.96, high], [r * 0.96, high + 0.012], [r * 0.9, high + 0.015], [r * 0.22, high + 0.021], [r * 0.13, high + 0.03], [r * 0.24, high + 0.041], [r * 0.18, high + 0.05], [0.0001, high + 0.052]], { sides: 22, ...BRASS })
  })
}
export function canister(b, { at, r = 0.058, high = 0.16, color = CHINA.color, band = "#14523a" }) {
  const [body, line] = [color, band].map((colour) => new THREE.Color(colour))
  b.group({ at }, () => {
    b.lathe([[0.0001, 0], [r * 0.95, 0], [r, 0.004], [r, high - 0.006], [r * 0.97, high]], { sides: 30, rough: 0.12, paint: (x, y) => ((y > high * 0.12 && y < high * 0.17) || (y > high * 0.83 && y < high * 0.88) ? line : body) })
    b.lathe([[r * 1.02, high - 0.002], [r * 1.02, high + 0.014], [r * 0.95, high + 0.019], [r * 0.2, high + 0.026], [r * 0.14, high + 0.035], [r * 0.25, high + 0.047], [0.0001, high + 0.054]], { sides: 24, ...BRASS })
  })
}
export function plates(b, { at, count = 8, r = 0.072 }) {
  b.group({ at }, () => {
    for (let index = 0; index < count; index++) b.lathe([[r * 0.45, 0], [r * 0.52, 0], [r * 0.56, 0.0035], [r * 0.98, 0.0125], [r, 0.0142], [r * 0.97, 0.0152], [r * 0.55, 0.0068], [0.0001, 0.0062]], { at: [0, index * 0.0062, 0], sides: 30, ...CHINA })
  })
}

// A stand for what was baked: the turned brass foot of it.
export function stand(b, { at, r = 0.15, high = 0.06, dome }) {
  b.group({ at }, () => {
    // (The knob of the glass over it: the glass itself is Bar.js's.)
    b.lathe([[0.0001, -0.004], [0.007, -0.004], [0.0125, 0], [0.013, 0.0022], [0.0062, 0.0052], [0.005, 0.0095], [0.0085, 0.0135], [0.0142, 0.0185], [0.0162, 0.0255], [0.0142, 0.0325], [0.008, 0.0372], [0.0001, 0.0385]], { at: [0, high + dome[1], 0], sides: 28, ...BRASS })
    b.lathe([[0.0001, 0], [r * 0.5, 0], [r * 0.52, 0.004], [r * 0.42, 0.01], [0.022, 0.017], [0.014, 0.024], [0.014, Math.max(0.026, high - 0.034)], [0.024, high - 0.026], [r * 0.4, high - 0.0165], [0.0001, high - 0.016]], { sides: 56, ...BRASS })
  })
}

// A rubber plant: broad glossy leaves up two leaning stems, in a glazed pot.
export function rubberPlant(b, { at, high = 1.7, seed = 3, pot = "#e9e3d2", scale = 1 }) {
  const random = seeded(seed * 91)
  const between = (a, c) => a + (c - a) * random()
  b.group({ at, scale }, () => {
    b.lathe([[0.0001, 0], [0.13, 0], [0.142, 0.012], [0.172, 0.17], [0.186, 0.3], [0.196, 0.312], [0.196, 0.335], [0.186, 0.342], [0.174, 0.335], [0.17, 0.3], [0.0001, 0.3]], { sides: 56, color: pot, rough: 0.5 })
    b.round(0.168, 0.02, { at: [0, 0.285, 0], sides: 32, color: "#1f1710", is: "soil" })
    for (const [lean, side, tall] of [[0.1, 0.5, 1], [0.16, 2.7, 0.8], [0.13, 4.6, 0.62]]) {
      const top = high * tall
      const at2 = (u) => [Math.sin(side) * (0.03 + lean * top * u ** 1.5), 0.29 + (top - 0.29) * u, Math.cos(side) * (0.03 + lean * top * u ** 1.5)]
      b.tube([0, 0.3, 0.6, 1].map(at2), (u) => 0.0115 - 0.0065 * u, { sides: 10, steps: 24, color: "#4a3a26", rough: 0.8 })
      const count = Math.round(20 * tall)
      for (let index = 0; index < count; index++) {
        const u = 0.16 + (index / (count - 1)) * 0.84
        const around = index * 2.4 + side
        const long = between(0.17, 0.235) * (1 - 0.32 * u ** 4)
        const up = u > 0.94 ? -1.1 : between(-0.62, 0.12) - 0.35 * u
        const fresh = Math.max(0, u - 0.75) * 2.4 + random() * 0.18
        const colour = new THREE.Color("#143f22").lerp(new THREE.Color("#5b8f35"), fresh)
        const from = at2(u)
        const stalk = 0.035
        b.group({ at: from, turn: [up, around, 0] }, () => {
          b.tube([[0, 0, 0], [0, 0.004, stalk]], 0.0024, { sides: 6, steps: 2, color: "#6c7d35" })
          grow(b, leaf({ length: long, width: long * 0.52, color: `#${colour.getHexString()}`, tip: `#${colour.clone().lerp(new THREE.Color("#7aa544"), 0.2).getHexString()}`, fold: 0.2, curl: between(0.12, 0.42), steps: 5 }), { at: [0, 0.004, stalk], rough: 0.26, through: 0.4 })
        })
      }
    }
  })
}

// Herbs in a small pot: a dome of little leaves.
export function herbs(b, { at, r = 0.055, high = 0.17, seed = 1, colors = ["#2f6b2c", "#8dbb48"], pot = "#d8ac5c", size = 0.034 }) {
  const random = seeded(seed * 37)
  const [shade, light] = colors.map((colour) => new THREE.Color(colour))
  b.group({ at }, () => {
    b.lathe([[0.0001, 0], [r * 0.76, 0], [r * 0.8, 0.004], [r, r * 1.7], [r * 1.04, r * 1.74], [r * 1.04, r * 1.86], [r * 0.94, r * 1.86], [r * 0.9, r * 1.6], [0.0001, r * 1.6]], { sides: 36, ...(pot === "#d8ac5c" ? BRASS : { color: pot, rough: 0.5 }) })
    for (let index = 0; index < 120; index++) {
      const [around, out] = [random() * TAU, Math.sqrt(random())]
      const up = Math.sqrt(Math.max(0, 1 - out * out * 0.8)) * (0.5 + 0.5 * random())
      const x = Math.sin(around) * out * r * 1.5
      const z = Math.cos(around) * out * r * 1.5
      const colour = shade.clone().lerp(light, 0.1 + up * 0.7 + random() * 0.2)
      grow(b, leaf({ length: size * (0.7 + random() * 0.6), width: size * 0.62, color: `#${colour.getHexString()}`, fold: 0.25, curl: 0.4, steps: 2 }), { at: [x, r * 1.75 + up * (high - r), z], turn: [-0.9 + random() * 1.1, around + (random() - 0.5) * 1.4, 0], rough: 0.5, through: 0.55 })
    }
    for (let index = 0; index < 9; index++) {
      const a = index * 0.7
      b.tube([[Math.sin(a) * r * 0.4, r * 1.6, Math.cos(a) * r * 0.4], [Math.sin(a) * r * 0.9, r * 1.7 + high * 0.55, Math.cos(a) * r * 0.9]], 0.0014, { sides: 5, steps: 3, color: "#4f7a35" })
    }
  })
}

// A footed bowl of lemons, some with their leaves on.
export function lemons(b, { at, r = 0.135, seed = 5 }) {
  const random = seeded(seed * 113)
  b.group({ at }, () => {
    b.lathe([[0.0001, 0], [0.05, 0], [0.052, 0.004], [0.03, 0.014], [0.02, 0.03], [0.028, 0.044], [0.07, 0.056], [0.112, 0.082], [r, 0.118], [r + 0.0035, 0.1215], [r, 0.124], [0.108, 0.09], [0.066, 0.064], [0.0001, 0.058]], { sides: 72, ...CHINA, paint: (x, y) => (y > 0.108 && y < 0.114 ? BAND : PASTE) })
    const spots = [[0, 0.094, 0], [0.062, 0.108, 0.022], [-0.058, 0.108, 0.032], [0.008, 0.108, -0.066], [0.026, 0.11, 0.075], [-0.052, 0.112, -0.05], [0.07, 0.116, -0.045], [0.022, 0.158, 0.008], [-0.036, 0.155, -0.002], [0.014, 0.153, -0.05], [-0.004, 0.198, -0.012]]
    for (const [x, y, z] of spots) {
      const turn = [random() * 0.9 - 0.45, random() * TAU, random() * 0.6]
      const tone = 0.92 + random() * 0.12
      b.group({ at: [x, y, z], turn }, () => {
        // A lemon lies along z: round, with a nipple at one end and its stalk at the other.
        b.lathe([[0.0001, -0.0425], [0.0036, -0.041], [0.0062, -0.0372], [0.0125, -0.034], [0.0225, -0.0255], [0.0278, -0.012], [0.0288, 0.002], [0.0262, 0.0155], [0.0185, 0.0275], [0.0095, 0.0335], [0.004, 0.0352], [0.0001, 0.0355]], { turn: [Math.PI / 2, 0, 0], sides: 28, rough: 0.34, color: new THREE.Color("#f0c013").multiplyScalar(tone), is: "leather", bump: 0.55, size: 0.12, vary: 0.02 })
        if (random() < 0.45) for (const side of [-0.7, 0.8]) grow(b, leaf({ length: 0.062, width: 0.026, color: "#1f5a2a", tip: "#4d8433", fold: 0.3, curl: 0.35, steps: 3 }), { at: [0, 0.002, -0.034], turn: [-0.5, Math.PI + side, 0], rough: 0.32 })
      })
    }
  })
}
