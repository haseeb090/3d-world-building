// The words of each page, keyed like its journey's beats. They are the words of a made-up app
// (Neap, a tide app), written as its own page would be: replace every one with the owner's, from
// the brief.
export const SCREENS = [["tide", "Tide"], ["shore", "Shore"], ["week", "Week"]]

export const HOME_COPY = {
  hero: {
    title: "Know where the sea will be",
    lede: "Neap is a tide app for people who walk, swim and work on the shore. One curve, one night, and the hour you have to be back.",
    action: ["Follow the tide", "#journey-tide"],
  },
  tide: ["One night, one curve", "Scroll, and the point goes round from dusk to first light. The sea goes with it: up the stone to high water, and away again."],
  apart: ["It tells you before it turns", "The causeway home goes under at 08:43. Neap says so in good time, on the glass, with the minute to start back."],
  screens: ["Three screens, no more", "Tonight's tide. The shore, with what dries and when. The week, to choose a morning by."],
  yours: ["On every screen you own", "Plan the week on a laptop, keep the chart on a tablet, take the phone down to the water.", ["How it knows", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: "How it knows",
    lede: "The moon, the sun and the shape of the bay. Every tide is worked out on the phone itself, so it needs no signal out on the rocks.",
  },
  more: ["Made for wet hands", "Large figures, one thing at a time, and dark enough to keep your eyes used to the night. Neap is made up for this example.", ["Back to the shore", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "Too far out",
  lede: "There is no page at this address, and no signal for one.",
  action: ["Back to the shore", "/"],
}
