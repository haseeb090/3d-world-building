// The words of each page, keyed like its journey's beats. They say what the example shows: replace them
// with the shop's own. The records, their makers and their prices are in shop/records.js.
export const HOME_COPY = {
  room: {
    title: ["Flick,", "pull,", "play."],
    lede: "An example record shop, open late. Scroll through the crate, take one out, and put it on.",
    action: ["Up the ladder", "/about"],
  },
  crate: ["Work through the crate", "Each scroll flicks a sleeve forward. Choose one here, or pick it out of the crate.", "The left and right arrow keys work too."],
  disc: ["Out into the light", "The disc slides out of its sleeve, and the lamp draws a thin fan of light across its grooves.", "Move the pointer and it runs round."],
  deck: ["On the deck", "The needle is down. The band of light on the wall follows the music."],
}

export const ABOUT_COPY = {
  intro: {
    title: "Up to the ceiling",
    lede: "The same shop, seen from among the lamps. The blue wave in the window is its sign.",
  },
  needle: ["Where the sound is", "A second stop, as close as the scene will go: one small point in one long groove.", ["Back to the crate", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "Not in the crate",
  lede: "There is no page at this address. The rest of the shop is open.",
  action: ["Back to the shop", "/"],
}
