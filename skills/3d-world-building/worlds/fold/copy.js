// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "One sheet of paper",
    lede: "Scroll, and it folds itself into a lamp. An example product page, drawn live.",
    action: ["Look inside the shade", "/about"],
  },
  crease: ["Fold on every line", "Each panel stays flat and turns only on its edges. From here to the finished shade, nothing is stretched."],
  gather: ["The lean makes the twist", "The lines were drawn a little off upright. So when the strip closes round its ring, the whole shade has to turn."],
  light: ["Now turn it on", "Light comes through one layer of paper and goes warm where two panels face each other. The visitor's next step goes here."],
}

export const ABOUT_COPY = {
  intro: {
    title: "Inside the shade",
    lede: "A second page in the same room. The camera stands on the table and looks up through the pleats.",
  },
  more: ["Held by its own waist", "The twist draws the middle in. That is all that keeps the shade up: it rests on one steel ring and three thin arms.", ["Back to the table", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "A blank sheet",
  lede: "There is no page at this address, only paper.",
  action: ["Back to the table", "/"],
}
