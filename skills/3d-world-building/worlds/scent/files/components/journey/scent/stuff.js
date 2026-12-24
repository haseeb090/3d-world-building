// What the still life is made of: the cut face of a lime, a leaf with its ribs, wet stone, a bead of
// dew. The two patterns with fine drawing in them are baked once (FLESH, LEAF); the rest is worked
// out where it is seen. Each is put into the world's own material, so it stands in the same light,
// shade and reflections as everything else.
import { FLAT, SUNLIT } from "./water"
import { LOBES } from "./still.js"

const n = (value) => Number(value).toFixed(5)

const CELLS = /* glsl */ `
vec4 cells(vec2 p) {
  ivec2 c = ivec2(floor(p));
  vec2 f = fract(p), to = vec2(0.0);
  float one = 9.0, two = 9.0, own = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 there = c + ivec2(x, y);
    vec2 off = vec2(x, y) + 0.15 + 0.7 * vec2(dot1(there, 4096), dot1(there + 1000, 4096)) - f;
    float far = length(off);
    if (far < one) { two = one; one = far; to = off; own = dot1(there + 77, 4096); } else two = min(two, far);
  }
  return vec4(two - one, own, to);
}
`
// The parts of a lime are no two as wide: the wall each begins at, in turns.
const PARTS = [1, 0.72, 1.22, 0.9, 1.14, 0.66, 1.26, 0.96, 1.08, 0.8]
const WALLS = PARTS.map((_, index) => PARTS.slice(0, index).reduce((sum, wide) => sum + wide, 0) / PARTS.reduce((sum, wide) => sum + wide, 0))
// The cut face of a lime, to its rim: how it leans (red, green), how much of it is juice and not wall
// or pith (blue), and how freely light comes through it (alpha).
export const FLESH = /* glsl */ `
${FLAT}
const float WALL[${PARTS.length}] = float[${PARTS.length}](${WALLS.map(n).join(", ")});
float round2(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
// The walls are thin, and wander a little on their way out.
float wall(int i, float r) { float k = float(i % ${PARTS.length}); return WALL[i % ${PARTS.length}] + 0.011 * sin(r * 4.6 + k * 2.1) + 0.0035 * sin(r * 13.0 + k * 4.7); }
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p), turn = atan(p.y, p.x) / 6.2831853, x = 0.5, wide = 0.1;
  int part = 0;
  for (int i = 0; i < ${PARTS.length}; i++) {
    float from = wall(i, r), here = fract(wall(i + 1, r) - from), off = fract(turn - from);
    if (off < here) { part = i; wide = here; x = off / here; }
  }
  float across = wide * 6.2831853 * r, own = dot1(ivec2(part, 5), 64);
  float side = min(x, 1.0 - x) * across - 0.0065;
  float inside = min(round2(side, 0.880 + 0.018 * own - r, 0.12), r - 0.052 - 0.02 * own);
  float juice = smoothstep(0.0, 0.010, inside);
  // The sacs: long drops that hang from the outer wall and point at the middle, each lying a little
  // over the next. The one on top here: how far across it (-1 to 1), how far along, and its own number.
  vec2 q = vec2(r * 3.6 + own * 5.0, (x - 0.5) * wide * 10.0 * mix(1.7, 4.4, smoothstep(0.08, 0.95, r)) + float(part) * 17.0);
  float top = -1.0, high = 0.0;
  vec3 sac = vec3(0.0, 0.5, 0.5);
  ivec2 c = ivec2(floor(q));
  for (int i = -3; i <= 0; i++) for (int j = -1; j <= 1; j++) {
    ivec2 at = c + ivec2(i, j);
    float one = dot1(at, 4096), two = dot1(at + 1000, 4096), three = dot1(at + 2000, 4096);
    float along = (q.x - float(at.x) - one) / mix(1.7, 2.7, two);
    if (along <= 0.0 || along >= 1.0) continue;
    float half1 = mix(0.46, 0.74, three) * pow(along, 0.6) * sqrt(1.0 - pow(along, 7.0));
    float v = (q.y - float(at.y) - 0.5 - 0.5 * (two - 0.5) - 0.22 * sin(along * 3.0 + one * 6.0)) / half1;
    if (abs(v) >= 1.0) continue;
    float over = three * 0.8 + 0.5 * along + 0.4 * sqrt(1.0 - v * v);
    if (over > top) { top = over; high = sqrt(1.0 - v * v) * half1; sac = vec3(v, along, fract(one * 7.0 + three * 3.0)); }
  }
  float height = juice * (0.018 * smoothstep(0.0, 0.05, inside) + (top < 0.0 ? 0.0 : 0.036 * high));
  vec2 lean = vec2(dFdx(height), dFdy(height)) / vec2(dFdx(p.x), dFdy(p.y));
  // Clear in its middle, darker where its skin is seen edge on, with finer strands along it, and no two
  // as full of light.
  float skin = smoothstep(0.55, 1.0, abs(sac.x));
  float through = (0.42 + 0.30 * sac.z) * mix(1.12, 0.88, sac.y) * (1.0 - 0.34 * skin) + 0.05 * sin(sac.x * 8.0 + sac.z * 40.0) * sin(sac.y * 9.0 + sac.z * 20.0) + 0.16 * (1.0 - smoothstep(0.0, 0.55, abs(sac.x + 0.3))) * sac.z;
  if (top < 0.0) through = 0.40;
  outColor = vec4(clamp(lean * 0.5 + 0.5, 0.0, 1.0), juice, clamp(through, 0.0, 1.0));
}
`
// A fig leaf: how it leans (red, green), its ribs (blue), and its shade (alpha).
export const LEAF = /* glsl */ `
${FLAT}
${CELLS}
const vec3 LOBE[${LOBES.length}] = vec3[${LOBES.length}](${LOBES.map(([way, long]) => `vec3(${n(Math.sin(way))}, ${n(Math.cos(way))}, ${n(long)})`).join(", ")});
vec3 leaf(vec2 p) {
  // The rib of the lobe it is in, and how far along and off it.
  float along = 0.0, off = 9.0, rib = 0.0, best = 9.0, side = 0.0;
  for (int i = 0; i < ${LOBES.length}; i++) {
    float t = dot(p, LOBE[i].xy), across = p.x * LOBE[i].y - p.y * LOBE[i].x, d = abs(across);
    if (t < 0.0) continue;
    rib = max(rib, (1.0 - smoothstep(0.4, 1.0, d / (0.0135 * (1.0 - 0.75 * t / LOBE[i].z) + 0.0012))) * step(t, LOBE[i].z));
    float turn = d / max(t, 0.001);
    if (turn < best) { best = turn; along = t; off = d; side = across; }
  }
  // From it others run out by turns to either side, bending toward the tip, and between those a net.
  float hand = side > 0.0 ? 0.25 : 0.75;
  float run = (along - off * 0.62 - off * off * 0.9 + 0.006 * sin(off * 40.0 + hand * 9.0)) / 0.105 + hand, near = (0.5 - abs(fract(run) - 0.5)) * 0.105;
  float branch = (1.0 - smoothstep(0.3, 1.0, near / (0.0046 * (1.0 - smoothstep(0.03, 0.36, off)) + 0.0013))) * smoothstep(0.0, 0.012, off) * smoothstep(0.03, 0.09, along);
  vec4 net = cells(p * 30.0 + 0.4 * sin(p.yx * 21.0)), fine = cells(p * 90.0 + 7.0);
  float web = 1.0 - smoothstep(0.0, 0.10, net.x), thread = 1.0 - smoothstep(0.0, 0.14, fine.x);
  float veins = max(rib, max(branch * 0.85, max(web * 0.34, thread * 0.18)));
  // Between the ribs it swells.
  float height = 0.6 * (1.0 - max(rib, branch)) + 0.25 * sqrt(clamp(net.x * 1.4, 0.0, 1.0)) + 0.1 * sqrt(clamp(fine.x, 0.0, 1.0));
  return vec3(height, veins, 0.5 + 0.14 * (net.y - 0.5) + 0.16 * (fine.y - 0.5) + 0.22 * smoothstep(0.0, 0.05, near) - 0.12);
}
void main() {
  vec2 p = vec2(vUv.x * 2.0 - 1.0, (vUv.y - 0.35) * 2.0);
  float e = 0.0015;
  vec3 here = leaf(p);
  vec2 lean = vec2(leaf(p + vec2(e, 0.0)).x - leaf(p - vec2(e, 0.0)).x, leaf(p + vec2(0.0, e)).x - leaf(p - vec2(0.0, e)).x) / (2.0 * e) * 0.010;
  outColor = vec4(clamp(lean * 0.5 + 0.5, 0.0, 1.0), here.y, clamp(here.z, 0.0, 1.0));
}
`

// ---------------------------------------------------------------- put into the world's material
const HEAD = /* glsl */ `
varying vec4 vOwn;
varying vec3 vPlace;
uniform vec3 uSunLight;
// A bump drawn on a surface, by the pattern's own two ways across it.
vec3 tipped(vec3 face, vec3 at, vec2 uv, vec2 lean) {
  vec3 px = dFdx(at), py = dFdy(at);
  vec2 ux = dFdx(uv), uy = dFdy(uv);
  float turn = ux.x * uy.y - ux.y * uy.x;
  vec3 one = (px * uy.y - py * ux.y) * sign(turn), two = (py * ux.x - px * uy.x) * sign(turn);
  float most = max(dot(one, one), dot(two, two));
  return most > 0.0 ? normalize(face - (one * lean.x + two * lean.y) * inversesqrt(most)) : face;
}
`
export const STUFF = {
  lime: {
    head: `${HEAD}\nuniform sampler2D uFlesh;\nuniform sampler2D uSand;\nuniform sampler2D uGrain;\nuniform vec3 uSunTo;`,
    colour: /* glsl */ `
  vec4 limeCut = texture2D(uFlesh, vOwn.xy * 0.5 + 0.5);
  limeCut.xy = texture2D(uFlesh, vOwn.xy * 0.5 + 0.5, 0.8).xy;
  vec4 limePore = texture2D(uGrain, vOwn.xy * vec2(0.13, 0.117));
  float limeCloud = texture2D(uSand, vOwn.xy * vec2(0.031, 0.043)).a;
  float limeOut = length(vOwn.xy), limeFace = step(0.5, vOwn.w);
  // Two millimetres of white pith, and one of rind.
  float limePith = smoothstep(0.868, 0.892, limeOut) * (1.0 - limeCut.b), limeRind = smoothstep(0.950, 0.962, limeOut);
  vec3 limeFlesh = mix(vec3(0.40, 0.46, 0.26), vec3(0.085, 0.135, 0.018), limeCut.b);
  limeFlesh = mix(mix(limeFlesh, vec3(0.78, 0.82, 0.66), limePith), vec3(0.035, 0.105, 0.012), limeRind);
  vec3 limeSkin = mix(vec3(0.026, 0.100, 0.010), vec3(0.130, 0.265, 0.024), smoothstep(0.30, 0.80, limeCloud + 0.16 * sin(vOwn.y * 0.8 + 0.4)));
  limeSkin *= 0.55 + 0.45 * mix(limePore.a, 0.8, vOwn.z);
  limeSkin = mix(limeSkin, vec3(0.085, 0.150, 0.040), vOwn.z * vOwn.z * 0.8);
  diffuseColor.rgb = mix(limeSkin, limeFlesh, limeFace);
  // The sun is behind: the juice is full of it, and fullest toward the middle.
  vec3 limeJuice = mix(vec3(0.045, 0.100, 0.002), vec3(0.300, 0.430, 0.018), smoothstep(0.05, 0.66, limeCut.a));
  limeJuice = mix(limeJuice, vec3(0.74, 0.86, 0.26), smoothstep(0.50, 1.0, limeCut.a) * 0.8) * mix(1.7, 0.74, smoothstep(0.04, 0.88, limeOut));
  vec3 limeWall = mix(vec3(0.74, 0.82, 0.44), vec3(0.42, 0.50, 0.20), smoothstep(0.05, 0.8, limeOut));
  vec3 limeGlow = mix(limeWall, limeJuice, limeCut.b);
  limeGlow = mix(limeGlow, vec3(0.34, 0.38, 0.25) * mix(1.0, 0.45, smoothstep(0.895, 0.955, limeOut)), limePith) * (1.0 - limeRind) * limeFace * vOwn.z;
  `,
    rough: "roughnessFactor = mix(0.34, mix(0.55, 0.13, limeCut.b), limeFace);",
    normal: /* glsl */ `
  vec3 limePlain = normal;
  normal = tipped(normal, -vViewPosition, vOwn.xy, mix((limePore.xy * 2.0 - 1.0) * -0.34 * (1.0 - vOwn.z), (limeCut.xy * 2.0 - 1.0) * (1.0 - limePith), limeFace) * faceDirection);
  `,
    glow: "totalEmissiveRadiance += limeGlow * uSunLight * (0.44 + 0.50 * max(dot(-(vec4(limePlain, 0.0) * viewMatrix).xyz, uSunTo), 0.0));",
    // The cut is wet: two bright places in the sky, one to each side, light up whichever sacs lean their
    // way. Not in what the water gives back, where they would only be sparks.
    after: /* glsl */ `
  if (cameraPosition.y < 0.0) outgoingLight -= reflectedLight.directSpecular * limeFace;
  else {
    vec3 limeBack = reflect(normalize(vPlace - cameraPosition), normalize((vec4(normal, 0.0) * viewMatrix).xyz));
    float limeShine = max(dot(limeBack, vec3(-0.35, 0.80, 0.49)), dot(limeBack, vec3(0.75, 0.60, 0.28)));
    outgoingLight += uSunLight * vec3(0.95, 1.0, 0.94) * limeFace * (1.0 - limeRind) * (0.36 * smoothstep(0.925, 0.985, limeShine) + 0.035 * smoothstep(0.60, 0.96, limeShine));
  }
  `,
  },
  leaf: {
    head: `${HEAD}\nuniform sampler2D uLeaf;\nuniform vec3 uSunTo;`,
    colour: /* glsl */ `
  vec4 leafHere = texture2D(uLeaf, vOwn.xy);
  float leafRib = mix(leafHere.b, 1.0, vOwn.w);
  diffuseColor.rgb = mix(vec3(0.045, 0.135, 0.040) * (0.65 + 0.7 * leafHere.a), vec3(0.34, 0.46, 0.20), leafRib * 0.8);
  vec3 leafGlow = mix(vec3(0.085, 0.200, 0.018) * (0.25 + 1.5 * leafHere.a), vec3(0.24, 0.34, 0.085), smoothstep(0.25, 0.9, leafRib)) * vOwn.z;
  `,
    rough: "roughnessFactor = 0.46;",
    normal: /* glsl */ `
  vec3 leafPlain = normal;
  normal = tipped(normal, -vViewPosition, vOwn.xy, (leafHere.xy * 2.0 - 1.0) * faceDirection);
  `,
    glow: "totalEmissiveRadiance += leafGlow * uSunLight * 1.05 * smoothstep(-0.05, 0.9, dot(-(vec4(leafPlain, 0.0) * viewMatrix).xyz, uSunTo));",
  },
  stone: {
    head: `${HEAD}\nuniform sampler2D uGrain;\nuniform sampler2D uSand;\nuniform vec3 uSunTo;\n${SUNLIT}`,
    colour: /* glsl */ `
  // Speckled right through with finer stones, laid on from whichever side it faces.
  vec3 stoneSide = abs(normalize(vNormal * mat3(viewMatrix)));
  vec2 stoneOn = stoneSide.y > max(stoneSide.x, stoneSide.z) ? vPlace.xz : stoneSide.x > stoneSide.z ? vPlace.zy : vPlace.xy;
  vec4 stoneFine = textureGrad(uGrain, stoneOn * 1.9, dFdx(vPlace.xz + vPlace.y) * 1.9, dFdy(vPlace.xz + vPlace.y) * 1.9);
  vec4 stoneBroad = texture2D(uSand, vPlace.xz * 0.21 + vPlace.y * 0.13);
  vec4 stonePit = textureGrad(uGrain, stoneOn * 0.37, dFdx(vPlace.xz + vPlace.y) * 0.37, dFdy(vPlace.xz + vPlace.y) * 0.37);
  vec3 stoneBase = mix(vec3(0.030, 0.044, 0.042), vec3(0.56, 0.60, 0.53), vOwn.x * vOwn.x * vOwn.x) * (0.72 + 0.56 * stoneBroad.a);
  float stoneFleck = smoothstep(0.72, 0.9, stoneFine.b) - 0.7 * (1.0 - smoothstep(0.1, 0.24, stoneFine.b));
  stoneBase *= 1.0 + stoneFleck * vOwn.y * 0.9;
  // Here and there a pit, worn into it.
  float stoneHole = smoothstep(0.95, 0.99, stonePit.b) * stonePit.a * smoothstep(0.45, 0.6, stoneBroad.a) * vOwn.w;
  stoneBase *= 1.0 - 0.6 * stoneHole;
  stoneBase = mix(stoneBase, vec3(0.62, 0.65, 0.60), (1.0 - smoothstep(0.014, 0.036, abs(vOwn.z + 0.02 * (stoneFine.b - 0.5)))) * 0.85);
  // Wet to a little over the water, and darker there.
  float stoneBand = 1.0 - smoothstep(0.014, 0.034, vPlace.y - 0.034 * stoneBroad.a);
  float stoneWet = max(stoneBand, (1.0 - vOwn.w) * 0.5);
  diffuseColor.rgb = stoneBase * mix(1.0, 0.62, stoneWet) * mix(1.0, 0.55, stoneBand);
  `,
    rough: "roughnessFactor = mix(0.72, 0.14, stoneWet);",
    normal: "normal = tipped(normal, -vViewPosition, stoneOn, ((stoneFine.xy * 2.0 - 1.0) * 0.16 + (stonePit.xy * 2.0 - 1.0) * stoneHole * 0.5) * (1.0 - stoneWet * 0.8));",
    sun: "directLight.color *= mix(vec3(1.0), pastBottle(vPlace.xz - uSunTo.xz * ((vPlace.y - uDry) / uSunTo.y)), step(0.5, vOwn.w) * step(0.001, uDry));",
  },
}
// A bead of dew: it bends the light that comes in at one side onto the other, and gives back the sky.
export const DEW = {
  vertex: /* glsl */ `
varying vec3 vAt;
centroid varying vec3 vFace;
varying vec3 vUnder;
void main() {
  vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vAt = at.xyz;
  vFace = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  vUnder = instanceColor;
  gl_Position = projectionMatrix * viewMatrix * at;
}
`,
  fragment: /* glsl */ `
varying vec3 vAt;
centroid varying vec3 vFace;
varying vec3 vUnder;
uniform samplerCube uRound;
uniform vec3 uSunTo;
uniform vec3 uSunLight;
void main() {
  vec3 way = normalize(vAt - cameraPosition), face = normalize(vFace);
  face = normalize(face - way * max(dot(way, face) + 0.3, 0.0));
  float give = 0.03 + 0.97 * pow(1.0 - max(dot(-way, face), 0.0), 5.0);
  float far = max(dot(face, -normalize(vec3(uSunTo.x, -0.35, uSunTo.z))), 0.0);
  float edge = 1.0 - max(dot(-way, face), 0.0);
  vec3 sum = vUnder * (0.30 + 1.5 * far * far) * mix(1.15, 0.38, edge * edge) * uSunLight;
  sum = mix(sum, textureLod(uRound, reflect(way, face), 2.5).rgb * 0.8, min(give, 1.0));
  sum += uSunLight * pow(max(dot(reflect(way, face), uSunTo), 0.0), 120.0) * 3.0;
  gl_FragColor = vec4(sum, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,
}
