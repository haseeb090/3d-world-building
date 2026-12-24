// The shore the bottle stands on: how deep the water is over the sand at a place, in metres. Said
// twice, for the world file and for the graphics card, and the two must say the same.
const smooth = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
export const bedAt = (x, z) => 0.17 + 0.17 * smooth(0.6, 7, z) + 1.7 * (1 - smooth(-24, -3, z))
export const BED = /* glsl */ `
float bedAt(vec2 at) { return 0.17 + 0.17 * smoothstep(0.6, 7.0, at.y) + 1.7 * (1.0 - smoothstep(-24.0, -3.0, at.y)); }
`
