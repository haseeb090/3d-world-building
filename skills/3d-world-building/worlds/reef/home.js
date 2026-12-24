import { bearing, rail, timeline } from "./rig.js"

// The home journey: out along the sand between the gardens, over the reef's edge into the school,
// down to the wreck, through it between its ribs, and on to the bell.
const beats = [
  { key: "hero", chapter: "reef" },
  { key: "school", chapter: "school" },
  { key: "wreck", chapter: "wreck" },
  { key: "bell", chapter: "bell" },
]
const at = timeline(beats)
const OUT = bearing(1, 8, 9)
const OVER = bearing(3, 3, 9)
const NAVE = bearing(1, 5, 9)
const LAMP = bearing(1, 1, 7)

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "reef", label: "Reef" },
    { id: "school", label: "School" },
    { id: "wreck", label: "Wreck" },
    { id: "bell", label: "Bell" },
  ],
  sides: { hero: "center", school: "center", wreck: "center", bell: "center" },
  cue: "hero",
  cueText: "scroll to swim out",
  camera: [
    rail(at("hero", 0), [0, 1.2, 6], OUT, 62),
    rail(at("hero", 0.85), [0, 1.35, 3.6], OUT, 62),
    rail(at("school", 0) - 0.05, [0.8, 1.6, -7.2], bearing(0, 2, 9), 62), // over what grows on the lip
    rail(at("school", 0.3), [0, 0.6, -11.4], OVER, 60),
    rail(at("school", 0.85), [0, 0.5, -12.2], OVER, 60),
    rail(at("wreck", 0.3), [0.45, -6.1, -24.6], NAVE, 60),
    rail(at("wreck", 0.85), [0.5, -6.1, -26.2], NAVE, 60),
    rail(at("bell", 0), [0.8, -6.05, -33], bearing(1, 4, 9), 59),
    rail(at("bell", 0.13), [1.0, -5.75, -40.2], bearing(1, 2, 9), 57), // over the beam that fell
    rail(at("bell", 0.22), [0.55, -5.85, -43.4], bearing(1, 1, 9), 56),
    rail(at("bell", 0.4), [-0.6, -6.0, -47.6], LAMP, 52),
    rail(at("bell", 0.95), [-0.5, -6.0, -48.2], LAMP, 52),
  ],
  // A phone sees a slice: it stands further off, and looks higher.
  cameraPortrait: [
    rail(at("hero", 0), [0.1, 1.25, 8.1], bearing(1, 6, 9), 74),
    rail(at("hero", 0.85), [0.1, 1.35, 5.0], bearing(1, 6, 9), 74),
    rail(at("school", 0) - 0.05, [0.8, 1.6, -7.2], bearing(2, 5, 9), 74),
    rail(at("school", 0.3), [0, 0.9, -10.6], bearing(3, 5, 9), 74),
    rail(at("school", 0.85), [0, 0.8, -11.4], bearing(3, 5, 9), 74),
    rail(at("wreck", 0.3), [0.45, -6.1, -24.2], bearing(1, 11, 9), 74),
    rail(at("wreck", 0.85), [0.5, -6.1, -25.8], bearing(1, 11, 9), 74),
    rail(at("bell", 0), [0.8, -6.05, -32.5], bearing(1, 10, 9), 73),
    rail(at("bell", 0.15), [1.0, -5.75, -40.2], bearing(1, 8, 9), 70),
    rail(at("bell", 0.25), [0.6, -5.9, -43.2], bearing(2, 7, 9), 67),
    rail(at("bell", 0.4), [0.7, -6.1, -46.2], bearing(3, 7, 7), 62),
    rail(at("bell", 0.95), [0.75, -6.1, -46.8], bearing(3, 7, 7), 62),
  ],
  daylight: [[0, 0], [at("school", 0.85), 0.15], [at("wreck", 0.3), 0.55], [at("bell", 0.4), 1]],
  sunSpin: () => 3.24,
}

export const JOURNEYS = [HOME]
