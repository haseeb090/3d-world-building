// The words of each page. The one with a title and a lede is the page's opening beat; the others
// are [heading, text, optional link].
export const HOME_COPY = {
  hero: {
    title: "The first coffee of the day",
    lede: "An espresso bar at eight in the morning: green tile, chrome, low sun on the floor.",
    action: ["Around the bar", "/about"],
  },
  counter: ["Baked before you came", "Croissants with their layers showing, canelés, small lemon tarts. A page that sells food has to make you hungry before it says a word."],
  pour: ["Twenty-five seconds", "The lever comes up as you scroll and the cup fills with it: two thin streams, and the crema closing over the top."],
  window: ["The table by the window", "The same cup, a minute later. This is where your address, your hours and one clear link would go.", ["See the bar up close", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    title: "Kept polished",
    lede: "The machine is turned metal, built from a few hundred lines of measurements. What you see in its chrome is the room it stands in.",
  },
  more: ["Tiled to the floor", "Every flute on the counter is a tile of its own, lit by the three windows across the room.", ["Back to the morning", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "An empty table",
  lede: "There is no page at this address. The coffee is at the bar.",
  action: ["Back to the bar", "/"],
}
