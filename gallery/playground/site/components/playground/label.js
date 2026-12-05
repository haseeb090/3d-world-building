// The plain side of the playground: what a picture is against a form's label, how it is laid on
// the form, and the colour the stage takes from it. No browser and no three.js here, so the
// test (playground.test.mjs) loads it in Node.
import { SHAPES, fitLabel } from "../journey/world/shapes.js"

// The forms the playground offers, in plain words, from the kit's own measures.
export const FORMS = Object.entries(SHAPES).map(([id, shape]) => ({ id, name: id.charAt(0).toUpperCase() + id.slice(1), is: shape.is, label: shape.label }))

// The body's finish where the form has a choice, as a product's `finish` (world/finish.js).
// The first of each is what the form has of its own (the can's is the can example's).
const glass = (tints) => tints.map((tint) => ({ id: tint, name: tint === "clear" ? "Clear glass" : `${tint.charAt(0).toUpperCase() + tint.slice(1)} glass`, finish: { body: { kind: "glass", tint } } }))
const print = [
  { id: "matte", name: "Matte print", finish: { label: "matte" } },
  { id: "gloss", name: "Gloss print", finish: { label: "gloss" } },
]
const metal = (parts) => [
  { id: "aluminium", name: "Aluminium", finish: Object.fromEntries(parts.map((part) => [part, "aluminium"])) },
  { id: "graphite", name: "Graphite", finish: Object.fromEntries(parts.map((part) => [part, { kind: "aluminium", color: "#5d636a" }])) },
  { id: "brushed", name: "Brushed", finish: Object.fromEntries(parts.map((part) => [part, "brushed"])) },
]
export const FINISHES = {
  can: [
    { id: "gloss", name: "Gloss print on metal", finish: { body: "aluminium", lid: "aluminium", label: { kind: "gloss", metal: 0.25 } } },
    { id: "matte", name: "Matte print on metal", finish: { body: "aluminium", lid: "aluminium", label: { kind: "matte", metal: 0.25 } } },
    { id: "brushed", name: "Brushed metal", finish: { body: "brushed", lid: "brushed", label: { kind: "gloss", metal: 0.4 } } },
  ],
  bottle: glass(["clear", "amber", "green", "blue", "frosted"]),
  jar: glass(["clear", "amber", "frosted"]),
  tube: [print[1], print[0]],
  pouch: print,
  card: print,
  box: print,
  phone: metal(["body"]),
  tablet: metal(["body"]),
  laptop: metal(["base", "lid"]),
}

// Cold drops are worked out on turned forms only (world/finish.js coldPatch).
export const takesCold = (form) => SHAPES[form]?.kind === "turned"

// What a picture `size` [w, h] px is against the form's label, and how the kit lays it: the
// same sums and words as the kit's setup for --label (kits/product/setup.cjs), so the page and
// the command agree. A turned form's label lies as its own shape says (shapes.js fitLabel: all
// the way round, or a front label, never stretched); any other form's label is the whole
// picture over the whole face, so a picture of another shape is stretched, and this says by how much.
export function fitOf([width, height], form) {
  const shape = SHAPES[form]
  const [w, h] = shape.label
  const aspect = width / height
  const common = { want: [w, h], worth: [Math.round(w * 10), Math.round(h * 10)], own: Math.abs(Math.log(aspect / (w / h))) <= 0.015, aspect, wants: w / h }
  if (shape.kind === "turned") {
    const fit = fitLabel(shape, { aspect })
    const sharp = width / (fit.round * fit.arc)
    return { ...common, turned: true, note: fit.note, sharp: Number(sharp.toFixed(1)), soft: sharp < 8 }
  }
  const sharp = width / w
  return { ...common, turned: false, by: Math.round(Math.abs(aspect / (w / h) - 1) * 100), way: aspect > w / h ? "squeezed" : "stretched", sharp: Number(sharp.toFixed(1)), soft: sharp < 8 }
}

// How the picture is put on the product: the one place that decides it. The kit lays it itself
// (Products.js and wrap.js fit a turned form's label to the picture's own shape), so the
// picture goes as it is.
export const layLabel = (url) => ({ url })

// The colour that leads a picture: RGBA bytes in, [r, g, b] out (0 to 255), or null for a
// picture of greys. Hues are counted in 24 bins, each pixel weighted by how coloured it is;
// the fullest bin's average wins.
export function dominant(data) {
  const bins = Array.from({ length: 24 }, () => [0, 0, 0, 0])
  for (let at = 0; at < data.length; at += 4) {
    const [r, g, b, a] = [data[at], data[at + 1], data[at + 2], data[at + 3]]
    const high = Math.max(r, g, b)
    const low = Math.min(r, g, b)
    const chroma = (high - low) / 255
    if (a < 128 || chroma < 0.15 || high < 40) continue
    const bin = bins[Math.floor(hueOf(r, g, b) / 15) % 24]
    const weight = chroma * (a / 255)
    bin[0] += r * weight
    bin[1] += g * weight
    bin[2] += b * weight
    bin[3] += weight
  }
  const best = bins.reduce((top, bin) => (bin[3] > top[3] ? bin : top))
  return best[3] > 0 ? best.slice(0, 3).map((sum) => Math.round(sum / best[3])) : null
}

function hueOf(r, g, b) {
  const high = Math.max(r, g, b)
  const span = high - Math.min(r, g, b) || 1
  const hue = high === r ? (g - b) / span : high === g ? 2 + (b - r) / span : 4 + (r - g) / span
  return (hue * 60 + 360) % 360
}

// The stage's wash from a colour: the same hue, softened to a pale tint for the middle and a
// deeper one for the edges, as CSS colours. A picture of greys gives a cool grey.
export function washOf(rgb) {
  const [hue, chroma] = rgb ? [hueOf(...rgb), (Math.max(...rgb) - Math.min(...rgb)) / 255] : [205, 0.08]
  const saturation = Math.round(Math.min(72, 24 + chroma * 60))
  return { light: `hsl(${Math.round(hue)} ${saturation}% 87%)`, deep: `hsl(${Math.round(hue)} ${Math.round(saturation * 0.85)}% 68%)` }
}

// The command that makes a site of it, with the picture's own name where it is a plain one.
export function commandFor(form, name) {
  const file = name && /^[\w.-]+\.(png|jpe?g|webp|svg)$/i.test(name) ? name : "my-label.png"
  return `npx 3d-world-building new my-site --kind product --form ${form} --label ${file}`
}
