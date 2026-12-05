import { timeline } from "./rig.js"

// A second page, a second film: 60 frames of a lake made of paper strips, a boat crossing to a
// jetty. It is the smallest film page: a journey with `film`, its route, and its page file with
// the poster (app/(journey)/about/page.js).
const beats = [
  { key: "intro", chapter: "about" },
  { key: "more", chapter: "about" },
]
const at = timeline(beats)

export const ABOUT = {
  id: "about",
  beats,
  chapters: [{ id: "about", label: "About" }],
  stops: true,
  film: {
    frames: "/film/about/{n}.svg",
    count: 60,
    size: [1920, 1080],
    at: [[0, 0], [at("intro", 0.7), 0], [at("more", 0.3), 59], [at("more", 1), 59]],
    focus: [0.64, 0.5],
    poster: "/film/about/0000.svg",
    // A phone's own set: a part of the frame drawn as tall as a phone, with more ground under
    // it for the copy to stand over (crop: where it lies on the frame), laid from the top.
    portrait: { frames: "/film/about/portrait/{n}.svg", size: [800, 1732], crop: [0.4323, 0, 0.849, 1.6037], focus: [0.5, 0], poster: "/film/about/portrait/0000.svg" },
  },
  daylight: [[0, 1]],
  labels: [
    { id: "strips", title: "five strips of water", detail: "neighbours slide opposite ways", anchor: [0.7, 0.92], from: 0, to: at("intro", 0.68), side: "right", kind: "lead", wide: true },
    { id: "boat", title: "a boat, crossing", anchor: [0.69, 0.6], from: at("more", 0.32), to: at("more", 0.999), side: "left", kind: "lead" },
  ],
}

export const JOURNEYS = [ABOUT]
