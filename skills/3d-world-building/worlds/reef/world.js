// A living reef in clear warm water. A sand channel runs out between two gardens of coral to the
// reef's edge; beyond it the wall falls to a terrace of sand, where a wreck lies open like the ribs of
// a nave, and past its bow stands a brass diving bell with its lamp lit.
//
// Plain data, with three.js used only for geometry, so the tests can load it in Node. Metres, y up;
// the reef's sand is at 0 and the terrace at about -7.5. The home journey travels toward -z.
import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { LAMP, bell, glass } from "./bell.js"
import { createBuilder } from "./build.js"
import { clam, fan, fingers, head, leaves, made, part, plant, rock, settle, softTree, solidly, sponge, staghorn, star, table, weed } from "./coral.js"
import { grass, strew } from "./flora.js"
import { createNoise, createTerrain, smoothstep } from "./terrain.js"
import { anchor, wreck } from "./wreck.js"

const noise = createNoise(5)

// Where the channel's middle runs, and where the reef ends.
const channel = (z) => 0.55 * Math.sin(z * 0.33 + 0.4)
const edge = (x) => -8.2 + 0.9 * Math.sin(x * 0.55 + 0.6) + 0.6 * Math.sin(x * 1.3)

function height(x, z) {
  const off = Math.abs(x - channel(z))
  const bank = smoothstep(1.7, 5.2, off) * (1.3 + 1.1 * noise.layered(x / 3 + 4, z / 3, 3))
  const top = bank + 0.2 * (noise.layered(x / 3.1, z / 3.1, 2) - 0.5)
  const floor = -7.5 - 0.014 * Math.max(0, -z - 14) + 0.55 * (noise.layered(x / 8, z / 8, 3) - 0.5) + 3 * smoothstep(13, 30, Math.abs(x)) * noise.layered(x / 9 + 7, z / 9, 3)
  return top + (floor - top) * smoothstep(0.4, -4.6, z - edge(x))
}

const colour = (hex) => new THREE.Color(hex)
const tone = colour()
// What has settled on bare rock runs together, broad under small: moss, sea green, wine red, rust, ochre.
const UMBER = colour("#54401f")
const CRUSTS = [["#4a5226", 1, 0.44, 0.6], ["#2c514a", 1.5, 0.5, 0.64], ["#59262e", 2.6, 0.52, 0.66], ["#76421f", 3.7, 0.53, 0.67], ["#96722c", 6, 0.55, 0.7]].map(([hex, ...rest]) => [colour(hex), ...rest])
const solid = solidly(noise)
const crusted = (seed, by = 1) => ({ x, y, z }) => CRUSTS.reduce((made, [hex, size, from, to], index) => made.lerp(hex, smoothstep(from, to, solid(x + seed * 7.3 + index * 11, y, z + seed - index * 5, size * by))), colour().copy(UMBER))
// And the sponge that has spread flat over it, a colour to each rock.
const SHEETS = ["#9a5422", "#7f3426", "#54723e", "#94722a", "#6c2c36", "#356a62"]
const [SAND, DUNE, RUBBLE, WEED, WALL] = ["#e0cb9a", "#cdb179", "#8a5a26", "#7d6a35"].map(colour).concat(crusted(4, 0.5))

export const TERRAIN = createTerrain({
  x: [[-44, 4], [-12, 0.8], [-3, 0.31], [3, 0.31], [12, 0.8], [44, 4]],
  z: [[-104, 5], [-62, 1], [-20, 0.8], [-13, 0.4], [6, 0.35], [16, 1.2]],
  height,
  is: "ripples",
  steep: "crust",
  from: 0.95,
  paint(x, z, y, steep) {
    if (steep > 0.8) return WALL({ x, y, z }).getHex()
    // Among the coral the sand is broken coral and weed.
    const grown = z > edge(x) - 1 ? smoothstep(1.9, 3.6, Math.abs(x - channel(z))) : 0
    return tone.copy(SAND).lerp(DUNE, smoothstep(0.35, 0.65, noise.layered(x / 2.2, z / 2.2, 3))).lerp(noise(x * 1.7, z * 1.7) > 0.5 ? WEED : RUBBLE, grown * 0.75).getHex()
  },
})
const { lieAt } = TERRAIN
export const ground = (x, z, up = 0) => [x, height(x, z) + up, z]

// ---------------------------------------------------------------- the rock the gardens stand on
const stone = createBuilder()
const CLOSE = [40, 66]
const boulder = (x, z, raised, size, seed, fine) => plant(stone, rock({ seed, size, fine, paint: crusted(seed) }), { at: ground(x, z, raised), turn: seed * 1.7, is: "crust", with: SHEETS[seed % SHEETS.length] })
boulder(-3.3, 2.9, 0.3, [2.5, 1.7, 2.3], 1, CLOSE)
boulder(-4.9, 0.6, 0.7, [3.3, 3.0, 3.2], 2)
boulder(-3.4, -2.0, 0.3, [2.4, 1.9, 2.5], 3)
boulder(-5.6, -4.4, 0.8, [3.8, 3.5, 3.6], 4)
boulder(-3.3, -6.6, 0.25, [2.6, 1.9, 2.4], 5)
boulder(3.3, 2.5, 0.25, [2.3, 1.6, 2.4], 6, CLOSE)
boulder(5.0, 0.2, 0.9, [3.4, 3.6, 3.2], 7)
boulder(3.3, -2.8, 0.35, [2.3, 2.0, 2.6], 8)
boulder(5.8, -4.8, 0.8, [3.8, 3.3, 3.6], 9)
boulder(3.2, -7.2, 0.3, [2.4, 1.8, 2.2], 10)
// Low mounds that the thickets at the front stand on.
boulder(-2.35, 3.35, 0, [1.6, 0.4, 1.4], 23, [18, 40])
boulder(2.75, 3.6, 0, [1.3, 0.3, 1.1], 24, [18, 40])
// And those out on the terrace, seen from above, past the wreck and behind the bell.
const FAR = [20, 32]
boulder(-8.5, -30, 0.3, [5, 3.4, 4.6], 11, FAR)
boulder(9.5, -34, 0.3, [4.6, 3, 5], 12, FAR)
boulder(-7.5, -44, 0.3, [4, 2.6, 4.4], 13, FAR)
boulder(14, -48, 0.3, [7, 4.4, 6], 16, FAR)
boulder(-15, -52, 0.3, [8, 5, 7], 17, FAR)
boulder(-12, -20, 0.3, [5, 3.4, 5], 18, FAR)
boulder(12.5, -22, 0.3, [6, 4, 5], 19, FAR)
boulder(5.4, -57.4, 0.2, [4.6, 2.5, 3.2], 14, FAR)
boulder(-2.2, -58.6, 0.2, [4.4, 1.9, 2.8], 15, FAR)
boulder(-3.0, -53.4, 0.1, [2, 1.2, 1.8], 21, FAR)
const STONE = stone.geometry()

// What stands uppermost at a place, the sand or the rock on it.
function top(x, z) {
  const p = STONE.attributes.position.array
  let most = height(x, z)
  for (let i = 0; i < p.length; i += 9) {
    const area = (p[i + 3] - p[i]) * (p[i + 8] - p[i + 2]) - (p[i + 6] - p[i]) * (p[i + 5] - p[i + 2])
    const a = ((p[i + 3] - x) * (p[i + 8] - z) - (p[i + 6] - x) * (p[i + 5] - z)) / area
    const b = ((p[i + 6] - x) * (p[i + 2] - z) - (p[i] - x) * (p[i + 8] - z)) / area
    if (a >= 0 && b >= 0 && a + b <= 1) most = Math.max(most, a * p[i + 1] + b * p[i + 4] + (1 - a - b) * p[i + 7])
  }
  return most
}

// ---------------------------------------------------------------- the wreck, and the bell past its bow
const TIMBER = ["#3a2010", "#5a3318", "#74461e", "#4a3c1c"].map(colour)
const hulk = createBuilder()
const OVER = ["#7c6a34", "#74302c", "#4d6a35", "#8c4e22"] // what has grown over each lot of it
const lots = wreck({ paint: ({ x, y, z }) => colour().copy(TIMBER[Math.floor(noise(z * 1.3 + 5, x * 1.3 + y) * 3.99)]).lerp(TIMBER[1], 0.4) })
lots.forEach((lot, index) => plant(hulk, lot, { is: "hulk", with: OVER[index] }))
anchor(hulk, { at: ground(3.3, -24.6, 0.05), turn: [0.42, 0.5, 0.5], scale: 1.05 })
const WRECK = hulk.geometry()

export const BELL = ground(1.55, -53.5, 0.06)
const brass = createBuilder()
bell(brass, { at: BELL, turn: -0.26 })
const panes = createBuilder()
glass(panes, { at: BELL, turn: -0.26 })
// Not GLASS: what is seen through is drawn twice, and Life.js does so only near the bell.
export const PANES = { geometry: panes.geometry(), color: "#ffd98a", thick: 0.09, deep: 0.2, rough: 0.04 }

// What lies under the sand is left out: it is a third of the rocks.
const under = (p, at) => p[at + 1] < lieAt(p[at], p[at + 2]) - 0.1
function bared(geometry) {
  const p = geometry.attributes.position.array
  const seen = []
  for (let at = 0; at < p.length; at += 9) if (!(under(p, at) && under(p, at + 3) && under(p, at + 6))) seen.push(at / 3, at / 3 + 1, at / 3 + 2)
  return geometry.clone().setIndex(seen).toNonIndexed()
}
const SEEN = bared(mergeGeometries([STONE, WRECK]))
export const BUILT = mergeGeometries([SEEN, brass.geometry()])
export const BEFORE_BELL = SEEN.attributes.position.count

// ---------------------------------------------------------------- what grows
// Each kind is grown once (coral.js), and set down where it would settle: some by hand, the rest by
// themselves, on rock and sand, on the wreck, and on the rocks of the terrace.
// No red without some yellow in it, but close by: through blue water it would be seen as pink.
const HOT = ["#e82e18", "#ff6a10", "#ffa81c", "#d02a16", "#f0481a"]
const FANS = ["#ffb01e", "#ffc23a", "#f49a10"]
const LEAVES = ["#ffffff", "#98c890", "#7cc8c0"]
const SMALL = ["#ffffff", "#f0a468", "#f0cc6a", "#90c4a4", "#d0604c", "#7fb4cc", "#c9d07c"]
const BROWN = ["#ffffff", "#ffe2b8", "#ffcf9a"]

const up = (at, normal) => smoothstep(0.35, 0.8, normal.y)
const steep = (at, normal) => smoothstep(0.8, 0.4, Math.abs(normal.y))
const patch = (seed) => (at) => smoothstep(0.42, 0.6, noise(at.x / 1.6 + seed * 5.1, at.z / 1.6 + seed))
// The faces of the first rocks, turned to the visitor and the channel, and their brows.
const front = (at, normal) => smoothstep(0, 1, at.z) * smoothstep(0, 0.5, normal.z * 0.7 - Math.sign(at.x) * normal.x + 0.35 * normal.y)
// The faces of the last ones, at the reef's lip, that look to the open sand.
const lip = (at, normal) => smoothstep(-4.6, -5.4, at.z) * smoothstep(4.4, 3.4, Math.abs(at.x)) * smoothstep(-0.1, 0.4, normal.z * 0.5 - Math.sign(at.x) * normal.x + 0.35 * normal.y)
// What grows tall keeps off the highest brows, or it would stand behind the site's name and its links.
const open = (at) => (Math.abs(at.x) > 1.5 && at.z > -2 && at.y > 3 - 0.8 * Math.max(0, at.z) ? 0 : 1)
const high = (at) => smoothstep(-7.2, -5.2, at.y)
const inside = (at) => smoothstep(-28, -30, at.z)
const ahead = (at) => (at.z < -30.5 && at.z > -39.5 ? 1 : 0) // the part of the wreck a phone sees from its stop
const all = () => 1
// The way a visitor swims through the wreck (journeys/home.js) is kept free, and the head of its first
// rib, which stands behind the site's name.
const swum = (z) => 0.5 + 0.5 * smoothstep(-28, -40, z) - 0.45 * smoothstep(-40.5, -43, z) - 1.1 * smoothstep(-44, -47.6, z)
const aside = (at) => (Math.hypot(at.x - swum(at.z), at.y + 5.9) < 1.2 || (at.x < 0 && at.z > -30 && at.y > -5.4) ? 0 : 1)
const both = (...tests) => (at, normal) => tests.reduce((share, test) => share * test(at, normal), 1)

const ROCKS = part(STONE, (x, y, z) => z > -18 && y > -1)
const GARDEN = mergeGeometries([ROCKS, part(TERRAIN.geometry, (x, y, z) => z < 5.4 && z > edge(x) - 0.6 && Math.abs(x) < 7 && Math.abs(x - channel(z)) > 1.75)])
// The bank's own steep end, beside the last rocks.
const BROW = part(TERRAIN.geometry, (x, y, z) => x > 1.4 && x < 4.4 && y > -2.6 && z < -6.4 && z > -10.4)
const TIMBERS = part(WRECK, (x, y) => y > -7.3)
const TERRACE = part(STONE, (x, y, z) => z < -18 && y > -7.6)
const [taken, onWreck, onTerrace] = [[], [], []]
const garden = (count, seed, room, keep, more) => settle(GARDEN, { count, seed, room, keep, taken, ...more })
const wrecked = (count, seed, room, keep, more) => settle(TIMBERS, { count, seed, room, keep: both(keep, aside), taken: onWreck, ...more })
const terrace = (count, seed, room, keep, more) => settle(TERRACE, { count, seed, room, keep, taken: onTerrace, ...more })
// By hand: [x, z, scale, turn, how far above what is there, colour], `room` metres to itself.
const set = (room, list) => list.map(([x, z, scale = 1, turn = 0, over = 0, tint]) => {
  const at = [x, top(x, z) + over, z]
  ;(z > -18 ? taken : onTerrace).push([...at, room * scale])
  return { at, scale, turn, tint }
})

// The lighter picture draws every third spot of a set that is drawn `near`: those set by hand first.
const led = (mine, rest) => [...mine.flatMap((spot, index) => [spot, ...rest.slice(index * 2, index * 2 + 2)]), ...rest.slice(mine.length * 2)]

// What settled on the beams in the middle of the wreck stays low: it stands behind the words.
const low = (spots) => spots.map((spot) => (spot.at[1] > -5 && Math.abs(spot.at[0] - 0.4) < 1.6 ? { ...spot, scale: Math.min(spot.scale, 0.55) } : spot))

const LEAF = made(leaves({ seed: 1 }), { is: "cups", size: 0.4, rough: 0.8, through: 0.3 }, true)
const FAN = made(fan({ seed: 2, cell: 0.05, line: 0.004 }), { rough: 0.7, through: 0.55 }, true)
const SOFT = made(softTree({ seed: 2 }), { is: "cups", size: 0.3, rough: 0.9, through: 0.45 }, true)
const FLORETS = made(softTree({ seed: 1, dense: 17 }), { rough: 0.8, through: 0.5 }, true)
const SPONGE = made(sponge({ seed: 1 }), { is: "cups", size: 0.7, rough: 0.9 })
const KNOBS = made(fingers({ seed: 2, count: 8, tall: 0.11, wide: 0.17, r: 0.0135, sides: 3, steps: 1, free: 0, colours: ["#5a4526", "#b98d4c", "#f1dba0"] }), { rough: 0.8, is: "cups", size: 0.35 })
const BRANCH = { is: "cups", size: 0.6, rough: 0.72, through: 0.12 }
const STAG = made(staghorn({ seed: 3, forks: 2, stems: 11, sides: 3, thick: 0.02 }), BRANCH)
// Broken branches and bits of shell, bleached, on the sand below the coral.
const BITS = made(fingers({ seed: 6, count: 3, tall: 0.05, wide: 0.24, r: 0.01, sides: 4, steps: 1, free: 0, colours: ["#8a7448", "#d8c89a", "#f3e8c4"] }), { rough: 0.8 })

const [SHELL, MANTLE] = clam()
const CLAM = createBuilder()
plant(CLAM, SHELL, { is: "crust", with: "#7a6a34", size: 0.4 })
plant(CLAM, MANTLE, { is: "mantle", with: "#2fe0d0" })
const JAR = createBuilder()
const CLAY = { color: "#a4501f", is: "hulk", with: "#a08238", size: 0.8 }
JAR.lathe([[0.02, 0], [0.05, 0.02], [0.1, 0.12], [0.19, 0.32], [0.215, 0.5], [0.2, 0.64], [0.12, 0.74], [0.075, 0.8], [0.07, 0.95], [0.092, 0.99], [0.09, 1.02], [0.062, 1.01], [0.055, 0.9], [0.05, 0.8]], { ...CLAY, sides: 20 })
for (const side of [-1, 1]) JAR.tube([[side * 0.07, 0.94, 0], [side * 0.17, 0.93, 0], [side * 0.2, 0.82, 0], [side * 0.17, 0.68, 0]], 0.018, { ...CLAY, sides: 7, steps: 12 })
const BALLAST = createBuilder()
plant(BALLAST, rock({ seed: 40, size: [0.42, 0.3, 0.36], fine: [9, 14], paint: crusted(9) }), { is: "crust", with: "#5b7a3a", size: 0.5 })

// Where the anemones stand (Life.js draws them, for their arms move), and the fish that keep to them.
export const ANEMONES = [...set(0.3, [[1.42, 2.05, 1.15, 0, -0.04], [-0.6, -7.1, 1.1, 1, -0.04], [0.2, -56.2, 1.3, 0, -0.04]]), ...garden(1, 41, 0.3, up, { size: [0.8, 1.2], lift: 0.5 })]

const DEEP = 26 // metres from which what grows on the terrace is drawn
export const SCATTER = [
  { geometry: CLAM.geometry(), spots: set(0.35, [[-1.32, 2.0, 0.9, 1.2, 0.02], [1.5, -0.7, 1, 0.4, 0.02], [0.8, 4.3, 0.75, 2.2, 0.01]]) },
  { geometry: made(staghorn({ seed: 1 }), BRANCH), spots: set(0.4, [[-2.05, 3.55, 1.1, 0.4], [-3.3, 2.3, 0.95, 2], [-1.75, -8.25, 1, 1], [-0.86, 5.55, 0.95, 1.3]]) },
  { geometry: made(head({ seed: 1, lumps: 0.07, fine: [24, 56] }), { is: "maze", size: 0.55, with: "#1d2c12", rough: 0.6 }), spots: set(0.5, [[2.15, 2.75, 0.95, 1, 0.05], [-1.5, -7.15, 0.72, 2, 0.02]]) },
  { geometry: made(fan({ seed: 1, cell: 0.025, line: 0.0021 }), { rough: 0.7, through: 0.55 }, true), spots: set(0.3, [[-3.3, 1.7, 1.35, 0.5, -0.05, "#d8202a"], [3.35, 1.75, 1.45, -0.5, -0.05, "#e0341c"], [-0.75, -8.85, 0.9, 0.35, 0, "#ffc23a"]]) },
  { geometry: SPONGE, spots: [...set(0.25, [[-1.75, 2.7, 1.05, 0], [-2.15, -7.55, 0.8, 1], [-0.52, 6.0, 0.55, 2]]), ...garden(3, 43, 0.25, front, { size: [0.6, 0.9], lift: 0.6 }), ...garden(9, 28, 0.25, () => 0.6, { size: [0.6, 1.15], lift: 0.7 })] },
  { geometry: FLORETS, spots: set(0.3, [[2.55, 3.35, 1.1, 0, 0, "#e01a22"], [1.75, 1.7, 0.9, 2, 0, "#ff7a14"], [0.72, 6.3, 0.6, 1, 0, "#ff5a14"], [0.6, -7.9, 0.75, 1, 0, "#e01a22"], [-1.05, -7.75, 0.7, 3, 0, "#ff7a14"], [2.22, -7.72, 1.05, 1, -0.02, "#ff6a10"]]) },
  { geometry: made(table({ seed: 1, twigs: 420 }), { is: "cups", size: 0.7, rough: 0.8 }), spots: [...set(0.7, [[-2.35, 0.75, 0.95, [0.2, 0.4, -0.16], -0.1], [2.5, -1.2, 1, [0.2, 2, 0.14], -0.05, "#d9f0c0"], [-2.3, -4.4, 1.05, [0.12, 4, -0.1], 0, "#e9d3b0"], [2.3, -5.4, 1, [0.12, 1, 0.1], 0], [0.15, -8.4, 0.72, [0.1, 3, 0.06], -0.04]]), ...garden(3, 23, 0.8, both(up, open, (at) => (at.z > -4 ? smoothstep(1.6, 2.2, at.y) : 0)), { size: [0.8, 1.1], lift: 0.9 })] },
  { geometry: STAG, spots: garden(24, 21, 0.3, both(up, patch(1), open), { size: [0.8, 1.35], lift: 0.8, tints: BROWN }) },
  { geometry: made(staghorn({ seed: 2, forks: 2, stems: 10, sides: 3, tall: 0.62, wide: 1, thick: 0.019, colours: ["#1a3430", "#3f7a62", "#8fc4a0", "#a8dcff"] }), BRANCH), spots: garden(21, 22, 0.3, both(up, patch(2), open), { size: [0.8, 1.3], lift: 0.8 }) },
  { geometry: made(head({ seed: 1 }), { is: "maze", size: 0.55, with: "#1d2c12", rough: 0.6 }), spots: [...set(0.42, [[1.06, 5.5, 0.85, 2, 0.02]]), ...garden(14, 24, 0.42, up, { size: [0.45, 1], lift: 0.5, tints: ["#ffffff", "#ffd59a", "#bfe0b0"] })] },
  { geometry: made(head({ seed: 5, wide: 0.9, tall: 0.62, lumps: 0.3, colours: ["#5a2c08", "#c8741e", "#ffb84c"] }), { is: "cups", size: 1.2 }), spots: [...set(0.38, [[2.3, 3.85, 0.6, 1, -0.02]]), ...garden(13, 25, 0.38, both(up, (at) => (at.y < 2.6 ? 1 : 0)), { size: [0.4, 0.9], lift: 0.4, tints: ["#ffffff", "#c9e2b4", "#ffd9a0"] })] },
  { geometry: FAN, spots: garden(18, 26, 0.35, both(steep, open), { size: [0.5, 1.15], lift: 0.75, tints: FANS }) },
  { geometry: made(fingers({ seed: 1 }), { is: "cups", size: 0.5, rough: 0.8, through: 0.2 }, true), spots: garden(24, 30, 0.22, up, { size: [0.6, 1.3], lift: 0.6, tints: ["#ffffff", "#ffe08a", "#8fd8d0"] }) },
  { geometry: made(star(), { is: "cups", size: 0.15, rough: 0.6 }), spots: [...set(0.2, [[-1.05, 2.9, 0.85, 0.4, 0.005], [0.98, 1.2, 0.95, 1.9, 0.005], [0.15, 5.6, 0.9, 1.2, 0.005], [-0.7, -50.6, 1.3, 1, 0.005]]), ...garden(7, 42, 0.15, up, { size: [0.8, 1.2], lift: 0, sink: 0, tints: ["#ffffff", "#ffffff", "#8fb4ff"] })] },
  { geometry: KNOBS, near: 8, spots: [...settle(ROCKS, { count: 620, seed: 34, room: 0.03, keep: front, size: [0.7, 2], lift: 0.15, tints: SMALL }), ...settle(ROCKS, { count: 360, seed: 36, room: 0.03, keep: lip, size: [0.7, 1.8], lift: 0.15, tints: SMALL }), ...settle(BROW, { count: 150, seed: 37, room: 0.04, keep: (at, normal) => smoothstep(0.95, 0.85, normal.y), size: [0.8, 2], lift: 0.15, tints: SMALL }), ...settle(ROCKS, { count: 460, seed: 31, room: 0.05, keep: all, size: [0.6, 1.8], lift: 0.25, tints: SMALL }), ...wrecked(420, 57, 0.05, all, { size: [0.6, 1.7], lift: 0.2, tints: SMALL }), ...terrace(260, 58, 0.06, all, { size: [0.9, 2.2], lift: 0.25, tints: SMALL })] },
  { geometry: grass({ seed: 3, blades: 16, height: 0.36, spread: 0.36, width: 0.014, colors: ["#1f4a22", "#7fae3f", "#b8b04e"], bend: 0.4 }), shadow: false, spots: strew({ ground: lieAt, count: 1200, within: [-4, -8.6, 4, 5], keep: (x, z) => (Math.abs(x - channel(z)) > 1.4 && Math.abs(x - channel(z)) < 2.3 && noise(x / 1.6, z / 1.6) > 0.56 ? 1 : 0), size: [0.6, 1.3], seed: 32, sink: 0.02 }) },
  { geometry: BITS, near: 11, spots: strew({ ground: lieAt, count: 420, within: [-3.4, -8, 3.4, 5.6], keep: (x, z) => smoothstep(0.7, 1.7, Math.abs(x - channel(z))) * (noise(x * 1.3 + 3, z * 1.3) > 0.4 ? 1 : 0.15), size: [0.4, 1.3], seed: 35, sink: 0.004, tilt: 0.5 }) },
  // The wreck's, the terrace's and those about the bell.
  { geometry: SOFT, near: DEEP, spots: led(set(0.3, [[3.4, -55.2, 1.5, 0, 0, "#ff6a10"], [-1.6, -56.6, 1.3, 2, 0, "#e82e18"], [2.5, -8.08, 0.9, 1, 0, "#e82e18"]]).concat(wrecked(12, 71, 0.24, both(high, ahead), { size: [0.7, 1.2], lift: 0.1, tints: HOT })), [...garden(6, 45, 0.2, front, { size: [0.5, 0.9], lift: 0.4, tints: HOT }), ...garden(7, 47, 0.2, lip, { size: [0.5, 0.9], lift: 0.4, tints: HOT }), ...garden(11, 29, 0.24, steep, { size: [0.6, 1.3], lift: 0.4, tints: HOT }), ...wrecked(44, 51, 0.24, both(high, inside), { size: [0.5, 1.1], lift: 0.1, tints: HOT }), ...terrace(34, 61, 0.35, steep, { size: [0.8, 1.6], lift: 0.4, tints: HOT })]) },
  { geometry: FAN, near: DEEP, spots: low(led(set(0.4, [[-2.7, -53.2, 1.1, 0.5, 0, "#e23c18"], [-0.9, -57.8, 1.5, 0.3, 0, "#ffc23a"], [3.7, -56.3, 1.7, -0.3, 0, "#ff9a1c"]]).concat(wrecked(6, 72, 0.4, both(high, ahead), { size: [0.6, 1], lift: 0.6, tints: FANS })), [...wrecked(16, 52, 0.4, both(high, (at) => (at.z < -29.5 || at.x > 0 ? 1 : 0)), { size: [0.45, 1], lift: 0.6, tints: FANS }), ...terrace(20, 62, 0.5, steep, { size: [0.9, 1.6], lift: 0.75, tints: FANS })])) },
  { geometry: LEAF, near: DEEP, spots: led(set(0.25, [[2.65, -7.95, 1, 3, -0.02]]).concat(wrecked(8, 73, 0.3, ahead, { size: [0.5, 0.9], lift: 0.5, tints: LEAVES })), [...garden(10, 46, 0.22, front, { size: [0.45, 0.8], lift: 0.3, tints: LEAVES }), ...garden(30, 33, 0.3, (at) => (at.z > -5 ? 0.8 : 0), { size: [0.7, 1.3], lift: 0.55, tints: LEAVES }), ...wrecked(16, 53, 0.3, both(inside, (at) => smoothstep(-6.2, -6.8, at.y)), { size: [0.4, 0.8], lift: 0.5, tints: LEAVES }), ...terrace(30, 63, 0.35, up, { size: [0.8, 1.6], lift: 0.6, tints: LEAVES })]) },
  { geometry: SPONGE, near: DEEP, spots: led(set(0.3, [[-2.1, -52.6, 1.1, 1]]).concat(wrecked(5, 74, 0.3, ahead, { size: [0.6, 1], lift: 0.6 })), [...wrecked(12, 54, 0.3, all, { size: [0.5, 1], lift: 0.6 }), ...terrace(9, 64, 0.35, up, { size: [0.8, 1.5], lift: 0.7 })]) },
  { geometry: STAG, near: DEEP, spots: led(set(0.35, [[-1.95, -51.4, 1.05, 0], [-2.5, -51.9, 1.2, 2], [3.6, -53.9, 1.1, 1], [4.2, -54.6, 1.3, 3]]), terrace(26, 65, 0.35, up, { size: [1, 1.7], lift: 0.8, tints: BROWN })) },
  { geometry: made(weed({ seed: 1 }), { rough: 0.6, through: 0.5 }, true), near: DEEP, spots: [...wrecked(70, 55, 0.12, (at, normal) => smoothstep(-0.2, 0.5, normal.y), { size: [0.5, 1.2], lift: 0.85, tints: ["#ffffff", "#c9e08a", "#e0a45a"] }), ...strew({ ground: lieAt, count: 90, within: [-7, -58, 7, -22], keep: (x, z) => (noise(x / 2.4, z / 2.4) > 0.55 && Math.hypot(x - BELL[0], z - BELL[2]) > 2.4 && (z > -47 || Math.abs(x + 0.4) > 1.4) ? 1 : 0), size: [0.5, 1.1], seed: 56, sink: 0.03 })] },
  { geometry: BALLAST.geometry(), near: DEEP, spots: strew({ ground: lieAt, count: 150, within: [-1.9, -44, 2.3, -26], keep: (x, z) => (noise(x * 1.1, z * 0.5) > 0.42 && Math.abs(x - 0.9) > 0.4 ? 1 : 0.1), size: [0.5, 1.3], seed: 58, sink: 0.06, tilt: 1 }) },
  { geometry: JAR.geometry(), spots: [[-1.15, -26.6, 1.35, 0.4], [-0.75, -27.3, 1.5, 2.2], [1.9, -27.4, 1.2, 4], [-1.5, -28.4, 0.3, 1], [1.5, -29.6, 1.45, 5.2], [-1.0, -30.4, 1.4, 3.6], [-1.7, -31.6, 0.9, 0.2], [1.75, -32.4, 1.3, 2.7], [-1.4, -34.0, 1.45, 4.6], [-2.6, -23.6, 1.4, 1.9], [2.2, -23.2, 1.3, 0.6], [-1.15, -50.9, 1.4, 5.4]].map(([x, z, over, turn], index) => ({ at: ground(x, z, over > 1 ? 0.1 : -0.12), turn: [over, turn, 0], scale: 0.85 + 0.08 * (index % 4) })) },
]

export const WATER = []
export const AIR = [{ kind: "dust", count: 200, box: [16, 9, 16], size: 0.016, color: "#d8f4ff", drift: 0.5, fall: 0.02, opacity: 0.5, shy: 0.06 }]
const lampAt = [BELL[0], BELL[1] + LAMP[1], BELL[2]]
// The lamp's light in the water: down out of the open foot, and out of the port that faces the visitor.
export const BEAMS = [
  { from: lampAt, to: [BELL[0], BELL[1] - 0.1, BELL[2]], width: [1.7, 2.9], color: "#ffbe4e", strength: 0.24, fade: 0.8 },
  { from: [BELL[0] - 0.25, lampAt[1], BELL[2] + 0.94], to: [BELL[0] - 0.95, lampAt[1] - 0.55, BELL[2] + 3.6], width: [0.4, 1.5], color: "#ffc25a", strength: 0.26, fade: 2 },
]
export const LAMPS = [{ at: lampAt, color: "#ffe2a0", power: 14, reach: 12 }]
export const ASSETS = []
export const SETTING = {
  sun: 1, ambient: 1.5, evenFog: true, near: 0.12, floor: -1, shadow: [13, 13], sunAt: 46, bias: [-0.0006, 0.03], soft: 1.5, wind: 1,
  shade: 1.2, shadeBox: [-7.5, -8.6, -59, 7.5, 4.2, 7], rim: 0.25,
  picture: { exposure: 1, contrast: 1.1, colour: 1.12, bloom: 0.45, corners: 0.8, reach: 0.4, shafts: 0.42, vignette: 0.22 },
}
export const EVERYTHING = 4
