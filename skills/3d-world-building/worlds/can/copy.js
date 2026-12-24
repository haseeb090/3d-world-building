// The words of each page, keyed like its journey's beats. They are the words of a made-up drink
// (Sollund), written as its own page would be: replace every one with the owner's, from the brief.
export const FLAVOURS = [["citrus", "Lemon & Lime"], ["mint", "Garden Mint"], ["berry", "Wild Blueberry"]]

export const HOME_COPY = {
  hero: {
    title: "Pressed fruit, cold water, bubbles",
    lede: "Sollund is sparkling water with a squeeze of the real thing in it. Three flavours, and nothing else in the can.",
    action: ["See the three flavours", "#journey-flavours"],
  },
  back: ["Read the back", "Carbonated spring water, lemon juice, lime juice, natural flavouring. That is the whole list. No sugar goes in, and nothing with a number for a name."],
  open: ["Open it cold", "Straight from the fridge, or over ice with a slice of whatever is in it. The colder the can, the longer the fizz stays."],
  flavours: ["Three flavours", "Pick one: the whole set turns its colour, and the fruit on it changes. The other two come up out of the water."],
  yours: ["A case of twelve", "Four of each, or twelve of the one you like best.", ["How the can is made", "/about"], "Drag the can to turn it."],
}

export const ABOUT_COPY = {
  intro: {
    title: "How the can is made",
    lede: "One printed wall of aluminium, a lid and a tab. All of it can go back to the furnace and come out a can again.",
  },
  label: ["The whole label, flat", "Peeled off the can, the print is one picture, 208 millimetres by 100. The front sits in the middle, the story and the small print to its right, and the seam hides at the back."],
  parts: ["Lid, body, print", "The body is drawn up from one disc of metal and printed while it is still an open tube. The lid is seamed on after filling. Sollund is made up for this example.", ["Back to the start", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "This one is empty",
  lede: "There is no page at this address. The cold ones are on the first page.",
  action: ["Back to the cans", "/"],
}
