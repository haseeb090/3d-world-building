// The shapes a particle cloud takes (world/Particles.js), each made as `count` points: a word,
// a logo or picture, a photograph in its own depth, a model or a built thing, or a form worked
// out from numbers. Every shape comes back as { places: Float32Array(count * 4), colors:
// Uint8Array(count * 4) }: x, y, z in metres about the cloud's middle and the point's turn to go
// (0 to 1 along the cloud's sweep), and its colour as sRGB bytes.
//
// The points of every shape are put in the same order, a curve that fills the shape's own box
// (Morton order over x and y), so the nth point of a word and the nth point of a galaxy lie in
// the same part of each: in a change, what is at the left goes to the left, and the cloud moves
// as one thing and does not swap itself inside out.
//
// The forms and the ordering are plain JavaScript with no imports, so the tests run them in
// Node; words, pictures and models need a browser and are made in Particles.js.

// The same points every time, so two pictures of one moment can be compared.
export function seeded(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const TAU = Math.PI * 2
// Two numbers from 0 to 1 into a point on the unit sphere, evenly.
const onSphere = (u, v) => {
  const z = 2 * u - 1
  const r = Math.sqrt(1 - z * z)
  return [r * Math.cos(TAU * v), z, r * Math.sin(TAU * v)]
}

// Each form: (random, shape) => [x, y, z, share], share 0 to 1 saying where on the form the point
// is (its middle 0, its rim 1), which `colors: [middle, rim]` reads.
export const FORMS = {
  // A ball: its surface, or all through it with `fill`.
  sphere: (random, { radius = 3, fill = false }) => {
    const [x, y, z] = onSphere(random(), random())
    const r = radius * (fill ? Math.cbrt(random()) : 1 + (random() - 0.5) * 0.02)
    return [x * r, y * r, z * r, fill ? r / radius : (y + 1) / 2]
  },
  // A loose cloud, thicker in the middle: dust before it becomes anything.
  scatter: (random, { radius = 8 }) => {
    const [x, y, z] = onSphere(random(), random())
    const r = radius * Math.pow(random(), 0.55)
    return [x * r, y * r * 0.6, z * r, r / radius]
  },
  // A spiral galaxy seen from above its plane: arms that wind out from a bright middle.
  galaxy: (random, { radius = 6, arms = 3, twist = 2.4, thick = 0.25 }) => {
    const out = Math.pow(random(), 0.7)
    const arm = Math.floor(random() * arms)
    const spread = (random() - 0.5) * (0.6 + 1.4 * (1 - out)) * 0.9
    const angle = (arm / arms) * TAU + out * twist * TAU * 0.35 + spread
    const r = out * radius
    const lift = (random() + random() + random() - 1.5) * thick * (1 - 0.7 * out) * radius * 0.25
    return [Math.cos(angle) * r, lift, Math.sin(angle) * r, out]
  },
  // A ring standing upright, a doughnut seen from the front.
  torus: (random, { radius = 3, tube = 0.8 }) => {
    const a = random() * TAU
    const b = random() * TAU
    const r = radius + tube * Math.cos(b)
    return [Math.cos(a) * r, Math.sin(a) * r, tube * Math.sin(b), (Math.cos(b) + 1) / 2]
  },
  // A flat ring lying level, as round a planet.
  ring: (random, { radius = 4, width = 0.8, thick = 0.04 }) => {
    const a = random() * TAU
    const r = radius + (random() - 0.5) * width
    return [Math.cos(a) * r, (random() - 0.5) * thick, Math.sin(a) * r, (r - radius) / width + 0.5]
  },
  // Strands wound round an upright line, with rungs between them (two strands: a double helix).
  helix: (random, { radius = 1.2, height = 8, turns = 3, strands = 2 }) => {
    const along = random()
    const angle = along * turns * TAU
    if (strands > 1 && random() < 0.22) {
      // A rung across, at one of the turns' steps.
      const step = Math.round(along * turns * 10) / (turns * 10)
      const at = step * turns * TAU
      const t = random() * 2 - 1
      return [Math.cos(at) * radius * t, (step - 0.5) * height, Math.sin(at) * radius * t, 0.5]
    }
    const strand = Math.floor(random() * strands)
    const a = angle + (strand / strands) * TAU
    const wobble = (random() - 0.5) * radius * 0.12
    return [Math.cos(a) * (radius + wobble), (along - 0.5) * height, Math.sin(a) * (radius + wobble), strand / Math.max(1, strands - 1)]
  },
  // A sheet that rolls in waves, like a field of data.
  wave: (random, { width = 12, depth = 8, height = 0.8, waves = 2 }) => {
    const x = (random() - 0.5) * width
    const z = (random() - 0.5) * depth
    const y = height * Math.sin((x / width) * waves * TAU) * Math.cos((z / depth) * waves * Math.PI)
    return [x, y, z, (y / height + 1) / 2]
  },
  // The faces of a box.
  cube: (random, { size = 4 }) => {
    const face = Math.floor(random() * 6)
    const u = (random() - 0.5) * size
    const v = (random() - 0.5) * size
    const h = (face % 2 ? 1 : -1) * size * 0.5
    const axis = Math.floor(face / 2)
    const p = axis === 0 ? [h, u, v] : axis === 1 ? [u, h, v] : [u, v, h]
    return [...p, (p[1] / size) + 0.5]
  },
}

// An upright sheet of points in even rows and columns, as on a dot-matrix sign: made in order,
// not at random, so it reads as a grid.
function grid(count, { width = 10, height = 6 }) {
  const columns = Math.max(1, Math.round(Math.sqrt((count * width) / height)))
  const rows = Math.ceil(count / columns)
  const out = []
  for (let index = 0; index < count; index++) {
    const column = index % columns
    const row = Math.floor(index / columns)
    out.push([(column / Math.max(1, columns - 1) - 0.5) * width, (0.5 - row / Math.max(1, rows - 1)) * height, 0, row / Math.max(1, rows - 1)])
  }
  return out
}

// Spreads x and y of a number from 0 to 1023 into alternate bits: the Morton order.
const spread = (n) => {
  n &= 1023
  n = (n | (n << 8)) & 0x00ff00ff
  n = (n | (n << 4)) & 0x0f0f0f0f
  n = (n | (n << 2)) & 0x33333333
  return (n | (n << 1)) & 0x55555555
}

const hex = (color) => {
  const value = parseInt(String(color).replace("#", "").padEnd(6, "0").slice(0, 6), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

// A shape's points, given as [[x, y, z, share or null, r, g, b] ...] with colour bytes where the
// shape has its own colours (a picture, a photograph, a model's paint), put in the cloud's order
// and given their turn to go. `sweep` is the direction a change crosses the cloud.
// `round` (0 to 1) is how much each point is shaded as a ball in the bead look, kept in the
// colour's fourth byte so it changes with the shape.
export function finish(points, count, { color = "#e9e4d8", colors, at = [0, 0, 0], turn = 0, scale = 1, round = 1 } = {}, sweep = [1, 0, 0]) {
  const [ar, ag, ab] = hex(colors ? colors[0] : color)
  const [br, bg, bb] = colors ? hex(colors[1]) : [ar, ag, ab]
  const cos = Math.cos(turn)
  const sin = Math.sin(turn)
  const placed = points.map((p) => {
    const x = p[0] * scale
    const z = p[2] * scale
    return [x * cos + z * sin + at[0], p[1] * scale + at[1], -x * sin + z * cos + at[2], p[3], p[4], p[5], p[6]]
  })
  let low = [Infinity, Infinity, Infinity]
  let high = [-Infinity, -Infinity, -Infinity]
  for (const p of placed) for (let k = 0; k < 3; k++) (low[k] = Math.min(low[k], p[k])), (high[k] = Math.max(high[k], p[k]))
  const size = high.map((h, k) => Math.max(1e-6, h - low[k]))
  const key = (p) => spread(Math.round(((p[0] - low[0]) / size[0]) * 1023)) | (spread(Math.round(((p[1] - low[1]) / size[1]) * 1023)) << 1)
  placed.sort((a, b) => key(a) - key(b))
  const length = Math.hypot(...sweep) || 1
  const way = sweep.map((v) => v / length)
  const reach = [0, 1].map((end) => way.reduce((sum, w, k) => sum + w * ((w > 0) === Boolean(end) ? high[k] : low[k]), 0))
  const places = new Float32Array(count * 4)
  const bytes = new Uint8Array(count * 4)
  const shading = Math.round(Math.min(1, Math.max(0, round)) * 255)
  // Every other point in that order goes in the first half, so a machine that draws only the
  // first half still draws the whole shape, at half the points.
  const half = Math.ceil(count / 2)
  for (let index = 0; index < count; index++) {
    const p = placed[index % placed.length]
    const slot = (index % 2 ? half + (index - 1) / 2 : index / 2) * 4
    places.set([p[0], p[1], p[2], (way[0] * p[0] + way[1] * p[1] + way[2] * p[2] - reach[0]) / Math.max(1e-6, reach[1] - reach[0])], slot)
    const share = p[3] ?? 0
    bytes.set(p[4] !== undefined ? [p[4], p[5], p[6], shading] : [ar + (br - ar) * share, ag + (bg - ag) * share, ab + (bb - ab) * share, shading], slot)
  }
  return { places, colors: bytes }
}

// A form from FORMS, or the grid, as finished points.
export function formShape(shape, count, sweep, seed = 1) {
  const random = seeded(seed)
  const points = shape.form === "grid" ? grid(count, shape) : Array.from({ length: count }, () => {
    const make = FORMS[shape.form]
    if (!make) throw new Error(`no form called ${shape.form}: there are ${["grid", ...Object.keys(FORMS)].join(", ")}`)
    return make(random, shape)
  })
  return finish(points, count, shape, sweep)
}

// Points where a picture's pixels are kept, at random within them: `pixels` is RGBA bytes,
// `keep(r, g, b, a)` says which pixels belong to the shape. The picture is `width` metres
// across, centred, upright, with points spread `depth` metres front to back, or put out by a
// depth map (`near(x, y)`, 0 far to 1 near) to that depth.
export function pictureShape({ pixels, width: w, height: h }, count, shape, sweep, { keep, near, own = true, seed = 7 } = {}) {
  const random = seeded(seed)
  const kept = []
  for (let index = 0; index < w * h; index++) {
    const at = index * 4
    if (keep(pixels[at], pixels[at + 1], pixels[at + 2], pixels[at + 3])) kept.push(index)
  }
  if (!kept.length) throw new Error("the picture has no pixels to make points from")
  const across = shape.width ?? 8
  const metre = across / w
  const deep = shape.depth ?? 0.3
  const points = []
  for (let index = 0; index < count; index++) {
    const pixel = kept[Math.floor(random() * kept.length)]
    const px = (pixel % w) + random()
    const py = Math.floor(pixel / w) + random()
    const z = near ? (near(px / w, py / h) - 0.5) * deep : (random() - 0.5) * deep
    const at = pixel * 4
    points.push(own ? [(px - w / 2) * metre, (h / 2 - py) * metre, z, null, pixels[at], pixels[at + 1], pixels[at + 2]] : [(px - w / 2) * metre, (h / 2 - py) * metre, z, py / h])
  }
  return finish(points, count, shape, sweep)
}
