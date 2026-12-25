# Building: shapes, and what they are made of

Everything a world needs can be made here from plain shapes: a counter, a roof, a teapot, a street front.
Nothing is downloaded, everything is in the site's own colours, and all that is made of one thing is drawn
in one go, so a room of a thousand parts costs a dozen drawing calls.

```js
import { builder, seeded } from "./build"
import { createStuff, drawPatterns } from "./surface"

const PALETTE = {
  oak: { is: "wood", color: "#a5835c", rough: 0.42 },
  wall: { is: "plaster", color: "#d8cfbd" },
  brass: { is: "brushed", color: "#c9983f", rough: 0.28 },
  cloth: { is: "linen", color: "#2f6f73" },
  lamp: { glow: 5, color: "#ffd08a" },
}

export default async function createWorld({ lite, renderer }) {
  const group = new THREE.Group()
  const b = builder(createStuff(PALETTE, { lite }))
  b.box(1.8, 0.04, 0.9, { is: "oak", at: [0, 0.7, 0], edge: 0.008 })              // a table's top
  for (const [x, z] of [[-0.8, -0.35], [0.8, -0.35], [-0.8, 0.35], [0.8, 0.35]]) b.box(0.06, 0.7, 0.06, { is: "oak", at: [x, 0, z] })
  group.add(b.done())
  await drawPatterns(renderer, lite)                                                // last, once everything is named
  return { group, reach: 14 }
}
```

A world of any size is built in functions, one for each thing (`house(b)`, `counter(b)`, `cup(b, at)`),
with its measures in one place at the top, so that the camera's keys and the notes can be written from the
same numbers.

## The shapes

Metres throughout. Every shape stands on its own origin: a box is `at` the middle of its foot.

| Shape | For |
|---|---|
| `b.box(w, h, d, options)` | Boards, beams, blocks, drawers. Its edges are rounded by `edge` (6 mm as given) |
| `b.turned(profile, options)` | What is round: a cup, a lamp, a column, a jar. `[[radius, height], ...]` from the foot up. A profile that turns back down inside gives a vessel its wall and its lip. `flowing: true` runs one smooth curve through the points |
| `b.cylinder(radius, h, options)` | A round post, a lid, a stack of plates |
| `b.tube(points, radius, options)` | A rail, a pipe, a handle, a branch, a cable. `radius` may be a function of its length, 0 to 1. `tight: true` for straight runs with near-square corners |
| `b.plate(outline, thick, options)` | Anything cut from a sheet, standing upright, with `holes`: brackets, letters, fretwork, a gable |
| `b.wall(long, high, thick, openings, options)` | A wall from its left end, with doors and windows cut out: `[{ at, wide, sill, high }]` |
| `b.skin(rows, options)` | What is curved both ways: a swept roof, a sail, a cushion, a petal. Rows of points, each with the same number. It has one side: if you see through it, reverse the rows |
| `b.ball(radius, options)` | A knob, a fruit (with `scale`), a bulb |
| `b.add(geometry, options, wrap)` | Any three.js geometry of your own |

| Option | Meaning |
|---|---|
| `is` | What it is made of: a name in the palette |
| `at`, `turn`, `scale` | Where, how it is turned (radians about the upright, or `[x, y, z]`), and how large |
| `tint` | A colour laid over the material's own: books, tins, tiles that differ a little |
| `edge` | How far its corners are rounded, in metres. 0 for a plain box where there are thousands |
| `sides`, `fine` | How finely a turned thing is cut, 48 round and 4 along a flowing line as given. A row of jars across a room is as good at `sides: 18, fine: 2`, and a tenth of the work |
| `grain` | `"x"`, `"y"` or `"z"`: which way the pattern runs, when not along the longest side |

- **`b.group(options, () => ...)`** places several shapes as one thing.
- **`b.moving(options, (part) => ...)`** builds something that will move, and gives it back: a door, a lid, a
  drawer. Build inside it with `part`, about the point it turns on. `moving.md` has how.
- **`b.keep(mesh)`** takes a mesh of your own along.
- **`b.done()`** gives the whole as one group. Call it once, at the end.

**A curved wall** (a bay, an apse, a stair tower) is part of a turn, of three.js's own making. Its ends are open: run them into something.

```js
// Three quarters of a round, 40 cm thick and 4.6 m high: the corners of the wall's section, [radius, height], from the inside of its foot outward and up.
const section = [[1.75, 0], [2.15, 0], [2.15, 4.6], [1.75, 4.6], [1.75, 0]].map((corner) => new THREE.Vector2(...corner))
b.add(new THREE.LatheGeometry(section, 48, -0.75 * Math.PI, 1.5 * Math.PI), { is: "wall", at: [5.6, 0, 0] }, [1.5 * Math.PI * 2.15, 10]) // metres round, and along the section
```

A window pane is a thin box of `{ glass: "window" }`. A cup, seen inside and out, is one profile:

```js
b.turned([[0, 0], [0.024, 0], [0.026, 0.006], [0.036, 0.03], [0.039, 0.062], [0.037, 0.062], [0.033, 0.03], [0.022, 0.009], [0, 0.008]], { is: "clay", edge: 0.0015 })
```

## Shapes that look made

- **Round every edge you can come near.** Nothing made has a perfectly sharp one, and the line of light
  along it is most of what makes a thing look real. 2 to 4 mm on joinery, 8 on a thick table, half a
  millimetre on a cup.
- **Give things their thickness.** A sheet shows its edge. A shelf has a front. A lid has a gap round it. What keeps the sun out is 12 cm or more, with
  its joints overlapped, or light comes through it.
- **Hold things up.** What hangs is hung from something, what is fixed is fixed by something: a bracket, a
  peg, a plate with two screws.
- **Break the repeat.** Turn each cup a little, vary heights by a few per cent, leave one drawer open a
  finger's breadth, lean one book. `seeded(n)` gives the same chances on every visit.
- **Work at three sizes.** The large form, what it is made up of, and the small things that say it is used:
  a cloth over a rail, a tin with its lid off, a mark on the floor where chairs go in and out.
- **True measures.** A door is 2.1 m high and 0.9 wide, a table 0.74, a counter 0.95, a chair's seat 0.45, a
  storey about 3, a step 0.17 by 0.28. Wrong measures are felt at once.
- **Small worlds are built large.** For a desk or a watch, let one unit be ten centimetres, and say so at the
  head of the file.

## What things are made of

Each entry of the palette is a material, and takes a pattern by `is`:

| Family | `is` |
|---|---|
| Timber | `wood` `planks` `bark` |
| Metal | `brushed` `cast` `painted` |
| Stone, and what is poured or laid | `marble` `terrazzo` `concrete` `rock` `masonry` `drystone` `paving` `brick` `tiles` `plaster` `clay` |
| Cloth, hide, paper | `linen` `knit` `leather` `paper` |
| Ground | `turf` `soil` `gravel` `sand` `snow` `moss` |

or none: `{ color, rough, metal }` is a plain material, `{ glow, color }` a lamp, `{ glass: "window" }` a pane,
`{ glass: "clear", color, deep, thick }` thick glass or a drink.

An entry may change its pattern's numbers for itself: `rough` (0 a mirror, 1 chalk), `size` (draws the pattern so
many times larger), `bump` (how far its bumps tip the light), `second` (the colour of the mortar or the veins),
`sheen` (the soft edge of cloth), `coat` (lacquer over it), `both` (seen from two sides), `thin` (how much light comes
through from behind: 0.03 for a shade with a lamp in it, 0.5 to 1 for a blind or a curtain in the sun).

- **Neighbours differ in roughness, not only in colour.** A handle, its plate and the door in one roughness
  are one lump of plastic.
- **The patterns are at life size.** A set at ten times life wants `size: 10`.
- **Six to ten materials are enough** for most worlds. Choose them as a palette: two or three large and quiet,
  one that is the subject's own colour, one metal, one that glows.
- **A stuff of the site's own** (woven cane, a glaze, salt) is one more line in `patterns.js`: its head says how.

**`components/journey/world/surface.js`**

```js
// What a world is made of. A palette names its materials, and every shape names one of them:
//
//   createStuff({
//     oak:   { is: "wood", color: "#8a5a34" },               a pattern (patterns.js) in a colour
//     brick: { is: "brick", color: "#a4553c", second: "#cbbfae" },
//     brass: { color: "#c9983f", metal: 1, rough: 0.28 },    no pattern: a colour and how it shines
//     lamp:  { color: "#ffcf8a", glow: 6 },                  brighter than the screen: it blooms
//     pane:  { glass: "window" },   tea: { glass: "clear", color: "#d98a2b" },
//     shade: { is: "paper", color: "#fff0cf", both: true, thin: 0.03 },   light behind it comes through: 0.03 with a lamp
//   })                                                    in it, up to 1 for a curtain in the sun
//
// A material may change a pattern's numbers for itself: { is: "wood", rough: 0.3, size: 2, bump: 0.5 }.
import * as THREE from "three"
import { NOISE, PATTERNS } from "./patterns"

const drawn = new Map() // pattern name to the texture its materials share

// Every point of a pattern in one texture: which way its bumps tip the light (red, green), how light it is
// (blue) and how rough (alpha). three reads the first two as a normal map; the rest is read here.
const TONE = `
  vec4 stuff = texture2D( normalMap, vNormalMapUv );
  // The same pattern again, seven times larger, so that no eye finds where it repeats.
  float wide = texture2D( normalMap, vNormalMapUv * 0.137 + 0.31, 3.0 ).b;
  if ( uKind > 1.5 ) diffuseColor.rgb = mix( uSecond, diffuseColor.rgb, stuff.b );
  else if ( uKind > 0.5 ) diffuseColor.rgb = mix( uSecond * ( 0.75 + 2.5 * min( stuff.b, 0.2 ) ), diffuseColor.rgb * mix( uTone.x, uTone.y, clamp( ( stuff.b - 0.3 ) / 0.7, 0.0, 1.0 ) ), smoothstep( 0.2, 0.3, stuff.b ) );
  else diffuseColor.rgb *= mix( uTone.x, uTone.y, stuff.b );
  diffuseColor.rgb *= mix( 0.92, 1.08, wide );`

export function patterned(material, { is, tone, vary, second, veined }) {
  if (!drawn.has(is)) {
    drawn.set(is, new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 }))
  }
  material.normalMap = drawn.get(is).texture
  material.defines.USE_PACKED_NORMALMAP = ""
  const uniforms = {
    uKind: { value: second ? (veined ? 2 : 1) : 0 },
    uTone: { value: new THREE.Vector3(...tone, vary) },
    uSecond: { value: typeof second === "number" ? material.color.clone().multiplyScalar(second) : new THREE.Color(second) },
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uKind;\nuniform vec3 uTone;\nuniform vec3 uSecond;")
      .replace("#include <map_fragment>", TONE)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp( roughness + ( stuff.a * 2.0 - 1.0 ) * uTone.z, 0.04, 1.0 );")
  }
  return material
}

// Light that comes through a thin thing (a leaf, a paper lamp, a curtain) from behind it.
export function thin(material, share = 1) {
  const before = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", `
      #undef RE_Direct
      #define RE_Direct RE_Direct_Thin
      void RE_Direct_Thin( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
        RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
        float ahead = pow( saturate( dot( geometryViewDir, -directLight.direction ) ), 3.0 );
        reflectedLight.directDiffuse += directLight.color * material.diffuseColor * vec3( 1.1, 1.0, 0.55 ) * ${share.toFixed(3)} * ( 0.14 + 0.1 * saturate( dot( -geometryNormal, directLight.direction ) ) + 0.5 * ahead );
      }
      void main() {`)
  }
  const former = material.customProgramCacheKey?.() ?? ""
  material.customProgramCacheKey = () => `${former} thin ${share}`
  return material
}

function material({ is, color = "#ffffff", glow, glass, both, thin: through, ...own }, lite) {
  const side = both ? THREE.DoubleSide : THREE.FrontSide
  if (glow) return Object.assign(new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(glow), vertexColors: true, side }), { userData: { clear: true, glow } })
  if (glass === "window") {
    // A thin pane is what it mirrors, laid over what stands behind it.
    return Object.assign(new THREE.MeshPhysicalMaterial({ color: "#0c1412", roughness: 0.02, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }), { userData: { clear: true } })
  }
  if (glass) {
    // What stands behind it is seen bent through it. The scene is drawn a second time for that, so the lighter
    // picture has a tinted skin in its place.
    const bent = lite ? { transparent: true, opacity: 0.35 } : { transmission: 1, thickness: own.thick ?? 0.01, ior: own.ior ?? 1.5, attenuationColor: new THREE.Color(color), attenuationDistance: own.deep ?? 0.05 }
    return Object.assign(new THREE.MeshPhysicalMaterial({ color: lite ? color : "#ffffff", roughness: own.rough ?? 0.02, side, ...bent }), { userData: { clear: true } })
  }
  const kind = { rough: 0.6, metal: 0, size: 1, tone: [1, 1], vary: 0, ...PATTERNS[is], ...own }
  if (is && !PATTERNS[is]) throw new Error(`no pattern called "${is}": there are ${Object.keys(PATTERNS).join(", ")}`)
  const Kind = kind.sheen || kind.coat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial
  const made = new Kind({ color, roughness: kind.rough, metalness: kind.metal, vertexColors: true, side })
  if (kind.sheen) Object.assign(made, { sheen: kind.sheen, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4) })
  if (kind.coat) Object.assign(made, { clearcoat: kind.coat, clearcoatRoughness: 0.08 })
  made.normalScale.setScalar(own.bump ?? 1)
  // `size` in the palette draws a pattern that many times larger; a shape needs to know it in metres.
  made.userData = { laid: kind.laid, size: is ? PATTERNS[is].size * (own.size ?? 1) : 1 }
  if (is) patterned(made, { is, ...kind })
  return through ? thin(made, through) : made
}

export const createStuff = (palette, { lite } = {}) => Object.fromEntries(Object.entries(palette).map(([name, entry]) => [name, material(entry, lite)]))

const sheet = (fragmentShader, uniforms = {}) => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, depthTest: false, depthWrite: false, vertexShader: "in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }", fragmentShader: `precision highp float; precision highp int; ${fragmentShader}` }))
  mesh.frustumCulled = false
  return mesh
}
// How high it stands on either side of a point is how its bumps tip the light there.
const SLOPE = `
  out vec4 outColor;
  uniform highp sampler2D uMap;
  uniform float uTall;
  float high( ivec2 at ) { ivec2 size = textureSize( uMap, 0 ); return texelFetch( uMap, ( at + size ) % size, 0 ).r; }
  void main() {
    ivec2 at = ivec2( gl_FragCoord.xy );
    vec3 here = texelFetch( uMap, at, 0 ).rgb;
    vec2 slope = vec2( high( at + ivec2( 1, 0 ) ) - high( at - ivec2( 1, 0 ) ), high( at + ivec2( 0, 1 ) ) - high( at - ivec2( 0, 1 ) ) ) * 0.5 * float( textureSize( uMap, 0 ).x ) * uTall;
    outColor = vec4( -slope / sqrt( 1.0 + dot( slope, slope ) ) * 0.5 + 0.5, clamp( here.gb, 0.0, 1.0 ) );
  }`

// Draws every pattern this world names, once: the last thing its createWorld does.
export async function drawPatterns(renderer, lite) {
  const size = lite ? 512 : 1024
  const [scene, camera] = [new THREE.Scene(), new THREE.Camera()]
  const sheets = [...drawn].map(([name, target]) => {
    target.setSize(size, size)
    return [target, PATTERNS[name].tall, sheet(`in vec2 vUv; out vec4 outColor; ${NOISE} void stuff( vec2 p, out float h, out float t, out float r ) { ${PATTERNS[name].draw} } void main() { float h, t, r; stuff( vUv, h, t, r ); outColor = vec4( h, t, r, 1.0 ); }`)]
  })
  const slope = sheet(SLOPE, { uMap: { value: null }, uTall: { value: 0 } })
  scene.add(slope, ...sheets.map(([, , mesh]) => mesh))
  await renderer.compileAsync(scene, camera)
  const heights = new THREE.WebGLRenderTarget(size, size, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  slope.material.uniforms.uMap.value = heights.texture
  const show = (mesh, target) => {
    scene.children.forEach((other) => (other.visible = other === mesh))
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
  }
  for (const [target, tall, mesh] of sheets) {
    show(mesh, heights)
    slope.material.uniforms.uTall.value = tall
    show(slope, target)
  }
  renderer.setRenderTarget(null)
  heights.dispose()
  scene.children.forEach((mesh) => (mesh.geometry.dispose(), mesh.material.dispose()))
}
```

`patterns.js` has twenty-seven. Keep `NOISE`, and only the patterns the site is made of.

**`components/journey/world/patterns.js`**

```js
// What stuff looks like, close to: a few lines of arithmetic for each, drawn once on the graphics card into a
// texture that repeats without a seam (surface.js). Nothing is downloaded. Keep the ones this world is made of.
//
// For the point p (0 to 1 each way, any grain along x) a pattern sets
//   h  its height, 0 to 1      t  its tone, 0 dark to 1 light      r  its roughness, 0 to 1
// and says of itself:
//   size    metres that one repeat covers          tall    how high h stands, against one repeat
//   rough   0 a mirror to 1 chalk                  vary    how far that wanders over it
//   tone    what the material's own colour is multiplied by in its darkest and lightest places
//   metal   bare metal      sheen   the soft bright edge of cloth      laid    it comes in courses
//   second  it has a second colour (mortar, veins): this multiple of its own, unless the material names one;
//           two(w, t) then says where: w is 1 where the first colour shows, 0 where the second does

export const NOISE = /* glsl */ `
#define TAU 6.2831853
uvec2 pcg(uvec2 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  v.x += v.y * 1664525u; v.y += v.x * 1664525u;
  v ^= v >> 16u;
  return v;
}
vec2 hash(vec2 cell, float seed) { return vec2(pcg(uvec2(ivec2(cell) + ivec2(seed * 131.0, seed * 57.0) + 7000))) / 4294967295.0; }
// Noise that repeats every per cells: values 0 to 1, and slopes -1 to 1.
float sq(float x) { return x * x; }
float vn(vec2 p, vec2 per, float s) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(hash(mod(i, per), s).x, hash(mod(i + vec2(1, 0), per), s).x, f.x), mix(hash(mod(i + vec2(0, 1), per), s).x, hash(mod(i + vec2(1, 1), per), s).x, f.x), f.y);
}
float slopeAt(vec2 i, vec2 f, vec2 o, vec2 per, float s) {
  float a = hash(mod(i + o, per), s).x * TAU;
  return dot(vec2(cos(a), sin(a)), f - o);
}
float gn(vec2 p, vec2 per, float s) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return 1.5 * mix(mix(slopeAt(i, f, vec2(0), per, s), slopeAt(i, f, vec2(1, 0), per, s), u.x), mix(slopeAt(i, f, vec2(0, 1), per, s), slopeAt(i, f, vec2(1), per, s), u.x), u.y);
}
float fbm(vec2 p, vec2 per, int octaves, float s) {
  float sum = 0.0, amp = 0.5;
  for (int o = 0; o < octaves; o++) { sum += amp * gn(p, per, s + float(o)); p *= 2.0; per *= 2.0; amp *= 0.5; }
  return 0.5 + 0.62 * sum;
}
float ridged(vec2 p, vec2 per, int octaves, float s) {
  float sum = 0.0, amp = 0.55;
  for (int o = 0; o < octaves; o++) { float n = 1.0 - abs(gn(p, per, s + float(o))); sum += amp * n * n; p *= 2.0; per *= 2.0; amp *= 0.5; }
  return sum;
}
// Cells round scattered points: how far to the nearest and the next, and two numbers of its own.
vec4 cells(vec2 p, vec2 per, float loose, float s) {
  vec2 i = floor(p), f = fract(p);
  float one = 9.0, two = 9.0;
  vec2 own = vec2(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y);
    vec2 at = hash(mod(i + o, per), s);
    float d = length(o + 0.5 + (at - 0.5) * loose - f);
    if (d < one) { two = one; one = d; own = hash(mod(i + o, per), s + 9.0); } else if (d < two) two = d;
  }
  return vec4(one, two, own);
}
// Split stone: each cell a flat face lying at its own height and tipped its own way, worn where
// two meet. Its height, how far to the next face, and a number of its own.
vec3 faces(vec2 p, vec2 per, float s) {
  vec2 i = floor(p), f = fract(p);
  float one = 9.0, two = 9.0;
  vec3 sum = vec3(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = mod(i + vec2(x, y), per), d = vec2(x, y) + hash(c, s) - f, own = hash(c, s + 9.0);
    float far = length(d);
    if (far < one) { two = one; one = far; } else if (far < two) two = far;
    sum += exp(-15.0 * far) * vec3(0.5 + 0.7 * (own.x - 0.5) + 1.7 * dot(d, own - 0.5), own.y, 1.0);
  }
  return vec3(sum.x / sum.z, two - one, sum.y / sum.z);
}
// Stone laid in rows of unequal height, few to more of them in a row: how far off the joint is, in metres where one
// repeat covers wide of them, and two numbers of the stone's own.
vec3 courses(vec2 p, float rows, float few, float more, float wide, float s) {
  float y = p.y * rows + 0.17 * sin(TAU * (p.y * 3.0 + 0.13)) + 0.05 * gn(p * vec2(5.0, 2.0), vec2(5.0, 2.0), s + 3.0), row = mod(floor(y), rows);
  vec2 own = hash(vec2(row, 5.0), s);
  float n = few + floor(own.x * (more - few + 0.99)), x = fract(p.x + own.y) * n;
  x += 0.24 * sin(TAU * (2.0 * x / n + own.x)) + 0.03 * gn(p * vec2(2.0, 14.0), vec2(2.0, 14.0), s + 4.0);
  vec2 f = vec2(fract(x), fract(y)), m = min(f, 1.0 - f) * wide / vec2(n, rows);
  return vec3(min(m.x, m.y), hash(vec2(mod(floor(x), n), row), s + 1.0));
}
float two(float w, float t) { return mix(clamp(t, 0.0, 1.0) * 0.2, 0.3 + 0.7 * clamp(t, 0.0, 1.0), w); }
// The grain of a board, q.x along it and q.y across: a trunk's rings, cut through lengthwise. Off to
// the sides of its heart they run straight, and over it they close in long arches. Every year is
// pale and ends in a dark line; some are marked and some hardly show.
vec3 grain(vec2 q, vec2 per, float rings, float s) {
  float bend = gn(q * vec2(2.0, 3.0), per * vec2(2.0, 3.0), s) * 0.035 + gn(q * vec2(5.0, 16.0), per * vec2(5.0, 16.0), s + 1.0) * 0.006;
  float heart = 0.5 - abs(fract(q.y + bend) - 0.5), cut = 0.02 + 0.16 * vn(vec2(q.x * 2.0, 0.5), vec2(per.x * 2.0, 4.0), s + 6.0);
  heart = 0.5 - sqrt((0.5 - heart) * (0.5 - heart) + 0.0006);
  float age = rings * (sqrt(heart * heart + cut * cut) + 0.3 * bend);
  age += 1.4 * (vn(vec2(age * 0.31, 0.5), vec2(999.0), s + 7.0) - 0.5);
  float ring = fract(age), late = smoothstep(0.2, 0.92, ring) * (1.0 - smoothstep(0.92, 1.0, ring)) * (0.3 + hash(vec2(floor(age), 1.0), s + 8.0).x);
  float fibre = vn(q * vec2(5.0, 190.0), per * vec2(5.0, 190.0), s + 2.0) * 0.55 + vn(q * vec2(11.0, 340.0), per * vec2(11.0, 340.0), s + 3.0) * 0.45;
  float pore = smoothstep(0.74, 0.92, vn(q * vec2(34.0, 360.0), per * vec2(34.0, 360.0), s + 4.0)) * (0.4 + 0.6 * late);
  float broad = fbm(q * vec2(1.0, 4.0), per * vec2(1.0, 4.0), 4, s + 5.0);
  return vec3(0.5 + 0.3 * (fibre - 0.5) - 0.5 * pore - 0.18 * late, 0.7 - 0.42 * late + 0.24 * (fibre - 0.5) + 0.5 * (broad - 0.5) - 0.3 * pore, 0.42 + 0.3 * late - 0.2 * (fibre - 0.5) + 0.3 * pore);
}
`

export const PATTERNS = {
  wood: { size: 0.9, rough: 0.5, vary: 0.22, tall: 0.0004, tone: [0.52, 1.22], draw: `vec3 g = grain(p, vec2(1), 80.0, 1.0); h = g.x; t = g.y; r = g.z;` },
  planks: { size: 1.6, rough: 0.46, vary: 0.24, tall: 0.0015, tone: [0.5, 1.22], laid: true, draw: `
    float rows = 8.0, row = floor(p.y * rows), y = fract(p.y * rows);
    vec2 own = hash(vec2(row, 3), 5.0);
    float x = fract(p.x + own.x), joint = 0.5 + 0.24 * (own.y - 0.5), side = step(joint, x);
    vec2 board = hash(vec2(row, side), 8.0);
    float edge = min(min(y, 1.0 - y) * 0.125, min(abs(x - joint), min(x, 1.0 - x)));
    float gap = smoothstep(0.0006, 0.0032, edge);
    vec3 g = grain(vec2(p.x + board.x, y * 0.32 + board.y * 7.0), vec2(1, 64), 48.0, 2.0);
    h = mix(0.0, 0.62 + 0.3 * (g.x - 0.5) + 0.12 * board.x, gap); t = (g.y + 0.34 * (board.y - 0.5)) * mix(0.25, 1.0, gap); r = mix(0.9, g.z, gap);` },
  bark: { size: 1.1, rough: 0.92, vary: 0.08, tall: 0.11, tone: [0.35, 1.3], draw: `
    vec2 q = p + vec2(0.03 * gn(p * vec2(4, 9), vec2(4, 9), 3.0), 0.024 * gn(p * vec2(3, 7), vec2(3, 7), 2.0) + 0.006 * gn(p * vec2(12, 26), vec2(12, 26), 7.0));
    vec4 c = cells(q * vec2(5, 17), vec2(5, 17), 1.0, 1.0), k = cells(q * vec2(17, 34), vec2(17, 34), 1.0, 6.0); float plate = smoothstep(0.02, 0.4, c.y - c.x), chip = smoothstep(0.0, 0.14, k.y - k.x);
    float fibre = fbm(p * vec2(12, 88), vec2(12, 88), 3, 4.0), broad = fbm(p * vec2(3, 6), vec2(3, 6), 4, 9.0);
    h = plate * (0.52 + 0.22 * c.z + 0.16 * chip) + 0.26 * (fibre - 0.5); t = 0.1 + 0.52 * plate * (0.72 + 0.5 * c.w) + 0.12 * chip * plate + 0.42 * (fibre - 0.5) + 0.5 * (broad - 0.5); r = 0.75 - 0.25 * plate;` },
  brushed: { size: 0.5, rough: 0.32, vary: 0.16, tall: 0.000096, tone: [0.88, 1.06], metal: 1, draw: `
    float line = vn(p * vec2(3, 380), vec2(3, 380), 1.0) * 0.6 + vn(p * vec2(7, 250), vec2(7, 250), 2.0) * 0.4;
    float broad = fbm(p * vec2(2, 5), vec2(2, 5), 3, 3.0); h = line; t = 0.5 + 0.8 * (line - 0.5) + 0.3 * (broad - 0.5); r = 0.5 + 0.5 * (line - 0.5) + 0.7 * (broad - 0.5);` },
  cast: { size: 0.25, rough: 0.56, vary: 0.18, tall: 0.0028, tone: [0.75, 1.12], metal: 1, draw: `
    float grit = fbm(p * 60.0, vec2(60), 3, 1.0); vec4 c = cells(p * 22.0, vec2(22), 1.0, 2.0);
    float pit = (1.0 - smoothstep(0.08, 0.22, c.x)) * step(0.8, c.z); h = grit - 0.7 * pit; t = 0.55 + 0.6 * (grit - 0.5) - 0.4 * pit; r = 0.5 + 0.6 * (grit - 0.5) + 0.3 * pit;` },
  painted: { size: 0.35, rough: 0.34, vary: 0.1, tall: 0.00019, tone: [0.96, 1.03], draw: `float peel = gn(p * 46.0, vec2(46), 1.0) * 0.6 + gn(p * 90.0, vec2(90), 2.0) * 0.4; h = 0.5 + 0.5 * peel; float broad = fbm(p * 3.0, vec2(3), 4, 3.0); t = broad; r = 0.5 + 1.0 * (broad - 0.5);` },
  plaster: { size: 2.2, rough: 0.88, vary: 0.1, tall: 0.0021, tone: [0.9, 1.06], draw: `
    vec2 q = p + 0.08 * vec2(gn(p * 3.0, vec2(3), 1.0), gn(p * 3.0, vec2(3), 2.0)); float stroke = fbm(q * vec2(5, 9), vec2(5, 9), 5, 3.0), fine = fbm(p * 80.0, vec2(80), 3, 6.0); h = 0.7 * stroke + 0.12 * fine; t = 0.5 + 0.9 * (stroke - 0.5) + 0.12 * (fine - 0.5); r = 0.5 + 0.7 * (0.5 - stroke);` },
  concrete: { size: 2.6, rough: 0.72, vary: 0.2, tall: 0.0012, tone: [0.74, 1.12], draw: `
    float blot = fbm(p * 2.0 + 0.3 * vec2(gn(p * 3.0, vec2(3), 11.0)), vec2(2), 6, 1.0), fine = fbm(p * 70.0, vec2(70), 3, 4.0); vec4 c = cells(p * 30.0, vec2(30), 1.0, 5.0), k = cells(p * 11.0, vec2(11), 1.0, 6.0);
    float pit = (1.0 - smoothstep(0.05, 0.16, c.x)) * step(0.78, c.z) + (1.0 - smoothstep(0.03, 0.08, k.x)) * step(0.6, k.z);
    h = 0.6 + 0.22 * (fine - 0.5) + 0.2 * (blot - 0.5) - 0.6 * min(pit, 1.0); t = 0.58 + 1.0 * (blot - 0.5) + 0.22 * (fine - 0.5) - 0.42 * min(pit, 1.0); r = 0.55 - 0.9 * (blot - 0.5) + 0.3 * (fine - 0.5);` },
  marble: { size: 1.9, rough: 0.16, vary: 0.1, tall: 0.00002, tone: [0.96, 1.04], second: 0.42, veined: true, draw: `
    vec2 q = p + 0.12 * vec2(gn(p * 3.0, vec2(3), 1.0), gn(p * 3.0, vec2(3), 2.0)) + 0.045 * vec2(gn(p * 9.0, vec2(9), 3.0), gn(p * 9.0, vec2(9), 4.0));
    float broad = fbm(q * 2.0, vec2(2), 5, 5.0); float strong = abs(gn(q * vec2(2, 3), vec2(2, 3), 6.0)); float thin = abs(gn(q * vec2(5, 4), vec2(5, 4), 7.0));
    float vein = (1.0 - smoothstep(0.0, 0.10 + 0.10 * broad, strong)) * (0.35 + 0.65 * smoothstep(0.35, 0.65, broad)) + 0.5 * (1.0 - smoothstep(0.0, 0.05, thin)) * smoothstep(0.5, 0.75, fbm(p * 3.0, vec2(3), 3, 9.0));
    h = 0.5; t = clamp(0.98 - 0.85 * vein - 0.35 * (0.5 - broad), 0.0, 1.0); r = 0.5 + 0.6 * (fbm(p * 5.0, vec2(5), 4, 11.0) - 0.5);` },
  terrazzo: { size: 0.7, rough: 0.22, vary: 0.1, tall: 0.00003, tone: [0.72, 1.24], second: 0.5, draw: `
    vec4 a = cells(p * 13.0, vec2(13), 1.0, 1.0), b = cells(p * 31.0, vec2(31), 1.0, 2.0), c = cells(p * 70.0, vec2(70), 1.0, 3.0);
    float big = smoothstep(0.06, 0.09, a.y - a.x) * step(0.5, a.z), mid = smoothstep(0.08, 0.13, b.y - b.x) * step(0.55, b.z), small = smoothstep(0.1, 0.2, c.y - c.x) * step(0.62, c.z);
    float w = max(big, max(mid, small)); float own = big > 0.5 ? a.w : mid > 0.5 ? b.w : c.w; h = 0.5; t = two(w, own); r = 0.45 + 0.2 * (own - 0.5) + 0.5 * (fbm(p * 4.0, vec2(4), 4, 8.0) - 0.5);` },
  clay: { size: 0.6, rough: 0.8, vary: 0.14, tall: 0.0018, tone: [0.8, 1.12], draw: `
    float turn = vn(p * vec2(2, 70), vec2(2, 70), 1.0) * 0.6 + vn(p * vec2(3, 150), vec2(3, 150), 2.0) * 0.4, broad = fbm(p * 4.0, vec2(4), 5, 3.0), grit = fbm(p * 110.0, vec2(110), 2, 5.0); vec4 c = cells(p * 60.0, vec2(60), 1.0, 6.0); float speck = (1.0 - smoothstep(0.05, 0.2, c.x)) * step(0.88, c.z);
    h = 0.5 + 0.45 * (turn - 0.5) + 0.3 * (grit - 0.5); t = 0.55 + 0.4 * (turn - 0.5) + 0.8 * (broad - 0.5) - 0.5 * speck; r = 0.5 + 0.6 * (grit - 0.5);` },
  rock: { size: 3.2, rough: 0.88, vary: 0.12, tall: 0.13, tone: [0.45, 1.25], draw: `
    vec2 q = p + 0.04 * vec2(gn(p * 5.0, vec2(5), 1.0), gn(p * 5.0, vec2(5), 2.0)) + 0.01 * vec2(gn(p * 19.0, vec2(19), 3.0), gn(p * 19.0, vec2(19), 4.0));
    vec3 a = faces(q * vec2(4, 6), vec2(4, 6), 5.0), b = faces(q * vec2(11, 17), vec2(11, 17), 6.0), c = faces(q * vec2(31, 43), vec2(31, 43), 7.0); float big = fbm(q * vec2(2, 3), vec2(2, 3), 6, 12.0), fine = fbm(p * 34.0, vec2(34), 5, 9.0), beds = fbm(vec2(q.x * 3.0, q.y * 34.0), vec2(3, 34), 3, 16.0);
    float split = (1.0 - smoothstep(0.0, 0.07, a.y)) * smoothstep(0.42, 0.62, fbm(p * 4.0, vec2(4), 3, 15.0)), face = 0.55 * a.x + 0.3 * b.x + 0.12 * c.x;
    h = face + 0.3 * big + 0.12 * (fine - 0.5) + 0.07 * (beds - 0.5) - 0.12 * split; t = 0.5 + 0.55 * (face - 0.48) + 0.7 * (big - 0.5) + 0.36 * (fine - 0.5) + 0.26 * (beds - 0.5) + 0.2 * (a.z - 0.5) + 0.16 * (b.z - 0.5) - 0.3 * split; r = 0.5 + 0.4 * (fine - 0.5) - 0.2 * (a.z - 0.5);` },
  paving: { size: 2.4, rough: 0.74, vary: 0.2, tall: 0.0072, tone: [0.72, 1.16], second: 0.42, laid: true, draw: `
    vec2 q = p * vec2(3, 4); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = mod(floor(q), vec2(3, 4)), f = fract(q); vec2 own = hash(id, 2.0);
    vec2 m = min(f, 1.0 - f) / vec2(3, 4); float wob = 0.0012 * gn(p * 30.0, vec2(30), 7.0); float w = smoothstep(0.0028, 0.006, min(m.x, m.y) + wob);
    float fine = fbm(p * 26.0, vec2(26), 5, 3.0), broad = fbm(p * 4.0 + own * 3.0, vec2(4), 3, 5.0); h = mix(0.05, 0.7 + 0.25 * (fine - 0.5) + 0.2 * (own.x - 0.5) + 0.12 * dot(f - 0.5, own - 0.5), w); t = two(w, 0.5 + 0.55 * (own.y - 0.5) + 0.7 * (broad - 0.5) + 0.4 * (fine - 0.5)); r = mix(0.95, 0.5 + 0.8 * (broad - 0.5), w);` },
  gravel: { size: 1.1, rough: 0.86, vary: 0.12, tall: 0.078, tone: [0.55, 1.35], draw: `
    vec4 a = cells(p * 22.0, vec2(22), 0.95, 1.0), b = cells(p * 46.0, vec2(46), 1.0, 2.0); float da = 1.0 - smoothstep(0.1, 0.62, a.x), db = 0.55 * (1.0 - smoothstep(0.1, 0.6, b.x)); float big = step(0.42, a.z) * da; h = max(big, db); float own = big > db ? a.w : b.w; t = h * (0.35 + 0.75 * own) + 0.12 * fbm(p * 60.0, vec2(60), 2, 5.0); r = 0.35 + 0.4 * own;` },
  brick: { size: 1.8, rough: 0.86, vary: 0.1, tall: 0.014, tone: [0.68, 1.22], second: 1.5, laid: true, draw: `
    vec2 q = p * vec2(8, 24); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = mod(floor(q), vec2(8, 24)), f = fract(q); vec2 own = hash(id, 2.0);
    vec2 m = min(f, 1.0 - f) / vec2(8, 24); float wob = 0.0011 * gn(p * 60.0, vec2(60), 7.0) + 0.0007 * gn(p * 130.0, vec2(130), 8.0); float w = smoothstep(0.0022, 0.0042, min(m.x, m.y) + wob);
    float fine = fbm(p * 90.0, vec2(90), 3, 3.0), broad = fbm(p * vec2(9, 20), vec2(9, 20), 3, 5.0); h = mix(0.18 + 0.2 * fine, 0.72 + 0.3 * (fine - 0.5) + 0.16 * (own.x - 0.5), w); t = two(w, 0.46 + 0.95 * (own.y - 0.5) + 0.5 * (broad - 0.5) + 0.5 * (fine - 0.5)); r = 0.6 + 0.4 * (fine - 0.5);` },
  // Squared blocks with a thin joint of mortar, their faces left rough: a barn, an inn, a mill.
  masonry: { size: 2.6, rough: 0.9, vary: 0.1, tall: 0.021, tone: [0.62, 1.22], second: 0.74, laid: true, draw: `
    vec3 c = courses(p, 10.0, 4.0, 6.0, 2.6, 2.0); float edge = c.x + 0.005 * gn(p * 40.0, vec2(40), 7.0), w = smoothstep(0.004, 0.013, edge), eased = smoothstep(0.0, 0.05, edge);
    vec3 a = faces(p * vec2(12, 15) + c.y * 3.0, vec2(12, 15), 5.0); float fine = fbm(p * 60.0, vec2(60), 4, 3.0), broad = fbm(p * 5.0, vec2(5), 4, 6.0), grit = vn(p * 420.0, vec2(420), 8.0);
    h = mix(0.1 + 0.12 * fine, 0.2 + 0.34 * eased + 0.42 * (a.x - 0.3) + 0.2 * (fine - 0.5) + 0.05 * grit + 0.12 * (c.z - 0.5), w); t = two(w, 0.5 + 0.75 * (c.y - 0.5) + 0.55 * (broad - 0.5) + 0.5 * (fine - 0.5) + 0.16 * (grit - 0.5)); r = 0.5 + 0.5 * (fine - 0.5);` },
  // Flatter stones with no mortar, and black between them: a field's wall, a garden's.
  drystone: { size: 1.7, rough: 0.94, vary: 0.05, tall: 0.036, tone: [0.46, 1.32], second: 0.08, laid: true, draw: `
    vec2 q = p + 0.016 * vec2(gn(p * vec2(6, 9), vec2(6, 9), 5.0), gn(p * vec2(5, 7), vec2(5, 7), 6.0)); vec3 c = courses(q, 13.0, 4.0, 9.0, 1.7, 9.0);
    float edge = c.x + 0.009 * gn(p * 26.0, vec2(26), 7.0), w = smoothstep(0.0005, 0.009, edge), eased = smoothstep(0.0, 0.034, edge);
    vec3 a = faces(p * vec2(16, 26) + c.y * 5.0, vec2(16, 26), 5.0); float fine = fbm(p * 44.0, vec2(44), 4, 3.0), broad = fbm(p * 4.0, vec2(4), 4, 6.0);
    h = mix(0.0, 0.14 + 0.36 * eased + 0.34 * (c.z - 0.5) + 0.3 * (a.x - 0.3) + 0.22 * (fine - 0.5), w); t = two(w, 0.5 + 0.8 * (c.y - 0.5) + 0.6 * (broad - 0.5) + 0.5 * (fine - 0.5) + 0.2 * (a.z - 0.5)); r = 0.5;` },
  tiles: { size: 1.2, rough: 0.16, vary: 0.14, tall: 0.004, tone: [0.86, 1.1], second: 0.55, laid: true, draw: `
    vec2 q = p * 6.0; vec2 id = mod(floor(q), vec2(6)), f = fract(q), own = hash(id, 2.0); vec2 m = min(f, 1.0 - f); float e = min(m.x, m.y); float w = smoothstep(0.012, 0.024, e);
    float wave = gn(p * 14.0, vec2(14), 4.0) * 0.5 + gn(p * 30.0, vec2(30), 5.0) * 0.2; h = mix(0.1, 0.62 + 0.3 * smoothstep(0.02, 0.09, e) + 0.03 * wave + 0.16 * dot(f - 0.5, own - 0.5), w); t = two(w, 0.5 + 0.6 * (own.x - 0.5) + 0.25 * wave); r = mix(1.0, 0.36 + 0.3 * own.y, w);` },
  linen: { size: 0.09, rough: 0.94, vary: 0.05, tall: 0.011, tone: [0.7, 1.14], sheen: 0.35, draw: `
    vec2 q = p * 48.0; vec2 slub = vec2(vn(vec2(p.x * 9.0, floor(q.y)), vec2(9, 48), 1.0), vn(vec2(floor(q.x), p.y * 9.0), vec2(48, 9), 2.0)); vec2 f = fract(q); float over = mod(floor(q.x) + floor(q.y), 2.0);
    float along = sqrt(max(0.0, 1.0 - sq((f.y * 2.0 - 1.0) / (0.72 + 0.4 * slub.x)))) * (0.45 + 0.55 * sin(3.14159 * f.x)), down = sqrt(max(0.0, 1.0 - sq((f.x * 2.0 - 1.0) / (0.72 + 0.4 * slub.y)))) * (0.45 + 0.55 * sin(3.14159 * f.y));
    h = over > 0.5 ? max(along, 0.3 * down) : max(down, 0.3 * along); t = 0.1 + 0.6 * h + 0.42 * ((over > 0.5 ? slub.x : slub.y) - 0.25); r = 0.5 + 0.3 * (1.0 - h);` },
  knit: { size: 0.12, rough: 0.96, vary: 0.03, tall: 0.072, tone: [0.55, 1.15], sheen: 0.45, draw: `
    vec2 q = p * vec2(18, 24); float x = abs(fract(q.x) * 2.0 - 1.0), y = fract(q.y + x * 0.62), fuzz = vn(p * vec2(300, 200), vec2(300, 200), 2.0); float d = abs(y * 2.0 - 1.0); float yarn = sqrt(max(0.0, 1.0 - d * d * 1.25)) * smoothstep(0.0, 0.22, x) * (1.0 - smoothstep(0.86, 1.02, x));
    h = yarn + 0.08 * fuzz; t = 0.08 + 0.8 * yarn + 0.24 * (fuzz - 0.5); r = 0.5;` },
  leather: { size: 0.16, rough: 0.5, vary: 0.18, tall: 0.0083, tone: [0.62, 1.1], draw: `
    vec2 q = p + 0.012 * vec2(gn(p * 14.0, vec2(14), 5.0), gn(p * 14.0, vec2(14), 6.0)); vec4 c = cells(q * 40.0, vec2(40), 1.0, 1.0), k = cells(q * 15.0, vec2(15), 1.0, 2.0); float crease = smoothstep(0.02, 0.2, c.y - c.x), fold = smoothstep(0.0, 0.1, k.y - k.x), broad = fbm(p * 3.0, vec2(3), 4, 3.0);
    h = 0.62 * crease * (0.75 + 0.25 * (1.0 - c.x)) + 0.3 * fold; t = 0.12 + 0.5 * crease + 0.2 * fold + 0.55 * (broad - 0.4); r = 0.72 - 0.35 * crease + 0.5 * (broad - 0.5);` },
  paper: { size: 0.3, rough: 0.92, vary: 0.05, tall: 0.00056, tone: [0.93, 1.03], draw: `float a = fbm(p * 40.0, vec2(40), 4, 1.0), b = vn(p * vec2(30, 160), vec2(30, 160), 3.0), c = vn(p * vec2(160, 30), vec2(160, 30), 4.0); h = 0.5 * a + 0.25 * (b + c); t = 0.5 + 0.7 * (a - 0.5) + 0.25 * (b * c - 0.25); r = 0.5 + 0.3 * (a - 0.5);` },
  turf: { size: 2.2, rough: 0.96, vary: 0.04, tall: 0.0084, tone: [0.62, 1.36], draw: `
    float top = 0.0, own1 = 0.5;
    for (int k = 0; k < 9; k++) {
      vec2 per = vec2(24.0 + 4.0 * float(k)), q = p * per, i = floor(q), f = fract(q); float s = 3.0 + 11.0 * float(k);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(x, y), root = hash(mod(i + o, per), s), own = hash(mod(i + o, per), s + 5.0), d = f - o - root; float turn = own.x * TAU; vec2 way = vec2(cos(turn), sin(turn));
        float far = dot(d, way) / (0.75 + 0.25 * own.y), side = dot(d, vec2(-way.y, way.x)) - 0.3 * (own.y - 0.5) * far * far, wide = 0.1 * sqrt(clamp(1.0 - far, 0.0, 1.0)) * smoothstep(-0.05, 0.1, far);
        float stands = (0.2 + 0.4 * own.y + 0.45 * clamp(far, 0.0, 1.0)) * smoothstep(0.0, 0.8, 1.0 - abs(side) / max(wide, 0.001));
        if (stands > top) { top = stands; own1 = own.y; }
      }
    }
    float broad = fbm(p * 4.0, vec2(4), 5, 7.0); h = 0.8 * top + 0.2 * broad; t = -0.02 + 0.68 * top + 0.2 * (own1 - 0.5) + 0.85 * (broad - 0.5); r = 0.5;` },
  moss: { size: 0.7, rough: 0.98, vary: 0.02, tall: 0.091, tone: [0.42, 1.5], sheen: 0.35, draw: `
    vec2 q = p * 44.0 + 0.7 * vec2(gn(p * 13.0, vec2(13), 5.0), gn(p * 13.0, vec2(13), 6.0)), i = floor(q), f = fract(q); float top = 0.0, own1 = 0.5;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(x, y), own = hash(mod(i + o, vec2(44)), 3.0), d = f - o - own; float far = length(d);
      float leaves = 0.5 + 0.5 * cos(atan(d.y, d.x) * (6.0 + floor(own.y * 4.0)) + own.x * TAU);
      float stands = (1.0 - smoothstep(0.0, 1.05, far)) * (0.6 + 0.4 * own.x) * mix(1.0, 0.45 + 0.55 * leaves, smoothstep(0.04, 0.35, far));
      if (stands > top) { top = stands; own1 = own.y; }
    }
    vec4 k = cells(p * 6.0 + 0.4 * vec2(gn(p * 7.0, vec2(7), 8.0), gn(p * 7.0, vec2(7), 9.0)), vec2(6), 1.0, 2.0); float pad = 1.0 - smoothstep(0.0, 0.85, k.x), broad = fbm(p * 5.0, vec2(5), 4, 7.0);
    h = 0.5 * sqrt(pad) + 0.42 * top; t = 0.02 + 0.62 * top + 0.22 * pad + 0.55 * (broad - 0.35) + 0.16 * (own1 - 0.5); r = 0.5;` },
  soil: { size: 1.8, rough: 0.96, vary: 0.04, tall: 0.077, tone: [0.55, 1.3], draw: `
    vec4 c = cells(p * 26.0, vec2(26), 1.0, 1.0); float a = fbm(p * 9.0, vec2(9), 6, 2.0), clod = (1.0 - c.x) * step(0.55, c.z); h = 0.75 * a + 0.35 * clod; t = 0.2 + 0.9 * (a - 0.25) + 0.2 * clod; r = 0.5 + 0.4 * (a - 0.5);` },
  sand: { size: 1.8, rough: 0.94, vary: 0.05, tall: 0.009, tone: [0.82, 1.12], draw: `
    vec2 q = p; q.y += 0.03 * gn(p * vec2(3, 4), vec2(3, 4), 1.0) + 0.012 * gn(p * vec2(7, 9), vec2(7, 9), 2.0); float wave = fract(q.y * 15.0); wave = smoothstep(0.0, 0.7, wave) * (1.0 - smoothstep(0.7, 1.0, wave)); float strength = 0.35 + 0.65 * fbm(p * 2.0, vec2(2), 3, 6.0), grit = vn(p * 380.0, vec2(380), 3.0), broad = fbm(p * 4.0, vec2(4), 4, 7.0);
    h = 0.75 * wave * strength + 0.07 * grit; t = 0.42 + 0.4 * wave * strength + 0.3 * (grit - 0.5) + 0.5 * (broad - 0.5); r = 0.5;` },
  snow: { size: 2.6, rough: 0.8, vary: 0.2, tall: 0.007, tone: [0.9, 1.04], draw: `float a = fbm(p * 5.0, vec2(5), 5, 1.0), g = hash(floor(p * 500.0), 3.0).x; h = 0.85 * a + 0.05 * g; t = 0.6 + 0.7 * (a - 0.5); r = 0.75 - 0.75 * step(0.994, g);` },
}
```

## The builder

**`components/journey/world/build.js`**

```js
// Builds a world out of plain shapes. Every shape stands on its own origin, is placed in metres, and names
// what it is made of (`is`, one of the world's materials). All that is made of one thing is merged into one
// mesh, so a room of a thousand parts is drawn in a dozen calls.
//
//   const b = builder(createStuff({ oak: { is: "wood", color: "#8a5a34" }, lamp: { glow: 5, color: "#ffd08a" } }))
//   b.box(1.8, 0.04, 0.9, { is: "oak", at: [0, 0.7, 0] })
//   scene.add(b.done())
//
// Options of every shape: is, at [x, y, z], turn (radians about y, or [x, y, z]), scale, tint (a colour laid
// over the material's own), edge (how far its corners are rounded, in metres; 0 for a plain box, where there are
// thousands), grain ("x", "y" or "z": the
// way the pattern runs, when it is not along the longest side).
import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

// The same numbers on every visit: a world never changes between two looks at it.
export function seeded(seed = 1) {
  let state = seed * 2654435761
  return (from = 0, to = 1) => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return from + (((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296) * (to - from)
  }
}

const matrixOf = ({ at = [0, 0, 0], turn = 0, scale = 1 }) => {
  const [x, y, z] = Array.isArray(turn) ? turn : [0, turn, 0]
  return new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, "YXZ")), Array.isArray(scale) ? new THREE.Vector3(...scale) : new THREE.Vector3(scale, scale, scale))
}

// A box with rounded edges. Nothing made has a perfectly sharp one, and the line of light along a rounded
// edge is most of what makes a thing look real.
function roundedBox(w, h, d, edge) {
  if (!edge) return new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0)
  const half = [w / 2, h / 2, d / 2]
  const e = Math.min(edge, ...half.map((side) => side * 0.9))
  const built = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3)
  const { position, normal } = built.attributes
  for (let index = 0; index < position.count; index++) {
    const raw = [position.getX(index), position.getY(index), position.getZ(index)]
    const out = raw.map((value) => (Math.abs(value) > 0.4 ? Math.sign(value) : 0))
    const long = Math.hypot(...out)
    normal.setXYZ(index, ...out.map((value) => value / long))
    position.setXYZ(index, ...raw.map((value, axis) => Math.sign(value) * (half[axis] - e) + (out[axis] / long) * e))
  }
  return built.translate(0, h / 2, 0)
}

// A profile [[radius, height], ...] with its corners eased, so that each catches the light and the flats
// between them stay flat.
function eased(profile, edge) {
  return profile.flatMap((point, index) => {
    const [before, after] = [profile[index - 1], profile[index + 1]]
    if (!before || !after) return [point]
    const [back, on] = [before, after].map((other) => [other[0] - point[0], other[1] - point[1]])
    const [far, near] = [Math.hypot(...back), Math.hypot(...on)]
    if (Math.acos(THREE.MathUtils.clamp(-(back[0] * on[0] + back[1] * on[1]) / (far * near), -1, 1)) < 0.3) return [point]
    const e = Math.min(edge, far * 0.3, near * 0.3)
    const by = (way, length, amount) => [point[0] + (way[0] / length) * amount, point[1] + (way[1] / length) * amount]
    const [a, c] = [by(back, far, e), by(on, near, e)]
    return [by(back, far, e * 1.5), a, [(a[0] + c[0] + 2 * point[0]) / 4, (a[1] + c[1] + 2 * point[1]) / 4], c, by(on, near, e * 1.5)]
  })
}

export function builder(stuff) {
  const made = new Map() // material name to its shapes
  const kept = [] // groups that move, and meshes added whole
  const stack = [new THREE.Matrix4()]
  const random = seeded(7)
  const tint = new THREE.Color()

  // Places a shape: works out how the pattern lies on it, in metres, and keeps it for the merge. `wrap` is
  // [round, along] in metres for what is turned or drawn out; anything else is patterned face by face.
  function add(geometry, options = {}, wrap) {
    const { is, grain, tint: over = "#ffffff" } = options
    const material = stuff[is]
    if (!material) throw new Error(`nothing here is made of "${is}": there are ${Object.keys(stuff).join(", ")}`)
    const { size = 1, laid } = material.userData
    const place = matrixOf(options)
    const shape = geometry.index ? geometry.toNonIndexed() : geometry.clone()
    const count = shape.attributes.position.count
    const [points, uv] = [shape.attributes.position, new Float32Array(count * 2)]
    // What is laid in courses is measured where it stands, so that the courses run on from part to part;
    // anything else from its own corner, each part cut from another place in the stuff.
    const measured = new THREE.BufferGeometry().setAttribute("position", points.clone()).applyMatrix4(laid ? place : new THREE.Matrix4().makeScale(...new THREE.Vector3().setFromMatrixScale(place)))
    const at = measured.attributes.position.array
    measured.computeBoundingBox()
    const sides = measured.boundingBox.getSize(new THREE.Vector3()).toArray()
    const long = grain ? "xyz".indexOf(grain) : laid ? 0 : sides.indexOf(Math.max(...sides))
    const [left, low] = laid ? [0, 0] : [random(), random()]
    const own = wrap && shape.attributes.uv.array
    // (Plain numbers, and nothing made to be thrown away: a world has a million of these corners.)
    for (let corner = 0; corner < count; corner += 3) {
      const a = corner * 3
      const [ux, uy, uz] = [at[a + 3] - at[a], at[a + 4] - at[a + 1], at[a + 5] - at[a + 2]]
      const [vx, vy, vz] = [at[a + 6] - at[a], at[a + 7] - at[a + 1], at[a + 8] - at[a + 2]]
      const [x, y, z] = [Math.abs(uy * vz - uz * vy), Math.abs(uz * vx - ux * vz), Math.abs(ux * vy - uy * vx)]
      const facing = x > y && x > z ? 0 : y >= z ? 1 : 2
      let [along, across] = [facing ? 0 : 1, facing === 2 ? 1 : 2]
      if (laid && facing !== 1 ? !facing : across === long) [along, across] = [across, along]
      for (let index = corner; index < corner + 3; index++) {
        const u = wrap ? own[index * 2 + (laid ? 0 : 1)] * wrap[laid ? 0 : 1] : at[index * 3 + along]
        const v = wrap ? own[index * 2 + (laid ? 1 : 0)] * wrap[laid ? 1 : 0] : at[index * 3 + across]
        uv[index * 2] = u / size + left
        uv[index * 2 + 1] = v / size + low
      }
    }
    const colours = new Float32Array(count * 3)
    tint.set(over).multiplyScalar(laid ? 1 : random(0.93, 1.05))
    for (let index = 0; index < count; index++) tint.toArray(colours, index * 3)
    const whole = new THREE.BufferGeometry()
    whole.setAttribute("position", points).setAttribute("normal", shape.attributes.normal)
    whole.setAttribute("uv", new THREE.BufferAttribute(uv, 2)).setAttribute("color", new THREE.BufferAttribute(colours, 3))
    whole.applyMatrix4(new THREE.Matrix4().multiplyMatrices(stack.at(-1), place))
    if (!made.has(is)) made.set(is, [])
    made.get(is).push(whole)
  }

  const b = {
    add,
    box: (w, h, d, options = {}) => add(roundedBox(w, h, d, options.edge ?? 0.006), options),
    ball: (radius, options) => add(new THREE.SphereGeometry(radius, 32, 20).translate(0, radius, 0), options, [6.28 * radius, 3.14 * radius]),

    // Turned on a lathe: a profile [[radius, height], ...] from the bottom up. A cup, a lamp, a column, a jar.
    // `flowing` runs one smooth curve through its points; without it they are joined by straight lines. On a shelf across
    // the room, `sides: 18, fine: 2` looks the same and is a tenth of the work.
    turned(profile, options = {}) {
      const line = options.flowing ? new THREE.SplineCurve(profile.map((point) => new THREE.Vector2(...point))).getPoints(profile.length * (options.fine || 4)).map((point) => point.toArray()) : eased(profile, options.edge ?? 0.004)
      const rows = line.map(([radius, height]) => new THREE.Vector2(Math.max(radius, 0), height))
      const along = rows.reduce((sum, row, index) => sum + (index ? row.distanceTo(rows[index - 1]) : 0), 0)
      add(new THREE.LatheGeometry(rows, options.sides || 48), options, [6.28 * Math.max(...rows.map(({ x }) => x)), along])
    },
    cylinder: (radius, h, options) => b.turned([[0, 0], [radius, 0], [radius, h], [0, h]], options),

    // Drawn along a line of points: a rail, a pipe, a branch, a cable. `radius` a number, or how thick it is
    // at each part of its length, (0 to 1) => metres.
    tube(points, radius, options = {}) {
      const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), options.closed, "catmullrom", options.tight ? 0 : 0.5)
      const steps = options.steps || points.length * 6
      const [round, thick] = [options.sides || 10, typeof radius === "function" ? radius : () => radius]
      const built = new THREE.TubeGeometry(curve, steps, 1, round, options.closed)
      const { position, normal } = built.attributes
      for (let index = 0; index < position.count; index++) {
        const middle = curve.getPointAt(Math.floor(index / (round + 1)) / steps)
        const r = thick(Math.floor(index / (round + 1)) / steps)
        position.setXYZ(index, middle.x + normal.getX(index) * r, middle.y + normal.getY(index) * r, middle.z + normal.getZ(index) * r)
      }
      // (A tube's own uv runs along it first; a lathe's runs round.)
      const { uv } = built.attributes
      for (let index = 0; index < uv.count; index++) uv.setXY(index, uv.getY(index), uv.getX(index))
      add(built, options, [6.28 * thick(0.5), curve.getLength()])
    },

    // Cut from a sheet: an outline [[x, y], ...] with `holes`, standing upright, `thick` metres through.
    plate(outline, thick, options = {}) {
      const edge = Math.min(options.edge ?? 0.004, thick * 0.4)
      const shape = new THREE.Shape(outline.map((point) => new THREE.Vector2(...point)))
      shape.holes = (options.holes || []).map((hole) => new THREE.Path(hole.map((point) => new THREE.Vector2(...point))))
      add(new THREE.ExtrudeGeometry(shape, { depth: thick - 2 * edge, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 2, curveSegments: 24 }).translate(0, 0, edge - thick / 2), options)
    },
    // A wall with its doors and windows cut out: openings [{ at: metres from its left end, wide, sill, high }].
    wall: (long, high, thick, openings = [], options = {}) =>
      b.plate([[0, 0], [long, 0], [long, high], [0, high]], thick, { ...options, holes: openings.map(({ at, wide, sill = 0, high: tall }) => [[at, Math.max(sill, 0.001)], [at, sill + tall], [at + wide, sill + tall], [at + wide, Math.max(sill, 0.001)]]) }),

    // A smooth skin through rows of points, every row the same number of them: a curved roof, a sail, a
    // cushion's cover, a petal. Seen from the side its rows turn to the right of; `both` in the material for two.
    skin(rows, options = {}) {
      const fine = options.fine || 4
      const smooth = (points, steps) => {
        const curve = new THREE.CatmullRomCurve3(points)
        return Array.from({ length: (points.length - 1) * steps + 1 }, (_, step) => curve.getPoint(step / ((points.length - 1) * steps)))
      }
      const wide = rows.map((row) => smooth(row.map((point) => new THREE.Vector3(...point)), fine))
      const columns = wide[0].map((_, column) => smooth(wide.map((row) => row[column]), fine))
      const [across, down] = [columns.length, columns[0].length]
      const built = new THREE.PlaneGeometry(1, 1, across - 1, down - 1)
      columns.forEach((column, x) => column.forEach((point, y) => built.attributes.position.setXYZ(y * across + x, point.x, point.y, point.z)))
      built.computeVertexNormals()
      add(built, options, [columns[0][0].distanceTo(columns.at(-1)[0]), columns[0][0].distanceTo(columns[0].at(-1))])
    },

    // Whatever `make` builds is placed as one thing.
    group(options, make) {
      stack.push(new THREE.Matrix4().multiplyMatrices(stack.at(-1), matrixOf(options)))
      make()
      stack.pop()
    },
    // The same for something that will move: it is kept out of the merge, and given back as a group whose
    // position and rotation the world may change (a door, a lid, a boat).
    moving(options, make) {
      const inner = builder(stuff)
      make(inner)
      const whole = inner.done()
      whole.applyMatrix4(new THREE.Matrix4().multiplyMatrices(stack.at(-1), matrixOf(options)))
      kept.push(whole)
      return whole
    },
    keep: (object) => (kept.push(object), object),

    done() {
      const whole = new THREE.Group()
      for (const [name, shapes] of made) {
        const mesh = new THREE.Mesh(mergeGeometries(shapes), stuff[name])
        shapes.forEach((shape) => shape.dispose())
        mesh.name = name
        mesh.receiveShadow = true
        mesh.castShadow = !stuff[name].userData.clear
        whole.add(mesh)
      }
      kept.forEach((object) => whole.add(object))
      made.clear()
      return whole
    },
  }
  return b
}
```

## What the owner hands over, in the world

A model, a photograph on a wall, words on a sign. Each comes back as an object to place and add to the world's
group. A model takes the world's light and shadows like anything built.

**`components/journey/world/things.js`**

```js
// What the owner hands over, stood in the world: a model, a picture on a wall, words on a sign.
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"

const lit = (object) => object.traverse((part) => part.isMesh && (part.castShadow = part.receiveShadow = true))

// A .glb under public/, standing on its own foot, `high` metres tall or `wide` metres across.
export async function model(url, { high, wide, at = [0, 0, 0], turn = 0 } = {}) {
  const { scene, animations } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)
  const box = new THREE.Box3().setFromObject(scene)
  const [size, middle] = [box.getSize(new THREE.Vector3()), box.getCenter(new THREE.Vector3())]
  const scale = high ? high / size.y : wide ? wide / Math.max(size.x, size.z) : 1
  scene.position.set(-middle.x, -box.min.y, -middle.z)
  const whole = new THREE.Group().add(scene)
  whole.scale.setScalar(scale)
  whole.position.set(...at)
  whole.rotation.y = turn
  whole.userData.animations = animations
  lit(whole)
  return whole
}

// A photograph or a painting, `wide` metres across: matt, and lit by the room. Its colours are as they are in the file
// where the light is white. Hang it a few millimetres off its wall.
export async function hung(url, wide, { rough = 0.7 } = {}) {
  const map = await new THREE.TextureLoader().loadAsync(url)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, (wide * map.image.height) / map.image.width), new THREE.MeshStandardMaterial({ map, roughness: rough }))
  mesh.receiveShadow = true
  return mesh
}

// Words in the page's own type, on nothing: painted on a door, or burning (`glow`) as a lit sign. `font` is what a
// canvas takes, with its size left out: "700 {} Fraunces". `high` is the height of a capital's line, in metres.
export async function lettering(words, { font = "600 {} sans-serif", high = 0.2, color = "#ffffff", glow = 0 } = {}) {
  const pen = document.createElement("canvas").getContext("2d")
  const face = font.replace("{}", "160px")
  await document.fonts.load(face)
  pen.font = face
  const width = Math.ceil(pen.measureText(words).width) + 40
  Object.assign(pen.canvas, { width, height: 240 })
  pen.font = face
  pen.fillStyle = "#ffffff"
  pen.textBaseline = "middle"
  pen.fillText(words, 20, 126)
  const map = new THREE.CanvasTexture(pen.canvas)
  map.anisotropy = 8
  const look = { alphaMap: map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }
  // (An alpha map is read from its green: white letters on nothing are drawn on black for it.)
  pen.globalCompositeOperation = "destination-over"
  pen.fillStyle = "#000000"
  pen.fillRect(0, 0, width, 240)
  const tone = new THREE.Color(color)
  const material = glow ? new THREE.MeshBasicMaterial({ ...look, color: tone.multiplyScalar(glow) }) : new THREE.MeshStandardMaterial({ ...look, color: tone, roughness: 0.6 })
  if (glow) material.userData.glow = glow
  return new THREE.Mesh(new THREE.PlaneGeometry((high * width) / 160, (high * 240) / 160), material)
}
```

- **A model** is a `.glb` file under `public/`. Ask for its true size, whether it may be shown, and who made it.
  Under 5 MB for a page's subject; most of the weight is pictures, so have those made smaller first (1,024 dots a
  side is plenty for a thing half a window high). Files packed with Draco need three.js's Draco decoder as well.
- **Move a model's own parts** by the names in it: `glider.getObjectByName("Lid").rotation.x = ...`. A walk or a
  turn that was animated in it is played by three.js's `AnimationMixer`, set from `t` or from `time`.
- **Lettering** for a shop's front, a door, a crate. Use the page's own typeface and the owner's own spelling. A
  logo is an SVG or a PNG of theirs, hung as a picture, and never drawn again by hand.
