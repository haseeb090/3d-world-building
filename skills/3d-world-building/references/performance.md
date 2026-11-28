# Performance

The first site built this way set the fans of a top-end graphics card spinning whenever it was
open, which says what it would have done to an ordinary laptop. What
follows is everything that fixed it, in order of what it bought, with the numbers measured at the
time, and then what was tried and thrown out. Read this before changing the frame loop, and
before promising any new saving.

Every new site has the pacing (1), the machine fit (3), and the main-thread and load habits (5,
6). The kept clouds (2) and the resting pointer (4) were built for that first site and are not
in the starter: they are described here for a site that has clouds, or a pointer drawn on a
canvas, of its own.

Two rules frame the rest.

**A performance change that alters a pixel is a design change.** The brief was to save work
without lowering quality, and to keep antialiasing and shadows. So a
saving either draws the same pixels (and a frame comparison proves it, `measuring.md`), or it
goes behind a switch on the page for the owner to judge.

**Scale to the machine, never for everyone.** A fast machine keeps the full picture. A slow one
is found out by watching it, and given less.

## 1. Draw only when a picture is due

The largest saving by far. A scene left to the display's rate is drawn 240 times a second on a
240 Hz screen, for a ride that reads the same at 60, and goes on being drawn while nobody is
there.

The canvas runs with `frameloop="never"`. The `Driver` owns `requestAnimationFrame`, and on each
of the display's frames asks `drawGap` how long the scene may wait:

| State | Pictures | Constant |
|---|---|---|
| On the move, or within 2.5 s of the last touch | 60 a second | `CALM`, `TAIL` |
| At rest, someone there | 60 a second | `CALM` |
| Untouched for 10 s, or another window has the focus | 30 a second | `AWAY`, `ALONE` |
| Out of focus and untouched for 3 minutes, or reduced motion at rest | held still (one every 500 ms) | `HELD`, `LEFT` |
| The stage has something to show at once (a cut, a warm-up) | every frame | `busy` |
| Tab hidden or window minimised | none: the browser stops the frames | |

Details that turned out to matter:

- A gap is a **whole number of the display's frames** (every third frame at 180 Hz), or motion
  judders. `drawEvery`, `paceOf`.
- A slow machine is not handed every frame to count, so a picture is also due **by time**
  (`drawDue`), or it waits on frames that never come.
- The display's own frame gap is learned as the **least gap lately seen**, from frames on which
  nothing was drawn (`framePeriod`). A median read a 240 Hz screen as 80 Hz under load, and a
  slow card's own pace was once taken for the display's, which left it drawn flat out.
- A move is told **by touch, not by focus**: a window can be scrolled from under the pointer
  while another has the focus.
- Because pictures are not frames, **everything that moves takes its time from the scene's
  clock**. The clock stops when the scene holds and picks up where it stopped.

What was chosen, with each tried on the page: 60 a second while scrolling over 90 and 120, which
looked no different; 30 after ten seconds, not sooner, because a quicker drop was felt as a lag
on coming back to the page.

Measured on the big card at 4K: at rest about 44 to 52 W with the fans off, where it had been
drawn flat out. Scrolling fell from a mean of 96 W to 67 W, and its peak from 202 W to 139 W.

## 2. Keep what has not changed

The ray-marched clouds were most of the GPU's work in every picture. At rest (the scene's inputs
the same, within a tolerance, for three pictures) they are kept in a render target the size of
the canvas and pasted from it, and each picture reworks **a quarter of the rows**, dealt evenly,
so slow drift in the clouds still shows. (`cloudTurn` in `store.js` is the rule for whose turn it is.)

Spread the work evenly. Reworking all of the clouds every fourth picture gained nothing on an
integrated GPU, which slows its clock the moment a picture is light and then takes twice as long
over the heavy one. A quarter each picture did gain.

The same idea applies to anything costly that changes slowly: keep it, and renew a part a
picture.

## 3. Fit the machine, and let it recover

The `Driver` watches the mean time of pictures drawn at the usual pace (never those after a long
wait, and never those of a page change, which carry loads). When a machine cannot keep up
(`fitMachine`):

1. first the clouds take fewer steps (16 where the full picture has 34): compared side by side,
   this was chosen over a softer picture, the difference being hard to see;
2. then the canvas is drawn smaller, down to 0.6 of the display's pixels at the least (`fitDpr`).

Both are undone, in the reverse order and with a growing wait between tries, when the machine
shows it has room. A one-way drop was built first and replaced: one busy second at load would
have cost the whole visit its quality.

`lite` devices (a narrow window, or four cores or fewer) start with no shadows, no antialiasing,
a lower top resolution and the lighter clouds.

## 4. Do not make the browser redraw the page every frame

The scene's pictures and the frames the browser puts on the display are counted separately, and
the second is what the GPU pays for. Anything that changes on every frame makes the browser
composite the whole page at the display's rate, however rarely the scene is drawn:

- A pointer drawn on a small 2D canvas in a frame loop. It now rests 0.8 s after it last had
  anything new to show.
- An endless CSS animation (a bobbing "scroll" arrow). It now bobs twice in a 12 s cycle and
  holds still between. An animation costs nothing while its value holds between keyframes.

Count presented frames from a trace (`scripts/present.cjs`), not from the scene.

## 5. Keep the main thread out of the scroll

On a slow processor this was the larger cost, and it had nothing to do with WebGL. On every
scroll event the page wrote how far down the visitor was as a custom property on the element
that holds the whole page. A custom property is inherited, so every write had the style of
everything in the page worked out again.

Write such a value **on the elements that use it, and only when it has changed**.

| Page | Main thread a scrolled frame, before | After |
|---|---|---|
| Home | 1.22 ms | 0.44 ms |
| About | 0.80 ms | 0.39 ms |
| A case study | 0.57 ms | 0.26 ms |

With the processor slowed six times, an 8 s scroll of the home page was blocked for 7.1 s of it
before and 1.5 s after.

To find this kind of thing, trace with `devtools.timeline` and sum by event name
(`scripts/timeline.cjs`, `scripts/prof.cjs --ride`). Look at `UpdateLayoutTree` first.

## 6. The load

Smaller gains, none of which changes a number the GPU is given:

- Shaders are compiled in the background under the loader, and the scene is handed to the
  compiler twenty times a second while it waits, not on every frame.
- A kit is told how many vertices it will come to. Growing its lists by doubling wrote the world
  four times over (265,837 vertices in the reference world).
- Tables that are the same along every axis are worked out once (the clouds' noise block: 19.8
  ms to 4.8 ms, every byte the same).
- A cheap bounding-box test before a costly distance test, when placing things.
- The sky and the ground are drawn last, so what stands in front of them saves their pixels.
- No allocation in anything that runs on every frame.

Together the reference world builds in 88 ms where it took 110. On a slowed processor the time
to the scene appearing did not move outside the noise: the load is mostly the framework's.

## What a world costs

The world-building layer is cheap by construction, and stays cheap if these are kept to:

- **Everything built is one draw call**, however many parts (`BUILT`). Do not make a mesh a
  thing.
- **Anything repeated is instanced** (`SCATTER`): five hundred trees cost one draw call.
- **Terrain costs by its cells.** Four or five metres apart is plenty outdoors; halving the
  cell quadruples the vertices.
- **Each lamp of the world's own is paid for by every lit pixel.** A handful (the coffee shop
  has six, the night street seven) is fine; a street of forty wants the rest done as glow.
- **Glow costs nothing.** A part that gives light of its own (`glow`) adds one term to its
  colour and lights nothing else. Most of a night scene can be glow.
- **One sun casts shadows.** Indoors, bring it near and keep the range to the room
  (`SETTING.sunAt`, `shadow`), which also makes the shadows sharp.
- **The three shading styles cost about the same.** A custom material with several lookups per
  pixel does not: measure it.
- **The machine fit still applies.** On a machine that cannot keep up the canvas is drawn
  smaller and brought back; its first step (a lighter picture, `ride.light`) is a flag the world
  can read to draw less, and does nothing unless something reads it.

## Tried and thrown out

Do not spend time on these again without a new reason.

- **Marching the clouds at a lower resolution.** 40% cheaper, and the grain coarsened when
  magnified. A pixel change, not offered.
- **Reworking the whole cloud every Nth picture.** No gain on an integrated GPU (see 2).
- **Dropping to 30 or 20 a second after 3 s.** Felt as lag on coming back.
- **Guarding the notes' style writes** against unchanged values. No measurable gain.
- **Cutting page weight.** Nothing was found that could go safely.
- **Baking or pre-rendering the scene.** The ride depends on the window's shape and the scroll;
  the kept clouds are the part of this idea that worked.

## What the page cannot fix

A graphics card whose fans answer to load and not to heat will start them within seconds of any
scrolling, at any capped rate. At rest the page no longer starts them. That is the card's fan
setting, and the honest thing is to say so.
