# Copy motion: making the words arrive as well as the world

Once the world moves well, the copy over it usually reads as captions. The scene changes all the
time, but each block of text just scrolls up on a still panel, so the eye stays on the scene and
skips the words. This file covers giving the copy its own entrances, in the world's own hand,
without the cost or the noise that usually comes with "scroll animations".

Read it when the owner says the content feels flat or boring next to the journey, or before
adding any motion to text. Everything here is method. What the motion looks like (its marks, its
tempo, its colours) is designed for each site from its own brief, like the rest of its look
(`world-design.md`), and never carried over from another site built with this skill.

## The three rules

1. **Use the world's own hand.** Each site already has a way its notes are drawn (`world-design.md`,
   "Type and marks"). The copy is marked in that same hand, so the words and the world speak one
   language. Do not bring in a second motion language, and take the mark's colour, weight and
   texture from the world's own notes and materials, never from a preset.
2. **One moment per block.** Each panel gets one entrance when it first arrives, then holds still
   so it can be read. Choose one way for headings to arrive and use it on every panel of the site.
   At most one mark per panel, on the phrase that carries the point, and about one or two marks a
   page, or they become noise.
3. **Nothing keeps running.** Every effect plays once and stops. A CSS animation that is still
   running, even out of sight or between keyframes, makes the browser recalculate style on every
   display frame, which costs a slow phone tens of milliseconds a second. Check
   `document.getAnimations()` after the entrances: nothing should be left running.

## Finding the hand

Start from what the world already is. The pairs below are a vocabulary to design from, not
choices to copy; a brief that points elsewhere wins.

| The world's notes are | A key phrase can be | A heading can arrive by |
|---|---|---|
| Chalk (a café board, a schoolroom) | chalked under, boxed, ticked | a quick chalk wipe across each line |
| Brush and ink (a temple approach, a garden, terraces) | one brush sweep under it, a seal stamped beside it | brushed in from one side, slowly |
| A museum or gallery label (a collection, a history) | a hairline rule drawn, a small numbered tag | settling into place like a label set down |
| A technical callout or blueprint (a workshop, a factory line, a harbour's cranes) | a dimension line, a bracket, a leader line to it | construction lines first, then the type |
| Stencil, paint and tags (a street, a dock, a warehouse) | a painted stripe, a stencilled tag, a crate stamp | stamped down, with a slight overshoot |
| A screen or instrument readout (orbit, a control room, under the sea) | a reticle closing on it, a scan bracket | lit line by line, a short fade |
| Signs that give light (a street at night, a fairground) | lit behind like a sign coming on | warming up to full, steadily |
| Pins, string and map marks (a map table, a board game, a route) | pinned, a route line run to it | set down piece by piece |
| Handwriting and drawn arrows (a field journal, a studio) | underlined, ringed, struck through, given an arrow | rising line by line, or written on |
| Engraving and etched plates (inside a watch or an engine, a model on a table) | an etched rule, a small plate beside it | etched in from left to right |
| Nodes and pulses (a network made visible, a cloud of things, islands in the air) | a node lit, a pulse run along a link to it | lit in order along a line |
| Dates and stamps (a day, a year, a building going up, a lifetime of a product) | a date stamped beside it, a tick on a timeline | set in time order, one after another |

Whatever the hand, light never strobes and nothing flashes more than once: a sign comes on in one
smooth rise.

## How it is built (no library)

All of this is a small module run when a page mounts, plus one stylesheet.

- **Nothing is hidden until the script has run.** The script sets an attribute on the page's
  main element (for example `data-motion`), and every "waiting" rule is scoped under it. A page
  whose script fails shows all its copy, with its marks in their finished state. Set it last,
  once every observer has been made: made first, it hid copy that a throwing observer then never
  showed.
- **Every root margin has its units**: `"0px 0px 8% 0px"`, never `"0 0 8% 0"`. A bare number
  throws when the observer is made. One test build did that with the attribute already set, and
  every copy panel of the site stood empty; only looking at its frames found it.
- **Arrival is detected once per panel, just before it comes into view.** An IntersectionObserver
  uses a positive bottom root margin (about 8%) and a threshold of 0, and each panel is unobserved
  once it has arrived. An entrance is triggered once, not scrubbed, so scrolling back up shows
  still text.
  - A negative margin (waiting until the panel is well inside the window) looks fine on a slow
    scroll and broken on an ordinary one: at about 1,100 px a second the panel slides in empty
    and stays empty for half a second, and an empty panel is the loudest thing on screen. Capture
    a steady wheel scroll frame by frame to see it; a scroll that jumps beat to beat hides it.
  - As the page opens, a panel lying in that margin just under the fold (often the first one
    after a full-screen title) would arrive under the loader and be found already in place. Let
    it arrive only once it is scrolled into sight: a second observer with a bottom margin of -1px.
- **The opening title is not observed.** It arrives with the page. Its mark waits until the page
  loader has gone, or it is made where nobody sees it.
- **The mark waits until the panel is reached, not until it arrives.** In the starter's journey
  (tall beats, each with a sticky panel), a panel's top edge shows at the foot of the window half
  a screen before it settles where it is read, while the previous panel is still being read.
  Marks started at arrival had played out by then and looked printed on: on a reader's scroll
  (wheel bursts with pauses), more than half the panels of one home page had every mark finished
  before they were reached. Split the two:
  - The heading and the body still come in on arrival, so a panel is never seen empty.
  - The mark starts once the panel is reached, a beat after (about 150 ms): its top past the
    middle of the window (an observer with a bottom root margin of -50%), which is about where the
    starter changes beat (`JourneyPage.js`). The starter docks the copy as a sheet at the foot of a
    phone, and a short sheet rests below the middle, so on a phone a panel is also reached when
    it is docked, wholly in sight (a bottom margin of the dock's offset, threshold about 0.98).
  - It waits for the heading to have landed too, so a panel reached at once (a link to it, a
    quick flick) has the heading arrive first and then the mark.
  - The reach observers start only once the loader has gone, so nothing is marked under it.
  - Test it with a script that scrolls like a reader and, as each panel's top passes the middle,
    counts its marking animations already `finished`. It should be none.
  - A moment of several steps must also finish while the panel is still in view. Measure how long
    a reader's scroll keeps the panel there after it is reached, and keep the whole sequence well
    inside that, about half of it, each step overlapping the last so it reads as one movement.
    Spread wider, the last step lands as a phone's sheet scrolls away.
- **Add nothing to the page when a panel arrives.** Put every element the entrances need into
  the page in one batch as it opens, under the loader, once the fonts have loaded
  (`document.fonts.ready`). After that, an arrival only changes attributes. A page with `:has()`
  rules anchored high up (a body that styles its header by what the page holds is common) makes
  the browser restyle the whole document for every element added or removed anywhere beneath.
  - Splitting each heading as it arrived and joining it up after it had landed cost one build 16
    extra whole-page restyles in a single scroll of the home page.
  - The trace names the reason "Affected by :has()", with `allDescendantsMightBeInvalid` on the
    body.
- **If headings arrive line by line, set them in lines, not words.** Split the heading into words
  just long enough to find the line each sits on: group by `getBoundingClientRect().top`, never
  `offsetTop`, because a mark's wrapper with `position: relative` becomes the words' offset
  parent. Then gather each line into one block box (`display: block`) with an inner box, and turn
  the words back into plain text inside it. That is two elements per line instead of two per
  word, and every element on the page is restyled each time anything inherited, such as a tone
  change, moves.
  - Hide the line boxes from screen readers and add the whole heading once more, visually
    hidden. Do not use `aria-label`: it is not read on a paragraph.
  - If a part of the heading runs across two lines, keep word boxes for that heading.
  - When the window's width changes, set the panels still to come in lines again, and leave the
    ones that have arrived as plain words.
  - Splitting DOM that React rendered is safe only for static copy. Note it next to the code.
- **A line that comes up from behind a mask** takes a still clip-path on the line box, there only
  from arrival until everything in the heading has finished (`getAnimations({ subtree: true })`
  and each animation's `finished`). The movement is then a transform the compositor runs alone.
  An animated clip-path is worked out on the main thread every frame. Keep only the foot of the
  mask tight. A wipe or a write-on is the one place an animated clip-path earns its cost: keep it
  short and to one line at a time.
- **Copy over the scene often has a halo or shadow to read against it, which any mask cuts off.**
  Let that copy come into sight with opacity and a short move instead.
- **Timing is worked out per panel.** Set the number of heading lines on the panel and derive
  "after the heading" from it with `calc()`; the mark keeps its own short delay after the panel
  is reached. Declare those derived properties on the panel itself: a custom property that uses
  `var()` is resolved where it is declared, and inherited already resolved. Declared on the page
  root, they never see the panel's own count.

## Making the marks

- **A stroke** (pen, pencil, chalk, brush, a dimension or leader line) **is an SVG path generated
  to the phrase's measured size,** seeded from the phrase text so it is the same on every visit.
  It uses `pathLength="1"` with `stroke-dasharray: 1 1`, and the animation goes from
  `stroke-dashoffset: 1`. Hide the stroke at the start of the keyframes (`opacity: 0`, then 1 at
  2%): with a round cap, a stroke of zero length still shows as a dot before it is drawn.
  - Texture (chalk grain, a dry brush) comes from a still mask or pattern on the stroke, never an
    animated filter, which repaints every frame. A brush's swell is a filled outline revealed by a
    clip, not a stroke.
  - A loop round a phrase is a superellipse, not an ellipse, with a little room either side. An
    ellipse wide enough to leave the phrase's ends clear cuts its corners, and one that takes in
    the corners runs into the next word. This holds for a chalk ring, a reticle or a pencil loop
    alike.
  - A strike goes over the words; every other stroke goes behind them.
- **A band** (a highlighter, a painted stripe, a lit panel behind a word) **is a block behind the
  text plus a copy of the words in the band's ink** (`::before` and `::after` with
  `content: attr(...)`), both revealed together. That way the phrase reads on the band in every
  tone of the world. The words on a band take no halo or shadow: under ink on a bright band it
  reads as a smudge.
- **A stamp or tag** is a still shape set down with one short overshoot (scale and a few degrees
  of turn settling), never a bounce that repeats.
- **A light** (a sign, a readout) comes up in one smooth rise of opacity or brightness. No strobe,
  no flicker, nothing that flashes.
- **A marked phrase is held on one line only if it fits on one** where it stands. On a small phone
  a long title would push the page sideways, so let it wrap and move the mark onto the last word.
  Check this at every width with a script: the mark's right edge against the panel's padding
  edge, and `scrollWidth` against `clientWidth`.
- **Small drawings in a panel's corner read as stock icons once they are drawn.** Keep one only
  where it says something the world does not already show beside it, and prefer a mark that
  leaves its panel and points into the world over one that decorates the panel.
- **The mark's colour follows the surface it is made on.** A colour that reads over the scene can
  vanish on a panel. Give panels their own mark token for each tone of the world, and remember
  that a phone may put copy that is bare on a wide screen onto a sheet. If the world's tone eases
  from one to the other, register the token (`@property`) and ease it with the rest, or the marks
  change colour before their panel does.

## Tempo

Take the tempo from the world: a still, ceremonial place (a temple, a forest floor) arrives
slowly; a busy or mechanical one (a street, a factory line) arrives quickly. These ranges hold
across them.

| What | Range |
|---|---|
| A heading line arriving | 0.6 to 1.1 s, lines 60 to 120 ms apart |
| What follows the heading | 0.4 to 0.5 s, starting as the heading's last line starts to arrive |
| List items | 40 to 80 ms apart, capped at about eight, so a long list is not a long wait |
| A mark | 0.4 to 0.8 s a stroke, starting about 150 ms after the panel is reached |
| A moment of several steps | well inside the time a reader keeps the panel in view; measure it |
| A phone | about two-thirds of the wide-screen times |

Arriving things take an ease-out. An expo ease-out puts nearly all of the movement in the first
150 ms, so it reads as a snap; a quart is quick off the mark and still seen settling. Give an
overshoot only to what the world's material would let settle (a stamp, a tag set down), never
to ink or light.

## Reduced motion

Every panel arrives and is marked at once, and the animations are held, so the copy and its marks
are simply there, finished. If the stylesheet that holds animations under reduced motion covers
only `*` and `*::after`, add `*::before`, or a band drawn on `::before` is held at its start.

## What it costs, measured

On an emulated phone with its CPU slowed four times, one panel's entrance (heading of three
lines, a paragraph, four list items and one stroke) was measured over two seconds:

| | Plain CSS | GSAP 3.13 |
|---|---|---|
| Main thread | 412 ms | 366 ms |
| Style recalculation | 137 ms | 70 ms |
| Script | 18 ms | 84 ms |
| Worst frame gap | 9 ms | 33 ms |
| Frames over 20 ms | none | one |
| Download added | nothing | 28 KB gzipped (core only) |

Plain CSS spends more on style, because clip-path and stroke-dashoffset are worked out on the main
thread every frame. It still keeps every frame smooth: transform and opacity run on the
compositor, and nothing has to start up when the entrance begins. A library earns its place only
when the motion is scrubbed or interrupted, which these entrances are not.

Across a whole page, scrolling an 18-panel home page from top to bottom in 12 seconds on the same
slowed phone, with the copy motion compared with none:

| Version | Main-thread time | Slow frames |
|---|---|---|
| First build (animated masks, headings split and joined up on arrival) | 19% more | 15 against 10 |
| Still mask, everything put in the page once, headings set in lines | 12% more | 12 against 11 |

Measure this way, against the same build with the motion switched off, before showing the owner.

## Showing it to the owner

Build the focal moment of the home page (the one statement the site turns on) in two or three
treatments drawn from the world's hand, behind a plainly worded on-page switch, and include "the
current version" as one of the settings. The owner chooses by trying them in the page: a click on a
choice in chat is not that trial, and they may want two treatments combined. Delete the
treatments not chosen, and the switch, only once they have, and before anything is committed.
