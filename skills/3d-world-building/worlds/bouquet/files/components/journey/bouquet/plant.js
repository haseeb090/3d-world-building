// What a flower is made of: thin sheets (petals, leaves), stalks and small round things, gathered into
// one geometry. Everything is said in centimetres; the shop stands at five times life (CM).
//
// Each point carries, besides its colour, what the light needs to know (petal.js):
//   aSkin    where it lies on the picture of petal skins (public/bouquet/skins.webp: SKINS)
//   aPetal   how much light comes through, how open it is to the air on its face and on its back, and
//            how rough it is
// How open it is is worked out here once for the whole flower: the petals are counted into cells,
// and each point looks out through them a few ways. It is what makes a head of sixty white petals read
// as sixty and not as a ball.
//
// three.js for maths and geometry only, so the tests load it in Node.
import * as THREE from "three"

export const CM = 0.05
export const SKINS = ["ranunculus", "tulip", "delphinium", "daisy", "poppy", "eucalyptus", "fern", "blade", "heart", "stem", "twig", "leaf"]

const colour = new THREE.Color()
export const hex = (value) => colour.set(value).toArray()
export const blend = (a, b, t) => a.map((value, index) => value + (b[index] - value) * t)
export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value))
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
// A value read off a list evenly spaced from 0 to 1, as a smooth curve through it.
export function along(list, t) {
  const at = clamp(t) * (list.length - 1)
  const i = Math.min(list.length - 2, Math.floor(at))
  const u = at - i
  const [a, b, c, d] = [list[Math.max(0, i - 1)], list[i], list[i + 1], list[Math.min(list.length - 1, i + 2)]]
  return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u)
}

// The outline of a petal: which point of it (how far along, how far across) the point u, v of its sheet
// is. `widths` are read from its foot to its tip; its sides stop `arch` short of the tip, so that the end
// of it is a curve from side to side and has no corners.
export const outline = (widths, arch = 0.42, power = 2.5) => (u, v) => [u * (1 - arch * Math.abs(v) ** power), v * along(widths, u)]

// Where on the picture of skins a point is, across (-1 to 1) and up (0 to 1) its own one.
const seat = (skin, across, up) => {
  const cell = SKINS.indexOf(skin)
  return [((cell % 4) + 0.5 + across * 0.47) / 4, (2 - Math.floor(cell / 4) + 0.5 + (up - 0.5) * 0.95) / 3]
}

export function createPlant() {
  const list = { position: [], normal: [], color: [], aSkin: [], aPetal: [] }
  const index = []
  const stack = [new THREE.Matrix4()]
  const turned = new THREE.Matrix3()
  const p = new THREE.Vector3()
  const n = new THREE.Vector3()
  const [du, dv] = [new THREE.Vector3(), new THREE.Vector3()]

  const place = ({ at = [0, 0, 0], turn = [0, 0, 0], to, scale = 1 }) => {
    const q = new THREE.Quaternion()
    // `to`: the way its own up is turned to point.
    if (to) q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...to).normalize())
    q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(turn[0], turn[1], turn[2], "YXZ")))
    return new THREE.Matrix4().compose(new THREE.Vector3(...at), q, new THREE.Vector3(scale, scale, scale))
  }
  const put = (point, normal, tint, skin, petal) => {
    const top = stack[stack.length - 1]
    p.copy(point).applyMatrix4(top)
    n.copy(normal).applyMatrix3(turned.setFromMatrix4(top)).normalize()
    list.position.push(p.x, p.y, p.z)
    list.normal.push(n.x, n.y, n.z)
    list.color.push(...tint)
    list.aSkin.push(...skin)
    list.aPetal.push(...petal)
  }

  const api = {
    // Whatever `make` adds is placed as one thing.
    group(options, make) {
      stack.push(stack[stack.length - 1].clone().multiply(place(options)))
      make()
      stack.pop()
    },

    // A petal or a leaf: `at(u, v)` says where the point u (0 its foot, 1 its tip) and v (-1 to 1
    // across) of it stands, `tint(u, v)` its colour. `rim` gathers its cells toward its edges and its
    // tip, where a curve shows.
    sheet([rows, columns], at, { skin = "blade", through = 0.5, rough = 0.6, tint, rim = 0 }) {
      const first = list.position.length / 3
      const e = 0.004
      const get = (out, u, v) => out.set(...at(u, v))
      const point = new THREE.Vector3()
      const back = new THREE.Vector3()
      for (let row = 0; row <= rows; row++) {
        for (let column = 0; column <= columns; column++) {
          const gather = (t) => t + (Math.sin((t * Math.PI) / 2) - t) * rim
          const [u, v] = [gather(row / rows), gather((column / columns) * 2 - 1)]
          get(point, u, v)
          // A sheet that closes to a point there faces as it does a little further on.
          const [nu, nv] = [clamp(u, 0.05, 0.96), clamp(v, -0.97, 0.97)]
          get(du, nu + e, nv).sub(get(back, nu - e, nv))
          get(dv, nu, nv + e).sub(get(back, nu, nv - e))
          dv.cross(du).normalize()
          put(point, dv, tint(u, v), seat(skin, v, u), [through, 1, 1, rough])
        }
      }
      const wide = columns + 1
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const a = first + row * wide + column
          index.push(a, a + 1, a + wide, a + 1, a + wide + 1, a + wide)
        }
      }
    },

    // A stalk through a few points, `radius(u)` thick.
    stalk(points, radius, { sides = 6, steps = 10, rough = 0.55, through = 0.12, tint, skin = "stem" }) {
      const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)))
      const side = new THREE.Vector3(1, 0, 0)
      const [way, across, middle] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
      const rows = Array.from({ length: steps + 1 }, (_, step) => {
        curve.getPoint(step / steps, middle)
        curve.getTangent(step / steps, way)
        across.crossVectors(way, side).normalize()
        const other = new THREE.Vector3().crossVectors(across, way).normalize()
        return { middle: middle.clone(), across: across.clone(), other }
      })
      const first = list.position.length / 3
      const point = new THREE.Vector3()
      rows.forEach(({ middle: m, across: a, other: o }, row) => {
        const u = row / steps
        for (let column = 0; column <= sides; column++) {
          const turn = (column / sides) * Math.PI * 2
          const out = a.clone().multiplyScalar(Math.cos(turn)).addScaledVector(o, Math.sin(turn))
          put(point.copy(m).addScaledVector(out, radius(u)), out, tint(u), seat(skin, (column / sides) * 2 - 1, u), [through, 1, 1, rough])
        }
      })
      const wide = sides + 1
      for (let row = 0; row < steps; row++) {
        for (let column = 0; column < sides; column++) {
          const a = first + row * wide + column
          index.push(a, a + wide, a + 1, a + 1, a + wide, a + wide + 1)
        }
      }
    },

    // A small round thing: a bud, an anther, a seed head. `shape(up, turn)` says how far out it is, 1
    // its own size. `above`: its skin is laid on it from over it, not wrapped round.
    ball([wide, tall], { sides = 8, rings = 6, shape = () => 1, rough = 0.7, through = 0.1, tint, skin = "stem", above = false }) {
      const first = list.position.length / 3
      const where = (up, turn, out) => {
        const lean = up * Math.PI
        const by = shape(up, turn)
        return out.set(Math.sin(lean) * Math.cos(turn) * wide * by, -Math.cos(lean) * tall * by, Math.sin(lean) * Math.sin(turn) * wide * by)
      }
      const point = new THREE.Vector3()
      const [a, b, c, d] = [0, 1, 2, 3].map(() => new THREE.Vector3())
      for (let ring = 0; ring <= rings; ring++) {
        for (let side = 0; side <= sides; side++) {
          const [up, turn] = [ring / rings, (side / sides) * Math.PI * 2]
          const near = clamp(up, 0.04, 0.96)
          where(near + 0.02, turn, a).sub(where(near - 0.02, turn, b))
          where(near, turn + 0.05, c).sub(where(near, turn - 0.05, d))
          a.cross(c).normalize()
          where(up, turn, point)
          put(point, a, tint(up, turn), above ? seat(skin, point.x / wide, 0.5 + point.z / wide / 2) : seat(skin, (side / sides) * 2 - 1, up), [through, 1, 1, rough])
        }
      }
      const row = sides + 1
      for (let ring = 0; ring < rings; ring++) {
        for (let side = 0; side < sides; side++) {
          const at = first + ring * row + side
          index.push(at, at + row, at + 1, at + 1, at + row, at + row + 1)
        }
      }
    },

    // All of it, in the scene's own measure. `cell` is how fine the petals are counted (cm).
    done({ cell = 0.45, deep = 0.55 } = {}) {
      open(list, index, cell, deep)
      const geometry = new THREE.BufferGeometry()
      const sizes = { position: 3, normal: 3, color: 3, aSkin: 2, aPetal: 4 }
      for (const [name, values] of Object.entries(list)) geometry.setAttribute(name, new THREE.Float32BufferAttribute(name === "position" ? values.map((value) => value * CM) : values, sizes[name]))
      geometry.setIndex(index)
      geometry.computeBoundingSphere()
      return geometry
    },
  }
  return api
}

// How open to the air each point is, on its face and on its back. The sheets are counted into cells (how
// much petal a cell holds, for its size), and from each point six ways are looked along, four steps
// each: what stands there shuts out that share of the light.
function open({ position, normal, aPetal }, index, cell, deep) {
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  for (let at = 0; at < position.length; at++) {
    low[at % 3] = Math.min(low[at % 3], position[at])
    high[at % 3] = Math.max(high[at % 3], position[at])
  }
  const size = low.map((value, axis) => Math.max(3, Math.ceil((high[axis] - value) / cell) + 3))
  const [w, h, d] = size
  if (w * h * d > 4e6) throw new Error("a plant too large for its cells")
  const full = new Float32Array(w * h * d)
  const cellOf = (value, axis) => (value - low[axis]) / cell + 1
  const add = (x, y, z, much) => {
    const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
    const [a, b, c] = [x - i, y - j, z - k]
    for (let corner = 0; corner < 8; corner++) {
      const [e, f, g] = [corner & 1, (corner >> 1) & 1, corner >> 2]
      const [xx, yy, zz] = [i + e, j + f, k + g]
      if (xx < 0 || yy < 0 || zz < 0 || xx >= w || yy >= h || zz >= d) continue
      full[xx + w * (yy + h * zz)] += much * (e ? a : 1 - a) * (f ? b : 1 - b) * (g ? c : 1 - c)
    }
  }
  const [a, b, c, u, v] = [0, 1, 2, 3, 4].map(() => new THREE.Vector3())
  for (let at = 0; at < index.length; at += 3) {
    a.fromArray(position, index[at] * 3)
    b.fromArray(position, index[at + 1] * 3)
    c.fromArray(position, index[at + 2] * 3)
    const area = u.subVectors(b, a).cross(v.subVectors(c, a)).length() / 2
    a.add(b).add(c).divideScalar(3)
    add(cellOf(a.x, 0), cellOf(a.y, 1), cellOf(a.z, 2), area / (cell * cell))
  }
  const read = (x, y, z) => {
    const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
    if (i < 0 || j < 0 || k < 0 || i >= w - 1 || j >= h - 1 || k >= d - 1) return 0
    const [e, f, g] = [x - i, y - j, z - k]
    const at = i + w * (j + h * k)
    const row = w * h
    return (
      (((full[at] * (1 - e) + full[at + 1] * e) * (1 - f) + (full[at + w] * (1 - e) + full[at + w + 1] * e) * f) * (1 - g)) +
      (((full[at + row] * (1 - e) + full[at + row + 1] * e) * (1 - f) + (full[at + row + w] * (1 - e) + full[at + row + w + 1] * e) * f) * g)
    )
  }
  const [face, side, over, way] = [0, 1, 2, 3].map(() => new THREE.Vector3())
  const STEPS = [1.1, 2.1, 3.4, 5.2]
  for (let at = 0; at < position.length; at += 3) {
    const [x, y, z] = [cellOf(position[at], 0), cellOf(position[at + 1], 1), cellOf(position[at + 2], 2)]
    for (const back of [0, 1]) {
      face.fromArray(normal, at).multiplyScalar(back ? -1 : 1)
      side.set(Math.abs(face.y) < 0.9 ? 0 : 1, Math.abs(face.y) < 0.9 ? 1 : 0, 0).cross(face).normalize()
      over.crossVectors(face, side)
      let light = 0
      for (let turn = 0; turn < 6; turn++) {
        if (turn === 5) way.copy(face)
        else way.copy(face).multiplyScalar(0.62).addScaledVector(side, 0.78 * Math.cos(turn * 1.2566)).addScaledVector(over, 0.78 * Math.sin(turn * 1.2566))
        let shut = 0
        let last = 0
        for (const step of STEPS) {
          shut += read(x + way.x * step, y + way.y * step, z + way.z * step) * (step - last)
          last = step
        }
        light += Math.exp(-shut * deep) / 6
      }
      aPetal[(at / 3) * 4 + 1 + back] = light
    }
  }
}
