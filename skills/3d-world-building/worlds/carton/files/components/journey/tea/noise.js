// Smooth noise for the shaders of the tea table. Whole-number hashing, so every graphics card draws
// the same stone and the same cloth.
export const NOISE = /* glsl */ `
  uint teaHash(ivec2 p) {
    uvec2 q = uvec2(p) * 1664525u + 1013904223u;
    q.x += q.y * 1664525u; q.y += q.x * 1664525u;
    q ^= q >> 16u;
    q.x += q.y * 1664525u; q.y += q.x * 1664525u;
    q ^= q >> 16u;
    return q.x;
  }
  float teaCell(ivec2 p) { return float(teaHash(p) >> 8) / 16777215.0; }
  // From -1 to 1.
  float teaNoise(vec2 p) {
    ivec2 i = ivec2(floor(p));
    vec2 f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(teaCell(i), teaCell(i + ivec2(1, 0)), f.x), mix(teaCell(i + ivec2(0, 1)), teaCell(i + ivec2(1, 1)), f.x), f.y) * 2.0 - 1.0;
  }
  float teaRough(vec2 p, int octaves) {
    float sum = 0.0, share = 0.5;
    for (int i = 0; i < octaves; i++) {
      sum += share * teaNoise(p);
      p = mat2(1.624, 1.218, -1.218, 1.624) * p + 17.3;
      share *= 0.5;
    }
    return sum;
  }
`
