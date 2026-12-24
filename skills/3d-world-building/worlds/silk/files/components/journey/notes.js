// The marks of a note pinned to the silk: a thread that hangs from the words to the point they are
// about, and the knot it ends in. In pixels from the pinned point, y down, for words that sit up and
// to the right.
export function noteMarks(id, title, kind) {
  const [tx, ty] = kind === "lead" ? [70, -40] : [54, -32]
  return {
    leader: `M${tx - 10},${ty} C${tx * 0.42},${ty + 4} ${tx * 0.12},${ty * 0.42} 0,-3`,
    ring: "M0,-3 A3,3 0 1 1 0,3 A3,3 0 1 1 0,-3",
    rule: "",
    text: [tx, -ty - 26],
  }
}
