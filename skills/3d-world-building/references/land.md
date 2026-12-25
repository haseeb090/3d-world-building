# Open country: land, grass, trees, water and air

For a garden, a valley, a shore, or the few metres of ground round a house. Everything stands on one function
that says how high the land is at a place, so that nothing floats and nothing sinks.

```js
const noise = createNoise(3)
const lane = fromLine([[-30, 24], [-6, 9], [0, 4]])                         // metres from the middle of a lane
const height = (x, z) => 1.8 * noise(x / 60, z / 60) * smooth(12, 60, Math.hypot(x, z))   // flat where the house stands
const colour = (x, z, y, steep) => (steep > 0.7 ? "#8d8674" : noise(x / 9, z / 9) > 0.1 ? "#7f8f45" : "#6d8440")
const bare = (x, z) => 1 - smooth(0.7, 1.6, lane(x, z))                      // worn to gravel along the lane

group.add(createLand({ height, colour, bare, size: 900, fine: 0.4 }))
group.add(createGrass({ height, colour, grows: (x, z) => 1 - bare(x, z), about: [2, 8], reach: 34, count: lite ? 6000 : 30000 }))
```

- **Shape the land for the views.** Flat where things stand, rising behind the subject to close the picture, and
  falling away on one side so that there is distance.
- **A sheet of land is fine only round its middle.** A second place far off has a sheet of its own, `createLand({ about: [x, z], size: 45, fine: 0.2, count: 200, ... })`,
  and the first one goes under it: take two metres off the first one's `height` inside that square, eased over its last eight metres. No seam shows.
- **Three distances in every view**: something within five metres of the lens (grass, a branch, reeds), the
  subject, and something far.
- **Colour in patches, not in one green.** Two or three near one another, changing over ten metres, drier where it
  is steep.
- **Grass** is thickest round the camera's own path: 30,000 to 40,000 tufts, and 6,000 to 8,000 in `lite`. It is parted into
  patches (`parts`, six each way as given), of which only those in view are drawn, the farther ones with a single piece to a blade, and beyond `gone`
  metres none. Mark it `userData.fine = true`, as you do far trees.

## Trees

One tree is grown from numbers, and planted many times.

```js
const oak = tree({ seed: 4, high: 8, spread: 0.85, cards: lite ? 500 : 1100, size: 0.7 })
const [bark, leaf] = [barkMaterial("#6b5a48"), leafMaterial()]
const spots = places.map(([x, z], index) => ({ at: [x, height(x, z) - 0.05, z], turn: index * 2.4, scale: 0.8 + 0.1 * (index % 5), tint: greens[index % greens.length] }))
const [trunks, crowns] = [planted(oak.wood, bark, spots.map(({ tint, ...spot }) => spot)), planted(oak.leaves, leaf, spots)]
group.add(trunks, crowns)
```

- Grow two or three kinds for a wood, and vary `scale`, `turn` and `tint`. Two trees that are plainly the same tree
  should never stand in one view.
- Near trees want 900 to 1,500 cards; those beyond thirty metres 200 to 400, larger, with `forks: 2, plain: true`, and
  `userData.fine = true` on what is planted.
- Place them for the picture: some to hold its edges, some behind the subject, and none between it and the camera.
- A single branch out of the picture, between the sun and a wall, gives the shadow of leaves on it. That is worth
  more than a tree in view.
- `reeds()` makes a clump for the water's edge; plant it with a material that `blown` moves.
- `planted(shape, material, spots, { far, near, gone, parts })` sets anything down many times: `far` is a plainer shape for patches
  more than `near` metres off, such as `boulder(3, 4)` behind `boulder(3, 10)`, and beyond `gone` metres they are not drawn. A spot's `scale` is a number, or
  `[x, y, z]`: one boulder, stretched a little differently each time, is every stone along the top of a wall.

## Rock, water, weather

- **A boulder**: `b.add(boulder(seed), { is: "rock", at, turn, scale })`. Sink a third of it.
- **Still water**: `createWater(geometry, { deep, ripple, lite })` on any flat geometry, a circle or a shape. It gives
  back what stands over it, which means that the world is drawn a second time, behind a wall too: one sheet of water in a
  site, at one height, and put out (`water.mesh.visible = false`, in `step`) at the stops that do not see it. Its edge is
  hidden by the land coming up through it, with reeds and stones along it.
- **What falls and drifts**: `createDrift("leaf" | "petal" | "snow" | "rain" | "dust" | "spark", { min, max, count })`. One
  kind to a world, and quiet: it is weather, not confetti. Keep its box off the lens, or one flake will fill the window. The hour lights
  it; in a room, or under a lamp at night, `light` says how brightly (1 is as by day).
- **Steam** over a cup, a chimney's smoke: `createSteam({ at, tall, wide, strength })`. Strength 0.2 is enough. It has the
  brightness of its `color`, so give it a dim one in a dim place.

Each of these gives a clock to set in the world's `step`, and the wind has one of its own:

```js
step({ time }) {
  for (const clock of [WIND, water.time, falling.time, steam.time]) clock.value = time
}
```

**`components/journey/world/ground.js`**

```js
// Open land: a height for every place, what lies on it, and grass that moves.
import * as THREE from "three"
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js"
import { seeded } from "./build"
import { patterned } from "./surface"
import { PATTERNS } from "./patterns"

// Seconds of wind, shared by everything it moves.
export const WIND = { value: 0 }

// Rolling noise, about -1 to 1: createNoise(3)(x / 40, z / 40) is hills forty metres across. It is asked some
// hundred thousands of times as the page opens, so it makes nothing anew.
export function createNoise(seed = 1) {
  const random = seeded(seed)
  const slots = Float64Array.from({ length: 512 }, () => random(-1, 1))
  const eased = (part) => part * part * part * (part * (part * 6 - 15) + 10)
  const one = (x, z) => {
    const i = Math.floor(x)
    const j = Math.floor(z)
    const u = eased(x - i)
    const v = eased(z - j)
    const slot = Math.imul(i, 73) + Math.imul(j, 179)
    const near = slots[slot & 511] * (1 - u) + slots[(slot + 73) & 511] * u
    return near * (1 - v) + (slots[(slot + 179) & 511] * (1 - u) + slots[(slot + 252) & 511] * u) * v
  }
  return (x, z, octaves = 4) => {
    let sum = 0
    let share = 0.55
    for (let step = 0; step < octaves; step++) {
      sum += share * one(x, z)
      const turned = z * 1.62 - x * 1.18 + 5
      x = x * 1.62 + z * 1.18 + 11
      z = turned
      share *= 0.48
    }
    return sum
  }
}

// How far a place is from a line of points on the ground, in metres: for a lane, a stream, a hedge.
export function fromLine(points) {
  return (x, z) => {
    let least = Infinity
    for (let index = 1; index < points.length; index++) {
      const [[ax, az], [bx, bz]] = [points[index - 1], points[index]]
      const [dx, dz] = [bx - ax, bz - az]
      const part = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1)
      least = Math.min(least, Math.hypot(x - ax - part * dx, z - az - part * dz))
    }
    return least
  }
}

// One sheet of land, `size` metres to each side of `about`, its triangles `fine` metres wide in the middle and larger
// toward the edges: a site with two places far apart has a sheet for each. `height(x, z)` in metres; `colour(x, z, y, steep)` a colour; `bare(x, z)`
// from 0 to 1, how far the grass is worn through to what lies under it.
export function createLand({ height, colour, bare = () => 0, about = [0, 0], size = 600, fine = 0.5, count = 280, grass = "turf", under = "gravel" }) {
  const near = (fine * count) / 2
  const reach = (part) => near * part + (size - near) * part ** 5
  const geometry = new THREE.PlaneGeometry(1, 1, count, count)
  const { position, uv } = geometry.attributes
  const colours = new Float32Array(position.count * 4)
  const tone = new THREE.Color()
  for (let index = 0; index < position.count; index++) {
    const [x, z] = [about[0] + reach(position.getX(index) * 2), about[1] + reach(-position.getY(index) * 2)]
    position.setXYZ(index, x, height(x, z), z)
    uv.setXY(index, x / PATTERNS[grass].size, z / PATTERNS[grass].size)
  }
  geometry.computeVertexNormals()
  const { normal } = geometry.attributes
  for (let index = 0; index < position.count; index++) {
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)]
    tone.set(colour(x, z, y, Math.hypot(normal.getX(index), normal.getZ(index)) / normal.getY(index)))
    colours.set([tone.r, tone.g, tone.b, bare(x, z)], index * 4)
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 4))

  const material = patterned(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: PATTERNS[grass].rough }), { is: grass, ...PATTERNS[grass], second: undefined })
  const over = patterned(new THREE.MeshStandardMaterial(), { is: under, ...PATTERNS[under], second: undefined }).normalMap
  const plain = material.onBeforeCompile
  material.onBeforeCompile = (shader) => {
    plain(shader)
    shader.uniforms.uUnder = { value: over }
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "uniform sampler2D uUnder;\n#include <common>")
      .replace("vec4 stuff = texture2D( normalMap, vNormalMapUv );", `vec4 stuff = texture2D( normalMap, vNormalMapUv );
        vec4 worn = texture2D( uUnder, vNormalMapUv * ${(PATTERNS[grass].size / PATTERNS[under].size).toFixed(3)} );
        float shows = smoothstep( 0.35, 0.65, vColor.a + ( worn.b - stuff.b ) * 0.4 * step( 0.02, vColor.a ) );
        stuff = mix( stuff, worn, shows );`)
      .replace("#include <normal_fragment_maps>", THREE.ShaderChunk.normal_fragment_maps.replace("texture2D( normalMap, vNormalMapUv ).xyz", "stuff.xyz"))
  }
  material.customProgramCacheKey = () => `land ${grass} ${under}`
  const land = new THREE.Mesh(geometry, material)
  land.receiveShadow = true
  return land
}

// Moves what stands in the wind: `pliant` says how far a point gives, in metres, for its height above the root.
export function blown(material, pliant) {
  const before = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    before(shader, renderer)
    shader.uniforms.uWind = WIND
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "uniform float uWind;\n#include <common>").replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 root = ( modelMatrix * instanceMatrix[ 3 ] ).xyz;
      #else
        vec3 root = vec3( 0.0 );
      #endif
      float gust = 0.55 + 0.45 * sin( uWind * 0.6 - root.x * 0.11 - root.z * 0.07 );
      float give = ( ${pliant} ) * gust;
      transformed.x += give * sin( uWind * 1.7 + root.x * 0.6 + root.z * 0.4 + position.y * 0.7 );
      transformed.z += give * 0.6 * sin( uWind * 1.3 + root.z * 0.7 + position.x * 0.9 );`)
  }
  const former = material.customProgramCacheKey?.() ?? ""
  material.customProgramCacheKey = () => `${former} blown ${pliant}`
  return material
}

// Sets one shape down many times: spots are { at: [x, y, z], turn, tilt, scale, tint }, `scale` a number or
// [x, y, z]. They are parted into patches (`parts` of them each way), so that only those in view are drawn; a patch
// whose middle is more than `near` metres off is drawn in the plainer shape `far`, where there is one, and beyond
// `gone` metres not at all.
export function planted(geometry, material, spots, { shadow = true, far, near = 20, gone, parts = spots.length > 60 ? 4 : 1 } = {}) {
  const whole = new THREE.Group()
  const [place, tint, spread] = [new THREE.Object3D(), new THREE.Color(), new THREE.Box3()]
  spots.forEach(({ at }) => spread.expandByPoint(place.position.set(...at)))
  const wide = Math.max(spread.max.x - spread.min.x, spread.max.z - spread.min.z) / parts + 0.01
  const patches = new Map()
  for (const spot of spots) {
    const [i, j] = [Math.floor((spot.at[0] - spread.min.x) / wide), Math.floor((spot.at[2] - spread.min.z) / wide)]
    const key = `${i} ${j}`
    if (!patches.has(key)) patches.set(key, { middle: [spread.min.x + (i + 0.5) * wide, spot.at[1], spread.min.z + (j + 0.5) * wide], own: [] })
    patches.get(key).own.push(spot)
  }
  for (const { middle, own } of patches.values()) {
    const patch = new THREE.LOD()
    patch.position.set(...middle)
    const first = new THREE.InstancedMesh(geometry, material, own.length)
    own.forEach(({ at, turn = 0, tilt = 0, scale = 1, tint: colour = "#ffffff" }, index) => {
      place.position.set(...at).sub(patch.position)
      place.rotation.set(tilt, turn, 0, "YXZ")
      place.scale.set(...(Array.isArray(scale) ? scale : [scale, scale, scale]))
      place.updateMatrix()
      first.setMatrixAt(index, place.matrix)
      first.setColorAt(index, tint.set(colour))
    })
    for (const [mesh, from] of far ? [[first, 0], [Object.assign(new THREE.InstancedMesh(far, material, 0), { count: own.length, instanceMatrix: first.instanceMatrix, instanceColor: first.instanceColor }), near]] : [[first, 0]]) {
      mesh.castShadow = shadow
      mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      patch.addLevel(mesh, from)
    }
    if (gone) patch.addLevel(new THREE.Object3D(), gone)
    whole.add(patch)
  }
  return whole
}

// Tufts of grass over the land wherever `grows(x, z)` says so (0 to 1), thickest near `about`.
export function createGrass({ height, colour, grows, about = [0, 0], reach = 40, count = 16000, tall = 0.24, parts = 6, gone, seed = 5 }) {
  // Nine blades, each of so many pieces; seen from farther off, one stouter piece to a blade.
  const tuft = (pieces, stout) => {
    const random = seeded(seed)
    const [points, normals, tones] = [[], [], []]
    for (let blade = 0; blade < 9; blade++) {
      const [turn, lean, high, wide] = [random(0, 6.28), random(0.12, 0.6), tall * random(0.55, 1.1), random(0.005, 0.009) * stout]
      const [x, z] = [random(-0.09, 0.09), random(-0.09, 0.09)]
      const at = (u, side) => {
        const out = lean * high * u * u
        return [x + Math.cos(turn) * out - Math.sin(turn) * wide * side * (1 - u * u), high * u * (1 - 0.2 * lean * u), z + Math.sin(turn) * out + Math.cos(turn) * wide * side * (1 - u * u)]
      }
      for (const [u, v] of pieces) {
        const corners = v === 1 ? [at(u, -1), at(u, 1), at(v, 0)] : [at(u, -1), at(u, 1), at(v, 1), at(u, -1), at(v, 1), at(v, -1)]
        corners.forEach((point) => {
          points.push(...point)
          normals.push(Math.cos(turn) * 0.3, 1, Math.sin(turn) * 0.3)
          const light = 0.45 + 0.75 * (point[1] / tall)
          tones.push(light, light, light * 0.9)
        })
      }
    }
    const geometry = new THREE.BufferGeometry()
    for (const [name, list] of Object.entries({ position: points, normal: normals, color: tones })) geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, 3))
    return geometry
  }
  const random = seeded(seed + 1)
  const spots = []
  for (let tries = 0; spots.length < count && tries < count * 6; tries++) {
    const [turn, far] = [random(0, 6.28), reach * random() ** 0.62]
    const [x, z] = [about[0] + Math.cos(turn) * far, about[1] + Math.sin(turn) * far]
    if (random() > grows(x, z)) continue
    const y = height(x, z)
    spots.push({ at: [x, y - 0.01, z], turn: random(0, 6.28), scale: random(0.7, 1.25), tint: new THREE.Color(colour(x, z, y, 0)).multiplyScalar(random(1.25, 1.75)) })
  }
  const material = blown(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), "0.22 * position.y")
  // Lit as the land it stands on is, from both sides alike.
  const before = material.onBeforeCompile
  material.onBeforeCompile = (shader) => {
    before(shader)
    shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.0;\nvec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;")
  }
  return planted(tuft([[0, 0.45], [0.45, 0.8], [0.8, 1]], 1), material, spots, { shadow: false, far: tuft([[0, 1]], 1.5), parts, gone })
}

// A boulder about two metres wide: a ball pushed about by noise and cut a little flat.
export function boulder(seed = 1, detail = 12) {
  const noise = createNoise(seed)
  const ball = new THREE.IcosahedronGeometry(1, detail)
  const geometry = mergeVertices(new THREE.BufferGeometry().setAttribute("position", ball.attributes.position)) // (joined, or it would be all facets)
  const { position } = geometry.attributes
  const point = new THREE.Vector3()
  for (let index = 0; index < position.count; index++) {
    point.fromBufferAttribute(position, index)
    const bump = 1 + 0.42 * noise(point.x * 1.1 + 4, point.y * 1.3 + point.z * 0.9) + 0.14 * noise(point.z * 3.1, point.x * 2.7 + point.y * 3.3)
    point.multiplyScalar(bump)
    position.setXYZ(index, point.x, Math.max(-0.35, point.y * 0.68), point.z)
  }
  geometry.computeVertexNormals()
  const uv = Array.from({ length: position.count }, (_, index) => [(position.getX(index) + position.getY(index) * 0.5) / 3.2, (position.getZ(index) + position.getY(index)) / 3.2]).flat()
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)).setAttribute("color", new THREE.Float32BufferAttribute(new Array(position.count * 3).fill(1), 3))
  return geometry
}
```

**`components/journey/world/plants.js`**

```js
// Trees and what grows at their feet. A tree is limbs that fork, and leaves drawn on small cards round the ends
// of them, lit as one round crown.
import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { seeded } from "./build"
import { blown } from "./ground"
import { patterned, thin } from "./surface"
import { PATTERNS } from "./patterns"

// A spray of leaves on a twig, painted once: in greys, for each tree to tint.
function leafCard({ long = 0.115, wide = 0.44, seed = 3 } = {}) {
  const canvas = Object.assign(document.createElement("canvas"), { width: 512, height: 512 })
  const pen = canvas.getContext("2d")
  const random = seeded(seed)
  pen.lineCap = "round"
  const leaf = (x, y, turn, size, tone) => {
    pen.save()
    pen.translate(x, y)
    pen.rotate(turn)
    const [l, w] = [size, size * wide]
    pen.beginPath()
    pen.moveTo(0, 0)
    pen.bezierCurveTo(l * 0.25, -w, l * 0.75, -w * 0.8, l, 0)
    pen.bezierCurveTo(l * 0.75, w * 0.8, l * 0.25, w, 0, 0)
    const fill = pen.createLinearGradient(0, -w, 0, w)
    fill.addColorStop(0, `hsl(0 0% ${tone + 9}%)`)
    fill.addColorStop(0.5, `hsl(0 0% ${tone - 6}%)`)
    fill.addColorStop(1, `hsl(0 0% ${tone}%)`)
    pen.fillStyle = fill
    pen.fill()
    pen.strokeStyle = `hsl(0 0% ${tone + 16}%)`
    pen.lineWidth = 1.2
    pen.stroke(new Path2D(`M0 0L${l * 0.9} 0`))
    pen.restore()
  }
  // One twig, and others leaving it to either side, each with its leaves in pairs.
  const twig = (x, y, turn, length, level) => {
    const [dx, dy] = [Math.cos(turn), Math.sin(turn)]
    pen.strokeStyle = "hsl(0 0% 34%)"
    pen.lineWidth = level ? 2.5 : 5
    pen.stroke(new Path2D(`M${x} ${y}L${x + dx * length} ${y + dy * length}`))
    const pairs = Math.round(length / 34)
    for (let index = 1; index <= pairs; index++) {
      const u = index / pairs
      for (const side of [-1, 1]) {
        const at = [x + dx * length * u, y + dy * length * u]
        if (!level && u < 0.86 && index % 2) twig(...at, turn + side * random(0.65, 1), length * (0.52 - 0.22 * u), 1)
        else leaf(...at, turn + side * random(0.45, 1.05), 512 * long * random(0.75, 1.15), random(62, 86))
      }
    }
    leaf(x + dx * length, y + dy * length, turn, 512 * long, 78)
  }
  twig(256, 508, -1.57, 400, 0)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

let sprays = null
export function leafMaterial() {
  sprays ||= leafCard()
  const material = thin(blown(new THREE.MeshStandardMaterial({ map: sprays, vertexColors: true, roughness: 0.62, alphaTest: 0.36, alphaToCoverage: true, side: THREE.DoubleSide }), "0.012 * max( position.y, 0.0 )"))
  const before = material.onBeforeCompile
  material.onBeforeCompile = (shader) => {
    before(shader)
    // Lit by the way the crown faces there, whichever side of the card is seen.
    shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.0;\nvec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;")
  }
  return material
}
export const barkMaterial = (color = "#6b5a48") => patterned(new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: PATTERNS.bark.rough }), { is: "bark", ...PATTERNS.bark })

// One tree, standing on its own origin: { wood, leaves }, two geometries to plant together.
//   high    metres to the top     spread  how far its limbs lean out, 0.3 a poplar, 0.9 an oak
//   bare    how much of the trunk has no limbs   cards   how many sprays of leaves    size   metres across each
//   plain   for woods that are only seen far off: a quarter of the work in every limb
export function tree({ seed = 1, high = 7, spread = 0.75, bare = 0.3, forks = 3, cards = 900, size = 0.55, plain, thick = high * 0.022 } = {}) {
  const random = seeded(seed)
  const [limbs, ends] = [[], []]
  const up = new THREE.Vector3(0, 1, 0)
  const grow = (from, way, long, radius, level) => {
    const points = [from]
    const heading = way.clone()
    for (let step = 0; step < 4; step++) {
      heading.add(new THREE.Vector3(random(-1, 1), random(-0.6, 1), random(-1, 1)).multiplyScalar(level ? 0.2 : 0.09)).addScaledVector(up, 0.06).normalize()
      points.push(points.at(-1).clone().addScaledVector(heading, long / 4))
    }
    const curve = new THREE.CatmullRomCurve3(points)
    const sides = (plain ? [5, 4, 3] : [10, 7, 5, 4])[level] || 3
    const steps = plain ? (level ? 2 : 5) : level ? 5 : 9
    const tube = new THREE.TubeGeometry(curve, steps, 1, sides)
    const { position, normal, uv } = tube.attributes
    for (let index = 0; index < position.count; index++) {
      const u = Math.floor(index / (sides + 1)) / steps
      const middle = curve.getPointAt(u)
      // The trunk spreads where it meets the ground, and every limb thins toward its end.
      const r = radius * (1 - 0.45 * u) * (level || u > 0.25 ? 1 : 1 + 0.9 * (1 - u / 0.25) ** 2)
      position.setXYZ(index, middle.x + normal.getX(index) * r, middle.y + normal.getY(index) * r, middle.z + normal.getZ(index) * r)
      uv.setXY(index, (u * long) / PATTERNS.bark.size, (uv.getY(index) * 6.28 * Math.max(radius, 0.03)) / PATTERNS.bark.size)
    }
    limbs.push(tube)
    if (level >= forks - 1) ends.push(...points.slice(level === forks ? 1 : 3))
    if (level === forks) return
    const count = level ? 3 : 6
    for (let index = 0; index < count; index++) {
      const u = level ? 0.4 + (0.6 * (index + 0.6)) / count : bare + ((1 - bare) * (index + 0.5)) / count
      const turn = index * 2.4 + random(-0.4, 0.4) + level
      const out = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn))
      const next = heading.clone().multiplyScalar(1 - spread * 0.7).addScaledVector(out, spread * (level ? 0.9 : 1.15 - 0.5 * u)).addScaledVector(up, 0.25).normalize()
      grow(curve.getPointAt(Math.min(u, 0.98)), next, long * (level ? 0.66 : 0.62 - 0.2 * u) * random(0.85, 1.15), radius * (level ? 0.55 : 0.5), level + 1)
    }
  }
  grow(new THREE.Vector3(), up.clone(), high * 0.78, thick, 0)

  const crown = ends.reduce((sum, end) => sum.addScaledVector(end, 1 / ends.length), new THREE.Vector3())
  crown.y -= high * 0.12
  const [points, normals, uvs, tones] = [[], [], [], []]
  const spin = new THREE.Quaternion()
  for (let card = 0; card < cards; card++) {
    const end = ends[Math.floor(random(0, ends.length))]
    const middle = end.clone().add(new THREE.Vector3(random(-1, 1), random(-0.8, 0.8), random(-1, 1)).multiplyScalar(size * 0.75))
    const outward = middle.clone().sub(crown).normalize()
    spin.setFromEuler(new THREE.Euler(random(-1.1, 1.1), random(0, 6.28), random(-0.9, 0.9)))
    const wide = size * random(0.75, 1.25)
    // Darker deep in the crown, where less of the sky is seen.
    const deep = THREE.MathUtils.clamp(middle.distanceTo(crown) / (high * 0.42), 0, 1)
    const light = 0.5 + 0.6 * deep * deep + random(-0.08, 0.08)
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const corner = new THREE.Vector3((u - 0.5) * wide, (v - 0.2) * wide, 0).applyQuaternion(spin)
      points.push(...corner.clone().add(middle).toArray())
      normals.push(...outward.clone().multiplyScalar(1.4).add(corner.normalize().multiplyScalar(0.5)).normalize().toArray())
      uvs.push(u, v)
      tones.push(light, light, light)
    }
  }
  const leaves = new THREE.BufferGeometry()
  for (const [name, list, width] of [["position", points, 3], ["normal", normals, 3], ["uv", uvs, 2], ["color", tones, 3]]) leaves.setAttribute(name, new THREE.Float32BufferAttribute(list, width))
  const wood = mergeGeometries(limbs)
  wood.setAttribute("color", new THREE.BufferAttribute(new Float32Array(wood.attributes.position.count * 3).fill(1), 3))
  return { wood, leaves }
}

// A reed bed's one clump: long blades that lean out from their foot.
export function reeds({ seed = 1, high = 1.3, count = 14 } = {}) {
  const random = seeded(seed)
  const [points, normals, tones] = [[], [], []]
  for (let blade = 0; blade < count; blade++) {
    const [turn, lean, tall, wide] = [random(0, 6.28), random(0.05, 0.5), high * random(0.5, 1.1), random(0.008, 0.016)]
    const [x, z] = [random(-0.16, 0.16), random(-0.16, 0.16)]
    const at = (u, side) => [x + Math.cos(turn) * lean * tall * u ** 2.4 - Math.sin(turn) * wide * side * (1 - u ** 3), tall * u * (1 - 0.25 * lean * u), z + Math.sin(turn) * lean * tall * u ** 2.4 + Math.cos(turn) * wide * side * (1 - u ** 3)]
    for (let step = 0; step < 5; step++) {
      const [u, v] = [step / 5, (step + 1) / 5]
      for (const point of [at(u, -1), at(u, 1), at(v, 1), at(u, -1), at(v, 1), at(v, -1)]) {
        points.push(...point)
        normals.push(Math.cos(turn) * 0.5, 0.8, Math.sin(turn) * 0.5)
        const light = 0.4 + 0.6 * (point[1] / high)
        tones.push(light, light, light * 0.85)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  for (const [name, list] of Object.entries({ position: points, normal: normals, color: tones })) geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, 3))
  return geometry
}
```

**`components/journey/world/water.js`**

```js
// Still water: it gives back what stands over it, broken by small ripples, and shows its depth looking down.
import * as THREE from "three"
import { Reflector } from "three/addons/objects/Reflector.js"

export function createWater(geometry, { deep = "#20302c", ripple = 1, lite } = {}) {
  const time = { value: 0 }
  const water = new Reflector(geometry, {
    textureWidth: lite ? 384 : 1024,
    textureHeight: lite ? 384 : 1024,
    multisample: lite ? 0 : 4,
    clipBias: 0.002,
    color: deep,
    shader: {
      name: "Water",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, uRipple: { value: ripple }, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 vMirror;
        varying vec3 vAt;
        #include <fog_pars_vertex>
        void main() {
          vMirror = textureMatrix * vec4( position, 1.0 );
          vAt = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
          vec4 mvPosition = viewMatrix * vec4( vAt, 1.0 );
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `
        uniform vec3 color;
        uniform sampler2D tDiffuse;
        uniform float uTime, uRipple;
        varying vec4 vMirror;
        varying vec3 vAt;
        #include <common>
        #include <fog_pars_fragment>
        // Eleven waves running eleven ways: how the surface is tipped at a place.
        vec2 tip( vec2 at ) {
          vec2 sum = vec2( 0.0 );
          for ( int i = 0; i < 11; i ++ ) {
            float turn = float( i ) * 2.3999, size = 1.4 + float( i ) * 1.15;
            vec2 way = vec2( cos( turn ), sin( turn ) );
            sum += way * cos( dot( at, way ) * size + uTime * sqrt( size ) * 1.1 + float( i ) * 1.7 ) / ( 1.0 + float( i ) * 0.32 );
          }
          return sum;
        }
        void main() {
          vec3 to = cameraPosition - vAt;
          float far = length( to );
          vec2 wave = tip( vAt.xz + 0.35 * tip( vAt.xz * 0.23 ) ) * uRipple * ( 0.35 + 0.65 * smoothstep( -1.0, 1.0, sin( vAt.x * 0.21 + uTime * 0.11 ) + sin( vAt.z * 0.17 - uTime * 0.07 ) ) );
          vec3 normal = normalize( vec3( wave.x * 0.012, 1.0, wave.y * 0.012 ) );
          vec2 uv = vMirror.xy / vMirror.w + wave * vec2( 0.0035, 0.011 ) * min( 1.0, 9.0 / far + 0.25 );
          vec3 mirrored = min( texture2D( tDiffuse, uv ).rgb, vec3( 6.0 ) );
          float glance = 0.03 + 0.97 * pow( 1.0 - max( dot( to / far, normal ), 0.0 ), 4.2 );
          gl_FragColor = vec4( mix( color, mirrored, clamp( glance, 0.0, 0.94 ) ), 1.0 );
          #include <fog_fragment>
        }`,
    },
  })
  water.material.fog = true
  water.material.uniforms.uTime = time
  water.userData.mirror = true
  return { mesh: water, time }
}
```

**`components/journey/world/air.js`**

```js
// What falls and drifts: leaves, snow, rain, dust in a beam of light, sparks, and the steam over a cup. Each is a
// card moved on the graphics card itself, round and round inside a box, so ten thousand cost one draw call.
import * as THREE from "three"
import { theme } from "../theme"
import { seeded } from "./build"

const KINDS = { // size and long in metres, fall in metres a second, sway in metres
  leaf: { shape: 0, size: 0.075, fall: 0.6, sway: 0.55, drift: 0.3, color: "#c98a2b" },
  petal: { shape: 0, size: 0.03, fall: 0.35, sway: 0.4, drift: 0.25, color: "#f3dfe2" },
  snow: { shape: 1, size: 0.018, fall: 0.8, sway: 0.3, drift: 0.2, color: "#ffffff" },
  rain: { shape: 2, size: 0.006, long: 0.42, fall: 9, drift: 0.6, color: "#cfdbe6", clear: 0.35 },
  dust: { shape: 1, size: 0.005, fall: 0.03, sway: 0.2, drift: 0.02, color: "#ffe6bf", shine: true },
  spark: { shape: 1, size: 0.011, fall: -1.5, sway: 0.4, drift: 0.2, color: "#ff9a3c", light: 9, shine: true },
}
const fog = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog)
// What the hour gives a small thing in the open: some of its sun, and some of its sky.
const hour = () => new THREE.Color(theme.sun.color).multiplyScalar(theme.sun.power * 0.15).add(new THREE.Color(theme.sky.low).multiplyScalar(theme.sky.power * 0.25))

// createDrift("leaf", { min: [x, y, z], max: [x, y, z], count: 80 }) gives { mesh, time }: set `time.value` to the
// scene's clock in `step`. The hour lights it. Under a lamp or in a room say how brightly: `light: 1` is as by day.
export function createDrift(kind, { min, max, count = 300, seed = 1, ...own }) {
  const it = { sway: 0, long: 0, clear: 1, ...KINDS[kind], ...own }
  const random = seeded(seed)
  const card = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1))
  card.setAttribute("aOwn", new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, () => random()), 4))
  card.instanceCount = count
  const time = { value: 0 }
  const mesh = new THREE.Mesh(card, new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    fog: true,
    transparent: it.shape > 0,
    depthWrite: it.shape === 0,
    blending: it.shine ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      ...fog(),
      uMin: { value: new THREE.Vector3(...min) }, uSize: { value: new THREE.Vector3(...max).sub(new THREE.Vector3(...min)) },
      uKind: { value: new THREE.Vector4(it.size, it.fall, it.sway, it.drift) }, uLong: { value: it.long }, uClear: { value: it.clear },
      uColor: { value: it.light ? new THREE.Color(it.color).multiplyScalar(it.light) : hour().multiply(new THREE.Color(it.color)) }, uTime: time,
    },
    defines: { SHAPE: it.shape },
    vertexShader: `
      attribute vec4 aOwn;
      uniform vec3 uMin, uSize;
      uniform vec4 uKind;
      uniform float uTime, uLong;
      varying vec2 vUv;
      varying float vShade;
      #include <fog_pars_vertex>
      void main() {
        vUv = uv;
        float own = aOwn.w, pace = 0.7 + 0.6 * own;
        vec3 part = aOwn.xyz;
        part.y = fract( part.y - uTime * uKind.y * pace / uSize.y );
        part.x = fract( part.x + uTime * uKind.w * pace / uSize.x );
        vec3 at = uMin + part * uSize;
        at.xz += uKind.z * vec2( sin( uTime * ( 0.6 + own ) + own * 40.0 ), cos( uTime * ( 0.5 + 0.7 * own ) + own * 70.0 ) );
        float size = uKind.x * ( 0.6 + 0.8 * fract( own * 17.0 ) ) * smoothstep( 0.0, 0.05, part.y ) * smoothstep( 1.0, 0.95, part.y );
        vShade = 1.0;
        #if SHAPE == 0
          // It turns over as it comes down.
          float a = uTime * ( 1.0 + 2.0 * own ) + own * 60.0, b = uTime * 0.8 * pace + own * 90.0;
          vec3 along = vec3( cos( b ) * cos( a ), sin( a ), sin( b ) * cos( a ) ), over = normalize( cross( along, vec3( -sin( b ), 0.3, cos( b ) ) ) );
          at += ( along * position.x * 1.7 + over * position.y ) * size;
          vShade = 0.55 + 0.6 * abs( dot( cross( along, over ), normalize( vec3( -0.5, 0.7, 0.5 ) ) ) ) + 0.35 * ( own - 0.5 );
        #else
          vec3 right = vec3( viewMatrix[ 0 ][ 0 ], viewMatrix[ 1 ][ 0 ], viewMatrix[ 2 ][ 0 ] ), up = vec3( viewMatrix[ 0 ][ 1 ], viewMatrix[ 1 ][ 1 ], viewMatrix[ 2 ][ 1 ] );
          at += right * position.x * size + ( SHAPE == 2 ? vec3( 0.0, position.y * uLong, 0.0 ) : up * position.y * size );
        #endif
        vec4 mvPosition = viewMatrix * vec4( at, 1.0 );
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uClear;
      varying vec2 vUv;
      varying float vShade;
      #include <fog_pars_fragment>
      void main() {
        vec2 to = vUv * 2.0 - 1.0;
        float shown = 1.0;
        #if SHAPE == 0
          if ( abs( to.y ) > ( 1.0 - to.x * to.x ) * ( 0.62 + 0.2 * to.x ) ) discard;
          vec3 color = uColor * vShade * ( 1.0 - 0.3 * smoothstep( 0.08, 0.0, abs( to.y ) ) );
        #else
          shown = uClear * ( SHAPE == 2 ? ( 1.0 - to.x * to.x ) * ( 1.0 - to.y * to.y ) : smoothstep( 1.0, 0.1, length( to ) ) );
          vec3 color = uColor;
        #endif
        gl_FragColor = vec4( color, shown );
        #include <fog_fragment>
      }`,
  }))
  mesh.frustumCulled = false
  mesh.userData.fine = true
  return { mesh, time }
}

// Steam over a cup, breath, the smoke of a chimney: one card that keeps its face to the camera, `tall` metres.
// It has the brightness of its `color`: a dim one in a dim room.
export function createSteam({ at, tall = 0.3, wide = 0.16, color = "#ffffff", strength = 0.3 }) {
  const time = { value: 0 }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uAt: { value: new THREE.Vector3(...at) }, uSize: { value: new THREE.Vector2(wide, tall) }, uColor: { value: new THREE.Color(color) }, uStrength: { value: strength }, uTime: time },
    vertexShader: `
      uniform vec3 uAt;
      uniform vec2 uSize;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 right = normalize( vec3( viewMatrix[ 0 ][ 0 ], 0.0, viewMatrix[ 2 ][ 0 ] ) );
        gl_Position = projectionMatrix * viewMatrix * vec4( uAt + right * position.x * uSize.x + vec3( 0.0, position.y * uSize.y, 0.0 ), 1.0 );
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uStrength, uTime;
      varying vec2 vUv;
      float hash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
      float noise( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( hash( i ), hash( i + vec2( 1, 0 ) ), f.x ), mix( hash( i + vec2( 0, 1 ) ), hash( i + 1.0 ), f.x ), f.y ); }
      void main() {
        // Two threads of it, drawn about more the higher they get.
        float up = vUv.y, shown = 0.0;
        for ( int i = 0; i < 2; i ++ ) {
          float own = float( i ) * 7.3, bend = ( noise( vec2( own, up * 2.6 - uTime * 0.55 ) ) - 0.5 ) * 0.9 * up + ( noise( vec2( own + 3.0, up * 6.0 - uTime * 0.9 ) ) - 0.5 ) * 0.3 * up;
          float off = abs( vUv.x - 0.5 - bend + ( float( i ) - 0.5 ) * 0.12 ), thick = 0.03 + 0.15 * up;
          shown += pow( smoothstep( thick, 0.0, off ), 1.6 ) * smoothstep( 0.18, 0.8, noise( vec2( off * 9.0 + own, up * 3.4 - uTime * 0.7 ) ) );
        }
        gl_FragColor = vec4( uColor, shown * uStrength * smoothstep( 0.0, 0.12, up ) * smoothstep( 1.0, 0.35, up ) );
      }`,
  }))
  mesh.frustumCulled = false
  mesh.userData.fine = true
  return { mesh, time }
}
```
