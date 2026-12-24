import { timeline } from "./rig.js"

// The home page is a film: 145 frames of a paper theatre, drawn by film/draw.cjs when the site was
// made and played by the scroll (the film kit, film/FilmStage.js). It holds on one frame at each
// stop while the visitor reads and runs to the next between them; the page comes to rest on each
// stop with one gesture (`stops`). A real film's frames come from scripts/film-frames.cjs, which
// prints the lines to put here.
const beats = [
  { key: "hero", chapter: "night" },
  { key: "hold", chapter: "train" },
  { key: "sun", chapter: "sunrise" },
  { key: "door", chapter: "day" },
]
const at = timeline(beats)

// Where the film holds, and the frame it holds on. The middle of each beat (where a stop lands) is
// inside its hold.
const hold = (key, frame, from = 0.3, to = 0.85) => [[at(key, from), frame], [at(key, to), frame]]

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "night", label: "Night" },
    { id: "train", label: "Train" },
    { id: "sunrise", label: "Sunrise" },
    { id: "day", label: "Day" },
  ],
  sides: { hero: "center", hold: "center", sun: "center", door: "center" },
  // The words come up once the film has come to rest and are gone before it runs on, so that every
  // move has the stage to itself. (The opening's go as the visitor sets off.)
  words: { hold: [0.36, 0.8], sun: [0.36, 0.8], door: [0.36, 1] },
  cue: "hero",
  cueText: "scroll to play",
  stops: true,
  film: {
    frames: "/film/home/{n}.webp",
    half: "/film/home/half/{n}.webp",
    count: 145,
    size: [1920, 1080],
    at: [...hold("hero", 0, 0, 0.55), ...hold("hold", 48), ...hold("sun", 96), ...hold("door", 144, 0.3, 1)],
    poster: "/film/home/0000.webp",
    // A phone's own set is a stage of its own, built tall and drawn from the same sheets. A shorter
    // window (a tablet, a browser that keeps its bars) loses a little sky and more of the lake, so
    // that the words still stand on water (`focus`). (Its places are not the wide frame's, so a note
    // is for a wide window only.)
    portrait: { frames: "/film/home/portrait/{n}.webp", half: "/film/home/portrait/half/{n}.webp", size: [864, 1872], crop: [0.275, 0, 0.725, 1.7333], focus: [0.5, 0.2], poster: "/film/home/portrait/0000.webp" },
  },
  // The copy stands on deep water at the stage's foot, so it is light at every hour.
  daylight: [[0, 0]],
  labels: [
    { id: "fan", title: "a fan of 96 folds", detail: "opened by the sun", anchor: [0.62, 0.262], from: at("sun", 0.32), to: at("sun", 0.84), side: "right", kind: "lead", wide: true },
  ],
}

export const JOURNEYS = [HOME]
