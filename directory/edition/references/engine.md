# The engine: one scene, one page, one clock

A site of this kind is one canvas behind an ordinary page. The canvas is mounted once, in the
layout, and lives on from page to page. The page is real HTML in tall sections, and how far it has
been scrolled is the clock: it says where along its rail the camera is.

- A **beat** is one tall section: one thing said, one view held while it is read.
- A **journey** is what a page hands to the scene: its beats, the camera's keys, notes pinned to places.
- The **world** is what stands in the scene: built, a product on a set, a scan, or a photograph.
- `t` is where the visitor is, counted in beats: 2.5 is the middle of the third.

Everything here was written, run and photographed as it stands. Write the files into the person's own
project, with these names and in this place, and change what the site in hand asks for. Read the
notes in the code before changing it: most of them record a fault that was seen.

## The files

```
app/layout.js                   the typefaces, the page's colours, <Stage />, the header
app/page.js                     a page: it renders its Home
app/not-found.js                a wrong address: a view of the place, and the way home (example-world.md has one)
app/globals.css                 this site's own colours and type
public/poster.jpg               the opening, photographed once it stands (for browsers that cannot draw)
next.config.mjs                 below
components/journey/
  ride.js                       what changes on every picture, outside React
  rail.js                       the camera's keys, and how it travels along them
  Stage.js                      the canvas in the page
  Journey.js                    one page: beats, words, notes, chapters
  journey.css                   how the page lies over the scene
  scene.js                      what is made when the page opens, and what is worked out for each picture
  theme.js                      the hour, the air and the picture: chosen for this site
  light.js  picture.js  lens.js the light and the developed picture (light-and-picture.md)
  Home.js                       the home page's journey
  Turn.js                       taking hold of a product (products.md), where the site has that
  world/index.js                the world: createWorld()
  world/...                     what the world is built with
```

What to write for each kind of site. Write only what it uses: a file left out is time and weight saved.

| The site | Besides the engine on this page | Guides |
|---|---|---|
| A room or a building | `light.js`, `picture.js`, `lens.js`, `world/build.js`, `surface.js`, `patterns.js` | `light-and-picture.md`, `building.md` |
| Open country, a garden, a shore | the same, with `ground.js`, `plants.js`, `water.js`, `air.js` as needed | the same, with `land.md` |
| A product on a set | the same as a room, with `product.js` and `studio.js` | `products.md` |
| A scanned place | `light.js`, `picture.js`, `lens.js`, `world/place.js` | `places.md` |
| A photograph with depth | `light.js`, `picture.js`, `lens.js`, `world/photo.js` | `photographs.md` |
| A film | `film.js` and no `scene.js`, no light, no three.js | `films.md` |

Any of the first five may add `world/moves.js`, for what turns, opens and answers the hand (`moving.md`).

## Packages

These are the versions the code was tried with. three.js moves its shaders about between releases, so
hold it to this one; the rest may be newer.

```json
{
  "dependencies": {
    "next": "16.5.0",
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "three": "0.187.0"
  }
}
```

Put them in the project's `package.json` and install with the package manager the project already uses.
A new site needs four more small files: a `package.json` with the usual `dev`, `build` and `start`
scripts of Next.js, a `jsconfig.json` that maps `@/*` to `./*`, an icon at `app/icon.svg` (the
owner's own mark; where they have only a name, its first letter in the display face, or the outline of the one thing
the site is about), and this one. Node 20.9 or later.

**`next.config.mjs`**

```js
import { fileURLToPath } from "node:url"

// The site's own folder is its root, whatever lockfiles stand in the folders above it. The rest keeps this version of
// Next.js from laying a badge over the page and from writing notes of its own into the owner's project.
const root = fileURLToPath(new URL(".", import.meta.url))

export default { turbopack: { root }, outputFileTracingRoot: root, devIndicators: false, agentRules: false, experimental: { agentUpgrade: false } }
```

- **In a project that exists**, keep its own ways: its router, its package manager, its linting. In
  TypeScript, keep these files as JavaScript with `allowJs`, or give them types as you write them.
- **Without Next.js** the folder `components/journey` works in any React project whose bundler understands
  `import()`. In Vite, name the files that hold JSX `.jsx` (`Stage`, `Journey`, `Home`, `Turn`); what imports
  them stays the same. Put `<Stage />` beside the router's outlet, so that it is not mounted again for each
  page, and load the typefaces the project's own way, under the names the styles use.
- **An installed Next.js newer than you know**: read its own notes in `node_modules/next/dist/docs`
  before writing anything that belongs to it.

## Order of writing

1. The files on this page and those in `light-and-picture.md`.
2. The first world below, to see that sky, sun, shadow and scroll all work before anything is built.
3. The site's own world, a part at a time, looked at after each.

A first world, of nothing but ground and one block:

```js
import * as THREE from "three"

export default function createWorld() {
  const group = new THREE.Group()
  const lit = (geometry, color) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }))
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  lit(new THREE.CircleGeometry(400, 64).rotateX(-Math.PI / 2), "#8d9168")
  lit(new THREE.BoxGeometry(3, 2.4, 3).translate(0, 1.2, 0), "#c9b79a")
  return { group, reach: 30 }
}
```

## What does not change on every picture, and what does

**`components/journey/ride.js`**

```js
// What changes on every picture lives here, outside React: the scroll writes it, the scene reads it.
export const ride = {
  journey: null, // the page's own journey (Home.js)
  t: 0, // where the visitor is, in beats from the top of the page
  target: 0, // where the scroll says they should be
  speed: 0,
  pointer: [0, 0], // the mouse, -1 to 1 from the middle of the window; a finger leaves it at rest
  still: false, // less motion asked for: the view cuts from stop to stop and nothing drifts
  lite: false, // a small or weak machine: the lighter picture, for the whole visit
  tired: false, // the machine cannot keep up: the finer passes rest
  stirred: 0, // when the visitor last did something, in ms
  notes: new Map(), // the elements of the notes pinned to the scene, by id
  words: null, // the element of the words that are up
  told: {}, // what the page has told the scene
}

// A button on the page that changes something in the scene: `tell({ colour: "lime" })` in its onClick, and the world
// reads `ride.told.colour` in its `step`.
export function tell(what) {
  Object.assign(ride.told, what)
  ride.stirred = performance.now()
  ride.fresh = true
}

// What React has to know, a few times in a visit: "waiting" for the scene, "ready", or "flat" where
// none can be drawn and the page stands on its still picture.
let phase = "waiting"
const listeners = new Set()
export const getPhase = () => phase
export const onPhase = (tell) => {
  listeners.add(tell)
  return () => listeners.delete(tell)
}
export function setPhase(next) {
  if (next === phase) return
  phase = next
  listeners.forEach((tell) => tell())
}
```

**`components/journey/rail.js`**

```js
// The camera's rail: keys along the beats of the page, joined by a curve that never overshoots one,
// so the camera does not carry on past a stop and come back.
//   { t: beats from the top, pos: [x, y, z], look: [x, y, z], fov }
export const key = (t, pos, look, fov = 45) => ({ t, pos, look, fov })

// A stop: the camera drifts from one place to the other while the visitor reads, and does not turn.
export function stop(from, to, look, fov, start, end) {
  const view = look.map((value, axis) => value - from[axis])
  return [key(start, from, look, fov), key(end, to, to.map((value, axis) => value + view[axis]), fov)]
}

// at("kitchen", 0.5) is the middle of the beat called kitchen.
export function timeline(beats) {
  const order = Object.fromEntries(beats.map(({ name }, index) => [name, index]))
  return (name, part = 0) => {
    if (!(name in order)) throw new Error(`no beat called ${name}`)
    return order[name] + part
  }
}

const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
export const smooth = (from, to, value) => {
  const u = clamp((value - from) / (to - from), 0, 1)
  return u * u * (3 - 2 * u)
}

// What each view is of, one place in the scene for each beat, in their order: subjects([0, 1, 0], [4, 2, -3]). The
// lens is set on it, and a tall window turns to it. It passes from one to the next while the camera travels.
export const subjects = (...places) => (t) => {
  const from = clamp(Math.floor(t - 0.8), 0, places.length - 1)
  const to = Math.min(from + 1, places.length - 1)
  const u = smooth(from + 0.8, from + 1.3, t)
  return places[from].map((value, axis) => value + (places[to][axis] - value) * u)
}

// The slope at a key, from the runs on either side of it: flat where the path turns round.
const slope = (into, out) => (into * out <= 0 ? 0 : Math.sign(into) * Math.min(Math.abs(into + out) / 2, 3 * Math.abs(into), 3 * Math.abs(out)))
const held = (a, b) => b.rest || (a.fov === b.fov && a.look.every((value, axis) => Math.abs(value - a.pos[axis] - b.look[axis] + b.pos[axis]) < 1e-6))

// Where the camera is at a moment, written into `out.pos` and `out.look`; it gives back the lens.
export function sample(keys, t, out) {
  const last = keys.length - 1
  let index = 0
  while (index < last - 1 && t > keys[index + 1].t) index += 1
  const [a, b] = [keys[index], keys[Math.min(index + 1, last)]]
  const [before, after] = [keys[Math.max(index - 1, 0)], keys[Math.min(index + 2, last)]]
  const span = Math.max(b.t - a.t, 1e-6)
  const u = clamp((t - a.t) / span, 0, 1)
  for (const part of ["pos", "look"]) {
    for (let axis = 0; axis < 3; axis++) {
      const run = (b[part][axis] - a[part][axis]) / span
      const into = before === a ? run : (a[part][axis] - before[part][axis]) / Math.max(a.t - before.t, 1e-6)
      const on = after === b ? run : (after[part][axis] - b[part][axis]) / Math.max(after.t - b.t, 1e-6)
      const [m0, m1] = [slope(into, run) * span, slope(run, on) * span]
      out[part][axis] = (2 * u ** 3 - 3 * u * u + 1) * a[part][axis] + (u ** 3 - 2 * u * u + u) * m0 + (3 * u * u - 2 * u ** 3) * b[part][axis] + (u ** 3 - u * u) * m1
    }
  }
  if (a !== b && held(a, b)) for (let axis = 0; axis < 3; axis++) out.look[axis] = out.pos[axis] + a.look[axis] - a.pos[axis]
  return a.fov + (b.fov - a.fov) * smooth(0, 1, u)
}

// How far the picture moves along the rail just here, in degrees of view for each beat: the turn, the
// travel past what is looked at, and the lens.
const [one, two] = [0, 1].map(() => ({ pos: [0, 0, 0], look: [0, 0, 0] }))
function pace(keys, t) {
  const zoom = sample(keys, t + 0.01, two) - sample(keys, t - 0.01, one)
  const [from, to] = [one, two].map(({ pos, look }) => look.map((value, axis) => value - pos[axis]))
  const [far, near] = [Math.hypot(...from) || 1, Math.hypot(...to) || 1]
  const turn = Math.acos(clamp((from[0] * to[0] + from[1] * to[1] + from[2] * to[2]) / (far * near), -1, 1))
  const travel = Math.hypot(...one.pos.map((value, axis) => value - two.pos[axis])) / Math.max(Math.min(far, near), 1)
  return (Math.hypot(turn, travel) * 57.3 + Math.abs(zoom) / 2) / 0.02
}

// One picture's travel toward the scroll: a spring that comes to rest without passing its mark, and
// never a faster pan than the eye can follow, however hard the page is scrolled, nor more than `quickest` beats
// a second. Far behind (a link to another chapter) it is let run faster.
const PAN = 70 // degrees of view a second
export function travel(ride, keys, delta, quickest = 2.8) {
  if (ride.still) {
    const beat = Math.floor(ride.target)
    ride.t = beat ? beat + 0.5 : 0
    ride.speed = 0
    return
  }
  const pull = 2 / 0.26
  const x = pull * delta
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x ** 3)
  const off = ride.t - ride.target
  const push = (ride.speed + pull * off) * delta
  ride.speed = (ride.speed - pull * push) * decay
  const step = ride.target + (off + push) * decay - ride.t
  const most = Math.min(PAN / Math.max(pace(keys, ride.t), 1), quickest) * (1 + off * off) * delta
  if (Math.abs(step) > most) ride.speed = (Math.sign(step) * most) / Math.max(delta, 1e-3)
  ride.t += clamp(step, -most, most)
  if (Math.abs(ride.t - ride.target) < 1e-5) Object.assign(ride, { t: ride.target, speed: 0 })
}

// When each beat's words are up, [from, to]: while the camera rests there (its stop), so that they are
// gone before it leaves. The opening's go as soon as the visitor sets off.
export function reading(beats, keys) {
  const stops = []
  for (let index = 1; index < keys.length; index++) if (held(keys[index - 1], keys[index])) stops.push([keys[index - 1].t, keys[index++].t])
  return beats.map((_, index) => {
    if (!index) return [0, beats.length > 1 ? 0.3 : 1]
    const own = stops.find(([from, to]) => Math.floor((from + to) / 2) === index) || [index, index + 1]
    return [own[0] - 0.05, index === beats.length - 1 ? beats.length : own[1]]
  })
}
```

## The page

`Journey.js` measures its own sections, so their heights in `journey.css` may be anything: a beat that
asks for a longer walk may be made taller, and a link to it, `#name`, still lands where its words are up. The words of a beat are up while the camera rests at its stop,
and gone before it sets off. They are in the page from the start: without scripts, for a screen reader,
for a search engine and for the keyboard, the page is complete.

The words stand still in the window for as long as they are up, with a soft cloud of `--shade` behind them that comes and
goes with them. The chapters stand in the middle of the site's own header, the one strip that no picture needs, so
**the header keeps its middle free**: the name at one end, one action at the other. Where a header is full, move `.journey-rail`
or leave `chapter` out. On phones there are none.

**`components/journey/Stage.js`**

```js
"use client"

// The scene's place in the page. It is mounted in the layout, so it lives on from one page to the next, and
// three.js is loaded after the words are there to be read.
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { getPhase, onPhase, ride, setPhase } from "./ride"

export default function Stage() {
  const canvas = useRef(null)
  const [round, setRound] = useState(0)
  const phase = useSyncExternalStore(onPhase, getPhase, () => "waiting")

  useEffect(() => {
    let stop = null
    let alive = true
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
    const settle = () => (ride.still = calm.matches)
    settle()
    calm.addEventListener("change", settle)
    if (!document.createElement("canvas").getContext("webgl2")) setPhase("flat")
    else
      import("./scene").then(
        ({ startScene }) => alive && (stop = startScene(canvas.current, { onLost: () => setRound((before) => before + 1) })),
        () => setPhase("flat")
      )
    return () => {
      alive = false
      stop?.()
      calm.removeEventListener("change", settle)
      setPhase("waiting")
    }
  }, [round])

  return <canvas key={round} ref={canvas} className="journey-stage" data-ready={phase === "ready" ? "" : undefined} hidden={phase === "flat"} aria-hidden="true" />
}
```

**`components/journey/Journey.js`**

```js
"use client"

// One page of the ride: tall sections of real HTML over the scene. The scroll says where on the journey the
// visitor is; the words of a beat are up while the camera rests there, and gone before it leaves.
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { getPhase, onPhase, ride } from "./ride"
import { reading } from "./rail"

export default function Journey({ journey }) {
  const main = useRef(null)
  const [chapter, setChapter] = useState(0)
  const phase = useSyncExternalStore(onPhase, getPhase, () => "waiting")
  const { beats, notes = [] } = journey
  const chapters = beats.map(({ chapter: name }, index) => ({ name, index })).filter(({ name }) => name)

  useEffect(() => {
    const first = !ride.journey // the first page of this visit
    ride.journey = journey
    const page = main.current
    const sections = [...page.querySelectorAll("[data-journey-beat]")]
    const last = beats.length - 0.001
    let tops = []
    let heights = []
    let windows = []
    let words = ""
    // How far down the window a beat begins to count: from the top of it on the opening, from the middle after.
    const line = (y) => y + window.innerHeight * 0.5 * Math.min(1, y / window.innerHeight)
    const clock = () => {
      const y = line(window.scrollY)
      let index = tops.length - 1
      while (index > 0 && y < tops[index]) index -= 1
      return Math.min(last, Math.max(0, index + (y - tops[index]) / heights[index]))
    }
    const update = () => {
      ride.target = clock()
      ride.stirred = performance.now()
      page.style.setProperty("--progress", (ride.target / last).toFixed(4))
      setChapter(chapters.findLastIndex(({ index }) => index <= ride.target))
      const now = windows.map(([from, to]) => (ride.target < from ? "next" : ride.target > to ? "past" : "up"))
      if (now.join() === words) return
      words = now.join()
      now.forEach((state, index) => (sections[index].dataset.words = state))
      ride.words = sections[now.indexOf("up")]?.firstElementChild
    }
    const measure = () => {
      if (!page.isConnected) return // (the next page is in, and the watcher of this one fires a last time)
      // A phone turned on its side has beats of another height: the visitor stays where they were on the ride.
      const at = heights.length && window.scrollY > 0 ? ride.target : null
      tops = sections.map((section) => section.getBoundingClientRect().top + window.scrollY)
      const before = heights.join()
      heights = sections.map((section) => section.offsetHeight)
      heights[heights.length - 1] -= window.innerHeight / 2 // the page ends there: the last beat is run through all the same
      const tall = window.innerWidth < window.innerHeight
      windows = ride.still ? beats.map((_, index) => [index, index + 0.999]) : reading(beats, (tall && journey.portrait) || journey.camera)
      // A link to a beat, `#name`, lands where its words have come up, and not at its first line, with the camera still on its way.
      windows.forEach(([from, to], index) => {
        const part = from - index + Math.min(0.2, (to - from) / 3)
        sections[index].style.setProperty("--rest", index ? `${Math.round(window.innerHeight / 2 - part * heights[index])}px` : "0px")
      })
      if (at !== null && before !== heights.join()) window.scrollTo({ top: tops[Math.floor(at)] + (at % 1) * heights[Math.floor(at)] - window.innerHeight * (at < 1 ? 0 : 0.5), behavior: "instant" })
      words = ""
      update()
    }
    const point = (event) => {
      ride.pointer = event.pointerType === "touch" ? [0, 0] : [(event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2]
      ride.stirred = performance.now()
    }
    // A link reached with the keyboard brings its own part of the ride with it.
    const reach = ({ target }) => {
      const index = sections.findIndex((section) => section.contains(target))
      if (index >= 0 && sections[index].dataset.words !== "up") sections[index].scrollIntoView()
    }
    measure()
    // (Opened at a beat's own address, the page was sent to its first line before any of this was measured. Whoever has
    // scrolled on since, or comes back to another place in the page, is left there.)
    const named = sections.find(({ id }) => id && window.location.hash === `#${id}`)
    const off = named?.getBoundingClientRect().top
    if (off > -2 && (first || off < 2)) named.scrollIntoView({ behavior: "instant" })
    const watcher = new ResizeObserver(measure)
    watcher.observe(page)
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("pointermove", point, { passive: true })
    page.addEventListener("focusin", reach)
    return () => {
      watcher.disconnect()
      window.removeEventListener("scroll", update)
      window.removeEventListener("pointermove", point)
      page.removeEventListener("focusin", reach)
    }
  }, [journey]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main ref={main} className="journey-main" data-phase={phase}>
      {beats.map(({ name, side = "left", words }, index) => (
        <section key={name} id={index ? name : undefined} className={`journey-beat journey-beat--${side}`} data-journey-beat={name} data-words={index ? undefined : "up"}>
          <div className="journey-words">{words}</div>
        </section>
      ))}
      {notes.map(({ id, title, detail }) => (
        // (A name alone, a town's on a map, is in the page's words as well, and is not read out twice.)
        <div key={id} role="note" aria-hidden={detail ? undefined : true} className="journey-note" ref={(note) => void (note ? ride.notes.set(id, note) : ride.notes.delete(id))}>
          <i aria-hidden="true" />
          <p>
            <b>{title}</b> {detail}
          </p>
        </div>
      ))}
      {chapters.length > 1 && (
        <nav className="journey-rail" aria-label="Chapters">
          {chapters.map(({ name, index }, order) => (
            <a key={name} href={index ? `#${beats[index].name}` : "#"} aria-current={order === chapter ? "step" : undefined}>
              {name}
            </a>
          ))}
        </nav>
      )}
      <div className="journey-cue" aria-hidden="true" />
    </main>
  )
}
```

**`components/journey/journey.css`**

```css
/* The page over the scene. Colours and type are the site's own: globals.css sets them, and comes after this file, so
   that what it says of anything here is what holds. */
.journey-stage {
  position: fixed;
  inset: 0;
  z-index: -1;
  width: 100vw;
  height: 100lvh;
  opacity: 0;
  transition: opacity 1.4s ease;
}
.journey-stage[data-ready] { opacity: 1; }

.journey-main { overflow-x: clip; }
.journey-beat {
  position: relative;
  height: 220vh;
  display: flex;
  padding-inline: var(--edge);
  scroll-margin-top: var(--rest, 0px);
  pointer-events: none;
}
.journey-beat:first-child { height: 150vh; }
.journey-beat:last-of-type { height: 160vh; }
.journey-beat--right { justify-content: flex-end; padding-right: calc(var(--edge) + min(7rem, 7vw)); }
.journey-beat--centre { justify-content: center; text-align: center; }

.journey-words {
  position: sticky;
  top: 0;
  height: 100svh;
  width: min(100%, clamp(20rem, 31vw, 27rem));
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  padding-block: 6rem 4rem;
  box-sizing: border-box;
}
.journey-beat:first-child .journey-words { width: min(44rem, 50vw); justify-content: flex-end; padding-bottom: 12vh; }
/* A beat is counted from the middle of the window: its words keep their place until the count is through, and only the
   last beat's go up with the page, when a footer comes after them. */
[data-phase="ready"] .journey-beat:not(:last-of-type) .journey-words { margin-bottom: -100vh; }
.journey-beat--centre .journey-words { align-items: center; }
/* Over the scene, for a picture whose middle is what is spoken of. */
.journey-beat--top { justify-content: center; text-align: center; }
.journey-beat--top .journey-words { width: min(100%, 46rem); align-items: center; justify-content: flex-start; padding-top: 15vh; }
.journey-beat .journey-words > * { pointer-events: auto; transition: opacity 0.5s ease, translate 0.8s cubic-bezier(0.2, 0.7, 0.2, 1), background-color 0.2s; }
/* Words come up one after another, the heading first, and leave together. */
[data-words="up"] .journey-words > :nth-child(2) { transition-delay: 0.09s, 0.09s, 0s; }
[data-words="up"] .journey-words > :nth-child(n + 3) { transition-delay: 0.18s, 0.18s, 0s; }
/* Out of sight and out of the mouse's way, and still there for a screen reader and the keyboard. */
[data-words="next"] .journey-words > * { opacity: 0; translate: 0 1.75rem; pointer-events: none; }
[data-words="past"] .journey-words > * { opacity: 0; translate: 0 -1.25rem; pointer-events: none; }

/* The picture is dimmed behind the words, by a cloud of `--shade` that comes and goes with them, and is clear of what they
   are about; and a little under the site's own header. */
.journey-words::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset: 10vh -14rem 6vh -18rem;
  pointer-events: none;
  background: radial-gradient(closest-side, var(--shade), color-mix(in srgb, var(--shade) 92%, transparent) 34%, color-mix(in srgb, var(--shade) 60%, transparent) 57%, color-mix(in srgb, var(--shade) 18%, transparent) 79%, transparent);
  transition: opacity 0.6s ease;
  will-change: opacity;
}
.journey-beat:first-child .journey-words::before { inset: 26vh -11rem -14vh -21rem; }
.journey-beat--right .journey-words::before { inset: 10vh -16rem 6vh -15rem; }
.journey-beat--centre .journey-words::before { inset: 8vh -16rem; }
.journey-beat--top .journey-words::before { inset: -34vh -10rem 44vh; }
[data-words="next"] .journey-words::before, [data-words="past"] .journey-words::before { opacity: 0; }
.journey-main::after {
  content: "";
  position: fixed;
  inset: 0 0 auto;
  z-index: -1;
  height: 8rem;
  pointer-events: none;
  background: linear-gradient(var(--shade), color-mix(in srgb, var(--shade) 88%, transparent) 36%, color-mix(in srgb, var(--shade) 38%, transparent) 70%, transparent);
}

.journey-note {
  position: fixed;
  top: 0;
  left: 0;
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
  will-change: transform;
}
/* (Drawn once while the scene is loading, too faint to be seen, and between two pixels as it will be later: the first drawing of
   its kind takes the browser a tenth of a second, which would fall in the middle of the ride.) */
[data-phase="waiting"] .journey-note { visibility: visible !important; opacity: 0.01 !important; transform: translate(9.4px, 9.4px); }
.journey-note i { position: absolute; width: 0.55rem; height: 0.55rem; margin: -0.275rem; border-radius: 50%; background: var(--ink); box-shadow: 0 0 0 0.3rem color-mix(in srgb, var(--ink) 22%, transparent); }
.journey-note p { position: absolute; left: 1.4rem; top: -0.7rem; width: max-content; max-width: 15rem; margin: 0; font-size: 0.9rem; line-height: 1.4; }
.journey-note p::before { content: ""; position: absolute; z-index: -1; inset: -1.6rem -2.6rem; background: radial-gradient(closest-side, var(--shade), color-mix(in srgb, var(--shade) 84%, transparent) 46%, color-mix(in srgb, var(--shade) 30%, transparent) 76%, transparent); }
.journey-note b { display: block; font-weight: 600; }
.journey-note--left p { left: auto; right: 1.4rem; text-align: right; }

/* The chapters, in a line in the middle of the site's header: the one strip of the window that no picture needs. */
.journey-rail { position: fixed; z-index: 3; top: 2.35rem; left: 50%; translate: -50% -50%; display: flex; gap: clamp(1rem, 1.9vw, 1.75rem); font-size: 0.9375rem; line-height: 1.4; white-space: nowrap; }
.journey-rail a { padding: 0.5rem 0; color: inherit; opacity: 0.86; text-decoration: none; text-shadow: 0 0 0.9rem var(--shade), 0 0 0.35rem var(--shade), 0 0 0.12rem var(--shade); transition: opacity 0.3s; }
.journey-rail a:hover, .journey-rail a[aria-current] { opacity: 1; }
.journey-rail a[aria-current] { font-weight: 600; }

.journey-cue { position: fixed; left: 0; bottom: 0; height: 2px; width: 100%; background: var(--ink); opacity: 0.7; transform-origin: 0 0; transform: scaleX(var(--progress, 0)); }

/* Where nothing can be drawn the page is a plain one, over a still picture of the opening, with its words where the
   opening has them. `--poster` is the place in the picture that a narrow window must not lose: 62% 50%. */
[data-phase="flat"]::before { content: ""; position: fixed; inset: 0; z-index: -1; height: 100lvh; background: var(--ground) url("/poster.jpg") var(--poster, center) / cover; }
[data-phase="flat"] .journey-beat.journey-beat { height: auto; min-height: 100svh; scroll-margin-top: 0; justify-content: flex-start; text-align: left; }
[data-phase="flat"] .journey-words.journey-words { position: relative; height: auto; align-items: flex-start; }
[data-phase="flat"] .journey-words > * { opacity: 1; translate: none; pointer-events: auto; }
[data-phase="flat"] .journey-words::before { opacity: 1; mask-image: linear-gradient(transparent, #000 5rem calc(100% - 5rem), transparent); }
[data-phase="flat"] :is(.journey-rail, .journey-note, .journey-cue, .journey-turn) { display: none; }

/* A phone held upright, and any window taller than it is wide: the words at its foot, the picture over them. */
@media (max-width: 767px) and (min-height: 521px), (max-aspect-ratio: 1) {
  .journey-beat { height: 200vh; }
  .journey-beat { justify-content: flex-start; text-align: left; }
  .journey-beat--right { padding-right: var(--edge); }
  .journey-beat.journey-beat .journey-words { width: 100%; align-items: flex-start; justify-content: flex-end; padding-bottom: max(4.5rem, 9svh); }
  .journey-beat.journey-beat .journey-words::before { inset: auto calc(var(--edge) * -1) calc(100svh - 100lvh); height: max(66lvh, 32rem); background: linear-gradient(to top, var(--shade) 12%, color-mix(in srgb, var(--shade) 62%, transparent) 58%, transparent); }
  .journey-rail { display: none; }
  .journey-note p { max-width: 10rem; font-size: 1rem; line-height: 1.3; }
}
/* A phone held on its side has little height: its words stand beside the picture, and its chapters are left to the scroll. */
@media (max-height: 520px) and (min-aspect-ratio: 1) {
  .journey-beat--right { padding-right: var(--edge); }
  .journey-beat.journey-beat .journey-words { width: min(100%, 43vw); justify-content: center; padding-block: 3.75rem 1rem; }
  .journey-beat.journey-beat--top .journey-words { width: min(100%, 60vw); justify-content: flex-start; }
  .journey-beat.journey-beat:not(.journey-beat--top) .journey-words::before { inset: 0 -11rem calc(100svh - 100lvh) calc(var(--edge) * -1); background: linear-gradient(to right, var(--shade) 58%, color-mix(in srgb, var(--shade) 58%, transparent) 78%, transparent); }
  [data-phase="ready"] .journey-beat--right .journey-words.journey-words::before { inset: 0 calc(var(--edge) * -1) calc(100svh - 100lvh) -11rem; background: linear-gradient(to left, var(--shade) 58%, color-mix(in srgb, var(--shade) 58%, transparent) 78%, transparent); }
  .journey-words p { font-size: 1rem; line-height: 1.45; }
  .journey-rail { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .journey-stage, .journey-beat .journey-words > *, .journey-words::before { transition: none; }
}
```

Import this file before the site's own `globals.css`, so that what the site says holds. `globals.css` sets these; see
`example-world.md` for a whole one:

- `--ink` the words, `--ground` what is behind everything until the scene is up, `--edge` the page's margin.
- `--shade` what is laid behind the words, with its alpha: 0.6 to 0.7 for light words on a scene that is bright in places.
  Over a picture that is bright and flat all through (footage in the sun, a pale set), a dark cloud looks like a smudge: take dark words on a light shade.
- `--poster`, where a browser that cannot draw shows the still picture: the place in it that a narrow window must not lose, `62% 50%`.
- Headings are sized by the window's height as well as its width, `clamp(2.9rem, min(7.4vw, 13.5vh), 6.6rem)`, or they fill a phone held on its side.
- With `scroll-behavior: smooth`, Next.js asks for `data-scroll-behavior="smooth"` on `<html>`.

## The scene

**`components/journey/scene.js`**

```js
// The scene on its one canvas: what is made as the page opens, and what is worked out for every picture.
import * as THREE from "three"
import { ride, setPhase } from "./ride"
import { sample, smooth, travel } from "./rail"
import { createLight, installLight } from "./light"
import { createPicture } from "./picture"
import { theme } from "./theme"
import createWorld from "./world"

// The lighter picture is for phones, for four cores or fewer, and for a browser that draws on the processor.
// `?render=full` or `?render=lite` in the address asks for one or the other.
function lighter(gl) {
  const asked = new URLSearchParams(window.location.search).get("render")
  if (asked === "full" || asked === "lite") return asked === "lite"
  const info = gl.getExtension("WEBGL_debug_renderer_info")
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
  return /swiftshader|llvmpipe|software|basic render/i.test(name) || Math.min(window.innerWidth, window.innerHeight) < 600 || (navigator.hardwareConcurrency || 8) <= 4
}

export function startScene(canvas, { onLost }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" })
  // (Asking after every shader holds up the opening: only where the site is being made.)
  const making = ["localhost", "127.0.0.1"].includes(window.location.hostname)
  renderer.debug.checkShaderErrors = making
  const lite = (ride.lite = lighter(renderer.getContext()))
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 6000)
  installLight(theme)
  const light = createLight(renderer, scene, theme, lite)
  const picture = createPicture(renderer, theme.picture, lite)
  const eye = { pos: [0, 0, 0], look: [0, 0, 0] }
  const lean = [0, 0]
  let led = null // what the lens is set on, and how far aside of the rail a tall window is turned: see `look`
  let held = null
  let page = null // the journey this picture belongs to, and the flight to it from the one before
  let flight = null
  let low = false
  const [ahead, spot] = [new THREE.Vector3(), new THREE.Vector3()]
  let world = null
  let alive = true
  let ratio = 1
  let clock = 0

  const resize = () => {
    const [width, height] = [canvas.clientWidth || 1, canvas.clientHeight || 1]
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, lite ? 1.5 : 1.75) * ratio)
    renderer.setSize(width, height, false)
    picture.resize(renderer.domElement.width, renderer.domElement.height)
    camera.aspect = width / height
    // In a low window, a phone's held on its side, the header takes a seventh of the height: the picture stands lower.
    low = height < 520 && width > height
    if (low) camera.setViewOffset(width, height, 0, height * -0.045, width, height)
    else camera.clearViewOffset()
    dirty = true
  }

  // The camera, from the rail. A tall window sees less to the sides, so it is given a wider lens, is turned to what
  // the lens is set on, and is tipped down so that this stands in the room its words leave; `portrait` keys, where a
  // journey has them, are used as they are. A wide window narrower than sixteen by ten keeps in what stands at the
  // sides of the picture, and sees more above and below.
  function look(delta) {
    const { journey } = ride
    const tall = camera.aspect < 1
    const keys = (tall && journey.portrait) || journey.camera
    if (journey !== page) {
      flight = page && !ride.still ? { pos: [...eye.pos], look: [...eye.look], left: 1, cut: journey.cut || page.cut } : null
      page = journey
      Object.assign(ride, { t: ride.target, speed: 0 })
    }
    travel(ride, keys, delta, journey.quickest)
    const fov = sample(keys, ride.t, eye)
    // What the lens is set on is a place in the scene, `journey.focus(t)` = { at: [x, y, z], soft: 0 to 1, tall }. It may
    // go from one thing to the next at once: the camera takes half a second over it, setting off and coming to rest gently.
    const { at = eye.look, tall: aside = at, soft = 0 } = journey.focus?.(ride.t) || {}
    const want = [...at, ...aside.map((value, axis) => value - eye.look[axis]), soft]
    let nearer = held && !ride.still ? 1 - Math.exp(-delta * 8) : 1
    if (flight) {
      flight.left = Math.max(0, flight.left - delta / (flight.cut ? 1.1 : 1.8))
      // (To a place far off there is no flight: the picture goes down into the page's own colour, and comes up there.)
      const back = flight.cut ? Number(flight.left > 0.5) : smooth(0, 1, flight.left)
      if (flight.cut) nearer = 1 - back
      if (flight.cut) canvas.style.filter = flight.left ? `opacity(${smooth(0.08, 0.5, Math.abs(flight.left - 0.5))})` : ""
      for (const part of ["pos", "look"]) for (const axis of [0, 1, 2]) eye[part][axis] += (flight[part][axis] - eye[part][axis]) * back
      if (!flight.left) flight = null
    }
    const toward = (from, to) => to.map((value, index) => from[index] + (value - from[index]) * nearer)
    led = toward(led || want, want)
    held = toward(held || want, led)
    const ease = 1 - Math.exp(-delta * 4)
    for (const axis of [0, 1]) lean[axis] += ((ride.still ? 0 : ride.pointer[axis]) - lean[axis]) * ease
    const wider = (more) => (Math.atan(Math.tan((fov * Math.PI) / 360) * more) * 360) / Math.PI
    const turned = tall && !journey.portrait
    const room = Math.min(0.77, 1 - 230 / canvas.clientHeight) // (over the words of a tall window, which take some 230 dots of a phone)
    camera.fov = turned ? wider(1.05 / room) : tall ? fov : wider(Math.max(1, 1.6 / camera.aspect) * (low ? 1.07 : 1))
    camera.position.set(...eye.pos)
    camera.lookAt(...(turned ? [eye.look[0] + held[3], eye.look[1] + held[4] / 2, eye.look[2] + held[5]] : eye.look))
    // (By as much of the picture whatever the lens: one that sees little is hardly turned.)
    const half = Math.tan((camera.fov * Math.PI) / 360)
    if (turned) camera.rotateX(-Math.atan((1.07 - room) * half))
    camera.rotateY(-lean[0] * 0.03 * half)
    camera.rotateX(lean[1] * 0.017 * half)
    const high = Math.max(0, eye.pos[1] - (world.ground?.(eye.pos[0], eye.pos[2]) || 0))
    camera.near = THREE.MathUtils.clamp(high / 60, 0.05, 2)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    // Shadows for as much of the place as this view takes in.
    camera.getWorldDirection(ahead)
    const reach = (world.reach || 40) * Math.max(1, Math.round(high / 14))
    light.shadowsAt(spot.copy(camera.position).addScaledVector(ahead, reach * 0.32), reach)
  }

  // Notes are part of the page, held to a place in the scene, and there while the ride is about them; but never over
  // the words that are up. At the right edge of the window a note's own words go to the left of its dot.
  function placeNotes() {
    let words = null
    for (const { id, at, from, to } of ride.journey.notes || []) {
      const note = ride.notes.get(id)
      if (!note) continue
      const shown = ride.still ? Number(ride.t >= from && ride.t <= to) : smooth(from, from + 0.08, ride.t) * (1 - smooth(to - 0.08, to, ride.t))
      spot.set(...at).project(camera)
      let seen = shown > 0.01 && spot.z < 1 && Math.abs(spot.x) < 0.98 && Math.abs(spot.y) < 0.96
      if (seen) {
        const [x, y] = [((spot.x + 1) / 2) * canvas.clientWidth, ((1 - spot.y) / 2) * canvas.clientHeight]
        const { offsetWidth: wide, offsetHeight: high } = note.lastElementChild
        const turned = x + wide + 40 > canvas.clientWidth
        const [left, right] = turned ? [x - wide - 40, x + 16] : [x - 16, x + wide + 40]
        words = words || [...(ride.words?.children || [])].filter((one) => !one.matches(".journey-turn")).map((one) => one.getBoundingClientRect())
        seen = !words.some((box) => left < box.right && right > box.left && y - 28 < box.bottom && y + high + 4 > box.top)
        note.classList.toggle("journey-note--left", turned)
        note.style.transform = `translate3d(${x}px, ${y}px, 0)`
      }
      note.style.opacity = seen ? shown : 0
      note.style.visibility = seen ? "visible" : "hidden"
    }
  }

  // While the site is being made: what is at this dot of the window, nearest first. `behind` is a face seen from its
  // back, which is not drawn: something is missing there, or its rows run the wrong way.
  function at(x, y) {
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2), camera)
    const sides = new Map()
    world.group.traverse(({ material }) => [material].flat().forEach((one) => one && !sides.has(one) && sides.set(one, one.side)))
    sides.forEach((_, one) => (one.side = THREE.DoubleSide))
    const met = ray.intersectObject(world.group)
    sides.forEach((side, one) => (one.side = side))
    const shown = (object) => !object || (object.visible && shown(object.parent))
    return met.filter(({ object, face }) => face && shown(object)).slice(0, 5).map(({ object, point, distance, face }) => ({
      what: object.name || object.parent.name || object.geometry.type,
      at: point.toArray().map((value) => Number(value.toFixed(2))),
      away: Number(distance.toFixed(2)),
      behind: object.material.side === THREE.FrontSide && face.normal.clone().transformDirection(object.matrixWorld).dot(ray.ray.direction) > 0,
    }))
  }

  // Sixty pictures a second at the most, whatever the display can show; thirty once the page is left alone or
  // another window has the focus; none to speak of after three minutes, or while nothing may move.
  let dirty = true
  let drawn = 0
  let last = null // the beat a visitor who asked for less motion was last shown
  const pace = { count: 0, time: 0 }
  let frame = 0
  const tick = (now) => {
    frame = requestAnimationFrame(tick)
    const since = now - drawn
    const quiet = now - ride.stirred
    const moving = Math.abs(ride.t - ride.target) > 1e-5 || flight || quiet < 2500
    const gap = quiet > 180000 ? 500 : moving || (quiet < 10000 && document.hasFocus()) ? 1000 / 60 : 1000 / 30
    if (!dirty && !ride.fresh && (ride.still ? page === ride.journey && last === Math.floor(ride.target) : since < gap - 4)) return
    const delta = Math.min(since / 1000, 0.1)
    drawn = now
    dirty = ride.fresh = false
    last = Math.floor(ride.target)
    if (!ride.still) clock += delta
    look(delta)
    world.step?.({ time: clock, delta, t: ride.t, camera, ride })
    light.dome.material.uniforms.uTime.value = clock
    if (world.stirs?.(ride.t)) renderer.shadowMap.needsUpdate = true
    const far = Math.max(0.05, spot.set(held[0], held[1], held[2]).sub(camera.position).dot(camera.getWorldDirection(ahead)))
    picture.draw(scene, camera, { tired: ride.tired, focus: { far, soft: held[6] } })
    placeNotes()
    // A machine that cannot keep up first goes without the finer passes, then draws fewer dots.
    if (moving && gap < 17 && since < 200) {
      pace.time += since
      if (++pace.count === 60) {
        if (pace.time / 60 > 24) {
          if (!ride.tired) ride.tired = true
          else if (ratio > 0.55) ratio *= 0.85
          resize()
        }
        pace.count = pace.time = 0
      }
    }
  }

  // Everything is made, and every shader compiled, before the first picture is shown.
  const rest = () => new Promise((done) => requestAnimationFrame(done))
  async function open() {
    await rest()
    world = await createWorld({ lite, renderer, light, redraw: () => (dirty = true) })
    if (!alive) return
    if (making) window.journey = { renderer, scene, camera, ride, world, at } // (to look into, from the browser's console)
    scene.add(world.group)
    light.begin(world.place)
    resize()
    look(0)
    renderer.setRenderTarget(picture.target)
    await Promise.all([renderer.compileAsync(scene, camera), picture.ready()])
    renderer.setRenderTarget(null)
    if (!alive) return
    await light.bake(world.place, rest)
    if (!alive) return
    ride.t = ride.target
    drawn = performance.now()
    tick(drawn)
    // A scan finds its detail in its first pictures: the page waits for that, though not for ever.
    for (let pictures = 0; alive && pictures < 240 && world.settled?.() === false; pictures++) await rest()
    if (alive) setPhase("ready")
  }
  open().catch((error) => {
    console.error(error)
    setPhase("flat")
  })

  const sizes = new ResizeObserver(() => world && resize())
  sizes.observe(canvas)
  // A phone short of memory takes the card's memory back, mostly for a moment. All that was worked out is gone
  // with it, so the scene starts over; if it is not given back, the page stands on its still picture.
  let waiting = 0
  const lost = (event) => {
    event.preventDefault()
    cancelAnimationFrame(frame)
    waiting = setTimeout(() => setPhase("flat"), 3000)
  }
  const back = () => {
    clearTimeout(waiting)
    onLost()
  }
  canvas.addEventListener("webglcontextlost", lost)
  canvas.addEventListener("webglcontextrestored", back)

  return () => {
    alive = false
    clearTimeout(waiting)
    cancelAnimationFrame(frame)
    sizes.disconnect()
    canvas.removeEventListener("webglcontextlost", lost)
    canvas.removeEventListener("webglcontextrestored", back)
    scene.traverse(({ geometry, material }) => {
      geometry?.dispose()
      ;[material].flat().forEach((one) => one?.dispose())
    })
    light.dispose()
    picture.dispose()
    renderer.dispose()
  }
}
```

What it takes care of, so that nothing else has to:

- **Pace.** Sixty pictures a second at the most while something moves, thirty while the visitor reads,
  almost none after three minutes away, and none while nothing may move. Never add a loop of your own:
  what moves is moved in the world's `step`.
- **Weak machines.** The lighter picture is chosen before the first picture and kept for the visit. A
  machine that still cannot keep up first loses the finer passes, then draws fewer dots.
- **Every shape of window.** A tall one gets a wider lens and turns to `focus`; one narrower than sixteen by ten a
  wider lens, so that nothing at the sides is lost; a phone on its side has the picture a little lower and the words beside it.
- **What goes wrong.** No WebGL 2, a scene that throws, a graphics card's memory taken back: each ends in a
  page that can be read, over `public/poster.jpg`.
- **Looking into it.** On `localhost`, `window.journey` is `{ renderer, scene, camera, ride, world, at }` (`checking.md`).

## What a page hands over: the journey

| Field | What it is |
|---|---|
| `beats` | `[{ name, chapter, side, words }]`, in order. `name` is the address of the beat (`#name`). `chapter` is its name in the row of chapters, one or two words; leave it out for a beat that needs none. `side` is where the words stand: `left` (as given), `right`, `centre`, `top`. `words` is JSX: one `h1` in the first beat, an `h2` in the rest. |
| `camera` | The keys, from `key(t, pos, look, fov)` and `stop(from, to, look, fov, start, end)` in `rail.js`. Write `t` with `timeline(beats)`: `at("kitchen", 0.3)`. |
| `notes` | `[{ id, title, detail, at: [x, y, z], from, to }]`: a few words held to a place in the scene while `t` is between `from` and `to`. One whose place comes under the words that are up is not shown. With a `title` alone it is taken for a label of what the text already says, and is not read aloud. |
| `focus` | `(t) => ({ at: [x, y, z], soft })`: what each view is of. **A tall window turns to it**, so it must name the subject of every beat: `subjects([x, y, z], [x, y, z], ...)` in `rail.js` takes one place for each and gives `at` for any `t`. With `lens: true` in the theme the lens is set on it too, and `soft`, 0 to 1, says how soft the rest goes. `tall: [x, y, z]` beside `at` is for a tall window alone: the middle of a thing where the lens is set on its face, or a little below it, to lift it clear of the words. It may go from one thing to the next at once: the camera takes half a second over it. |
| `portrait` | Keys for tall windows, used exactly as they are. Leave it out and the engine makes a phone's view from `camera`: a wider lens, turned to `focus`, with the subject over the words. |
| `quickest` | How many beats a second the ride may go after a hard scroll: 2.8 if left out. The camera is always held to a pace the eye can follow. Where it hardly moves and what stands before it does, as on a product's set, nothing else holds the ride back: 0.9. |
| `cut` | `true` on a page whose place is far off, or has something between: the picture goes down into the page's own colour and comes up there, in about a second. |

Laying out a journey:

- The first key is the opening: one `key`, not a stop. Its words are up at once and go as the visitor
  sets off.
- Every other beat has one `stop`, from about 0.3 to 0.8 of it. Before and after, the camera travels. In a
  stop the view does not turn: it drifts a few hand's breadths while the visitor reads.
- The last beat's stop runs from about 0.45 to 1, so that the page comes to rest on it.
- Give two views that are far apart a beat of travel between them. The engine never pans faster than the
  eye can follow, whatever the scroll does, so a long way in half a beat arrives late.
- The path between two stops runs nearly straight: look for walls and trees in it.

## What a world gives back

`createWorld({ lite, renderer, light, redraw })` may be asynchronous. It returns:

| Field | What it is |
|---|---|
| `group` | Everything that is seen |
| `place` | Where bounced light is worked out: `{ min, max, cells, eye }`, two corners of a box in metres, how many probes along each side (80 to 300 in all: they are most of the wait before the first picture; see `light-and-picture.md`), and where the picture for reflections is taken. `sharp: 512` for a set with polished things. Leave `place` out for a place of open land alone. |
| `reach` | How many metres round the view have shadows, 40 as given. Smaller is sharper; larger is softer. |
| `ground(x, z)` | How high the land is at a place. Give it where the main place does not lie near 0, on a hill: the engine goes by how far the camera is above it. |
| `step({ time, delta, t, camera, ride })` | Called for every picture. Move things here, from `t` for what the scroll does and from `time` for what goes on by itself. |
| `stirs(t)` | Return true for the pictures in which something that casts a shadow has moved. Shadows are otherwise kept from picture to picture. |
| `settled()` | For a world that goes on loading into its first pictures: false until they are fit to be seen. |

What a part of the world can say of itself, in its `userData`:

| Mark | Effect |
|---|---|
| `fine` | Left out when bounced light is worked out: grass, far trees, anything of many small pieces |
| `unseen` | There only for the light and the reflections: a studio's softboxes |
| `subject` | Hidden while the picture it mirrors is taken: a polished product |
| `glow` (on a material) | A lamp: it blooms, and its light is not counted twice |

`renderer.shadowMap.needsUpdate = true` draws the shadows again at once, if a change comes from elsewhere.

`light` is the hour's own, for a sun that goes in or a sky that clouds over: `light.sun` is the lamp (`intensity`, `color`), and
`light.dome.material.uniforms` the sky (`uClouds`, `uStars`, `uTop`, `uLow`, `uGlow`). Small changes only: the light that has come off things, and what
shiny things mirror, are worked out once (`light-and-picture.md`).

## More than one page

One world, and a journey for each page. A second page is a second place in the same world, or the same
place seen another way. The canvas stays, and the camera flies from where it stood to the new opening, through
whatever stands between: with something in the way, or a long way to go, give either page `cut: true`.

Each page is two files: its journey beside `Home.js`, which begins with `"use client"`, and a page without it, so that it can have a title of its own:

```js
// app/evenings/page.js
import Evenings from "@/components/journey/Evenings"

export const metadata = { title: "Evenings on the deck", description: "Lanterns, cold tea and the frogs, every Friday in July." }

export default function Page() {
  return <Evenings />
}
```

With `title: { default: "Hollow Lane Tea House", template: "%s | Hollow Lane" }` in the layout, the name follows each title by itself.

- **Link with the router's own component**, in the header too: a plain `<a href="/">` loads the whole site afresh. A link to a beat of the home page
  starts at the root, `/#visit`, and works from every page. The name leads to `/#top`, because a link to the page one is on already does nothing.
- **Put the second place truly apart**: a street, a second room, or fifty metres off with something between. Out of doors it wants land, and planting, of its own
  (`land.md`).
- **There is one box of bounced light** (`place`) for the whole world. Put it round the room, and leave the open place to the sky.

**A wrong address** is a page as well, `app/not-found.js`: one beat, one view of the place that no other page has, and the way home.

## What the page tells the scene

A button that chooses a colour, a size, day or night, is an ordinary button in a beat's `words`:

```js
<button className="button" onClick={() => tell({ colour: "lime" })}>Lime</button>
```

with `tell` from `ride.js`, and the world reads it in `step`: `if (ride.told.colour === "lime") ...`. The
page must also say in words what is chosen (`aria-pressed`, the price, the name), since the scene cannot be
read aloud. A choice that a second beat speaks of as well (a date picked in one, named on the button of another) is React state
in the page's own file, handed down through a context: the `words` of a beat are elements, written before the page is drawn, and
a small component in them can read it.
