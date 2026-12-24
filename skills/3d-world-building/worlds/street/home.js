import { rail, stop, timeline, toward } from "./rig.js"

// The home journey: low over the wet road at the top of the street, with only the baker's window
// lit; down past the other shops as they light one after another; up under a neon sign and the
// strings of bulbs; then to the open door of the hotel where the street turns.
const beats = [
  { key: "hero", chapter: "street" },
  { key: "shops", chapter: "street" },
  { key: "lights", chapter: "lights" },
  { key: "door", chapter: "door" },
]
const at = timeline(beats)

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "street", label: "Street" },
    { id: "lights", label: "Lights" },
    { id: "door", label: "Door" },
  ],
  cue: "hero",
  cueText: "scroll to walk down",
  // When each shop is lit, from the near end (world.js SHOPS): the baker is already at work.
  lit: [0, at("shops", 0.08), at("shops", 0.17), at("shops", 0.26), at("shops", 0.35)],
  words: { shops: [0.42, 0.85] }, // the street has the lighting to itself; its words follow
  camera: [
    ...stop([1.9, 0.72, 15], [1.8, 0.74, 13.9], [-2.1, 0.95, -5], 34, at("hero", 0), at("hero", 0.8)),
    ...stop([2.5, 1.25, 2.6], [2.35, 1.27, 1.7], [-4.2, 2.0, -12], 38, at("shops", 0.15), at("shops", 0.85)),
    // (Down the rails, clear of the van.)
    rail(at("lights", 0.02), [-0.3, 1.2, -7.2], toward([-0.3, 1.2, -7.2], [-4.5, 1.9, -16.4]), 45),
    ...stop([-0.1, 0.9, -15.4], [-0.24, 0.92, -15.9], [-4.4, 2.25, -21.9], 49, at("lights", 0.28), at("lights", 0.85)),
    ...stop([0.9, 0.7, -19.4], [0.8, 0.72, -20.2], [0.6, 2.7, -36], 47, at("door", 0.3), at("door", 0.95)),
  ],
  // A tall window, with the copy at its foot: further back, and the street in its upper half.
  cameraPortrait: [
    ...stop([1.9, 0.8, 20], [1.85, 0.82, 18.9], [-2.17, -0.73, 0], 54, at("hero", 0), at("hero", 0.8)),
    ...stop([2.7, 1.3, 4.4], [2.55, 1.32, 3.5], [-4.2, -0.2, -11], 52, at("shops", 0.15), at("shops", 0.85)),
    ...stop([-0.3, 1.4, -11.6], [-0.42, 1.42, -12.2], [-4.5, 0.65, -20.4], 61, at("lights", 0.25), at("lights", 0.85)),
    ...stop([0.3, 0.75, -18.6], [0.25, 0.77, -19.4], [-1.15, 1.72, -36], 56, at("door", 0.3), at("door", 0.95)),
  ],
  daylight: [[0, 0]],
  sunSpin: () => Math.PI,
  labels: [],
}

export const JOURNEYS = [HOME]
