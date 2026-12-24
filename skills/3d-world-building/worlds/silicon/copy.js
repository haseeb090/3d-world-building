// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "A city the size of your hand",
    lede: "An example world: a circuit board through a macro lens. Scroll to fly in along one of its traces.",
    action: ["See the whole map", "/about"],
  },
  trace: ["Follow one light", "It runs by the clock, and faster while the page is read. Whatever it passes, it lights."],
  processor: ["Under the lid", "The lid lifts with the scroll. The blocks of the die change colour with the angle they are seen from, as thin films do."],
  memory: ["The answer comes home", "A hundred lights leave the memory together and run back to the processor. This is the place for the visitor's next step."],
}

export const ABOUT_COPY = {
  intro: {
    title: "Every route at once",
    lede: "A second page over the same board, seen from straight above with its traces lit.",
  },
  more: ["Streets inside the streets", "The die is laid out as the board is: rows of cores, the memory they share, and the lanes that lead away.", ["Back to street level", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "No route here",
  lede: "There is no page at this address, and no trace leads to one.",
  action: ["Back to the board", "/"],
}
