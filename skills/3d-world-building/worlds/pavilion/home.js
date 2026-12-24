import { k, ramp, stop, timeline } from "./rig.js"
import { LEAVES } from "../world/world.js"

// The home journey is one day at one house. Early, from across the pool; at noon under the roof,
// along the wall; late, inside, with the sun; and in the blue hour back over the water.
const beats = [
  { key: "hero", chapter: "morning" },
  { key: "wall", chapter: "noon" },
  { key: "room", chapter: "afternoon" },
  { key: "evening", chapter: "evening" },
]
const at = timeline(beats)

// Which way the sun stands, in degrees from the pool side toward the right of the house.
const SUN = [[at("hero", 0), -72], [at("hero", 0.8), -64], [at("wall", 0.22), 77], [at("wall", 0.95), 60], [at("room", 0.2), 25], [at("room", 0.95), 17], [at("evening", 0.4), 6]]

const door = LEAVES.door.at
const pool = LEAVES.pool.at
const slid = ([x, y, z], [dx, dy, dz]) => ({ at: [x + dx, y + dy, z + dz] })

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "morning", label: "Morning" },
    { id: "noon", label: "Noon" },
    { id: "afternoon", label: "Afternoon" },
    { id: "evening", label: "Evening" },
  ],
  sides: { hero: "right", wall: "right", room: "right", evening: "right" },
  cue: "hero",
  cueText: "the day goes on",
  camera: [
    ...stop([2.6, 1.15, 25.2], [2.4, 1.1, 24.2], [0.6, 2.25, 0], 41, at("hero", 0), at("hero", 0.75)),
    k(at("hero", 1.05), [-9.4, 1.5, 9.5], [-6, 1.7, -8], 46),
    ...stop([-12.35, 1.62, -5.8], [-11.6, 1.62, -5.95], [-2, 1.78, -7.0], 48, at("wall", 0.3), at("wall", 0.75)),
    k(at("wall", 1.02), [-4.4, 1.6, -7.02], [6, 1.6, -6.8], 50),
    ...stop([-1.75, 1.56, -6.75], [-1.35, 1.54, -6.68], [5.5, 1.74, -4.4], 54, at("room", 0.3), at("room", 0.75)),
    k(at("room", 0.95), [-1.3, 1.56, -4.2], [4.6, 1.5, -7.4], 54),
    k(at("room", 1.06), [-1.35, 1.52, 0.4], [1.6, 1.6, -7], 50),
    k(at("evening", 0.18), [-4.6, 1.35, 13.5], [-0.6, 1.8, -5], 44),
    ...stop([-10.2, 1.25, 25.5], [-10.0, 1.22, 24.9], [-2.6, 2.0, 0], 40, at("evening", 0.32), at("evening", 0.95)),
  ],
  cameraPortrait: [
    ...stop([-9.2, 1.35, 17.5], [-9.0, 1.3, 16.9], [2.4, -0.95, -1], 46, at("hero", 0), at("hero", 0.75)),
    k(at("hero", 1.05), [-11.2, 1.5, 7.5], [-7, 0.9, -8], 52),
    ...stop([-12.35, 1.62, -5.8], [-11.6, 1.62, -5.95], [-2, 0.4, -7.5], 58, at("wall", 0.3), at("wall", 0.75)),
    k(at("wall", 1.02), [-4.4, 1.6, -7.02], [6, 0.7, -6.8], 58),
    ...stop([-1.85, 1.6, -6.9], [-1.5, 1.58, -6.8], [5.2, 0.5, -3.1], 60, at("room", 0.28), at("room", 0.75)),
    k(at("room", 1.02), [-1.35, 1.54, -1.2], [2.6, 0.9, -7], 56),
    k(at("evening", 0.1), [-3.4, 1.45, 5.2], [3.1, 0.5, -4], 52),
    ...stop([-9.2, 1.35, 17.5], [-9.0, 1.3, 16.9], [2.4, -0.95, -1], 46, at("evening", 0.32), at("evening", 0.95)),
  ],
  daylight: [[0, 0], [at("hero", 0.75), 0.02], [at("wall", 0.25), 0.33], [at("wall", 0.85), 0.33], [at("room", 0.28), 0.6425], [at("room", 0.88), 0.6605], [at("evening", 0.36), 1]],
  sunSpin: (t) => (ramp(SUN, t) * Math.PI) / 180 + 0.6787,
  poses: {
    door: [[at("wall", 0.6), { at: door }], [at("wall", 0.9), slid(door, LEAVES.door.open)]],
    pool: [[at("wall", 0.9), { at: pool }], [at("room", 0.2), slid(pool, LEAVES.pool.open)]],
  },
  // Metres round the view that the shadows are worked out for (Pavilion.js).
  shadows: [[at("hero", 0.7), 24], [at("wall", 0.2), 14], [at("wall", 0.8), 14], [at("room", 0.2), 7.5], [at("room", 0.9), 7.5], [at("evening", 0.3), 24]],
  lens: {
    focus: [[at("hero", 0.8), [0, 2, 2]], [at("wall", 0.3), [-7, 1.7, -8]], [at("wall", 0.9), [-6, 1.7, -8]], [at("room", 0.3), [2.6, 1.2, -5]], [at("room", 0.9), [3, 1.4, -5]], [at("evening", 0.3), [0, 2, 1]]],
    blur: [[0, 0.12], [at("hero", 0.8), 0.12], [at("wall", 0.3), 0.14], [at("room", 0.3), 0.18], [at("evening", 0.4), 0.12]],
  },
}

export const JOURNEYS = [HOME]
