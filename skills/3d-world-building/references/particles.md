# Particle clouds that take shapes

The `particles` kit (`kits/particles/`) puts clouds of points in the world that become one shape
after another with the scroll: a word, a logo, a galaxy, a helix, a photograph made of its own
dust, a model's surface. Each change runs across the cloud as a wave, the points swinging off
the straight line on their way. The `swarm` example is one cloud of 48,000 lit beads in the dark
and nothing else. Add the kit with

```bash
node <skill>/scripts/add-kit.cjs . particles
```

`world/Particles.js` says every field and `world/shapes.js` what each form takes.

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
wave, cube, grid).

- **The owner's word and mark come first**: their name in their own font, their logo from the
  file they gave. A stand-in word is placeholder copy and says so.
- **Every shape gets its own size and turn** (`width`, `radius`, `at`, `turn`, `scale`), so the
  camera can see each well from where it stands for it.
- **Colours**: a word or a form takes `color`, or `colors: [middle, rim]` for a form; a photograph
  and a picture keep their own. Use the theme's colours, not ones of the kit's.
- **Morph between shapes of a similar spread.** A word into a galaxy reads; a tiny ring into a
  huge wave reads as everything leaving.

## Looks

- `bead`, the default: each point a small lit ball in the hour's light. It reads as made of
  something, and it holds on a light page.
- `glow`: light of its own, added together where points crowd. For night and space only; on a
  light page it disappears.
- `dust`: soft and fine, lit by nothing: a haze that takes shape.

`size` is metres; `maxPx` caps how big a point near the camera draws, so a point passing the
lens is not a blot. 20,000 points read as a cloud, 40,000 to 60,000 as a surface. Past 100,000,
measure first (`performance.md`).

## Riding it

- `shape` in the journey's `poses` is which shape, by its place in the list; between two
  numbers the cloud is on its way. Give a change most of a beat, between the stops where the
  copy is read, so the visitor watches it happen rather than arriving to find it done.
- `sweep`, `stagger` and `flight` shape the change: which way the wave runs, how much of the
  change it takes, how far the points swing off the straight line.
- `turn` spins the whole cloud; a slow linear turn across a stop keeps a galaxy alive while it
  is read. Bring it back round to face the camera before a word or a photograph forms.
- `scatter` blows it apart wherever it is; `show` fades it.
- The camera moves little. It is the cloud that changes; the camera only finds the best view of
  each shape. A galaxy wants to be seen from above its plane, a helix from the side, a word and a
  photograph from straight in front.
- A phone sees each shape from further back, so a wide word still fits the narrow screen.

## What answers the hand

The points part round the pointer and scatter from a click (`shy`), from `world/hand.js`, the
same as the air. Set `shy: 0` where the cloud must hold still to be read, a logo at the end, say.
Reduced motion: no stir, no shying, and points go straight between shapes.

## What it costs

One cloud is one draw of points. Every shape is made once, as the page loads, into a texture;
the graphics card works out where each point is from the ride, and the processor never moves
one. Words and pictures are read in the browser, so a font must load first (the kit waits for
it). A machine that cannot keep up draws half the points. The points stir only while the scene
is being drawn: at rest the cloud is a still picture and costs nothing.

## Checking it

Shoot each stop's frame and confirm every shape reads with its caption hidden: the word is
legible, the photograph is recognisable. Then drive the scroll by hand through each change and
look for points that cross the camera, a change that is over before the visitor sees it, and a
wave that runs the wrong way for the camera (a wave toward the camera reads as a splash).
