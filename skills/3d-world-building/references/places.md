# Captured places: a scan in the world

A captured place is a real room, shop or garden, scanned with a phone as a gaussian splat and set
down in the world, ridden on the same rails as anything built. A splat is a cloud of soft,
coloured blurs, each with a size, a shape and a transparency; together they look like the place
did, light and all. The `place` kit (`kits/place`) draws them with Spark (`@sparkjsdev/spark`);
the `courtyard` example (`--world courtyard`) is a walled garden whose stand-in scan is computed
when the site is made, with the lane, the gate and the tea things built in code round it.

## When a scan is the right route

| The owner has | Route |
|---|---|
| A real place that is the point (a cafe's room, a guest house's garden, a studio, a shop floor), and can walk it with a phone | **A scan.** Nothing built looks like their own walls. |
| Photoreal pictures of the place, a drone film, or a path of fixed views and nothing else to show | **A film** (`references/films.md`). Frames are sharper than a scan, cost a weak machine nothing, and need no capture. |
| A place that does not exist yet, an idea, a product, a person | **A built world.** A scan can only show what was there. |
| A place they cannot scan (too large, too busy, private, gone) | A built world in its spirit, or a film of photographs. |

A scan earns its weight when the visitor should feel they stood there: looking round a real room
from inside it, at their own pace. It costs more than a built world in kind: a file of megabytes
to fetch, a sort of every splat in a worker while the view moves, and a lot of overlapping
transparent drawing on a phone. Mixed is often best: the scan for the room, built things for what
must move, take the theme's light, or carry a note (a sign, a door that opens, the counter's menu).

## Capturing

The owner captures it; the agent says how. What the apps say, as read on 4 December 2026:

- **Scaniverse** (Niantic Spatial): iOS (iPhone 13 or newer advised; LiDAR gives the best
  results), Android, and web. Processed in the cloud, which "typically takes a few hours", and the
  app must stay open until the upload is done. Exports splats as SPZ or PLY. A free tier of
  20,000 credits a month (about 10 minutes of scanning); the product is moving to organisations,
  and whether the older free app stays free is not stated. [A1][A2][A3]
- **KIRI Engine**: iPhone, iPad, Android and web, no LiDAR needed, free to start with paid tiers
  (limits not stated). Processed in the cloud; exports PLY, and has sphere, plane and brush crop
  tools in the app. [K1][K2][K3]
- **Polycam**: iOS, Android and a web splat tool that takes 20 to 200 photographs or a video. Its
  pages do not say which splat formats it exports. [P1][P2]
- **Luma**: its home page shows no splat capture today. [L1]

How to walk the place, from the apps' own advice:

- **Slowly.** "Move slower than feels natural": motion blur is the commonest cause of a bad
  scan [K3], and blur and shallow focus leave floaters (stray blurs in the air) [P2].
- **Round and at three heights.** Circle what matters at eye level, from above and from below
  [K3], and cover every angle the ride will see [P2]. Scaniverse adds scans to improve coverage
  [A3]. Walk the rails the site will ride: what the phone never saw, the visitor sees as holes.
- **Soft, even light.** "Soft and consistent beats bright and directional" [K3]. An overcast day
  outdoors; every light on indoors, blinds half down. The light is kept in the scan for good.
- **Still things.** Everything in frame ends up in the scan [K3]; people must stay still, and
  very transparent things and moving water are hard [K3]. Leaves in wind, a screen that changes,
  a passer-by come out smeared. Pick a quiet hour.

## Cleaning and cropping

Open the export in **SuperSplat** (superspl.at, free and open source, in the browser) [E1]:

1. Turn X-Ray off, select the floaters (the flood tool is made for isolated strays), delete, and
   look again from several sides [E5].
2. Crop to the place with a box or sphere volume: the street outside the window, the half-seen
   room next door and the fringe of thin blurs where the capture ended all go. What is left
   should be only what the rails look at.
3. Level it and set the floor flat if the app left it tilted, so `up` in the world file can be a
   plain "y" or "-y".
4. Export only what is visible: SuperSplat's exports hold visible splats only [E4].

**By script, when there is no one to drive SuperSplat.** `place-check.cjs` crops with boxes
given in the world's own metres, the frame of the PLACES line it prints (after `up`, `--scale`,
`--turn` and that line's `at`), so boxes are read off the same frame things are placed in:

```bash
node <skill>/scripts/place-check.cjs raw/shop.ply --room 6.4x4.2   --crop "-3.4,-0.1,-2.3,3.4,2.8,2.3" --cut "1.4,1.2,-2.2,1.9,1.9,-1.8" --out public/place/shop.spz
```

**The size comes first, and from the room.** A phone scan without depth has no true size, and
every box, every stop and everything built round it is in metres. Ask for the room's floor as
measured (a lease plan, an estate agent's sheet, a tape along two walls) and give it as
`--room 6.4x4.2`: place-check squares the walls, matches the longer measured side to the longer
scanned one, and prints the scale each side gives and the one it uses (their mean). Two sides
more than 3% apart are a warning: the measured room is not the scanned one, a side was taken
along a bay or a counter, or the scan bends. Only when nothing is measured, take a door in
`--walls` as about 2 m tall and give `--scale` from it; say in the handoff that the size is a
door's guess.

`--crop` keeps what is inside one box (the room, without the street through the window);
`--cut`, as many as needed, removes what is inside each (a face, a stray cloud). It prints how
many splats went and stayed. A PLY is written as a PLY with its rows as they were; any input is
written as `.spz` (SPZ version 2, gzipped; from a PLY it keeps the base colour and drops the
view-dependent colour, and says so). The splats keep the file's own frame, so the printed line
still places the result. Floaters scattered through the room are beyond boxes: that is
SuperSplat's flood tool, by a person.

**Look at the picture before believing a box, and again after.** `--view file.png` draws the
scan from above and from the side in the same world frame as the printed line, in the splats'
own colours, on a metre grid with labelled axes: the `walk` box in white, the crop in yellow
(dashed when it is only the suggestion), each cut in orange, and every splat a box would remove
in blue. Run it with no boxes to see the room and its tails, then with the boxes you mean to
use: blue on a wall you meant to keep, or a face outside the blue, means the box is wrong.

```bash
node <skill>/scripts/place-check.cjs raw/shop.ply --room 6.4x4.2 --view shots/shop-before.png
node <skill>/scripts/place-check.cjs raw/shop.ply --room 6.4x4.2 --crop "..." --cut "..." --view shots/shop-after.png
```

With a crop, `--view` frames the crop box and a quarter metre round it; without one,
`--extent "x0,z0,x1,z1"` frames that part of the floor plan (otherwise the picture takes in every
tail, and a room with a street through its window comes out small).

**Look at the walls, where people stand.** From above, a person by a counter is a smudge.
`--walls file.png` draws, in one picture on one metre grid, each wall of the room's box (the
crop's, when given) as seen from inside, the nearest metre and a half in front of it, and a slice
at standing height (1 to 1.9 m) from above. Each panel is named (north is -z, east +x), with a
scale bar of a metre. The door, the window, the person behind the counter and the portrait on
the wall are found there, and a `--cut` box is read off its grid: x and y from a wall's panel, z
from the slice.

place-check also points at two things to look at, and outlines them in cyan in both pictures:

- **Possibly a person**: an upright shape 1.4 to 2 m tall, standing clear of the walls, with the
  box that would cut it. A hint and no more: it can name a coat stand, a tall plant or a lamp,
  and it misses someone sitting, bending or leaning on a wall. Look at it in `--walls`, and cut
  it unless the person agreed (see Privacy).
- **Floaters**: a small cloud standing in the air, clear of every surface, with where it is and
  how many splats it holds. When a box round it would take nothing else, the line gives the
  `--cut`; when it would also take what stands round it (the books on the shelf behind), it says
  so, and the cloud is for SuperSplat's flood tool or left alone. Leaves, a hanging lamp or a
  plant read the same: look first.

## Making it small

- **Export SPZ.** About ten times smaller than the same PLY [S-spz]. SuperSplat writes SPZ 4 by
  default and SPZ 3 for older readers [E4]; Spark reads both (`.spz`), and SOG (`.sog`) [S4].
- **Crop before anything else.** Every splat outside the rails' view costs download and sorting.
- **Count.** Spark draws at most a budget of splats a frame by level of detail: by default 1M on
  Android, 1.5M on iOS, 2.5M on a desktop (`SparkRenderer`, in its source) [S5][S6]; its
  performance page gives 1 to 2 million for an Android phone and 1 to 3 million for an iPhone
  [S7]. A room cropped tight is usually well under a million. Past that, thin it in SuperSplat
  (decimation in its converter [E3]).
- **Spherical harmonics** (view-dependent colour) multiply the size: an SPZ with degree 3 holds
  45 more numbers per splat [S-spz]. A scan seen only from the rails rarely needs them.
- Run `node <skill>/scripts/place-check.cjs public/place/room.spz`: count, size on disk, which
  way is up, the turn that squares the walls to the axes and the room's size along them, a
  warning past a phone's budget, and the PLACES line to paste. A scan never stands square to
  the file's axes, so its plain bounds overstate the room: read sizes along the walls. Give
  `--room` (the floor as measured) or, failing that, `--scale` (from a door) and the line is
  right for it.
- **The room is where the splats stand thick.** A window or an open door lets the capture see
  the street, a garden or the next room: a thin tail of splats running metres past a wall.
  place-check measures the room by its dense body along each wall, prints its size there, and
  prints each tail apart ("thin tail beyond the room's +z side: runs 4.1 further, 5% of the
  splats"). The line's `at` and `walk` come from the body, and it suggests a `--crop` that
  takes the tails off. A tail under half a percent, or shorter than a tenth of the room, is not
  reported.

## Privacy

A scan keeps everything the phone saw, in more detail than a photograph, and anyone can fly
through it with another viewer. Before it goes on a site:

- **People**: staff, guests, a portrait on the wall. A person in a scan is cut out unless that
  person has agreed to be in it. The owner cannot agree for them: "she works for me, leave her
  in" is the owner's wish and not her consent. Ask for the person's own yes in writing, or
  capture when nobody is in, and delete any that remain (select and delete in SuperSplat, or
  `place-check.cjs --cut`; a scan cannot be blurred as a photo can). Say in the handoff who was
  cut, that a gap is left where they stood, and how they go back in if they agree.
- **Number plates**, house numbers, post on a table, screens, a whiteboard, a key cabinet.
- **A neighbour's window**, garden or doorway seen over a wall: crop it out, whatever the owner
  says about their own place.
- **Security**: the layout of a back office, alarms, a safe. The owner decides; the agent asks.
- The file in `public/` is downloadable whole. Crop what should not be seen rather than keeping
  the rails away from it: in SuperSplat, or with `place-check.cjs --cut` round it (look at the
  result in a picture: a box that misses an edge leaves part of a face).
- **Whose word decides.** The owner decides about their own place and their own things. They do
  not decide for a member of staff, a customer or a neighbour. Where the owner says "leave it
  all in" and cannot be asked again, cut the person and the neighbour's things anyway, keep the
  original out of the site and out of the repository (a folder the repository ignores), and put
  it first in the handoff: what was cut against their word, why, and what would put it back.
- **Keep it out.** A later edit that drops the uncut export back into `public/` undoes all of
  this in silence. Record what was taken out on the `PLACES` entry, so the tests fail if it
  comes back.

## Putting it in the world

**From the owner's scan, in one step.** For a new site whose scan is in hand:

```bash
node <skill>/scripts/new-site.cjs ../shop-site --kind place --scan ~/Downloads/shop.ply --room 6.4x4.2   --crop "-3.39,-0.19,-2.29,3.39,2.88,2.29" --cut "1.8,0.05,-1.25,2.8,2.05,-0.3"
```

The place kit's setup copies the file into the site's `raw/` (which the site's git ignores: an
uncut scan can hold a face) and never writes beside the original; runs place-check and prints
its report (the scale, the tails, any person and floater); writes `public/place/<name>.spz`,
cropped and cut as given (SPZ, several times smaller than a PLY); and records its PLACES entry
in `components/journey/world/scan.js`. With `--scan` the courtyard gives way to a bare room: the
scan on a floor slab, one home ride of four stops laid out from the scan's size inside its walk
box, an about page of two, and words that say what to replace. The courtyard's stand-in scan,
its maple, gate and lane, and its paper-card styles are not written. Run it once without
`--crop` and `--cut`, look at the report and at `place-check --walls` on `raw/`, then scaffold
again into a new folder with the boxes (or crop `raw/` by hand with `--out`, and paste the
printed line). What is then left is the site's own: the stops where a visitor would stand, the
words, what is built round the scan, the look.

By hand:

```js
// world.js, in a site with the place kit (node <skill>/scripts/add-kit.cjs . place, then npm install)
export const PLACES = [
  { splat: "/place/room.spz", at: [0, 0, 0], turn: 0, scale: 1, up: "y", walk: [[-3, 0.4, -2.5], [3, 2.4, 2.5]] },
]
```

The fields are documented at the top of the kit's `world/Places.js`.

- **What was taken out stays out.** A scan that was cropped or cut carries its boxes, as
  place-check printed them: `crop: [[x, y, z], [x, y, z]]` (what was kept) and
  `cut: [box, ...]` (what was removed), in the world metres of the entry. The kit's test reads
  the file in `public/` (SPZ versions 1 to 3, and PLY) and fails on any splat outside the crop
  or inside a cut, so an uncut export copied back over it later is caught. A scan in another
  format (SPZ 4, SOG, .splat) cannot be read by the test: it fails and says so; ship SPZ 3 or PLY.
- **`walk` is a box or a list of boxes.** A camera point is inside the walk when it is inside any
  of them, so a ride can come down a street, through the doorway and into the room without
  the box having to take in the walls either side:

  ```js
  walk: [
    [[-3, 0.4, 4.5], [3, 2.4, 12]],      // the street outside, built
    [[-0.6, 0.4, 1.8], [0.6, 2.2, 4.5]], // the doorway
    [[-2.8, 0.4, -1.7], [2.8, 2.5, 1.8]], // the room, scanned
  ],
  ```
 `up` is "y" for an SPZ
(y up) and usually "-y" for a PLY straight from training, which is y down [S-spz][S3]. A scan
from a phone without depth has no true size: measure one thing in it (a door is about 2 m) and
set `scale`. Spark is fetched only when PLACES lists a place: a site without the kit, or with the
kit and an empty list, fetches none of it. `splat` is a plain path under `public/`; the kit
hands it to Spark through `asset()`, so a site served under a base path finds it too.

How a scan sits beside what is built:

- **Light.** It keeps the light it was captured in. The theme's sun, sky and lamps do not reach
  it, and a palette change moves the page and the built things only. Set the theme's light to
  agree with the capture (the courtyard's `lichen` theme has a clear afternoon key for that).
- **An hour the scan was not made at.** When the owner wants dusk and the scan was made by day,
  and it cannot be captured again: the scan keeps its light, everything built round it (the
  street, the sky, the shopfront, the lamps) takes the hour asked for, and the handoff says so
  in a line and offers a second capture at that hour. Never lay a dark filter over a daylight
  scan and call it dusk: a room lit from its window by day reads as a dim photograph of noon.
- **A window or door cropped out is a hole to the sky.** Taking the street off a scan leaves the
  opening it was seen through: a bright gap of nothing, the sky colour behind it. Build what it
  should show, at the distance it stands (a pavement, the facing shopfronts, a garden wall), as
  the courtyard builds its lane outside the gate, and check it from every stop that looks that
  way.
- **Shadows.** It takes none and casts none. A built thing set on a scanned floor needs its own
  contact shadow built in (a dark soft disc) or it floats.
- **Depth.** Splats are drawn after everything solid and blend over it, depth tested: a built
  counter hides the scanned wall behind it, and a scanned branch shows over a built thing behind.
- **Fog.** The kit gives the splats the world's air, worked out at each splat's middle, so a scan
  fades into the distance with the built things round it.
- **Reduced motion.** The page cuts from one stop's picture to the next. A scan's splats are
  sorted for the view they are drawn from, and the sort for a new view lands some frames after
  the cut (a few hundred milliseconds on a machine with no graphics card): drawn before it, the
  room would come out thin or vanish. So under reduced motion the kit keeps the last picture on
  the screen until the new view's level of detail is chosen and its splats sorted, and only then
  draws it, at most two seconds later. While it waits, `<html>` carries `data-journey-settling`;
  a check comparing pictures after a cut waits for it to go.
- **Motion.** A scan cannot move: a door in it stays as it was captured. What should move is
  built and given to the moving kit (`kits: ["place", "moving"]`): the courtyard's gate leaves
  swing open as the ride walks up, and a leaf comes down onto the tray.
- **Drawing.** The stage draws only when a picture is due. Spark sorts the splats in a worker
  when the view moves and asks for one more picture when a sort lands: at rest, nothing is sorted.
  The stage still draws at rest while the world has life of its own (falling leaves, steam), and
  every such picture draws every splat again: a scan page's rest costs what its splats cost.
- **Lite.** On a weak machine (and when the stage finds the machine slow), Spark draws a smaller
  budget (`lite` in the PLACES entry) and cuts each splat off nearer its middle.
- **Notes.** A note's anchor is a point in world metres like any other, so it pins to a scanned
  thing: find the point by the scan's own bounds (place-check) and the PLACES `at`.

**A machine with no graphics card.** A software renderer (SwiftShader, llvmpipe, Microsoft's
WARP: a server, a locked-down office PC, a browser with its graphics card blocked) draws splats
on the processor, about 8 to 10 ms a picture for each thousand drawn. Measured with the
courtyard at 1280x720 (one stop to the next is the time shoot.cjs's scroll takes to arrive):

| splats drawn | one picture | one stop to the next |
| --- | --- | --- |
| none (built only) | 18-33 ms | 1.7-3.0 s |
| 8,000 | 51-58 ms | 1.7-3.3 s |
| 12,000 | 58-71 ms | |
| 15,000 | 82-88 ms | 1.7-3.5 s |
| 25,000 | 119-138 ms | 2.4-5.6 s |
| 50,000 | 234-492 ms | 4.2-10.8 s |
| 130,000 | 1.1 s | |
| 220,000 | 2.2 s | |

The stage takes at most a tenth of a second of the ride for each picture, so a picture slower
than that slows the ride itself. The kit therefore finds a software renderer itself and draws at
most 12,000 splats there, whatever `lite` says: such a visitor gets a softer painting of the
place, in time with the scroll, at about fourteen pictures a second at rest and twenty-eight on
the move. Nothing in `lite` needs setting for shoot.cjs either: under `JOURNEY_CPU=1` its Chrome
is such a renderer and gets the same 12,000, whatever `lite` is. A stop can take 3.5 s to
arrive there, so give it `--wait 4000`: with the default wait a picture can catch the ride
still on its way. `lite` is the budget for a phone or a weak machine with a graphics card
(400,000 when it is not given); set it lower when the room still reads at fewer, and look at a
picture with it.

**A picture at the cap is not evidence of how the scan looks.** At 12,000 splats a room is a soft
painting of itself: whether a face is still there, whether a crop left a fringe, whether the
books read, cannot be judged from it. For stills, `?splats=all` lifts the cap and the lite budget
and draws every splat, on any machine:

```bash
JOURNEY_CPU=1 node <skill>/scripts/shoot.cjs --route home --points "arrivals:0.5" --reduced --query splats=all --wait 4000
```

Take them with `--reduced`. At full count with no graphics card each picture takes a second or
more, and the ride moves at most a tenth of a second for each picture, so a moving ride crawls:
the courtyard's garden stop was still at the lane gate after 20 s. Under reduced motion the
ride cuts to the stop, and the kit holds the picture until the scan is sorted for it: the
courtyard's two stops (about 130,000 splats) and the bookshop's arrivals stop (about 216,000)
came out the same at 3 s as at 8 s, so `--wait 4000` is enough up to that size. Above it, take
one stop at two waits and compare. It is for pictures only: never link to it, and never leave it on a page a visitor opens.

## Rails inside a scan

- A scan is only good from where the phone was. Ride where it walked, at its eye height, looking
  the way it looked. From above, from behind a wall or from outside, a scan shows its holes and
  the inside-out backs of its walls.
- `walk` is the box the camera may move in, or a list of boxes (a street, a doorway, the room:
  see "Putting it in the world"). The kit's test samples every rail of every page (and its phone
  rail) and fails if any point is outside every box of every place. Make it the clean inside of
  the scan less a margin; reach outside it only where built things stand (the courtyard's box
  runs down the built lane).
- Close up, a scan goes soft: a splat is a blur, not a surface. Hold the closest stop at a metre
  or more from what it looks at, and let built things carry the close-ups (the courtyard's tray).
- Turn slowly. Each sort lands after the move that asked for it, so during a fast turn some
  pictures are drawn in the last view's order.
- The phone rail (`cameraPortrait`) obeys the same box.

## Traps

- **Judging a scan at the cap.** A picture taken with no graphics card shows 12,000 splats: a
  painting of the room. Take the stills that decide anything with `?splats=all` (above).
- **The back of the scan.** Every view that looks out of the captured space sees nothing, or
  the fringe where the capture ended. Crop the fringe; keep the rails looking in.
- **Floaters.** Stray blurs in the air near where the phone was, worst in a dim corner and on a
  plain wall. Clean them before tuning rails round them.
- **Glass, mirrors, water and screens** come out smeared or show a second room behind them.
- **Light baked in.** A scan captured at noon will not turn to evening with the theme. Choose the
  page's light to match it, or capture at the hour the site shows (and see "An hour the scan
  was not made at" above).
- **A cropped window.** A bright hole to the sky where the street was: build what it looks out on.
- **Scale unknown.** Phone scans without depth have no true size: ask for the room's measured
  floor (`--room`) before placing built things or notes, and a door's height only failing that.
- **Up unknown.** A PLY from training is often upside down in the world (y down): `up: "-y"`.
- **One big file.** A whole floor at full count is a long wait on a phone and a heavy sort; crop
  and thin it, or split it into rooms and list each (each is its own entry in PLACES).
- **People in it.** A face caught in a scan is caught for good; see Privacy.
- **A scan under the lens.** The effects kit's `lens` draws the scene into a picture of its own,
  and the hold that keeps a scan's last view up while the next one sorts has not been proved
  with it. Leave `lens` off a place page, or look at every stop with reduced motion before
  shipping it.

## Sources

Read on 4 December 2026.

- [A1] https://www.nianticspatial.com/products/capture
- [A2] https://www.nianticspatial.com/faq/scaniverse
- [A3] https://www.nianticspatial.com/capture/scaniverse-getting-started
- [K1] https://www.kiriengine.app/
- [K2] https://www.kiriengine.app/features/3d-gaussian-splatting
- [K3] https://www.kiriengine.app/blog/how-to-capture-3d-gaussian-splats-kiri-engine
- [P1] https://poly.cam/
- [P2] https://poly.cam/tools/gaussian-splatting
- [L1] https://lumalabs.ai/
- [E1] https://github.com/playcanvas/supersplat
- [E3] https://superspl.at/convert
- [E4] https://developer.playcanvas.com/user-manual/supersplat/editor/import-export.md
- [E5] https://developer.playcanvas.com/user-manual/supersplat/editor/editing-splats.md
- [S-spz] https://github.com/nianticlabs/spz (README and src/cc/load-spz.cc)
- [S3] https://sparkjs.dev/docs/loading-splats/
- [S4] https://sparkjs.dev/docs/splat-mesh/
- [S5] https://sparkjs.dev/docs/spark-renderer/
- [S6] https://sparkjs.dev/docs/lod-getting-started/
- [S7] https://sparkjs.dev/docs/performance/
