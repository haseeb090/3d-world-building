// Shade where things meet. A corner where a wall meets the floor, the ground under a table, the
// foot of a house, the gap between two crates: less of the sky's light reaches such places, and
// a world drawn without that reads as flat colour. Shadows from the sun do not give it: they
// are one direction.
//
// So the world is worked out once, as it loads, into a small block of cells (a 3D texture): how
// much of each cell is filled by something built, by the ground, by something scattered. Every
// pixel of a built thing then looks a little way out from its own surface, near and further off,
// and is darkened by what it finds there. Four reads of one texture a pixel (two in the lighter
// picture), no further pass, and nothing to work out again while the world stands still.
//
//   SETTING.shade      how deep the shade is (0 none, 1 the default, up to about 1.6)
//   SETTING.shadeBox   [x0, y0, z0, x1, y1, z1]: the part of the world it is worked out for.
//                      Left out, it is where nearly all of what was built stands.
//   SETTING.rim        how much of the sky's light glances off the edges of round and upright
//                      things (0 none, 0.2 the default)
//
// Its fineness follows from the size of that part: a room is shaded to a few centimetres, a
// valley to a few metres (where it is the feet of houses and the edge of a wood that read).
// Parts that grow in along the journey (`builder.at(t)`) are shaded by what stands round them
// and shade nothing themselves, or their shade would be there before they are.
import * as THREE from "three"

// The uniforms every shaded material shares, and how it was asked for (the scene sets these
// before any material is made). `taps`: how many times a pixel looks about it, 4 in the full
// picture, 2 in the lighter one, and none where the world is too wide for the block to be fine.
export const SHADE = {
  on: true,
  taps: 4,
  lamps: 0, // how many of the world's lamps are stopped by what stands in their way
  map: { value: null },
  min: { value: new THREE.Vector3() },
  inv: { value: new THREE.Vector3(1, 1, 1) },
  step: { value: 1 },
  reach: { value: new THREE.Vector4() },
  lod: { value: new THREE.Vector4() },
  weigh: { value: new THREE.Vector4() },
  amount: { value: 0 },
  block: { value: 1 }, // 1: the block is read; eased to 0 on a machine that cannot keep up
  rim: { value: 0.2 },
}

const BORN_LATER = -50 // a birth after this is a part that grows in on the journey (build.js)

// Where a world stands, along one axis: from its first point to its last, all but a hundredth
// at either end. A backdrop is left out (a skyline far behind a desk, hills round a courtyard):
// where the whole is more than eight times as long as the middle four fifths of its points,
// the block keeps to that middle and as much again and a half either side, so its cells are
// spent where the visitor looks.
function span(values) {
  const sorted = Float32Array.from(values).sort()
  const at = (share) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))]
  const core = at(0.9) - at(0.1)
  if (at(0.99) - at(0.01) <= core * 8) return [at(0.01), at(0.99)]
  return [Math.max(at(0.01), at(0.1) - core * 1.5), Math.min(at(0.99), at(0.9) + core * 1.5)]
}

const UP = new THREE.Vector3(0, 1, 0)
const AT = new THREE.Vector3()
const BY = new THREE.Vector3()
const EULER = new THREE.Euler()
const TINT = new THREE.Color()

// Points on the faces of a shape, `pace` apart, in the shape's own space, each with its colour:
// [x, y, z, r, g, b, x, y, z, ...]. More than `most` of them and it is walked again at a longer pace.
function pointsOn(geometry, pace, most) {
  const array = geometry.attributes.position.array
  const colours = geometry.attributes.color?.array
  const index = geometry.index?.array
  const corners = index ? index.length : array.length / 3
  const out = []
  // A tree has more leaves than there are points wanted: one leaf in so many stands for them all.
  const some = Math.max(1, Math.ceil(corners / most)) * 3
  for (let corner = 0; corner < corners; corner += some) {
    const a = (index ? index[corner] : corner) * 3
    const b = (index ? index[corner + 1] : corner + 1) * 3
    const c = (index ? index[corner + 2] : corner + 2) * 3
    const ux = array[b] - array[a]
    const uy = array[b + 1] - array[a + 1]
    const uz = array[b + 2] - array[a + 2]
    const vx = array[c] - array[a]
    const vy = array[c + 1] - array[a + 1]
    const vz = array[c + 2] - array[a + 2]
    const steps = Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)) / pace))
    const [red, green, blue] = [0, 1, 2].map((channel) => (colours ? (colours[a + channel] + colours[b + channel] + colours[c + channel]) / 3 : 0.5))
    for (let i = 0; i <= steps; i++) {
      for (let j = 0; j <= steps - i; j++) out.push(array[a] + (ux * i + vx * j) / steps, array[a + 1] + (uy * i + vy * j) / steps, array[a + 2] + (uz * i + vz * j) / steps, red, green, blue)
    }
    if (out.length > most * 6) return pointsOn(geometry, pace * 1.6, most)
  }
  return out
}

// Works the world out into cells. Plain data, so a test can hold it:
//   { data: Uint8Array (x fastest, then y, then z), dims: [nx, ny, nz], min: [x, y, z], voxel }
// `built` is the builder's geometry, `terrain` { heightAt, colourAt }, `scatter` [{ geometry, spots }].
// And, in cells of twice the size, what light does there (bounce.js):
//   { wide: [wx, wy, wz], tint: Uint8Array of [r, g, b, how full] (r, g and b as square roots),
//     glowing: the same for light of its own, or null where nothing gives any }
export function bakeShade({ built, terrain = null, scatter = [], box = null, cells = 1400000, most = 256 } = {}) {
  const points = built?.attributes.position
  if (!points?.count) return null
  const array = points.array
  const born = built.attributes.aBorn?.array
  let low
  let high
  if (box) {
    low = box.slice(0, 3)
    high = box.slice(3, 6)
  } else {
    // A sample of the points is enough to say where the world stands.
    const every = Math.max(1, Math.floor(points.count / 30000))
    const axes = [[], [], []]
    for (let index = 0; index < points.count; index += every) for (let axis = 0; axis < 3; axis++) axes[axis].push(array[index * 3 + axis])
    const spans = axes.map(span)
    low = spans.map(([from]) => from)
    high = spans.map(([, to]) => to)
  }
  const size = high.map((value, axis) => Math.max(value - low[axis], 0.001))
  // Cells of one size each way, as many as asked for, no side longer than `most`; then two
  // cells of room all round, so that what stands at the edge is shaded like the rest.
  let voxel = Math.cbrt((size[0] * size[1] * size[2]) / cells)
  voxel = Math.max(voxel, ...size.map((side) => side / (most - 4)))
  // (A side that is exactly `most - 4` cells long comes out a hair over in floating point.)
  const dims = size.map((side) => Math.max(4, Math.ceil(side / voxel - 1e-6) + 4))
  const min = low.map((value, axis) => value - (dims[axis] * voxel - size[axis]) / 2)
  const [nx, ny, nz] = dims

  // What is built: each triangle is walked at half a fine cell's pace (the fine cells are half
  // the size, eight to a cell), and a cell is as full as its fine cells are.
  const fx = nx * 2
  const fy = ny * 2
  const fz = nz * 2
  const fine = new Uint8Array(fx * fy * fz)
  const pace = voxel * 0.5 * 0.6
  const scale = 2 / voxel
  const wide = dims.map((side) => Math.ceil(side / 4) * 2)
  const [wx, wy, wz] = wide
  const sums = new Float32Array(wx * wy * wz * 4) // colour, and how many points gave it
  const shone = new Float32Array(wx * wy * wz * 3)
  let shines = false
  const colours = built.attributes.color?.array
  const glows = built.attributes.aGlow?.array
  const index = built.index?.array
  const corners = index ? index.length : points.count
  for (let corner = 0; corner < corners; corner += 3) {
    const a = (index ? index[corner] : corner) * 3
    const b = (index ? index[corner + 1] : corner + 1) * 3
    const c = (index ? index[corner + 2] : corner + 2) * 3
    if (born && born[a / 3] > BORN_LATER) continue
    const ax = (array[a] - min[0]) * scale
    const ay = (array[a + 1] - min[1]) * scale
    const az = (array[a + 2] - min[2]) * scale
    const ux = (array[b] - min[0]) * scale - ax
    const uy = (array[b + 1] - min[1]) * scale - ay
    const uz = (array[b + 2] - min[2]) * scale - az
    const vx = (array[c] - min[0]) * scale - ax
    const vy = (array[c + 1] - min[1]) * scale - ay
    const vz = (array[c + 2] - min[2]) * scale - az
    // Wholly outside on one side: nothing of it is in the block.
    if (Math.max(ax, ax + ux, ax + vx) < 0 || Math.min(ax, ax + ux, ax + vx) >= fx) continue
    if (Math.max(ay, ay + uy, ay + vy) < 0 || Math.min(ay, ay + uy, ay + vy) >= fy) continue
    if (Math.max(az, az + uz, az + vz) < 0 || Math.min(az, az + uz, az + vz) >= fz) continue
    const longest = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz))
    const [red, green, blue] = [0, 1, 2].map((channel) => (colours ? (colours[a + channel] + colours[b + channel] + colours[c + channel]) / 3 : 0.5))
    const glow = glows ? glows[a / 3] : 0
    if (glow > 0) shines = true
    // In fine cells already; a very large face is walked more coarsely than it should be, which
    // leaves it thin and never wrong.
    const steps = Math.min(1800, Math.max(1, Math.ceil(longest / (pace * scale))))
    for (let i = 0; i <= steps; i++) {
      const s = i / steps
      for (let j = 0; j <= steps - i; j++) {
        const t = j / steps
        const x = Math.floor(ax + ux * s + vx * t)
        const y = Math.floor(ay + uy * s + vy * t)
        const z = Math.floor(az + uz * s + vz * t)
        if (x < 0 || y < 0 || z < 0 || x >= fx || y >= fy || z >= fz) continue
        const cell = x + fx * (y + fy * z)
        if (fine[cell] && !glow) continue
        fine[cell] = 1
        const home = (x >> 2) + wx * ((y >> 2) + wy * (z >> 2))
        sums[home * 4] += red
        sums[home * 4 + 1] += green
        sums[home * 4 + 2] += blue
        sums[home * 4 + 3] += 1
        if (glow) {
          shone[home * 3] += red * glow
          shone[home * 3 + 1] += green * glow
          shone[home * 3 + 2] += blue * glow
        }
      }
    }
  }
  const data = new Uint8Array(nx * ny * nz)
  for (let z = 0; z < nz; z++) {
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const at = x * 2 + fx * (y * 2 + fy * z * 2)
        const full = fine[at] + fine[at + 1] + fine[at + fx] + fine[at + fx + 1] + fine[at + fx * fy] + fine[at + fx * fy + 1] + fine[at + fx * fy + fx] + fine[at + fx * fy + fx + 1]
        // A face seen from one side fills half its cell's fine cells: that is a full cell.
        if (full) data[x + nx * (y + ny * z)] = Math.min(255, full * 64)
      }
    }
  }

  // The ground is solid all the way down, and its top cell is as full as the ground is high in
  // it: a slope is smooth, with no steps to show.
  if (terrain?.heightAt) {
    for (let z = 0; z < nz; z++) {
      for (let x = 0; x < nx; x++) {
        const top = (terrain.heightAt(min[0] + (x + 0.5) * voxel, min[2] + (z + 0.5) * voxel) - min[1]) / voxel
        if (top > 0 && top < ny) {
          const [red, green, blue] = terrain.colourAt?.(min[0] + (x + 0.5) * voxel, min[2] + (z + 0.5) * voxel) || [0.25, 0.25, 0.22]
          const home = ((x >> 1) + wx * ((Math.floor(top) >> 1) + wy * (z >> 1))) * 4
          sums[home] += red * 4
          sums[home + 1] += green * 4
          sums[home + 2] += blue * 4
          sums[home + 3] += 4
        }
        for (let y = 0; y < ny && y < top; y++) {
          const at = x + nx * (y + ny * z)
          data[at] = Math.max(data[at], Math.min(255, Math.round((top - y) * 255)))
        }
      }
    }
  }

  // What is scattered (trees, rocks, chairs, the trusses of a roof): each by its own shape, set
  // down as the scene sets it down (Scatter.js). Its faces count for a little over half: a tree
  // is mostly air. Never by its outline: a truss across a hall would fill the hall.
  const matrix = new THREE.Matrix4()
  const turn = new THREE.Quaternion()
  for (const set of scatter) {
    // (Grass casts none, and would only raise the ground.)
    if (!set.geometry?.attributes.position || !set.spots?.length || set.shadow === false || set.near) continue
    const sizes = set.spots.map((spot) => (Array.isArray(spot.scale) ? Math.max(...spot.scale) : spot.scale ?? 1))
    // As many points a thing as a few million in all allow: fewer is thinner, and never wrong.
    const shape = pointsOn(set.geometry, (voxel * 0.45) / Math.max(0.001, ...sizes), Math.max(200, Math.min(60000, Math.floor(3e6 / set.spots.length))))
    for (const spot of set.spots) {
      TINT.set(spot.tint || "#ffffff")
      const by = Array.isArray(spot.scale) ? spot.scale : [spot.scale ?? 1, spot.scale ?? 1, spot.scale ?? 1]
      if (Array.isArray(spot.turn)) turn.setFromEuler(EULER.set(spot.turn[0], spot.turn[1], spot.turn[2]))
      else turn.setFromAxisAngle(UP, spot.turn || 0)
      const e = matrix.compose(AT.set(spot.at[0], spot.at[1], spot.at[2]), turn, BY.set(by[0], by[1], by[2])).elements
      for (let point = 0; point < shape.length; point += 6) {
        const x = Math.floor((e[0] * shape[point] + e[4] * shape[point + 1] + e[8] * shape[point + 2] + e[12] - min[0]) / voxel)
        const y = Math.floor((e[1] * shape[point] + e[5] * shape[point + 1] + e[9] * shape[point + 2] + e[13] - min[1]) / voxel)
        const z = Math.floor((e[2] * shape[point] + e[6] * shape[point + 1] + e[10] * shape[point + 2] + e[14] - min[2]) / voxel)
        if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue
        const cell = x + nx * (y + ny * z)
        if (data[cell] < 140) data[cell] = 140
        const home = ((x >> 1) + wx * ((y >> 1) + wy * (z >> 1))) * 4
        sums[home] += shape[point + 3] * TINT.r
        sums[home + 1] += shape[point + 4] * TINT.g
        sums[home + 2] += shape[point + 5] * TINT.b
        sums[home + 3] += 1
      }
    }
  }

  // The wide cells: the mean colour of what is in each, and how full it is. A wall one fine cell
  // thick stops the light as well as a thick one does, so half full counts as full.
  const tint = new Uint8Array(wx * wy * wz * 4)
  const glowing = shines ? new Uint8Array(wx * wy * wz * 4) : null
  for (let z = 0; z < wz; z++) {
    for (let y = 0; y < wy; y++) {
      for (let x = 0; x < wx; x++) {
        let full = 0
        for (let corner = 0; corner < 8; corner++) {
          const [cx, cy, cz] = [x * 2 + (corner & 1), y * 2 + ((corner >> 1) & 1), z * 2 + (corner >> 2)]
          if (cx < nx && cy < ny && cz < nz) full += data[cx + nx * (cy + ny * cz)]
        }
        if (!full) continue
        const home = x + wx * (y + wy * z)
        const count = sums[home * 4 + 3]
        for (let channel = 0; channel < 3; channel++) {
          tint[home * 4 + channel] = Math.round(Math.sqrt(count ? Math.min(1, sums[home * 4 + channel] / count) : 0.25) * 255)
          if (glowing) glowing[home * 4 + channel] = Math.round(Math.sqrt(count ? Math.min(1, shone[home * 3 + channel] / count / GLOW_MOST) : 0) * 255)
        }
        tint[home * 4 + 3] = Math.min(255, Math.round(full / 4))
      }
    }
  }
  return { data, dims, min, voxel, wide, tint, glowing }
}

// The most light of its own a cell can hold, against its colour.
export const GLOW_MOST = 8

// The block as a texture, and the shared uniforms set to it. Returns the texture (to dispose).
// How a pixel looks about it: how many cells out each look goes, the most metres that may be
// (shade is a matter of what stands close by: in a valley, where a cell is a metre and more,
// twenty cells up from a quay is the jib of the crane over it, and in a hall the roof, which
// would only make the whole floor darker), the level of the texture each reads, and what each
// counts for. Four looks in the full picture, two in the lighter one.
const LOOKS = {
  4: { cells: [2, 4.5, 10, 22], most: [Infinity, 2.4, 4, 6.5], lod: [0, 1, 2, 3], weigh: [0.6, 0.55, 0.42, 0.28] },
  2: { cells: [2.5, 12], most: [Infinity, 4.5], lod: [1, 3], weigh: [0.7, 0.55] },
}

export function setShade(baked, amount) {
  SHADE.amount.value = amount
  // Cells of three metres and more say nothing a pixel can use (a planet seen from orbit, a
  // range of mountains): such a world is drawn without the block, and its scattered things
  // still darken toward their feet.
  const fine = baked ? 1 - THREE.MathUtils.smoothstep(baked.voxel, 0.8, 3) : 0
  if (fine <= 0) {
    SHADE.taps = 0
    SHADE.map.value = null
    return null
  }
  const texture = new THREE.Data3DTexture(baked.data, baked.dims[0], baked.dims[1], baked.dims[2])
  texture.format = THREE.RedFormat
  texture.type = THREE.UnsignedByteType
  // Each look reads one level of the texture, never between two: half the work for the same picture.
  texture.minFilter = THREE.LinearMipmapNearestFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = true
  texture.unpackAlignment = 1
  texture.needsUpdate = true
  SHADE.map.value = texture
  SHADE.min.value.fromArray(baked.min)
  SHADE.inv.value.set(1 / (baked.dims[0] * baked.voxel), 1 / (baked.dims[1] * baked.voxel), 1 / (baked.dims[2] * baked.voxel))
  SHADE.step.value = baked.voxel
  // Each look's reach in cells, the level of the texture it reads (how wide a patch), and what
  // it counts for. A look held short of its reach by `most` counts for that much less.
  const looks = LOOKS[SHADE.taps] || LOOKS[4]
  const held = looks.cells.map((cells, index) => Math.min(1, looks.most[index] / (cells * baked.voxel)))
  const four = (values) => [0, 1, 2, 3].map((index) => values[index] ?? 0)
  SHADE.reach.value.fromArray(four(looks.cells.map((cells, index) => Math.max(looks.cells[0], cells * held[index]))))
  SHADE.lod.value.fromArray(four(looks.lod.map((lod, index) => Math.max(0, Math.round(lod + Math.log2(Math.max(looks.cells[0], looks.cells[index] * held[index]) / looks.cells[index]))))))
  // And the coarser the cells, the less any of it counts: wide of the mark is worse than faint.
  SHADE.weigh.value.fromArray(four(looks.weigh.map((weigh, index) => weigh * held[index] * fine)))
  return texture
}

// What a shaded material's fragment shader is given (style.js puts it in). A pixel looks out
// from its own surface four times, each further off and over a wider patch: the nearest finds the
// crease where two things touch, the furthest the corner of a room or the lee of a house. A thin
// wall fills little of a wide patch, so the wider reads count for more.
export const SHADE_HEAD = /* glsl */ `
  uniform highp sampler3D uShadeMap;
  uniform vec3 uShadeMin;
  uniform vec3 uShadeInv;
  uniform float uShadeStep;
  uniform vec4 uShadeReach;
  uniform vec4 uShadeLod;
  uniform vec4 uShadeWeigh;
  uniform float uShade;
  uniform float uShadeBlock;
  float journeyLook(vec3 from, float lod, float weigh, float gain) {
    return 1.0 - weigh * min(1.0, gain * textureLod(uShadeMap, from, lod).r);
  }
  float journeyShade(vec3 at, vec3 facing) {
    // A machine that cannot keep up reads none of it (Scene.js lets it go).
    if (uShadeBlock <= 0.001) return 1.0;
    vec3 p = (at - uShadeMin) * uShadeInv;
    vec3 away = facing * uShadeStep * uShadeInv;
    #if JOURNEY_SHADE > 2
      float open = journeyLook(p + away * uShadeReach.x, uShadeLod.x, uShadeWeigh.x, 1.0)
        * journeyLook(p + away * uShadeReach.y, uShadeLod.y, uShadeWeigh.y, 1.8)
        * journeyLook(p + away * uShadeReach.z, uShadeLod.z, uShadeWeigh.z, 2.4)
        * journeyLook(p + away * uShadeReach.w, uShadeLod.w, uShadeWeigh.w, 3.2);
    #elif JOURNEY_SHADE > 0
      float open = journeyLook(p + away * uShadeReach.x, uShadeLod.x, uShadeWeigh.x, 1.4)
        * journeyLook(p + away * uShadeReach.y, uShadeLod.y, uShadeWeigh.y, 2.8);
    #else
      float open = 1.0;
    #endif
    // Past the block's edge nothing is known: no shade there, and none switched on at a line.
    vec3 edge = min(p, 1.0 - p);
    float known = smoothstep(-0.01, 0.04, min(edge.x, min(edge.y, edge.z)));
    return 1.0 - uShade * uShadeBlock * (1.0 - open) * known;
  }
`

// A scattered thing is too small for the block to shade its own foot (a tree in a valley is one
// cell), so each says how far up itself every point is, 0 at its foot and 1 at its top, and the
// material darkens it toward the ground it stands on. `afloat`: it stands on nothing (a
// satellite, a fish), and is left alone.
export function footed(geometry, afloat = false) {
  if (geometry.attributes.aRise) return geometry
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox
  const points = geometry.attributes.position
  const rise = new Float32Array(points.count)
  // A sheet of paper or a rug has no foot to be darker toward.
  const flat = max.y - min.y < 0.12 * Math.max(max.x - min.x, max.z - min.z)
  for (let index = 0; index < points.count; index++) rise[index] = afloat || flat ? 1 : (points.getY(index) - min.y) / Math.max(max.y - min.y, 1e-6)
  geometry.setAttribute("aRise", new THREE.BufferAttribute(rise, 1))
  return geometry
}
