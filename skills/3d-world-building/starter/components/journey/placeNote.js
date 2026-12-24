import { smooth } from "./path.js"

// Where the notes stand in the window: those pinned to the scene (world/Scene.js) and those on a film
// (the film kit). A note's words run to one side of the point it is about. It turns to the other
// side where it would run off the window, or lie on the page's own type (`ride.taken`: the words that
// are up, and the rail); and where neither side is free it waits until one is.

const EDGE = 28 // px kept from the window's edge

// A note of a size ({ tx, ty: where its words begin, seen from its point; across, tall: where they end })
// with its words to one side of its point: where it stands, how far it comes into the window's edge there,
// and whether the place is free: inside the window, and `margin` px off whatever is taken.
export function standNote(side, size, [left, top], { width, height, bar = 0, taken = [] }, margin = 14) {
  const room = size.across + EDGE
  // Words below their point have no other side to turn to: they slide in from the edge, a
  // little. On a phone there is rarely room on either side, so every note may slide, and far.
  const slide = width < height ? 420 : side === "below" ? 160 : 0
  const x = side === "left" ? Math.min(Math.max(left, room), left + slide) : Math.max(Math.min(left, width - room), left - slide)
  // Words above the point need their own height clear below the header bar.
  const y = side === "below" ? top : Math.max(top, bar + size.tall + 10)
  const [across, down] = [side === "left" ? -1 : 1, side === "below" ? 1 : -1]
  const box = (x0, y0, x1, y1) => {
    const [a, b, c, d] = [x + across * x0, y + down * y0, x + across * x1, y + down * y1]
    return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]
  }
  const [leader, words] = [box(0, 0, size.tx, size.ty), box(size.tx, size.ty, size.across, size.tall)]
  const over = Math.max(0, EDGE - words[0], words[2] + EDGE - width)
  const lies = (one) => taken.some((held) => one[0] < held[2] + margin && one[2] > held[0] - margin && one[1] < held[3] + margin / 2 && one[3] > held[1] - margin / 2)
  return { side, x, y, over, free: over <= EDGE - margin && !lies(leader) && !lies(words) }
}

// The side a note is written on: its own, or the other where that is the better one.
export function sideOf(label, size, point, window) {
  const own = standNote(label.side, size, point, window)
  if (label.side === "below" || (own.free && !own.over)) return own
  const other = standNote(label.side === "left" ? "right" : "left", size, point, window)
  return other.free && (!own.free || other.over < own.over) ? other : own
}

// From the point to the far end of the words, and how far the words stand from it. A long title runs
// past its box, so the box alone would measure short. And the rule under them is drawn out to their length
// (`--rule`: so many times what notes.js drew).
function measure(element) {
  const words = element.lastElementChild
  const [tx, ty, long] = ["--tx", "--ty", "--long"].map((name) => parseFloat(element.style.getPropertyValue(name)) || 0)
  const wide = Math.max(words?.offsetWidth || 260, words?.firstElementChild?.scrollWidth || 0)
  if (long) element.style.setProperty("--rule", ((wide + 6) / long).toFixed(3))
  return { tx, ty, across: wide + tx, tall: (words?.offsetHeight || 56) + ty + 4 }
}

// One note, once a picture. `spot` is its point ([left, top], px) and how much of the note may be seen
// from there (`seen`, 0 to 1). `pens` keeps how much of each note is written, `sizes` what it measures.
export function placeNote(label, element, { point, seen }, { ride, t, width, height, delta, pens, sizes }) {
  const before = pens.get(label.id) || 0
  const due = t >= label.from
  const shown = seen * (1 - smooth(label.to - 0.12, label.to, t))
  if (!(due || before > 0) || shown <= 0.01 || (label.wide && width < height)) {
    if (element.style.opacity !== "0") element.style.opacity = "0"
    if (!due && before > 0) pens.set(label.id, 0)
    return
  }
  const size = sizes.get(label.id) || measure(element)
  sizes.set(label.id, size)
  const window = { width, height, bar: ride.clear[0], taken: ride.taken }
  // One that is being written keeps its side. Once that is no longer free it is rubbed out, and
  // written again on the other if that is.
  const held = before > 0 && !ride.still && element.dataset.side
  const at = held ? standNote(held, size, point, window, 4) : sideOf(label, size, point, window)
  const write = due && at.free
  // Written in about a second, and rubbed out faster.
  const written = ride.still ? (write ? 1 : 0) : Math.min(1, Math.max(0, before + (write ? delta / (label.kind === "lead" ? 1.15 : 0.8) : -delta / 0.3)))
  // A note slides whole, its ring and leader with its words: slid far on a phone it would point at
  // nothing, so there it fades out instead of standing beside the wrong thing.
  const astray = width < height ? 1 - smooth(24, 64, Math.abs(at.x - point[0])) : 1
  element.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0)`
  element.style.opacity = (shown * astray).toFixed(2)
  if (element.dataset.side !== at.side) element.dataset.side = at.side
  if (written !== before) {
    pens.set(label.id, written)
    element.style.setProperty("--draw", written.toFixed(3))
  }
}
