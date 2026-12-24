// The glass and the haze, as the graphics card is told them.

// What is round everything: petrol green haze with a pool of light a long way off in it, gone to
// black above and below. Strands far off fade into exactly this, so that nothing ends at a line.
const AIR = /* glsl */ `
  uniform vec3 uPool;
  uniform vec3 uAhead;
  vec3 air(vec3 way) {
    float toward = max(dot(way, uPool), 0.0);
    float level = exp(-abs(way.y - 0.06) * 3.4);
    vec3 c = vec3(0.0008, 0.0034, 0.0032);
    c += vec3(0.0036, 0.021, 0.019) * level * (0.1 + 0.9 * pow(toward, 8.0));
    c += vec3(0.042, 0.15, 0.118) * pow(toward, 48.0);
    c += vec3(0.16, 0.3, 0.2) * pow(toward, 420.0);
    return c * smoothstep(-0.7, 0.04, way.y);
  }
  // The same with the light that comes between the trunks, in broad soft shafts.
  vec3 shafts(vec3 way) {
    vec3 right = normalize(vec3(-uPool.z, 0.0, uPool.x));
    float a = atan(dot(way, cross(right, uPool)), dot(way, right));
    float toward = max(dot(way, uPool), 0.0);
    float shaft = 0.5 + 0.3 * sin(a * 7.0 + 0.9) + 0.2 * sin(a * 17.0 + 4.1);
    return air(way) * mix(1.0, 0.42 + 1.16 * shaft, (1.0 - smoothstep(0.96, 0.999, toward)) * smoothstep(0.35, 0.9, toward));
  }
  // How much of the haze lies between the eye and a point: even, thicker low down, and at the foot
  // of the trunks so thick that nothing is seen of what they stand on.
  float haze(vec3 from, vec3 at, float far) {
    const float HIGH = 0.5;
    float rise = at.y - from.y;
    float low = abs(rise) < 0.02 ? exp(-from.y / HIGH) : HIGH * (exp(-from.y / HIGH) - exp(-at.y / HIGH)) / rise;
    return 1.0 - exp(-far * (0.034 + 0.42 * max(low, 0.0))) * smoothstep(-0.45, 0.45, at.y);
  }
`

export const SKY_VERTEX = /* glsl */ `
  varying vec3 vWay;
  void main() {
    vWay = position;
    vec4 clip = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
    gl_Position = clip.xyww;
  }
`
export const SKY_FRAGMENT = /* glsl */ `
  varying vec3 vWay;
  ${AIR}
  void main() {
    gl_FragColor = vec4(shafts(normalize(vWay)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// A strand is a ribbon that faces the eye, as wide as the rod it stands for. One thinner than a
// pixel is drawn a pixel wide and as faint as it is thin, or it would break up and crawl.
export const STRAND_VERTEX = /* glsl */ `
  attribute vec4 aWay;
  attribute vec4 aOut;
  attribute vec4 aLine;
  uniform float uPixel;
  varying vec3 vAt;
  varying vec3 vWay;
  varying vec4 vOut;
  varying vec3 vLine;
  centroid varying vec3 vAcross;
  void main() {
    vec3 at = position;
    vec3 to = cameraPosition - at;
    float depth = max(-(viewMatrix * vec4(at, 1.0)).z, 0.01);
    float pixel = uPixel * depth;
    float wide = max(aLine.y, pixel * 0.7);
    vec3 side = normalize(cross(aWay.xyz, to));
    vAt = at;
    vWay = aWay.xyz;
    vOut = aOut;
    vLine = vec3(aLine.x, aLine.z, aLine.w);
    vAcross = vec3(aWay.w, aLine.y / wide, wide / pixel);
    gl_Position = projectionMatrix * viewMatrix * vec4(at + side * sign(aWay.w) * wide, 1.0);
  }
`

// Light of its own, coloured by how strong it is: an ember, then gold, then nearly white. (Amber
// that is far brighter than the screen would be drawn as peach.)
const LIGHT = /* glsl */ `
  vec3 glow(float much) {
    return much * mix(mix(vec3(1.0, 0.45, 0.06), vec3(1.0, 0.76, 0.27), smoothstep(0.3, 2.6, much)), vec3(1.0, 0.94, 0.72), smoothstep(2.0, 8.0, much));
  }
`

const TAPS = 4
export const STRAND_FRAGMENT = /* glsl */ `
  uniform float uSeconds;
  uniform float uRun;
  uniform float uHub;
  uniform vec4 uHead;
  uniform vec4 uHeart;
  varying vec3 vAt;
  varying vec3 vWay;
  varying vec4 vOut;
  varying vec3 vLine;
  centroid varying vec3 vAcross;
  ${AIR}
  ${LIGHT}
  // What a rod sees round it: the haze, and a tall narrow light to each side of the eye.
  vec3 surround(vec3 way) {
    float along = dot(way, uAhead);
    float side = uAhead.x * way.z - uAhead.z * way.x;
    float tall = 0.3 + 0.7 * smoothstep(-0.6, 0.5, way.y);
    float left = exp(-pow((along - 0.06) / 0.14, 2.0)) * smoothstep(0.1, 0.7, -side);
    float right = exp(-pow((along + 0.1) / 0.13, 2.0)) * smoothstep(0.1, 0.7, side);
    return air(way) * 1.6 + (vec3(0.66, 1.0, 0.88) * 2.5 * left + vec3(1.0, 0.7, 0.34) * 1.2 * right) * tall;
  }
  // Light that crosses the bundle on its way is stained: the deeper, the greener.
  vec3 stain(vec3 way) {
    vec3 place = vOut.xyz;
    float along = dot(place, way);
    float through = -along + sqrt(max(along * along + 1.0 - min(dot(place, place), 1.0), 0.0));
    return exp(-through * vOut.w * vec3(5.4, 1.5, 1.9));
  }
  vec3 rod(float x, vec3 run, vec3 side, vec3 face, vec3 eye) {
    float h = sqrt(max(1.0 - x * x, 0.0));
    vec3 normal = side * x + face * h;
    float bent = 2.0 * (asin(x) - asin(x * 0.667));
    float along = -dot(eye, run);
    float len = sqrt(max(1.0 - along * along, 0.0));
    vec3 out1 = run * along - len * (face * cos(bent) + side * sin(bent));
    float glance = 0.04 + 0.96 * pow(1.0 - h * len, 4.0);
    return surround(out1) * stain(out1) * (1.0 - glance) + surround(reflect(-eye, normal)) * glance;
  }
  const vec3 KEY = vec3(-0.62, 0.5, -0.605);
  void slicing(float x, vec3 run, vec3 side, vec3 face, vec3 eye, float own, vec3 caught, vec3 lean, vec3 key, inout vec3 c) {
    float rim = smoothstep(0.4, 0.98, abs(x));
    c += rod(x, run, side, face, eye);
    c += glow(own * (1.9 * exp(-x * x * 26.0) + 0.05 + 0.3 * rim));
    vec3 line = 0.1 + 1.7 * exp(-pow((vec3(x) + lean) / 0.22, vec3(2.0)));
    c += vec3(1.0, 0.8, 0.42) * caught.x * line.x + vec3(1.0, 0.62, 0.18) * caught.y * line.y + key * caught.z * line.z;
  }
  void main() {
    vec3 run = normalize(vWay);
    vec3 to = cameraPosition - vAt;
    float far = length(to);
    vec3 eye = to / far;
    vec3 side = normalize(cross(run, eye));
    vec3 face = cross(side, run);

    // A lamp near by is caught in a line along the rod, brightest where the rod turns it to the
    // eye: the message, the heart of the hub, and one cool light a long way behind on the left.
    float b = dot(run, eye);
    vec3 head = uHead.xyz - vAt;
    vec3 heart = uHeart.xyz - vAt;
    float head2 = dot(head, head);
    float heart2 = dot(heart, heart);
    head /= sqrt(max(head2, 0.0001));
    heart /= sqrt(max(heart2, 0.0001));
    vec3 a = vec3(dot(run, head), dot(run, heart), dot(run, KEY));
    vec3 glint = pow(max(sqrt(1.0 - min(a * a, 1.0)) * sqrt(1.0 - min(b * b, 1.0)) - a * b, 0.0), vec3(9.0, 9.0, 34.0));
    vec3 caught = vec3(uHead.w * 0.8 / (head2 + 0.1), uHeart.w * 1.3 / (heart2 + 0.1), 0.85) * (vec3(0.06, 0.06, 0.0) + vec3(0.94, 0.94, 1.0) * glint);
    vec3 lean = vec3(dot(side, head), dot(side, heart), dot(side, KEY)) * 0.75;
    vec3 key = vec3(0.62, 1.0, 0.86) * stain(KEY);

    // The message, and what it leaves behind it. It runs in the middle of the rod and is caught
    // again at its edges, with clear glass between.
    float behind = uRun - vLine.x - vLine.y * 0.9;
    float past = smoothstep(-0.22, 0.04, behind);
    behind = max(behind, 0.0);
    float own = 14.0 * exp(-behind * 6.0) + 1.3 * exp(-behind * 1.1) + 0.12;
    // Once it is in, all that joins the hub is lit.
    own += 1.5 * uHeart.w * exp(-abs(vLine.x - uHub) * 0.3);
    own *= past * vLine.z;
    // Other light, other errands: long and slow, in one strand of a dozen.
    float errand = fract(vLine.x * 0.12 - uSeconds * 0.03 * (0.6 + vLine.y) + vLine.y * 53.0);
    own += 0.7 * step(0.91, fract(vLine.y * 71.0)) * exp(-pow((errand - 0.5) * 9.0, 2.0)) * (1.0 - step(0.001, vLine.z));

    // A pixel takes in a slice of the rod, and is the sum of what is in that slice: worked out at
    // one point instead, the fine lines in the glass break up into dots.
    float slice = 0.5 / vAcross.z;
    float from = clamp(vAcross.x - slice, -0.99, 0.95);
    float wide = (clamp(vAcross.x + slice, -0.95, 0.99) - from) / ${TAPS}.0;
    vec3 c = vec3(0.0);
    ${Array.from({ length: TAPS }, (_, tap) => `slicing(from + wide * ${(tap + 0.5).toFixed(1)}, run, side, face, eye, own, caught, lean, key, c);`).join("\n    ")}
    c /= ${TAPS}.0;
    // No brighter than white needs: past that, an edge can not be softened.
    c /= max(1.0, max(c.r, c.g) / 3.4);
    c = mix(shafts(-eye), c, (1.0 - haze(cameraPosition, vAt, far)) * vAcross.y);
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export const LAMP_VERTEX = /* glsl */ `
  attribute vec4 aAt;
  attribute vec3 aHang;
  attribute vec3 aLine;
  uniform float uPixel;
  uniform vec2 uLens; // what the lens is focused on, and the most it blurs, in pixels
  varying vec2 vOn;
  varying vec3 vAt;
  varying vec3 vHang;
  varying vec3 vLine;
  varying vec2 vWide;
  void main() {
    vec4 view = viewMatrix * vec4(aAt.xyz, 1.0);
    float depth = max(-view.z, 0.01);
    float pixel = uPixel * depth;
    // Out of focus, a point of light is drawn as wide as the lens will need to make a disc of it.
    float wide = max(aAt.w, pixel * (1.6 + uLens.y * 0.5 * min(1.0, abs(depth - uLens.x) / depth * 1.4)));
    vOn = position.xy * (1.0 + pixel / wide);
    vAt = aAt.xyz;
    vHang = (viewMatrix * vec4(aHang, 0.0)).xyz;
    vLine = aLine;
    vWide = vec2(wide / pixel, aAt.w * aAt.w / (wide * wide));
    view.xy += vOn * wide;
    gl_Position = projectionMatrix * view;
  }
`
export const LAMP_FRAGMENT = /* glsl */ `
  uniform float uSeconds;
  uniform float uRun;
  varying vec2 vOn;
  varying vec3 vAt;
  varying vec3 vHang;
  varying vec3 vLine;
  varying vec2 vWide;
  ${AIR}
  ${LIGHT}
  void main() {
    float r = length(vOn);
    float edge = clamp((1.0 - r) * vWide.x + 0.5, 0.0, 1.0);
    if (edge <= 0.0) discard;
    float h = sqrt(max(1.0 - r * r, 0.0));
    vec3 normal = vec3(vOn, h);
    vec3 to = cameraPosition - vAt;
    float far = length(to);
    // A brass cap on the side the strand comes from.
    float cap = smoothstep(0.5, 0.56, dot(normal, -normalize(vHang)));
    vec3 glass = vec3(0.01, 0.04, 0.035) + vec3(0.5, 0.95, 0.8) * (0.6 * pow(1.0 - h, 2.5) + 0.9 * smoothstep(0.93, 0.98, dot(normal, normalize(vec3(-0.5, 0.6, 0.6)))));
    vec3 brass = vec3(0.35, 0.2, 0.06) * (0.2 + 1.6 * pow(max(dot(normal, normalize(vec3(-0.6, 0.5, 0.4))), 0.0), 6.0));
    float behind = uRun - vLine.x + vLine.y * 0.4;
    float lit = vLine.z > 0.0 ? smoothstep(0.0, 0.6, behind) : 0.12 * step(0.5, fract(vLine.y * 17.0));
    vec3 inside = glow(1.1 * (0.3 + 0.7 * h) + 13.0 * exp(-r * r * 10.0)) * lit;
    vec3 c = mix(glass + inside, brass + glow(0.3) * lit, cap);
    c /= max(1.0, max(c.r, c.g) / 4.0);
    c = mix(shafts(-to / far), c, (1.0 - haze(cameraPosition, vAt, far)) * vWide.y);
    gl_FragColor = vec4(c, edge);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// The drum of the hub is cut as a lighthouse's glass is: from wherever it is seen, every ring of it
// sends the heart's light to the eye in one bright patch, and the patches stand in a column. Laid
// over the clear glass (world.js GLASS), as light.
export const DRUM_VERTEX = /* glsl */ `
  varying vec3 vAt;
  varying vec3 vOn;
  void main() {
    vOn = position;
    vAt = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
  }
`
export const DRUM_FRAGMENT = /* glsl */ `
  uniform mat4 uTurned;
  uniform vec4 uHeart;
  uniform vec2 uCut; // where the cut rings begin, and how tall each is
  varying vec3 vAt;
  varying vec3 vOn;
  ${LIGHT}
  void main() {
    vec2 eye = normalize((uTurned * vec4(cameraPosition - vAt, 0.0)).xz);
    float off = 1.0 - dot(normalize(vOn.xz), eye);
    float ring = (abs(vOn.y) - uCut.x) / uCut.y;
    float within = ring > 0.0 ? fract(ring) : 0.5 + 0.5 * vOn.y / uCut.x;
    float lit = smoothstep(0.02, 0.4, within) * (1.0 - smoothstep(0.7, 0.98, within));
    // The lip of each ring catches a little of it all the way round, in a line no thinner than a pixel.
    float thin = max(0.05, fwidth(ring) * 1.2);
    float lip = ring > 0.0 ? exp(-pow((within - 0.5) / thin, 2.0)) * 0.05 / thin : 0.0;
    gl_FragColor = vec4(glow(((exp(-off * 70.0) * 1.5 + exp(-off * 14.0) * 0.12) * lit + 0.3 * lip) * uHeart.w), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
