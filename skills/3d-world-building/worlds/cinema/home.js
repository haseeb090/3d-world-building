import { stop, timeline, k } from "./rig.js"

// The home journey: the front of the palace from across the wet street; under its marquee; in
// through the doors to the hall with its lamps up; and then a seat, low behind the rows, as the
// lamps go down, the curtain parts and the picture begins.
const beats = [
  { key: "hero", chapter: "house" },
  { key: "marquee", chapter: "tickets" },
  { key: "auditorium", chapter: "auditorium" },
  { key: "screen", chapter: "screen" },
]
const at = timeline(beats)

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "house", label: "The front" },
    { id: "tickets", label: "Tickets" },
    { id: "auditorium", label: "The hall" },
    { id: "screen", label: "The picture" },
  ],
  sides: { hero: "center", marquee: "center", auditorium: "center", screen: "center" },
  cue: "hero",
  cueText: "scroll to go in",
  camera: [
    ...stop([0, 1.05, 22.2], [0, 1.05, 21.4], [0, 2.5, 0], 50, at("hero", 0), at("hero", 0.6)),
    ...stop([-5.0, 1.5, 9.2], [-4.7, 1.5, 8.8], [-0.9, 2.1, -1.6], 51, at("marquee", 0.34), at("marquee", 0.68)),
    k(at("marquee", 0.84), [2.0, 1.6, 3.2], [2.91, 1.7, -4], 54),
    k(at("marquee", 0.94), [2.91, 1.62, -2.6], [2.91, 1.7, -9], 56),
    k(at("auditorium", 0.06), [2.91, 1.7, -8.4], [1.4, 2.2, -18], 58),
    ...stop([0, 2.6, -11.2], [0, 2.55, -11.7], [0, 2.2, -31], 58, at("auditorium", 0.32), at("auditorium", 0.72)),
    ...stop([0, 0.8, -18.9], [0, 0.8, -19.0], [0, 2.3, -33.7], 50, at("screen", 0.14), at("screen", 0.98)),
  ],
  // A tall window: the tower whole over its street, and a seat further back, so that the picture is as wide
  // as the window and the rows fill what lies under it.
  cameraPortrait: [
    ...stop([0, 1.05, 22.2], [0, 1.05, 21.4], [0, 0.3, 0], 64, at("hero", 0), at("hero", 0.6)),
    ...stop([-5.0, 1.5, 9.2], [-4.7, 1.5, 8.8], [-0.9, -0.22, -1.6], 65, at("marquee", 0.34), at("marquee", 0.68)),
    k(at("marquee", 0.84), [2.0, 1.6, 3.2], [2.91, 0.96, -4], 65),
    k(at("marquee", 0.94), [2.91, 1.62, -2.6], [2.91, 1.06, -9], 68),
    k(at("auditorium", 0.06), [2.91, 1.7, -8.4], [1.4, 0.23, -18], 72),
    ...stop([0, 2.6, -11.2], [0, 2.55, -11.7], [0, -1.83, -31], 72, at("auditorium", 0.32), at("auditorium", 0.72)),
    ...stop([0, 1.02, -14.1], [0, 1.02, -14.2], [0, 0.72, -33.7], 51, at("screen", 0.14), at("screen", 0.98)),
  ],
  sunSpin: () => 3.82, // the last of the light stands behind the tower
  daylight: [[0, 0], [at("marquee", 0.84), 0], [at("auditorium", 0.06), 0.5], [at("auditorium", 0.8), 0.5], [at("screen", 0.2), 1], [at("screen", 0.999), 1]],
  // What happens in the hall, by the scroll: the coves going down one after another, the picture
  // coming up on the closed curtain and growing brighter as it parts, the moon rising in the picture.
  show: {
    coves: [[at("auditorium", 0.78), 0], [at("screen", 0.18), 1]],
    film: [[at("screen", 0.13), 0], [at("screen", 0.2), 1], [at("screen", 0.5), 1.25]],
    curtain: [[at("screen", 0.17), 0], [at("screen", 0.42), 1]],
    moon: [[at("screen", 0.2), 0.5], [at("screen", 0.5), 0.735]],
  },
  words: { screen: [0.5, 1] }, // not before the curtain is open
  labels: [],
}

export const JOURNEYS = [HOME]
