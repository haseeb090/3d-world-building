// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "Walk into a real place",
    lede: "A garden kept as a scan, behind a gate that was built for it. Scroll, and go in.",
  },
  scan: ["It keeps its light", "A scan holds the sun of the day it was taken: the glow in the leaves, the shade under the stones. Nothing in here is lit again."],
  built: ["Build beside it", "The bench and the bowl were never in the scan. They take the same sun as the garden and the shade of its tree, and both stand in one picture."],
  gate: ["Out by the same gate", "Scrolling is the walk. The path keeps inside the scan, where every view of it is whole.", ["How a scan is made", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: "How a place is scanned",
    lede: "Walk round it slowly with a phone, once at eye height and once low. An app turns the photographs into a scan, and one file of it goes into the site.",
  },
  more: ["It is made of points", "Every one has a place, a size and a colour, and together they are the garden. This one was computed when the site was made: your own place goes here.", ["Back to the gate", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "No path goes here",
  lede: "There is no page at this address. The garden is through the gate.",
  action: ["Back to the gate", "/"],
}
