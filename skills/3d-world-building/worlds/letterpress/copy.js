// The words of each page, keyed like its journey's beats. A title is a list of lines: each is set
// as large as fills the column, as a broadside is (routes/Bill.js). Placeholder copy that says what
// the example shows: replace every word with the subject's own.
export const HOME_COPY = {
  hero: {
    title: ["A poster", "printed", "by hand"],
    lede: "Maple letters and lead ones, cut backwards and locked in an iron frame. Scroll, and they print one sheet.",
    action: ["See the prints drying", "/about"],
  },
  ink: [["Ink goes", "on thin"], "The roller leaves a coat on the tops of the letters. Nothing lower than a letter takes any, so nothing else will print."],
  pull: [["One sheet", "one pass"], "Thick cotton paper lies down on the wet type. The iron cylinder runs over it once, and presses the two together."],
  print: [["Then peel", "it back"], "It comes up from one corner, the right way round. The blue went down first. Where the red crosses it, two inks make a third.", ["See a dozen of them drying", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: ["Hung up", "to dry"],
    lede: "A second page in the same shop: a dozen pulls of one poster, each in its own two inks.",
  },
  more: [["No two", "the same"], "The wood shows its grain where the ink sat thin, and every letter stands a little way into the cotton.", ["Back to the press", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: ["Out of", "print"],
  lede: "There is no page at this address.",
  action: ["Back to the press", "/"],
}
