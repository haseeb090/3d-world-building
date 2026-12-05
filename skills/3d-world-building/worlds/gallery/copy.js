// The words of each page, keyed like its journey's beats. Placeholder copy that says what the
// example shows: replace every word with the subject's own, from the brief.
export const HOME_COPY = {
  // The openings stand on a sheet, as wall labels do: the room behind them is detailed and bright.
  hero: {
    sheet: true,
    title: "A gallery, drawn in code",
    lede: "An example of the effects kit: pictures from the page drawn in the scene, a lens that pulls focus, and a change of page that walks through a door. Every work on these walls is an SVG written by hand.",
    action: ["Through to the next room", "/about"],
  },
  focus: ["A lens that pulls focus", "Each stop says what the lens is focused on. Here it holds on the nearest frame, then pulls to the next as the page goes on. The rest of the room goes soft, so the eye goes where the words do. This label opened through an iris of its own as it came up the page."],
  pictures: ["The page's own picture, drawn in the scene", "This picture is a real image in the page. The scene draws it where it lies, so it ripples where the pointer crosses it, bends a little as the page scrolls, and arrives with a wipe. Hold the pointer on it, or tap it, and a lens opens on the pencil drawing under the paint."],
  door: ["Through the door", "The way to the next page is a move, not a cut: the camera walks on through the doorway as the light comes up, and the next room opens once it is ready. This label leans to the pointer, as a card held in the hand would.", ["Into the next room", "/about"]],
}

export const ABOUT_COPY = {
  intro: {
    sheet: true,
    title: "The room beyond",
    lede: "One long work under a skylight of its own. The scene did not reload to get here: the camera walked on through the door, and the page changed under the light.",
  },
  more: ["Back the other way", "Leaving this room is a wipe in the theme's colours. The browser's back and forward still work, and cut as they always did. This label came in with a wipe too, and the work under it has its drawing under the paint.", ["Back to the hall", "/"]],
}

// The works the pages show again as pictures of their own: the file, and what it shows. `under`
// is the picture a lens opens on where the pointer is held (effects/Picture.js): here the pencil
// drawing each work was set out from, drawn to the same size so the two lie one on the other.
export const PICTURES = {
  pictures: {
    src: "/works/orbits.svg",
    width: 800,
    height: 1000,
    alt: "A blue disc on cream, a black half disc under it, a yellow disc and a red dot, ringed by a thin black arc",
    under: "/works/orbits-sketch.svg",
    underAlt: "The same work as a pencil drawing on squared paper: compass circles, centre marks, and hatching where the colour goes",
  },
  more: {
    src: "/works/meridian.svg",
    width: 1500,
    height: 600,
    alt: "Three bands of blue from deep to pale, crossed by a yellow upright, with a small black square and a red dot",
    under: "/works/meridian-sketch.svg",
    underAlt: "The same work as a pencil drawing on squared paper: ruled bands hatched in, the upright, a crossed square and a ringed dot",
  },
}
