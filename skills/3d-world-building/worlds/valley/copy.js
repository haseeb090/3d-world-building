// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "A valley, walked by scrolling",
    lede: "An example world of open country: ground that rises and falls, a river, woods, and two things that are built as you reach them.",
    action: ["A second page", "/about"],
  },
  river: ["Ground is a function", "The whole valley is one mesh. Its height and its colour at any point are two small functions in the world file, so the camera and every tree can ask how high the ground is where they stand."],
  bridge: ["Things can arrive with you", "Anything built by hand can be given a moment on the journey. Until then it is not there; then it grows in, and its shadow with it."],
  cabin: ["End somewhere", "A ride should finish at a place that means the visitor's next step. This is where the call to action goes."],
}

export const ABOUT_COPY = {
  intro: {
    title: "A second page",
    lede: "The same valley, finished, seen from the cabin's porch. The scene did not reload to get here: it cut to this page's ride under the loader.",
  },
  more: ["Three files make a page", "A journey, a route that holds the copy, and the page with its metadata.", ["Back to the start", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "Off the trail",
  lede: "There is no page at this address. The valley is behind you.",
  action: ["Back to the trail", "/"],
}
