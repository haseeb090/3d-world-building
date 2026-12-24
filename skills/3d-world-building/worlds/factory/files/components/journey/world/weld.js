// When each arc burns, and where its torch is meanwhile. All of it follows one clock, so the line
// works in time: every other station welds while those between them move on to their next place.
//
// An arc comes up in half a second, burns for a second and dies away as slowly. Nothing here may
// flash: quick changes of bright light can bring on a seizure (WCAG 2.3.1), and a line of arcs fills
// the picture. weld.test.mjs holds that.
export const TURN = 4.6 // seconds from one weld to the next
export const RISE = 0.5
export const BURN = 1.2
export const FADE = 0.8
// Where in a turn everything stands while the page is asked to hold still: half way through a burn.
export const STILL = RISE + BURN * 0.55

const smooth = (from, to, x) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t) }
const mix = (a, b, t) => a.map((value, index) => value + (b[index] - value) * t)

// How far into its own turn a station is, in seconds, and how many turns it has done.
export function turnOf(clock, late = 0) {
  const turns = clock / TURN - late
  const done = Math.floor(turns)
  return [(turns - done) * TURN, done]
}

// How strongly the arc burns, 0 to 1.
export const arcAt = (into) => smooth(0, RISE, into) * (1 - smooth(RISE + BURN, RISE + BURN + FADE, into))

// Where the tip of the wire is: along its seam while the arc burns, then off the work, across, and on
// to the start of the next. `seams` are [[from, to], ...], `off` the way the torch draws back.
export function tipAt(seams, off, into, done) {
  const [from, to] = seams[((done % seams.length) + seams.length) % seams.length]
  const next = seams[(((done + 1) % seams.length) + seams.length) % seams.length][0]
  const welded = RISE + BURN + FADE * 0.6
  if (into < welded) return mix(from, to, into / welded)
  const share = smooth(welded, TURN - 0.12, into)
  const lift = Math.sin(share * Math.PI) ** 0.8 * 0.2
  return mix(to, next, share).map((value, index) => value + off[index] * lift)
}
