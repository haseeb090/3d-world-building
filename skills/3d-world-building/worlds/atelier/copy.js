// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  hero: {
    title: "A coat sews itself",
    lede: "Twenty pieces of bottle green wool, cut double, chalked and pinned. Scroll, and they get up.",
    action: ["Inside the coat", "/about"],
  },
  rise: ["Up from the table", "Each piece has two shapes, flat and worn. The scroll takes it from one to the other, bending as cloth does, until its edges meet its neighbours' on the form."],
  stitch: ["Then the thread", "A point of light runs down every seam with saffron thread behind it. The collar comes down, the buttons find their places."],
  finish: ["Ready to be worn", "Belt tied, lapels turned, the hem moving a little in the air from the window.", ["Look inside", "/about"]],
}
// What the coat is, set under the last words as on a tailor's card.
export const CARD = [["Cloth", "Wool twill, bottle green"], ["Lining", "Silk, saffron"], ["Buttons", "Dark horn"], ["Pieces", "Twenty"]]

export const ABOUT_COPY = {
  intro: {
    title: "Inside the coat",
    lede: "Saffron silk behind the green, with a small figure woven in, and a linen cord where the two meet.",
  },
  pocket: ["A pocket for the watch", "Two lips of silk set in a tongue of wool. The buttonholes are worked in the same thread as the seams."],
  more: ["Close enough to count", "Twill, nap, horn and linen are drawn by the graphics card, not photographed, so they stay sharp however near the page goes.", ["Back to the table", "/"]],
}

// What an address that is not there says (app/not-found.js).
export const LOST_COPY = {
  title: "A loose thread",
  lede: "This address leads to no page.",
  action: ["Back to the coat", "/"],
}
