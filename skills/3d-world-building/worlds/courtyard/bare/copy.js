// The words of each page, keyed like its journey's beats. Every word here says what to replace:
// write the site's own from the brief.
export const HOME_COPY = {
  hero: {
    // Set as the later stops are, smaller and in one column: a scanned room is busy everywhere.
    sheet: true,
    title: "The room, as scanned",
    lede: "This is the owner's scan, set down by place-check. Replace these words with the brief's own, and the four stops in journeys/home.js with the room's own.",
    action: ["About this page", "/about"],
  },
  left: ["The left-hand wall", "A stop is where a visitor stands and what they look at. Replace this one with a place in the room worth stopping at."],
  right: ["The right-hand wall", "Build in code what the scan cannot carry: a thing to read close up, what a cropped window should show."],
  back: ["The way out", "End where the visitor's next step is: the door, the opening hours, a booking."],
}

export const ABOUT_COPY = {
  intro: {
    sheet: true,
    title: "A second page",
    lede: "The same room from two more stops. Replace them, and these words, with the page's own.",
  },
  more: ["Before it goes live", "Look at the scan with place-check --walls: crop what was seen through a window, and cut any person who has not agreed to be in it.", ["Back to the start", "/"]],
}
