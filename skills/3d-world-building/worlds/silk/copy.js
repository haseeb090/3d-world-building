// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "A hall of silk",
    lede: "An example for a fashion house. Five colours hang in rows, and the light comes through them.",
    action: ["See it on the bolt", "/about"],
  },
  part: ["They part for you", "Every length hangs from a rail. It draws aside as the page reaches it, and its folds gather."],
  close: ["One length, close to", "The weave, the fold and the weight of the hem. The light runs down the cloth as you read."],
  dress: ["Then it is cut", "A dress of the same crimson, turning on its stand. This is the place for the visitor's next step.", ["See it on the bolt", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: "On the bolt",
    lede: "A second page at the other end of the hall: the five silks as they arrive, on a long table.",
  },
  more: ["One unrolls", "The saffron runs down the table as you scroll. How much is off the bolt is one number in the journey.", ["Back to the hall", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "Nothing on this bolt",
  lede: "There is no page at this address. The silk is in the hall.",
  action: ["Back to the hall", "/"],
}
