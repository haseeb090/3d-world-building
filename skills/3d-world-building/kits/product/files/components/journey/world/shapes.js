// The forms of the product kit as plain measures: what a can, a bottle or a phone is, in
// millimetres, taken from real packs. forms.js builds geometry from these; the picture drawn
// where there is no WebGL (product/wrap.js) and the tools that check an owner's artwork read
// them as they are. Plain JavaScript with no imports, so it loads anywhere, Node included.
//
// Every form stands on its own origin (its foot at y = 0, centred on x and z), faces +z, and
// says:
//   kind     "turned" (a profile turned about the vertical: can, bottle, jar), "tube", "pouch",
//            "card", "box", "phone", "tablet" or "laptop": how it is built and drawn
//   is       what real thing its measures are from
//   size     [width, height, depth], mm: the box it stands in
//   label    [width, height], mm: the artwork it wants, at print size. On a turned form it is the
//            label its maker usually puts on (a can's wrap all the way round, a jar's front
//            label); a pouch or a card is its front and its back side by side (front on the
//            left); a box is its net; a screen is the screen.
//   profile  [[radius, height], ...] from the foot up: the outline turned (turned forms)
//   liquid   [[radius, height], ...]: what a glass form holds, turned; `holds` its colour
//   printable [low, high], mm: how far up a print may run on a turned form
//   band     [low, high], mm: where `label` lies on a turned form (fitLabel(shape).band)
//
// An owner's label on a turned form lies as its own shape says (fitLabel below), never stretched:
// all the way round with a shorter or taller band where that fits the printable height, or else
// the full printable height and part of the way round, a front label. A maker's dieline (their
// drawing of the printed area) outranks every number here: give it as the product's `wrap`.
//
// Ask an owner for artwork of `label`'s shape, at 10 pixels a millimetre or more for a close-up
// (about 2000 pixels across a can's label).

export const SHAPES = {
  // A 330 ml drinks can: 66.2 mm across, 115.2 mm tall; the lid is the separate end seamed on at
  // the top. The straight wall runs from 11 to 104 mm, but the print runs on past it, down the
  // curve of the base and up onto the neck: a 330 ml can's printed wrap is commonly drawn about
  // 208 x 100 mm (the way round by the decorated height), so `printable` is 101 mm.
  can: {
    kind: "turned",
    is: "a 330 ml drinks can",
    size: [66.2, 115.2, 66.2],
    profile: [[0, 9], [8, 8.6], [16, 6.8], [21.5, 3.6], [23.6, 1.2], [24.5, 0], [25.6, 0.3], [27.6, 1.7], [30.6, 4.7], [32.6, 8], [33.1, 11], [33.1, 104], [32.6, 106.6], [30.6, 109.6], [28.4, 111.8], [27.4, 113]],
    lid: [[27.2, 112.6], [27.7, 113.6], [27.5, 115], [26.6, 115.2], [25.9, 114.6], [25.6, 112], [25.2, 109.8], [24.6, 109.6], [24, 110.4], [23, 110.9], [12, 111.3], [0, 111.4]],
    printable: [7, 108],
    band: [7.5, 107.5],
    label: [208, 100],
  },
  // A 330 ml glass bottle with a crown cap: 60.4 mm across, 227 mm to the top of the cap. A paper
  // body label goes on the straight wall only (8 to 128 mm), kept clear of the heel, which takes
  // the knocks on a filling line, and of the shoulder: `printable` is that wall less 4 mm at the
  // foot and 2 at the top. The usual label, 70 mm tall, sits low on it.
  bottle: {
    kind: "turned",
    is: "a 330 ml glass bottle with a crown cap",
    size: [60.4, 227, 60.4],
    profile: [[0, 3], [14, 2.4], [24, 0.6], [27.5, 0.8], [29.6, 3.4], [30.2, 8], [30.2, 128], [29.2, 138], [25.5, 150], [19, 162], [14.6, 172], [13.4, 182], [13.4, 212], [14.6, 214], [14.6, 218], [13.6, 219.5]],
    cap: [[14.3, 218.6], [15, 219.2], [15, 225.2], [14.4, 226.6], [12, 227], [0, 227]],
    // What it holds unless the product says (`liquid`): a pale drink, so light shows through it.
    holds: "#e9c75e",
    liquid: [[0, 4.6], [24, 4.4], [28.1, 6], [28.4, 9], [28.4, 127], [27.4, 137], [23.7, 149], [17.2, 161], [12.8, 171], [11.8, 180], [11.8, 194], [0, 194]],
    printable: [12, 126],
    band: [30, 100],
    label: [190, 70],
  },
  // A 370 ml jam jar with a lug lid: 71 mm across, 108.6 mm to the top of the lid. Its label goes
  // on the straight wall (7 to 84 mm), clear of the heel and of the shoulder under the lid; the
  // usual one is a front label 110 x 70 mm, half the way round.
  jar: {
    kind: "turned",
    is: "a 370 ml glass jar with a metal lid",
    size: [71, 108.6, 71],
    profile: [[0, 3.2], [20, 2.6], [30, 0.4], [33.6, 0.9], [35.2, 3], [35.5, 7], [35.5, 84], [34.6, 89.5], [32, 93.6], [31.6, 96], [31.6, 98.5]],
    cap: [[33.3, 95.6], [33.8, 96.6], [33.8, 106.6], [33.2, 108], [31, 108.5], [0, 108.6]],
    // A golden preserve unless the product says (`liquid`).
    holds: "#e2a93c",
    liquid: [[0, 3.6], [30, 3.4], [33.9, 5.5], [34.1, 8], [34.1, 80.6], [30, 81.6], [0, 81.9]],
    printable: [9, 82],
    band: [10.5, 80.5],
    label: [110, 70],
  },
  // A 125 ml squeeze tube standing on its cap: 35 mm across, flattened to a crimp at the top.
  tube: {
    kind: "tube",
    is: "a 125 ml squeeze tube with a flip-top cap",
    size: [55, 170, 35],
    radius: 17.5,
    cap: 20,
    crimp: [160, 170],
    profile: [[0, 0], [17.5, 0], [17.5, 20], [17.5, 26], [20, 60], [24, 110], [27.5, 160], [27.5, 170]],
    band: [26, 152],
    label: [110, 126],
  },
  // A stand-up pouch, 140 by 220 mm, its base opened into an 80 mm gusset.
  pouch: {
    kind: "pouch",
    is: "a stand-up pouch with a bottom gusset",
    size: [140, 220, 44],
    gusset: 80,
    seal: 24,
    label: [280, 220],
  },
  // A card the size of a payment card, standing on its long edge.
  card: {
    kind: "card",
    is: "a card of the ISO ID-1 size",
    size: [85.6, 54, 0.76],
    corner: 3.2,
    label: [171.2, 54],
  },
  // A folding carton, 90 wide, 150 tall and 50 deep, printed as one net. Give `size` to change it.
  box: {
    kind: "box",
    is: "a folding carton",
    size: [90, 150, 50],
    label: [280, 250],
  },
  // Devices: the screen is the label, at the screen's own proportions.
  phone: {
    kind: "phone",
    is: "a phone of the common 6.1 inch size",
    size: [71.5, 146.7, 7.8],
    corner: 10,
    bezel: 3.5,
    label: [64.5, 139.7],
  },
  tablet: {
    kind: "tablet",
    is: "an 11 inch tablet",
    size: [179.5, 247.6, 6.1],
    corner: 13,
    bezel: 9,
    label: [161.5, 229.6],
  },
  laptop: {
    kind: "laptop",
    is: "a 13 inch laptop, open",
    size: [304, 205, 215],
    base: 11,
    lid: 6,
    corner: 9,
    label: [286, 179],
  },
}

// "device" is the phone unless the product says which (`kind: "tablet"` or "laptop").
export const shapeOf = (form, options = {}) => {
  if (form && typeof form === "object") return turnedShape(form)
  const name = form === "device" ? options.kind || "phone" : form
  const shape = SHAPES[name]
  if (!shape) return null
  if (shape.kind === "box" && options.size) return boxShape(options.size)
  return shape
}

// A turned form of the owner's own: `profile` [[radius, height], ...] in mm from the foot up,
// and `band` [low, high] where the label lies (and `printable`, how far a print may run, the band
// if not given). The label's size follows from them.
export function turnedShape({ profile, band, printable = band, is = "a turned form of the owner's", lid = null, cap = null, liquid = null }) {
  const height = Math.max(...profile.map(([, y]) => y), ...(lid || cap || []).map(([, y]) => y))
  const across = 2 * Math.max(...profile.map(([r]) => r))
  const shape = { kind: "turned", is, size: [across, height, across], profile, lid, cap, liquid, holds: SHAPES.bottle.holds, printable, band }
  return { ...shape, label: [Math.round(roundOf(shape)), band[1] - band[0]] }
}

// The widest a turned form's wall is over a stretch of height (mm): what a label there goes round.
export function wallOf(shape, [low, high] = shape.printable || shape.band) {
  const { profile } = shape
  return Math.max(widestAt(profile, low), widestAt(profile, high), ...profile.filter(([, y]) => y >= low && y <= high).map(([r]) => r))
}

// The distance round a turned form where its label lies, mm.
export const roundOf = (shape) => 2 * Math.PI * wallOf(shape)

// The label's geometry when a product's pictures lie differently (variants of other shapes): the
// lowest foot and highest top of their bands and the widest arc, so each fits inside it and is
// laid there by its own fit (Products.js, finish.js labelPatch). `fits` from fitLabel.
export function unionFit(fits) {
  return {
    band: [Math.min(...fits.map((fit) => fit.band[0])), Math.max(...fits.map((fit) => fit.band[1]))],
    arc: Math.max(...fits.map((fit) => fit.arc)),
  }
}

// Where a picture laid by `fit` falls on a label laid by `union`, as finish.js labelPatch maps
// it: [u, v] of the picture at [u, v] of the label (each 0 to 1 inside the picture).
export function fitUv(union, fit, [u, v]) {
  const y = union.band[0] + v * (union.band[1] - union.band[0])
  return [0.5 + ((u - 0.5) * union.arc) / fit.arc, (y - fit.band[0]) / (fit.band[1] - fit.band[0])]
}

// How a label lies on a turned form, from its own shape: `wrap` [w, h] in mm (the printed size,
// from the printer's drawing), or else `aspect`, the picture's width over its height (with
// neither, the form's own `label`). Never stretched by more than STRETCH:
//   - as wide as the way round (within STRETCH): all the way round, as tall as it is; with only
//     a picture, that is a band of round / aspect where it fits the printable height
//   - otherwise part of the way round, centred on the front, the bare form at the back: a wrap
//     at its own width, or a picture at the full printable height
// A wrap taller than the printable height, or wider than the way round, is laid smaller, whole.
// The band is centred where the form's own label is and kept inside `printable`.
//   fitLabel(shape, { wrap?, aspect? }) -> { band: [low, high] mm, arc: 0..1 of the way round,
//     round: mm, how: "round" | "front", stretch: across, 0.01 is 1% wider, scale: 1 or less,
//     note: what was done, in words }
//
// On a flat form (a card, a pouch, a tube, a box, a screen) nothing is stretched either: a
// picture of the whole label's shape (within COVER) covers it, cropped from the middle; any other
// goes on the front, covering it the same way when within COVER of its shape, otherwise standing
// whole inside it, the ground round it
// (the product's `ground`, or the picture's own edge colour: product/wrap.js layFlat). The faces
// are the whole label (front and back side by side, a box's net, the way round a tube, a
// screen) and its front.
//   fitLabel(flat shape, { aspect }) -> { how: "cover" | "inside", face: its name, target:
//     [u0, v0, u1, v1] the face in the label's fractions from the bottom left, rect: where the
//     whole picture lies, in the same fractions (past the face where it is cropped), crop: the
//     share cut away, 0 to 1, stretch: 0, arc: 1, band, note }
// The turn that brings a product's `front` (a fraction across its label, 0.5 the middle) to face
// the camera at turn 0, for a turned form's label `arc` of the way round. A positive turn brings
// the part of the label left of its middle round to the front.
export const frontTurn = (product, arc = 1) => (0.5 - (product.front ?? 0.5)) * 2 * Math.PI * arc

export const STRETCH = 0.015
export const COVER = 0.04
export function fitLabel(shape, { wrap = null, aspect = null } = {}) {
  if (shape.kind !== "turned") return fitFlat(shape, aspect)
  const [p0, p1] = shape.printable || shape.band
  const room = p1 - p0
  const round = roundOf(shape)
  let [w, h] = wrap || shape.label
  if (!wrap && aspect > 0) [w, h] = [Math.min(round, room * aspect), Math.min(round, room * aspect) / aspect]
  const scale = Math.min(1, room / h, w > round * (1 + STRETCH) ? round / w : 1)
  w *= scale
  h *= scale
  const whole = Math.abs(w / round - 1) <= STRETCH
  const arc = whole ? 1 : w / round
  const stretch = whole ? round / w - 1 : 0
  const middle = (shape.band[0] + shape.band[1]) / 2
  const low = Math.min(Math.max(middle - h / 2, p0), p1 - h)
  const tall = Math.round(h)
  let note = whole ? `laid all the way round, ${tall} mm tall` : `laid ${Math.round(arc * 100)}% of the way round: a front label, ${tall} mm tall`
  if (Math.abs(stretch) >= 0.005) note += `, ${Math.abs(stretch * 100).toFixed(1)}% ${stretch > 0 ? "wider" : "narrower"} to meet itself at the back`
  if (scale < 0.995) note += `; the wrap given is bigger than the ${room > h + 0.5 ? "way round" : "printable height"}, so it is laid at ${Math.round(scale * 100)}% of its size`
  return { band: [low, low + h], arc, round, how: whole ? "round" : "front", stretch, scale, note }
}

// A picture `aspect` wide to 1 tall on a face `face` wide to 1 tall: covering it, cropped from the
// middle, within COVER; otherwise whole inside it. rect is where the picture lies in the face's own
// fractions [u0, v0, u1, v1], past 0 or 1 where it is cropped.
export function fitFace(face, aspect) {
  const ratio = aspect > 0 ? aspect / face : 1
  const cover = Math.abs(Math.log(ratio)) <= COVER
  const [w, h] = (cover ? ratio > 1 : ratio < 1) ? [ratio, 1] : [1, 1 / ratio]
  return { how: cover ? "cover" : "inside", rect: [(1 - w) / 2, (1 - h) / 2, (1 + w) / 2, (1 + h) / 2], crop: cover ? 1 - 1 / Math.max(w, h) : 0 }
}

// The faces of a flat form's label a picture may take, in the label's fractions from the bottom left.
export function facesOf(shape) {
  if (shape.kind === "card" || shape.kind === "pouch") return [["front and back", [0, 0, 1, 1]], ["front", [0, 0, 0.5, 1]]]
  // A tube's label runs the way round from the back, so its front is the middle half.
  if (shape.kind === "tube") return [["way round", [0, 0, 1, 1]], ["front", [0.25, 0, 0.75, 1]]]
  if (shape.kind === "box") {
    const [w, h, d] = shape.size
    const [W, H] = shape.label
    return [["net", [0, 0, 1, 1]], ["front", [d / W, d / H, (d + w) / W, (d + h) / H]]]
  }
  return [["screen", [0, 0, 1, 1]]]
}

function fitFlat(shape, aspect) {
  const [W, H] = shape.label
  const own = (target) => (W * (target[2] - target[0])) / (H * (target[3] - target[1]))
  const picture = aspect > 0 ? aspect : W / H
  // The whole label when the picture has its shape; otherwise the front, where there is one.
  const faces = facesOf(shape)
  const [face, target] = Math.abs(Math.log(picture / own(faces[0][1]))) <= COVER ? faces[0] : faces[faces.length - 1]
  const fit = fitFace(own(target), picture)
  const [a0, b0, a1, b1] = target
  const rect = fit.rect.map((value, index) => (index % 2 ? b0 + value * (b1 - b0) : a0 + value * (a1 - a0)))
  const cut = Math.round(fit.crop * 100)
  const note = fit.how === "inside" ? `stands inside the ${face}, whole, with its ground round it` : cut ? `covers the ${face}, cropped by ${cut}% from the middle` : `covers the ${face} as it is`
  return { how: fit.how, face, target, rect, crop: fit.crop, stretch: 0, arc: 1, band: shape.band || [0, shape.size[1]], note }
}

// The tints of glass, and how a glass form looks for a product: the glass's colour, and what it
// holds as seen through it (its `liquid`, else the form's own `holds`, taken through the tint;
// frosted glass softens it). Both pictures read this (finish.js, product/wrap.js).
//   glassOf(product, shape) -> null, or { tint, frosted, glass: colour, seen: colour }
export const GLASS = { clear: "#e4efec", amber: "#6b4310", green: "#2f6a3c", blue: "#2a4d78", frosted: "#e8eeee" }
export function glassOf(product, shape) {
  if (!shape?.liquid) return null
  const finish = product.finish
  const spec = finish && typeof finish === "object" && !finish.kind ? finish.body : finish
  const { kind = spec, tint = "clear", frosted = false } = spec && typeof spec === "object" ? spec : {}
  if ((kind ?? "glass") !== "glass") return null
  const frost = frosted || tint === "frosted"
  const glass = GLASS[tint] || tint
  const holds = product.liquid || shape.holds || "#e9c75e"
  const seen = frost ? mixHex(holds, "#ffffff", 0.4) : tint === "clear" ? holds : timesHex(holds, mixHex("#ffffff", glass, 0.92))
  return { tint, frosted: frost, glass, seen }
}
const rgbOf = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
const hexOf = (rgb) => `#${rgb.map((value) => Math.round(Math.min(1, Math.max(0, value)) * 255).toString(16).padStart(2, "0")).join("")}`
const mixHex = (a, b, t) => hexOf(rgbOf(a).map((value, index) => value + (rgbOf(b)[index] - value) * t))
const timesHex = (a, b) => hexOf(rgbOf(a).map((value, index) => value * rgbOf(b)[index]))

// A box of the owner's own size: [width, height, depth] in mm. Its net is two widths and two
// depths across, its height and two depths up.
export function boxShape([w, h, d]) {
  return { ...SHAPES.box, size: [w, h, d], label: [2 * w + 2 * d, h + 2 * d] }
}

// The flaps a folding carton has besides its six panels, mm: the tuck that closes each end, the
// dust flaps under it, the glue flap that joins the sheet into a tube, and the board itself.
// They are plain board, outside the printed net.
export const boxFlaps = ([w, , d]) => ({ tuck: Math.min(18, d * 0.42), dust: Math.min(w / 2 - 3, d * 0.55, 30), glue: Math.min(13, d * 0.3), board: 0.5 })

// The radius of a profile at a height, read between its points (0 above or below it).
export function radiusAt(profile, y) {
  for (let index = 1; index < profile.length; index++) {
    const [r0, y0] = profile[index - 1]
    const [r1, y1] = profile[index]
    if ((y >= y0 && y <= y1) || (y <= y0 && y >= y1)) return y1 === y0 ? Math.max(r0, r1) : r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)
  }
  return 0
}

// The widest a profile is at a height: a can's base turns in under itself, so a height may
// cross the profile more than once.
export function widestAt(profile, y) {
  let widest = 0
  for (let index = 1; index < profile.length; index++) {
    const [r0, y0] = profile[index - 1]
    const [r1, y1] = profile[index]
    if ((y >= y0 && y <= y1) || (y <= y0 && y >= y1)) widest = Math.max(widest, y1 === y0 ? Math.max(r0, r1) : r0 + ((r1 - r0) * (y - y0)) / (y1 - y0))
  }
  return widest
}

// The names a product's `form` may take.
export const FORM_NAMES = [...Object.keys(SHAPES), "device"]
