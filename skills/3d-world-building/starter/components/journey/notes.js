// The marks of a note pinned to the scene: a leader from the words to the point it is about, a
// ring round the point, and a rule under the words. These are plain on purpose. How a site's
// notes are drawn is part of its character (a brush stroke, a blueprint callout, a museum label,
// a hand-written scrawl), so redraw them for the subject; the page draws whatever paths these
// are, in the order arrow, head, flourish.
//
// Coordinates are pixels from the pinned point, y down, for a note whose words sit up and to the
// right. The page mirrors them for the other sides.
export function noteMarks(id, title, kind) {
  const lead = kind === "lead"
  // Where the bottom-left corner of the words sits.
  const [tx, ty] = lead ? [54, -62] : [42, -46]
  const length = Math.min(240, Math.max(56, title.length * (lead ? 9.5 : 8)))
  const y = ty + 8
  return {
    arrow: `M${tx - 6},${y} L8,-8`,
    head: "M0,-5 A5,5 0 1 1 0,5 A5,5 0 1 1 0,-5",
    flourish: `M${tx - 6},${y} L${tx + length},${y}`,
    text: [tx, -ty],
  }
}
