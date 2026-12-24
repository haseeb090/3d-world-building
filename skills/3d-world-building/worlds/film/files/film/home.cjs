// The first film: a valley in a paper theatre, from the moon's hour to the sun's. T is its time: 0,
// 1, 2 and 3 are the four pictures it holds, and it starts from and comes to rest at each.
const { box, disc, limb, bough, fern, grass, reeds, pine, tree, mixed, random } = require("./cut.cjs")
const { moon, halo, sun, pleats, cloud, mist, mountains, hill, heightOn, fields, hedge, trunk, viaduct, train, house, poppy, deer, owl, bird, waves, glint, pad, lily, boat, smoke, CREAM } = require("./things.cjs")
const { along, ramp, mixColour } = require("./time.cjs")

// ------------------------------------------------------------------ the two stages
// Everything has its place twice: on a wide stage, and on a tall one for a phone.
const WIDE = {
  W: 1920, H: 1080, horizon: 470,
  moon: { r: 158, path: [[0, 1286, 238], [1, 1316, 252], [1.35, 1440, 344], [1.75, 1590, 580], [3, 1590, 700]] },
  sun: { r: 104, fan: 420, path: [[0, 905, 700], [1.4, 905, 640], [2, 905, 396], [2.5, 780, 288], [3, 640, 214]] },
  clouds: [[360, 214, 430, 70, 1, -90], [1010, 128, 360, 56, 2, 70], [1470, 380, 480, 66, 3, -70]],
  peaks: [[-200, 420], [60, 318], [150, 352], [330, 250], [470, 350], [560, 325], [720, 395], [905, 440], [1030, 404], [1150, 372], [1290, 436], [1420, 404], [1560, 350], [1700, 246], [1830, 338], [2120, 270]],
  range: [[-200, 470], [120, 420], [300, 470], [520, 418], [700, 474], [905, 496], [1100, 462], [1300, 486], [1500, 430], [1750, 385], [2120, 440]],
  hills: [[-200, 500], [200, 515], [520, 540], [880, 552], [1240, 540], [1600, 505], [2120, 470]],
  fields: [[-200, 590], [160, 560], [460, 566], [800, 590], [1100, 592], [1420, 566], [1700, 545], [2120, 560]],
  via: { x0: 420, x1: 1470, deck: 474, foot: 760, arches: 7, pier: 30 },
  train: { size: 1, path: [[-1, -900], [0, 205], [1, 1310], [1.92, 2420], [3, 3720]] },
  left: [[-200, 372], [60, 396], [250, 410], [360, 446], [440, 545], [540, 625], [700, 676], [860, 716]],
  right: [[1130, 716], [1290, 680], [1410, 610], [1488, 520], [1552, 448], [1680, 414], [1860, 396], [2120, 372]],
  house: { x: 1604, y: 556, size: 1.16 },
  knoll: [[1380, 740], [1450, 664], [1520, 592], [1590, 562], [1680, 554], [1780, 566], [1900, 590], [2120, 620]],
  water: [[634, 66, 11, 344, 1], [654, 84, 14, 366, -1], [677, 104, 17, 400, 1], [702, 128, 21, 424, -1], [732, 156, 25, 446, 1], [770, 186, 29, 512, -1], [816, 220, 34, 542, 1], [870, 260, 40, 572, -1], [934, 306, 46, 602, 1], [1008, 360, 53, 632, -1]],
  boat: { size: 0.54, path: [[0, 800, 669], [1, 840, 669], [2, 930, 669], [3, 1090, 669]] },
  bank: [[[-200, 610], [80, 640], [290, 700], [440, 742], [620, 792], [800, 860]], [[1130, 860], [1300, 792], [1470, 740], [1660, 690], [1860, 640], [2120, 600]]],
  deer: { x: 318, y: 716, size: 0.74 },
  owl: { x: 1286, y: 302, size: 1.42, path: [[0, 0, 0], [0.62, 0, 0], [1, -6, -34], [1.25, -110, -150], [1.6, -440, -400], [2.2, -1000, -860]] },
  // Pads on the water, [x, y, how wide, its flower, the notch, z].
  lilies: [[420, 768, 50, 30, 0.5, 524], [514, 757, 34, 0, 2.2, 524], [1398, 758, 36, 0, 0.9, 524], [1488, 770, 52, 32, 2.6, 524], [334, 808, 58, 40, 0.8, 554], [1560, 816, 62, 43, 2.4, 554]],
  foot: [[[-200, 736], [60, 748], [160, 780], [240, 838], [306, 920], [360, 1030], [400, 1160]], [[1520, 1160], [1560, 1030], [1614, 920], [1680, 838], [1760, 780], [1860, 748], [2120, 734]]],
  birds: { from: [430, 520], to: [1420, 180], size: 0.62 },
}
const TALL = {
  W: 864, H: 1872, horizon: 760,
  moon: { r: 118, path: [[0, 560, 330], [1, 574, 344], [1.35, 640, 440], [1.75, 740, 700], [3, 740, 900]] },
  sun: { r: 92, fan: 400, path: [[0, 420, 1000], [1.4, 420, 920], [2, 420, 600], [2.5, 350, 470], [3, 270, 356]] },
  clouds: [[150, 300, 360, 62, 1, -130], [520, 190, 300, 50, 2, 46], [690, 520, 400, 60, 3, -60]],
  peaks: [[-200, 600], [-20, 520], [90, 456], [220, 580], [310, 560], [420, 650], [530, 590], [640, 540], [760, 440], [860, 530], [1064, 470]],
  range: [[-200, 690], [60, 630], [210, 694], [420, 720], [600, 676], [780, 620], [1064, 660]],
  hills: [[-200, 740], [80, 750], [420, 790], [700, 760], [1064, 720]],
  fields: [[-200, 850], [90, 820], [330, 850], [560, 850], [780, 815], [1064, 830]],
  via: { x0: 60, x1: 804, deck: 742, foot: 1080, arches: 4, pier: 38 },
  train: { size: 1.12, path: [[-1, -520], [0, 60], [1, 640], [1.92, 1800], [3, 3160]] },
  left: [[-200, 640], [-60, 664], [30, 712], [84, 810], [170, 900], [290, 960], [420, 1010]],
  right: [[470, 1010], [600, 960], [710, 880], [784, 790], [836, 716], [920, 670], [1064, 640]],
  house: { x: 742, y: 900, size: 0.94 },
  water: [[930, 60, 11, 344, 1], [952, 74, 14, 366, -1], [978, 92, 17, 400, 1], [1008, 112, 21, 424, -1], [1042, 136, 25, 446, 1], [1092, 160, 29, 512, -1], [1146, 184, 34, 534, 1], [1210, 212, 39, 556, -1], [1284, 244, 45, 714, 1], [1368, 280, 51, 732, -1], [1464, 320, 57, 750, 1], [1572, 366, 64, 768, -1], [1692, 418, 71, 786, 1], [1824, 476, 78, 804, -1]],
  boat: { size: 0.56, path: [[0, 400, 978], [1, 420, 978], [2, 460, 978], [3, 540, 978]] },
  bank: [[[-200, 960], [30, 990], [160, 1040], [270, 1090], [400, 1150], [520, 1220]], [[420, 1220], [560, 1150], [690, 1090], [820, 1030], [1064, 960]]],
  deer: { x: 196, y: 1058, size: 0.66 },
  owl: { x: 560, y: 432, size: 1.24, path: [[0, 0, 0], [0.62, 0, 0], [1, -6, -30], [1.25, -80, -150], [1.6, -310, -480], [2.2, -720, -1150]] },
  lilies: [[352, 1110, 42, 27, 0.5, 524], [426, 1094, 28, 0, 2.2, 524], [520, 1104, 34, 0, 0.9, 524], [300, 1186, 58, 39, 0.8, 546], [580, 1190, 60, 41, 2.4, 546]],
  foot: [[[-200, 1086], [10, 1102], [80, 1142], [128, 1204], [156, 1290], [170, 1400]], [[694, 1400], [708, 1290], [736, 1204], [784, 1142], [854, 1102], [1064, 1084]]],
  birds: { from: [80, 780], to: [640, 300], size: 0.56 },
}

// ------------------------------------------------------------------ the sheets that stand still
const RINGS = [2.75, 2.05, 1.46] // round the moon, in its radius
const LIT = [0.015, 0.05, 0.11] // of the lamps on the sky: blue on blue, so that shadows show
const greens = ["#7f9a45", "#68883f", "#94a84c", "#567a3c", "#a9ad52", "#6f8f3c"]
function sheets(S) {
  const { W, H } = S
  const tall = H > W
  const list = []
  const add = (name, z, cut, { thin = 0, air = 0, ...press } = {}) => list.push({ name, z, thin, air, cut, press })
  const deep = H + 60

  add("sky", 0, (b) => {
    b.piece(box(-200, -100, W + 400, H + 200), "#eeeeee")
    const next = random(77)
    for (let k = 0; k < (tall ? 120 : 190); k++) {
      const [x, y] = [next() * (W + 120) - 60, next() ** 1.25 * S.horizon * 0.98]
      const big = next()
      if (big > 0.94) {
        const r = 5 + next() * 5
        b.lamp(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`)
      } else b.lamp(disc(x, y, 0.8 + big * big * 1.7), 0.35 + big * 0.65)
    }
  }, { tooth: 0.7 })
  const r = S.moon.r
  add("moon", 18, (b) => moon(b, 0, 0, r), { tooth: 0.7, box: [-r - 8, -r - 8, r * 2 + 16, r * 2 + 16] })
  // Rings of blue tissue round it, each smaller and paler, their edges pierced.
  RINGS.forEach((k, q) => add("ring" + q, 6 + q * 4, (b) => halo(b, r * k), { tooth: 0.7, box: [-r * k - 8, -r * k - 8, r * k * 2 + 16, r * k * 2 + 16] }))
  S.clouds.forEach(([x, y, wide, high, seed], k) => add("cloud" + k, 40 + k * 14, (b) => cloud(b, x, y, wide, high, "#eef0ea", seed), { thin: 0.42, air: 0.12 }))
  add("peaks", 92, (b) => mountains(b, S.peaks, S.via.foot, "#6489ab", { seed: 4, snow: 74 }), { thin: 0.95, air: 0.11, tooth: 0.7 })
  add("range", 128, (b) => {
    mountains(b, S.range, S.via.foot + 20, "#4c7f90", { seed: 9, cell: 34 })
    const next = random(31)
    for (let x = -120; x < W + 120; x += 13 + next() * 34) {
      const y = S.range.reduce((best, p, k, all) => (k && x >= all[k - 1][0] && x <= p[0] ? all[k - 1][1] + ((p[1] - all[k - 1][1]) * (x - all[k - 1][0])) / (p[0] - all[k - 1][0]) : best), 0)
      pine(b, x, y + 10, 20 + next() * 22, "#4d7378", { seed: x | 0, tiers: 4 })
    }
  }, { thin: 0.7, air: 0.12, tooth: 0.7 })
  add("hills", 164, (b) => {
    hill(b, S.hills, S.via.foot + 40, "#5f8a72", { furrows: 5, gap: 24 })
    const next = random(57)
    for (let k = 0; k < (tall ? 26 : 54); k++) {
      const x = next() * (W + 200) - 100
      pine(b, x, heightOn(S.hills, x) + 6 + next() * 16, 34 + next() * 34, mixed("#3f6f5c", "#5f8a5a", next()), { seed: k + 3, tiers: 5 })
    }
  }, { thin: 0.22, air: 0.14, tooth: 0.8 })
  add("fields", 200, (b) => {
    hill(b, S.fields, S.via.foot + 60, "#6d8f45")
    fields(b, S.fields, S.via.foot + 60, greens, { seed: 3, wide: tall ? 110 : 150, middle: W / 2 })
    hedge(b, S.fields, -150, W + 150, "#476a34", { seed: 2, size: 8 })
    const next = random(91)
    for (let k = 0; k < (tall ? 5 : 10); k++) {
      const x = ((k + next()) / (tall ? 5 : 10)) * W
      tree(b, x, heightOn(S.fields, x) + 6, 56 + next() * 34, mixed("#5f8238", "#8a9a3e", next()), { seed: k + 40, leafSize: 0.13, forks: 3 })
    }
  }, { thin: 0.12, air: 0.09 })
  const via = { ...S.via, paper: "#c9b98e" }
  add("viaductBack", 226, (b) => viaduct(b, { ...via, x0: via.x0 - 7, x1: via.x1 - 7, paper: "#8b7c5c", far: true, parapet: 12 }), { air: 0.1 })
  add("train", 244, (b) => b.at({ size: S.train.size }, () => train(b, 0, 0, 4)), { air: 0.06, tooth: 0.5, box: [-760 * S.train.size, -90 * S.train.size, 780 * S.train.size, 100 * S.train.size] })
  add("viaduct", 262, (b) => viaduct(b, via), { air: 0.07, tooth: 0.8 })
  add("shoulders", 316, (b) => {
    for (const [side, points] of [S.left, S.right].entries()) {
      hill(b, points, deep, "#587c3a")
      fields(b, points, deep - 160, ["#587c3a", "#678a3f", "#4b6f35", "#7a9445"], { seed: 7 + side, wide: 130, spread: 0.2, middle: side ? W * 1.2 : -W * 0.2 })
      hedge(b, points, points[0][0] + 20, points[points.length - 1][0] - 60, "#35582d", { seed: 5 + side, size: 10 })
    }
    const next = random(17)
    const trees = tall ? [[24, 100, 0], [118, 86, 1], [792, 108, 0], [700, 84, 1]] : [[92, 176, 0], [232, 128, 1], [352, 92, 1], [470, 74, 1], [1790, 158, 0], [1512, 88, 1], [1430, 72, 1], [1372, 60, 1]]
    for (const [x, high, fir] of trees) {
      const points = x < W / 2 ? S.left : S.right
      if (fir) pine(b, x, heightOn(points, x) + 8, high, "#3f6a43", { seed: x, tiers: 6 })
      else tree(b, x, heightOn(points, x) + 8, high, mixed("#6d8a34", "#93963a", next()), { seed: x, leafSize: 0.1, forks: 4 })
    }
  }, { air: 0.05 })
  // The cottage has a knoll of its own, with a path down to the water.
  if (S.knoll) add("knoll", 328, (b) => {
    const { x, y } = S.house
    hill(b, S.knoll, deep, "#648a40")
    fields(b, S.knoll, deep - 200, ["#648a40", "#76963f", "#587d39"], { seed: 12, wide: 96, spread: 0.34, middle: x + 40 })
    b.piece(`M${x + 14} ${y - 8}C${x + 6} ${y + 26} ${x + 44} ${y + 34} ${x + 26} ${y + 62}S${x - 26} ${y + 92} ${x - 20} ${y + 130}L${x + 34} ${y + 130}C${x + 30} ${y + 100} ${x + 72} ${y + 78} ${x + 66} ${y + 52}S${x + 34} ${y + 20} ${x + 36} ${y - 8}Z`, "#cdb57e", [0, -0.1])
    hedge(b, S.knoll, 1470, x - 84, "#3c6130", { seed: 31, size: 11 })
    hedge(b, S.knoll, x + 74, 1880, "#3c6130", { seed: 32, size: 12 })
    pine(b, x - 104, y + 8, 104, "#3f6a43", { seed: 81, tiers: 6 })
  }, { air: 0.04 })
  add("house", 336, (b) => house(b, S.house.x, S.house.y, S.house.size), { air: 0.03, tooth: 0.6 })
  S.water.forEach(([y, long, high, z, run], k) => add("water" + k, z, (b) => {
    const slits = waves(b, { x0: -160, x1: W + 160, y, long, high, foot: y + 260, paper: ["#4a8c98", "#3a7890", "#2f6585", "#275478"][k] || mixed("#205072", "#12305a", (k - 4) / (S.water.length - 5)), seed: k + 2, phase: k * 31, run, foam: k < 5 ? 0.42 : 0.26 - 0.18 * ((k - 5) / (S.water.length - 6)), lines: k < 5 ? 2 : 3 })
    if (k < 7) for (const slit of slits) b.lamp(glint(slit), 0.9)
  }, { tooth: k < 5 ? 0.7 : 0.3 }))
  add("bank", 474, (b) => {
    for (const [side, points] of S.bank.entries()) {
      const next = random(23 + side)
      const count = tall ? 16 : 30
      for (let k = 0; k < count; k++) {
        const x = points[0][0] + 60 + ((k + next()) / count) * (points[points.length - 1][0] - points[0][0] - 120)
        grass(b, x, heightOn(points, x) + 6, { height: 20 + next() * 30, blades: 6, wide: 34, paper: mixed("#476f34", "#7c9340", next()), seed: k * 7 + 3 })
      }
      hill(b, points, deep, "#3f6431")
      // A second step of it, lower and nearer.
      const near = points.map(([x, y]) => [x + (side ? 34 : -34), y + 26])
      for (let k = 0; k < count; k++) {
        const x = near[0][0] + 40 + ((k + next()) / count) * (near[near.length - 1][0] - near[0][0] - 60)
        grass(b, x, heightOn(near, x) + 8, { height: 14 + next() * 20, blades: 7, wide: 36, paper: mixed("#3f6431", "#6b8639", next()), seed: k * 11 + 5 })
      }
      hill(b, near, deep, "#35562b")
    }
    const [x, y] = tall ? [640, 1112] : [1382, 766]
    reeds(b, x, y, { height: tall ? 128 : 124, count: 6, wide: 74, paper: "#5b7d38", seed: 6 })
    reeds(b, x + (tall ? 120 : 126), y - 42, { height: 104, count: 5, wide: 56, paper: "#54763a", seed: 14 })
  })

  // The arch the theatre is seen through: three sheets of trunks, boughs and ferns.
  const near = { wood: "#33281c", paper: "#365a35" }
  if (!tall) {
    add("arch1", 570, (b) => {
      // (Set so that no sky shows beyond them, wherever the view has slid to.)
      trunk(b, [[30, 1130], [18, 860], [42, 560], [6, 300], [8, 60], [-4, -90]], 150, 92, near.wood, 3)
      trunk(b, [[1892, 1130], [1910, 820], [1904, 560], [1918, 330], [1914, 100], [1926, -90]], 142, 84, near.wood, 8)
      b.piece(limb([[1900, 400], [1770, 326], [1600, 304], [1420, 314], [1290, 306], [1168, 318], [1080, 306]], 32, 6), near.wood, [0, -0.35])
      for (const [points, set] of [
        [[[1420, 314], [1392, 360], [1402, 404]], { size: 46, leaves: 5, stem: 5, seed: 5 }],
        [[[1180, 318], [1110, 300], [1040, 312]], { size: 60, leaves: 6, stem: 6, seed: 9 }],
        [[[1780, 330], [1730, 252], [1664, 214], [1596, 214]], { size: 64, leaves: 8, stem: 9, seed: 11 }],
        [[[60, 330], [190, 262], [330, 250], [450, 282]], { size: 74, leaves: 11, stem: 13, seed: 13 }],
        [[[70, 160], [230, 120], [420, 128], [590, 90]], { size: 80, leaves: 12, stem: 14, seed: 17 }],
        [[[1880, 150], [1720, 132], [1560, 78], [1420, 84]], { size: 80, leaves: 12, stem: 14, seed: 19 }],
        [[[760, -50], [850, 22], [960, 40], [1070, 14]], { size: 74, leaves: 9, stem: 9, seed: 23 }],
      ]) bough(b, points, { ...near, ...set })
    })
    add("arch2", 650, (b) => {
      const paper = "#2a4a30"
      for (const [points, set] of [
        [[[-90, 250], [70, 180], [230, 176], [350, 210]], { size: 116, leaves: 9, stem: 15, seed: 3 }],
        [[[60, -70], [200, 24], [390, 46], [590, -6]], { size: 118, leaves: 10, stem: 15, seed: 7 }],
        [[[2010, 250], [1850, 196], [1700, 180], [1590, 214]], { size: 116, leaves: 9, stem: 15, seed: 5, berries: 9 }],
        [[[1900, -70], [1720, 30], [1530, 36], [1340, -10]], { size: 118, leaves: 10, stem: 15, seed: 9 }],
        [[[1240, -80], [1130, -8], [990, -18], [860, -60]], { size: 104, leaves: 8, stem: 12, seed: 15 }],
      ]) bough(b, points, { ...near, paper, ...set })
      for (const [x, y, turn, long, bend] of [[-20, 800, -52, 330, 70], [40, 850, -24, 300, 50], [-40, 760, -78, 300, 60], [1950, 800, -128, 330, -70], [1890, 850, -156, 300, -50], [1965, 750, -104, 290, -60]]) b.at({ x, y, turn }, () => fern(b, long, "#35603a", { bend, seed: long }))
    })
    add("arch3", 740, (b) => {
      const paper = "#1d3526"
      for (const [points, set] of [
        [[[-150, 60], [0, 70], [130, 40], [250, -40]], { size: 190, leaves: 7, stem: 20, seed: 4 }],
        [[[2070, 40], [1930, 70], [1800, 40], [1690, -40]], { size: 190, leaves: 7, stem: 20, seed: 6 }],
        [[[-140, 520], [-40, 440], [20, 330]], { size: 150, leaves: 6, stem: 16, seed: 8 }],
        [[[2060, 540], [1960, 450], [1900, 340]], { size: 150, leaves: 6, stem: 16, seed: 10 }],
      ]) bough(b, points, { ...near, paper, veins: 7, ...set })
    }, { blur: 1.6 })
  } else {
    add("arch1", 570, (b) => {
      trunk(b, [[4, 1500], [12, 1150], [-6, 800], [4, 440], [-6, 120], [4, -90]], 96, 58, near.wood, 3)
      trunk(b, [[862, 1500], [852, 1150], [872, 800], [862, 470], [870, 160], [862, -90]], 92, 56, near.wood, 8)
      b.piece(limb([[880, 520], [790, 448], [680, 434], [560, 436], [450, 446], [390, 436]], 26, 6), near.wood, [0, -0.35])
      for (const [points, set] of [
        [[[700, 434], [664, 486], [650, 536]], { size: 54, leaves: 6, stem: 6, seed: 5 }],
        [[[460, 446], [400, 432], [340, 446]], { size: 54, leaves: 6, stem: 6, seed: 9 }],
        [[[14, 520], [90, 470], [180, 466], [250, 500]], { size: 62, leaves: 9, stem: 11, seed: 13 }],
        [[[10, 250], [120, 190], [240, 200], [340, 170]], { size: 72, leaves: 11, stem: 13, seed: 17 }],
        [[[856, 270], [760, 216], [650, 190], [560, 206]], { size: 72, leaves: 11, stem: 13, seed: 19 }],
        [[[300, -60], [380, 40], [470, 60], [560, 30]], { size: 70, leaves: 8, stem: 9, seed: 23 }],
      ]) bough(b, points, { ...near, ...set })
    })
    add("arch2", 650, (b) => {
      const paper = "#2a4a30"
      for (const [points, set] of [
        [[[-90, 380], [0, 320], [90, 310], [170, 340]], { size: 100, leaves: 8, stem: 14, seed: 3 }],
        [[[-40, -40], [90, 70], [240, 90], [380, 40]], { size: 108, leaves: 10, stem: 15, seed: 7 }],
        [[[950, 420], [850, 350], [760, 330], [690, 360]], { size: 100, leaves: 8, stem: 14, seed: 5, berries: 8 }],
        [[[910, -40], [780, 70], [630, 86], [480, 30]], { size: 108, leaves: 10, stem: 15, seed: 9 }],
      ]) bough(b, points, { ...near, paper, ...set })
      for (const [x, y, turn, long, bend] of [[-40, 1190, -56, 270, 60], [0, 1230, -28, 250, 40], [904, 1190, -124, 270, -60], [864, 1230, -152, 250, -40]]) b.at({ x, y, turn }, () => fern(b, long, "#35603a", { bend, seed: long }))
    })
    add("arch3", 740, (b) => {
      const paper = "#1d3526"
      for (const [points, set] of [
        [[[-150, 90], [-40, 100], [70, 60], [160, -40]], { size: 160, leaves: 7, stem: 20, seed: 4 }],
        [[[1014, 80], [910, 100], [800, 60], [710, -40]], { size: 160, leaves: 7, stem: 20, seed: 6 }],
      ]) bough(b, points, { ...near, paper, veins: 7, ...set })
    }, { blur: 1.6 })
  }
  // The banks at the stage's foot. Between them the lake runs on to the front, deeper with every
  // row, and there the words stand.
  add("foot", 700, (b) => {
    const next = random(5)
    for (const [side, line] of S.foot.entries()) for (const step of [0, 1, 2, 3, 4]) {
      // In five steps, each with its own grass, the feet of it behind the next step's edge.
      const way = side ? -1 : 1
      const points = line.map(([x, y]) => [x - way * step * (tall ? 26 : 46), y + step * 34])
      for (let q = 1; q < points.length; q++) {
        const [[ax, ay], [bx, by]] = [points[q - 1], points[q]]
        const count = Math.round(Math.hypot(bx - ax, by - ay) / 15)
        for (let k = 0; k < count; k++) {
          const u = (k + next()) / count
          const [x, y] = [ax + (bx - ax) * u, ay + (by - ay) * u]
          grass(b, x - way * 14, y + 14, { height: (tall ? 34 : 44) + next() * 58, blades: 7, wide: 40, lean: way * (0.1 + next() * 0.18), paper: mixed("#2c4f2e", "#50703a", next()), seed: k * 13 + q * 7 + side + step * 31 + 5 })
        }
      }
      hill(b, points, H + 300, mixed("#2b4a2d", "#1d3423", step / 4))
    }
    for (const [x, high, r, lean] of tall ? [[88, 118, 13, 0.1], [112, 78, 10, 0.24], [46, 70, 9, -0.1], [786, 110, 12, -0.16], [752, 66, 9, 0.06]] : [[186, 138, 16, 0.08], [232, 100, 13, 0.2], [148, 92, 11, -0.12], [270, 72, 9, 0.12], [1712, 126, 15, -0.14], [1664, 88, 11, 0.04], [1770, 92, 12, 0.1]]) poppy(b, x, heightOn(S.foot[x < W / 2 ? 0 : 1], x) + 14, high, r, lean, x)
  }, { tooth: 0.25 })
  // Leaves in its two corners, either side of the words.
  add("corners", 860, (b) => {
    const size = tall ? 0.62 : 1
    for (const flip of [false, true]) b.at({ x: flip ? W : 0, y: H - 1080 * size, size, flip }, () => {
      const paper = "#24432e"
      for (const [x, y, turn, long, bend] of [[-30, 1090, -62, 250, 60], [40, 1110, -34, 290, 60]]) b.at({ x, y, turn }, () => fern(b, long, "#1f3b2b", { bend, seed: long + (flip ? 3 : 0) }))
      bough(b, [[-60, 960], [40, 930], [140, 925], [225, 950]], { wood: "#2a2118", paper, size: 104, leaves: 8, stem: 13, seed: flip ? 41 : 43 })
      bough(b, [[60, 1130], [170, 1040], [300, 1014], [430, 1034]], { wood: "#2a2118", paper: "#1e3828", size: 100, leaves: 9, stem: 13, seed: flip ? 47 : 45, berries: 7 })
    })
  }, { tooth: 0.4 })
  return list
}

// ------------------------------------------------------------------ the light by the hour
const NIGHT = { sky: [[0.002, 0.005, 0.048], [0.005, 0.018, 0.165], [0.016, 0.066, 0.40]], ambient: [0.016, 0.036, 0.145], air: [0.008, 0.036, 0.20], stars: 1 }
const LATE = { sky: [[0.004, 0.018, 0.075], [0.010, 0.074, 0.17], [0.03, 0.24, 0.20]], ambient: [0.036, 0.104, 0.225], air: [0.02, 0.10, 0.16], stars: 0.55 }
const DAWN = { sky: [[0.004, 0.066, 0.150], [0.026, 0.225, 0.235], [0.60, 0.50, 0.08]], ambient: [0.026, 0.082, 0.150], air: [0.075, 0.150, 0.150], stars: 0 }
const DAY = { sky: [[0.010, 0.140, 0.290], [0.052, 0.340, 0.430], [0.42, 0.58, 0.25]], ambient: [0.066, 0.105, 0.12], air: [0.15, 0.25, 0.17], stars: 0 }
function hour(T) {
  const stops = [[0, NIGHT], [1, NIGHT], [1.5, LATE], [2, DAWN], [3, DAY]]
  const k = Math.max(0, stops.findIndex(([t]) => t >= T) - 1)
  const [[a, from], [b, to]] = [stops[k], stops[k + 1]]
  const u = Math.min(1, Math.max(0, (T - a) / (b - a)))
  return { sky: from.sky.map((c, q) => mixColour(c, to.sky[q], u)), ambient: mixColour(from.ambient, to.ambient, u), air: mixColour(from.air, to.air, u), stars: from.stars + (to.stars - from.stars) * u }
}

// ------------------------------------------------------------------ one picture
// pressed: the still sheets by name; cut: presses a small sheet that changes by the hour.
async function picture(T, S, pressed, cut) {
  const { W, H } = S
  const tall = H > W
  const now = hour(T)
  const [mx, my] = along(T, S.moon.path)
  const [sx, sy] = along(T, S.sun.path)
  const up = ramp((T - 1.5) / 1.5)
  const moonlight = 1 - ramp((T - 1.05) / 0.55)
  const sunlight = ramp((T - 1.55) / 1.0)

  // The view slides a little to one side and back: the nearer a sheet, the further it goes.
  const slide = along(T, [[0, 1], [1, 0.32], [2, -0.36], [3, -1]])[0] * (tall ? 0.62 : 1)
  const cam = (z) => [slide * (z - 250) * 0.115, 0]

  const light = {
    keys: [
      moonlight > 0.003 && { x: mx + (mx - W / 2) * 1.1, y: my - 330, z: 1500, r: 46, reach: 1500, colour: [0.60, 0.80, 1.42].map((c) => c * moonlight) },
      sunlight > 0.003 && { x: sx + (sx - W / 2) * 1.2, y: sy - 220 * up, z: 1350, r: 42, reach: 1500, colour: mixColour([2.15, 1.6, 0.42], [3.1, 2.55, 1.2], up).map((c) => c * sunlight) },
    ].filter(Boolean),
    backs: [
      moonlight > 0.003 && { x: mx, y: my, z: 18, r: S.moon.r, halo: S.moon.r * 1.5, colour: [0.05, 0.13, 0.42].map((c) => c * moonlight) },
      T > 1.3 && { x: sx, y: sy, z: 22, r: S.sun.r, halo: S.sun.r * 2.1, colour: (T < 2 ? mixColour([0.42, 0.95, 0.10], [2.2, 1.55, 0.05], ramp((T - 1.5) / 0.5)) : mixColour([2.2, 1.55, 0.05], [0.62, 0.58, 0.15], T - 2)).map((c) => c * ramp((T - 1.3) / 0.6)) },
    ].filter(Boolean),
    // (Between moonset and sunrise there is the sky alone to see by: it gives a little more.)
    ambient: now.ambient.map((c) => c * (1 + 0.75 * Math.exp(-(((T - 1.66) / 0.18) ** 2)))),
    air: now.air,
    airAt: (y) => 1 + 1.1 * Math.exp(-(((y - S.horizon - 90) / 130) ** 2)) * ramp((T - 1.3) / 0.6) * (1 - 0.6 * ramp((T - 2.2) / 0.8)),
    exposure: 1,
  }

  const leaves = []
  const put = (sheet, z, more = {}) => sheet && leaves.push({ sheet, z, cam: cam(z), ...more })
  const [high, middle, low] = now.sky
  const self = (y) => {
    const u = Math.min(1, Math.max(0, y / S.horizon))
    return u < 0.55 ? mixColour(high, middle, u / 0.55) : mixColour(middle, low, (u - 0.55) / 0.45)
  }
  for (const { name, z, thin, air } of S.list) {
    const sheet = pressed[name]
    if (name === "sky") {
      put(sheet, z, { self, lit: LIT, lamp: [1.5, 1.45, 1.1].map((c) => c * now.stars) })
      if (T > 1.35) {
        // Behind the sun a great fan of folded paper opens as it rises, and draws in as it climbs.
        const open = ramp((T - 1.5) / 0.5)
        if (open > 0.02) {
          const r = S.sun.fan * (0.45 + 0.55 * open) * (1 - 0.5 * ramp((T - 2) / 1))
          put(await cut("fan", (b) => b.at({ turn: (T - 2) * 26 }, () => pleats(b, r, 96, ["#ffe08a", "#eeb23c", "#8ec79c", "#4c988a"], { open: 24 + 336 * open, steep: 0.75 - 0.3 * open, from: S.sun.r * 0.6, holes: 5 })), [-r - 4, -r - 4, r * 2 + 8, r * 2 + 8], { tooth: 0.7 }), 12, { at: [sx, sy], opacity: 0.86, lit: 0.6, self: () => mixColour([0.60, 0.56, 0.30], [0.42, 0.50, 0.24], up), casts: 0.8 })
        }
        put(await cut("sun", (b) => sun(b, S.sun.r, (T - 2) * 40), [-S.sun.r - 4, -S.sun.r - 4, S.sun.r * 2 + 8, S.sun.r * 2 + 8], { tooth: 0.6 }), 22, { at: [sx, sy], self: () => mixColour([1.0, 0.80, 0.34], [0.85, 0.72, 0.36], up) })
      }
    } else if (name.startsWith("ring")) {
      const k = +name.slice(4)
      if (moonlight > 0.004) put(sheet, z, { at: [mx, my], opacity: moonlight, lit: LIT, casts: 0.7, self: (y) => self(y).map((c, q) => c * [1.22, 1.5, 1.85][k] + [0.002, 0.007, 0.034][q] * (k + 1)), lamp: [0.42, 0.55, 0.95] })
    } else if (name === "moon") {
      if (T < 1.8) put(sheet, z, { at: [mx, my], lit: 0.3, self: () => mixColour([0.66, 0.61, 0.45], [0.66, 0.52, 0.17], ramp((T - 1) / 0.6)) })
    } else if (name.startsWith("cloud")) {
      const [, , , , , way] = S.clouds[name.slice(5)]
      put(sheet, z, { thin, air, lit: 1 + 0.35 * up, at: [way * (T / 3) * 1.6, 0] })
    } else if (name === "train") {
      const [x] = along(T, S.train.path)
      const y = S.via.deck - 3
      if (T < 1.92) {
        const chimney = x - 25 * S.train.size
        const puffs = []
        const gap = 40 * S.train.size
        for (let n = Math.floor(chimney / gap); n > Math.floor(chimney / gap) - 13; n--) {
          const age = (chimney - n * gap) / S.train.size
          const r = (9 + 17 * (1 - Math.exp(-age / 90))) * (1 - ramp((age - 330) / 180)) * S.train.size
          puffs.push([n * gap, y - (76 + 52 * (1 - Math.exp(-age / 170))) * S.train.size + Math.sin(n * 2.3) * 5, r, n * 47 + age * 0.25])
        }
        const x0 = Math.max(-140, chimney - 13 * gap - 60)
        if (chimney > -60 && x0 < W + 100) put(await cut("steam", (b) => smoke(b, puffs.reverse(), "#dfe2e0"), [x0, y - 190 * S.train.size, Math.min(W + 280, chimney + 60) - x0 + 60, 150 * S.train.size], { tooth: 0.5 }), z - 6, { thin: 0.4, air })
        put(sheet, z, { at: [x, y], air, lamp: [2.6, 1.5, 0.36] })
      }
    } else if (name === "house") {
      const lit = ramp((T - 1.55) / 0.35)
      const t = ramp((T - 2.02) / 0.98)
      if (t > 0.01) {
        const [cx, cy, size] = [S.house.x + 43 * S.house.size, S.house.y - 130 * S.house.size, S.house.size]
        const puffs = []
        for (let n = 0; n < 8; n++) {
          const age = t * 9.6 - n * 1.25
          if (age <= 0) continue
          puffs.push([cx - (9 * age + 1.1 * age * age) * size + Math.sin(age * 1.1) * 8 * size, cy - (16 * age + 0.8 * age * age) * size, (7 + 1.9 * age) * Math.min(1, age * 1.3) * (1 - ramp((age - 7.6) / 2)) * size, n * 73 + age * 12])
        }
        put(await cut("smoke", (b) => smoke(b, puffs.reverse(), CREAM), [cx - 220 * size, cy - 260 * size, 220 * size + 60, 280 * size], { tooth: 0.5 }), z - 7, { thin: 0.4, air })
      }
      put(sheet, z, { air, lamp: [2.5, 1.45, 0.34].map((c) => c * lit * (1 - 0.45 * ramp((T - 2.2) / 0.8))) })
    } else if (name.startsWith("water")) {
      const [, long, , , run] = S.water[name.slice(5)]
      const k = +name.slice(5)
      const moonish = moonlight * 0.9
      // (Weaker in the rows at the front, where the words are.)
      const shine = (T < 1.6 ? [0.55, 0.72, 1.05].map((c) => c * moonish) : [1.7, 1.2, 0.36].map((c) => c * ramp((T - 1.6) / 0.5))).map((c) => c * 0.6 ** Math.max(0, k - 4))
      put(sheet, z, { at: [run * (T - 1.5) * (z > 700 ? 38 : Math.min(97, long * 0.62)), Math.sin(T * 2.1 + k * 1.7) * 2.2], lamp: shine, shine: { x: T < 1.6 ? mx : sx, reach: 210 } })
      if (k === 2) {
        const [bx, by] = along(T, S.boat.path)
        const size = S.boat.size
        put(await cut("boat", (b) => b.at({ turn: Math.sin(T * 3.1) * 2.6, size }, () => boat(b)), [-110 * size, -214 * size, 220 * size, 250 * size], { tooth: 0.6 }), z - 12, { at: [bx, by] })
      }
    } else if (name === "arch1") {
      // The stag stands on the bank, just behind the arch; the owl sits in front of it on its bough.
      const { x, y, size } = S.deer
      const head = along(T, [[0, 5], [1, -7], [2, 3], [3, -5]])[0]
      put(await cut("deer", (b) => b.at({ size }, () => deer(b, "#78502a", { head })), [-150 * size, -470 * size, 400 * size, 480 * size], { tooth: 0.7 }), z - 74, { at: [x, y] })
      put(sheet, z, {})
      const [ox, oy] = along(T, S.owl.path)
      const spread = ramp((T - 0.42) / 0.42)
      const beat = T < 1 ? 0.55 * ramp((T - 0.7) / 0.3) : 0.55 * Math.cos((T - 1) * 21)
      const o = S.owl.size * (1 + 0.25 * ramp((T - 1) / 0.6))
      if (T < 1.7) put(await cut("owl", (b) => b.at({ size: o }, () => owl(b, { spread, beat, tilt: along(T, [[0, 0], [1, 0], [1.4, -14], [3, -16]])[0] })), [-170 * o, -150 * o, 340 * o, 270 * o], { tooth: 0.5 }), z + 18, { at: [S.owl.x + ox, S.owl.y + oy - 60 * S.owl.size] })
    } else put(sheet, z, { thin, air })
  }
  // Water lilies, shut by night, that open to the sun.
  const wake = ramp((T - 1.5) / 0.85)
  for (const z of new Set(S.lilies.map((one) => one[5]))) {
    const some = S.lilies.filter((one) => one[5] === z)
    const [x0, x1] = [Math.min(...some.map(([x, , r]) => x - r)) - 60, Math.max(...some.map(([x, , r]) => x + r)) + 60]
    const [y0, y1] = [Math.min(...some.map(([, y, r]) => y - r)) - 20, Math.max(...some.map(([, y, r]) => y + r * 0.3)) + 12]
    put(await cut("lilies" + z, (b) => {
      for (const [x, y, r, , turn] of some) b.at({ x, y }, () => pad(b, r, turn, "#3d6b3c"))
      for (const [x, y, r, flower] of some) if (flower) b.at({ x: x + r * 0.1, y: y - r * 0.05 }, () => lily(b, flower, 0.06 + 0.94 * wake))
    }, [x0, y0, x1 - x0, y1 - y0], { tooth: 0.5 }), z, { at: [(1.5 - T) * 16, Math.sin(T * 2.3 + z) * 2] })
  }
  // Mist in the valley, and birds in front of it.
  // It lies in the shade: the lamps reach it only as the open sky does, in blue and green, so that
  // the viaduct stands in gold before it.
  const fog = ramp((T - 1.35) / 0.5) * (1 - 0.86 * ramp((T - 2.15) / 0.85))
  if (fog > 0.01) [[150, -10, 34, 1], [186, 44, 42, 2], [214, 92, 46, 3], [300, 150, 40, 4]].forEach(([z, dy, deepness, seed], k) => leaves.push({ sheet: pressed["mist" + k], z, cam: cam(z), at: [(T - 2) * (k % 2 ? 60 : -70), 0], opacity: fog * 0.46, thin: 0.3, casts: 0.25, lit: [0.2, 0.52, 0.86] }))
  if (T > 2.02) {
    const t = ramp((T - 2.05) / 0.95)
    const { from, to, size } = S.birds
    const next = random(7)
    const flock = Array.from({ length: 11 }, () => {
      const [ox, oy, scale, phase, slow] = [(next() - 0.5) * (tall ? 380 : 620), (next() - 0.5) * (tall ? 250 : 210), 0.6 + next() * 0.6, next() * 6.28, 0.86 + 0.14 * next()]
      const u = t * slow
      return { x: from[0] + (to[0] - from[0]) * u + ox * (0.35 + 0.65 * t), y: from[1] + (to[1] - from[1]) * u ** 1.25 + oy * (0.35 + 0.65 * t), size: size * scale * (0.55 + 0.45 * t), beat: Math.sin(T * 26 + phase) }
    })
    const [x0, y0] = [Math.min(...flock.map((one) => one.x)) - 50, Math.min(...flock.map((one) => one.y)) - 60]
    const [x1, y1] = [Math.max(...flock.map((one) => one.x)) + 50, Math.max(...flock.map((one) => one.y)) + 60]
    put(await cut("birds", (b) => flock.forEach((one) => b.at({ x: one.x, y: one.y, size: one.size, turn: -14 }, () => bird(b, one.beat))), [x0, y0, x1 - x0, y1 - y0], { tooth: 0.4 }), 238, { casts: 0.7 })
  }
  leaves.sort((a, b) => a.z - b.z)
  return { leaves, light }
}
// Tissue for the mist is torn once, across the whole stage.
const tissue = (S) => [0, 1, 2, 3].map((k) => ({ name: "mist" + k, cut: (b) => mist(b, -200, S.W + 200, S.horizon + [-10, 44, 92, 150][k], [34, 42, 46, 40][k], k + 1), press: { tooth: 0.6, core: 0 } }))

module.exports = { run: 48, holds: 4, stages: { wide: WIDE, tall: TALL }, sheets, tissue, picture, margin: [100, 30] }
