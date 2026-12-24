// Slabs of glass, and boards of them: what each is made of, how big, and where it stands at any
// moment. Plain data and arithmetic, so the tests load it in Node. screens.js lays the app out with
// it, glass.js draws the slabs and prints.js the type on them.
//
// A board is one screen. Its slabs lie in layers, back to front, and never overlap within one: that
// is what lets a whole layer be drawn at once and be seen through by the next (glass.js). The layers
// draw apart along the way the board faces. A board that stands in front of another is drawn after all
// of it (`pass`).

export const PX = 290 // pixels of the app to a metre

// What a slab is made of: the colour of white light that has gone through it once, the colour that light
// has on the floor (where the room's own light pales it) and how much of it is gathered there, how
// frosted its back is, and how much white there is in the glass itself.
export const STUFF = {
  frame: { tint: "#eef7f8", cast: "#dcecf4", frost: 0, milk: 0 },
  pane: { tint: "#e6f4f8", cast: "#d2e5f0", frost: 1, milk: 0.3 },
  sheet: { tint: "#fafdfd", cast: "#f0f6f9", frost: 1, milk: 0.56 },
  well: { tint: "#a5d3f2", cast: "#c2def2", frost: 0.8, milk: 0.3 },
  opal: { tint: "#ffffff", cast: "#e8eef2", frost: 1, milk: 0.95 },
  cobalt: { tint: "#0c62ea", cast: "#0f7dff", gathers: 1.35, frost: 0, milk: 0 },
  tangerine: { tint: "#ff8a12", cast: "#ff9400", gathers: 1.35, frost: 0, milk: 0 },
  leaf: { tint: "#38a63b", cast: "#45ad49", gathers: 1.25, frost: 0, milk: 0 },
  lemon: { tint: "#ffd52a", cast: "#ffd914", gathers: 1.35, frost: 0, milk: 0 },
  sky: { tint: "#8fcdf6", cast: "#8fd4ff", frost: 0, milk: 0 },
}

// How thick each layer is, and how far forward its middle stands with the board drawn apart, in metres.
export const LAYERS = [
  { deep: 0.2, apart: -0.86 },
  { deep: 0.06, apart: -0.08 },
  { deep: 0.11, apart: 0.62 },
  { deep: 0.036, apart: 0.78 },
]
// How many times the glass is drawn over what is behind it: the backmost board layer by layer, and the
// two that may stand in front of it with their last layers together, for those hold only small things.
export const PASSES = LAYERS.length + 2 * 3
const AIR = 0.008 // between a slab and the one it lies on, with the board shut
const mix = (a, b, x) => a + (b - a) * x

// A board to lay slabs on. `add` takes a slab's place in the app's own pixels, from the board's top
// left corner, and what is drawn on its front (`art`, given a pen: prints.js) or, with `cut`, left clear
// in the frost of its back. `holes` go right through it: [x, y, radius], at most HOLES of them, and in
// one slab of all. A slab lies on the one that is under its middle, so those come first. `near` holds
// it back by that one when the layers draw apart (1: it goes as far as its layer does).
export const HOLES = 4
export function board(id, wide, high, front = 0) {
  const slabs = []
  const add = (layer, x, y, w, h, stuff, { r = 10, deep = LAYERS[layer].deep, bevel = Math.min(deep * 0.2, 0.018), near = 1, holes = [], ...rest } = {}) => {
    const at = [(x + w / 2 - wide / 2) / PX, (high / 2 - y - h / 2) / PX]
    const under = layer ? slabs.findLast((one) => one.layer === layer - 1 && at.every((n, axis) => Math.abs(n - one.at[axis]) < one.half[axis])) : null
    const shut = under ? under.z[0] + under.half[2] + AIR + deep / 2 : 0
    slabs.push({
      board: id, layer, stuff, under, at, px: [w, h],
      pass: front ? LAYERS.length + (front - 1) * 3 + Math.min(layer, 2) : layer,
      z: [shut, under ? mix(under.z[1] + shut - under.z[0], LAYERS[layer].apart, near) : LAYERS[layer].apart],
      half: [w / 2 / PX, h / 2 / PX, deep / 2],
      corner: Math.min(r, w / 2, h / 2) / PX,
      bevel,
      holes: holes.map(([hx, hy, hr]) => [(hx - w / 2) / PX, (h / 2 - hy) / PX, hr / PX]),
      ...rest,
    })
  }
  return { id, size: [wide / PX, high / PX], slabs, add }
}

export const REST = { at: [0, 0, 0], turn: 0, apart: 0 }
export const forward = (slab, apart) => mix(slab.z[0], slab.z[1], apart)
// How far it is from the back of a slab to the front of the one it lies on.
export const clear = (slab, apart) => (slab.under ? forward(slab, apart) - forward(slab.under, apart) - slab.half[2] - slab.under.half[2] : slab.gap ?? 2.5)

// Where a slab is with its board standing so: the rows of its matrix, written into `out` at `from`.
// `own` moves it from its place on the board, in the board's own directions.
export function placeSlab(slab, stand, own, out, from = 0) {
  const x = slab.at[0] + (own?.[0] ?? 0)
  const y = slab.at[1] + (own?.[1] ?? 0)
  const z = forward(slab, stand.apart) + (own?.[2] ?? 0)
  const [c, s] = [Math.cos(stand.turn), Math.sin(stand.turn)]
  // Turned in its own plane first (a dial's arc), then with its board about the vertical.
  const [rc, rs] = [Math.cos(slab.roll ?? 0), Math.sin(slab.roll ?? 0)]
  out[from] = c * rc
  out[from + 1] = -c * rs
  out[from + 2] = s
  out[from + 3] = stand.at[0] + c * x + s * z
  out[from + 4] = rs
  out[from + 5] = rc
  out[from + 6] = 0
  out[from + 7] = stand.at[1] + y
  out[from + 8] = -s * rc
  out[from + 9] = s * rs
  out[from + 10] = c
  out[from + 11] = stand.at[2] - s * x + c * z
  return out
}
