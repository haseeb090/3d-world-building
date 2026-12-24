// The marks of a note pinned to the stone: a hairline from the words to the facet they name, ending
// in a small lozenge. In pixels from the pinned point, y down, for words that sit up and to the right.
const RING = "M0,-4.5 L4.5,0 L0,4.5 L-4.5,0 Z"

export function noteMarks(id, title, kind) {
  // The girdle's words hang under their point: the table's have the room above it.
  if (id === "girdle") return { leader: "M48,34 L5,3", ring: RING, rule: "M0,0", text: [54, -66] }
  const [tx, ty] = kind === "lead" ? [64, -52] : [54, -42]
  const y = ty + 8
  const length = Math.max(64, title.length * 13)
  return {
    leader: `M${tx - 6},${y} L5,-3`,
    ring: RING,
    rule: `M${tx - 6},${y} L${tx + length},${y}`,
    long: length + 6,
    text: [tx, -ty],
  }
}
