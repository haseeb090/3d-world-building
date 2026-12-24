# Designing the world

The brief says what the site must carry. This file is about turning it into a place, and a set
of rides through that place. Nothing here assumes a kind of world: a valley, a temple, a coffee
shop, a factory floor, a coral reef and the inside of a watch are all made the same way. The
look of each site (its palette, its light, how things are shaded, how its notes are drawn) is
designed from that site's own brief and never taken from another.

## One world, many rides

Every page is a ride through the same world. The scene keeps running from page to page and cuts
to the next page's ride under the loader, so the world is never seen to jump. A visitor who has
seen the home page recognises where they are on every other page, which is what makes it feel
like a place and not a set of scenes.

A world may simply be there (a walk through a temple), or be made as the visitor goes (things
grow in as they are reached, `b.at(t)`). Choose by what the site is saying: a place that exists
is met; a thing being made is watched being made.

## Find the place in the subject

The world should come from the subject's own material, so that every section of copy has
somewhere in the scene that shows it. Take the world seeds from the brief and ask:

- **Does the owner already picture it?** Then that is the world. Build theirs, follow their
  storyboard, say what is hard and offer the nearest version that keeps the idea
  (`owner-material.md`). The questions below then fill it in rather than replace it.
- **Is there a real place?** A shop, a workshop, a landscape, a building, a route. Then the
  world is that place, simplified, and the ride is the way a visitor would really go through it.
- **If not, what does the subject make or move?** That is what the world is made of. A product
  that moves data needs a place where movement can be seen (a harbour, a sorting hall, a river
  system); a person's career needs a place with a path through it.
- **What is the direction of travel?** In at a door, up a hill, down a river, inward, through
  the seasons, from night to morning. One clear direction is most of the story.
- **Where does it end?** The end should be the visitor's own next step, as a place: a table
  laid for them, a door, a counter, a summit, an empty berth.
- **What does each chapter of copy look like there?** If one has no answer, the place is too
  thin, or the copy is.

`world-ideas.md` is a catalogue of worlds by kind, with what each suits and how it is built. Use
it to propose candidates; a world invented for the subject beats any of them.

Avoid a world that is only scenery. Things in the periphery should mean something for the
subject, or be the place's own nature (trees in a valley, cups in a cafe), not filler.

### A close-up that explains a process

Choose the moment a viewer could most easily mistake for something else. Use the owner's photo,
a maker's diagram or an observation of the actual object to identify the visible relationship.
Where do the parts touch? Which part passes behind, bears weight or changes shape? What nearby
edge gives the fine part its scale? A theatre curtain, for example, narrows at the tie and its
folds open out below. A row of red cylinders can have the right colour and still miss the cloth.

Block out just those parts in the real camera view. Keep a recognisable bit of the surrounding
object in frame. If a detail disappears on a phone, move the camera or change the light before
thickening it. Add the surrounding props once the close-up reads. Carry over starter geometry
only where it has a job in this scene.

## Kinds of world, and how each is built

The example worlds (`worlds/`) are one of each kind below. Start from the nearest. Each keeps its own
parts in files beside `world.js` (boats, flowers, a train), so a part can be read, and taken, alone.

| Kind | Example | Made of | What makes the picture |
|---|---|---|---|
| Open country | `valley` | A terrain (height and colour as functions), grown things strewn by the thousand, a cabin and a jetty built by hand, a river | A low sun ahead, shafts through the pines, low mist, a mirror at the height of the water |
| High country | `railway` | Ten kilometres of mountains from a few functions, cliffs, a stone viaduct on a curve, and one small red train that runs along the line | Scale: the train is tiny until it is beside you |
| Buildings and gardens | `temple` | A gate and a hall framed as a carpenter would, one stone lantern set down many times, cedars, a pond | The blue hour after rain: each lantern lights as you reach it and the wet path gives it back |
| Land meeting water | `harbour` | Rock, painted houses, a granite quay, boats, a lighthouse | The tide: the sea comes up the wall as the page is read, and lifts what floats |
| An interior | `cafe` | Floor, walls with openings, a counter, furniture; a machine, pastries and glass drawn with materials of their own | The sun through one big window, across marble and green tile |
| An interior full of growing things | `glasshouse` | Iron ribs and glass, two dozen kinds of plant, a bench, a round pond | Light through leaves, and mist for the sun to stand in |
| A street and a room in one | `cinema` | A front with its marquee, a lobby, a hall of seats | Hundreds of bulbs on wet paving, then the coves, then the curtain and the film |
| A place at night | `street` | Fronts, signs of bent glass tube, five lit shops with things in them | The lamps are the picture: shops light one after another, and the road mirrors them |
| A place of work | `factory` | A long hall with a saw-tooth roof, a line of welding robots that move and reach | Dark, then the sun through the roof, then the lamps bay by bay, then the arcs |
| No ground at all | `orbit` | A station built as the real ones are, over a planet drawn by its own shader | One hard sun: from day, over the edge into night, to sunrise through the wings |
| A structure in open space | `network` | A forest of glass fibre, a lantern of copper and brass at its fork | One light runs up the strands, just ahead of the visitor |
| Under water | `reef` | Coral by the garden, weed, fish that school, a wreck, a brass diving bell | Clear water with the sun overhead and its net moving on the sand |
| A small world | `desk` | A desk at ten times life: a lamp, a pen that writes the page's own words, rain on the window | One lamp, a shallow lens, and the evening out of focus behind |
| Rooms on one line | `gallery` | Three rooms seen one inside the other, paintings with paint on them, bronze | Daylight from above, and a last door with colour behind it |

What they do for a trade, `world-ideas.md` says. The examples for a shop, a fashion house, a design
practice and a software company are worlds and products of these same kinds, and are listed there.

Others follow from these: a cave is an interior with a terrain for a floor; a model on a table
is the desk with a town on it; a lake bed is the reef in green water; a city at night is the
street with more of it; a warehouse is the factory without the line.

What the best of them share, and a new one should have:

- **One thing happens that could not happen on a flat page**, and the scroll does it: the tide comes
  in, the lamps light ahead, a pen writes. Decide what it is before anything is built.
- **A light with a direction and a reason**, set before the detail (`materials-and-light.md`).
- **Something close to the lens, the subject, and something far**, in every view.
- **A first picture that works alone**, at the width of a card, with the page's name on it.

What each kind asked of the engine, learnt building them:

- **Small worlds are built large.** The near plane, the shadows and the air are tuned for
  things a metre to a few hundred metres off. Build a desk or a model at ten times life and say
  so in the world file; the camera can then stand among the pencils.
- **Under a roof, the shadows must cover the hall.** Outside the sun's shadow box everything
  counts as lit, so `shadow[0]` must reach the far end of what the view shows under the roof. Only a
  browser with no graphics card draws no shadows: an interior lit through its roof reads evenly lit
  there, so give it lamps of its own that carry the room without the sun.
- **A hall's lamps burn all day.** Light of a thing's own shows by the hour's `glowLife`, which
  daylight turns down; a theme for a hall holds it up (the factory's theme shows how).
- **A sun overhead lights twice as hard** as a low one. Under water or beneath a skylight, turn
  `light` down against the presets.
- **Under water, the air is even** (`SETTING.evenFog`), and a bed below 0 tells the shadows where
  to fall (`SETTING.floor`).
- **Not in a world file:** caustics and the underside of a water surface need a page `Scene` or
  a style of their own in `style.js`. What is seen through is `GLASS`, and shafts of light are
  `BEAMS` (below).
- **One tone a look:** the light's `ui` turns the bare copy, the panels and the notes together.
  A scene that is pale below and dark above cannot have both; choose by where the copy sits.

## Chapters and beats

- A **beat** is one tall section of scroll with one panel of copy and one composed view. A home
  page has four to fourteen. Other pages have two to six.
- A **chapter** groups beats, and is a dot on the rail at the side of the page.
- Give each chapter a place of its own and, where the world allows, a way of moving of its own:
  from the air, on foot, by water, by lift. One long dolly through everything is dull.
- Keep special transitions (through a gate, a door, a tunnel, a break in the trees, cloud) for
  the junctions that matter.
- Give the world a slow life of its own where it suits the place (water, a flag, steam, a
  passing boat), and keep it slow: at rest the scene is drawn thirty times a second.

## The camera

- Hold one view while the visitor reads, and turn between stops. Two rail keys with the same
  view make a stop; the sampler keeps the view exactly still between them.
- Never take the camera through its subject or close past it: the view swings round in a few
  frames. To reach the far side of something, walk round it. The move between two stops runs
  nearly straight, so look along it as well as at the stops: one example's second page once flew
  through its own lighthouse between two good views. The tests hold every rail, the phone's too,
  clear of what is built: nothing built comes nearer the lens than its near plane.
- Keep stops clear of things. An object a metre from the lens fills the view; a tree between
  the camera and the subject hides it. Place the stops first, then keep the scatter off them.
- The engine plays every move as a pan (about 70 degrees of view a second at most, eased at
  both ends) however hard the page is scrolled. The rail still has to give a long move enough of
  the beat.
- On a desktop the copy sits in a column on the left: stand left of the subject and look a
  little to the right, so the subject fills the right two thirds. Keep the top clear for the
  header. On a phone the words stand over the lower half: give the page a portrait rail with
  the subject in the upper half.
- Eye height for a walk is 1.5 to 2.5 m and the lens 50 to 62 degrees (wider indoors). From the
  air, 44 to 50.
- Facing back the way the home page came, left and right swap: a subject on the right must be
  approached from its other side.

## The look: designed for this site

Four decisions, each made for the site in hand, each shown to the owner as real options.

**Palette.** Never start from a default.

1. If the brief has brand colours, build round them, exactly as given: one becomes the accent,
   and the rest of the theme is chosen to carry it, within the pairings the brand allows.
2. If it has none, derive candidates from the subject and the aim: the colours the real place
   has, the mood the owner asked for, what the audience expects and what would set this site
   apart from its neighbours.
3. Write two to four candidate themes into `theme.js`, each with a line saying what it is for,
   and compare them on the page (the picker bar, or `?theme=name`). Describe none of them in
   words first: palettes are judged by looking.
4. Recommend one and say why. Where the owner would rather not choose, take the recommendation,
   tell them which it is, and leave the others in until they have seen it.
5. Check it: `npm test` holds every theme to readable contrast (the button and its text, links
   on light and dark panels, copy on panels and on the bare page). Unless the theme gives the
   button a pair of its own, its text is ink or paper, whichever reads better on the accent
   (`onAccent` in `theme.js`). Where neither reads, as on many mid-tone brand colours, the button
   alone is made lighter or darker until it does, and the accent stays the brand's everywhere else.
6. When one is chosen, delete the rest and the picker.

A theme is the page's colours and the journey's light (sky, sun, haze). Things in the world
keep colours of their own under it: grass is green in any palette, and the light does the rest.

**Light.** The hour the journey stands in, and whether it moves. Six are ready out of doors (`HOURS`
in `theme.js`: morning, noon, afternoon, dusk, night, overcast): `hours("morning", "noon")` runs
from one to the other as the visitor goes, `hours("dusk")` stays there. Rooms, the sea bed and
space have looks written by hand. Keep the sky a sky: the brand's colours go on the page and on
what is built, and a sky tinted to match them looks ill.

**Shading.** How things are drawn (`style` in the theme): matte, faceted or toon come with the
starter, and a brief that wants ink outlines, watercolour, clay or a blueprint gets a material
written for it in `world/style.js`. In matte, the full range of real stuff (wood, brass, brick,
cloth, wet stone, glass) is a word on each part, and lamps, softboxes and reflections are a line
each: `materials-and-light.md`.

**Type and marks.** The fonts (`app/fonts.js`), how the copy stands on the scene (`app/site.css`), and
how the notes pinned to the scene are drawn. The starter's are plain on purpose. A face that
belongs to the subject, set large, does as much for a site's character as its world does; so does a
handwriting font with a drawn arrow, a museum label or a technical callout.

**The button.** A pill in the accent colour is what makes two sites with nothing else in common look
like sisters. Make it a thing out of the scene: a ticket at the cinema, an enamel plate in the cafe, a
slate at the florist's, the label sewn into a coat, a trail sign. An inset line, a border and one small
mark are enough (`.primary-button` in `app/site.css`; nearly every example has one). Its colours are
`button: [fill, text]` in the theme, which `npm test` holds to 4.5:1.

The header, footer and anything else on the page take the theme too, and must read on the
lightest and the darkest ground the ride crosses.

## How things are made

- **In code, with the builder** (`world/build.js`): boxes, cylinders, cones, balls, turned
  profiles, extruded outlines, tubes along curves, swept roofs, walls with openings, and any
  three.js geometry. Nothing is downloaded, everything matches, and all of it is one draw call.
  This is the default. Left as plain shapes it is a clear, stylised look; with materials, eased
  edges and light set up as for a photograph it is a convincing one (`materials-and-light.md`).
- **Scattered** (`SCATTER`): anything there is a lot of. Build it once, set it down by the
  hundred, vary size, turn and tint. A spot turns about the vertical by default; give `turn` as
  `[x, y, z]` to tilt it too (devices round a tilted ring, rocks on a slope, coral on a wall).
- **From files**, where the brief needs a likeness code cannot give (the owner's product, a
  character, a landmark) or brings its own pictures (a photograph, a logo on a sign): list them
  in `ASSETS` and `world/Assets.js` loads, stands, scales and places them. Keep them few,
  make them small without changing how they look, check their rights, and let them take the
  world's light. `owner-material.md` has the whole path.
- **Light of a thing's own** (`glow` on a part): windows, lanterns, signs, screens, a lamp
  head. It shows most at night, costs nothing to draw, and lights nothing else; where the light
  must fall on the ground, add a real lamp (`LAMPS`) as well, and keep those few.
- **Shade where things meet** comes with every world and asks for nothing: the foot of a wall,
  the ground under a table, the corner of a room, the gap between two crates and the inside of a
  wood are darker, because less of the sky reaches them. The world is worked out once, as it
  loads, into a small block of cells that every built pixel reads (`world/shade.js`); it costs
  two to four reads of one texture a pixel, on a phone as well (a browser with no graphics card at
  all goes without: `performance.md`). It holds back the sky's light and deepens the sun's shadows.
  `SETTING.shade` says how deep (0 none, 1 as given, up to about 1.6 for a world of hard
  daylight). It is the shade of what stands close by: a pixel looks no further than about
  six metres, so a hall's roof does not darken its whole floor. Its fineness follows from
  the size of what it covers: a room is shaded to a
  tenth of a metre, a cinema to a quarter, a harbour to a metre and a half. It covers what
  was built (`BUILT`), and leaves out a backdrop far behind it (a skyline beyond a desk's
  window) so the cells are spent where the visitor looks. Say where yourself with
  `SETTING.shadeBox` (`[x0, y0, z0, x1, y1, z1]`) when the subject is scattered and not built
  (a reef of coral), or is one small part of a wide world (a village in a valley: the box
  round the village, so it is shaded to the house and not to the hill).
  Scattered things shade by their own shape, and each is also drawn darker toward its own
  foot, however small: a tree, a rock, a chair, a boat on the water. One that stands on nothing (a lamp hung
  from a roof, a fish, a satellite) says `afloat: true` in its `SCATTER` entry.
  What the shade cannot do is follow a thing that moves, or one that grows in on the journey
  (`b.at`): those are shaded by what stands round them and shade nothing themselves.
  The coarser the cells, the fainter the shade, and past three metres a cell there is none:
  a wide world wants its `shadeBox`. Where nothing stands on anything (orbit, a diagram of a
  network) set `shade: 0`; the light that comes off things (`bounce`) and the lamps' own shade
  (`lampShade`) are worked out from the same cells and go with it, so a room keeps its shade.
  `SETTING.rim` is the sky's light glancing off the edges of upright and round things (0.2).
- **Light seen in the air** (`BEAMS`): the cone under a street lamp, a projector's throw, the
  sun through a window or down through water. A lamp is a bright spot and a lit patch with
  nothing between them until the air between is lit too, and then the room has depth.
  Three shapes (`world/beam.js`): round (`from`, `to`, `width: [near, far]`), square (`from`,
  `to`, `size`, `grow`) and sunlight through an opening (`through`, `size` or a round
  `width`, `length`, and `turn` or `roof: true`), which follows the sun through the hour and
  every palette and goes when the sun is down. Each has a `color`, a `strength` and `when` it
  shows ("night", "day", "always"). Keep the strength low: 0.05 to 0.15 is lit air, 0.3 is a
  glass cone, and several in a row add up. A beam fades out toward the ground it lands on, so
  it leaves no line there. All of a world's beams are one draw call. Give one to every lamp
  head that glows and every window the sun comes through, and none where there is no light
  to explain it.
- **Air that lies low** (`SETTING.mist`). The world's air is thicker along the ground than
  above it (`world/haze.js`): a valley floor fades before the hill beside it does, and from
  the air the country is clear. It lies in banks that drift at a slow walk, thick here and
  almost clear there, which is what makes it mist and not a grey veil. `mist` 1 is open
  country, where it is barely seen; 3 to 4 is a misty morning, with the banks lying on a
  lake, along a river, round the feet of a temple's trees; 0 is none (a room, or anywhere
  `evenFog` is set). `mistTop` is the height in metres by which it has thinned to about a
  third (14 as given; 5 to 7 for mist that trees and roofs stand out of), and a bank is about
  twelve times that across. It is measured from `SETTING.floor`, the height of the world's
  ground. Toward the sun the air takes the sun's colour (`sunHaze`, 0 to 1). It is
  the middle distance, not a white-out: look at the far view after raising it, and bring it
  down if the colour has gone out of the country.
- **Colour point by point** (`paint` on a part): stripes on a lighthouse, a hull below the
  waterline, continents on a planet, a gradient up a wall. It colours corners, not pixels: a
  line falls only where the shape has points, so give a turned profile enough of them for a
  glaze line or a stripe to stay sharp.
- **Something that travels as the page scrolls** (a message along a link, a train along its
  track, a path drawn across a map): lay it as short straight pieces along the curve, each with
  its own `b.at` moment a little later than the last. `b.at` grows a part from its pivot by
  scaling it, so one long curved part would grow as a shrunken copy of itself, off its curve.
- **A world that is alive** (`AIR`, and `waves` on water): dust in a shaft of light, seed on a
  meadow, rain on a street at night, leaves over a temple path, snow, embers over a forge,
  bubbles under water, fireflies that come out as night falls. A world that moves a little while
  the visitor reads feels like a place; one that holds dead still feels like a model. Keep it to
  one set, quiet, and in the world's own colours: it is weather, not confetti. It holds still for
  reduced motion with everything else. A dot or a bubble that drifts up to the lens fades before
  it is drawn larger than `maxPx` (20 and 28 CSS pixels by default), so none can blot the view.
- **Detail is what separates a place from a diagram.** A room is known by its cups and
  cushions; a temple by its lanterns. Plain boxes with nothing on them read as unfinished.
- **Scale honestly.** Metres throughout. A door is 2.1 m, a table 0.74, a storey about 3.

## Notes, panels and what may move

- **Notes** are pinned to points in the world and written out as the visitor reaches them. A
  few words; one leading note a beat. They keep clear of the header and the copy, and a phone
  has room for one or two.
- **Show it in the world before listing it.** A section of copy with nothing in the scene that
  shows it reads as a slideshow over a wallpaper.
- **Nothing comes out of the scene toward the visitor.** A thing that is clicked answers within
  the world; an overlay that takes over the view breaks the ride.

### What answers the hand

The scroll moves the visitor through the world; the pointer is their hand in it. A world that
gives a little under the hand feels made. One that does nothing feels like a film, and one
where everything bounces feels like a toy. Give a site one or two answers, each belonging to
the thing that gives it.

| What gives | How | Where it is written |
|---|---|---|
| The air parts round the pointer and scatters from a click, then drifts back | `shy` on an `AIR` set (0.08 to 0.16) | `world/Air.js`, `architecture.md` |
| Air caught in a whirl: leaves in a corner, sparks over a forge, bubbles from a vent, motes round a lamp | `swirl` and `funnel` on an `AIR` set held `at` a place | the same |
| A product leans to the mouse, rocks when it is clicked, shows what is under its label through a lens, turns over to its other face | `tilt`, `knock`, `under`, the `flip` pose | `products.md`, "The moves" |
| What goes with a product keeps clear of the hand, or whirls up out of it | `shy` and `move: "whirl"` on a `SPRITES` set | the same |
| A picture in the page ripples, and shows a second picture through a lens | `<Picture>` and its `under` | `effects.md` |
| A card leans to the mouse; a block opens through a shape as it comes into view | `<Tilt>`, `<Reveal>` | `effects.md` |
| A part lands a little past its place and settles | the `"spring"` ease of a pose | `journeys/README.md` |
| Photographed frames played by the scroll | the film kind | `films.md` |

- **It answers; it never asks.** Nothing a visitor needs is found only by pointing. A phone
  has no hover and is given the tap alone, a keyboard has neither, and reduced motion is given
  none of it. Whatever a lens shows is also said in the copy.
- **The answer is the thing's own.** Dust parts, bubbles scatter, a can rocks on its foot, a
  card leans. Choose what in this world would really give under a hand and leave the rest
  still: a stone wall that wobbles has stopped being stone.
- **Small, and soon over.** An answer starts at once, is over in a second or two, and leaves
  the world exactly as it was. Nothing chases the pointer, and nothing goes on moving because
  the pointer once passed.
- **Say it once, where it is.** A few words in the panel beside it ("hold the pointer on it")
  are enough. No hint drawn in the scene, no cursor of the site's own.
- **Cost is not the reason to add one.** Each is a few lines in a shader that already runs, or
  one transform on one element; none adds a pass or a draw call, and all of them run in the
  lighter picture too. The only question is whether the site is better for it.

## The last screen

End the home page on the visitor's next step, in one view: the closing words, the thing in the
world that stands for that step, and the way to take it, whichever suits the step (a button, a
booking, a download, a contact form), with the footer beneath. The engine can frame a thing of the scene into a box the page keeps free for it
(`stand` in the journey API).

### Where the next step is a form

The starter has no form: it is ordinary web work, built in the page layer on the theme's
variables, inside the last beat's sheet. What it has to get right:

- **A real form.** Labelled fields, `autocomplete`, `required`, a submit button that says what it
  does, a `role="status"` line when sent and a `role="alert"` line when not. It works without
  the scene and without WebGL.
- **Somewhere to go.** A site cannot send email by itself. Post to a route handler
  (`app/api/<name>/route.js`) that checks the entry on the server and hands it to the owner's
  mail or form service, whose address is an environment variable. Ask the owner which service;
  do not pick one for them or put a key in the code.
- **Honest when it cannot send.** Until the service is set, the handler refuses (503) and the
  page tells the visitor the address to write to. A form that says "thank you" and sends
  nothing loses a real person's enquiry.
- **Privacy.** A form that takes a name or an email needs a line beside it saying who receives
  it and what for, and a notice the owner supplies. Ask for it; do not invent a policy. Report
  it as missing if it is.
- **In the ride.** A form sits in a beat like any copy, and a `stops: true` page does not fight
  it: typing and Tab stay in the form. Link to it from the header or a button by its chapter
  (`#journey-<chapter>`).
- **Checking.** Submit to the local build only. Never submit a live form
  (`references/review-and-shipping.md`).

## The concept stage

Show two or three directions as rough rides in the scaffolded site: for each, a world file of
plain shapes (`world/world.js`), a home rail (`journeys/home.js`), a theme, and enough copy to
judge the pacing, switched by a branch or a query parameter. Name each one. Do not polish any of
them: the first build threw two whole directions away, and the rough version would have told as
much.

When the owner already pictures the world, the directions are variations of theirs, not other
worlds (`owner-material.md`). When they would rather not choose, build the recommendation, say
which it was, and keep the others switchable until they have seen it.

After the choice, keep offering real options for the open questions (palette, shading, a
transition, the notes) as switches on the page, and delete the ones not chosen when the release
is cut.
