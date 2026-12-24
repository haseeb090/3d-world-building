# Particle clouds that take shapes

The `particles` kit (`kits/particles/`) puts clouds of grains in the world that become one shape
after another with the scroll: a word, a logo, a galaxy, a helix, a flower that opens, the earth at
night, a photograph made of its own dust, a model's surface. A change runs across the cloud as a
wave: the grains leave in streams, curl round one another and lay themselves down along what they
become, or let go as dust and are drawn together again. The `swarm` example is one cloud of 320,000 grains of light in the dark and nothing else.
Add the kit with

```bash
node <skill>/scripts/add-kit.cjs . particles
```

`world/Particles.js` says every field, `world/grains.js` what each form takes and
`world/making.js` when each shape is made.

## When it earns its place

- **One thing becoming another is the story**: an idea becoming a product, a mark becoming a
  place, scattered parts gathering into a whole, raw data becoming a picture. The changes are
  the content, so each one should say something the copy can name.
- **A launch, a brand, a studio, research**: where the page is a stage for one idea and the dark
  around it is part of the look.
- **A world site's one moment**: the stars over the valley gathering into the owner's mark at
  the end of the ride.
- **Not as confetti behind everything.** A cloud that is just there, drifting, is decoration;
  the eye gives it a second and then it is noise that costs a frame.

## Shapes

In the order the ride takes them. A shape is a word (`text`, in the page's own font unless one
is given), a logo or picture (`image`, its pixels where it is not clear, light or dark), a
photograph in its own colours set out by its depth map (`photo` and `depth`, the depth kit's
`depth-map.cjs` makes one), a model's surface (`model`, a glTF), a built thing's surface
(`geometry`), or a form from numbers (`form`: sphere, scatter, galaxy, torus, ring, helix,
flower, globe, wave, cube, grid).

- **The owner's word and mark come first**: their name in their own font, their logo from the
  file they gave. A stand-in word is placeholder copy and says so. With `threads` it is written in
  fine lines that run along its strokes, and that share of them comes loose and trails away.
- **Every shape gets its own size and turn** (`width`, `radius`, `at`, `turn`, `scale`), so the
  camera can see each well from where it stands for it.
- **Colours**: a word or a form takes `color`, or `colors`, a ramp of two or more from its middle
  to its rim; a photograph and a picture keep their own. Use the theme's colours, not ones of the
  kit's. In a glow take them deep: where grains crowd their light adds up to white by itself, and a
  pale grain alone is grey.
- **A globe wants a map** (`map`): the whole world from pole to pole, twice as wide as it is high,
  its red the land, its green the currents of the sea, its blue the lit towns. Without one it is a
  bare ball in a thin shell of air.
- **Morph between shapes of a similar spread.** A word into a galaxy reads; a tiny ring into a
  huge wave reads as everything leaving.

## Looks

- `bead`, the default: each grain a small lit ball in the hour's light. It reads as made of
  something, and it holds on a light page. 20,000 of 0.04 m read as a cloud, 40,000 to 60,000 as a
  surface.
- `glow`: light of its own, added together where grains crowd. For night and space only; on a
  light page it disappears. It wants many and small, 200,000 to 350,000 of 0.01 to 0.02 m: fewer
  and larger are dots. Measure it on the slowest machine it is for (`performance.md`).
- `dust`: soft and fine, lit by nothing: a haze that takes shape.

`size` is metres; `maxPx` caps how big a grain near the camera draws, so a grain passing the
lens is not a blot.

Tune a glow one shape at a time, in this order: `light`, until its brightest place is nearly white
and nothing else is; `even`, 0 for stars and 0.4 to 0.7 for what is drawn in lines and for a
photograph; `fine`, how small its grains are; `gas`, how much of it is haze; and for a thing that
should read as solid, `dim` with the distance or `seenFrom`.

## Riding it

- `shape` in the journey's `poses` is which shape, by its place in the list; between two
  numbers the cloud is on its way. Give a change most of a beat, between the stops where the
  copy is read, so the visitor watches it happen rather than arriving to find it done.
- `sweep`, `stagger` and `flight` shape the change: which way the wave runs, how much of the
  change it takes, how wide the streams swing round one another.
- Three changes have a way of their own, given on the shape that is come to: `by: "wind"` on a helix
  after a galaxy, which winds itself up into it, arm by arm; `by: "open"` on a flower after its bud
  (`open: 0`), petal by petal; and `by: "dust"` on any shape, whose grains come loose one by one,
  hang about it as a turning cloud in the old colours and are drawn together late, the inmost first.
  Give any of them the best part of a beat.
- Streams show the lines of what they leave. From a shape drawn in lines to one much smaller (a
  helix into a bud) they are long threads, most of all on a phone: go by dust there.
- `turn` leans or turns the whole cloud, and a shape's own `spin` keeps it turning while it is
  read (a galaxy 0.03, a helix 0.1). Bring `turn` back round to face the camera before a word or
  a photograph forms.
- In a glow, `blur` opens the lens and `focus` says what it is sharp at: what is nearer or further
  goes out of focus grain by grain. 0.02 to 0.08 m is enough.
- `scatter` blows it apart wherever it is; `show` fades it.
- The camera moves little. It is the cloud that changes; the camera only finds the best view of
  each shape. A galaxy wants to be seen low across its disc, where it is vast, a helix from the
  side, a flower from above its rim, a word and a photograph from straight in front.
- A phone sees each shape from further back, so a wide word still fits the narrow screen, and a
  galaxy from higher up, where it fills the height.
- With no words over it the cloud on its way is a picture too. Look at each change half way, and
  a quarter and three quarters through.

## What answers the hand

The grains part round the pointer, go round it and flow back, and a click or a tap drives them
further (`shy`), from `world/hand.js`, the same as the air. Set `shy: 0` where the cloud must hold
still to be read, a logo at the end, say. In reduced motion each stop shows its shape at rest, and
nothing stirs or spins; where the grains are touched they stand parted, without having moved, until
the next touch or the next stop. Copy that says "touch it" is true there too.

## What it costs

One cloud is one draw of points. Every shape is made once, into textures; the graphics card works out
where each grain is from the ride, and the processor never moves one. The page waits for two of them
only, the one it opens on and the one that goes into: about 0.4 seconds of work for `swarm`'s
320,000 grains on a fast desktop; count on three or four times that on a laptop. The others are made
after the loader lifts, a few milliseconds between one picture and the next, in the order the scroll
meets them, and one that is met before its turn is finished at once, which holds the page up for a
moment. A font or a picture is waited for only by the shape it belongs to. So the first two shapes
are what the opening costs: a globe is the dearest, and a word drawn at 300px looks as sharp as one
at 420.

The lighter picture draws two fifths of the grains and a machine that cannot keep up half of what it
has; a glow's then give the light of those left out as well, and the picture is as bright. The grains
stir only while the scene is being drawn: when it stops, the cloud is a still picture and costs
nothing.

## Checking it

Shoot each stop's frame and confirm every shape reads with its caption hidden: the word is
legible, the photograph is recognisable. Open the page and scroll to its end at once: every shape is
there when its beat is. Then drive the scroll by hand through each change and
look for grains that cross the camera, a change that is over before the visitor sees it, and a
wave that runs the wrong way for the camera (a wave toward the camera reads as a splash).
