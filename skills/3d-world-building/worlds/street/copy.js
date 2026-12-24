// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "The rain has just stopped",
    lede: "An example place: a small street late in the evening. Walk down it and the shops light up ahead of you, one after another.",
    action: ["Look into a window", "/about"],
  },
  shops: ["Five shops light the road", "The tube of a sign catches, goes out, and holds. Then the lamps inside come up, and the wet asphalt has the whole of it a second time."],
  lights: ["Bent glass, a little gas", "Every sign is a length of tube with its ends turned back to the board. Lamps, bulbs and signs are nearly all the light there is."],
  door: ["The last door is still open", "The rails go round the corner and the walk ends here. This is the place for the visitor's next step."],
}

export const ABOUT_COPY = {
  intro: {
    title: "Seen from the iron stair",
    lede: "A second page in the same street. Everything is lit, and the road shows how much of the picture is reflection.",
  },
  more: ["Rooms behind the glass", "Each window is the front of a small room with its own lamps. This one has a ladder, and more books than shelves.", ["Back up the street", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "The wrong street",
  lede: "There is no page at this address. The lights are round the corner.",
  action: ["Back round the corner", "/"],
}
