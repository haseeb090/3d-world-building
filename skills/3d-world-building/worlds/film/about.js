import { timeline } from "./rig.js"

// A second page, a second film: 49 frames in which the view sinks from a boat on paper waves to
// what swims below. It is the smallest film page: a journey with `film`, its route, and its page
// file with the poster (app/(journey)/about/page.js).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "Under the paper" }],
  sides: { intro: "center", more: "center" },
  words: { more: [0.36, 1] },
  stops: true,
  film: {
    frames: "/film/about/{n}.webp",
    half: "/film/about/half/{n}.webp",
    count: 49,
    size: [1920, 1080],
    at: [[0, 0], [at("intro", 0.55), 0], [at("more", 0.3), 48], [at("more", 1), 48]],
    poster: "/film/about/0000.webp",
    portrait: { frames: "/film/about/portrait/{n}.webp", half: "/film/about/portrait/half/{n}.webp", size: [864, 1872], crop: [0.275, 0, 0.725, 1.7333], focus: [0.5, 0.1], poster: "/film/about/portrait/0000.webp" },
  },
  daylight: [[0, 0]],
  labels: [
    { id: "stars", title: "stars cut through the whale", detail: "the light is behind the stage", anchor: [0.4047, 0.3898], from: at("more", 0.32), to: at("more", 0.999), side: "left", kind: "lead", wide: true },
  ],
}

export const JOURNEYS = [ABOUT]
