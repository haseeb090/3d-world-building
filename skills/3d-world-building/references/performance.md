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
| Out of focus and untouched for 3 minutes, or within one reduced-motion beat | held still (one every 500 ms) | `HELD`, `LEFT` |
| Reduced motion: a new beat, a preference changed, something chosen or dragged | next frame, with the world clock fixed | `still` |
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
so slow drift in the clouds still shows.

Spread the work evenly. Reworking all of the clouds every fourth picture gained nothing on an
integrated GPU, which slows its clock the moment a picture is light and then takes twice as long
over the heavy one. A quarter each picture did gain.

The same idea applies to anything costly that changes slowly: keep it, and renew a part a
picture.

**The shadow map** is the same idea at no cost to the picture. Every picture drew the whole world
a second time, into the sun's shadow map, though at rest nothing in it had changed. It is now
worked out again only when something it depends on changes: where the sun stands, how far its
shadows reach, something growing in, a part posed by the ride, or a page that brings things of
its own, which may move (`world/Scene.js`). At rest that is never. On the move the ground it covers
goes a thirty-second part of its width at a time, a whole number of its dots: an edge of shadow lies
where it lay, and does not crawl. Scrolled from top to bottom in twelve seconds the valley drew 679
pictures and worked its shadows out for 389; at a reading pace, far fewer. The saving has not been
measured in watts yet. Prove it with a frame comparison whenever the scene's lighting changes.

## 3. Fit the machine, and let it recover

The `Driver` watches the mean time of pictures drawn at the usual pace (never those after a long
wait, and never those of a page change, which carry loads). When a machine cannot keep up
(`fitMachine`):

1. first the lighter picture (`ride.light`, which `Air`, `Picture.js` and the scene read): in the
   starter the air draws half its points, the mirror is not drawn, the finishing passes that cost
   the most (small corners, the sun in the air, the lens) are left out, and the shade where
   things meet stops being read (it fades out
   over a second, and back when the machine has room; the darker foot of a scattered thing and
   the sky's sheen stay, which cost nothing; what a graphics chip gets back for it has not
   been measured, and the processor gets nothing back, since it works through both sides of
   a branch); on the first site the clouds took
   16 steps where the full picture had 34.
   Compared side by side, it was chosen over a softer picture, the difference being hard to
   see;
2. then the canvas is drawn smaller, down to 0.6 of the display's pixels at the least (`fitDpr`).

Both are undone, in the reverse order and with a growing wait between tries, when the machine
shows it has room. A one-way drop was built first and replaced: one busy second at load would
have cost the whole visit its quality.

**Slow means slower than the display.** A display held to thirty a second (an iPhone in Low
Power Mode, a browser saving energy) has every picture take 33 ms with the graphics card idle.
Read against a fixed 25 ms, that gave a machine with nothing wrong with it the lighter picture and
then a softer one. Slow is now later than the display's own pace (`slowAt`), and a test holds
it. This was found by reading the code, not on a phone: confirm it on one.

`lite` devices (a narrow window, or four cores or fewer: every phone) start with the lighter
picture. It is drawn as the full one is, in light brighter than a screen, with smoothed edges, bloom
and the same exposure, and leaves out what costs a small graphics chip the most: a mirror, the small
corners, the sun in the air, the lens, and glass that bends (it is a clear skin with the light on it).
Its shadow map is half as wide, worked out for every third picture at the most and read four times a
pixel in place of nine; the shade where things meet is read twice in place of four times; half the air
is drawn, a third of the near grass, and the lighter shape of anything that has one (`lite` in its
`SCATTER` entry); and the canvas starts at one and a half pixels to the page's one. What each part
costs on a phone has not been measured: the governor above is what keeps a slow one moving.

**A browser with no graphics card** (one that draws WebGL on the processor: SwiftShader, llvmpipe,
WARP) is given less again (`plainPicture` in `renderer.js`): the world straight to the screen, with
no shadows, no bloom, no shade worked out round things, plain fog with no air lying low, no light
seen in the air. The last three alone, paid for at every pixel (SwiftShader, 1280 by 720), took
a cafe from 22 pictures a second to 18, a valley from 22 to 19 and a factory from 17 to 13.
Without them such a machine draws as fast as it did before they existed. `?render=lite` on
the address asks for the lighter picture as a phone has it, with all of them, so that one can
be looked at and timed on any machine; that is the figure to watch when a world adds beams
or sets `mist` high. What a phone's own graphics chip loses to them has not been measured:
measure it (`devices.cjs`, `pace60.cjs`) before promising a pace on phones. The flag is settled before the canvas is made, because
every shader is written for it.

## 4. Do not make the browser redraw the page every frame

The scene's pictures and the frames the browser puts on the display are counted separately, and
the second is what the GPU pays for. Anything that changes on every frame makes the browser
composite the whole page at the display's rate, however rarely the scene is drawn:

- A pointer drawn on a small 2D canvas in a frame loop. It now rests 0.8 s after it last had
  anything new to show.
- An endless CSS animation (a bobbing "scroll" arrow). The starter's cue fades in once and then
  holds still: an animation costs nothing while its value holds.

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
  compiler twenty times a second while it waits, not on every frame. What a design draws for
  itself goes with them (`world/once.js`). The first drawing with a shader that is not ready holds the
  page until it is.
- A builder that fills typed arrays is told how many vertices it will come to: growing its lists
  by doubling wrote the first site's world four times over (265,837 vertices).
- Tables that are the same along every axis are worked out once (the clouds' noise block: 19.8
  ms to 4.8 ms, every byte the same).
- A cheap bounding-box test before a costly distance test, when placing things.
- The sky and the ground are drawn last, so what stands in front of them saves their pixels.
- No allocation in anything that runs on every frame.

Together the first site's world builds in 88 ms where it took 110. On a slowed processor the time
to the scene appearing did not move outside the noise: the load is mostly the framework's.

Two things about how the load is scored:

- **Largest Contentful Paint times the largest text on the first screen**, not the canvas (a
  canvas is not a candidate). Text held at opacity 0 does not count until it shows, so a lede
  that arrives after the headline adds that delay (the starter's comes 80 ms after it). Where
  search ranking matters, let the lede arrive with the headline. Read it with a
  `largest-contentful-paint` PerformanceObserver on a throttled phone profile, before and after.
- **Judge speed by field data, not by PageSpeed's ride score.** The ride draws WebGL on the
  processor (SwiftShader), where the first picture alone can block for most of a second, a cost
  no visitor with a graphics card pays. Such a browser now gets the light scene from the start.

## What a world costs

The world-building layer is cheap by construction, and stays cheap if these are kept to:

- **Everything built is one draw call**, however many parts (`BUILT`). Do not make a mesh a
  thing.
- **Anything repeated is instanced** (`SCATTER`): five hundred trees cost a few draw calls.
- **Plants are drawn no finer than they are seen** (`world/thin.js`). Those trees are still four
  million triangles, most of them a small part of a dot. So the further off a plant stands, the fewer
  of its leaves are drawn and the wider each one is, by degrees, and a mirror and the shadows take
  fewer again. It is done by itself for anything that sways and there is enough of (60,000 triangles
  in all), from its triangles alone, so a tree of your own making gets it too. The heaviest picture of
  the valley on the move went from 13.5 million triangles to 7.8 million, and side by side the two
  cannot be told apart. What it buys in time on a slow chip has not been measured.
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
  can read to draw less. The air reads it and draws half its points.
- **Air is one draw call a set** (`AIR`): a few hundred to fourteen hundred points, moved on the
  GPU, never by the CPU. Keep them small on screen: a point close to the eye is a blot of
  overdraw, which is why they fade out near it and are never drawn larger than 48 pixels.
- **Moving water costs a few sums a pixel of water**, and nothing on the CPU.
- **Models and photographs**, when a brief brings them, are made small before they reach the
  page: textures resized to what is seen and turned to WebP, then the geometry
  meshopt-compressed (the commands, in order, are in `owner-material.md`). `optimize` with
  its defaults also simplifies and joins, and so changes the look. `ASSETS` loads them with
  three's `MeshoptDecoder`, under the loader, and compiles each before it is shown. WebP and
  JPEG make only the download smaller: on the GPU a 2048² texture is about 22 MB with its
  mipmaps, so a model that brings many large ones wants them at 1,024 or less, or in KTX2
  (a `KTX2Loader` with its transcoder copied into `public/`, never fetched from someone
  else's server), which cuts that four to eight times.
- **The finishing of the picture** (`world/Picture.js`) is paid for by the pixel, whatever the
  world holds. The world is drawn into a target of its own with four samples a pixel, then: small
  corners at half size, the sun in the air at half size (only where `picture.shafts` asks), the
  lens at half size (only where a journey has a `lens` with some blur), the bloom from half size
  down, and one pass at full size to expose and grade it. The lighter picture has the four samples,
  the bloom and the last pass. What each costs on an ordinary laptop's chip, or a phone's, has not
  been measured yet.
- **A mirror** (`MIRROR`) is the whole world drawn again, at half size unless `scale` says more.
  Give one to a page whose floor is worth looking at, and keep what stands far off out of it.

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

## Looked at and left

Checked against this engine in a review of current practice (2026-11), and not worth building:

- **`compileAsync`.** The `Driver` already hands the scene to the compiler and asks each program
  whether it is ready, which is the same thing done by hand, and covers a page's own things.
  (`drawOnce` does use it, for what is drawn once and is no part of the scene.)
- **drei's `PerformanceMonitor` and `AdaptiveDpr`.** The machine fit does more: it lightens the
  picture before it softens it, and gives both back.
- **Drawing in a worker (OffscreenCanvas).** The frame loop places the notes in the page on every
  picture, which a worker cannot do.
- **WebGPU.** Supported by the major browsers now, but three's `WebGPURenderer` does not run
  `onBeforeCompile`, which every material here relies on: a rewrite, for no measured gain.
- **`BatchedMesh`.** It could cull the parts of the world that one merged mesh never culls; no
  one has measured that against one draw call.
- **`prefers-reduced-data`.** No browser ships it, and a world made in code downloads little.

## What the page cannot fix

A graphics card whose fans answer to load and not to heat will start them within seconds of any
scrolling, at any capped rate. At rest the page no longer starts them. That is the card's fan
setting, and the honest thing is to say so.
