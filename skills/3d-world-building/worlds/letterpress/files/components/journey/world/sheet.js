// A sheet of paper that is lifted by a corner, or laid down again. Paper bends one way at a time
// and does not stretch, so all of it is one curve: flat as far as the line it is lifted to, a
// curl there, and nearly straight beyond. Every point keeps its distance along the sheet.
//
// Plain JavaScript with no imports: the test (sheet.test.mjs) lays the sheet out in Node.
//
// A pose:
//   lift    metres of the sheet, from the corner that goes first, that have come away
//   aim     which way it is lifted: 0 straight up from the near edge, more toward its right corner
//   bend    how far it is turned back past the curl (radians; a quarter turn stands it up)
//   round   metres: the curl's radius
//   bow     how much the lifted part goes on curving, in radians a metre
export const FLAT = { lift: 0, aim: 0, bend: 1.7, round: 0.4, bow: 0 }

const STEPS = 260

// The curve itself: at each step along it, how far on, how high and at what slope it is.
export function curve({ bend, round, bow }, long, out) {
  const step = long / STEPS
  const curl = bend * round
  let [slope, on, up] = [0, 0, 0]
  out[0] = out[1] = out[2] = 0
  for (let index = 1; index <= STEPS; index++) {
    const s = (index - 0.5) * step
    // Paper is stiff: it comes into the curl and leaves it gently (this eases to a mean of 1).
    const x = Math.min(1, s / (curl * 1.6))
    const ease = x < 1 ? (15 / 8) * (1 - (2 * x - 1) ** 2) ** 2 : 0
    const half = ((ease * bend) / (curl * 1.6) + (x < 1 ? 0 : bow)) * step * 0.5
    slope += half
    on += Math.cos(slope) * step
    up += Math.sin(slope) * step
    slope += half
    out[index * 3] = on
    out[index * 3 + 1] = up
    out[index * 3 + 2] = slope
  }
  return out
}

// A sheet `wide` by `high` by `thick`: its printed face and its back. It thins to nothing at the
// edge, as handmade paper does, so there is no rim to close (Press.js tears the last of it).
export function createSheet({ wide, high, thick, across = 72, along = 96 }) {
  const row = across + 1
  const points = row * (along + 1)
  const count = points * 2
  const flat = new Float32Array(points * 2) // where each point lies when all is flat
  const thin = new Float32Array(points)
  // Where a point is on the sheet, and which side it is on: 1 the printed face, -1 the back.
  const print = new Float32Array(count * 3)
  for (let at = 0; at < points; at++) {
    const [i, j] = [at % row, Math.floor(at / row)]
    const [x, y] = [(i / across - 0.5) * wide, (j / along - 0.5) * high]
    flat.set([x, y], at * 2)
    thin[at] = i && j && i < across && j < along ? 1 : 0.06
    print.set([x, y, 1], at * 3)
    print.set([x, y, -1], (points + at) * 3)
  }
  const index = []
  for (let j = 0; j < along; j++) {
    for (let i = 0; i < across; i++) {
      const [a, b, c, d] = [j * row + i, j * row + i + 1, (j + 1) * row + i, (j + 1) * row + i + 1]
      index.push(a, b, c, b, d, c) // the face looks down when it lies on the type
      index.push(points + a, points + c, points + b, points + b, points + c, points + d)
    }
  }
  const position = new Float32Array(count * 3)
  const normal = new Float32Array(count * 3)
  const table = new Float32Array((STEPS + 1) * 3)
  const corner = (dx, dz) => (Math.abs(dx) * wide + Math.abs(dz) * high) / 2
  return {
    position, normal, print, index, count, points,
    // The sheet in a pose. It lies on y = 0 with its middle at the origin and its near edge at +z.
    set(pose = FLAT) {
      const { lift, aim } = pose
      const [dx, dz] = [Math.sin(aim), Math.cos(aim)]
      const from = corner(dx, dz) + 0.02 - lift // the line it has come away as far as
      const long = Math.max(0.01, corner(dx, dz) * 2 + 0.04)
      const reach = Math.max(long, lift)
      curve(pose, reach, table)
      for (let at = 0; at < points; at++) {
        const [x, z] = [flat[at * 2], flat[at * 2 + 1]]
        const past = x * dx + z * dz - from
        let [on, up, slope] = [past, 0, 0]
        if (past > 0) {
          const place = Math.min(STEPS - 0.0001, (past / reach) * STEPS)
          const [k, part] = [Math.floor(place), place % 1]
          on = table[k * 3] + (table[k * 3 + 3] - table[k * 3]) * part
          up = table[k * 3 + 1] + (table[k * 3 + 4] - table[k * 3 + 1]) * part
          slope = table[k * 3 + 2] + (table[k * 3 + 5] - table[k * 3 + 2]) * part
        }
        const move = on - past
        // Up from the back of the sheet, as it lies.
        const [nx, ny, nz] = [-Math.sin(slope) * dx, Math.cos(slope), -Math.sin(slope) * dz]
        const [px, py, pz] = [x + dx * move, up, z + dz * move]
        const half = (thick * thin[at]) / 2
        const [face, back] = [at * 3, (points + at) * 3]
        position[face] = px - nx * half
        position[face + 1] = py - ny * half + thick / 2
        position[face + 2] = pz - nz * half
        normal[face] = -nx
        normal[face + 1] = -ny
        normal[face + 2] = -nz
        position[back] = px + nx * half
        position[back + 1] = py + ny * half + thick / 2
        position[back + 2] = pz + nz * half
        normal[back] = nx
        normal[back + 1] = ny
        normal[back + 2] = nz
      }
    },
  }
}
