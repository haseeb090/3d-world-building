// What a film page works out, apart from drawing: which frame stands at a moment of the ride,
// the order frames are fetched in, which decoded frames are kept, what to show while the exact
// one is on its way, and where a frame lies on the screen. Plain JavaScript with no imports, so
// the tests load it in Node.
//
// A journey's `film` (FilmStage.js draws it):
//   frames    "/film/home/{n}.webp": {n} is the frame's number, four digits (0000, 0001...); or
//             the files' own addresses in order, as a list (a manifest of hashed names)
//             Addresses are from the site's root; FilmStage and FilmPoster put a base path before
//             them (../asset.js), so a site served under a sub-path needs no change here.
//   count     how many frames (a list's own length where frames is a list)
//   size      [width, height] of a frame, in pixels
//   at        [[t, frame], ...] in order of t: where the film stands along the ride. Two keys on
//             one frame are a hold, where the visitor reads; between keys the film runs evenly.
//   half      optional: the same frames at half size ("/film/home/half/{n}.webp"), taken on a
//             weak machine (lite) and where there is no WebGL
//   portrait  optional: a set for a tall window, { frames, half, size, crop, fit, focus, poster }.
//             crop is where it lies on the full frame, [x0, y0, x1, y1], 0 to 1 across and down
//             it: a cut (film-frames.cjs --portrait) lies inside, a set drawn taller than the
//             frame (more ground under it, for a phone's copy to stand over) reaches past 1. A
//             cut that follows the subject (film-frames --focus keys) is keyed by frame instead:
//             [[frame, x0, y0, x1, y1], ...], straight between keys (cropAt).
//             fit: "top" lays it full width at the top of the window, the rest the theme's night
//             (a short, wide picture on a phone); otherwise it covers the window like the film.
//             Its own focus, where given, places a covering set on the window (the film's
//             otherwise).
//   focus     [x, y], 0 to 1: the point of the frame kept in view when the window's shape cuts
//             some of it away, placed as CSS object-position places it (default [0.5, 0.5])
//   poster    the frame the page opens on (the frame at t = 0 of this journey, frameAt(at, 0)) as
//             one file: a real <img> in the server's HTML (FilmPoster.js). A frame's own file
//             will do ("/film/home/0090.webp"), or film-frames.cjs --poster 90.
//   pace      optional: frames a second the film may play at, at most, when the scroll runs ahead
//             (default 40); the further behind it falls, the faster it may go

// The address of frame n.
export const frameUrl = (frames, n) => (Array.isArray(frames) ? frames[n] : frames.replace("{n}", String(n).padStart(4, "0")))

export const frameCount = (film) => (Array.isArray(film.frames) ? film.frames.length : film.count)

// Where the film stands at t: a frame, with a fraction while it runs between two keys.
export function frameAt(at, t) {
  if (t <= at[0][0]) return at[0][1]
  for (let index = 1; index < at.length; index++) {
    const [t1, f1] = at[index]
    if (t <= t1) {
      const [t0, f0] = at[index - 1]
      return t1 > t0 ? f0 + ((f1 - f0) * (t - t0)) / (t1 - t0) : f1
    }
  }
  return at[at.length - 1][1]
}

// The frame each beat is read at: the middle of the beat (where a section stop lands, and what
// reduced motion shows), and the very top of the page.
export const stopFrames = (at, beats) => [...new Set([0, ...Array.from({ length: beats }, (_, index) => index + 0.5)].map((t) => Math.round(frameAt(at, t))))]

// Fetching goes coarse to fine, so the whole film can be scrubbed early and fills in as it goes:
// the frames at the stops, then every 8th, every 4th, every 2nd, the rest. (The poster comes
// first of all, as the page's own <img>.)
export function passOf(n, stops) {
  if (stops.includes(n)) return 0
  if (n % 8 === 0) return 1
  if (n % 4 === 0) return 2
  if (n % 2 === 0) return 3
  return 4
}

// The next frame to fetch: the coarsest pass not yet done, and within it the frame nearest the
// visitor (`want`). -1 when every frame is in hand or on its way. `only`: reduced motion, which
// shows the stops alone, fetches nothing else.
export function nextFetch(count, taken, want, stops, only = false) {
  let best = -1
  let score = Infinity
  for (let n = 0; n < count; n++) {
    if (taken.has(n)) continue
    const pass = passOf(n, stops)
    if (only && pass > 0) continue
    const value = pass * count + Math.abs(n - want)
    if (value < score) {
      score = value
      best = n
    }
  }
  return best
}

// How many decoded frames are kept: about 200 MB of them, never fewer than 8 or more than 48.
// (Fetched files are kept as they came, compressed; only the decoded ones cost this much.)
export const keepFor = (width, height) => Math.max(8, Math.min(48, Math.floor(200e6 / (width * height * 4))))

// Which decoded frames to let go once there are more than `keep`: the furthest from the visitor.
export function letGo(decoded, want, keep) {
  if (decoded.length <= keep) return []
  return [...decoded].sort((a, b) => Math.abs(b - want) - Math.abs(a - want)).slice(0, decoded.length - keep)
}

// The decoded frame nearest `want`, shown while the exact one is on its way (-1: none yet). On
// a tie, the one behind in the direction of travel: the film does not show a frame it has not
// reached and then step back.
export function nearest(decoded, want, way = 1) {
  let best = -1
  for (const n of decoded) {
    const d = Math.abs(n - want)
    const b = Math.abs(best - want)
    if (best < 0 || d < b || (d === b && (n - best) * way < 0)) best = n
  }
  return best
}

// A frame of `size` laid over a window of `view` as CSS object-fit: cover with object-position
// `focus` lays it: [left, top, width, height] in the window's pixels. The poster <img> is laid out
// by the browser the same way, so the canvas takes over from it without a jump.
export function cover([fw, fh], [vw, vh], focus = [0.5, 0.5]) {
  const scale = Math.max(vw / fw, vh / fh)
  const w = fw * scale
  const h = fh * scale
  return [(vw - w) * focus[0], (vh - h) * focus[1], w, h]
}

// A frame of `size` laid full width at the top of a window (portrait.fit "top"), or as wide as the
// window's height allows, centred: what object-fit: contain with object-position: top lays.
export function fitTop([fw, fh], [vw, vh]) {
  const scale = Math.min(vw / fw, vh / fh)
  return [(vw - fw * scale) / 2, 0, fw * scale, fh * scale]
}

// Where a portrait set lies on the full frame at frame n: its one crop, or its keyed crops
// straight between keys (a jump where two keys are neighbouring frames), held beyond the ends.
export function cropAt(crop, n) {
  if (!Array.isArray(crop[0])) return crop
  if (n <= crop[0][0]) return crop[0].slice(1)
  for (let index = 1; index < crop.length; index++) {
    const [f1, ...b1] = crop[index]
    if (n === f1) return b1
    if (n < f1) {
      const [f0, ...b0] = crop[index - 1]
      return b0.map((value, side) => value + ((b1[side] - value) * (n - f0)) / (f1 - f0))
    }
  }
  return crop[crop.length - 1].slice(1)
}

// A point of the full frame ([u, v], 0 to 1) on the screen, for a frame laid at `box` (cover).
// `crop`: the part of the full frame the set shown holds (a portrait set's), the whole by default.
export function onScreen([u, v], box, crop = [0, 0, 1, 1]) {
  return [box[0] + ((u - crop[0]) / (crop[2] - crop[0])) * box[2], box[1] + ((v - crop[1]) / (crop[3] - crop[1])) * box[3]]
}

// How far the film may go this frame, in frames: `pace` a second, and more the further behind.
export function filmStep(shown, wanted, delta, pace = 40) {
  const behind = wanted - shown
  const most = pace * (1 + (behind / pace) ** 2) * delta
  return Math.abs(behind) <= most ? wanted : shown + Math.sign(behind) * most
}

// What is wrong with a journey's film, as a list of sentences (empty when it is well formed).
export function checkFilm(journey) {
  const film = journey.film
  const problems = []
  const say = (text) => problems.push(`${journey.id}: ${text}`)
  const beats = journey.beats.length
  const count = frameCount(film)
  if (!(Array.isArray(film.frames) ? film.frames.length > 0 : typeof film.frames === "string" && film.frames.includes("{n}"))) say("film.frames is a list of files or an address with {n} in it")
  if (!(Number.isInteger(count) && count > 0)) say("film.count is a whole number of frames")
  const pair = (value) => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite)
  if (!pair(film.size) || !film.size.every((side) => side > 0)) say("film.size is [width, height]")
  if (film.focus !== undefined && !(pair(film.focus) && film.focus.every((x) => x >= 0 && x <= 1))) say("film.focus is [x, y], each 0 to 1")
  if (typeof film.poster !== "string") say("film.poster is the file of the frame the page opens on")
  if (!Array.isArray(film.at) || film.at.length < 2) say("film.at has two keys or more")
  else
    film.at.forEach(([t, frame], index) => {
      if (!(t >= 0 && t <= beats)) say(`film.at key ${index} is on the timeline`)
      if (index && !(t >= film.at[index - 1][0])) say(`film.at keys run forward in time (key ${index})`)
      if (!(Number.isInteger(frame) && frame >= 0 && frame < count)) say(`film.at key ${index} names a frame the film has`)
    })
  if (film.half !== undefined && !(Array.isArray(film.half) ? film.half.length === count : typeof film.half === "string" && film.half.includes("{n}"))) say("film.half is a set like frames")
  const portrait = film.portrait
  if (portrait) {
    if (!(Array.isArray(portrait.frames) ? portrait.frames.length === count : typeof portrait.frames === "string" && portrait.frames.includes("{n}"))) say("film.portrait.frames is a set like frames")
    if (!pair(portrait.size)) say("film.portrait.size is [width, height]")
    const box = (value) => Array.isArray(value) && value.length === 4 && value.every(Number.isFinite) && value[2] > value[0] && value[3] > value[1]
    const crop = portrait.crop
    const keyed = Array.isArray(crop) && Array.isArray(crop[0])
    if (keyed ? !crop.every((key, index) => Array.isArray(key) && Number.isInteger(key[0]) && key[0] >= 0 && key[0] < count && box(key.slice(1)) && (!index || key[0] > crop[index - 1][0])) : !box(crop)) say("film.portrait.crop is [x0, y0, x1, y1] of the frame (x1 past x0, y1 past y0), or keys [[frame, x0, y0, x1, y1], ...] in order of frame")
    if (portrait.fit !== undefined && portrait.fit !== "top") say('film.portrait.fit is "top" or left out')
    if (portrait.focus !== undefined && !(pair(portrait.focus) && portrait.focus.every((x) => x >= 0 && x <= 1))) say("film.portrait.focus is [x, y], each 0 to 1")
  }
  // A poster that is a frame's own file must be the frame the page opens on.
  const opens = Array.isArray(film.at) && film.at.length ? Math.round(frameAt(film.at, 0)) : 0
  for (const set of [film, portrait].filter(Boolean)) {
    if (typeof set.frames !== "string" || typeof set.poster !== "string") continue
    const [before, after] = set.frames.split("{n}")
    const own = set.poster.startsWith(before) && set.poster.endsWith(after) && /^\d+$/.test(set.poster.slice(before.length, set.poster.length - after.length))
    if (own && Number(set.poster.slice(before.length, set.poster.length - after.length)) !== opens) say(`the poster ${set.poster} is not the frame the page opens on (${opens}, frameAt(at, 0)): the page would jump from one to the other`)
  }
  for (const label of journey.labels || []) {
    if (!(pair(label.anchor) && label.anchor.every((x) => x >= 0 && x <= 1))) say(`note ${label.id} is pinned to a point of the frame, [u, v] from 0 to 1`)
  }
  return problems
}
