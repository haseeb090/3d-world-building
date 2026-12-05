// How a visit opens (Arrival.js) and how far the scene is drawn in from the screen's edges
// (Inset.js): the ways there are, how long each takes, the size a word is set at. Plain
// JavaScript, so the tests can hold it.
import { read } from "../effects/lens.js"

// For each way of arriving: `lead`, ms from the start of the opening until the hero's first line
// comes up, and `open`, ms until the sheet is quite gone.
export const ARRIVALS = {
  iris: { lead: 450, open: 1300 },
  frame: { lead: 950, open: 1700 },
  type: { lead: 1000, open: 1500 },
  dots: { lead: 550, open: 1400 },
  rift: { lead: 450, open: 1200 },
}

// The hero's lines come up one after another: at most so many, this far apart, each taking this long.
export const LINES = { count: 6, gap: 90, takes: 760 }

// When an arrival is over and its sheet can go: the opening done and every line up.
export const overAfter = (by) => Math.max(ARRIVALS[by].open, ARRIVALS[by].lead + (LINES.count - 1) * LINES.gap + LINES.takes) + 60

// The least time the sheet stands, so that a quick machine still shows the mark, and how long to
// wait for the scene before opening whatever has happened: ms.
export const HOLD = 700
export const WAIT = 7000

// The size a word is set at across a picture 1600 by 900, and the length it is spaced out to: as
// large as its letters allow, never taller than half the picture, never wider than it.
export function wordSize(word) {
  const letters = Math.max(1, [...String(word)].length)
  const size = Math.round(Math.min(430, 1300 / (0.66 * letters)))
  return { size, length: Math.round(Math.min(1400, letters * size * 0.68)) }
}

// How far in the scene is drawn at `t`, from a journey's `inset: [[t, share], ...]`: a share of
// the window's shorter side, never more than a fifth of it.
export const insetAt = (stops, t) => Math.min(0.2, Math.max(0, read(stops, t, (a, b, u) => a + (b - a) * u) ?? 0))
