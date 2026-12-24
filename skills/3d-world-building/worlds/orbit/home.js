import { k, stop, timeline } from "./rig.js"

// One time round: day over the sea, the docking end, the night side, and the sun coming up over the rim.
const beats = [
  { key: "hero", chapter: "day" },
  { key: "hull", chapter: "hull" },
  { key: "night", chapter: "night" },
  { key: "dawn", chapter: "dawn" },
]
const at = timeline(beats)
const degrees = Math.PI / 180

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "day", label: "Day" },
    { id: "hull", label: "Hull" },
    { id: "night", label: "Night" },
    { id: "dawn", label: "Sunrise" },
  ],
  sides: { hero: "left", hull: "left", night: "left", dawn: "left" },
  cue: "hero",
  cueText: "into the night",
  // At sunrise they come with the sun.
  words: { dawn: [0.32, 1] },
  camera: [
    ...stop([-30, 13, 38], [-28, 12.2, 35.6], [-0.7, -7.5, -0.8], 40, at("hero", 0), at("hero", 0.75)),
    k(at("hero", 1.05), [-14, 9, 29], [0, -1, 6], 41),
    ...stop([-3.8, 2.05, 18.0], [-3.45, 1.8, 17.3], [0.6, -0.55, 11], 40, at("hull", 0.3), at("hull", 0.75)),
    k(at("hull", 1.02), [-7.6, -1.6, 13.4], [0, -2.8, 0], 44),
    ...stop([-3.6, -4.75, 5.5], [-3.3, -4.7, 5.05], [0.35, -4.12, -0.6], 47, at("night", 0.3), at("night", 0.78)),
    k(at("night", 1.02), [2, -5.4, 24], [2.4, -5.8, 0], 45),
    ...stop([5, -6, 39], [4.6, -6, 37.6], [2.2, -6.2, 0], 44, at("dawn", 0.2), at("dawn", 0.95)),
  ],
  cameraPortrait: [
    ...stop([-28, 15.5, 50], [-26.4, 14.7, 47], [1, -10.5, 0], 52, at("hero", 0), at("hero", 0.75)),
    k(at("hero", 1.05), [-14, 10, 36], [0, -4, 6], 50),
    ...stop([-4.6, 2.4, 21], [-4.25, 2.15, 20.2], [0.3, -2.4, 11], 46, at("hull", 0.3), at("hull", 0.75)),
    k(at("hull", 1.02), [-8.4, -1.6, 15], [0, -3.6, 0], 52),
    ...stop([-3.6, -5.0, 6.6], [-3.35, -4.95, 6.15], [0.1, -4.9, -0.6], 56, at("night", 0.3), at("night", 0.78)),
    k(at("night", 1.02), [4, -6, 30], [4, -9, 0], 54),
    ...stop([8, -7, 58], [7.6, -7, 56.4], [7.2, -15, 0], 52, at("dawn", 0.2), at("dawn", 0.95)),
  ],
  daylight: [[0, 0.86], [at("hero", 0.8), 0.86], [at("hull", 0.3), 0.84], [at("hull", 0.8), 0.8], [at("night", 0.18), 0], [at("night", 0.95), 0], [at("dawn", 0.28), 0.2], [at("dawn", 0.4), 0.26], [at("dawn", 0.55), 0.3], [at("dawn", 1), 0.32]],
  sunSpin: (t) => {
    const azimuth = [[0, 104], [at("hero", 0.8), 108], [at("hull", 0.3), 150], [at("hull", 0.8), 146], [at("night", 0.2), -5], [at("dawn", 1), -5]]
    let i = 1
    while (i < azimuth.length - 1 && t > azimuth[i][0]) i++
    const [[a, x], [b, y]] = [azimuth[i - 1], azimuth[i]]
    const s = Math.min(1, Math.max(0, (t - a) / (b - a)))
    return 3.8203 - (x + (y - x) * s * s * (3 - 2 * s)) * degrees
  },
  orbit: {
    track: [[0, 0.2], [at("hull", 0.4), 0.34], [at("night", 0.4), 0.44], [at("dawn", 0.9), 0.62]],
    high: 900,
    tilt: [[0, 0.1], [at("night", 0.3), 0.05], [at("dawn", 0.3), 0]],
    nose: [[0, 0.1], [at("hull", 0.5), 0.1], [at("night", 0.3), 0.58], [at("night", 0.78), 0.58], [at("dawn", 0.2), 0.41]],
    wings: [[0, 3.56], [at("hull", 0.3), 3.3], [at("night", 0.2), 2.2], [at("dawn", 0.2), 1.6], [at("dawn", 1), 1.52]],
    run: [[at("night", 0.2), -100], [at("night", 0.3), 26], [at("dawn", 0.3), 26], [at("dawn", 0.52), -22]],
    reach: [[at("hull", 0.1), 0], [at("hull", 0.55), 1]],
  },
}

export const JOURNEYS = [HOME]
