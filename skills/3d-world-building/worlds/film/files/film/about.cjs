// The second film: a boat on paper water under a low moon (T = 0); then the view sinks below the
// waves, to what swims there (T = 1).
const { box, disc, smooth, bough, tree, mixed, random } = require("./cut.cjs")
const { moon, halo, cloud, mountains, hill, heightOn, waves, glint, scales, boat, whale, fish, lighthouse } = require("./things.cjs")
const { along, ramp, mixColour } = require("./time.cjs")

const WIDE = {
  W: 1920, H: 1080, surface: [488, 160],
  moon: { x: 1150, y: 306, r: 206, rise: 210 },
  clouds: [[560, 196, 520, 78, 4], [1560, 252, 460, 70, 5], [1010, 96, 380, 54, 6]],
  isle: { ridge: [[150, 500], [230, 410], [300, 382], [380, 426], [470, 466], [560, 500]], light: [306, 388, 1.15] },
  boat: { x: [872, 1106], size: 1.28 }, rows: 7,
  whale: { path: [[-1, -1660, 934], [0, -380, 690], [1, 900, 446], [2, 2180, 202]], size: 0.9 },
  shoal: { from: [1960, 580], to: [1516, 530], wide: 330, high: 210, count: 15 },
  opening: [960, 374, 852, 338], ground: 660, foot: 716,
}
const TALL = {
  W: 864, H: 1872, surface: [748, 236],
  moon: { x: 520, y: 470, r: 190, rise: 310 },
  clouds: [[200, 330, 360, 64, 4], [690, 400, 330, 58, 5], [470, 190, 300, 48, 6]],
  isle: { ridge: [[-40, 760], [60, 664], [130, 636], [210, 684], [290, 726], [360, 760]], light: [136, 642, 1.1] },
  boat: { x: [420, 540], size: 1.12 }, rows: 10,
  whale: { path: [[-1, -1172, 1230], [0, -380, 960], [1, 412, 690], [2, 1204, 420]], size: 0.8 },
  shoal: { from: [1190, 890], to: [520, 916], wide: 520, high: 240, count: 13 },
  opening: [432, 602, 392, 508], ground: 1050, foot: 1130,
}

// Rows of water from the far to the near: how far apart they lie, seen from above. The further ones
// hang lower, so that from below the surface is a stair of paper.
const ROWS = [0, 24, 52, 84, 120, 160, 204, 252, 304, 360].map((down, k) => ({ down, deep: Math.max(76, 112 - k * 7), long: 74 + k * 17, high: 11 + k * 2.6, z: [150, 176, 204, 262, 288, 312, 334, 352, 368, 382][k], paper: ["#5d9ba4", "#4d8c9c", "#3f7c93", "#336c89", "#295c7d", "#214d70", "#1c456a", "#1a3f62", "#18395a", "#163452"][k], run: k % 2 ? 1 : -1 }))

const RINGS = [2.3, 1.8, 1.36] // round the moon, in its radius
const LIT = [0.02, 0.05, 0.11] // of the moon's light on its own sky: blue on blue, so that shadows show
function sheets(S) {
  const { W, H } = S
  const tall = H > W
  const list = []
  const add = (name, z, cut, { thin = 0, air = 0, rise = 1, casts = 1, ...press } = {}) => list.push({ name, z, thin, air, rise, casts, cut, press })
  const [cx, cy, rx, ry] = S.opening

  add("sky", 0, (b) => {
    b.piece(box(-200, -100, W + 400, H + 200), "#eeeeee")
    const next = random(123)
    for (let k = 0; k < (tall ? 130 : 200); k++) {
      const [x, y, big] = [next() * W, next() * S.surface[0] * 1.02, next()]
      const r = 5 + next() * 5
      if (big > 0.95) b.lamp(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`)
      else b.lamp(disc(x, y, 0.8 + big * big * 1.7), 0.35 + big * 0.65)
    }
  }, { tooth: 0.7, rise: 0.5 })
  const r = S.moon.r
  RINGS.forEach((k, q) => add("ring" + q, 6 + q * 4, (b) => halo(b, r * k), { tooth: 0.7, box: [-r * k - 8, -r * k - 8, r * k * 2 + 16, r * k * 2 + 16] }))
  add("moon", 18, (b) => moon(b, 0, 0, r), { tooth: 0.7, box: [-r - 8, -r - 8, r * 2 + 16, r * 2 + 16] })
  S.clouds.forEach(([x, y, wide, high, seed], k) => add("cloud" + k, 44 + k * 12, (b) => cloud(b, x, y, wide, high, "#eef0ea", seed), { thin: 0.42, air: 0.1, rise: 0.6 }))
  add("isle", 104, (b) => {
    b.at({ x: S.isle.light[0], y: S.isle.light[1], size: S.isle.light[2] }, () => lighthouse(b))
    mountains(b, S.isle.ridge, S.surface[0] + 60, "#55707a", { seed: 5 })
  }, { air: 0.12, rise: 0.8 })
  // Below: the open water, lit from above; rocks; weed; the ground.
  add("deep", 128, (b) => b.piece(box(-200, 0, W + 400, H + 500), "#ffffff"), { tooth: 0.8, rise: 0 })
  add("rocks", 140, (b) => {
    mountains(b, tall ? [[-200, 900], [-20, 760], [120, 900], [300, 980], [520, 930], [700, 840], [880, 720], [1064, 860]] : [[-200, 640], [60, 470], [260, 600], [520, 690], [900, 706], [1240, 670], [1500, 560], [1720, 440], [2120, 600]], S.ground + 200, "#3f7f8e", { seed: 12 })
  }, { thin: 0.2, air: 0.42, rise: 0 })
  // Light comes down in slats from where the moon stands on the water.
  const depth = S.ground - S.surface[1]
  add("beams", 146, (b) => [[-430, 60, 90], [-250, 34, 120], [-96, 76, 150], [70, 40, 110], [210, 62, 130], [390, 30, 80]].forEach(([dx, wide, spread]) => {
    const x = S.moon.x + dx * (tall ? 0.6 : 1)
    b.piece(`M${x} 30h${wide * 0.6}L${x + dx * 0.55 - 90 + wide + spread} ${depth * 1.02}h${-wide - spread}Z`, "#dff0ea")
  }), { rise: 0, casts: 0, tooth: 0.5, core: 0, blur: 3, box: [-60, 20, W + 120, depth * 1.02] })
  ROWS.slice(0, S.rows).forEach(({ long, high, paper, deep, z, run }, k) => add("row" + k, z, (b) => {
    // A strip: cut in waves above, and in slower ones below.
    const slits = waves(b, { x0: -160, x1: W + 160, y: 0, long, high, foot: deep, paper, seed: k + 5, phase: k * 37, run })
    for (const slit of slits) b.lamp(glint(slit), 0.9)
    for (let x = -200 + k * 29; x < W + 200; x += long * 1.5) b.hole(`M${x} ${deep + 8}Q${x + long * 0.75} ${deep - 40} ${x + long * 1.5} ${deep + 8}Z`)
  }, { tooth: 0.7, rise: 0, thin: 0.34, box: [-140, -90, W + 280, 230] }))
  add("weed", 420, (b) => {
    const next = random(66)
    for (const [x, high] of tall ? [[40, 460], [110, 300], [770, 330], [840, 520], [690, 190]] : [[150, 360], [240, 250], [330, 170], [1590, 190], [1690, 300], [1790, 400]]) {
      const lean = x < W / 2 ? 26 : -26
      bough(b, [[x, S.ground + 60], [x + lean, S.ground - high * 0.35], [x - lean * 0.6, S.ground - high * 0.7], [x + lean * 1.2, S.ground - high]], { paper: mixed("#3c6d58", "#6a8a48", next()), wood: "#29503f", size: 62, width: 0.2, leaves: Math.round(high / 20), stem: 8, veins: 0, spread: 34, seed: x, droop: 14 })
    }
  }, { air: 0.05, rise: 0 })
  add("ground", 470, (b) => {
    const points = [0, 0.16, 0.34, 0.5, 0.66, 0.84, 1].map((u, k) => [-200 + u * (W + 400), S.ground + [-52, -14, 18, 26, 14, -20, -58][k]])
    const next = random(8)
    for (let k = 0; k < (tall ? 7 : 13); k++) {
      // Coral: small bare trees, some of them vermilion.
      const x = ((k + next()) / (tall ? 7 : 13)) * W
      const out = Math.abs(x - W / 2) / (W / 2)
      tree(b, x, heightOn(points, x) + 8, 70 + out * 130 * (0.5 + next() * 0.5), "#c98a3a", { seed: k + 70, wood: next() > 0.55 ? "#b5361f" : "#c99a52", leafSize: 0, forks: 3, wide: 1.1 })
    }
    hill(b, points, H + 200, "#2c5560", { furrows: 5, gap: 18 })
  }, { rise: 0 })
  // The arch: one opening within the other, their edges cut in scallops and pierced like lace.
  const frame = (name, z, grow, paper, lobes, deep, press) => add(name, z, (b) => {
    const n = 1440
    const oval = Array.from({ length: n }, (_, k) => {
      const [c, s] = [Math.cos((k / n) * Math.PI * 2), Math.sin((k / n) * Math.PI * 2)]
      return [cx + Math.sign(c) * Math.abs(c) ** 0.6 * (rx + grow), cy + Math.sign(s) * Math.abs(s) ** 0.6 * (ry + grow * 0.8)]
    })
    const length = [0]
    for (let k = 1; k <= n; k++) length.push(length[k - 1] + Math.hypot(oval[k % n][0] - oval[k - 1][0], oval[k % n][1] - oval[k - 1][1]))
    const ring = (out, count) => Array.from({ length: count }, (_, q) => {
      const s = (q / count) * length[n]
      const k = Math.min(n - 1, length.findIndex((at) => at > s) - 1)
      const [[ax, ay], [bx, by]] = [oval[k], oval[(k + 1) % n]]
      const [dx, dy] = [bx - ax, by - ay]
      const size = Math.hypot(dx, dy) || 1
      const away = out + deep * Math.abs(Math.sin((Math.PI * lobes * q) / count)) ** 0.8
      const t = (s - length[k]) / size
      return [ax + dx * t + (dy / size) * away, ay + dy * t - (dx / size) * away]
    })
    b.piece(box(-200, -100, W + 400, H + 300), paper)
    b.hole(smooth(ring(0, lobes * 12), true))
    for (const [k, [x, y]] of ring(15, lobes * 6).entries()) b.hole(disc(x, y, k % 6 ? (k % 6 === 3 ? 4.4 : 2.4) : 1.6))
    b.score(smooth(ring(30, lobes * 12), true), 2.6, -0.8)
    b.score(smooth(ring(38, lobes * 12), true), 1.6, -0.7)
  }, { rise: 0, tooth: 0.8, casts: 0.8, ...press })
  const lobes = tall ? [30, 25, 20, 16] : [40, 32, 26, 20]
  frame("arch0", 540, -30, "#3d78a0", lobes[0], 16)
  frame("arch1", 600, 8, "#2b5a8c", lobes[1], 21)
  frame("arch2", 666, 48, "#1f4273", lobes[2], 27)
  frame("arch3", 740, 92, "#152c54", lobes[3], 34, { blur: 0.8 })
  // The stage's foot, where the words stand: row on row of paper scales, larger and darker to the
  // front, with weed and coral in the corners.
  for (let k = 0, size = 66, line = S.foot + 122; line - size < H; line += size * 0.62, size *= 1.09, k++) {
    const [r, y, row] = [size, line, k]
    add("foot" + k, 772 + k * 8, (b) => scales(b, { x0: -160, x1: W + 160, y, r, foot: H + 200, paper: mixed("#1a3668", "#0e2047", Math.min(1, row / (tall ? 9 : 5))), shift: (row % 2) / 2 }), { rise: 0, tooth: 0.25 })
  }
  add("corners", 870, (b) => {
    const size = tall ? 0.62 : 1
    for (const flip of [false, true]) b.at({ x: flip ? W : 0, y: H - 1080 * size, size, flip }, () => {
      const next = random(flip ? 91 : 47)
      for (const [x, high, lean] of [[38, 330, 30], [150, 236, 44], [268, 168, 40], [392, 104, 30]]) bough(b, [[x, 1120], [x + lean, 1090 - high * 0.3], [x - lean * 0.3, 1090 - high * 0.66], [x + lean, 1090 - high]], { paper: mixed("#1c4a5e", "#24565a", next()), wood: "#143246", size: 78, width: 0.2, leaves: Math.round(high / 24), stem: 9, veins: 0, spread: 36, seed: x + (flip ? 5 : 2), droop: 16 })
      for (const [x, high] of [[96, 150], [218, 118], [334, 84]]) tree(b, x, 1100, high * 1.2, "#c98a3a", { seed: x + (flip ? 9 : 0), wood: x === 218 ? "#a8321d" : "#a8834a", leafSize: 0, forks: 3, wide: 1.1 })
    })
  }, { rise: 0, tooth: 0.4 })
  return list
}

async function picture(T, S, pressed, cut) {
  const { W, H } = S
  const tall = H > W
  const under = ramp((T - 0.18) / 0.62) // 0 above the water, 1 below it
  const drop = T // how far the view has sunk
  const surface = S.surface[0] + (S.surface[1] - S.surface[0]) * drop
  const flat = 1 - 0.95 * ramp(T / 0.8) // the rows close up as the eye comes down to them
  const slide = (0.5 - T) * (tall ? 0.6 : 1)
  const cam = (z) => [slide * (z - 250) * 0.09, 0]
  const lift = (rise) => (surface - S.surface[0]) * rise
  const [mx, my] = [S.moon.x, S.moon.y + lift(S.moon.rise / (S.surface[0] - S.surface[1]))]

  const light = {
    keys: [{ x: mx + (mx - W / 2) * 0.9 - 520 * T, y: my - 250, z: 1500, r: 46, reach: 1500, colour: mixColour([0.62, 0.86, 1.42], [0.62, 1.12, 1.42], under) }],
    backs: [{ x: mx, y: my, z: 18, r: S.moon.r, halo: S.moon.r * 1.4, colour: [0.06, 0.15, 0.46] }],
    ambient: mixColour([0.016, 0.036, 0.145], [0.018, 0.07, 0.17], under),
    air: mixColour([0.008, 0.036, 0.20], [0.015, 0.17, 0.33], under),
    airAt: () => 1,
    exposure: 1,
  }
  const leaves = []
  const put = (sheet, z, more = {}) => sheet && leaves.push({ sheet, z, cam: cam(z), ...more })
  const night = (y) => {
    const u = Math.min(1, Math.max(0, (y - lift(0.5)) / S.surface[0]))
    return u < 0.55 ? mixColour([0.002, 0.005, 0.048], [0.005, 0.018, 0.165], u / 0.55) : mixColour([0.005, 0.018, 0.165], [0.016, 0.066, 0.40], (u - 0.55) / 0.45)
  }
  // The water glows under the surface and goes dark toward the ground.
  const sea = (y) => {
    const u = Math.min(1, Math.max(0, (y - surface - 40) / (S.ground - surface)))
    return u < 0.4 ? mixColour([0.10, 0.55, 0.80], [0.022, 0.20, 0.52], u / 0.4) : mixColour([0.022, 0.20, 0.52], [0.004, 0.035, 0.16], (u - 0.4) / 0.6)
  }
  for (const { name, z, thin, air, rise, casts } of S.list) {
    const sheet = pressed[name]
    if (name === "sky") put(sheet, z, { self: night, lit: LIT, lamp: [1.5, 1.45, 1.1], at: [0, lift(rise)] })
    else if (name.startsWith("ring")) put(sheet, z, { at: [mx, my], lit: LIT, casts: 0.7, self: (y) => night(y).map((c, q) => c * [1.22, 1.5, 1.85][name.slice(4)] + [0.002, 0.007, 0.034][q] * (+name.slice(4) + 1)), lamp: [0.42, 0.55, 0.95] })
    else if (name === "moon") put(sheet, z, { at: [mx, my], lit: 0.3, self: () => [0.66, 0.61, 0.45] })
    else if (name === "deep") put(sheet, z, { at: [0, surface + 34], self: sea, lit: [0.02, 0.16, 0.22] })
    else if (name === "isle") put(sheet, z, { air, at: [0, lift(rise)], lamp: [2.8, 1.8, 0.5] })
    else if (name === "rocks") put(sheet, z, { thin, air, at: [0, (1 - drop) * 330], casts: 0.5 })
    else if (name === "beams") {
      const down = ramp((T - 0.35) / 0.5)
      if (down > 0.01) put(sheet, z, { at: [0, surface], opacity: 0.16 * down, casts, self: () => [0.10, 0.50, 0.62] })
    } else if (name.startsWith("row")) {
      const k = +name.slice(3)
      const { down, run, long, high } = ROWS[k]
      const bob = Math.sin(T * 5 + k * 1.7) * 3
      put(sheet, z, { thin, self: under > 0.01 ? (y) => sea(y).map((c, q) => under * (0.35 * c + [0.012, 0.10, 0.17][q])) : undefined, at: [run * (T - 0.5) * long * 1.6, surface + down * flat + bob], lamp: [0.75, 0.95, 1.2].map((c) => c * (1 - under)), shine: { x: mx, reach: 250 } })
      if (k === 2) {
        const { x, size } = S.boat
        put(await cut("boat", (b) => b.at({ turn: Math.sin(T * 5.2 + 0.5) * 3, size }, () => {
          boat(b)
          b.piece("M-14 26C-10 44 26 44 34 26Z", "#8d2a18", [0, 0.4]) // the keel, seen from below
        }), [-116 * size, -214 * size, 232 * size, 268 * size], { tooth: 0.7 }), z + 30, { at: [x[0] + (x[1] - x[0]) * T, surface + down * flat + 10 + bob * 1.4], lit: 1.9 - 0.6 * under })
      }
    } else if (name === "weed") {
      // The whale comes up out of the dark to the left, and the shoal turns away before it.
      const [x, y] = along(T, S.whale.path)
      if (T > 0.12) {
        const { size } = S.whale
        put(await cut("whale", (b) => b.at({ size, turn: -9 + 7 * ramp(T) }, () => whale(b, "#3b6f97", Math.sin(T * 9.5 + 0.6))), [-520 * size, -250 * size, 960 * size, 560 * size], { tooth: 0.8, thick: 1.4 }), 392, { at: [x, y], lamp: [1.9, 1.75, 1.15] })
        const { from, to, wide, high, count } = S.shoal
        const next = random(31)
        const t = ramp((T - 0.3) / 0.7)
        const fishes = Array.from({ length: count }, (_, k) => {
          const [u, v, scale, phase] = [next() - 0.5, next() - 0.5, 0.62 + next() * 0.7, next() * 6.28]
          return { x: from[0] + (to[0] - from[0]) * t + u * wide, y: from[1] + (to[1] - from[1]) * t + v * high + 26 * u + Math.sin(T * 6 + phase) * 8, scale, wag: Math.sin(T * 34 + phase), turn: 8 * Math.sin(phase + T * 2) - 6, k }
        })
        const [x0, y0] = [Math.min(...fishes.map((one) => one.x)) - 60, Math.min(...fishes.map((one) => one.y)) - 40]
        const [x1, y1] = [Math.max(...fishes.map((one) => one.x)) + 60, Math.max(...fishes.map((one) => one.y)) + 40]
        if (x0 < W + 40) put(await cut("shoal", (b) => fishes.forEach((one) => b.at({ x: one.x, y: one.y, size: one.scale, turn: -one.turn, flip: true }, () => fish(b, one.k % 4 === 1 ? "#e8d8ac" : "#d99a2e", one.wag, one.k % 3 === 0))), [x0, y0, x1 - x0, y1 - y0], { tooth: 0.5 }), 440)
      }
      put(sheet, z, { air, at: [0, (1 - drop) * 420] })
    } else if (name === "ground") put(sheet, z, { at: [0, (1 - drop) * 470] })
    else put(sheet, z, { thin, air, casts, lit: name.startsWith("cloud") ? 1.35 : 1, at: rise ? [0, lift(rise)] : undefined })
  }
  leaves.sort((a, b) => a.z - b.z)
  return { leaves, light }
}

module.exports = { run: 48, holds: 2, stages: { wide: WIDE, tall: TALL }, sheets, picture, margin: [100, 30] }
