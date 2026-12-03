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
   check everything in `JOURNEYS`. Every `.js` file in `journeys/` but `rig.js` is taken for a
   page's, so helpers shared by several journeys go in `rig.js`.
2. `routes/<Page>Route.js`: a client component. Renders `<JourneyPage journey={...} panel={...} />`.
   The copy lives here, and a `Scene` component is attached here if the page has one.
3. `app/(journey)/<page>/page.js`: the route, with its `metadata` (`createPageMetadata` from
   `data/site.js`) and any structured data. The `(journey)` layout puts the page inside the
   shell that keeps the scene running.

A page may have a stylesheet of its own beside its route, every rule scoped under
`.journey-main[data-journey="<id>"]`.

## A journey

```js
{
  id: "about",                          // unique; also data-journey on <main>
  beats: [{ key: "intro", chapter: "about" }, ...],    // one tall section of scroll each
  chapters: [{ id: "about", label: "About" }, ...],    // the dots of the rail at the side (shown when there are two or more)
  camera: [rail(...), k(...), ...],     // REQUIRED. Keys in order of t, covering the whole page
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
}
```

Time `t` is in the page's own beats: `const at = timeline(beats)`, then `at("intro", 0.5)` is half
way through the beat called `intro`, and throws if there is no such beat. Everything in `rig.js`:
`k`, `rail`, `bearing`, `timeline`, `ramp`.

### The camera

- The world: metres, y up. The home journey travels toward **-z**. `bearing(yaw, pitch)` is
  degrees right of -z and degrees above level.
- `k(t, pos, look, fov)` looks at a point. `rail(t, pos, bearing(...), fov)` holds a bearing.
  Two rail keys with the same bearing, a short walk apart, make a **stop**: the view does not
  turn between them. Hold one bearing while the visitor reads, and turn only between stops. A
  camera that sways, or drifts to and fro, is noticed and disliked.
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
  the subject in the middle of the upper half.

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
along curves, slabs, swept roofs and walls with openings; `world/style.js` has the materials;
`world/Scatter.js` sets one thing down many times. This is also where rain, birds, a model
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

### A thing of the scene's, framed into the page: `stand`

To end a page on one screen with words, a thing in the world and a form side by side: the page
leaves an empty box for the thing (an element with `data-journey-stand`; `JourneyPage` measures it),
and the journey says what stands there: `stand: { amount: (t) => 0..1, eye: [x, y, z], foot:
[x, y, z], height, width }`. As `amount` rises the camera leaves the rail for `eye`, and the
view is turned and its lens chosen so the thing fills the box at any window shape
(`standView.js`). Where the page shows no box (a phone, a short window) the rail is the
whole of it.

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
clicks) are there too. Pass the route without its leading slash.
