// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "Over the high viaduct",
    lede: "A red train comes out of the rock and crosses seven stone arches, high above a mountain river. Scroll, and it runs.",
    action: ["Down to the river", "/about"],
  },
  viaduct: ["One line through the valley", "From up here the train is a red thread. The river has the floor of the gorge, so the line keeps to its rim, among the larches."],
  carriage: ["Four cars on a curve", "The locomotive leads and three coaches follow, each turning on its own two bogies, so the train bends as the stone does."],
  platform: ["The halt in the larches", "Geraniums at the windows, milk for the next train, and a clock that nobody hurries for."],
}
export const ABOUT_COPY = {
  intro: {
    title: "Down at the river",
    lede: "The same seven arches from the gravel under them. Every pier stands on the rock of the gorge and widens to its foot.",
  },
  more: ["Round the bend", "The arches stand on a curve, so that the line can leave the tunnel on one side and follow the slope on the other.", ["Back to the crossing", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "No train stops here",
  lede: "There is no page at this address. The line runs over the viaduct.",
  action: ["Back to the line", "/"],
}
