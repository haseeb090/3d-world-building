// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "The tide comes in as you read",
    lede: "It is low water on a clear morning. Scroll, and the sea climbs the wall and lifts the boats with it.",
    action: ["See it from the hill", "/about"],
  },
  quay: ["The stair goes under first", "Weed and iron rings mark how far the sea comes up. Read on, and it takes them back step by step."],
  boats: ["Everything afloat goes up with it", "Each hull rides at the height the water has reached. The ropes that were tight at low water now hang slack."],
  light: ["High water, and the lamp is lit", "The sun has gone round while you were reading. From here on the light turns by itself, for as long as you like to stay.", ["See it from the hill", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: "The same water, going out",
    lede: "One harbour, two pages. Nothing is loaded again: this one looks down on it, and starts at the top of the tide.",
  },
  more: ["Down on the shingle", "Here the page lets the sea out again, until the varnished boat lies on the stones it was floating over.", ["Back to the quay", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "An empty berth",
  lede: "There is no page at this address. The boats are along the quay.",
  action: ["Back to the quay", "/"],
}
