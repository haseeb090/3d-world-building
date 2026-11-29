// A builder for whatever a world is made of. Shapes are placed with a transform, each in its own
// colour, and merged into one geometry, so a whole world's fixed parts cost one draw call.
// It has no style of its own: how the result is shaded is chosen elsewhere (style.js), and what
// is built is entirely the world file's business. A building, a tree, a teacup and a mountain
// hut are all made the same way.
//
// Every shape is made standing on its own origin (its base at y = 0), then placed:
//   { at: [x, y, z], turn: radians about y, or [x, y, z] radians, scale: n or [x, y, z],
//     color: "#rrggbb", flat: true for hard facets,
//     paint: (x, y, z) => "#rrggbb" to colour it point by point (stripes, a planet, a gradient),
//     glow: 0 to 1 for light of its own (a lit window, a lantern, a sign): strongest at night }
//
// Which way a face looks decides which side is seen. A lathe profile listed from bottom to top
// faces outward. Any three.js geometry handed to `add` faces the way its own winding says: a
// surface made from (u, v) can come out inside-out, so look at it before building on it.
//
// Uses three.js only for geometry, so a world file can be loaded in Node by the tests.
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"

const ALWAYS = -100 // a birth before the journey starts: the part is simply there
const colour = new THREE.Color()
const euler = new THREE.Euler()
const quaternion = new THREE.Quaternion()
const position = new THREE.Vector3()
const scaling = new THREE.Vector3()
const pivot = new THREE.Vector3()

export function createBuilder() {
  const parts = []
  const stack = [new THREE.Matrix4()]
  let born = ALWAYS

  const place = ({ at = [0, 0, 0], turn = 0, scale = 1 } = {}) => {
    const [rx, ry, rz] = Array.isArray(turn) ? turn : [0, turn, 0]
    const [sx, sy, sz] = Array.isArray(scale) ? scale : [scale, scale, scale]
    return new THREE.Matrix4().compose(position.set(at[0], at[1], at[2]), quaternion.setFromEuler(euler.set(rx, ry, rz, "YXZ")), scaling.set(sx, sy, sz))
  }

  // Any three.js geometry, placed, coloured and kept for the merge.
  function add(geometry, options = {}) {
    const matrix = stack[stack.length - 1].clone().multiply(place(options))
    const built = geometry.index ? geometry.toNonIndexed() : geometry
    const count = built.attributes.position.count
    // Colours are worked out on the shape as it was made, before it is placed: `paint(x, y, z)`
    // sees the shape's own coordinates, so a striped tower is striped wherever it stands.
    const colours = new Float32Array(count * 3)
    const points = built.attributes.position
    colour.set(options.color || "#ffffff")
    for (let index = 0; index < count; index++) {
      if (options.paint) colour.set(options.paint(points.getX(index), points.getY(index), points.getZ(index)))
      colours.set([colour.r, colour.g, colour.b], index * 3)
    }
    built.applyMatrix4(matrix)
    if (options.flat) built.computeVertexNormals()
    pivot.setFromMatrixPosition(matrix)
    const pivots = new Float32Array(count * 3)
    for (let index = 0; index < count; index++) pivots.set([pivot.x, pivot.y, pivot.z], index * 3)
    built.setAttribute("color", new THREE.BufferAttribute(colours, 3))
    // When on the journey the part appears, and the point it grows from (style.js).
    built.setAttribute("aBorn", new THREE.BufferAttribute(new Float32Array(count).fill(born), 1))
    built.setAttribute("aPivot", new THREE.BufferAttribute(pivots, 3))
    // How much light it gives of its own: a lit window, a lantern, a sign, a screen (style.js).
    built.setAttribute("aGlow", new THREE.BufferAttribute(new Float32Array(count).fill(options.glow || 0), 1))
    built.deleteAttribute("uv")
    parts.push(built)
  }

  const api = {
    add,

    // Everything built from here on appears at `t` on the home journey's timeline, growing from
    // its own origin. Leave it alone and things are simply there.
    at(t = ALWAYS) {
      born = t
    },

    // Whatever `make` builds is placed as one thing: a chair built once, set down ten times.
    group(options, make) {
      stack.push(stack[stack.length - 1].clone().multiply(place(options)))
      make()
      stack.pop()
    },

    box(w, h, d, options) {
      add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), options)
    },

    // An upright cylinder; give two radii for a taper, and `sides` for a post of few faces.
    cylinder(top, bottom, h, options = {}) {
      add(new THREE.CylinderGeometry(top, bottom, h, options.sides || 16).translate(0, h / 2, 0), options)
    },

    cone(radius, h, options = {}) {
      add(new THREE.ConeGeometry(radius, h, options.sides || 12).translate(0, h / 2, 0), options)
    },

    // A ball, centred on its origin. `detail` 0 is a faceted stone, 2 a smooth globe.
    ball(radius, options = {}) {
      add(new THREE.IcosahedronGeometry(radius, options.detail ?? 1), options)
    },

    // A profile of [radius, height] points turned about the vertical: a vase, a lantern, a cup,
    // a column, a bell. With `sides: 4` it is a four-sided thing (see `roof`).
    lathe(profile, options = {}) {
      add(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), options.sides || 24), options)
    },

    // A flat outline of [x, z] points standing `h` high: a floor plan, a gable end, a letter.
    extrude(outline, h, options) {
      const shape = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)))
      add(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), options)
    },

    // A round section run along [x, y, z] points: a rail, a branch, a rope, a pipe.
    tube(points, radius, options = {}) {
      const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), Boolean(options.closed))
      add(new THREE.TubeGeometry(curve, points.length * 8, radius, options.sides || 8, Boolean(options.closed)), options)
    },

    // A flat sheet lying on the ground, facing up: a floor, a rug, a tabletop's inlay.
    slab(w, d, options) {
      add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), options)
    },

    // A hipped roof on a w by d plan, `rise` high, whose slopes sweep in a curve and whose eaves
    // turn up by `flare` (0 for straight slopes): temple halls, pagodas, pavilions, tents.
    roof(w, d, rise, options = {}) {
      const flare = options.flare ?? 0.18
      const profile = []
      for (let step = 0; step <= 14; step++) {
        const t = step / 14
        profile.push([Math.max(0.001, 1 - t), rise * t ** 1.7 + flare * rise * (1 - t) ** 6])
      }
      // Four sides turned about the vertical make a pyramid whose corners lie on the axes: turned
      // an eighth of a circle and stretched, its edges lie along the plan's.
      const built = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 4).rotateY(Math.PI / 4).scale(w / Math.SQRT2, 1, d / Math.SQRT2)
      add(built, { flat: true, ...options })
    },

    // A wall from one [x, z] to another, with holes left for doors and windows:
    //   openings: [{ at: metres from the start, width, sill: 0 for a door, head }]
    // `paint(x, y, z)` sees the wall's own measure: x along it from the start, y up from its base.
    wall(from, to, height, options = {}) {
      const { thick = 0.2, openings = [] } = options
      const length = Math.hypot(to[0] - from[0], to[1] - from[1])
      const turn = -Math.atan2(to[1] - from[1], to[0] - from[0])
      api.group({ at: [from[0], options.base || 0, from[1]], turn }, () => {
        const piece = (start, end, bottom, top) => {
          if (end - start > 0.001 && top - bottom > 0.001) add(new THREE.BoxGeometry(end - start, top - bottom, thick).translate((start + end) / 2, (bottom + top) / 2, 0), { color: options.color, flat: options.flat, glow: options.glow, paint: options.paint })
        }
        let along = 0
        for (const { at, width, sill = 0, head = height } of [...openings].sort((a, b) => a.at - b.at)) {
          piece(along, at, 0, height)
          piece(at, at + width, 0, sill)
          piece(at, at + width, head, height)
          along = at + width
        }
        piece(along, length, 0, height)
      })
    },

    // How many vertices have been built: a test can hold the figure.
    get vertices() {
      return parts.reduce((sum, part) => sum + part.attributes.position.count, 0)
    },

    // The one geometry, or nothing where nothing was built.
    geometry() {
      if (!parts.length) return null
      const merged = mergeGeometries(parts, false)
      merged.computeBoundingSphere()
      return merged
    },
  }
  return api
}

// A seeded random: the same world on every load, so that a test can hold its size and a note
// pinned to a tree is still pinned to it tomorrow.
export function seeded(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}
