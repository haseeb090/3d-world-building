// The open notebook: where its paper lies, what is written on it, and where the point of the pen is
// at each moment of the writing. The world builds the notebook from this, the scene draws its two
// top leaves and the ink, and the journey pulls focus to the nib with it. Plain numbers.
import { write } from "./script.js"

// It lies turned a little, as a writer turns it. A leaf is `wide` by `high`; `left` and `right` are
// how thick the leaves lie on either side of where it is open.
export const BOOK = { at: [-0.1, 0.05, 1.25], turn: 0.1, wide: 1.48, high: 2.1, left: 0.1, right: 0.15, board: 0.034 }

const smooth = (from, to, value) => {
  const u = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return u * u * (3 - 2 * u)
}

// How high above the blotter the paper is, `u` metres out from the fold and `v` toward the reader
// from the middle of the page. `level` 1 is the leaf on top and 0 the one against the board. Every
// leaf comes down into the fold, swells beside it, and lies nearly flat from there on.
export function leafAt(side, u, v, level = 1) {
  const thick = side < 0 ? BOOK.left : BOOK.right
  const lies = thick * (1 - Math.exp(-((u / 0.1) ** 1.2))) + 0.03 * Math.exp(-(((u - 0.3) / 0.2) ** 2)) - 0.02 * (u / BOOK.wide) ** 2
  // The corner a page is turned by has been turned so often that it curls.
  const corner = side > 0 ? 0.12 * (smooth(BOOK.wide - 0.62, BOOK.wide + 0.1, u) * smooth(BOOK.high / 2 - 0.85, BOOK.high / 2 + 0.1, v)) ** 1.6 : 0.09 * (smooth(BOOK.wide - 0.5, BOOK.wide + 0.1, u) * smooth(-BOOK.high / 2 + 0.6, -BOOK.high / 2 - 0.1, v)) ** 1.6
  return BOOK.board + 0.01 + level * lies + corner * level ** 9
}

const [COS, SIN] = [Math.cos(BOOK.turn), Math.sin(BOOK.turn)]
// A place on the paper in the world: `x` across from the fold (left of it below 0), `v` down the page.
export const onPage = (x, v, over = 0) => [BOOK.at[0] + x * COS + v * SIN, BOOK.at[1] + leafAt(Math.sign(x) || 1, Math.abs(x), v) + over, BOOK.at[2] - x * SIN + v * COS]

// What the pen writes, and what was written before. RULE is how far apart the paper's lines are.
const RULE = 0.1
export const SENTENCE = {
  lines: ["This line is written", "as you scroll, and", "dries behind the pen."],
  at: [0.17, 0.4],
  set: { size: 0.071, leading: RULE * 2, seed: 3, nib: [0.28, 0.055, 34] },
}
// The sentence is drawn on a picture of its own: that much of the right page (left, top, wide, high).
export const WET = [0.1, 0.21, 1.36, 0.68]
export const TITLE = { lines: ["An evening at the desk"], at: [0.2, -0.7], set: { size: 0.044, leading: RULE * 2, seed: 11, nib: [0.27, 0.05, 34] } }
export const EARLIER = {
  lines: [
    "Everything on this desk is drawn by the",
    "browser at ten times its size. The top is",
    "walnut, and the blotter is leather with a",
    "gold line pressed into it. There is one lamp.",
    "Its shade is green glass laid over white, so",
    "it glows above and throws clean light below.",
    "The books are bound on raised bands. The",
    "ink in the well is the ink on this page.",
    "The pen moves when you scroll, and stops",
    "when you stop. The line behind it is wet for",
    "a while, and then it sinks into the paper.",
    "Rain gathers on the window and runs. Each",
    "drop holds the lights of the town upside",
    "down. The spectacles are here to bend these",
    "lines. The screen shows the page you are",
    "reading. The coffee is hot.",
  ],
  at: [-1.34, -0.7],
  set: { size: 0.031, leading: RULE, seed: 7, nib: [0.29, 0.06, 34] },
}

// And the letter that lies beside it: across from its middle, and down.
export const LETTER_WORDS = {
  lines: [
    "I have put the desk by the window, as you",
    "said, and I am writing this on it. The lamp",
    "throws a round of light no bigger than the",
    "page, and all the rest is walnut and rain.",
    "",
    "You would like the books. They have gold on",
    "their backs, and four ribs or five apiece,",
    "and one of them is only about ink.",
    "Look through the glasses at these lines. They",
    "swell in the middle and slip at the edge, as",
    "lines do under a lens. Then lift your eyes",
    "to the window and let the page go soft.",
    "",
    "The coffee is still too hot to drink. I will",
    "write the last line when you come to it.",
  ],
  at: [-0.6, -0.76],
  set: { size: 0.031, leading: RULE * 1.08, seed: 21, nib: [0.29, 0.06, 34] },
}

let made = null
// The sentence as strokes (script.js), written out once.
export const sentence = () => (made ??= write(SENTENCE.lines, SENTENCE.set))

// Where the pen's point is with `share` (0 to 1) of the sentence written: in the world, and how far
// over the paper.
const pen = {}
export function nibAt(share) {
  const { long, at } = sentence()
  at(Math.min(1, Math.max(0, share)) * long, pen)
  return onPage(SENTENCE.at[0] + pen.x, SENTENCE.at[1] + pen.y, pen.lift)
}
