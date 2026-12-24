// The words of each page, keyed like its journey's beats. They say what the example shows: replace
// every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "One blue stone",
    lede: "An example page for a ring. Every ray in the stone is followed through its cut as you look.",
    action: ["Along the band", "/about"],
  },
  cut: ["Out of its claws", "The claws ease open and the stone lifts. Each facet is a flat plane, and each one is seen in the others."],
  through: ["Through the stone", "Come close enough and the picture is the inside of it: light turned back at every facet until one lets it go."],
  worn: ["The light it throws", "On a pale stone the same rays come out as a net, and the net moves with the lamp. Another stone bends and colours it another way."],
}

// The stones there are to choose from (facet/stone.js), and the colour that marks the chosen one.
export const STONE_NAMES = [
  ["sapphire", "Sapphire", "#6f9dff"],
  ["emerald", "Emerald", "#3fcf8e"],
  ["diamond", "Yellow diamond", "#f3d65c"],
]

export const ABOUT_COPY = {
  intro: {
    title: "Eighteen small stones",
    lede: "Nine to a side, each cut and traced like the large one, and held by beads raised from the band.",
  },
  more: ["Eight claws", "Two at each corner. Under them the head is open, so that light can reach the back of the stone.", ["Back to the ring", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "An empty setting",
  lede: "There is no page at this address. The stone is on the first.",
  action: ["Back to the stone", "/"],
}
