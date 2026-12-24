// The words of each page, keyed like its journey's beats. They are the words of a made-up tea
// (Wrenfold), written as its own page would be: replace every one with the owner's, from the brief.
export const BLENDS = [["oolong", "Dark Oolong"], ["jasmine", "Jasmine Green"], ["breakfast", "Breakfast Black"]]

export const HOME_COPY = {
  hero: {
    title: "Tea is a leaf before it is a drink",
    lede: "Wrenfold keeps its leaves whole, from the bush to the glass. Three blends, eighty grams to a carton.",
    action: ["See the three blends", "#journey-blends"],
  },
  inside: ["Lift the lid", "Heavy board lined with gold foil, and a paper bag rolled down to the leaf. Roll it up again after each glass and the tea keeps its scent."],
  pour: ["Then hot water", "Four minutes. The leaves turn over, open, and let their colour go. Nothing else goes in."],
  blends: ["Three blends", "Pick one. The leaf, the colour in the glass and the light change with it."],
  yours: ["Eighty grams", "About forty glasses, and most leaves are good for a second.", ["How the carton is made", "/about"], "Drag the carton to turn it."],
}

export const ABOUT_COPY = {
  intro: {
    title: "One sheet of board",
    lede: "The whole carton is cut from a single piece, printed on one side and faced with foil on the other. This is all of it.",
  },
  foil: ["Gold on the inside", "Foil keeps the damp out and the scent in. Four creases, six flaps and one seam turn it back into a carton. Wrenfold is made up for this example; a carton of yours would fold the same way.", ["Back to the start", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "An empty box",
  lede: "There is no page at this address. The tea is on the first page.",
  action: ["Back to the tea", "/"],
}
