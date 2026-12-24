// Light seen in the air: the cone under a street lamp, a projector's throw across a dark hall,
// the sun through a window, shafts falling through water. Without it a lamp is a bright spot
// and a lit patch with nothing between them; with it the air has depth.
//
// A world lists its beams in BEAMS (world.js). Each is one of three shapes:
//   { from: [x, y, z], to: [x, y, z], width: [near, far] }
//       round: a lamp, a spotlight. `from` is the source, `to` where the light ends (a little
//       past the ground it lands on), `width` how far across it is at each end, in metres.
//   { from, to, size: [w, h], grow: 20 }
//       square: a projector's throw, the light out of a doorway. `size` is its width and height
//       at the source, `grow` how many times larger it is at the far end.
//   { through: [x, y, z], size: [w, h], length: 6, turn: 0, roof: false }
//       the sun through an opening, which follows the sun wherever the hour and the palette put
//       it. `through` is the middle of the window and `size` its width and height; a window in
//       a wall that runs along x needs no `turn` (radians about y for any other wall), and
//       `roof: true` is an opening overhead (`size` then its width and depth). `length` is how
//       far the light is seen in the air. One beam a pane: a long window is several. With
//       `width` in place of `size` the shaft is round and soft: the sun through leaves, or
//       down through water.
// and any of
//   color      the light's colour (its own, like a lamp's)
//   strength   how much it shows, 0 to 1 (0.3). Less than seems right: it is air, not glass
//   when       "night" (shows as the world's own lights come on), "day" (fades as they do) or
//              "always". The sun through a window needs none: it goes when the sun is down
//   fade       how early it dies away along its length: 1 evenly, 2 mostly near its source
//
// All of a world's beams are one mesh and one draw call, added to the picture and never hiding
// anything. This file is plain geometry, so a test can hold it; Beams.js draws it.
import * as THREE from "three"

const WHEN = { night: 1, always: 0, day: -1 }
const ALONG = 8 // rings along a beam: its fading is worked out at each
const ROUND = 28
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]]

export function beamGeometry(list) {
  const position = []
  const normal = []
  const color = []
  const shape = [] // along 0..1, across 0..1, 1 where the side is flat, when
  const settings = [] // strength, fade, length
  const plane = [] // the way a window faces, for sunlight (nothing for a lamp): the sun along the wall lights no air
  const from = new THREE.Vector3()
  const axis = new THREE.Vector3()
  const right = new THREE.Vector3()
  const up = new THREE.Vector3()
  const facing = new THREE.Vector3()
  const tint = new THREE.Color()
  for (const beam of list) {
    const sunlit = Boolean(beam.through)
    from.fromArray(beam.through || beam.from)
    let length = beam.length ?? 6
    if (sunlit) {
      const turn = beam.turn || 0
      right.set(Math.cos(turn), 0, -Math.sin(turn))
      if (beam.roof) up.set(Math.sin(turn), 0, Math.cos(turn))
      else up.set(0, 1, 0)
      facing.crossVectors(right, up)
    } else {
      axis.fromArray(beam.to).sub(from)
      length = axis.length()
      if (!(length > 0)) continue
      axis.divideScalar(length)
      // Straight down has no "across" of its own: the world's x is as good as any.
      right.set(0, 1, 0).cross(axis)
      if (right.lengthSq() < 1e-6) right.set(1, 0, 0)
      right.normalize()
      up.crossVectors(axis, right)
      facing.set(0, 0, 0)
    }
    tint.set(beam.color || "#fff1d0")
    const flat = Boolean(beam.size)
    const sides = flat ? 4 : ROUND
    // A lamp's light widens from its head; the sun's is as wide all the way.
    const width = Array.isArray(beam.width) ? beam.width : [(beam.width ?? 1) * (sunlit ? 1 : 0.12), beam.width ?? 1]
    const when = WHEN[beam.when || "always"] ?? 0
    // A point on ring `ring` (0..ALONG) at corner `corner` of its outline, on the side `face`.
    const point = (ring, corner, face) => {
      const along = ring / ALONG
      let x
      let y
      let nx
      let ny
      if (flat) {
        // Sunlight keeps the window's size all the way (its rays are parallel), and its rings
        // all stand in the window: the shader carries each along the sun's own line.
        const wide = sunlit ? 1 : 1 + ((beam.grow ?? 1.3) - 1) * along
        const at = CORNERS[corner % 4]
        x = (at[0] * beam.size[0] * wide) / 2
        y = (at[1] * beam.size[1] * wide) / 2
        // A side's normal; for sunlight the way its edge runs, which the shader turns into one.
        ;[nx, ny] = (sunlit ? [[1, 0], [0, 1], [-1, 0], [0, -1]] : [[0, -1], [1, 0], [0, 1], [-1, 0]])[face % 4]
      } else {
        const angle = (corner / sides) * Math.PI * 2
        const radius = (width[0] + (width[1] - width[0]) * (sunlit ? 0 : along)) / 2
        x = Math.cos(angle) * radius
        y = Math.sin(angle) * radius
        // Outward; for sunlight the way the outline runs, which the shader turns into a normal.
        nx = sunlit ? -Math.sin(angle) : Math.cos(angle)
        ny = sunlit ? Math.cos(angle) : Math.sin(angle)
      }
      const far = sunlit ? 0 : length * along
      position.push(from.x + axis.x * far + right.x * x + up.x * y, from.y + axis.y * far + right.y * x + up.y * y, from.z + axis.z * far + right.z * x + up.z * y)
      normal.push(right.x * nx + up.x * ny, right.y * nx + up.y * ny, right.z * nx + up.z * ny)
      color.push(tint.r, tint.g, tint.b)
      settings.push(beam.strength ?? 0.3, beam.fade ?? 1.4, length)
      plane.push(facing.x, facing.y, facing.z)
      return along
    }
    if (sunlit) axis.set(0, 0, 0)
    for (let ring = 0; ring < ALONG; ring++) {
      for (let side = 0; side < sides; side++) {
        // Two triangles a side; a flat side's corners carry how far across it they are.
        for (const [dr, ds] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
          const along = point(ring + dr, side + ds, side)
          shape.push(along, ds, flat ? 1 : 0, when)
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3))
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(color, 3))
  geometry.setAttribute("aShape", new THREE.Float32BufferAttribute(shape, 4))
  geometry.setAttribute("aSetting", new THREE.Float32BufferAttribute(settings, 3))
  geometry.setAttribute("aPlane", new THREE.Float32BufferAttribute(plane, 3))
  return geometry
}
