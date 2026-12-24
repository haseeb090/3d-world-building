// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "Once round the planet",
    lede: "A station in low orbit, and the ground turning under it. Scroll, and it goes from day into night and out again.",
    action: ["Look from above", "/about"],
  },
  hull: ["The way in", "A ring reaches out on six rods, and three petals bring the other ring true. Then twelve latches close."],
  night: ["The night side", "Towns string themselves along coasts and rivers. In the lookout under the station, the lights are on."],
  dawn: ["Sixteen sunrises a day", "The sun breaks over the rim, and its light runs down the wings through their gold film.", ["Look from above", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: "All of it is worked out here",
    lede: "No map was downloaded. The coasts, the rivers, the storm and every town at night are drawn once, on your own graphics card, as the page opens.",
  },
  more: ["Built in code", "White panels, stitched blankets, gold film and forty metres of truss are plain shapes in one file. The cells are drawn by a few lines of arithmetic.", ["Back to the start", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "Nothing out here",
  lede: "There is no page at this address. The station is overhead.",
  action: ["Back to the station", "/"],
}
