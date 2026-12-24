# Effects and transitions

The `effects` kit (`kits/effects/`) gives a site what the stage does not do on its own:
the page's pictures drawn by the scene, so they ripple, lean with the scroll and arrive with a
wipe, with a second picture under the first where the pointer is held; a dolly-zoom helper for
the camera; a visit that opens with a move of its own (an iris
from the mark, a window that grows, the site's name with the scene through its letters, dots, a
rift); and changes of page that are moves rather than cuts. It also has two touches of the page
itself: a card that leans to the mouse and a block that opens through a shape. The `gallery`
example uses a picture with a second one under it, and a push from page to page;
the three product examples (`can`, `carton`, `device`) each open a different way. What the
scene itself does when a visitor points at it or clicks (air that parts, a product that rocks)
is the engine's and the product kit's: `world-design.md`, "What answers the hand". Add the kit
to a site with

```bash
node <skill>/scripts/add-kit.cjs . effects
```

Each effect is off until a page asks for it: a page with no `<Picture>`, a journey with no
`arrive`, no `inset` and no `leave` draws exactly as without the kit. (The lens and the dolly
zoom are here because they are judged the same way; the lens itself comes with every site.) Use one effect
where it says something about the site. Three on every page is a demo reel, not a site.

## Pictures drawn by the scene

```js
import Picture from "../effects/Picture" // in a route file
<Picture src="/works/orbits.svg" alt="..." width={800} height={1000} caption="..." />
```

It writes a real `<figure data-journey-picture>` with an `<img>` in it: the page's own picture,
read by search engines and screen readers, and shown whenever the scene is not drawing it.
`world/Pictures.js` finds every such figure when the page's journey changes and draws each one
with the scene's own canvas, exactly where it lies in the page. Drawn by the scene, a picture

- ripples like water where the pointer crosses it, and where it is clicked;
- stretches a little and bends along its middle with the speed of the scroll, and eases back;
- arrives with a slanted wipe led by a thin band of the theme's accent as the words it stands
  with come up, and goes with them. A picture already on screen when the scene takes over is
  handed over as it is, so the first screen never flashes.

**When it earns its place.** Pictures that are the point of the site (a portfolio, a gallery, a
shop's own photographs), a few to a page, set where the page is clear. A picture of something
that is also in the world, as in `gallery`, ties the page to the scene.

**When it is noise.** Logos, icons, portraits of people (a face that wobbles reads as a joke),
diagrams, anything that must be read exactly. Pictures over busy parts of the scene.

**Cost, in kind.** One more draw per picture on screen, of a small grid, into the same canvas:
no second WebGL context, no extra pass over the world. Each picture is painted once into a
texture at its size on screen, and again only when its size changes by more than a fifth.

**How it rests.** The `<img>` is hidden only while its picture moves. Once the last ripple has
run and the scroll has stopped, the img is shown again and the scene stops drawing the picture:
at rest it is the browser's, sharp at the screen's own resolution. Nothing here asks the stage
for pictures; a ripple or a wipe plays inside the time the pointer or the scroll already keeps
the scene drawing.

**Weak machines.** It runs in `lite` too: it is cheap. Where there is no WebGL, during a cut to
another page, and for reduced motion, the page's own images simply show.

**Traps.**
- The figure must lie where the page is clear: the scene draws the picture behind the page, so
  a sheet's own background over it hides it. Check both window sizes.
- No border, shadow or `object-position` on the `<img>` (a border-radius is fine, it is drawn
  too): the drawn picture is a plain cover crop about the middle, and the hand-over at rest
  would show the difference. Style the figure.
- Figures are found when the journey changes. One mounted later (after a fetch) is not drawn:
  its own image simply shows. Render figures with the page.
- The wipe plays each time the picture's words come up. Do not hang the effect on a scroll position.

### A second picture under the first

```js
<Picture src="/works/orbits.svg" under="/works/orbits-sketch.svg" underAlt="The same work as a pencil drawing" ... />
```

Where the mouse is held on the picture a round lens opens on a second picture lying exactly
under it, follows the pointer and shuts when it leaves; a tap opens it where the finger fell
for a couple of seconds. `lens` is its radius in CSS px (0.28 of the picture's shorter side
unless said, never more than 0.45, so the first picture always shows round it). The `gallery`
example has one painting by day, and under it the same one in the dark with a low lamp beside it.

**When it earns its place.** Two pictures of one thing that a visitor wants to compare where
they point: the sketch and the finished piece, before and after, the room by day and by night,
the map and the photograph. Both are made to the same size and line up exactly, or the lens
shows a jump at its rim.

**When it is noise.** A second picture that is only decoration, or one a visitor must see: a
lens is found by some visitors and missed by others, so nothing the page needs said may live
only under it. Say in the copy beside it that it is there.

**How it degrades.** The second picture is a real `<img>` with its own `underAlt`, read by a
screen reader. Where the scene does not draw the picture (no WebGL, reduced motion) it fades in
whole while the picture is hovered or has the keyboard's focus.

## The lens

```js
lens: {
  focus: [[at("focus", 0.2), NEAR_FRAME], [at("focus", 0.42), FAR_FRAME]],
  blur: [[at("hero", 0.9), 0], [at("focus", 0.25), 0.85], [at("door", 0.3), 0.35]],
}
```

Focus is how far along the view the sharp plane stands, in metres, or a point in the world that
stands in it (measured as the camera moves, so a stop can hold on a frame while the camera
drifts). Between keys the focus eases in dioptres, as a lens's focus ring does, so a pull from
near to far looks like a pull and not a slide. Blur runs from 0 to 3: 0.5 suits a landscape, 1 a
thing at arm's length, 1.7 one close enough to touch; 1 is a little over a hundredth of the
canvas's height. The starter draws it, as part of the picture it takes of every frame
(`world/Picture.js`), so a `lens` needs no kit.

The kit's `effects/dolly.js` writes the rail keys for a dolly zoom: the camera runs along its view while
the lens widens, so the subject keeps its size and place on screen and the room behind it
stretches out.

```js
...dolly(at("hero", 0.3), at("focus", 0.08), ENTRY, SCULPTURE, 30, 66, DOWN_THE_HALL)
```

**When it earns its place.** One subject at a time worth looking at, with things nearer and
further: frames on a wall, a product on a table, a figure in a room. A pull of focus is a cut
the eye makes without one. The dolly zoom is a single moment, once, on a subject that stands
alone: the opening move, or the arrival at the thing the site is about.

**When it is noise.** A wide view with nothing in particular in it; a world of flat colour, where
soft and sharp look the same; blur under copy (the copy sits on a panel anyway). A dolly zoom
more than once a site, or on a subject at the edge of the view.

**Cost, in kind.** While blur is above 0, three passes more over the picture: two at half its
size, the second of which gathers up to 84 samples a pixel, and one at full size that lays the soft
picture over the sharp one. While blur is 0, nothing. The dolly zoom costs nothing: it is camera
keys.

**How it rests.** The lens draws only when the stage asks for a picture. It changes nothing about
when the stage draws or when shadows are worked out.

**Weak machines.** Not drawn in `lite`, once the machine has shown it needs the lighter picture
(`getRide().light`), or for reduced motion: the world is sharp there. The page reads the same
either way; write the copy so it does not depend on the blur.

**Traps.**
- `world/Picture.js` owns the drawing: it is a frame subscriber with a priority above 0, so
  react-three-fiber leaves the render to it. A part that also draws the scene by itself would fight
  it. What lies over the finished picture is drawn from `PICTURE.after`, as this kit's page
  pictures are (`world/Overlay.js`).
- Captures with `JOURNEY_CPU=1` run in `lite`, so they never show the lens. To look at it, ask
  for the full picture on the address: `shoot.cjs ... --query render=full --wait 9000` (each
  picture takes a while on the software renderer; a short wait catches a pose half way).
- On a product page the lens goes with the product kit: focus on a point of the thing itself
  (its front face, its open top), 0.5 to 0.8 of blur at a close view, and 0 while the visitor
  reads something flat and wide (a carton's sheet laid out). The sprites and the set are in the
  picture it blurs, so soft layers behind the thing get softer still.
- When the machine turns `light` on, the blur goes at once: a small step, once. Keep the blur
  modest where a weak machine is likely.
- Focus at a point behind the camera, or blur on a subject that fills the screen: everything goes
  soft. Stops should look at what they focus on.
- The dolly zoom moves the camera along the view; a stop inside it breaks the size. Put stops
  either side.

## Cards that lean and blocks that open

Two touches of the page itself, in the DOM, with no part in the scene: they work on any page
of the site, with or without WebGL.

```js
import Reveal from "../effects/Reveal"
import Tilt from "../effects/Tilt"

<Reveal by="iris" delay={120} className="journey-panel--sheet">...</Reveal>
<Tilt max={6} className="price-card"><div className="journey-panel--sheet">...</div></Tilt>
```

**`<Reveal>`** opens a block through a shape (a clip-path) the first time a quarter of it is
in view, once, and is plain content from then on: `wipe` (slanted, from the left; the
default), `iris` (a circle from the middle), `blinds` (five slats), `rise` (uncovered from the
foot as it comes up a little) and `curtain` (parting from the middle). `delay` in ms staggers
neighbours. Its `className` goes on the block itself, so a sheet can be the thing that opens.

**`<Tilt>`** leans a card toward the mouse in depth, `max` degrees at its corners (7 unless
said), with a soft light under the pointer, and swings back on a spring when the mouse leaves.
Inside it, `data-tilt-depth="1"` (or 2, 3) stands an element 12 px nearer a step, so a price or
a button floats off the card as it leans.

**When they earn their place.** One reveal whose shape says what the block is about (a word on
lenses that opens through an iris), or a short run of cards that arrive in
turn. A tilt on the one or two cards a visitor is asked to choose or press: a price, a plan, a
ticket, a card with the next step on it.

**When they are noise.** A reveal on every block reads as a slide deck, and the panels of a
journey already arrive by the scroll. Text that must be read at once (a hero, a warning, a
form) should simply be there. A tilt on body copy, on anything with a form field in it, or on
a whole grid of cards at once makes a page hard to read and to click.

**Cost, in kind.** A reveal is one clip-path transition the browser composites, and a measure
of each block still shut as the page scrolls. A tilt is one transform on one element while the
mouse is on it, from a single loop for the page that stops when every card is at rest.

**Weak machines, phones, reduced motion.** Both run everywhere and neither needs WebGL. Only
a mouse leans a card: a finger gets it standing flat. Reduced motion gets no reveal (the block
is simply there) and no lean. A block already a tenth in view when the page loads is never
hidden, so the first screen cannot flash.

**Traps.**
- A tilt's `className` is on its outer box, which stays flat and gives the depth; what leans
  is `.journey-tilt__card` inside it. Give the outer box the width, and let what is inside
  fill the card (a sheet inside with a narrower `max-width` leaves the light lying on empty
  card beside it). A background or border of your own that should lean goes on
  `.your-class .journey-tilt__card`.
- Do not wrap a `<Picture>` in a tilt: the scene draws a picture where its box lies flat, and
  would draw it flat over the leaning card.
- While a reveal is opening, the block's `transition` is the reveal's; its own (a hover
  shadow) is back as soon as it has opened.
- A reveal needs script to open, so it hides nothing until its script has run, and a block
  several screens tall is never hidden at all (a quarter of it could never be in view).

## How a visit opens

```js
arrive: { by: "iris" }                    // the night opens in a circle from the site's mark
arrive: { by: "frame" }                   // the scene shows in a small window, which grows to the whole screen
arrive: { by: "type", word: "SOLLUND" }   // a word across the night; the scene shows through its letters, and the page comes through them
arrive: { by: "dots" }                    // the night goes off slantwise into a field of dots, which shrink away
arrive: { by: "rift" }                    // the night tears along a slanted line and its halves part
arrive: { by: "frame", from: [0.66, 0.5], portrait: [0.5, 0.34] }
                                          // where an iris or a frame opens from, as fractions of the window, and on a screen held upright
```

Without it the first page comes up under the loader's plain veil. With it, the page a visit
begins on is held under a sheet of the theme's night until the scene has drawn its first
picture (seven seconds at most), the site's mark on it with a ring drawing round it; then the
sheet opens, the hero's lines come up one after another, and the header comes in with them. It
happens once a visit, on the page the browser loaded: a change of page is `leave`'s. Give every
page of the site the same `arrive`, since a visit can begin on any of them. `word` is the site's
name unless one is given; it is set in the heading's own face, as large as its letters allow.

To choose by eye, add `?arrive=dots` (or any of the five) to the address of a page that has an
arrival.

**When it earns its place.** A site that is a brand's front door: a product, a studio, a place
with a name. `type` where the name is the thing (a drink, a label, a band); `iris` where there
is a mark worth a second alone; `frame` for a page that is a picture first; `dots` and `rift`
where the brand is graphic and a little loud.

**When it is noise.** A page people come back to daily, or land on from a search to read
something: the plain veil gets them there sooner. Any site whose scene is itself the opening
(a film, a door that opens): two openings fight.

**Cost, in kind.** CSS over the page while it opens, nothing in the scene, and nothing at all
after: the sheet is taken out of the page once the opening has run. The word is an SVG mask
redrawn each frame for about a second.

**Weak machines and no WebGL.** The same. Where there is no WebGL the sheet opens, after half a
second, on the page's poster and copy. For reduced motion, and where no script runs, there is
no sheet at all: the page as the starter shows it. If the script fails part-way the sheet goes
by itself after nine seconds.

**Traps.**
- The sheet is in the page as the server sends it, so nothing flashes before it. That depends on
  `JourneyPage` marking its `<main>` with `data-journey-arrive`: a page built without
  `JourneyPage` has no arrival.
- The hero's lines are the children of the first beat's `data-journey-panel`. A hero built some
  other way opens without them, which is fine.
- A long name as `word` is set small. Give the short form the logo uses.
- A frame opens on whatever is at the middle of the screen, which on most pages is the edge of
  the copy. Give it `from` (and `portrait`): the point of the window where the subject stands.
- The header waits out of sight by its class, `.site-header`. A header under another name
  stands on the sheet while it waits; hide it the same way (see `arrival/arrival.css`).

## A scene drawn in from the edges

```js
inset: [[at("hero", 0), 0], [at("more", 0.3), 0.05]]
```

The scene whole at the first stop and, by the second, in a window with rounded corners a
twentieth of the screen's shorter side in from every edge, the theme's night round it like a mount:
the hero that shrinks into a frame as the page goes on (or, read the other way, a framed
picture that grows to the whole screen). Eased between stops, held before the first and after
the last, a fifth of the shorter side at most. It is a clip on the scene's own layer, set as the
page scrolls: nothing is drawn twice. Notes are placed by the scene and not by its window, so
keep the inset small and they stay inside it.

## Changes of page

```js
leave: { by: "push", toward: DOORWAY }   // the camera walks on toward that point as the light comes up
leave: { by: "wipe" }                    // a sheet of the night, led by the accent, sweeps over the page
leave: { by: "iris", toward: [x, y, z] } // the night closes on that point, or on the link clicked
leave: { by: "rift" }                    // the night's two halves meet along a slanted tear, and part on the next page
leave: { by: "dots" }                    // a field of dots grows over the page until they meet, and shrinks away
```

A plain click on a link to another of the site's pages is taken over: the cover closes within
400 ms, the page changes under it, and it opens once the next page's scene is ready, or after
six seconds whatever happens. Never taken: a click with a modifier key or another button, a link
for a new tab or a download, a link to another site, mail or phone, a link with a hash, a link to
the page already open. Back and forward are the browser's and cut as before. Every colour is the
theme's (`--j-accent`, `--j-night`, `--j-paper`).

**When it earns its place.** Pages that are places in one world: through a door, along a street,
down a level. The push is for a page that is the next room; the wipe for a page that is
somewhere else; the iris for a page that is a closer look at something; the rift and the dots
for a site that arrives the same way (`arrive`), so that every change of page is in its hand.

**When it is noise.** A site where the visitor moves between pages a lot (a shop's list and its
items): there the cut is kinder. A push toward a point that is not a way through.

**Cost, in kind.** The wipe, the iris, the rift and the dots are CSS over the page: nothing in the scene. The push
moves the camera for under half a second, inside the time the click already keeps the scene
drawing.

**How it rests.** The cover goes once the next page is ready and its opening has run. Nothing
keeps drawing after.

**Weak machines.** Everything runs as it is: it is CSS and a short camera move. Where there is no
WebGL the wipe, the iris, the rift and the dots run and a push is the light coming up alone. For
reduced motion nothing is taken over: the plain cut.

**Traps.**
- A `leave` on a page whose links mostly go elsewhere (a footer full of them): every one of them
  gets the move. Give `leave` to pages where it says something.
- The cover sits under the header, so the header stays usable mid-move. A link clicked there
  while a move runs is not taken over: it changes page as a plain link, under the cover.
- `toward` for a push must be in front of the camera at the beats where the link is; otherwise
  the camera turns as it walks.
