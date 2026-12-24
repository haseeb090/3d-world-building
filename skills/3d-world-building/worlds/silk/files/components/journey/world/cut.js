// The dress, as a cutter would list it: the form it stands on, a bodice pleated from one hip, a
// folded collar off the shoulders, a waistband, and the skirt. Everything but the skirt is a
// surface written as a function. The skirt was let fall over the same form once, as cloth, and
// how it came to rest is kept as numbers (drape.js); nothing is simulated in the page.
// Metres, standing on y = 0, its front toward +z. Plain JavaScript, so the tests load it in Node.

const TAU = Math.PI * 2
const WAIST = 1.14

// The form: height, half its width, half its depth, how far forward its middle stands.
const FORM = [[0.8, 0.172, 0.124, -0.006], [0.93, 0.178, 0.128, -0.012], [1.02, 0.154, 0.11, -0.006], [1.14, 0.115, 0.09, 0.004], [1.22, 0.125, 0.096, 0.008], [1.3, 0.142, 0.114, 0.02], [1.355, 0.149, 0.124, 0.027], [1.42, 0.152, 0.108, 0.014], [1.49, 0.16, 0.083, 0], [1.535, 0.132, 0.066, -0.008], [1.565, 0.078, 0.055, -0.012], [1.6, 0.054, 0.052, -0.012], [1.66, 0.052, 0.051, -0.01], [1.668, 0.046, 0.045, -0.01], [1.672, 0.0, 0.0, -0.01]]

const mix = (a, b, u) => a + (b - a) * u
const smooth = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

// Half width, half depth and middle at a height: a smooth line through the rows of FORM.
function formAt(y) {
  let i = 1
  while (i < FORM.length - 2 && y > FORM[i + 1][0]) i++
  if (y < FORM[1][0]) i = 0
  const [p0, p1, p2, p3] = [FORM[Math.max(0, i - 1)], FORM[i], FORM[i + 1], FORM[Math.min(FORM.length - 1, i + 2)]]
  const wide = p2[0] - p1[0]
  const u = Math.min(1, Math.max(0, (y - p1[0]) / wide))
  return [1, 2, 3].map((k) => {
    const m1 = p2[0] === p0[0] ? 0 : ((p2[k] - p0[k]) / (p2[0] - p0[0])) * wide
    const m2 = p3[0] === p1[0] ? 0 : ((p3[k] - p1[k]) / (p3[0] - p1[0])) * wide
    return (2 * u ** 3 - 3 * u * u + 1) * p1[k] + (u ** 3 - 2 * u * u + u) * m1 + (3 * u * u - 2 * u ** 3) * p2[k] + (u ** 3 - u * u) * m2
  })
}

// A point on the form, `off` metres out from it; `turn` 0 is the front, a quarter turn the right.
export function onForm(turn, y, off = 0) {
  const [a, b, c] = formAt(y)
  return [(a + off) * Math.sin(turn), y, (b + off) * Math.cos(turn) + c]
}

// A pleat laid flat: a slow rise and a quick fall, `at` counted in pleats.
const pleat = (at) => {
  const u = at - Math.floor(at)
  return u < 0.78 ? smooth(0, 0.78, u) : 1 - smooth(0.78, 1, u)
}

// Each of these gives a point and, fourth, how open to the light it is: less so down between two
// folds, and under the collar.

// The bodice: pleats that fan out from the left hip across the front, and a neckline that dips.
export const bodice = (s, v) => {
  const turn = s * TAU - Math.PI
  const front = Math.cos(turn)
  const top = 1.418 - 0.022 * smooth(0.55, 1, front) - 0.05 * smooth(-0.2, -1, front)
  const y = mix(WAIST - 0.012, top, v)
  const [u, w] = [turn * 0.14 + 0.16, y - 1.02]
  const fan = Math.atan2(w, u)
  const reach = Math.hypot(u, w)
  const bust = 0.013 * Math.exp(-(((y - 1.345) / 0.05) ** 2)) * (Math.exp(-(((turn - 0.55) / 0.36) ** 2)) + Math.exp(-(((turn + 0.55) / 0.36) ** 2)))
  const fold = pleat(fan / 0.072 + 0.3 * Math.sin(6 * reach))
  const under = 1 - 0.75 * smooth(0.075, 0.005, top - 0.045 - y)
  return [...onForm(turn, y, 0.006 + bust + 0.0055 * fold * smooth(0.04, 0.16, reach)), (0.35 + 0.65 * fold) * under]
}

// The collar: one wide band folded over and over, lying off the shoulders and dipping in front.
export const collar = (s, v) => {
  const turn = s * TAU - Math.PI
  const front = Math.cos(turn)
  const middle = 1.418 - 0.05 * smooth(0.2, 1, front) - 0.02 * smooth(0, -1, front) + 0.012 * Math.abs(Math.sin(turn)) + 0.006 * Math.sin(turn + 0.6)
  const tall = 0.062 + 0.012 * front + 0.008 * Math.sin(2 * turn + 1)
  // From its upper edge, laid on the chest, out over the shoulder and in again under itself.
  const round = mix(-0.32, Math.PI * 0.93, v)
  const y = middle + tall * Math.cos(round)
  const [a, b, c] = formAt(Math.min(y, 1.475))
  const folds = 4.1 * v + 0.85 * Math.sin(turn + 0.8) + 0.22 * Math.sin(3 * turn + 2)
  const fold = pleat(folds)
  const off = 0.004 + (0.03 + 0.012 * Math.abs(Math.sin(turn))) * Math.sin(Math.max(round, 0)) ** 0.8 + 0.0085 * (fold - 0.4) * smooth(0, 0.12, v) * (1 - smooth(0.9, 1, v))
  return [(a + off) * Math.sin(turn), y, (b + off) * front + c, (0.3 + 0.7 * fold) * (1 - 0.6 * smooth(0.7, 1, v))]
}

// The waistband: three narrow folds drawn round, over the seam.
export const band = (s, v) => {
  const turn = s * TAU - Math.PI
  const y = WAIST + 0.034 - 0.066 * v + 0.006 * Math.sin(turn + 2.2)
  const fold = Math.sin(TAU * (3 * v + 0.12 * Math.sin(turn * 2 + 1)))
  return [...onForm(turn, y, 0.007 + 0.0075 * Math.sin(Math.PI * Math.min(1, v * 1.02)) ** 0.5 + 0.004 * fold), 0.65 + 0.35 * fold]
}

// A drape, read back: a grid of points, and how open to the light each one is.
export function unpack({ columns, rows, step, points, shade }) {
  const bytes = Uint8Array.from(atob(points), (letter) => letter.charCodeAt(0))
  const at = new Float32Array((rows + 1) * columns * 3)
  let read = 0
  const next = () => {
    let value = 0
    for (let shift = 0; ; shift += 7) {
      const byte = bytes[read++]
      value |= (byte & 127) << shift
      if (byte < 128) return value & 1 ? -((value + 1) >> 1) : value >> 1
    }
  }
  const whole = new Int32Array(at.length)
  const of = (r, c, k) => (r < 0 || c < 0 ? 0 : whole[(r * columns + c) * 3 + k])
  for (let r = 0; r <= rows; r++) for (let c = 0; c < columns; c++) for (let k = 0; k < 3; k++) {
    // Each number was kept as how far it lies from what its neighbours lead one to expect.
    const guess = r && c ? of(r - 1, c, k) + of(r, c - 1, k) - of(r - 1, c - 1, k) : of(r - 1, c, k) + of(r, c - 1, k)
    const i = (r * columns + c) * 3 + k
    whole[i] = next() + guess
    at[i] = whole[i] * step
  }
  return { columns, rows, at, shade: Uint8Array.from(atob(shade), (letter) => letter.charCodeAt(0)) }
}
