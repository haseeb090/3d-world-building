// What grows on the reef, each kind by a rule of its own, and what it is made of. Plain geometry
// (three.js and arithmetic), made once and set down by the hundred (world.js, SCATTER).
//
// Every maker gives { geometry, colours, sways }: a colour for each point, and how far the swell may
// carry it. `plant` puts it into a builder of the starter's, which turns it into something drawn.
import * as THREE from "three"
import { createBuilder, seeded } from "./build.js"
import { SURFACES } from "./surface.js"
import { STUFF } from "./surfaces.js"
import { createNoise } from "./terrain.js"

// Surfaces of its own, beside the starter's (surface.js and surfaces.js say how these are written).
Object.assign(SURFACES, {
  ripples: { span: 3.6, rough: 0.9, vary: 0.06, bump: 1, dark: 0.5, light: 1.22 },
  maze: { span: 0.62, rough: 0.62, vary: 0.12, bump: 1.5, dark: 0.55, light: 1.25, with: 0.3 },
  cups: { span: 0.2, rough: 0.68, vary: 0.1, bump: 1.4, dark: 0.45, light: 1.3 },
  scales: { span: 0.5, rough: 0.6, vary: 0.1, bump: 0.8, dark: 0.7, light: 1.3, with: 0.4 },
  mantle: { span: 0.3, rough: 0.45, vary: 0.1, bump: 0.8, dark: 0.4, light: 1.6, with: 0.4 },
  hulk: { span: 1.5, rough: 0.9, vary: 0.08, bump: 1.6, dark: 0.35, light: 1.4, with: 0.4 },
  verdigris: { span: 1.3, rough: 0.5, vary: 0.4, bump: 0.6, dark: 0.62, light: 1.12, with: 0.45 },
  crust: { span: 1.5, rough: 0.92, vary: 0.06, bump: 1.7, dark: 0.35, light: 1.45, with: 0.4 },
})
Object.assign(STUFF, {
  // Many waves of nearly one length and one way: where they fall out of step a ripple forks, as it
  // does in sand. Each is long on the side the water comes from and steep on the other.
  ripples: [0.0085, `
    float c1 = 0.0, s1 = 0.0;
    for (int i = 0; i < 26; i++) {
      vec2 own = hash(vec2(i, 3), 4.0), more = hash(vec2(i, 8), 6.0);
      float turn = (own.x - 0.5) * 0.75, size = 15.5 + (own.y - 0.5) * 4.6;
      float on = TAU * (dot(floor(vec2(sin(turn), cos(turn)) * size + 0.5), p) + more.x);
      c1 += cos(on); s1 += sin(on);
    }
    float part = atan(s1, c1) / TAU + 0.5, strong = 0.35 + 0.65 * smoothstep(0.0, 5.0, length(vec2(c1, s1)));
    float wave = smoothstep(0.0, 0.68, part) * (1.0 - smoothstep(0.7, 1.0, part));
    float grit = vn(p * 400.0, vec2(400), 3.0), broad = fbm(p * 3.0, vec2(3), 4, 7.0); vec4 c = cells(p * 70.0, vec2(70), 1.0, 5.0);
    float shell = (1.0 - smoothstep(0.1, 0.3, c.x)) * step(0.93, c.z);
    h = 0.85 * wave * strong + 0.05 * grit + 0.12 * shell; t = 0.3 + 0.5 * wave * strong + 0.24 * (grit - 0.5) + 0.4 * (broad - 0.5) + 0.4 * shell * (c.w - 0.4); r = 0.5;`],
  // Waves of one length and every way: their crests run together into a maze.
  maze: [0.035, `
    float f = 0.0;
    for (int i = 0; i < 22; i++) { vec2 own = hash(vec2(i, 5), 2.0); float turn = (float(i) + own.x) / 22.0 * 3.14159265; f += cos(TAU * (dot(floor(vec2(cos(turn), sin(turn)) * 11.0 + 0.5), p) + own.y)); }
    f /= 3.3; float ridge = smoothstep(-0.7, 0.6, f), fine = vn(p * 150.0, vec2(150), 3.0), seam = smoothstep(0.9, 1.5, f);
    h = 0.95 * ridge - 0.18 * seam + 0.05 * fine; t = two(smoothstep(0.2, 0.62, ridge), 0.3 + 0.55 * ridge - 0.3 * seam + 0.3 * (fine - 0.5)); r = 0.6;`],
  cups: [0.03, `
    vec4 c = cells(p * 11.0, vec2(11), 0.8, 1.0); float rim = smoothstep(0.14, 0.32, c.x) * (1.0 - smoothstep(0.36, 0.66, c.x)), hole = 1.0 - smoothstep(0.08, 0.26, c.x), fine = vn(p * 90.0, vec2(90), 2.0);
    h = 0.4 + 0.55 * rim - 0.4 * hole; t = 0.36 + 0.5 * rim - 0.34 * hole + 0.3 * (fine - 0.5) + 0.2 * (c.z - 0.5); r = 0.5;`],
  // A turtle's skin: dark plates with pale seams.
  scales: [0.004, `
    vec4 c = cells(p * vec2(13, 13), vec2(13), 0.8, 3.0); float seam = 1.0 - smoothstep(0.05, 0.16, c.y - c.x), fine = vn(p * 160.0, vec2(160), 2.0);
    h = 0.8 * (1.0 - seam) + 0.1 * fine; t = two(1.0 - seam, 0.45 + 0.5 * (c.z - 0.5) + 0.3 * (fine - 0.5)); r = 0.5 + 0.3 * seam;`],
  // The lips of a giant clam: spots and streaks of a second colour, each with a bright heart.
  mantle: [0.006, `
    vec2 q = p + 0.03 * vec2(gn(p * 6.0, vec2(6), 1.0), gn(p * 6.0, vec2(6), 2.0)); vec4 c = cells(q * 16.0, vec2(16), 1.0, 4.0); float spot = 1.0 - smoothstep(0.2, 0.34, c.x), heart = 1.0 - smoothstep(0.02, 0.14, c.x), fold = fbm(p * vec2(4, 12), vec2(4, 12), 3, 6.0);
    h = 0.5 * fold + 0.4 * spot; t = two(1.0 - spot * step(0.25, c.z), 0.45 + 0.8 * (fold - 0.5) + 0.6 * heart * spot); r = 0.5;`],
  // Old timber: its grain opened into furrows, bored by worms, and a crust (the second colour) that
  // comes in as beads and closes into a skin where it has had the longest.
  hulk: [0.02, `
    vec2 q = p + 0.05 * vec2(gn(p * 5.0, vec2(5), 1.0), gn(p * 5.0, vec2(5), 2.0)); float line = vn(p * vec2(5, 130), vec2(5, 130), 1.0) * 0.6 + vn(p * vec2(11, 300), vec2(11, 300), 2.0) * 0.4, wide = fbm(p * vec2(3, 9), vec2(3, 9), 4, 23.0), drift = gn(p * vec2(3, 6), vec2(3, 6), 7.0);
    float furrow = pow(1.0 - abs(gn(vec2(p.x * 3.0, p.y * 60.0 + 1.2 * drift), vec2(3, 60), 3.0)), 6.0), crack = pow(1.0 - abs(gn(vec2(p.x * 2.0, p.y * 13.0 + 0.7 * drift), vec2(2, 13), 9.0)), 22.0); vec4 c = cells(q * 120.0, vec2(120), 1.0, 5.0), k = cells(p * vec2(18, 30), vec2(18, 30), 1.0, 6.0); float hole = (1.0 - smoothstep(0.1, 0.2, k.x)) * step(0.72, k.z);
    float cover = smoothstep(-0.02, 0.26, fbm(q * 7.0, vec2(7), 6, 11.0) - 0.52 + 0.08 * crack), grown = smoothstep(0.0, 0.35, cover * 1.2 - 0.8 * c.x), bead = 1.0 - smoothstep(0.0, 0.8, c.x);
    h = mix(0.55 + 0.24 * (line - 0.5) - 0.2 * furrow - 0.5 * crack - 0.4 * hole, 0.62 + 0.14 * bead + 0.14 * cover, grown);
    t = two(1.0 - 0.85 * grown, mix(0.5 + 0.7 * (line - 0.5) - 0.24 * furrow - 0.55 * crack - 0.4 * hole + 1.1 * (wide - 0.5), 0.3 + 0.16 * bead + 0.26 * cover + 0.4 * (c.z - 0.5), grown)); r = 0.55;`],
  // Brass that has lain in the sea and been kept: green only where the water sits.
  verdigris: [0.003, `
    float m = fbm(p * 3.0 + 0.9 * vec2(gn(p * 4.0, vec2(4), 7.0), gn(p * 4.0, vec2(4), 8.0)), vec2(3), 6, 1.0), fine = fbm(p * 40.0, vec2(40), 3, 4.0), wide = fbm(p * 2.0, vec2(2), 3, 9.0);
    float bare = smoothstep(0.33, 0.43, m + 0.14 * (fine - 0.5)); h = 0.3 * fine + 0.3 * (1.0 - bare); t = two(bare, 0.5 + 0.7 * (fine - 0.5) + 0.9 * (wide - 0.5)); r = mix(0.9, 0.34, bare) + 0.4 * (wide - 0.5) + 0.2 * (fine - 0.5);`],
  // Rock that nothing has left bare: knobs, pits and turf, and over them, in small ragged sheets,
  // sponge that has spread flat (the second colour).
  crust: [0.055, `
    vec2 q = p + 0.06 * vec2(gn(p * 4.0, vec2(4), 1.0), gn(p * 4.0, vec2(4), 2.0)); float big = ridged(q * 3.0, vec2(3), 5, 3.0), middle = fbm(q * 11.0, vec2(11), 4, 21.0), fine = fbm(p * 70.0, vec2(70), 3, 9.0); vec4 c = cells(q * 17.0, vec2(17), 1.0, 5.0), k = cells(p * 100.0, vec2(100), 1.0, 6.0), m = cells(q * 42.0, vec2(42), 1.0, 8.0);
    float knob = (1.0 - smoothstep(0.05, 0.62, c.x)) * step(0.4, c.z), lump = (1.0 - smoothstep(0.0, 0.6, m.x)) * step(0.3, m.z), pit = 1.0 - smoothstep(0.05, 0.3, k.x);
    float reach = fbm(q * 10.0, vec2(10), 6, 14.0) - 0.5 + 0.2 * (big - 0.5), sheet = smoothstep(0.02, 0.17, reach + 0.12 * (middle - 0.5) + 0.05 * (0.5 - k.x)), roll = sheet * (1.0 - smoothstep(0.1, 0.24, reach));
    h = mix(0.44 * big + 0.24 * middle + 0.26 * knob + 0.2 * lump + 0.12 * fine, 0.56 + 0.14 * roll + 0.34 * (middle - 0.5) + 0.1 * lump - 0.09 * pit, sheet);
    t = two(1.0 - 0.8 * sheet, mix(-0.08 + 0.5 * big + 0.5 * middle + 0.2 * knob * c.w + 0.3 * lump * m.w + 0.7 * (fine - 0.5) - 0.16 * pit, 0.36 + 0.2 * roll + 0.8 * (middle - 0.5) + 0.12 * lump + 0.4 * (fine - 0.5) - 0.2 * pit, sheet)); r = 0.5 + 0.4 * (fine - 0.5);`],
})

const TAU = Math.PI * 2
const UP = new THREE.Vector3(0, 1, 0)
const mix = (a, b, u) => a + (b - a) * u
const smooth = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const tones = (list) => list.map((hex) => new THREE.Color(hex))
// A colour from a list of them, 0 at the first and 1 at the last.
const along = (list, u, out = new THREE.Color()) => {
  const at = Math.min(0.9999, Math.max(0, u)) * (list.length - 1)
  return out.copy(list[Math.floor(at)]).lerp(list[Math.floor(at) + 1], at % 1)
}
const vec = (x, y, z) => new THREE.Vector3(x, y, z)

// Triangles put together point by point.
export function growth() {
  const [points, normals, colours, sways, uvs] = [[], [], [], [], []]
  const put = ({ at, normal, colour, sway = 0, uv = [0, 0] }) => {
    points.push(at.x, at.y, at.z)
    normals.push(normal.x, normal.y, normal.z)
    colours.push(colour.r, colour.g, colour.b)
    sways.push(sway)
    uvs.push(uv[0], uv[1])
  }
  const api = {
    count: () => sways.length,
    sway: (at) => sways[at],
    tri: (a, b, c) => (put(a), put(b), put(c)),
    quad: (a, b, c, d) => (api.tri(a, b, c), api.tri(a, c, d)),
    // Rings of points, each joined to the next.
    rows(rows) {
      for (let row = 0; row < rows.length - 1; row++) {
        const [low, high] = [rows[row], rows[row + 1]]
        for (let k = 0; k < low.length; k++) {
          const next = (k + 1) % low.length
          api.quad(low[k], low[next], high[next], high[k])
        }
      }
    },
    // A limb along a line of points: `r(u)` thick, `colour(u, at)`, `sway(u, at)`, its end rounded off.
    limb(line, { r, sides = 6, colour, sway = () => 0, blunt = 0.9 }) {
      const last = line.length - 1
      const way = vec()
      const side = vec()
      const over = vec()
      let long = 0
      const rows = line.map((at, step) => {
        way.subVectors(line[Math.min(last, step + 1)], line[Math.max(0, step - 1)]).normalize()
        if (!step) side.set(way.z, way.x, way.y)
        side.addScaledVector(way, -side.dot(way)).normalize()
        over.crossVectors(way, side)
        if (step) long += at.distanceTo(line[step - 1])
        const u = step / last
        const thick = r(u)
        const [c, s] = [colour(u, at), sway(u, at)]
        return Array.from({ length: sides }, (_, k) => {
          const a = (k / sides) * TAU
          const normal = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(over, Math.sin(a))
          return { at: at.clone().addScaledVector(normal, thick), normal, colour: c, sway: s, uv: [a * thick, long] }
        })
      })
      api.rows(rows)
      if (!blunt) return
      const end = rows[last]
      const top = { ...end[0], at: line[last].clone().addScaledVector(way, r(1) * blunt), normal: way.clone(), colour: colour(1.05, line[last]) }
      for (let k = 0; k < sides; k++) api.tri(end[k], end[(k + 1) % sides], top)
    },
    // A small spike: three faces, for what is set down by the hundred on one coral.
    spike(at, way, { r, long, foot, tip, sway = 0 }) {
      const side = vec(way.y, way.z, way.x).cross(way).normalize()
      const over = vec().crossVectors(way, side)
      const top = { at: at.clone().addScaledVector(way, long), normal: way, colour: tip, sway: sway * 1.4, uv: [0, long] }
      const base = [0, 1, 2].map((k) => {
        const normal = side.clone().multiplyScalar(Math.cos((k / 3) * TAU)).addScaledVector(over, Math.sin((k / 3) * TAU))
        return { at: at.clone().addScaledVector(normal, r), normal: normal.multiplyScalar(0.8).addScaledVector(way, 0.5).normalize(), colour: foot, sway, uv: [k * r, 0] }
      })
      for (let k = 0; k < 3; k++) api.tri(base[k], base[(k + 1) % 3], top)
    },
    done() {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
      geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3))
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2))
      return { geometry, colours, sways }
    },
  }
  return api
}

// Into a builder, its pattern measured in metres along the thing itself.
export function plant(b, { geometry, colours, sways }, options) {
  b.add(geometry, { wrap: { u: 1, v: 1, ends: true }, colours, sways, ...options })
}
export function made(grown, options, sway = false) {
  const b = createBuilder({ sway })
  plant(b, grown, options)
  return b.geometry()
}

// Staghorn: a stem goes out and up, bends toward the light, and forks two or three times, each limb a
// little shorter and thinner than the one it left. New growth at the tips is pale.
export function staghorn({ seed = 1, tall = 0.75, wide = 1.1, stems = 12, forks = 3, sides = 5, steps = 2, thick = 0.0165, colours = ["#3d2411", "#b06a1c", "#e8b04a", "#fff3cf"] } = {}) {
  const random = seeded(seed * 4157 + 3)
  const between = (a, b) => mix(a, b, random())
  const g = growth()
  const [foot, body, high, tip] = tones(colours)
  const grow = (from, way, r, long, left) => {
    const up = way.clone().lerp(UP, 0.42).normalize()
    const line = [from]
    for (let step = 1; step <= steps; step++) {
      const u = step / steps
      const bend = way.clone().lerp(up, u).normalize()
      line.push(line[step - 1].clone().addScaledVector(bend, long / steps).add(vec(between(-1, 1), 0, between(-1, 1)).multiplyScalar(r * 0.35)))
    }
    const colour = (u, at) => {
      const c = foot.clone().lerp(body, smooth(0, tall * 0.42, at.y)).lerp(high, smooth(tall * 0.3, tall * 1.15, at.y) * 0.8)
      return left ? c : c.lerp(tip, smooth(0.45, 1, u))
    }
    g.limb(line, { r: (u) => r * mix(1, left ? 0.8 : 0.52, u), sides, colour })
    if (!left) return
    const count = random() < 0.6 ? 3 : 2
    for (let index = 0; index < count; index++) {
      const u = index ? between(0.42, 0.95) : 1
      const at = line[steps - 1].clone().lerp(line[steps], index ? 0 : 1)
      if (index) at.copy(line[0]).lerp(line[steps], u)
      const turn = random() * TAU
      const out = vec(Math.cos(turn), 0, Math.sin(turn))
      const next = up.clone().multiplyScalar(index ? 0.66 : 1).addScaledVector(out, index ? 0.72 : 0.28)
      next.y = Math.max(next.y, 0.12)
      grow(at, next.normalize(), r * 0.84, long * between(0.7, 0.98), left - 1)
    }
  }
  for (let stem = 0; stem < stems; stem++) {
    const out = Math.sqrt((stem + 0.5) / stems)
    const turn = stem * 2.39996 + between(-0.3, 0.3)
    const lean = vec(Math.cos(turn) * out, 0, Math.sin(turn) * out)
    grow(lean.clone().multiplyScalar(wide * 0.27), lean.clone().multiplyScalar(1.05).add(vec(0, between(0.55, 0.85), 0)).normalize(), thick * between(0.9, 1.15), tall * between(0.3, 0.42), forks)
  }
  return g.done()
}

// Table coral: plates on short stalks, one over another, each crowded with little upright branches and
// fringed with those that grow outward. It spreads flat to take the light, and shades what is under it.
export function table({ seed = 1, wide = 1.7, tiers = 3, rise = 0.27, twigs = 520, colours = ["#6a4322", "#9a5a22", "#d9963c", "#ffe6ac"] } = {}) {
  const random = seeded(seed * 2857 + 9)
  const between = (a, b) => mix(a, b, random())
  const noise = createNoise(seed + 40)
  const g = growth()
  const [under, body, high, tip] = tones(colours)
  let from = vec(0, -0.12, 0)
  for (let tier = 0; tier < tiers; tier++) {
    const r = (wide / 2) * (1 - 0.2 * tier) * between(0.88, 1.08)
    const middle = vec(tier ? between(-0.24, 0.24) * wide : 0, rise * (tier + 1) * between(0.92, 1.08), tier ? between(-0.24, 0.24) * wide : 0)
    const tilt = [between(-0.1, 0.1), between(-0.1, 0.1)]
    const edge = (a) => r * (0.74 + 0.5 * noise(Math.cos(a) * 1.4 + 5 + tier * 3, Math.sin(a) * 1.4 + 5) + 0.05 * Math.sin(a * 9 + tier))
    const at = (share, a, off = 0) => {
      const [x, z] = [Math.cos(a) * edge(a) * share, Math.sin(a) * edge(a) * share]
      return vec(middle.x + x, middle.y + 0.13 * r * share * share + x * tilt[0] + z * tilt[1] + off, middle.z + z)
    }
    const spokes = 34
    const ring = (share, off, colour, facing) => Array.from({ length: spokes }, (_, k) => {
      const a = (k / spokes) * TAU
      const point = at(share, a, off)
      return { at: point, normal: vec(Math.cos(a) * 0.25 * facing, facing, Math.sin(a) * 0.25 * facing).normalize(), colour, uv: [point.x, point.z] }
    })
    const lit = [0.02, 0.4, 0.75, 1].map((share) => ring(share, 0, along([body, high], share), 1))
    g.rows(lit)
    // Underneath it thickens toward the stalk.
    g.rows([ring(1, 0, high, -1), ring(0.97, -0.022, body, -1), ring(0.6, -0.04, under, -1), ring(0.12, -0.13, under, -1)])
    g.limb([from, from.clone().lerp(middle, 0.5).add(vec(0, 0.02, 0)), middle.clone().add(vec(0, -0.05, 0))], { r: (u) => 0.085 - 0.03 * Math.sin(u * Math.PI), sides: 7, colour: () => under, blunt: 0 })
    from = middle.clone()
    const count = Math.round(twigs * (r / 0.85) ** 2)
    for (let twig = 0; twig < count; twig++) {
      const share = Math.sqrt((twig + 0.5) / count) * 1.03
      const a = twig * 2.39996 + between(-0.12, 0.12)
      const out = smooth(0.72, 1.03, share)
      const way = vec(Math.cos(a) * (0.12 + 1.5 * out), 1 - 0.55 * out, Math.sin(a) * (0.12 + 1.5 * out)).normalize()
      const shade = along([body, high], share + between(-0.3, 0.2))
      g.spike(at(Math.min(share, 0.995), a, -0.006), way, { r: between(0.012, 0.017), long: between(0.036, 0.062), foot: shade, tip: shade.clone().lerp(tip, between(0.55, 1)) })
    }
  }
  return g.done()
}

// A round head: brain coral with its maze of grooves, or a star coral with its cups. A little lumpy,
// and overhanging at its foot. Its pattern is spread from the crown, so it has no seam.
export function head({ seed = 1, wide = 1, tall = 0.7, lumps = 0.16, fine = [15, 34], colours = ["#2c3a14", "#8d9a34", "#d3c04e"] } = {}) {
  const noise = createNoise(seed + 11)
  const g = growth()
  const list = tones(colours)
  const [rows, spokes] = fine
  const place = (u, a) => {
    const down = u * 1.9
    const [x, y, z] = [Math.sin(down) * Math.cos(a), Math.cos(down), Math.sin(down) * Math.sin(a)]
    const lump = 1 + lumps * 2 * (noise(x * 1.7 + 7 + y, z * 1.7 + 7 - y) - 0.5) + lumps * (noise(x * 4 + 3, z * 4 + y * 3 + 9) - 0.5)
    return vec((x * wide * lump) / 2, y * tall * lump * 0.75 + tall * 0.25, (z * wide * lump) / 2)
  }
  const grid = Array.from({ length: rows + 1 }, (_, row) => Array.from({ length: spokes }, (_, k) => {
    const u = row / rows
    const a = (k / spokes) * TAU
    const at = place(u, a)
    const normal = vec().crossVectors(place(u, a + 0.04).sub(place(u, a - 0.04)), place(Math.min(1, u + 0.02), a).sub(place(Math.max(0, u - 0.02), a)))
    if (normal.lengthSq() < 1e-14) normal.copy(UP)
    const reach = (u * 1.9 * wide) / 2
    return { at, normal: normal.normalize(), colour: along(list, smooth(-0.1, 1, at.y / tall)), uv: [Math.cos(a) * reach, Math.sin(a) * reach] }
  }))
  g.rows(grid)
  return g.done()
}

// A sea fan: a flat net that grows outward from one foot, each new row of knots set in the gaps of the
// row before and tied to both its neighbours there. A knot feeds all that grew from it, so the veins
// thicken by themselves toward the foot. It stands across the swell.
export function fan({ seed = 1, tall = 1.15, wide = 1.3, cell = 0.043, line = 0.0034, colours = ["#5e5650", "#c8c0b8", "#ffffff"] } = {}) {
  const random = seeded(seed * 911 + 5)
  const between = (a, b) => mix(a, b, random())
  const noise = createNoise(seed + 90)
  const g = growth()
  const list = tones(colours)
  // A knot's place on a sheet that is not quite flat, by its angle from upright and its way out.
  const place = ({ a, out }) => {
    const x = Math.sin(a) * out * (wide / 1.44)
    const y = Math.cos(a) * out * tall
    return vec(x, y, 0.2 * wide * (noise(x * 1.6 + 5, y * 1.6 + seed) - 0.5) + 0.14 * x * x)
  }
  const rim = (a) => (0.72 + 0.42 * noise(a * 2.4 + 9, seed * 3.1)) * (0.62 + 0.38 * Math.cos(a * 0.92)) - 0.12 * smooth(0.62, 0.8, noise(a * 6 + 4, seed + 0.5))
  let row = [{ a: 0, out: 0.1, load: 1 }]
  const knots = [...row]
  const ties = []
  for (let round = 0; round < 40 && row.length; round++) {
    const out = 0.1 + (round + 1) * (cell / tall) * 0.86
    const open = 1.16 * smooth(-0.02, 0.24, out)
    const count = Math.max(2, Math.round((2 * open * out * tall) / cell))
    const next = Array.from({ length: count }, (_, index) => {
      const a = mix(-open, open, (index + 0.5 + (round % 2 ? 0.25 : -0.25)) / count) + (between(-0.3, 0.3) * cell) / (out * tall)
      return { a, out: out + (between(-0.28, 0.28) * cell) / tall, load: 1 }
    }).filter(({ a, out: reach }) => reach < rim(a))
    const kept = next.filter((knot) => {
      const [one, two] = [...row].sort((p, q) => Math.abs(p.a - knot.a) - Math.abs(q.a - knot.a))
      const reach = (point) => Math.abs(point.a - knot.a) * out * tall
      if (reach(one) > cell * 2.4) return false
      knot.from = one
      // Of two as near, the one that is already the stouter: that is how veins come about.
      if (two && reach(two) < cell * 1.5) {
        ties.push([two, knot])
        if (two.vein > one.vein) [ties[ties.length - 1][0], knot.from] = [one, two]
      }
      knot.vein = knot.from.vein ?? random()
      return true
    })
    knots.push(...kept)
    row = kept
  }
  for (let index = knots.length - 1; index > 0; index--) knots[index].from.load += knots[index].load
  const rib = (one, two, thin) => {
    const [p, q] = [place(one), place(two)]
    const across = vec(-(q.y - p.y), q.x - p.x, 0).normalize()
    const end = (knot, at, sign) => {
      const w = line * (thin ? 1 : 1 + 13 * ((knot === one ? two.load : two.load * 0.9) / knots.length) ** 0.55)
      const u = knot.out
      return { at: at.clone().addScaledVector(across, w * sign), normal: vec(across.x * sign * 0.6, across.y * sign * 0.6, 0.8).normalize(), colour: along(list, u * 0.95 + 0.3 * (noise(at.x * 5 + 3, at.y * 5) - 0.5)), sway: 0.07 * tall * u * u }
    }
    g.quad(end(one, p, -1), end(one, p, 1), end(two, q, 1), end(two, q, -1))
  }
  rib({ a: 0, out: 0 }, knots[0])
  for (const knot of knots) if (knot.from) rib(knot.from, knot)
  for (const [one, two] of ties) rib(one, two, true)
  return g.done()
}

// Leaf coral: thin sheets that stand up round one foot in a whorl, their rims waved and pale.
export function leaves({ seed = 1, sheets = 9, wide = 0.75, tall = 0.36, colours = ["#1f2c10", "#5c7a1e", "#b2b42c", "#fbf6a6"] } = {}) {
  const random = seeded(seed * 1777 + 5)
  const between = (a, b) => mix(a, b, random())
  const g = growth()
  const list = tones(colours)
  const [across, up] = [16, [0, 0.5, 0.93, 1]] // the last of its rows is the pale rim it grows by
  for (let sheet = 0; sheet < sheets; sheet++) {
    const out = Math.sqrt((sheet + 0.4) / sheets)
    const turn = sheet * 2.39996 + between(-0.3, 0.3)
    const span = between(1.1, 1.9)
    const [phase, waves, high] = [random() * 6, between(1.4, 2.2), tall * between(0.7, 1.1) * (1 - 0.35 * out)]
    const place = (u, v) => {
      const a = turn + (u - 0.5) * span
      const edge = 1 - 0.35 * (2 * u - 1) ** 4
      const r = (wide / 2) * (0.12 + 0.3 * out + v * (0.24 + 0.52 * out)) + v * v * (0.045 * Math.sin(u * waves * 6.28 + phase) + 0.03 * Math.sin(u * waves * 12.56 + phase * 3))
      return vec(Math.cos(a) * r, high * edge * v ** (0.75 + 0.5 * out) - 0.04 + v * (0.03 * Math.sin(u * waves * 6.28 + phase + 1.2) + 0.025 * Math.sin(u * waves * 12.56 + phase * 2)), Math.sin(a) * r)
    }
    const point = (i, k) => {
      const [u, v] = [i / across, up[k]]
      const at = place(u, v)
      const normal = place(Math.min(1, u + 0.03), v).sub(place(Math.max(0, u - 0.03), v)).cross(place(u, Math.min(1, v + 0.04)).sub(place(u, Math.max(0, v - 0.04)))).normalize()
      // Lit from its inner side, whichever is seen.
      if (normal.dot(vec(-at.x, wide, -at.z)) < 0) normal.negate()
      return { at, normal, colour: list[k], uv: [u * span * wide * 0.4, v * high * 1.4] }
    }
    for (let i = 0; i < across; i++) for (let k = 0; k < up.length - 1; k++) g.quad(point(i, k), point(i + 1, k), point(i + 1, k + 1), point(i, k + 1))
  }
  return g.done()
}

// Tube sponges: a clump from one foot, each widening a little, bent toward the open, hollow.
export function sponge({ seed = 1, tubes = 7, tall = 0.75, r = 0.062, colours = ["#7a3a08", "#e0901a", "#ffd257"], inside = "#2a1004" } = {}) {
  const random = seeded(seed * 1361 + 7)
  const between = (a, b) => mix(a, b, random())
  const g = growth()
  const list = tones(colours)
  const dark = new THREE.Color(inside)
  for (let tube = 0; tube < tubes; tube++) {
    const turn = tube * 2.39996
    const out = Math.sqrt(tube / tubes)
    const long = tall * between(0.5, 1) * (1 - 0.35 * out)
    const thick = r * between(0.8, 1.15)
    const lean = vec(Math.cos(turn) * out, 0, Math.sin(turn) * out)
    const line = Array.from({ length: 7 }, (_, step) => {
      const u = step / 6
      return lean.clone().multiplyScalar(0.11 + long * 0.42 * u * u ** 0.4).add(vec(0.012 * Math.sin(u * 5 + tube), long * u - 0.06, 0.012 * Math.cos(u * 4 + tube * 2)))
    })
    const shape = (u) => thick * (0.72 + 0.34 * u + 0.05 * Math.sin(u * 13 + tube) + 0.12 * smooth(0.85, 1, u))
    g.limb(line, { r: shape, sides: 11, colour: (u) => along(list, u * u * 0.9 + between(0, 0.05)), blunt: 0 })
    // Over the lip and down inside, into the dark.
    const way = line[6].clone().sub(line[5]).normalize()
    const side = vec(way.z, way.x, way.y).cross(way).normalize()
    const over = vec().crossVectors(way, side)
    const ring = (radius, off, colour, up) => Array.from({ length: 11 }, (_, k) => {
      const a = (k / 11) * TAU
      const round = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(over, Math.sin(a))
      return { at: line[6].clone().addScaledVector(round, radius).addScaledVector(way, off), normal: round.clone().multiplyScalar(-1 + up).addScaledVector(way, up + 0.1).normalize(), colour, uv: [a * radius, off] }
    })
    const lip = shape(1)
    g.rows([ring(lip, 0, list[2], 1), ring(lip * 0.9, 0.014, list[2], 0.9), ring(lip * 0.76, 0, list[1], 0.4), ring(lip * 0.68, -0.09, dark, 0), ring(0.004, -0.2, dark, 0)])
  }
  return g.done()
}

// Soft coral: stout clear stems from one foot that fork into a crown, every twig carrying a floret of
// `dense` polyps. In greys: each one set down is given its own colour (`tint`).
export function softTree({ seed = 1, tall = 0.62, stems = 3, dense = 6, trunk = ["#a89c90", "#e6ddd2"], polyps = ["#4c4a4a", "#c4c0bc", "#ffffff"] } = {}) {
  const random = seeded(seed * 773 + 21)
  const between = (a, b) => mix(a, b, random())
  const g = growth()
  const [stalk, bright] = [tones(trunk), tones(polyps)]
  const sway = (at) => 0.13 * tall * (Math.max(0, at.y) / tall) ** 2
  const ball = (index, count) => {
    const y = 1 - ((index + 0.5) / count) * 1.75
    const flat = Math.sqrt(Math.max(0, 1 - y * y))
    return vec(Math.cos(index * 2.39996) * flat, y, Math.sin(index * 2.39996) * flat)
  }
  const floret = (at, way, r) => {
    for (let index = 0; index < dense; index++) {
      const out = ball(index, dense).addScaledVector(way, 0.35).normalize()
      const colour = along(bright, 0.12 + 0.5 * (at.y / tall) + 0.3 * out.y + between(-0.08, 0.08))
      g.spike(at.clone().addScaledVector(out, r * 0.5), out, { r: (r * 1.25) / Math.sqrt(dense), long: r * between(0.65, 1), foot: colour.clone().multiplyScalar(0.5), tip: colour, sway: sway(at) })
    }
  }
  const grow = (from, way, r, long, left) => {
    const end = from.clone().addScaledVector(way, long)
    const middle = from.clone().lerp(end, 0.5).add(vec(between(-1, 1), between(0, 0.6), between(-1, 1)).multiplyScalar(long * 0.1))
    g.limb(left ? [from, middle, end] : [from, end], { r: (u) => r * mix(1, 0.7, u), sides: left > 1 ? 6 : 3, colour: (u, at) => along(stalk, at.y / tall), sway: (u, at) => sway(at) })
    if (!left) return void [0.5, 1].forEach((u) => floret(from.clone().lerp(end, u), way, 0.05 * tall ** 0.5 * between(0.75, 1.2)))
    const count = left > 1 ? 4 : 3
    for (let index = 0; index < count; index++) {
      const turn = index * 2.39996 + random()
      const next = way.clone().multiplyScalar(0.55).add(vec(Math.cos(turn) * 0.8, 0.22, Math.sin(turn) * 0.8)).normalize()
      grow(from.clone().lerp(end, mix(0.45, 1, index / (count - 1))), next, r * 0.5, long * between(0.4, 0.62), left - 1)
    }
  }
  for (let stem = 0; stem < stems; stem++) {
    const turn = stem * 2.39996 + random()
    const lean = vec(Math.cos(turn) * 0.42, 1, Math.sin(turn) * 0.42).normalize()
    grow(vec(lean.x * 0.06, -0.03, lean.z * 0.06), lean, 0.05 * tall ** 0.6, tall * 0.44 * (1 - 0.22 * stem), 2)
  }
  return g.done()
}

// Blunt fingers from one foot: a leather coral, a finger coral, and, small, the growth that fills
// every gap between the large ones.
export function fingers({ seed = 1, count = 22, tall = 0.34, wide = 0.42, r = 0.024, sides = 6, steps = 3, free = 0.05, colours = ["#1c3a2e", "#3f8f6a", "#b9d98a"] } = {}) {
  const random = seeded(seed * 631 + 13)
  const between = (a, b) => mix(a, b, random())
  const g = growth()
  const list = tones(colours)
  for (let index = 0; index < count; index++) {
    const out = Math.sqrt((index + 0.3) / count)
    const turn = index * 2.39996 + between(-0.4, 0.4)
    const long = tall * between(0.6, 1.05) * (1 - 0.3 * out)
    const lean = vec(Math.cos(turn), 0, Math.sin(turn)).multiplyScalar(out)
    const line = Array.from({ length: steps + 1 }, (_, step) => {
      const u = step / steps
      return lean.clone().multiplyScalar((wide / 2) * (0.5 + 0.62 * u ** 0.8)).add(vec(0, long * u - 0.03, 0))
    })
    const thick = r * between(0.8, 1.2)
    g.limb(line, { r: (u) => thick * (1.05 - 0.3 * u), sides, colour: (u) => along(list, u * between(0.85, 1)), sway: (u) => free * tall * u * u })
  }
  return g.done()
}

// Weed: ribbons that stream up from one foot and lean with the swell.
export function weed({ seed = 1, blades = 8, tall = 0.9, colours = ["#2c2a0c", "#6f6a1c", "#b99a34"] } = {}) {
  const random = seeded(seed * 419 + 3)
  const between = (a, b) => mix(a, b, random())
  const g = growth()
  const list = tones(colours)
  for (let blade = 0; blade < blades; blade++) {
    const [turn, long, wide, phase] = [random() * TAU, tall * between(0.5, 1.1), between(0.012, 0.024), random() * 6]
    const out = vec(Math.cos(turn), 0, Math.sin(turn))
    const across = vec(-out.z, 0, out.x)
    const row = (u) => {
      const at = out.clone().multiplyScalar(0.03 + long * 0.3 * u * u).add(vec(0, long * (u - 0.12 * u * u) - 0.03, 0)).addScaledVector(across, 0.05 * long * Math.sin(u * 5 + phase))
      const w = wide * (0.35 + Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.6) * (u > 0.98 ? 0.1 : 1)
      return [-1, 1].map((side) => ({ at: at.clone().addScaledVector(across, side * w).addScaledVector(out, 0.35 * w * Math.sin(u * 14 + phase + side)), normal: out.clone().multiplyScalar(0.8).add(vec(0, 0.5, 0)).normalize(), colour: along(list, u), sway: 0.3 * long * u * u }))
    }
    for (let k = 0; k < 7; k++) {
      const [low, high] = [row(k / 7), row((k + 1) / 7)]
      g.quad(low[0], low[1], high[1], high[0])
    }
  }
  return g.done()
}

// An anemone: a low foot, and arms round its mouth, each swollen at its tip. How far along its arm
// each point is, and which arm, go with it (aArm), for the shader that moves them (Life.js).
export function anemone({ seed = 1, count = 104, wide = 0.5, long = 0.25, colours = ["#24382a", "#6f8f3e", "#d8d58a", "#3fb6c8"] } = {}) {
  const random = seeded(seed * 367 + 31)
  const between = (a, b) => mix(a, b, random())
  const g = growth()
  const list = tones(colours)
  const arms = []
  const mark = (own) => { for (let at = arms.length / 2; at < g.count(); at++) arms.push(g.sway(at), own) }
  g.rows([[0.001, 0.09, 1], [0.6, 0.085, 0.9], [0.86, 0.03, 0.4], [0.78, -0.05, -0.2]].map(([r, y, up]) => Array.from({ length: 12 }, (_, k) => {
    const [x, z] = [Math.cos((k / 12) * TAU), Math.sin((k / 12) * TAU)]
    return { at: vec((x * r * wide) / 2, y, (z * r * wide) / 2), normal: vec(x * (1 - Math.abs(up)), up, z * (1 - Math.abs(up))).normalize(), colour: list[1].clone().multiplyScalar(0.55) }
  })).reverse())
  mark(0)
  for (let index = 0; index < count; index++) {
    const out = Math.sqrt((index + 2) / (count + 2))
    const turn = index * 2.39996
    const lean = vec(Math.cos(turn), 0, Math.sin(turn))
    const reach = long * between(0.75, 1.1)
    const from = lean.clone().multiplyScalar((wide / 2) * out * 0.8).add(vec(0, 0.085 - 0.06 * out ** 6, 0))
    const line = [0, 0.3, 0.6, 0.84, 0.95].map((u) => from.clone().addScaledVector(lean, reach * out * (0.35 * u + 0.75 * u * u)).add(vec(0, reach * (u - (0.42 * out + 0.4 * out ** 8) * u * u), 0)))
    const thick = [1, 0.86, 0.72, 0.78, 0.94]
    g.limb(line, { r: (u) => 0.0094 * thick[Math.round(u * 4)], sides: 6, colour: (u) => along(list, u ** 2.4), sway: (u) => u, blunt: 0.75 })
    mark(random())
  }
  return { ...g.done(), arms: new Float32Array(arms) }
}

// A star on the rock: five arms that lie as the ground does.
export function star({ r = 0.12, colours = ["#0a2f8f", "#2f7ff0"] } = {}) {
  const g = growth()
  const list = tones(colours)
  for (let arm = 0; arm < 5; arm++) {
    const a = (arm / 5) * TAU + 0.08 * Math.sin(arm * 5)
    const bend = 0.12 * Math.sin(arm * 7 + 1)
    g.limb([0.02, 0.35, 0.7, 1].map((u) => vec(Math.cos(a + bend * u * u) * r * u, 0.014, Math.sin(a + bend * u * u) * r * u)), { r: (u) => r * (0.2 - 0.07 * u), sides: 7, colour: (u) => along(list, 0.4 + 0.6 * u), blunt: 0.8 })
  }
  return g.done()
}

// A giant clam: two shells thrown into deep folds, gaping, and between them the lips of the mantle.
// Gives the shells and the mantle apart.
export function clam({ long = 0.62, folds = 5 } = {}) {
  const [shells, mantle] = [growth(), growth()]
  const chalk = tones(["#6a5a34", "#b8a468", "#efe3b4"])
  const flesh = tones(["#04243e", "#0a5a9a", "#17a0c8"])
  const wave = (a) => Math.cos((a / 1.25) * Math.PI * folds)
  // u from the hinge's one end to the other, v from the hinge out to the lip.
  const place = (side, u, v, inside = 0) => {
    const a = (u * 2 - 1) * 1.25
    const r = (long / 2) * v * (1 + 0.13 * v * wave(a)) * (0.86 + 0.24 * Math.abs(Math.sin(a)))
    const out = 0.2 * long * Math.sin(Math.min(1, v * 0.93) * Math.PI) ** 0.8 + 0.05 * long * v * v * wave(a) + 0.13 * long * v
    return vec(side * (out - inside), r * Math.cos(a) * 1.05, r * Math.sin(a) * 1.35)
  }
  const [across, up] = [44, 9]
  for (const side of [-1, 1]) {
    for (const inside of [0, 0.016]) {
      const point = (i, k) => {
        const [u, v] = [i / across, 0.04 + 0.96 * (k / up)]
        const normal = place(side, u + 0.01, v).sub(place(side, u - 0.01, v)).cross(place(side, u, v + 0.02).sub(place(side, u, v - 0.02))).normalize()
        if (normal.x * side < 0) normal.negate()
        if (inside) normal.negate()
        return { at: place(side, u, v, inside), normal, colour: along(chalk, v * 0.9 + 0.1 * Math.sin(v * 40)), uv: [u * long * 2, v * long * 0.6] }
      }
      for (let i = 0; i < across; i++) for (let k = 0; k < up; k++) shells.quad(...((side > 0) !== Boolean(inside) ? [point(i, k), point(i, k + 1), point(i + 1, k + 1), point(i + 1, k)] : [point(i, k), point(i + 1, k), point(i + 1, k + 1), point(i, k + 1)]))
    }
    // The mantle swells over the lip and turns down into the middle.
    const roll = (u, w) => {
      const lip = place(side, u, 0.985)
      const [a, over] = [(u * 2 - 1) * 1.25, w * 1.1]
      const inward = vec(-side, 0, 0)
      const outward = vec(0, Math.cos(a), Math.sin(a) * 1.2).normalize()
      return lip.addScaledVector(inward, -0.018 + over * (Math.abs(lip.x) + 0.012) * 0.9).addScaledVector(outward, 0.026 * Math.sin(Math.min(1, w * 1.5) * Math.PI) + 0.012 * Math.sin(u * 46) * Math.sin(w * Math.PI) - 0.09 * smooth(0.55, 1, w))
    }
    const point = (i, k) => {
      const [u, w] = [mix(0.02, 0.98, i / 52), k / 7]
      const normal = roll(u + 0.006, w).sub(roll(u - 0.006, w)).cross(roll(u, w + 0.04).sub(roll(u, w - 0.04))).normalize()
      const a = (u * 2 - 1) * 1.25
      if (normal.dot(vec(0, Math.cos(a), Math.sin(a))) < 0) normal.negate()
      return { at: roll(u, w), normal, colour: along(flesh, 0.95 - w * 0.95), uv: [u * long * 2, w * 0.12] }
    }
    for (let i = 0; i < 52; i++) for (let k = 0; k < 7; k++) mantle.quad(...(side > 0 ? [point(i, k), point(i, k + 1), point(i + 1, k + 1), point(i + 1, k)] : [point(i, k), point(i + 1, k), point(i + 1, k + 1), point(i, k + 1)]))
  }
  return [shells.done(), mantle.done()]
}

// A noise of the ground's, two ways, made one of three.
export const solidly = (noise) => (x, y, z, scale) => (noise(x * scale + 11, y * scale + z * 0.7 * scale + 5) + noise(y * scale + 31, z * scale - x * 0.6 * scale + 9) + noise(z * scale + 3, x * scale + y * 0.8 * scale + 17)) / 3

// A mass of old reef: a ball drawn out into billows with sharp creases between them, undercut at its
// foot, with a ledge that stands out over the shade below it for part of the way round.
export function rock({ seed = 1, size = [2, 1.5, 2], ledge = 0.3, rough = 0.5, fine = [27, 45], paint } = {}) {
  const noise = createNoise(seed + 200)
  const solid = solidly(noise)
  const billow = (x, y, z, scale) => Math.min(1, Math.abs(solid(x, y, z, scale) - 0.5) * 5)
  const place = (down, a) => {
    const [x, y, z] = [Math.sin(down) * Math.cos(a), Math.cos(down), Math.sin(down) * Math.sin(a)]
    const flat = Math.sqrt(Math.max(0, 1 - y * y))
    const over = y - 0.12 - 0.5 * (noise(x * 1.1 + 3, z * 1.1 + seed) - 0.5)
    const push = 1 + rough * 1.5 * (solid(x, y, z, 1.5) - 0.5) + rough * 0.42 * (billow(x, y, z, 2.6) - 0.5) + rough * 0.2 * (billow(x, y, z, 6) - 0.5) + rough * 0.1 * (billow(x, y, z, 13) - 0.5)
      + ledge * flat * smooth(0.42, 0.6, noise(x * 0.9 + 9, z * 0.9 + seed * 2)) * smooth(-0.16, 0.02, over) * smooth(0.5, 0.05, over)
      - 0.3 * flat * smooth(-0.05, -0.55, y)
    return vec((x * size[0] * push) / 2, (y * size[1] * push) / 2, (z * size[2] * push) / 2)
  }
  const [rows, spokes] = fine
  const g = growth()
  const middling = (size[0] + size[1] + size[2]) / 6
  const grid = Array.from({ length: rows + 1 }, (_, row) => Array.from({ length: spokes }, (_, k) => {
    const [down, a] = [(row / rows) * Math.PI, (k / spokes) * TAU]
    const at = place(down, a)
    // Its pattern is spread from the crown, so it has no seam, and is drawn out no way more than another.
    const reach = 1.4 * Math.tan(Math.min(down, 2.5) / 2) * middling
    return { at, normal: vec(), colour: paint(at), uv: [Math.cos(a) * reach, Math.sin(a) * reach] }
  }))
  for (let row = 0; row <= rows; row++) {
    for (let k = 0; k < spokes; k++) {
      const [left, right] = [grid[row][(k + spokes - 1) % spokes], grid[row][(k + 1) % spokes]]
      const [above, below] = [grid[Math.max(0, row - 1)][k], grid[Math.min(rows, row + 1)][k]]
      grid[row][k].normal.crossVectors(below.at.clone().sub(above.at), right.at.clone().sub(left.at)).negate()
      if (grid[row][k].normal.lengthSq() < 1e-12) grid[row][k].normal.set(0, row ? -1 : 1, 0)
      grid[row][k].normal.normalize()
    }
  }
  g.rows(grid)
  return g.done()
}

// The part of a geometry whose triangles stand where `keep(x, y, z)` says.
export function part(geometry, keep) {
  const from = (geometry.index ? geometry.toNonIndexed() : geometry).attributes.position.array
  const to = []
  for (let at = 0; at < from.length; at += 9) if (keep((from[at] + from[at + 3] + from[at + 6]) / 3, (from[at + 1] + from[at + 4] + from[at + 7]) / 3, (from[at + 2] + from[at + 5] + from[at + 8]) / 3)) to.push(...from.subarray(at, at + 9))
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(to, 3))
}

// Finds places on what is built for things to settle: a point on a triangle taken at random, the more
// readily the larger it is, turned to stand out of it and lifted toward the light by `lift` (0 to 1).
//   geometry          its triangles one after another (as `part` gives them)
//   keep(at, normal)  how likely it is to take there, 0 to 1     room  metres each keeps round itself
//   taken             a list shared by all that must not grow into one another
export function settle(geometry, { count, keep, room = 0.3, seed = 1, sink = 0.02, lift = 0.5, size = [0.8, 1.2], tints, taken = [] }) {
  const random = seeded(seed * 5113 + 1)
  const points = geometry.attributes.position
  const [a, b, c, normal, at] = [vec(), vec(), vec(), vec(), vec()]
  // How much of it lies before each of its triangles, worked out once for all that settles there.
  if (!geometry.userData.sums) {
    let so = 0
    geometry.userData.sums = Float64Array.from({ length: points.count / 3 }, (_, face) => {
      a.fromBufferAttribute(points, face * 3)
      return (so += b.fromBufferAttribute(points, face * 3 + 1).sub(a).cross(c.fromBufferAttribute(points, face * 3 + 2).sub(a)).length())
    })
  }
  const { sums } = geometry.userData
  const sum = sums.at(-1)
  const spots = []
  const turn = new THREE.Quaternion()
  const spin = new THREE.Quaternion()
  const euler = new THREE.Euler()
  for (let go = 0; go < count * 14 && spots.length < count; go++) {
    const want = random() * sum
    let [low, high] = [0, sums.length - 1]
    while (low < high) {
      const middle = (low + high) >> 1
      if (sums[middle] < want) low = middle + 1
      else high = middle
    }
    const [u, v] = [Math.sqrt(random()), random()]
    a.fromBufferAttribute(points, low * 3)
    b.fromBufferAttribute(points, low * 3 + 1)
    c.fromBufferAttribute(points, low * 3 + 2)
    at.set(0, 0, 0).addScaledVector(a, 1 - u).addScaledVector(b, u * (1 - v)).addScaledVector(c, u * v)
    normal.crossVectors(b.sub(a), c.sub(a)).normalize()
    const scale = mix(size[0], size[1], random())
    if (random() > keep(at, normal) || taken.some((other) => (other[0] - at.x) ** 2 + (other[1] - at.y) ** 2 + (other[2] - at.z) ** 2 < (other[3] + room * scale) ** 2)) continue
    taken.push([at.x, at.y, at.z, room * scale])
    at.addScaledVector(normal, -sink)
    normal.lerp(UP, lift).normalize()
    turn.setFromUnitVectors(UP, normal).multiply(spin.setFromAxisAngle(UP, random() * TAU))
    euler.setFromQuaternion(turn)
    spots.push({ at: at.toArray(), turn: [euler.x, euler.y, euler.z], scale, tint: tints?.[Math.floor(random() * tints.length)] })
  }
  return spots
}
