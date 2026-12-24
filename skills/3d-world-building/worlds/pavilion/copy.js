// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "One house, one day",
    lede: "An example page for an architect. The house stands still, and the light goes round it from first sun to the lamps.",
    action: ["See it from above", "/about"],
  },
  wall: ["Noon", "The sun comes down a slot in the roof and rakes the long wall. Every board of its formwork shows, and every hole the ties left."],
  room: ["Late afternoon", "Low enough now to come in under the roof, it lies along the oak and climbs the concrete. The pool sends its own light up to the ceiling."],
  evening: ["Blue hour", "The day has gone round. What the glass kept in, it gives back, once to the garden and once to the water.", ["See it from above", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: "From above",
    lede: "A second page over the same house: the garden on its roof, the birch that grows up through it, and the slabs that cross the water.",
  },
  more: ["Under the roof", "Five steel crosses carry it, each with a dark neck, so that it seems to rest on nothing. Its edge hangs two centimetres below the ceiling, and rain lets go there.", ["Back to the morning", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "Off the plan",
  lede: "There is no page at this address.",
  action: ["Back to the house", "/"],
}
