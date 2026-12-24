// The words of each page, keyed like its journey's beats. The shop and its prices are made up for this
// example: replace every one with the owner's, from the brief.
//
// `line` is the one that runs the width of the window on the pavement. `fit` is how many of its own
// letter heights (em) it is wide in the site's display face, which is what sizes it (app/site.css). A
// phone breaks it where the text does, and `tall` is the same for the widest of those rows.
export const HOME_COPY = {
  hero: {
    line: "Built to\nyour order",
    fit: 8,
    tall: 4.65,
    words: "An example shop that sells one bicycle. Scroll, and it comes apart in the air and flies together again. Then pick its paint, its bars and its tyres.",
    action: ["Choose yours", "#journey-order"],
  },
  apart: {
    line: "Eight tubes,\n56 spokes,\none chain",
    fit: 14,
    tall: 4.98,
    words: "Each part is a model of its own, hung near the place it came from. Keep scrolling and each flies back.",
  },
  order: {
    title: "Make it yours",
    turn: "Drag the bicycle to turn it.",
    still: "The picture shows the saffron one.", // where no scene can be drawn, whatever is chosen
    words: "The shop and its prices are made up.",
  },
  road: {
    line: "Now take the\nlong way home",
    fit: 12.25,
    tall: 6.48,
    words: "The one you put together, leant on the sea wall at the end of the street.",
    link: ["See how the parts fit", "/about"],
  },
}

export const ABOUT_COPY = {
  intro: {
    line: "A tooth for\nevery link",
    fit: 9.25,
    tall: 4.76,
    words: "The chain is laid link by link round the ring, the cog and the two small wheels. Scroll, and it runs.",
  },
  joint: {
    line: "No seam where\nthe tubes meet",
    fit: 13,
    tall: 6.54,
    words: "Each tube is drawn out into the next in one smooth sweep, and the paint goes over all of it at once.",
    link: ["Back to the whole bicycle", "/"],
  },
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  line: "A wrong\nturning",
  fit: 7.3,
  tall: 3.75,
  words: "There is no page at this address.",
  action: ["Back to the road", "/"],
}
