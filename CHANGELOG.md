# Changelog

## 0.4.1

What a test build from the published 0.4.0 found, with an owner's idea, brand, logo, photographs
and a 22 MB model handed over at once.

- **Models come out far smaller.** `weld` joins in the model steps of `owner-material.md`
  before `meshopt`. The test model went to 871 KB instead of 4.9 MB, its look unchanged.
- **Colours typed as sRGB are fixed exactly.** The guide now says what the conversion is (sRGB
  to linear, red, green and blue of `baseColorFactor` and `emissiveFactor`, never alpha) and
  gives a short script for it, by material name or for all.
- **Logos:** where to get a font file that outlining code can read (a static TTF or OTF, not
  WOFF2 or a variable font), what to do when real lettering overruns the SVG's canvas, and the
  site icon for a wide lockup (the symbol alone, with the owner's OK).
- **A test that holds the logo byte for byte** needs a `.gitattributes` line, or a Windows
  checkout rewrites the SVG's line endings. The guide says so.
- **`accesscheck.cjs`** follows the first link to another page, from the hero or else the
  header. A hero whose first link is an anchor on the same page (a booking form further down)
  no longer fails the check.
- **Stopping a server on Windows:** the scripts' README says how to start `next` so that it
  can be stopped, and how to stop it by its port.
- **npm:** keywords and description name Grok Build (formerly Cursor), OpenCode and three.js
  as people search for them; the README gives the npm install line at the top. Releases are
  now staged on npm by a GitHub workflow from the version's tag, with no stored token, and go
  live once a maintainer approves them on npmjs.com.

## 0.4.0

The owner's own material: their idea of the world, their brand, the site they have now, their
photographs and their 3D models.

- **Models, photographs and logos in the world.** A world lists them as `ASSETS`. Each model is
  stood upright, scaled to a height in metres and set on its spot. The stage waits for every
  file under the loader and compiles it before it is shown. A file that fails is left out and
  the page carries on. A file shown several times is fetched once.
- **Brand colours stay exact.** Where neither ink nor paper reads on a brand's accent, only the
  button's fill (and a link on a dark panel) is taken lighter or darker until it reads. The
  tests check the button and links instead of failing the brand's colour.
- **A body font of its own** (`fonts.body`), so a brand's heading and text faces both fit.
- **A new guide, `references/owner-material.md`.** It covers taking stock of what was handed
  over, building the owner's idea rather than another, brand colours, fonts and logos, and
  reading the current site. For photographs and models: inspect them, make them small with
  commands that keep their look, and place them. The interview asks for models and storyboards,
  and the brief lists everything handed over.
- **`JOURNEY_CPU=1`** has the capture scripts draw on the processor, so frames can be looked at
  where the graphics card is busy or absent.
- **A page's own moving parts cost less.** A journey whose `Scene` moves only with the ride
  says `sceneMoves: "ride"`, and its shadows are no longer redrawn on every frame at rest. The
  journeys guide has a worked hinged part.
- **Fixes:**
  - `stand` frames a thing at its foot's real height, not the ground under it.
  - The model compression command in `performance.md` changed how models looked; it is
    replaced.
  - `copy-motion.md` warns that a root margin without units throws, which left every copy
    panel of a test build empty on phones.

## 0.3.3

Tidying after 0.3.2.

- **`npx 3d-world-building worlds` lines up again.** The column is as wide as the longest name,
  so `glasshouse` no longer pushes its description out of line.
- **The scaffolder's list of files to edit next lines up too.** It was set for the skill's
  internal folder names, which are shorter than the public ones.
- **The guides use plain quotes throughout**, as they did before 0.3.2.

## 0.3.2

- Three new worlds bring the catalogue to thirteen. Walk through a botanical glasshouse,
  follow an alpine railway across a stone viaduct, or step inside an Art Deco picture palace.
  Each has two rides, portrait camera positions and its own palette. The new palettes are
  Fern, Alpenglow and Velvet.
- The page is readable during shader warm-up and on the first paint with JavaScript or WebGL
  unavailable. Software WebGL uses the light scene. Pressing Back while a second page is
  warming up restores the original scene.
- Reduced motion holds one composition per beat. Chapter links cut directly to the new view,
  pointer lean and ambient animation hold, and a change to the system preference takes effect live.
- The generated tests run on Node 20.9. Capture sheets use Sharp and missing frames fail the
  command. A browser check exercises fallback, navigation and reduced motion on desktop and phone.
- The handoff follows the primary action and checks the resulting page against the brief.
  Fresh examples use the world name in their home tab and the second ride's heading in its tab.
- For craft and mechanical close-ups, the skill asks Codex to check scale and contact against a
  reference and judge the rendered action on desktop and phone. `shoot.cjs --scene-only` captures
  that view with the page copy hidden.

## 0.3.1

Short screens.

- **Copy that fits a phone held sideways**, or any screen under 600px tall. The type steps down,
  the copy keeps to the room between the header and the palette picker, and a sheet that still
  does not fit scrolls within itself. The scroll cue is left out there, as on phones. Before, the
  network world's second page ran under the picker.
- **The palette picker keeps to one line** on short screens as well as narrow ones.
- **On a desktop the scroll cue stands above the picker** while palettes are on trial. The
  picker's two lines covered it in every world.

## 0.3.0

Ten worlds, a cleaner starter, and guards on the camera.

- **Four new example worlds**, each a different kind of place:
  - `reef`: under water, with coral by the hundred, a wreck and a lit diving bell, and no sky;
  - `factory`: a place of work, from the roof down a line of presses and robots to the dock;
  - `desk`: a small world built at ten times life, ending on a page that writes itself;
  - `network`: a structure in open space, with one message's route built as the page scrolls.
- **The starter carries no one site's look.** The page layer is plainer and says it is a
  placeholder. The loader is a plain cover, the notes are drawn as leaders, and dates are plain
  text. The primary button picks its text colour by contrast, so any accent can be used. Dead
  code and names from the project it grew out of are gone, and the scripts default to port 3000.
- **A test that the camera keeps clear of what is built**, on every rail, the phone's included.
  It found one of the examples flying through its own lighthouse between two stops; that ride
  now goes round it.
- **Engine options the new worlds asked for:**
  - air held `at` one place (sparks over a weld);
  - points in the air that fade before they blot the lens (`maxPx`);
  - scatter that tilts as well as turns;
  - walls that keep their `glow` and `paint`;
  - `sunSize: 0` for no sun at all;
  - and in a world's `SETTING`: its own sun height (`sunY`), even fog (`evenFog`) and a `floor`
    for worlds whose ground lies below 0.
- **Guides:**
  - a new one on copy motion, whose marks and tempo come from each world's own hand;
  - what each new kind of world taught (build small worlds large, cover a hall with its shadows,
    keep a hall's lamps lit by day);
  - how to make something travel along a curve as the page scrolls;
  - review notes on showing work.
- **The README** shows every world, every ride beat by beat, one world under four themes, and
  the site on a phone, all from real frames.
- **On npm** as `3d-world-building`: `npx 3d-world-building install` runs the skills installer,
  and `npx 3d-world-building new my-site --world reef` starts a site without an agent.

## 0.2.0

Worlds that move, and a faster engine.

- **Air** (`AIR` in a world file): dust, snow, rain, leaves, fireflies, embers and bubbles. Each
  set is one draw call of points moved on the GPU from the scene's clock, in a box that goes
  with the camera; fireflies come out as night falls; half are drawn on a machine that cannot
  keep up; all of it holds still for reduced motion.
- **Moving water** (`waves` on a sheet): ripples in the light, the sky of the hour given back
  toward the horizon, and a sea that calms with distance so it never shimmers into stripes.
- Every example world now has one or the other: seed over the valley, maple leaves on the
  temple path, dust in the cafe's window light, a lively harbour, rain on the night street.
- **Shadows are kept at rest.** The sun's shadow map is drawn again only when something it
  depends on changes. The same pixels, without drawing the whole world twice a picture.
- **A display held to thirty a second is no longer taken for a slow machine.** On an iPhone in
  Low Power Mode, or a browser saving energy, the scene used to lose its detail and then its
  sharpness for nothing.
- **A browser with no graphics card gets the light scene from the start**, and the light-scene
  decision is made before the canvas exists, so antialiasing really is off where it should be.
- The performance guide covers load scores (LCP, lab versus field), models and textures
  (meshopt, KTX2), bloom, and what was looked at and left (WebGPU, workers, drei's monitors).
- Companion skills: the skill names impeccable, and any other design skill, for the page layer
  over the world.
- A Codex card for the skill (`agents/openai.yaml`), a new icon, and a README with a banner, a
  real ride captured from the example worlds, and the six worlds as single frames.

## 0.1.0

The first version.

- The skill: interview, world ideas, world design, architecture, performance, measuring, review
  and shipping.
- A scaffolder and a starter app: the engine (one scene kept running across pages, paced to
  what is on screen), a builder for any shape, terrain from functions, instanced scatter,
  three shading styles, one theme file for every colour, the light and the fonts.
- Six example worlds, each of a different kind: `valley` (open country), `temple` (buildings and
  gardens), `cafe` (an interior), `harbour` (land meeting water), `street` (a place at night),
  `orbit` (no ground at all).
- Parts that give light of their own (`glow`) and parts coloured point by point (`paint`).
- Seven placeholder themes, among them one for night and one with a single hand-written look.
- Capture, check and measure scripts.
