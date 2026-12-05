# Parts that move

The `moving` kit is for a world whose subject is a made thing that does something: a lid that
opens, a drawer that slides out, wheels that turn, a product that comes apart into its layers and
goes back together. The ride moves the parts as it moves the camera, so the visitor scrolls the
thing open. It also puts words in the world: an engraving, a tag, a sign, in the page's own fonts.

```bash
node <skill>/scripts/add-kit.cjs <site> moving      # or: new-site.cjs ... --kits moving
```

`worlds/watch` is the worked example: a pocket watch on a bench whose lid opens on its hinge,
whose hands follow the scroll through a train of meshed gears, and which comes apart in layers
and goes back together. Read its `world.js` and `journeys/home.js` beside this page.

## What it adds

| File | What it is |
|---|---|
| `world/Moving.js` | Draws `MOVING` from the world file, each part one mesh, posed on every picture |
| `world/moves.js` | Writes pose stops: `hinge`, `slide`, `spin`, `apart`, `track`, `train`, `ratios` |
| `world/moving.test.mjs` | Parts are whole, every track names a part, nothing comes through the camera |

`world/Assets.js` (in the starter) draws words: `ASSETS` takes `{ text, at, turn, width, color,
font, glow }`, and a moving part takes the same under `text`, so the words move with it.

## What to list as moving, and what to leave built

Everything in `BUILT` is one geometry: one draw call however much is in it, and it never moves.
Each part in `MOVING` is a draw call of its own, every picture. So list a thing as moving only if
the ride moves it, and list it whole: a lid with its knuckles, its tab and its engraving is one
part, not five. A watch is about twenty parts; a hundred is too many for a phone.

A part that never moves but needs a finish the world's matte does not give (polished brass,
glass, enamel) also goes in `MOVING`, because only moving parts take a `finish`. The watch's case
is one. Keep those few.

```js
export const MOVING = [
  { id: "lid", geometry, at: [0, 0.45, -1], finish: { metalness: 1, roughness: 0.34 },
    text: [{ text: "your words", at: [0, 0.1, 1], turn: [Math.PI / 2, 0, 0], width: 0.9 }] },
  { id: "dial", geometry, set: "watch", away: [0, 1.9, 0] },
]
```

Build each part with the world's builder (`createBuilder`), the same as `BUILT`, so it carries
vertex colours and sits in the same light. Build it where it turns: **a part's origin is its
hinge or its arbor.** A lid is built with its hinge at 0,0,0 and placed with `at`; a gear is built
round its own centre. Where that is awkward, `pivot` names the point in the part's own
coordinates.

## Writing what they do

A journey's `poses` say where each part stands along the ride (`journeys/README.md`, "Things that
move with the ride"). `moves.js` writes the stops so the journey reads as what happens:

```js
import { apart, hinge, slide, spin, track, train } from "../world/moves.js"
poses: {
  lid: track(
    hinge(at("hero", 0.04), at("hero", 0.42), -1.86),                          // opens
    hinge(at("together", 0.3), at("together", 0.48), 0, { from: -1.86 })),     // and shuts
  drawer: slide(at("open", 0.2), at("open", 0.7), [0, 0, 0.8]),
  fan: spin(at("hero", 0), at("end", 1), 3),
  watch: apart(at("apart", 0), at("apart", 0.42)),
}
```

- **Hinge**: turns about the part's own x (a lid hinged along its back edge), y (a door) or z.
  Negative x lifts a lid hinged at the back. Turn it as far as the real thing goes and stop.
- **Slide**: moves by metres in the part's own frame.
- **Turning**: `spin` is so many turns at an even pace. A turn is never wrapped, so a hand that
  goes round twice is `-2`, never `0`.
- **Coming apart**: every part with `set: "watch"` moves along its own `away` as `poses.watch`
  goes from 0 to 1. One number lifts every layer, so the layers can never drift out of step.
  Space the `away` lengths so no two layers meet, and give the camera a stop high enough to see
  between them.
- `track()` joins moves made one after another. A part's own track and its set's both apply,
  so a gear can turn while its layer lifts.
- **The order of a pose.** A pose's `at` is a move in the part's own resting frame (after the
  part's `turn` in the world file), and its `turn` is about the part's `pivot` carried along by
  that move. So "slide out, then turn" needs no arithmetic: the turn happens where the slide
  left the part (`partMatrix` in `moves.js`).

**Two parts that share a move** (a book and its front board, a box and its lid, a door in a
gate): build both at the same hinge, give both the same stops, and add the second part's own
move after them. A book that leaves a shelf and opens:

```js
// world.js: block (back board, spine, pages) and front board, both built with their origin at
// the corner where the board meets the spine, both standing at the same place on the shelf.
export const MOVING = [
  { id: "bookBlock", geometry: block.geometry(), at: [x, shelfY, z], text: [{ text: "A title page", /* on the first leaf */ }] },
  { id: "bookCover", geometry: cover.geometry(), at: [x, shelfY, z] },
]
// the journey: out 26 cm, a quarter turn to face the visitor, then the board alone opens.
const out = [
  [at("book", 0.02), { at: [0, 0, 0], turn: [0, 0, 0] }],
  [at("book", 0.22), { at: [0, 0, 0.26] }],
  [at("book", 0.36), { turn: [0, Math.PI / 2, 0] }],
]
poses: { bookBlock: track(out), bookCover: track(out, [[at("book", 0.48), { turn: [0, Math.PI / 2 + 2.75, 0] }]]) }
```

Finish the move before the middle of its beat, where reduced motion and a section stop hold the
page: a book caught half out reads as a fault.

## Meshing gears

A train of wheels that looks meshed has to turn as if it were. List it once, with tooth counts,
and let `train()` write every wheel's track from one:

```js
export const TRAIN = [
  { id: "centre", teeth: 60, pinion: 11 },
  { id: "minute", on: "centre" },                    // a hand on the centre arbor
  { id: "hour", on: "centre", times: 1 / 12 },
  { id: "third", teeth: 56, pinion: 12 },             // its pinion driven by centre's wheel
  { id: "fourth", teeth: 48, pinion: 10 },
]
...train(TRAIN, [[at("face", 0), 0], [at("face", 1), -1 / 6]], { by: "minute" })
```

Each wheel turns the other way from its driver, `teeth / pinion` times as fast. `by` measures the
stops against one gear (here the minute hand moves a sixth of a turn), so the hands tell a time
that makes sense.

To build the train so the teeth actually interlock:

- Space two arbors by the sum of the two pitch radii, and make each wheel's pitch radius in
  proportion to its tooth count. Work the radii from the distances, not the other way round.
- Cut real teeth: an extruded outline (`b.extrude`) with tips and roots, not a disc with a
  pattern painted on it. Seen close, painted teeth read as fake at once.
- Phase them. At rest, turn each wheel so one of its teeth points at the pinion it drives, and
  cut each pinion turned so a gap faces its driver. After that the ratios keep them meshed.

## Moved by the clock

Some things move by themselves, not with the scroll: a balance wheel swinging, a fan turning
while the visitor reads. A pose can carry `swing` (radians either side, `rate` times a second)
and `tick` (radians stepped each half swing, in a quick snap), and the part's `rate` sets the
beat. The time comes from the scene's clock, so they stop while the page rests and for reduced
motion, with the rest of the world. Bring them in and out with a track like any other number.

## Words in the world

```js
export const ASSETS = [
  { text: "cleaned, oiled\nand put back together", at: [2.15, 0.01, 0.55],
    turn: [-Math.PI / 2, -0.3, 0], width: 1.25, color: "#1f1a14", font: "body", italic: true },
]
```

The words are drawn in the page's own fonts (`display`, `body`, `mono`, `note`, or any CSS
family) once those have loaded, large enough to stay sharp up close, and set on a plane `width`
metres across that faces +z. Lay them on a table with `turn: [-Math.PI / 2, y, 0]`; the turn is
in the builder's order, so `y` then turns them on the table. On a part, put them under the
part's `text`, in its own coordinates.

Keep them to a few words, as a maker would cut or write them: an engraving, a tag, a label. They
are not where the page's copy goes, and they are not a readout.

## What it costs

In kind, not in figures:

- One draw call per moving part, every picture, where `BUILT` costs one for everything.
- A part with a finish reflects a small room made once at the start (the theme's sky and ground,
  and a bright patch toward the sun and each lamp). Making it is a short pause under the loader;
  after that, reflections cost no more than the ordinary material.
- Shadows are drawn again on every picture while the ride moves, because the parts move. At
  rest they are not. A part moved by the clock keeps them redrawn while it moves: give it
  `shadow: false` when its shadow is not seen.
- Glass is drawn last and adds light only.

## Traps

- **Through the camera.** A lid that opens toward the camera, or a layer lifted into it, cuts
  through the near plane as a flat slab. The kit's test poses every part along every rail and
  fails when one comes too close. Move the camera, not the test.
- **A part not built at its hinge** swings round the wrong point. Build it at the hinge, or give
  `pivot`.
- **A track named for nothing.** A typo in `poses` would move nothing and say nothing; the test
  catches it.
- **Mirror metal.** Polished metal with nothing round it to reflect looks black, and with one
  bright lamp looks like a white hole. The room above fixes the first; for the second, give a
  large flat face a little more roughness (an engine-turned lid, brushed steel).
- **Glass as a grey veil.** A transparent pane darkens what is under it. The watch's crystal adds
  reflection only (additive, with a black colour), so the dial keeps its colour.
- **Too many parts.** List what moves. A screw that never moves belongs in `BUILT`.
- **Turning in the wrong order.** Part turns and text turns are about the vertical last (the
  builder's order); a model placed with `place.js` is not. Check a tilted thing in a picture.
