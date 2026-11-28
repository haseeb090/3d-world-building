import { pacePath } from "./path.js"

// One mutable store shared by the page (scroll, pointer) and the 3D scene, which live in separate
// React trees. Everything is read and written through these functions.
const ride = {
  t: 0, // smoothed timeline position, in the beats of the page's own journey
  target: 0,
  speed: 0, // beats per second, signed
  world: 0, // how far the world is built, in beats of the home journey
  journey: null, // the ride the page is on: its rail, its light, its notes (see journeys/)
  snap: false, // the next scroll reading is where a new page starts, not somewhere to travel from
  pointer: [0, 0],
  pointerLive: false, // a mouse has moved: there is something to hover with
  click: null, // the last click not yet dealt with, in the same -1..1 frame as the pointer
  palette: "dawn",
  clear: [0, 0], // px the page's own furniture takes: under the header bar, and the copy column
  stand: null, // px box [left, top, right, bottom] the page keeps free for a thing of the scene's
  held: 0, // 0..1: how far a sheet has been pulled out of a work to be read
  sheet: null, // a sheet of the open stack that the page's own controls have asked for
  front: -1, // the sheet in front of the open stack; -1 when no stack is open
  lite: false,
  still: false, // reduced motion: time-based animation holds
  ui: 0, // 0 = the scene is dark behind the copy, 1 = it is light
  stirred: 0, // when the page last gave the scene something to do (ms, as performance.now)
  light: false, // this machine has shown it cannot carry the clouds in full: they take fewer steps
  labels: new Map(),
}

export const getRide = () => ride

const stir = () => {
  ride.stirred = performance.now()
}

export function setTarget(value) {
  if (value !== ride.target) stir()
  ride.target = value
  if (!ride.snap) return
  ride.snap = false
  ride.t = value
  ride.speed = 0
}

// The page hands the scene its journey. The scene is the same one for every page, so it cuts to
// the new rail rather than travelling there.
const watchers = new Set()
export function setJourney(journey) {
  if (ride.journey === journey) return
  ride.journey = journey
  ride.snap = true
  ride.t = 0
  ride.target = 0
  ride.speed = 0
  ride.click = null
  ride.sheet = null
  ride.held = 0
  ride.stand = null
  stir()
  watchers.forEach((watcher) => watcher())
}

export const getJourney = () => ride.journey

export function watchJourney(watcher) {
  watchers.add(watcher)
  return () => watchers.delete(watcher)
}

// The scene says when it has a picture to show: once on first load, and again after each cut to
// another page's journey. The loader listens.
let ready = false
const readyWatchers = new Set()
export function setReady(value) {
  if (ready === value) return
  ready = value
  readyWatchers.forEach((watcher) => watcher(value))
}

export const getReady = () => ready

export function watchReady(watcher) {
  readyWatchers.add(watcher)
  return () => readyWatchers.delete(watcher)
}

export function setPointer(x, y, live = true) {
  if (x === ride.pointer[0] && y === ride.pointer[1]) return
  ride.pointer[0] = x
  ride.pointer[1] = y
  ride.pointerLive = live
  stir()
}

export function setClick(x, y) {
  ride.click = [x, y]
  stir()
}

export function setHeld(value) {
  ride.held = value
}

// A page's own controls bring a sheet of the open stack forward, as a click on the sheet would.
export function askSheet(depth) {
  ride.sheet = depth
  stir()
}

// Which sheet is in front of the open stack: the scene says, the page's controls listen.
const frontWatchers = new Set()
export function setFront(value) {
  if (ride.front === value) return
  ride.front = value
  frontWatchers.forEach((watcher) => watcher())
}

export const getFront = () => ride.front

export function watchFront(watcher) {
  frontWatchers.add(watcher)
  return () => frontWatchers.delete(watcher)
}

export function setClear(top, left) {
  ride.clear[0] = top
  ride.clear[1] = left
  stir()
}

// The page keeps a box free, beside its copy, for something that stands in the scene; the scene
// frames that thing into it (a journey's `stand`). Null when the page keeps no such box.
export function setStand(box) {
  ride.stand = box
}

export function setFlags({ lite, still }) {
  if (lite !== undefined) ride.lite = lite
  if (still !== undefined) ride.still = still
  stir()
}

export function setUi(value) {
  ride.ui = value
}

export function registerLabel(id, element) {
  if (element) ride.labels.set(id, element)
  else ride.labels.delete(id)
}

// Bring the timeline to where the scroll is on a critically damped spring; called once per frame
// by the stage. A wheel moves the scroll in steps: easing straight toward it would change speed
// at every step, and the camera would shudder. The spring carries a speed of its own, so the
// ride starts gently, never jumps, and settles without overshoot.
const SETTLE = 0.26 // seconds, roughly, to catch up
// The spring follows the scroll, and a brisk scroll would throw the camera across a move in a
// few frames. So the picture is held to a pace as well: a move plays as a pan at no more than
// PAN degrees of view a second, gathering and shedding that speed at EASE, however fast the page
// goes by. While the rail rests nothing holds the timeline, so it catches up between moves. The
// further behind the scroll it falls, the more it is allowed (double at REACH beats), which keeps
// it within a second or two of any jump.
const PAN = 70 // degrees of view a second
const EASE = 220 // degrees a second, each second
const CREEP = 12 // a move may always begin and end at this
const REACH = 0.75 // beats
export function stepRide(delta, portrait) {
  const dt = Math.min(delta, 0.1)
  const omega = 2 / SETTLE
  const x = omega * dt
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  const from = ride.t
  const behind = from - ride.target
  const push = (ride.speed + omega * behind) * dt
  ride.speed = (ride.speed - omega * push) * decay
  ride.t = ride.target + (behind + push) * decay
  const keys = ride.journey && ((portrait && ride.journey.cameraPortrait) || ride.journey.camera)
  if (keys) {
    const pace = pacePath(keys)
    const hurry = 1 + (behind / REACH) ** 2
    // Beats a second the timeline may run at a point of the rail.
    const most = (t) => (Math.min(PAN, Math.sqrt(CREEP * CREEP + 2 * EASE * pace.edge(t))) * hurry) / Math.max(pace.rate(t), 1e-3)
    const step = ride.t - from
    const way = Math.sign(step)
    // Held to what is allowed where it stands, and to what is allowed where that would take it.
    let cap = most(from) * dt
    cap = Math.min(cap, most(from + way * Math.min(Math.abs(step), cap)) * dt)
    if (Math.abs(step) > cap) {
      ride.t = from + way * cap
      ride.speed = (way * cap) / dt
    }
  }
  // The home journey builds the world as it goes. Every other journey says how much of it stands.
  ride.world = ride.journey?.world ? ride.journey.world(ride.t) : ride.t
  return ride
}

// How often the scene is drawn. Sixty times a second, on the move and at rest: a display that
// shows two hundred and forty frames a second had the scene drawn for every one of them while the
// page was scrolled, at four times the work for a ride that reads the same at sixty. Left alone
// for ten seconds, or at once where another window has the focus, it is drawn thirty times a
// second, which the slow things that are all that move then can bear, and a window left out of
// focus for minutes holds still until someone comes back to it. A move is told by touch, not by
// focus: a window can be scrolled from under the pointer while another has the focus, and is
// then drawn like any other move. (A tab that is hidden, or a window that is minimised, the
// browser does not draw for at all.)
const TAIL = 2500 // ms a move is given to settle
const CALM = 1000 / 60 // ms between pictures, on the move or with only the world's own life moving
const AWAY = 1000 / 30 // the same, once the page has been left alone a while
const ALONE = 10000 // ms untouched before it has
const LEFT = 180000 // ms untouched and out of focus before the scene holds still
const HELD = 500 // ms between pictures while it holds: nothing moves, a late picture still shows

// How long the scene may wait for its next picture at `now`, in ms: 0 is every frame the display
// shows. `busy`: the stage itself has something to show at once. `seen`: when someone last touched
// the page in a way the scene is not told of. Reduced motion holds wherever nothing is asked.
export function drawGap(now, { busy, focused, seen }) {
  if (busy) return 0
  if (Math.abs(ride.t - ride.target) > 1e-5 || Math.abs(ride.speed) > 1e-4 || now - ride.stirred < TAIL) return CALM
  const quiet = now - Math.max(seen, ride.stirred)
  if (ride.still || (!focused && quiet > LEFT)) return HELD
  return !focused || quiet > ALONE ? AWAY : CALM
}

export const holdsStill = (gap) => gap >= HELD

// Drawn at its usual pace, or faster: such pictures tell how fast the machine is, where one
// drawn after a longer wait tells only how long it was made to wait.
export const atPace = (gap) => gap <= CALM

// The usual pace on this display, in ms between pictures: a whole number of its frames.
export const paceOf = (period) => drawEvery(CALM, period) * period

// A gap is kept as a whole number of the display's frames (`period` ms apart), so what moves in
// the scene keeps an even step: every third frame of a 180 Hz display, every second of a 144 Hz.
export const drawEvery = (gap, period) => Math.max(1, Math.floor(gap / period + 0.1))

// Whether a picture is due on this frame: so many of the display's frames since the last one,
// told by count, or by the time gone (`since`, ms) where a slow machine is not handed every
// frame to count and would otherwise be kept waiting for frames that never come.
export const drawDue = (ticks, since, gap, period) => ticks >= drawEvery(gap, period) || since >= gap - period / 2

// How far apart the display's frames are, in ms, learned from the gaps between them. After a
// frame on which a picture was drawn, a graphics card that cannot keep the display's pace holds
// the next one back: such a gap tells the card's pace, and taken for the display's it left the
// scene drawn as fast as the card would go, at rest or not. So the gaps after frames on which
// nothing was drawn are kept apart: they are the display's own, and are remembered through any
// stretch where every frame is drawn on. No gap can be shorter than the display's, so the least
// of those lately seen is the figure: a busy page stretches gaps and never shortens one. (Taken
// too short it does no harm: a picture is drawn on time whatever the count says, see drawDue.)
const note = (kept, since) => {
  kept.gaps[kept.count++ % kept.gaps.length] = since
  // Counted through, with nothing made to be thrown away: this runs on every frame there is.
  let least = Infinity
  for (let index = Math.min(kept.count, kept.gaps.length) - 1; index >= 0; index--) if (kept.gaps[index] < least) least = kept.gaps[index]
  kept.least = least
}
export const newFrames = () => ({
  all: { gaps: new Float64Array(16), count: 0, least: Infinity },
  idle: { gaps: new Float64Array(16), count: 0, least: Infinity },
})

// `seen`: from newFrames, kept between frames. `since`: ms since the last frame. `drew`: a
// picture was drawn on that last frame.
export function framePeriod(seen, since, drew) {
  // Under two ms is no display's frame, and a tenth of a second or more is no frame's length at
  // all: the tab was hidden, or the page stalled.
  if (since >= 2 && since < 100) {
    note(seen.all, since)
    if (!drew) note(seen.idle, since)
  }
  const least = Math.min(seen.all.least, seen.idle.least)
  return least === Infinity ? 1000 / 60 : least
}

// The clouds are most of what a picture costs, and at rest nothing changes them but their own
// slow drift. So once nothing they are worked out from (the camera, the light, the canvas) has
// changed for a few pictures running, they are kept and pasted in, and each picture works out
// only one part in `every` of them afresh: any of it is then at most `every` pictures old, and
// every picture costs the same. (All of it on some pictures and none on others costs as little
// in all, but a graphics card that slows down when it is let off takes as long over it.) On the
// move each picture has its own clouds, whole, as ever.
const SETTLED = 3

// What this picture does about the clouds: 0 works them out on the canvas as ever; 1 pastes in
// the kept ones, having worked out one part of them afresh (part `turn.age % every`); 2 the same,
// having worked out all of them, as on coming to rest. `turn`: { calm, age }, kept between
// pictures. `same`: nothing but the time has changed since the last picture.
export function cloudTurn(turn, same, every) {
  turn.calm = same ? turn.calm + 1 : 0
  if (every < 2 || turn.calm < SETTLED) {
    turn.age = 0
    return 0
  }
  turn.age += 1
  return turn.age === 1 ? 2 : 1
}

// How large the canvas is drawn, as a pixel ratio. A machine that cannot keep up is given fewer
// pixels to fill, sized to what it has shown it can do, and when the going gets lighter (out of
// the clouds, on to a quieter page) it is given them back a step at a time.
const SLOW = 1 / 40 // s a picture: slower than this and the canvas is drawn smaller
const AIM = 1 / 50 // what the smaller canvas is sized to reach, and a larger one must stay within
const LEAST = 0.6
// A picture cannot come sooner than the display shows one. A display held to thirty a second (a
// phone saving its battery, a browser saving energy) has every picture take 33 ms with the
// graphics card idle; read against SLOW, that once took the clouds and then the sharpness away
// from a machine with nothing wrong with it. Slow is later than the display's own pace.
export const slowAt = (period) => Math.max(SLOW, period * 1.25)
const aimAt = (period) => Math.max(AIM, period * 1.05)

// The ratio to draw at next. `mean`: seconds a picture, over the last second or so of pictures
// drawn at the usual pace. `period`: that pace, in seconds between pictures (paceOf). `free`: a
// larger canvas may be tried now.
export function fitDpr(dpr, top, mean, period, free) {
  if (mean > slowAt(period)) {
    // What a canvas costs goes with its pixels, the square of the ratio. Not all of a frame does,
    // so no more than half the pixels go at once.
    const fit = Math.max(dpr * 0.7, dpr * Math.sqrt(aimAt(period) / mean))
    return Math.max(LEAST, Math.round(Math.min(dpr - 0.1, fit) * 20) / 20)
  }
  if (!free || dpr >= top) return dpr
  const next = Math.min(top, Math.round((dpr + 0.2) * 20) / 20)
  // Pictures that come as fast as they are asked for say nothing of what a larger one would
  // cost: a step is tried. Slower than that, the time is the cost: the step must fit.
  return mean < period * 1.25 || mean * (next / dpr) ** 2 < aimAt(period) ? next : dpr
}

// What a machine is given, a second or so of pictures at a time. One that cannot keep up has the
// clouds in fewer steps first (`light`, read by CloudSea): they are most of what a picture costs,
// and the picture stays sharp. If that is not enough the canvas is drawn smaller. When the going
// gets lighter it has them back the other way round, the canvas a step at a time and then the
// clouds, each tried only on the move, where the change does not show, and not again too soon
// after one that proved too much.
// `watch`: { dpr, top, light, calm, hold, tried }, kept between calls and changed here. `mean`
// and `period` as for fitDpr. `moving`: the visitor has the scene on the move.
export function fitMachine(watch, mean, period, moving) {
  watch.calm += 1
  const free = moving && watch.calm >= watch.hold
  const down = () => {
    if (watch.tried) watch.hold = Math.min(64, watch.hold * 2)
    watch.tried = false
    watch.calm = 0
  }
  if (!watch.light && mean > slowAt(period)) {
    watch.light = true
    return down()
  }
  const next = fitDpr(watch.dpr, watch.top, mean, period, free)
  if (next < watch.dpr) {
    watch.dpr = next
    return down()
  }
  if (next > watch.dpr || (watch.light && free && mean < period * 1.25)) {
    if (next > watch.dpr) watch.dpr = next
    else watch.light = false
    watch.tried = true
    watch.calm = 0
    return
  }
  // A step up that has held for a few seconds has held: the next may be tried as soon as any.
  if (watch.tried && watch.calm > 2) {
    watch.tried = false
    watch.hold = 4
  }
}
