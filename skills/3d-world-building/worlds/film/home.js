import { timeline } from "./rig.js"

// The home page is a film: 120 frames of a paper theatre at first light, drawn when the site was
// made (make.cjs in the example) and played by the scroll (the film kit, film/FilmStage.js). It
// holds on one frame at each stop while the visitor reads and runs to the next between them; the
// page comes to rest on each stop with one gesture (`stops`). A real film's frames come from
// scripts/film-frames.cjs, which prints the lines to put here.
const beats = [
  { key: "hero", chapter: "start" },
  { key: "hold", chapter: "film" },
  { key: "frames", chapter: "film" },
  { key: "door", chapter: "end" },
]
const at = timeline(beats)

// Where the film holds, and the frame it holds on: the frames are the stills make.cjs eases
// between. The middle of each beat (where a stop lands) is inside its hold.
const hold = (key, frame, from = 0.3, to = 0.85) => [[at(key, from), frame], [at(key, to), frame]]

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "start", label: "Start" },
    { id: "film", label: "Film" },
    { id: "end", label: "End" },
  ],
  sides: { hero: "left" },
  cue: "hero",
  cueText: "scroll to play",
  stops: true,
  film: {
    frames: "/film/home/{n}.svg",
    count: 120,
    size: [1920, 1080],
    at: [...hold("hero", 0, 0, 0.7), ...hold("hold", 40), ...hold("frames", 80), ...hold("door", 119, 0.3, 1)],
    focus: [0.62, 0.5],
    poster: "/film/home/0000.svg",
    // A phone's own set: a part of the frame drawn as tall as a phone, with more ground under
    // it for the copy to stand over (crop: where it lies on the frame), laid from the top.
    portrait: { frames: "/film/home/portrait/{n}.svg", size: [800, 1732], crop: [0.4115, 0, 0.8281, 1.6037], focus: [0.5, 0], poster: "/film/home/portrait/0000.svg" },
  },
  // The copy's tone follows the film's light: blue hour behind light sheets, morning behind dark.
  daylight: [[at("hero", 0.7), 0], [at("hold", 0.3), 0.3], [at("hold", 0.85), 0.3], [at("frames", 0.3), 0.72], [at("frames", 0.85), 0.72], [at("door", 0.3), 1]],
  // Pinned to points of the frame ([u, v], 0 to 1), each while the film holds on that frame.
  // `wide`: shown on a wide window only (on a phone the opening's copy covers its point).
  labels: [
    { id: "layers", title: "six sheets of paper", detail: "each slides at its own speed", anchor: [0.719, 0.78], from: 0, to: at("hero", 0.68), side: "right", kind: "lead", wide: true },
    { id: "sun", title: "one circle, rising", anchor: [0.599, 0.53], from: at("hold", 0.32), to: at("hold", 0.84), side: "right", kind: "lead" },
    { id: "rim", title: "light on every edge", detail: "far hills catch it first", anchor: [0.677, 0.575], from: at("frames", 0.32), to: at("frames", 0.84), side: "right", kind: "lead" },
    { id: "door", title: "the next step", detail: "where the call to action goes", anchor: [0.669, 0.642], from: at("door", 0.32), to: at("door", 0.999), side: "right", kind: "lead" },
  ],
}

export const JOURNEYS = [HOME]
