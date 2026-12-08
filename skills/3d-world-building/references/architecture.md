# How it fits together

A new site is laid down by `scripts/new-site.cjs` from three places: the starter (`starter/`),
which is the whole app except its world; one example (`worlds/`); and the kits that example's
kind of experience needs (`kits/`). This file explains the ideas, so that a change lands in the
right place.

## The stack

Next.js (App Router), React 19, `@react-three/fiber` 9, three.js 0.187, plain CSS. No animation
library, no drei, and no loaded files unless a brief brings them (`ASSETS`: the owner's models,
photographs, logo). A starter site has no post-processing pass and no dependency beyond these;
a kit may bring one of each, and only a site that takes the kit pays for it.
The starter was built and run on Next.js 16.5, React 19.3, fiber 9.8 and three 0.187.

If the installed Next.js is newer than the one you know, read its own docs in
`node_modules/next/dist/docs/` before writing anything Next-specific. Conventions have changed
between versions.

## Three layers

| Layer | Where | What it is | Changes from site to site |
|---|---|---|---|
| The engine | `components/journey/` (`store`, `path`, `Stage`, `JourneyPage`, `JourneyShell`, `renderer`, `Loader`, `asset`, `shared/`, `journeys/rig.js`) | The frame loop and its pacing, the scroll and the page's beats, the shell that keeps one scene running, the loader's logic, the sky | Never |
| World building | `components/journey/world/` (`build.js`, `terrain.js`, `Scatter.js`, `style.js`, `shade.js`, `haze.js`, `beam.js`, `Beams.js`, `Air.js`, `hand.js`, `Scene.js`) | The tools a world is made with, how it is shaded and what its air does, and the scene that draws whatever it is handed | Rarely: a new shape, a new shading style |
| The site | `world/world.js`, `theme.js`, `journeys/`, `routes/`, `journey.css`, `loader.css`, `notes.js`, `app/`, `data/` | The world, the look, the rides, the words | Entirely |
| Kits | Files of their own beside the engine's, listed in `components/journey/kits.js` and `world/kits.js` | One more kind of experience each: a product on a stage, a film, parts that move, effects, a captured place | By which a site has, never by hand |

## How data moves

```
app/(journey)/layout.js
  JourneyShell (client)                 mounts the scene ONCE, and the loader, then the page
    Stage  (ssr: false)            <Canvas frameloop="never"> + Driver, which owns the frame loop
      Scene (components/journey/world/Scene.js) each picture: camera from the rail, the light, then the world
        sky, terrain, what is built, what is scattered, water, lamps,
        the kits' scene parts (SCENE_PARTS), the page's own Scene
    the kits' backdrop parts (BACKDROP_PARTS): a film's own stage, the picture where there is no WebGL
    Loader                         the warm-up mark over the canvas, behind the HTML
    {children}                        the page
    the kits' parts over the page (OVER_PARTS): the cover a change of page is made under
      <XRoute>  ->  <JourneyPage journey={...} panel={...}>
                                      beats as tall <section>s of real HTML, the chapter rail,
                                      the notes, and the scroll reading

 scroll  --JourneyPage-->  setTarget(beats)  -->  store  <--getRide()--  the scene, each picture
 theme.js  -->  CSS variables (app/layout.js), the journey's light (light.js), shading (style.js)
```

- **One store, outside React** (`store.js`). The page and the scene are separate React trees,
  and values that change sixty times a second must not pass through React state. React is told
  only of rare events (a new page, the scene ready).
- The opening title usually sits over the scene. In `routes/copy.js`, set `sheet: true` on
  `hero` or `intro` when a bright sign or a detailed landscape crosses the lettering.
- **Time is measured in beats.** `ride.target` is where the scroll is; `ride.t` follows it on a
  critically damped spring (`stepRide`), so a mouse wheel's steps do not shudder the camera, and
  is also held to a pan speed through a move. Every journey has a timeline of its own:
  `at("intro", 0.5)` is half way through the beat called `intro`.
- **How much of the world stands is a second clock.** The home journey's clock is the world's;
  any other journey's `world(t)` returns a moment on the home timeline. Parts built after
  `b.at(t)` grow in as that clock passes `t`.
- **The scene is drawn only when a picture is due.** `frameloop="never"` hands the loop to the
  `Driver` in `Stage.js`, which asks `drawGap` how long the scene may wait, steps the store
  and draws. Everything in `performance.md` hangs on this.
- **The loader** sits over the canvas while its shaders compile. The page and its links are
  already visible over the theme's background. The mark starts only after a WebGL 2 context
  is found. A failed renderer returns to the HTML view.
- **Devices.** A software renderer, narrow window or machine with four cores or fewer starts
  in `lite`. Reduced motion cuts the scene to each beat's midpoint and holds its clock and
  pointer lean. The page's reading position and progress still follow the scroll.

## What a world file is

`components/journey/world/world.js` is plain data, and names eight things (each empty where the world
has none, because the bundler wants every name there):

| Export | What it is | Made with |
|---|---|---|
| `TERRAIN` | Ground that is not flat: `{ geometry, heightAt }`, or `null` | `createTerrain({ height(x, z), paint(x, z, y, steep) })` |
| `BUILT` | Everything fixed, as one geometry | `createBuilder()`: box, cylinder, cone, ball, lathe, extrude, tube, slab, roof, wall, group, and `add` for any three.js geometry. Any part may take `glow` (light of its own) and `paint` (colour point by point) |
| `SCATTER` | Small things set down many times: `[{ geometry, spots }]` | A builder for the thing, a list of `{ at, turn, scale, tint }`; `turn` is radians about the vertical, or `[x, y, z]` to tilt. Each is drawn darker toward its foot; `afloat: true` on the entry for what stands on nothing |
| `WATER` | Level sheets that move and give back the sky: `[{ at, size, color, waves }]` | `waves` 0 for a still pond, 1 a harbour, 2 open sea. The waves are only in the light, so the sheet stays flat and nothing pokes through it |
| `AIR` | What drifts in the air: `[{ kind, ...changes }]` | `world/Air.js`: dust, snow, rain, leaves, fireflies, embers, bubbles, each one draw call of points moved on the GPU, in a box that goes with the camera (or a `band` of heights, or held `at` one place). Change `count`, `color`, `size`, `fall`, `drift`, `glow`, `night`, `maxPx`. A set held `at` a place may be a whirl (`swirl`: turns a second, with `funnel` for how narrow its foot is), and any set may be `shy` of the pointer: it parts round it and scatters from a click (`world-design.md`, "What answers the hand") |
| `BEAMS` (optional) | Light seen in the air: `[{ from, to, width }]` round, `[{ from, to, size, grow }]` square, `[{ through, size, length, turn, roof }]` the sun through an opening | `world/beam.js` and `world/Beams.js`: one draw call for all of them, added to the picture (laid over softly in the lighter one); `color`, `strength`, `when` ("night", "day", "always"), `fade`. Sunlight follows the sun |
| `LAMPS` | Lights of the world's own: `[{ at, color, power, reach }]` | Keep to a handful: each is worked out for every lit pixel |
| `ASSETS` | What is loaded from files: the owner's models, photographs and logo. `[{ model, at, turn, height, up, shadow }]`, `[{ image, at, turn, width, glow, px }]` or words drawn in the site's own fonts, `[{ text, at, turn, width, color, font, glow }]` | `world/Assets.js`, which waits under the loader for each file, compiles it before showing it and leaves out one that fails. Make them small first (`owner-material.md`) |
| `SETTING` | How the world is lit and seen: sun, ambient, fog (and `evenFog`), the air lying low (`mist`, `mistTop`) and taking the sun's colour (`sunHaze`), the shade where things meet (`shade`, `shadeBox`) and the sky on their edges (`rim`), shadow range, the sun's distance, shadow bias, the near plane, the `floor` shadows fall on, and the sun's height where it is the world's (`sunY`) | See the top of `world/Scene.js`; an interior sets nearly all of them |

It also exports the places its journeys name, and `EVERYTHING` (the moment by which all of it
stands). It uses three.js for geometry only, so the tests load it in Node.

A world's colours are its own (`PAINT` at the top of each example). The theme gives the page's
colours and the light; a world may take paints from the theme (`import { PAINT } from
"../theme.js"`) where it wants the brand's colours on things.

## What a theme is

`components/journey/theme.js` is the one place for the look: the accent and the page's ink and
paper, the journey's light (`daybreak(...)`, or stops written by hand), the shading style and
the fonts. `app/layout.js` writes each theme out as CSS variables (`--j-*`), and no stylesheet
names a colour of its own. While more than one theme is in the file a picker shows them
(`components/site/ThemePicker.js`), and `?theme=name` asks for one.

## Kits: one more kind of experience

The starter is a world and its rides. A **kit** adds one more kind of experience to a site as
files of its own, so a site carries only the kinds it uses and a world site is no heavier for
the rest.

```
kits/<name>/kit.json     what it is and how it joins the site
kits/<name>/files/       copied into the site as they lie: components/journey/..., public/...
kits/<name>/setup.cjs    optional: run once the files are in, with the options the command was given
```

`kit.json` names the modules that join the engine, each under `components/journey/`:

| Key | Drawn | Given |
|---|---|---|
| `scene` | Inside the scene, after the world and before the page's own `Scene` | `{ world, setting, look, fogDensity, lite }` |
| `backdrop` | Behind the page, beside the scene's canvas | `{ mode, journey }`: `mode` is "full", "lite" or "html" |
| `over` | Over the page | `{ mode, journey }` |

and `needs` (dependencies the site's `package.json` takes on) and `with` (kits it cannot work
without). A site remembers its kits in `journey.kits.json`, and the scripts write the two lists
the engine reads from that record: `components/journey/world/kits.js` (`SCENE_PARTS`) and
`components/journey/kits.js` (`BACKDROP_PARTS`, `OVER_PARTS`). Both are empty in a site with
none. Never edit them by hand: `scripts/add-kit.cjs <site> <kit>` adds a kit to a site that
exists, and `new-site.cjs` adds the ones its example names.

A kit can come from outside the skill. `scripts/add-kit.cjs <site> <path to a kit folder>`
copies it in: its files into the site, and its `kit.json` (and `setup.cjs`) into the site's
`journey-kits/<folder name>/`, so later runs still know it by name. A site kit with the name of
one of the skill's is passed over.

Three seams in the engine are what let a kit stay out of its files:

- **A kit's things are listed in the world file under a name of the kit's own** (`PRODUCTS`,
  `MOVING`, `PLACES`). The scene hands the world to each part through a copy, so a name the
  world file does not export is simply undefined: only the eight names are required.
- **A thing that moves with the ride has a pose track.** A journey's
  `poses: { id: [[t, pose], ...] }` says where each thing stands at each moment
  (`world/pose.js`: `poseTrack`, `applyPose`, `checkTrack`). A journey with `poses` has its
  shadows redrawn whenever the ride moves, and only then. A part that moves for another reason
  (a visitor's drag, the clock) asks for a picture with `stirScene()` and for new shadows with
  `stirShadows()` (`store.js`), and must stop asking once it is still, so the scene can rest.
- **The visitor's hand is one thing, kept once.** `world/hand.js` holds where the pointer's
  line of sight runs through the world (eased, so nothing snaps to it), how lately a mouse
  moved, and the last click; the scene moves it once a frame (`moveHand`). A shader that
  should answer it takes `handUniforms()` and `HAND_GLSL`'s `handPush(place, shy, vary)`, as
  the air and a product's cut-outs do, and costs a few lines of vertex shader and no pass. A
  touch has no hover, so it is given the tap alone; reduced motion is given neither.
- **A thing that should settle uses the one spring.** `spring.js` (`springStep(state, target,
  delta, stiffness, damping)`, `atRest`) steps in fixed slices, so it comes to rest the same
  way at any frame rate, and says when it has, so its owner can stop asking for pictures. A
  pose track's `"spring"` ease is the same look for a move the scroll plays.
- **A journey with `film` is not the 3D stage's to draw.** The shell does not mount the stage
  until a page needs it, the driver rests, and the film's own stage steps the ride
  (`stepRide`) and says when its first frame is up. A site of films alone never fetches
  three.js.

Which kit does what, and when each is the right choice, is in the guide for its kind:
`references/products.md`, `films.md`, `moving-parts.md`, `effects.md`, `places.md`,
`devices.md`.

## What makes it a website and not a demo

The copy is real HTML in sections, the canvas is `aria-hidden`, and each `page.js` carries its
metadata. Keep a sitemap, `robots`, structured data and `llms.txt` in step with the pages.
Internal links are ordinary links. Reduced motion is honoured. This is what lets a search
engine, an AI assistant and a screen reader all read the same site the visitor rides through.

## Adding a page

Three files, described in full in the journey API (`components/journey/journeys/README.md` in a
site; `starter/components/journey/journeys/README.md` here): a journey, a route that holds the copy,
and the page with its metadata. In a new site `journeys/about.js`, `routes/AboutRoute.js` and
`app/(journey)/about/page.js` are the smallest complete page: copy those three.

## Tests worth keeping

`journey.test.mjs` runs under `node --test` with no browser, and comes with every new site:

- every journey is well formed (keys in order of time, every named beat exists, notes inside
  the timeline and pinned to real places, the camera above the ground);
- the camera holds its view through each stop;
- the world is whole (no lost points, colours present, scatter set down in real places);
- every theme can be read (contrast of ink on the accent, copy on panels and on the page);
- the pacing rules, which are pure functions for this reason;
- and the site's own guards: words that must not appear, claims the copy must not make.

## Gotchas that each cost hours

- **The canvas stands behind the page** (`z-index: -1` in `journey.css`). Unless the shell is a
  stacking context of its own, the body's background is painted over it: the build passes, no
  error is logged, the copy and the notes show, and the scene is blank. `globals.css` sets
  `isolation: isolate` on `.journey-root` for this. Look at a picture before trusting a clean log.
- **Every world exports all eight names.** The scene imports the world as a whole, and the
  bundler refuses a name that is not there. A kit's own name (`PRODUCTS`, `MOVING`) is read
  through a copy of the world instead, so it may be left out.
- **File names differ by more than case.** Windows does not tell `world/Book.js` from
  `world/book.js`: writing one silently replaced the other in a test build. Name a component
  and the module it draws differently (`BookScene.js`, `book.js`).
- **A material that grows things in** (`createMaterial(style, { reveal: true })`) must only be
  given geometry from the builder. Terrain and scatter have no birth to read, and would be
  scaled to nothing at the top of the page.
- **Shadows indoors need the sun brought near** (`SETTING.sunAt`). Shadow bias is a share of
  the light's whole depth range: at a landscape's range it is a metre, and nothing in a room
  casts a shadow that touches it.
- **A planet, or any huge round thing, is built as the part that shows.** A whole ball fine
  enough for a smooth horizon is a quarter of a million points; a cap of a sphere
  (`SphereGeometry` with a `thetaLength`) gives the same edge for a fraction of them.
- **A shadow can reach too far.** The sun's shadow box runs `SETTING.sunAt` either side of what
  the camera looks at; set far out, a station's shadow lands on a planet below it. Bring the
  sun in to the size of what should cast.
- **Keep stops clear of things.** A lantern a metre from the lens fills the view. Place the
  camera's stops, then keep scatter and furniture off them.
- **R3F copies a material's uniform holders** when they are passed as props. Share a uniform by
  setting it in `onBeforeCompile`, or reach it through the mesh's own material.
- **A page that waits on a frame must be checked with frames held back.** A loader once never
  cleared when a site was opened in a background tab, where timers run and frames do not.
- **A resting camera's matrix never settles to the last digit.** Ask "is the scene still" with a
  tolerance (1e-6), not equality.
- **Give a page's scene all its materials from the start**, invisible until ready. A material
  that appears later is compiled when first drawn, and the page waits for it.
- **Hot edits to a tab that is asleep** can leave the dev server's scene frozen until a reload.
  Judge resume faults on a production build.
