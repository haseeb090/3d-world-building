// The words of each page, keyed like its journey's beats. They are the words of a made-up shop, written as
// its own page would be: replace every one with the owner's, from the brief.
export const HOME_COPY = {
  hero: {
    title: "Flowers by the handful",
    lede: "A small shop at opening time: five kinds of flower on a wet counter, and a bunch that is made up from the ones you pick.",
    action: ["Make up a bunch", "#journey-choose"],
  },
  choose: ["Pick your stems", "Choose a kind and a handful of it joins the bunch. Choose it again and it goes back to its bucket."],
  wrap: ["Paper, then twine", "The sheet folds round as you scroll, one side over the other. The twine goes round three times and ties its own bow."],
  done: ["A place by the window", "The stems bend where they meet the water, as they will on your own table. Your address, your hours and one clear link would go here.", ["See the flowers up close", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: "Seven kinds, petal by petal",
    lede: "Each flower is built from thin sheets, and every sheet has its own curl, its own veins and the light coming through it.",
  },
  more: ["Held up to the light", "The sun is behind them here. Where petals lie over one another less of it comes through, and their edges draw themselves.", ["Back to the counter", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "Nothing in this bucket",
  lede: "There is no page at this address. The flowers are at the counter.",
  action: ["Back to the counter", "/"],
}
