# Films: frames played by the scroll

A film page has no 3D scene. Its backdrop is a run of still frames (from a render, a video or a
baked ride) drawn on a flat 2D canvas, one frame for each point of the scroll. The `film` kit
(`kits/film`) draws it; the `film` example (`--world film`) is a whole site of them. A page of
films needs no WebGL and never fetches three.js.

## When a film beats a live scene, and when it does not

A film is the right backdrop when the picture matters more than the steering:

- **Photoreal.** Real footage, a path-traced render, a place filmed with a drone: frames hold any
  amount of light, glass, fur and smoke, and a weak machine shows them as well as a strong one.
- **Weak machines.** In one measured case, on an integrated graphics chip, a film played at the
  display's full rate where a live scene of the same shot ran at 18 to 30 pictures a second, and
  it streamed 25 MB as the visitor went where the live scene needed 57 MB before its first picture.
- **A fixed path.** The visitor goes down the page and back up. If that is all the ride does, a
  film of it loses nothing.

A live scene is the right one for anything the visitor steers or that answers them: looking
around with the pointer, something that turns when it is dragged, a choice that changes the
world, a scene that lives on its own while the visitor reads (water, a flag, people walking:
a film holds still while the page does). Mixed sites work: a film on one page, a live scene on
the next (`--kit film` on any world). Only pages whose journey has `film` set use the kit.

## A film page

The journey (see `components/journey/film/frames.js` for every field):

```js
film: {
  frames: "/film/home/{n}.webp",     // {n}: 0000, 0001... or a list of the files' addresses
  count: 240,
  size: [1920, 1080],
  half: "/film/home/half/{n}.webp",  // a weak machine, and one with no WebGL, takes these
  portrait: { frames, half, size, crop, fit, poster },   // a phone's own set (Phones, below)
  focus: [0.6, 0.5],                 // the point kept in view when the window cuts the frame
  poster: "/film/home/poster.webp",
  at: [[0, 0], [0.7, 0], [1.3, 80], [1.85, 80], [2.3, 160], ...],
},
stops: true,                         // one gesture, one section (below)
```

Addresses are written from the site's root ("/film/home/..."). Where the site is served under a
sub-path (next.config.mjs `basePath`), the stage and the poster put it in front through
`components/journey/asset.js`; the journey stays as it is.

`at` says where the film stands along the ride: `[t, frame]` keys in order, `t` counted in
beats from the top of the page. Two keys on one frame are a hold, where the visitor reads; the
film runs evenly between keys. Hold across the middle of every beat (`t = 0.5, 1.5, ...`): that
is where a section stop lands and what reduced motion shows, and the kit's tests check it.

The page file renders `<FilmPoster film={HOME.film} />` before the route. The poster is a real
`<img>` in the server's HTML, so the first picture arrives with the page and is its largest
paint; the canvas covers it once its first frame is drawn.

The poster is the frame the page opens on: the frame at `t = 0` of this journey, `at`'s first
key. For a home page that starts the film it is frame 0, which film-frames.cjs makes
`poster.webp` from. A second page that rides the same frames from frame 90 opens on frame 90, so
its poster is frame 90: name that frame's own file (`poster: "/film/home/0090.webp"`, and
`"/film/home/portrait/0090.webp"` for the phone's), or make the posters from it with
`film-frames.cjs --poster 90`. The kit's tests fail when a poster is a frame other than the one
the page opens on (a frame's own file by its number, a made poster by `film.json`).

### Two pages, one film

Settings two pages share (the frames, sizes, sets, posters, a `hold` helper) go in a file of
`journeys/` whose name starts with an underscore, which is not taken for a page:

```js
// journeys/_film.js
export const FILM = { frames: "/film/home/{n}.webp", count: 300, size: [1920, 804], half: "/film/home/half/{n}.webp", portrait: { ... } }

// journeys/home.js                                // journeys/about.js
film: { ...FILM, poster: "/film/home/0000.webp",   film: { ...FILM, poster: "/film/home/0090.webp",
  at: [[0, 0], [0.7, 0], ...] },                     at: [[0, 90], [0.7, 90], ...] },
```

Not `journeys/film.js`: every other `.js` file there is a page.

### The theme on a film page

A film page draws no light of its own. Of a theme, it uses the colours (copy, panels, header,
footer, buttons, the night under a short picture on a phone) and, of its looks, only two
things: `ui`, which sets the copy's tone at each point of the journey's `daylight` (light copy
over a dark frame, dark over a light one), and the veil the next page fades up through (the one a
visit opens on has its poster to show, and no veil). Sky, sun,
fog, glow and the scene's `style` change nothing a visitor sees, so one look is enough: write
`daylight` to follow the film's own light, so the copy stays readable over it.

## Where frames come from

```bash
# a video (ffmpeg on the PATH) or a folder of stills, in name order
node <skill>/scripts/film-frames.cjs ride.mp4 --out public/film/home --count 240 --half --portrait 9:16 --focus 0.6,0.5
```

It writes the frames at `--width` (1920 by default, never enlarged), a half-size set, a set cut
for tall windows, the posters, a `film.json` with the bytes of each set, a contact sheet of every
nth frame beside its phone cut (in `.journey-check/`, not served), and prints the lines to paste
into the journey. Run it from the project's root (sharp comes with Next).

- **Black bars.** A "cinematic" export is often letterboxed: a 2.39:1 picture inside a 16:9 file,
  black above and below (pillarboxed: black at the sides). film-frames looks for bars in every
  source and prints the picture's true size. `--crop auto` cuts them off; `--crop x,y,w,h` cuts a
  box of your own. Without `--crop` it makes the frames with the bars in, and says so in a
  WARNING line before and after everything else: a page lays frames edge to edge, so bars would
  show on every screen. After a crop, everything is of the cropped picture: `size`, `--focus`,
  the phone cut, and the `[u, v]` a note is pinned to.
- **The poster** is frame 0 unless `--poster n` says otherwise (see A film page).
- **Your frames replace the example's.** A site made with `--world film` starts with the
  example's drawn frames in `public/film/home` and `public/film/about`, and its `about` page.
  Delete those folders (and the about page's journey, route and page file, if the site has no
  second film) when the owner's frames go in; nothing else removes them.

- **A render** (Blender, any 3D package): render the camera move as a numbered image sequence
  and give film-frames the folder. Render at the size of the largest set, or larger for a sharp
  phone cut. Motion blur on, as a film camera has it.
- **A video**: real footage, a screen recording, an animation. Steady camera moves read best;
  a cut in the footage is a jump on the page. Shoot or export at a high bitrate: every frame is
  seen held still.
- **A baked ride**: any live journey of a running site, frame by frame, with the scene's clock
  pinned. A film for machines that cannot run the scene, or a clip for a launch post:

  ```bash
  node <skill>/scripts/hook.cjs                 # the measuring hook, then build and start
  node <skill>/scripts/bake-ride.cjs --route home --frames 240 --size 1920x1080 --out bake/home --video ride.mp4
  node <skill>/scripts/film-frames.cjs bake/home --out public/film/home --half
  node <skill>/scripts/hook.cjs off             # and build again
  ```

  It steps the timeline evenly from the top of the page to its foot, and waits at each frame
  until the camera and the light have come to rest, so the live page's spring does not smear one
  frame into the next. The scene's clock is pinned and moved on by hand in fixed steps, so the
  spring takes the same steps on every run; the world's own life (water, steam) moves on by the
  time each frame takes to settle. It prints the `at` keys for an even film; holds at the beats
  are yours.

## Sizes, formats and budgets

- **How many frames.** Enough that a move steps no more than a few pixels of picture at a
  time. Count the scroll a move takes: a run of 0.6 beats of 135vh on a 900 px window is about
  730 px of scroll. The example gives such a run 48 frames, about 15 px of scroll a frame, which
  suits its slow paper layers; a fast camera move needs more. Judge it by scrolling (below): too
  few frames step, and the kit never fills a gap by fading one frame into the next.
- **Format.** WebP at quality 80 by default; AVIF (`--format avif`) is smaller and slower to
  encode; JPEG is the fallback. What a frame weighs depends on the picture: a synthetic test
  video came to 53 kB a frame at 1920x1080 and 16 kB at half size, and the example's paper
  theatre, which is all fine texture, to about 180 kB and 65 kB. film-frames prints the real figure for
  your frames: read it.
- **Budget.** Aim for under 25 MB for a page's full set and a third of that for its half set.
  Frames are fetched in an order that makes the whole film scrubbable early (the poster, the
  frames the beats hold on, then every 8th, 4th, 2nd and the rest, nearest the visitor first),
  six at a time, so nothing waits for the whole film.
- **Memory.** The kit keeps at most about 200 MB of decoded pixels (24 frames at 1920x1080,
  48 at half size) and decodes three at a time (a drawing, SVG, one at a time), ahead of the
  visitor in the way they are going.
- **Phones and weak machines.** In `lite` and with no WebGL the half set is taken, drawn at one device
  pixel: about a third of the bytes. A frame the film rests on is then fetched whole and laid over it,
  so that what is looked at is sharp and only what moves is not. That is about one more file a beat, and
  none where the visitor has data saving on. Make the half set.

## Section stops

`stops: true` on a journey makes each gesture carry the page to the next beat's reading
position, and the film plays the move at its own pace (at most `pace` frames a second, 40 by
default, faster the further behind it falls). The browser's own scroll snapping (in the engine's
`journey.css`) brings keys, the scrollbar, links, Tab and touch to rest on a stop; the wheel is
taken by `JourneyPage.js`, because snapping returns a small wheel or trackpad move to where it
began. Zoom, sideways scrolling, a panel that scrolls itself and everything under reduced motion
are left alone. Nothing traps the visitor: End reaches the footer, a link to a beat lands on it,
and a changing window height (a phone's address bar) leaves the page at its beat.

Stops suit pages of a few beats that each say one thing. A long page of reading is better
without them.

## Notes

A note on a film is pinned to a point of one frame: `anchor: [u, v]`, 0 to 1 across and down
the full frame (not the window; the kit works out where that point is on any window shape and on
the portrait set). Show a note only while the film holds on one frame (`from` and `to` inside a
hold): a note on a moving frame slides off what it names. The kit's tests check this. Keep notes
away from the side the copy sits on; on a phone the note moves along its line to stay on screen,
and fades when its point is cut off.

## Phones

A 16:9 frame on a 9:19 phone shows a third of its width; a 2.39:1 one a quarter. On a phone the
copy also covers the lower half of the window. A phone gets a set of its own (a `portrait` set,
with its own poster, picked by a `<source media>`), by one of three routes. Fixed footage that
cannot be shot or rendered again is the common case: the first two routes are for it.

1. **A 9:16 cut** (`--portrait 9:16`): the frame cut to the phone's shape, covering the screen.
   For a 16:9 picture whose subject stands in the upper half and holds still or moves little.
   The copy covers the lower half of it.
2. **A shorter cut at the top, the copy below** (`--portrait 4:5 --fit top`): a cut nearer the
   picture's own shape, laid full width at the top of the phone; the rest of the screen is the
   theme's night (`--j-night`), where the copy sits clear of the picture. For a wide, short
   picture (2.39:1, 2:1), and whenever a 9:16 cut would lose the subject or show a sliver of it.
   Nothing of the page's colour is baked into the frames: the canvas and the poster both lay the
   set at the top, and the night is the page's.
3. **A set rendered for the phone**: a taller frame drawn or rendered for the phone with more
   ground or water under the subject, laid from the top (`focus: [0.5, 0]`, `crop` reaching
   past 1 where it reaches below the frame). Only where the film can be made again: a render, a
   drawing, a baked ride. The example draws such a set (film/draw.cjs, the `tall` stage of each film).

**A cut that follows the subject.** One focus holds one place, and a camera that pans moves the
subject through the frame. Give `--focus` keys, `"frame:x[,y] frame:x[,y] ..."`, with frames as
numbered in `--out`: the cut keeps that point in its middle (as far as the picture allows),
straight between keys, and jumps where two keys are neighbouring frames (a cut between shots):

```bash
# a pan past a tree from x 0.82 to 0.68 over frames 0 to 74, then a shot whose subject is at 0.3
film-frames.cjs yard.mp4 --out public/film/home --crop auto --half --portrait 4:5 --fit top \
  --focus "0:0.82 74:0.68 75:0.3 119:0.4"
```

The journey's `portrait.crop` is then keyed by frame (`[[frame, x0, y0, x1, y1], ...]`) and the
kit places the phone cut, and every note on it, frame by frame: a note pinned by `anchor` stays on
its subject on a phone. The contact sheet shows the cut of every shot before a page is built.

**Sharp or soft.** film-frames says how large the phone set came out and how wide a 390x844
phone shows it. Below about twice that width in pixels the picture is enlarged on the phone and
looks soft; it says so and what would fix it (a larger source, or a cut that shows more of the
picture smaller). A phone cut of a 1920-wide film is about 450 to 650 pixels wide, so it is soft
on a phone; a 4:5 cut of a 3840-wide film is about 1290 wide, and sharp.

Compose for both windows: the subject near the focus, nothing that matters at the far edges. A
note whose point the phone's copy covers is marked `wide: true`, and shows on a wide window only.

## In-between frames: true motion, never cross-fades

Every frame shown is a real frame of the film. When the scroll runs ahead of what has loaded,
the kit shows the nearest frame it has (behind, in the way the visitor is going) and catches up;
it never blends two frames. A cross-fade between two different camera positions is a double
exposure, two half-pictures of everything that moved, and it reads as a fault at once. If a film
looks jerky, it has too few frames for its move: make more, or make the move slower and
shorter, rather than smoothing it in the browser.

The same holds for making frames: a render or a bake makes every frame from the scene itself.
An interpolating tool (optical-flow frame doubling) smears edges and makes things that cross
each other melt. Use it only where nothing crosses anything.

## Checking a film: by scrolling, not from stills

A frame that looks right alone can still be wrong on the page: a jump where two shots meet,
a note sliding while the frame moves, a hold that ends before the copy is read, a phone cut
that loses the subject half way through a move. Check the page as it is used:

- look at film-frames' contact sheet first: the phone cut of every shot, before a page is built;
- shoot every beat at several points (`shoot.cjs --points`), at a desktop and a phone size,
  and look at the sheets in order as a strip: the motion should read as one move;
- with stops on, `shoot.cjs --stops` wheels down one notch at a time and takes a picture where
  the page comes to rest: those are what a visitor reads over (`--points` pictures scroll
  positions, which on a page with stops are not where it rests);
- check reduced motion: the page scrolls freely and the film shows only the frames the beats
  hold on;
- `finalcheck.cjs` waits for the film's first frame, checks it is drawn on the move (at rest a
  film draws nothing, by design), and says whether three.js was fetched: on a page of films alone
  it must not be.
