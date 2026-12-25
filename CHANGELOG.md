# Changelog

## Not in a release

- **Claude's plugin directory gets an edition of its own**, in text alone (`directory/edition/`, with
  versions of its own): guides for plain three.js, with the code of a site standing in them. The directory
  takes code files only from an organization it has verified, and the branch `claude-directory` held the
  full skill until now. The full skill, and every way of installing it, is as it was.

## 2.0.2

- **Every tool the skill fetches comes at one version**, the one it was tried with: `playwright-core`
  1.65.2, `@gltf-transform/cli` 4.5.1 and, for depth maps, `@huggingface/transformers` 4.3.2 with `sharp`
  0.35.6. Until now each came at whatever was newest that day.
- The depth tools are put in without running any script of theirs. On Linux one of those fetched a graphics
  card's library that the tool never uses.
- The guide links to the `impeccable` design skill where it gave a command that installs it, so an agent
  does not take a second skill on by itself.
- A branch, `claude-directory`, holds the plugin alone, for Anthropic's plugin directory. It is made
  from each release (`directory/`). Every way of installing the skill is as it was.
- Nothing is drawn differently.

## 2.0.1

- **Three pages have their title.** The second pages of `cycle`, `letterpress` and `factory` set their
  heading in lines, and the title for the browser's tab and for a shared link could not read one set
  that way: it came out empty. A title now reads a heading however it is set, and a page without one
  does not build.
- `factory`'s headings had no space between their lines in the page's text, so a search engine read
  "Pressedto shape". They have one now. Nothing is drawn differently.

## 2.0.0

Pictures that look photographed. Everything a site is drawn with was made again: what things are made
of, how light reaches them, and how the picture is taken. Fifteen new examples show it, and every
earlier example has been rebuilt on it.

- **What things are made of** (`references/materials-and-light.md`). Any part takes `is`: wood, brick,
  brushed brass, marble, velvet, wet asphalt, forty-one in all, each with its own grain, bumps and shine.
  They are drawn once on the visitor's graphics card as the page loads. Nothing is downloaded.
- **Shapes that look made.** `edge` rounds the edges a real thing never has sharp. `b.skin` makes a hull,
  a petal, a sleeve from rows of points. `write` engraves words into a dial, or saws them from a
  block, in capitals and small letters. Trees, grass, ferns, reeds and flowers grow from numbers and sway in
  the wind.
- **Light that has come off something.** A red awning colours the paving under it, a white wall lights
  the ceiling, a lit sign falls on the wet street. Lamps are stopped by what stands in their way. What is
  polished gives back the room it is in. It is worked out on the graphics card from the world itself,
  a little a picture, and only when the light has changed.
- **`PANELS`, `MIRROR`, `GLASS`, clouds.** Softboxes stood round a product, as a photographer would.
  One level surface that gives back what stands over it: black glass, wet tarmac, a lake. Glass that
  bends what is behind it. Heaped clouds with a lit side.
- **The picture is taken, not just drawn.** It is worked out brighter than a screen can show, then
  exposed, graded and finished: light spills round what is bright, small corners deepen, the sun shows
  in the air. Each world sets its own (`SETTING.picture`). Any journey can pull focus (`lens`), which
  was the `effects` kit's before.
- **A phone gets it too.** The lighter picture is now drawn the same way, with the sun's shadows and the
  bloom, at a phone's own share of the work. Only a browser with no graphics card has the plain picture.
- **A page of its own for each site.** `app/fonts.js` loads a site's typefaces and `app/site.css` sets
  how its words stand on the scene. The starter's cards behind the words are gone: type goes straight
  on the picture, which is shaded behind it only as far as it must be. Titles break into even lines and no
  paragraph ends on a word by itself. A notice of your own can stand over the header (`--bar-top`).
- **A button and a mark out of the scene**: a ticket at the cinema, a slate at the florist's, a trail sign in
  the valley; a wren for the tea, half a lemon for the can, an iris for the lens. The mark is in the header, on
  the screen while a scene loads and in the browser's tab. A theme may give the button its own colours
  (`button`) and name more for the page (`page`).
- **Words and picture take turns.** The words of each beat come up as the camera comes to rest there and are
  gone before it leaves, so while it moves the picture is all there is. The times are read off the camera's
  own stops; `words` in a journey sets others. Behind them the picture itself is darkened a little, as a
  graduated filter on a lens does it, no further than they reach, and it clears as they go. On a phone the
  words now stand at the foot exactly while the camera rests: page and camera had been a third of a beat
  apart.
- **Notes keep out of the way.** A note pinned to something in the scene is written only where no line of
  the page and no chapter's name lies. It turns to its other side when that is taken, and waits when neither
  is free. The line under it is drawn as long as its words, in whatever type the site has. A screen reader is
  told a beat's notes after its words.
- **Every window has a page of its own.** Upright tablets and tall windows have the phone's page with
  larger type. A phone held sideways has the wide page, set small. A window squarer than a laptop's, a tablet
  on its side, gets a wider lens, so what a stop was composed with still stands in it. All thirty-seven
  examples were looked at at 390 by 664 (a phone with its browser's bars showing), 390 by 844, 750 by 342,
  820 by 1180, 1040 by 820, 1180 by 820 and up, to 2560 by 1080.
- **A page ends well.** The footer comes in under the last words, and on a phone they stand still while it
  does. Its shade lies on the scene, behind them. Its links, and the header's, have more to touch than they
  show.
- **The camera comes to rest.** It slows into each stop and stands still there, however the wheel was
  turned.
- **The ride does not stop to build.** Every shader the scene will use is built in the background before
  its first picture, those a design draws with beside it too (`world/once.js`), and two pictures are
  rehearsed unseen. The shades behind the words are painted once behind the loader.
- **Woods that stay quick.** Trees, grass and leaves are drawn with fewer blades the farther off they
  stand, and shadows are drawn again only when something that casts one has moved.
- **Reduced motion** cuts from beat to beat with its words standing still, and nothing moves between.
- **Colours hold in strong light.** Orange goes to white through gold and yellow stays yellow, where
  they used to turn salmon and peach.
- **Hours of the day** (`HOURS`, `hours()` in `theme.js`): morning, noon, afternoon, dusk, night and
  overcast, each tuned by eye, in place of `daybreak()`, which tinted the sky with the brand's colours. A
  site made from an example has the one look it was lit for. A plain new site keeps five placeholder themes
  of the fourteen, and the picker to compare them.
- **Without 3D** a page is a page still. Its opening view stands at full strength where the scene would, and
  the words of each beat take turns over it, or under it on a phone. Boxes, phones and laptops are drawn with
  their edges and sides, and the can stands in a photograph of its own set that changes with the flavour. The
  words can be read from the first paint, before any script has run, and none of them asks for what only a
  scene can do (`with-scene`).
- **A wrong address has a page of the site's own**, in place of the framework's white sheet: the picture the
  second page opens on, a few words in the site's voice and a way back (`LOST_COPY` in `routes/copy.js`). It
  never starts the scene. `StillPage.js` makes any other page of the kind, a notice or a thank-you.
- **Fifteen new examples.** Products: `aperture`, `forge`, `scent`. Shops: `cycle`, `records`, `bouquet`.
  Fashion: `silk`, `facet`, `atelier`. Design: `pavilion`, `fold`, `letterpress`. Software: `vault`,
  `silicon`, `panes`.
- **All twenty-two earlier examples rebuilt**, each with its own type, layout, light and set.
- **The gallery** is one full window of the sites themselves, then all of them by what they are for.
  The playground's stage is the engine's own.
- **The `product` kit's cans have a real end**: groove, tear line, rivet and tab. Bare metal, ice and glass
  give back the painted set they stand in, in the colour of the flavour on show. A set takes pictures
  with relief for what is too fine to build, cut fruit and leaves.
- **Mended.** The `product` and `particles` kits can stand in one site: both had a `world/shapes.js`, and the
  second took the first's place. A world with no sun no longer works out its shadows. A page picture stays
  with its words. `bake-ride.cjs` counts its frames on one line. On a site under a sub-path, a change of page
  with the `effects` kit's cover went to an address that was not there. A film was drawn too tall while a
  phone's bars slid away, and on a phone the frame it rests on is now a sharp one. A link to a chapter lands
  where its words are up, clicked on the page or opened from elsewhere, and a phone turned on its side keeps
  its place on the page and the words that were up. A product that turned by the clock on one page went on
  turning on the next, which had not asked for it. A finger drawn sideways turns a product on a phone: the
  browser took the stroke for a scroll and called it off. A machine that has gone over to a softer picture keeps it
  from page to page. Where the browser takes the graphics card away for a moment, the scene starts again.
- **The scripts say when they are misread.** `new-site.cjs` and `add-kit.cjs` refuse an option that nothing
  takes, before anything is written, and take `--name=value` too. A label and a form may be given on two
  occasions. `add-kit.cjs --force` puts a kit's own files back. A new site describes itself to search engines
  in its example's words, not the starter's.
- **The checks know the new engine.** `perf.cjs`, `finalcheck.cjs` and the pacing scripts count the pictures it
  lays on the page. `devices.cjs` tries a film's pages too, and says when a page is wider than its window.
  `accesscheck.cjs` takes the graphics card away for a moment and looks that the scene comes back.
- **Style sheets come in through one door.** A kit names its sheets in `kit.json` (`css`) and no component
  asks for one, so a built site has them in the order it was developed with. A test names two pages that
  disagree.
- **The `effects` kit's lens is the engine's now**, so any site can pull focus with `lens` in a journey and
  carries no kit for it.
- **For sites made with 1.x.** Nothing changes until you choose to. To move one over, start a new site
  from the example nearest it, carry across `world.js`, the journeys, the copy and the theme, and look at
  the light again: ambient light that used to fill a room evenly now comes from somewhere.

## 1.1.0

Photographs in depth, clouds that take shapes, and kits a site writes for itself.

- **Photographs in depth** (the `depth` kit, `references/depth.md`). A photograph and its depth
  map are stood in the world as what the camera saw: every pixel put out along its own line of
  sight. From where it was taken it is exactly the photograph; from anywhere near, it has true
  parallax. A journey raises it from a flat print into its depth, pulls focus from the near to
  the far as a lens does, takes it apart into its layers, and dissolves one photograph into the
  next as the camera pushes in. It turns a little toward the pointer. Where a near edge stands
  against the far, a layer fades onto the one behind it, filled in where it was hidden.
- **Depth maps on your own machine.** `depth-map.cjs` guesses a photograph's depth with Depth
  Anything V2 on the processor: no graphics card, no account, no key, nothing uploaded. Its
  tools are installed once per machine, outside any site, and the model (99 MB, Apache-2.0) is
  fetched only when you pass `--yes`. `depth-layers.cjs` cuts a photograph into layers where
  its depth falls into bands, and fills in what each nearer layer hid, from round the hole or
  from a clean plate.
- **Clouds that take shapes** (the `particles` kit, `references/particles.md`). Tens of
  thousands of points that are a word in the page's own font, a logo, a photograph made of its
  own dust, a model's surface, or a form from numbers (sphere, galaxy, torus, ring, helix,
  wave, cube, grid), one after another with the scroll. Each change crosses the cloud as a wave
  and the points swing off the straight line on their way. Every shape is made once, as the
  page loads; where each point is, is worked out on the graphics card, and nothing moves while
  the page is still. Three looks: lit beads, light of their own, and dust. The points part round
  the pointer. A machine that cannot keep up draws every other point, so the shape stays whole.
- **Two new examples.** `vista`: four photographs in depth, with focus pulls and dissolves,
  and a paper theatre of the first on the second page. `swarm`: one cloud of 48,000 beads in
  the dark, a word that becomes a galaxy, a helix, a photograph and a globe. The photographs in
  both are generated stand-ins and say so.
- **Kits a site writes for itself.** `add-kit.cjs <site> <folder>` adds a kit from any folder
  with a `kit.json`, and keeps it in the site's `journey-kits/`, so the next site can take it
  too. `add-kit.cjs <site>` lists the site's own kits beside the skill's.
- A world may now be photographs or a cloud alone, with no ground and nothing built.

## 1.0.0

Four kinds of site where there was one: a world built in code, a product on a stage, a film
played by the scroll, and a real place scanned on a phone. A site carries only the kinds it uses.

- **Kits.** A kind of experience is a kit: files of its own, added by `new-site.cjs` with the
  example that needs it or later by `add-kit.cjs`. The starter stays a world and its rides. A
  site with no kits is the site 0.4 made.
- **Products** (`--kind product --form can --label art.png`). A can, a bottle, a jar, a tube,
  a pouch, a card, a box, a phone, a tablet or a laptop, built from its real measures with the
  owner's flat print artwork laid on it, so the lettering is theirs. It turns, changes
  flavour with the page's accent, peels its label flat, opens and comes apart as the page
  scrolls. Cut-outs of what goes with it move round it in one draw call. With no WebGL the
  product is still drawn, turning, on a flat canvas. No 3D model is needed or wanted.
- **A product page that looks like a product shoot.** A box is a real folding carton: card
  with a thickness, tuck and dust flaps that open, an inner bag, a sheet that unfolds to its
  net. A can opens: the tab lifts and is pressed flat, the mouth is open under it. Foil,
  embossing and spot varnish come from masks of the owner's own artwork (`finish.cjs`). The set
  is a painted studio sweep with its own clouding, a shadow or a play of light cast across it,
  and shade where things stand; props take the same finishes as the product. The other
  flavours stand out of focus behind the one on show and change places with it (`beside`), the
  visitor picks with real buttons (`<Variants>`), and the page's colours follow. Soft copies of
  the cut-outs drift at mid distance and far off, and the view shifts a little with the
  pointer, so there is depth to look into. `?render=full` and `?render=lite` hold either
  picture, to look at one on a machine that would be given the other.
- **The owner's pictures, made ready.** `label-check.cjs` says whether artwork is the shape
  and sharpness its pack needs before it is used; `cutout.cjs` and `sprites.cjs` cut
  photographs out and pack them; `profile.cjs` reads a pack's outline from one photograph;
  `finish.cjs` makes the maps for foil and embossing. None needs a model or a service.
- **Films** (`--kind film`). Frames from a video, a render or a ride of this skill baked
  into stills, played by the scroll on a flat canvas. A page of films fetches no three.js at
  all. `film-frames.cjs` makes the frames, a half-size set, a set cut for a phone held
  upright, and the posters, and says what each weighs. It finds black bars and cuts them off
  (`--crop auto`), keeps a moving subject in the phone's cut (`--focus` with keys), lays a
  wide film across the top of a phone with the copy below it (`--fit top`), says whether the
  phone's set will look sharp, and writes a contact sheet to look at. `bake-ride.cjs` turns
  any ride into stills and a video.
- **Section stops** (`stops: true` in a journey). One turn of the wheel, key or swipe takes
  the page to the next beat. Keys, links, Tab, the scrollbar and the footer work as before, and
  under reduced motion the page scrolls freely. `shoot.cjs --stops` takes a picture of each
  rest.
- **Captured places** (`--kind place`). A room or a garden scanned on a phone as a gaussian
  splat, set down in the world and ridden on the same rails as anything built, with built
  things beside it. `place-check.cjs` reads a scan before it is used: how heavy, which way is
  up, how big, and the line that places it. The guide covers capturing, cleaning, privacy and
  what a scan cannot do.
- **Parts that move with the ride** (the `moving` kit). Lids on hinges, drawers, hands and
  gear trains that turn at the speeds their teeth give, layers that come apart on one number,
  each with a finish of its own. A journey says what each does as `poses`.
- **Words in the world.** `ASSETS` takes `text`: lettering drawn in the site's own fonts on
  anything built, and on a moving part.
- **Effects** (the `effects` kit). The page's own pictures drawn by the scene so they ripple
  under the pointer; a lens that pulls focus between stops; a change of page that is a move of
  the camera, a wipe, an iris, a rift or a field of dots. Each is off until a page asks for it.
- **A visit that opens with a move of its own** (`arrive`, the effects kit). The first page
  waits under a sheet of the theme's night, the site's mark on it, until the scene has drawn;
  then the night opens in a circle from the mark, or the scene shows in a small window that
  grows, or the site's name stands across the screen with the scene through its letters, or the
  night goes off into dots, or tears in two. The hero's lines come up one after another.
  `?arrive=dots` tries another on a page that has one. `inset` draws the scene in from the
  screen's edges as the page goes on: the hero that shrinks into a frame. No sheet for reduced
  motion or where no script runs.
- **Richer shading, in every world.** A world is worked out once, as it loads, into a small
  block of cells that every built pixel reads: the foot of a wall, the ground under a table,
  the corner of a room and the gap between two crates are darker, as they are. It takes no
  further pass, so a phone that draws no shadows has it too, and there it stands in for
  them. Scattered things (a tree, a boat, a chair) are darker toward their own foot.
  `SETTING.shade` says how deep. A machine that cannot keep up lets it go by itself, and a
  browser with no graphics card is never given it.
- **A scene that answers the hand.** Air parts round the pointer and scatters from a click,
  then drifts back (`shy` on an `AIR` set), and air held at a place can be a whirl (`swirl`):
  the network's motes turn round its core, the reef's bubbles climb in a column from the
  wreck. A product leans to the mouse (`tilt`), rocks on its foot when it is clicked
  (`knock`), turns over to its next face (the `flip` pose) and shows a second picture under
  its label through a lens (`under`): the phone shows what is behind its screen. Its cut-outs
  keep clear of the hand and can whirl up out of it (`move: "whirl"`), as the carton's leaves
  do. In the page, a picture can have a second one under it (`<Picture under>`: the gallery's
  paintings have their pencil drawings), a card leans (`<Tilt>`) and a block opens through a
  shape (`<Reveal>`). A pose can land on a spring (`"spring"`). A phone is given the tap, and
  reduced motion none of it. `world-design.md`, "What answers the hand", says when each earns
  its place.
- **Light seen in the air** (`BEAMS`). The cone under a street lamp, a projector's throw, a
  desk lamp's pool, the sun through a window, a skylight or the surface of the sea. Three
  shapes in one draw call; sunlight follows the sun through the hour and every palette.
- **Air that lies low.** The fog is thicker along the ground than above it and takes the
  sun's colour toward the sun. At `SETTING.mist` 3 and more it lies in banks that drift: the
  valley, the temple and the harbour have a morning's mist.
- **A still where WebGL cannot run** (`poster`). A journey names a picture of its opening view
  (`shoot.cjs --poster`); the plain page shows it dimly behind the copy.
- **Proof off this desk.** `devices.cjs` runs a site in Chrome, Firefox and WebKit at desktop
  and phone sizes. `lan.cjs` gives the address a real phone opens, and the `devices` kit
  shows a report on the phone's own screen. The stage now falls back to the plain page when the
  graphics context is lost and does not come back.
- **What a test build from a scan of a shop found.**
  - `new-site.cjs --kind place --scan room.ply --room 6.4x4.2` builds a bare room from the
    owner's own scan: sized from the room's two measures, cropped and cut as asked, written
    as a small file, with four stops inside it and words that say what to replace. The
    original scan is copied out of the site's history and never changed.
  - `place-check.cjs` points at what to take out before a scan is shown: a person standing in
    it, and loose clouds of splats in the air. `--walls` draws the four walls from inside and
    a slice from above, with the cuts marked, so a cut is checked before it is made.
  - What was cropped or cut out stays out: a test reads the file the site ships and fails on
    any splat outside the crop or inside a cut.
  - Under reduced motion a scan no longer vanishes for a moment after each change of stop:
    the page keeps the last picture until the new view is sorted. `accesscheck.cjs` waits for
    that before it compares pictures.
  - `?splats=all` lifts the cap a processor-drawn picture is held to, for a still that shows
    the scan as a graphics card draws it.
- **three.js 0.187**, React Three Fiber 9.8, Next.js 16.5 and React 19.3. The examples draw
  the same within a level or two in 255.
- **Seven more examples**: `can`, `carton` and `device` (products), `film`, `courtyard`
  (a place), `watch` (moving parts) and `gallery` (effects). The three products are the pages
  of made-up brands, not demonstrations: Sollund, a sparkling water in three flavours;
  Wrenfold, a tea in a foiled carton; Neap, a tide app on a phone, a tablet and a laptop.
  `npx 3d-world-building worlds` lists them by kind.
- **Four of the first examples, finished.** The street stood as a strip of plain houses in the
  air: it is now part of a town, with roofs, chimneys and lit windows behind it, shop windows
  with glazing bars and what they sell standing in them, name boards, a shop or two shut for
  the night, parked cars, trees wound with lights, two crossings and a clock tower over the
  door at its end. The planet under the station has soft coasts, shallows, cloud and a lit rim
  of air along its horizon, in place of colours that stepped from one triangle to the next.
  The harbour's quay has what a working quay has: crane rails, lamps, a life ring, fish boxes,
  rope, nets hung to dry, ladders down the wall, and doors on its warehouses. Long grass and
  meadow flowers grow beside the valley's path.
- **The interview asks the kind first**, from what the owner can hand over: print artwork
  makes a product page, footage a film, a scan a place, an idea a world.
- **A playground in the live demo.** Drop your own label on a can, a bottle, a box or a
  phone, turn it in studio light, and copy the command that makes the site. It says whether the
  picture is the right shape. Nothing is uploaded.
- **What a test build of a film site found.**
  - The first beat of a page is its opening screen whatever its key (it had to be called
    `hero` or `intro`).
  - The checking scripts find a site's pages themselves; the hand-kept route list is gone.
  - `NEVER` in `data/site.js` lists what the owner ruled out, and a test fails if any of it
    appears in the site's words.
  - A site served under a sub-path (`basePath`) finds its own pictures, frames, labels and
    scans: `asset()`.
  - A journeys file whose name starts with `_` is shared by pages and is not a page.
  - `finalcheck.cjs` says whether a film page fetched three.js; `shoot.cjs --query` adds a
    query string (`theme=chalk`).
  - The guides gained: a form as the next step (a real route, an honest failure, a privacy
    notice), the brand's fonts with `next/font` worked through, and light cards in a bright
    room.
- **What a test build of a drinks site found.**
  - Each flavour's label is laid by its own shape. A second flavour whose artwork was made for
    another pack used to be stretched round the can like the first; now it goes on as a front
    label, and `--label a.png,b.png,c.png` takes every flavour at once and reports on each.
  - With no WebGL, the flat picture of the product no longer loses its label when a pose tips
    it (`turn: [x, y, z]`), draws a box's flat sheet at its true height, and draws every product
    on a page at one scale.
  - `label-check.cjs` no longer says a label goes all the way round and has no seam in one
    breath, and its preview lays the picture as the site will, never stretched.
  - A product can say which part of its print faces the visitor (`front: 0.31`), for a label
    whose seam is at its edges and whose name is not in the middle.
  - A product's cards follow the palette: dark sheets on a dark one.
  - Cut-outs can rise out of an opened pack (`rise`), and a product can turn slowly while the
    page rests (`spin`).
  - A product whose page opens on its second or third flavour wears that one from the first
    picture. It used to show the first of the list until the page was scrolled.
  - A test fails when a theme names a font the site never loads: a brand's face named in a
    stack and not wired with `next/font` used to fall back silently on every visitor's screen.
  - `rig.js` gained `stop` and `phoneStop`, the two camera helpers every example carried a copy
    of: a stop the visitor reads at, and that stop framed for a phone with the copy docked below.
  - The owner's files are opened and read before anything is built on them: a logo whose
    lettering spelt a different name from its label was found only once it was in the header.
    The guide says what to do when a file is plainly wrong and the owner cannot be asked.
  - The palette picker no longer covers the footer's links at the foot of a page on a phone.
  - The guides gained: poses ride the same paced clock as the camera (a beat where only the
    product moves needs a camera move of its own), page rules that hold when a page is renamed,
    light cards kept off a dark palette, what the `NEVER` test does not read, and what to report
    when Firefox or WebKit cannot be installed.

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
