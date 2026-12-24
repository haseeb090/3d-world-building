// How a length of silk hangs, moves and takes the light: GLSL that Silks.js puts into its
// materials. Nothing is simulated. A length is a grid, and one function says where each point of
// it stands at a moment: how far it is drawn aside, its folds, and the draught that goes through
// it. The way each point faces is worked out from the same function.

export const HUNG = (most) => /* glsl */ `
  uniform float uSeconds;
  uniform vec4 uMove[${most}]; // how far aside at the rail, half way down and at the hem; how strongly it is lit
  attribute vec4 aHang; // its outer edge across the hall, how far down the hall, the way it hangs from there, the rail's height
  attribute vec4 aCut;  // metres of cloth, of rail when it is let go, of rail when it is drawn aside; how many folds
  attribute vec4 aSelf; // which it is, a number of its own, metres of drop, how much of the draught it feels

  vec3 silkAt(float s, float v) {
    vec4 move = uMove[int(aSelf.x + 0.5)];
    float seed = aSelf.y;
    float a = 1.0 - v;
    // The rail leads and the hem follows: a curve through the three.
    float aside = move.x * a * a + (4.0 * move.y - move.x - move.z) * a * v + move.z * v * v;
    float wide = mix(aCut.y, aCut.z, aside);
    float one = wide / aCut.w;
    float cloth = aCut.x / aCut.w;
    // The cloth is as long as it was, so the closer it is gathered the deeper its folds.
    float deep = 0.24 * sqrt(max(cloth * cloth - one * one, 0.0));
    // Gathered close, a fold is rounder than it is deep, and tucks in behind its own crown.
    float tight = smoothstep(0.25, 1.1, deep / one);
    // No two folds are alike: they are wider and narrower, and wander on the way down.
    float turns = aCut.w * (s + 0.04 * sin(6.2831853 * (1.31 * s + seed)) + 0.016 * sin(6.2831853 * (2.83 * s + 2.7 * seed)));
    float x = aHang.x + aHang.z * wide * s;
    float y = v * aSelf.z;
    float t = uSeconds;
    float angle = 6.2831853 * turns + v * (1.7 * sin(turns * 0.83 + 11.0 * seed) + mix(1.0, 0.4, tight) * sin(0.9 * x + 0.5 * y - 0.37 * t + 5.0 * seed));
    // And they lean, this way and that: some run together, some part.
    angle += smoothstep(0.0, 0.3, v) * (0.42 * sin(0.95 * y + 1.9 * turns + 8.0 * seed) + 0.12 * sin(2.3 * y - 1.1 * turns + 3.0 * seed));
    float lively = mix(0.72 + 0.62 * sin(turns * 1.27 + 17.0 * seed + 1.2 * v), 0.84 + 0.24 * sin(turns * 1.9 + 17.0 * seed), tight);
    float amp = deep * lively * (0.72 + 0.4 * smoothstep(0.0, 0.4, v));
    amp *= 1.0 - 0.4 * v * (0.5 + 0.5 * sin(0.5 * angle + 4.0 * seed));
    // The draught: slow waves across the hall, felt most at the hem, less by a gathered bundle.
    float gust = (0.012 + 0.3 * v * v) * mix(1.0, 0.42, tight) * aSelf.w;
    float sway = 0.52 * sin(0.7 * x + 0.36 * y - 0.5 * t + 3.0 * seed) + 0.32 * sin(1.9 * x - 0.62 * y - 0.83 * t + 7.0 * seed) + 0.16 * sin(3.4 * x + 1.1 * y - 1.21 * t);
    // The breath: the air fills a length from behind and lets it go again, each in its own time. It
    // stands out in a belly that goes down the cloth, its edges are drawn in, and its hem lifts.
    float turn = 0.56 * t + 6.2831853 * seed;
    float breath = 0.5 + 0.5 * sin(turn);
    float belly = aSelf.w * mix(1.0, 0.3, tight) * (0.16 + 0.84 * breath * breath * (3.0 - 2.0 * breath)) * (0.8 + 0.2 * sin(0.23 * t + 9.0 * seed));
    float arch = smoothstep(0.0, 0.25, v) * sin(2.6 * v + 0.35 * cos(turn));
    float middle = sin(3.1415927 * clamp(s, 0.0, 1.0));
    return vec3(
      aHang.x + aHang.z * (wide * s - one * 0.17 * tight * sin(2.0 * angle) - 0.62 * (s - 0.5) * belly * belly * sin(2.9 * v)) + gust * 0.55 * sin(0.55 * y - 0.45 * t + 6.0 * seed + s),
      aHang.w - y - 0.035 * a * a * a * a * a * a * a * a * (1.0 + sin(angle)) + 0.06 * v * v * belly * belly * (0.3 + 0.7 * middle),
      aHang.y + amp * (sin(angle) + (0.22 * a + 0.2 * v * sin(1.1 * y + 2.3 * turns + 4.0 * seed)) * sin(2.0 * angle + 5.0 * seed)) + gust * sway + 0.8 * belly * arch * (0.4 + 0.6 * middle)
    );
  }
`

// As film takes it: a colour lit hard goes full, a little lighter, and stops there. (Lit past what
// the picture holds, saffron would go to apricot in the engine's own curve, and ultramarine to violet.)
export const FILMED = /* glsl */ `
  vec3 filmed(vec3 light) {
    light /= 0.9;
    float most = max(light.r, max(light.g, light.b)) + 0.0001;
    return 0.9 * mix(light * (1.0 - exp(-most)) / most, 1.0 - exp(-light), 0.3);
  }
`

// Folds too small for the grid: a few to each great one, never two the same. They run down the cloth
// (`m` is metres across it and down it), come and go in patches, and go for good where they would be
// too small to draw.
export const CREASES = /* glsl */ `
  float creased(vec2 m, float seed) {
    float wide = fwidth(m.x);
    float warp = m.x + 0.07 * sin(1.3 * m.y + 1.3 * m.x + seed) + 0.035 * sin(2.9 * m.y - 2.8 * m.x + 2.0 * seed) + 0.09 * sin(2.3 * m.x + seed);
    float one = sin(19.0 * warp + 1.7 * sin(5.1 * warp + seed)) * smoothstep(-0.2, 1.0, sin(1.9 * m.x + 0.35 * m.y + seed)) * (1.0 - smoothstep(0.04, 0.11, wide));
    float two = sin(43.0 * warp + 2.3 * sin(7.7 * warp + seed)) * smoothstep(0.1, 1.0, sin(2.7 * m.x - 0.5 * m.y + 3.0 * seed)) * (1.0 - smoothstep(0.018, 0.05, wide));
    return 0.2 * one + 0.1 * two;
  }
`

// What both passes over the cloth need: the way it faces, with the fine folds and the threads too
// small for the grid, and how much silk the eye looks through.
export const CLOTH = /* glsl */ `
  ${CREASES}
  varying vec3 vAt;
  varying vec3 vFacing;
  varying vec3 vAcross;
  varying vec4 vCloth; // metres across, metres down, metres to the hem, how strongly it is lit
  varying vec3 vDense;
  varying vec3 vBody;
  varying vec3 vShine;
  varying vec4 vLamp;
  varying vec4 vSelf; // a number of its own, the way it hangs, how high the light that runs down it is, how dense it is

  // The slope of the fine folds, across the cloth.
  float fineFolds() {
    float x = vCloth.x;
    // The needle draws the cloth together a little along the stitches of the hem.
    float drawn = (vCloth.z - 0.044) / 0.03;
    float pucker = sin(x * 150.0 + 2.6 * sin(x * 41.0) + 1.9 * sin(x * 17.0)) * (0.5 + 0.5 * sin(x * 23.0 + 2.0 * sin(x * 9.0))) * exp(-drawn * drawn) * (1.0 - smoothstep(0.004, 0.014, fwidth(x)));
    return mix(1.0, 1.9, vSelf.w) * creased(vCloth.xy, vSelf.x * 17.0) + 0.09 * pucker;
  }

  vec3 clothFacing(vec3 toEye) {
    vec3 facing = normalize(vFacing);
    vec3 weft = normalize(vAcross - facing * dot(vAcross, facing));
    facing = normalize(facing + weft * fineFolds());
    return dot(facing, toEye) < 0.0 ? -facing : facing;
  }

  float chance(uint n) {
    n = (n ^ 61u) ^ (n >> 16);
    n *= 9u;
    n ^= n >> 4;
    n *= 0x27d4eb2du;
    n ^= n >> 15;
    return float(n >> 8) / 16777216.0;
  }

  // The threads, close to, woven as satin is: each thread down the cloth lies over four across and
  // under the fifth, one step on from its neighbour. They are gone before they are too thin to draw,
  // so nothing shimmers.
  const float THREAD = 0.0013;
  float threadsSeen() {
    vec2 wide = fwidth(vCloth.xy / THREAD);
    return 1.0 - smoothstep(0.26, 0.5, max(wide.x, wide.y));
  }
  // How far up on its thread a point lies: 1 along the middle of one, 0 between two, and a soft hollow
  // where one dips.
  float raised() {
    vec2 at = vCloth.xy / vec2(THREAD, THREAD * 1.3);
    float off = abs(fract(at.x) - 0.5) * 2.0;
    float dip = (abs(fract((at.y + 2.0 * floor(at.x)) / 5.0) - 0.5) - 0.5) * 5.0;
    return (1.0 - off * off) * (1.0 - 0.42 * exp(-1.6 * dip * dip));
  }
  float threads() {
    vec2 m = vCloth.xy;
    float much = 1.0 + threadsSeen() * 0.5 * (raised() - 0.6);
    return much;
  }
  // The stitches that hold the hem: short, and drawn into the cloth between one and the next.
  float stitch() {
    float across = fwidth(vCloth.x);
    float along = abs(fract(vCloth.x / 0.0052) - 0.5) * 2.0;
    float thick = 1.0 - smoothstep(0.0007, 0.0007 + 1.5 * fwidth(vCloth.z), abs(vCloth.z - 0.044));
    return thick * (1.0 - smoothstep(0.55, 0.55 + 2.0 * across / 0.0052, along)) * (1.0 - smoothstep(0.0011, 0.0026, across));
  }

  // Close to, the shine is on the crown of each thread, and no two take quite the same of it.
  float glisten() {
    return mix(1.0, 1.5 * raised() * (0.75 + 0.5 * chance(uint(vCloth.x / THREAD))), threadsSeen());
  }

  // Once where it faces the eye, many times over where it turns away; twice in the hem.
  float clothThick(float lean) {
    float fold = 1.0 + 0.9 * (1.0 - smoothstep(0.044, 0.046 + fwidth(vCloth.z), vCloth.z));
    return fold * threads() / (0.14 + 0.86 * lean);
  }
`
