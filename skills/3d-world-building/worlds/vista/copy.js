// The words of each page, keyed like its journey's beats. They say what the example shows: replace
// every word with the subject's own, from the brief. The photographs are stand-ins generated for
// this example: put the owner's own in their place before anything is shown.
export const HOME_COPY = {
  hero: {
    title: "Step into the photograph",
    lede: "Four landscapes, each stood up in its own depth. Scroll, and go in past the nearest tree.",
  },
  gorge: ["The near things pass first", "The moss beside you slides by while the falls hardly move, because that is how far off each of them is. Every photograph here has a map of its depth."],
  forest: ["Focus goes where you do", "The ferns are sharp first, then the log and the trees in the light behind it. The scroll pulls it, as a hand does on a lens."],
  ridges: ["Stay for the light", "End on the view people came for, and on what you would like them to do next. These four were generated for this example: yours go in their place.", ["See the lake taken apart", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: "Taken apart",
    lede: "The lake is four sheets of glass: the peaks, the water, the rocks and the tree. Behind each, what it hid has been filled in.",
  },
  more: ["Whole from one place", "Seen from where the camera stood, the sheets close into one photograph. Step aside, and each goes by at its own pace.", ["Back to the lake", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "Nothing behind it",
  lede: "There is no page at this address. The view is on the first.",
  action: ["Back to the view", "/", "text-link"],
}
