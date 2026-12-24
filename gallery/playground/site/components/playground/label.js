// The plain side of the playground: what a picture is against a form's label, how it is laid on
// the form, and the colour that leads it. No browser and no three.js here, so the test
// (playground.test.mjs) loads it in Node.
import { SHAPES, facesOf, fitLabel } from "../journey/world/shapes.js"
import { hueOf, toHex } from "./set.js"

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
    { id: "gloss", name: "Gloss print on metal", finish: { body: "aluminium", lid: "aluminium", label: { kind: "gloss", metal: 0.1 } } },
    { id: "matte", name: "Matte print on metal", finish: { body: "aluminium", lid: "aluminium", label: { kind: "matte", metal: 0.1 } } },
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

// What a picture `size` [w, h] px is against the form's label, and how the kit lays it: the same
// sums and words as the kit's own (world/shapes.js fitLabel), so the page, the product beside it
// and a site made by the command agree. Nothing is ever stretched. `rect` is where the picture
// lies on the label's outline, in its fractions from the bottom left.
export function fitOf([width, height], form) {
  const shape = SHAPES[form]
  const [w, h] = shape.label
  const aspect = width / height
  const turned = shape.kind === "turned"
  const fit = fitLabel(shape, { aspect })
  const laid = turned ? [(fit.round * fit.arc) / w, (fit.band[1] - fit.band[0]) / h] : null
  const rect = turned ? [0.5 - laid[0] / 2, 0.5 - laid[1] / 2, 0.5 + laid[0] / 2, 0.5 + laid[1] / 2] : fit.rect
  const sharp = width / (w * (rect[2] - rect[0]))
  const own = turned ? Math.abs(Math.log(aspect / (w / h))) <= 0.015 : fit.how === "cover" && fit.face === facesOf(shape)[0][0]
  return { turned, arc: fit.arc, note: fit.note, rect, own, aspect, wants: w / h, want: [w, h], sharp: Number(sharp.toFixed(1)), soft: sharp < 8 }
}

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

// What colour most of one row of a picture is (the middle value of each channel, so that a few flecks
// change nothing), or null where it is clear: what the plain parts of a pack beside it are made in.
export function rowColour(data, width, row) {
  const seen = []
  for (let at = row * width * 4; at < (row + 1) * width * 4; at += 4) if (data[at + 3] > 250) seen.push(at)
  if (seen.length < width / 2) return null
  return toHex([0, 1, 2].map((channel) => seen.map((at) => data[at + channel]).sort((a, b) => a - b)[seen.length >> 1]))
}

// What clear glass holds, by the hue of its label (up to so many degrees): cherry, apricot, the kit's
// own gold, pressed apple, water, berries. Under coloured glass the kit's own lets the glass show, and
// blue and frosted glass are at their best with water.
const HOLDS = [[18, "#8f1519"], [38, "#d9822b"], [70], [170, "#c3c866"], [262, "#e6eeea"], [345, "#4c1038"], [360, "#8f1519"]]
const WATER = "#e6eeea"

// The rest of the pack made to go with its label (world/Products.js words): what a glass holds, the
// ground round a picture on a flat form, a tube's bare ends, a pouch's gusset and a card's edge.
export function dressOf(form, { finish }, { colour, top, foot }) {
  if (SHAPES[form].liquid) {
    const { tint } = finish.body
    const holds = colour && HOLDS.find(([to]) => hueOf(...colour) <= to)[1]
    const liquid = tint === "blue" || tint === "frosted" ? WATER : tint === "clear" && !(form === "jar" && holds === WATER) ? holds : undefined
    return { finish, ...(liquid && { liquid }) }
  }
  if (!top || SHAPES[form].kind === "turned") return { finish }
  const own = { kind: finish.label, color: top }
  const bare = { tube: { body: own, seal: own }, pouch: { body: { ...own, color: foot || top } }, card: { body: { ...own, kind: "card" } } }[form]
  return { finish: { ...finish, ...bare }, ground: top }
}

// The command that makes a site of it, with the picture's own name where it is a plain one.
export function commandFor(form, name) {
  const file = name && /^[\w.-]+\.(png|jpe?g|webp|svg)$/i.test(name) ? name : "my-label.png"
  return `npx 3d-world-building new my-site --kind product --form ${form} --label ${file}`
}
