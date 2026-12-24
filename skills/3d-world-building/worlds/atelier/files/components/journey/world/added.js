// What the cloth, the form and the table share: the world's own material with something added to its
// shader, and a noise to add with.
export function added(own, uniforms, name, change) {
  const [compile, key] = [own.onBeforeCompile, own.customProgramCacheKey]
  own.onBeforeCompile = (shader, gl) => {
    compile.call(own, shader, gl)
    Object.assign(shader.uniforms, uniforms)
    change(shader)
  }
  own.customProgramCacheKey = () => `${key.call(own)}-${name}`
  return own
}

export const NOISE = /* glsl */ `
  float coatHash(vec2 cell) {
    uvec2 u = uvec2(ivec2(cell) + 65536);
    uint n = u.x * 1597334677u ^ u.y * 3812015801u;
    n = (n ^ (n >> 15u)) * 2246822519u;
    return float((n ^ (n >> 13u)) & 65535u) / 65535.0;
  }
  float coatNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(coatHash(i), coatHash(i + vec2(1, 0)), f.x), mix(coatHash(i + vec2(0, 1)), coatHash(i + vec2(1)), f.x), f.y);
  }
  // The same, and which way it slopes.
  vec3 coatRise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
    float a = coatHash(i), b = coatHash(i + vec2(1, 0)), c = coatHash(i + vec2(0, 1)), d = coatHash(i + vec2(1));
    return vec3(mix(mix(a, b, u.x), mix(c, d, u.x), u.y), du * vec2(mix(b - a, d - c, u.y), mix(c - a, d - b, u.x)));
  }
`
