# Journeys

Every page of the site is a ride through the same world. The scene (`world/Scene.js`) is mounted
once, by `JourneyShell`, and stays running from page to page. A page hands it a **journey**: a rail
for the camera, the light, the notes, and how much of the world stands. When the visitor moves
to another page the scene cuts to that page's journey under the loader, a plain cover while the
scene loads.

`home.js` is the home journey: it builds the world as it goes. `about.js`, with
`routes/AboutRoute.js` and `app/(journey)/about/page.js`, is the smallest complete page: copy
those three to add one.

## The three files of a page

1. `journeys/<page>.js`: plain JavaScript, no JSX, imports written with their `.js` extension
   (the tests load it in Node). Exports the journey and `JOURNEYS = [journey, ...]`; the tests
   check everything in `JOURNEYS`. Every `.js` file in `journeys/` is taken for a page's, but
   `rig.js` (the engine's: leave it as it is) and any file whose name starts with an underscore.
   What several journeys share (the stops of a place, one film two pages ride) goes in a file
   of the site's own such as `journeys/_shared.js`.
2. `routes/<Page>Route.js`: a client component. Renders `<JourneyPage journey={...} panel={...} />`.
   The copy lives here, and a `Scene` component is attached here if the page has one.
3. `app/(journey)/<page>/page.js`: the route, with its `metadata` (`createPageMetadata` from
   `data/site.js`) and any structured data. The `(journey)` layout puts the page inside the
   shell that keeps the scene running.

A page may have a stylesheet of its own beside its route, every rule scoped under
`.journey-main[data-journey="<id>"]`. A rule meant for the whole site (its cards, its links)
is scoped under `.journey-main[data-journey]` with no id: a rule keyed to `home` and `about`
drops off silently when a page is renamed or a third is added, and only a picture shows it.

**Light cards in a bright room.** Over a bright scene the engine makes the sheets dark, so the
copy reads whatever is behind it. In a room of pale walls (a gallery, a garden in daylight) a
dark sheet is a slab; the page may carry paper cards instead by setting the sheet's own tokens
from the theme, in its stylesheet:

```css
/* [data-ui] so this outranks the engine's tone rules whichever stylesheet loads first. */
.journey-main[data-ui][data-journey="home"] {
  --journey-sheet: var(--j-paper);
  --journey-text: var(--j-ink);
  --journey-text-2: var(--j-ink-3);
  --journey-muted: var(--j-ink-muted);
  --journey-link: var(--j-accent-deep);
  --journey-line: rgb(var(--j-ink-rgb) / 0.14);
  --journey-shadow: 0 1px 2px rgb(var(--j-ink-rgb) / 0.12), 0 14px 34px -12px rgb(var(--j-ink-rgb) / 0.28);
}
```

Only where every stop of the page is bright behind the sheet, and in every palette the page
offers: a card of paper over a white wall needs its hairline and shadow to stand off it, and
the body text still needs 4.5:1 on the card. The `gallery` example does this for every page
(`[data-journey]`, no id). A site that also offers a dark palette must not force paper cards
on it: keep the rule off the dark one (`:root:not([data-theme="ink"]) .journey-main...`; the
default palette has no `data-theme` on `<html>` until another is picked), and look at every
palette's pictures.

## A journey

```js
{
  id: "about",                          // unique; also data-journey on <main>
  beats: [{ key: "intro", chapter: "about" }, ...],    // one tall section of scroll each; the first is the opening screen, whatever its key
  chapters: [{ id: "about", label: "About" }, ...],    // the dots of the rail at the side (shown when there are two or more)
  camera: [rail(...), k(...), ...],     // REQUIRED unless the page is a film (`film`, the film kit). Keys in order of t, covering the whole page
  daylight: [[t, u], ...],              // REQUIRED. Where along the theme's light stops the page stands, u from 0 to 1 (see "Light")
  sides: { intro: "left" },             // where a beat's panel sits: left (default), right, center
  cue: "intro", cueText: "scroll",      // a cue under one beat: a word and a chevron
  cameraPortrait: [...],                // a rail of its own for a tall window (a phone)
  sunSpin: (t) => radians,              // turn the sun about the vertical (see "Light")
  world: (t) => homeBeats,              // how much of the world stands (see below); the home journey gives none
  labels: [...],                        // notes pinned to points in the world
  stand: { amount, eye, foot, height, width },   // frame a standing thing into a box the page keeps
  Scene: Component,                     // attached in the route file, never in journeys/*.js
  sceneMoves: "ride",                   // its things move only with the ride: shadows redrawn only then
  poses: { lid: [[t, pose], ...] },     // where each moving thing stands at each moment (see "Things that move with the ride")
  stops: true,                          // section stops: one gesture, one beat (see "Section stops")
  poster: "/posters/about.jpg",         // a still of the opening view, shown where WebGL cannot run (below)
  parallax: 0.24,                       // the view shifts with the pointer, metres at the most (see "The camera")
}
```

`poster` is a picture of the page's opening view, the world alone, in `public/`. It shows dimly
behind the copy only where WebGL cannot run, once the page knows it is drawing plain HTML; with
WebGL it is never loaded. Take it from the built site:
`scripts/shoot.cjs --route about --poster public/posters/about.jpg`. The tests refuse a poster that
is not in `public/`. A film page has its own `film.poster`, the frame it opens on, which is a
different thing.

A kit a site has taken on gives a journey more to say (a film's frames, a lens, how a page is
left, section stops): see "What a kit adds" at the foot of this file.

Time `t` is in the page's own beats: `const at = timeline(beats)`, then `at("intro", 0.5)` is half
way through the beat called `intro`, and throws if there is no such beat. Everything in `rig.js`:
`k`, `rail`, `bearing`, `toward`, `stop`, `phoneStop`, `timeline`, `ramp`.

### The camera

- The world: metres, y up. The home journey travels toward **-z**. `bearing(yaw, pitch)` is
  degrees right of -z and degrees above level.
- `k(t, pos, look, fov)` looks at a point. `rail(t, pos, bearing(...), fov)` holds a bearing.
  Two rail keys with the same bearing, a short walk apart, make a **stop**: the view does not
  turn between them. Hold one bearing while the visitor reads, and turn only between stops. A
  camera that sways, or drifts to and fro, is noticed and disliked.
  `...stop(from, to, target, fov, t0, t1)` writes that pair: the camera walks from `from` to `to`
  between `t0` and `t1`, looking the way `from` looks at `target` throughout.
- The copy sits on the left (a sheet about 500px wide), so compose the subject in the right two
  thirds: stand left of it and look a little right of straight at it. Keep the top 90px clear
  for the header.
- Keys are joined by a spline that never overshoots. Keep `pos[1]` above the ground.
- A move is played as a pan, however hard the page is scrolled: the timeline is held to about 70
  degrees of view a second through a move, eased at both ends, and catches up while the rail
  rests (`stepRide` in `store.js`, `pacePath` in `path.js`). That takes care of time. The
  rail must still get the path right: never take the camera through the thing it is looking at
  or close past it (the view swings right round in a few frames), and give a long move more of
  the beat. To reach the far side of a subject, walk round it with keys along the arc.
- A phone is tall and narrow and docks the copy as a sheet over the lower half of the screen.
  Without `cameraPortrait` the wide rail is reused, tipped down 11 degrees with 14 degrees more
  lens, which suits a subject near the middle of the view. Where the subject sits off to the
  right for the desktop, give `cameraPortrait` its own keys (same times, own positions) that put
  the subject in the middle of the upper half. For one thing on a stage (a product, a landmark),
  `...phoneStop(subject, far, n, lift, t0, t1)` is that stop: the camera `far` metres in front of
  `subject` (its middle; in front is +z) and `lift` above it, tilted so the subject stands at
  height `n` of the screen (0 the middle, 1 the top; 0.2 to 0.35 clears the docked sheet).
- `parallax: 0.24` on the journey lets the view shift with the pointer, up to that many metres
  across (half as far up and down), turning to keep what it looks at in place: near things and
  far ones part, which is depth on a stop where nothing else moves the camera. It follows the
  pointer slowly and never moves on its own, so it is not sway. Worth it where there are layers
  at several depths round one subject (a product on a set: 0.2 to 0.3 at ten times life); on a
  wide landscape it shows nothing. None on a touch screen (there is no pointer) or under
  reduced motion.

### Light

The light is the theme's (`light` in `theme.js`): a run of stops from u = 0 to 1, and a journey
only says where along it the page stands (`daylight`). What the stops hold is the theme's: themes
made with the `daybreak()` helper start from its curve (0 night, 0.38 first light, 0.66 dawn,
1 day), and a theme may replace it or write its looks by hand, as `void` does.

The sun stands behind the left shoulder of someone travelling toward -z, so what they face is
lit. A page that travels the other way gives `sunSpin`, and the sun comes round with it:
`Math.PI` for the opposite way.

To compare palettes, add each as a theme in `theme.js` and use the picker at the foot of the
page. A theme sets the light, the air and the page; the colours of things are the world's,
baked in when the page loads. Indoors the sun is where the windows are, so a page that turns
round does not bring it with it.

### How much of the world stands: `world(t)`

A world may simply stand, or be made along the home journey: anything built after `b.at(t)` in
`world/world.js` grows in when the home page reaches beat `t`. Another journey's `world(t)`
returns a moment on that **home** timeline. A constant gives a still world (`world/world.js`
exports `EVERYTHING`, when all of it stands); a ramp lets things arrive as the visitor scrolls.

### Notes

```js
{ id, title, detail, anchor: [x, y, z], from, to, side: "right" | "left" | "below", kind: "lead" | "note", loose, wide }
```

Written out once `t` passes `from`, gone by `to`. One `lead` a beat at most. A note keeps clear
of the copy column unless `loose`; with `wide` it is left out on a phone, which has room for one
or two notes at a time. Titles are a few words. How the notes are drawn (their marks in
`notes.js`, their type in the theme) is the site's own.

### Things only this page has: `Scene`

A journey's `Scene` is a react-three-fiber component drawn inside the scene while the page is
up: `function Scene({ look, fogDensity, lite })`. Build its geometry with the builder the world
is built with and shade it as the world is shaded, so it takes the same light:

```js
const geometry = (() => { const b = createBuilder(); b.box(1, 2, 1, { color: "#c96b3c" }); return b.geometry() })()
function Scene() {
  const material = useMemo(() => createMaterial(THEME.style), [])
  return <mesh geometry={geometry} material={material} castShadow receiveShadow />
}
```

`world/build.js` has boxes, cylinders, cones, balls, turned profiles, extruded outlines, tubes
along curves, slabs, swept roofs and walls with openings; `world/style.js` has the materials
(a material made with `createMaterial` takes the world's shade where things meet, like
everything built); `world/Scatter.js` sets one thing down many times. This is also where rain, birds, a model
that moves, or anything else the world file cannot say belongs. A model, photograph or logo
that stands still goes in the world's `ASSETS` instead (`world/Assets.js`).

The shadows are worked out again on every frame while a page has a `Scene`, since its things
may move by the clock. Where they move only with the ride (leaves turned by the scroll, a lid
that opens at a beat) or not at all, the journey says `sceneMoves: "ride"`, and the shadows are
redrawn only when the ride moves.

A part that turns on a hinge with the ride (a lid, a door, a book's cover): keep the pose in a
plain module the tests can load, build the part with its hinge at its origin, and attach the
page's `Scene` to a journey made once, outside the component (a new object on every render
would cut to the ride again each time):

```js
// world/lid.js: plain JavaScript, so a test can pose it and check what it sweeps through
export const LID = { hinge: [0, 0.8, -0.3], opens: [2.2, 2.8] }   // beats over which it opens
export const lidTurn = (t) => -1.9 * THREE.MathUtils.smoothstep(t, ...LID.opens)

// routes/HomeRoute.js
function LidScene() {
  const lid = useRef()
  const material = useMemo(() => createMaterial(THEME.style), [])
  useFrame(() => { lid.current.rotation.x = lidTurn(getRide().t) })
  return (
    <group position={LID.hinge}>
      <mesh ref={lid} geometry={lidGeometry} material={material} castShadow receiveShadow />
    </group>
  )
}
const JOURNEY = { ...HOME, Scene: LidScene, sceneMoves: "ride" }
```

Two rules for anything in a `Scene`:

- **Whatever moves takes its time from `useFrame`** (`clock.elapsedTime`, `delta`), never from a
  count of frames or a timer of its own. The scene is not drawn on every frame the display shows
  (`drawGap` in `store.js`): sixty times a second on the move and at rest, thirty once the
  page has been left alone ten seconds or another window has the focus, and held still in a
  window left out of focus for minutes. The clock stops with the scene and picks up where it
  stopped.
- **Give it all its materials from the start**, invisible until wanted. When a page arrives the
  shaders of whatever it has mounted are compiled in the background, under the loader. A
  material that only appears later is compiled when first drawn, and the page waits for it.

### Things that move with the ride: `poses`

The camera has its rail; anything else that moves with the scroll has a **pose track**. The
journey says where the thing stands at each moment, and whatever draws it (a kit's part, or a
page's own `Scene`) reads the track on every picture:

```js
poses: {
  lid: [
    [at("hero", 0), { turn: [0, 0, 0] }],
    [at("hero", 0.9), { turn: [-1.9, 0, 0] }],              // a stop says only what changes
    [at("apart", 0.2), { at: [0, 0.4, 0] }, "linear"],      // a third entry: how the stop is come to
  ],
}
```

A pose is plain numbers and lists of numbers under the names the thing reads: `at` [x, y, z],
`turn` (radians about the vertical, or [x, y, z]), `scale`, and whatever else the thing takes
(`open`, `apart`, `variant`). A name a stop leaves out keeps its last value. Between stops
every number eases away gently and home gently; "linear" runs at an even pace (a steady spin
across several stops), "in" and "out" are each half of the ease, and "spring" goes a little
past the stop and settles back on it (a lid that drops shut, a part that lands). The thing
holds before the first stop and after the last. A turn is never wrapped, so 0 to
`Math.PI * 4` is two full turns.

In a page's own `Scene`, read a track with `world/pose.js`:

```js
import { applyPose, poseTrack } from "../world/pose.js"
const read = poseTrack(HOME.poses.lid, { at: [0, 0.8, -0.3], turn: 0 })   // made once, outside the component
const pose = {}
useFrame(() => applyPose(lid.current, read(getRide().t, pose)))
```

A journey with `poses` has its shadows redrawn whenever the ride moves, and only then, so it
needs no `sceneMoves`. The tests check every track (stops in order of time, on the timeline,
real numbers). Keep to the camera's rule: a thing moves between stops and holds still while the
visitor reads, unless turning is the point of the beat.

### A thing of the scene's, framed into the page: `stand`

To end a page on one screen with words, a thing in the world and a form side by side: the page
leaves an empty box for the thing (an element with `data-journey-stand`; `JourneyPage` measures it),
and the journey says what stands there: `stand: { amount: (t) => 0..1, eye: [x, y, z], foot:
[x, y, z], height, width }`. As `amount` rises the camera leaves the rail for `eye`, and the
view is turned and its lens chosen so the thing fills the box at any window shape
(`standView.js`). Where the page shows no box (a phone, a short window) the rail is the
whole of it.

### Section stops: `stops: true`

With `stops: true` each turn of the wheel, key or swipe brings the page to rest on the middle of
the next beat, where the camera's stop and the copy are. `JourneyPage` takes the wheel alone;
keys, links, Tab, the scrollbar, find and a phone's swipe stay the browser's own, held to the
same points by scroll snapping (`journey.css`). The footer is a stop, so the foot of the page can
always be reached, and under reduced motion the page scrolls freely.

Turn it on for a page of a few beats that each say one thing: a film, a product, a pitch. Leave
it off under a long page of reading, where a visitor wants to stop wherever a sentence is. A page
with stops needs a stop of the camera at the middle of every beat, since that is where it rests.
Poses, light and everything else on the timeline ride the same paced clock as the camera, and
the clock is paced by how far the view turns. A beat where a thing moves and the camera holds
still (a lid opening, a pour) is over as fast as the page gets there: give that beat a camera
move of its own, a slow walk in or a few degrees of turn, and the move sets its length.
Look at where it rests with `scripts/shoot.cjs --stops`, which wheels through the page a notch at
a time and takes a picture of each rest: `--points` scrolls to a point, which is not the same.

## What a kit adds

A site takes a kit on with `node <skill>/scripts/add-kit.cjs . <kit>` (or starts with it:
`new-site.cjs --kind ...`). Each brings files of its own under `components/journey/`, a guide in
the skill's `references/`, and more for the world file and a journey to say. None changes what
is written above, and a page that uses none of it draws exactly as before.

| Kit | The world file gains | A journey gains | Guide |
|---|---|---|---|
| `product` | `PRODUCTS` (a form, the owner's flat label, variants, a finish), `SET` (the stage in the pack's colours, props), `SPRITES` (cut-outs round it), `STUDIO` (the studio's turn, a cast shadow, contact shadows) | `poses[productId]`: `turn`, `open`, `apart`, `peel`, `variant`, `pick`, `drag`, `rock`, `spin`, `at`, `scale`; `poses[spriteTrack]`: `amount`; `<Variants>` in a route file | `products.md` |
| `film` | nothing: a film page has no world | `film: { frames, count, size, at, half, portrait, focus, poster }`, and notes pinned by `anchor: [u, v]` on the frame. `portrait` is the phone's set: its `crop` is the box it was cut from (`[x0, y0, x1, y1]`, or keys `[[frame, x0, y0, x1, y1], ...]` for a cut that follows its subject), and `fit: "top"` lays it full width at the top with the theme's night below. `poster` is the frame the page opens on. A journey with `film` is not drawn by the 3D stage | `films.md` |
| `moving` | `MOVING`: parts with a pivot, a `set` they come apart with, a finish, words on them | `poses[partId]` written with `hinge`, `slide`, `spin`, `track`, `train`; `poses[set]` with `apart` | `moving-parts.md` |
| `effects` | nothing | `lens: { focus, blur }`, `arrive: { by: "iris" \| "frame" \| "type" \| "dots" \| "rift", word, from }` (how a visit opens), `inset: [[t, share]]` (the scene drawn in from the edges), `leave: { by: "wipe" \| "iris" \| "push" \| "rift" \| "dots", toward }`; rail keys from `dolly()`; `<Picture>` in a route file | `effects.md` |
| `place` | `PLACES`: a scan, where it stands, its `walk` box | nothing: the rails must keep inside `walk` (tested) | `places.md` |
| `devices` | nothing | nothing: open any page with `?devicecheck` on a real phone | `devices.md` |

A kit's own tests join the site's (`npm test`): a pose track that names no part, a film whose
beat has no hold, a rail that leaves a scan's box each fail there, not on the visitor's screen.

## Copy

`panel(key)` returns the copy for a beat; the words themselves are in `routes/copy.js`. `journey.css`
already has:

- `journey-panel journey-panel--bare journey-panel--title`: the page title on a page's first beat, with
  `<h1>` and `<p className="journey-lede">`. The home page's first beat uses `journey-panel--hero`.
- `journey-panel journey-panel--sheet` (and `journey-panel--wide`, `journey-panel--compact`): a sheet of copy.
- Inside a sheet: `journey-panel__lead`, `journey-panel__meta`, `journey-date`, `journey-tags`, `journey-facts`,
  `journey-list`, `journey-grid`, `journey-caption`, `journey-figure`, `journey-links`, `journey-back`, `journey-next`, and
  the site's `text-link` and `primary-button`.

## Checking a page

```bash
npm test                                   # every journey's form, the world's geometry, the pacing rules
node <skill>/scripts/shoot.cjs --route about --tag about --points all --port 3000    # home: --route home
```

`shoot.cjs` runs a headless browser of its own and writes contact sheets to `.journey-check/`;
`--size 1280x720`, `--size 390x844`, `--points "intro:0,more:0.5"` and `--script file.cjs` (for
clicks) are there too. Pass the route without its leading slash. On a page with `stops: true`,
add `--stops`: it wheels down a notch at a time and pictures each place the page comes to rest,
which is what a visitor sees there; a point half way down a beat is not.

`?render=full` or `?render=lite` on any page's address holds that picture, whatever the machine
would have chosen, and holds the drawing resolution too. Use `--query render=full` to judge the
look on a machine with no GPU (`JOURNEY_CPU=1` draws in `lite` otherwise), with a longer
`--wait` (9000), since each picture takes a while there.
