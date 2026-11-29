# Copy motion: making the words arrive as well as the world

Once the world moves well, the copy over it usually reads as captions. The scene changes all the
time, but each block of text just scrolls up on a still card, so the eye stays on the scene and
skips the words. This file covers giving the copy its own entrances, in the world's own hand,
without the cost or the noise that usually comes with "scroll animations".

Read it when the owner says the content feels flat or boring next to the journey, or before
adding any motion to text.

## The three rules

1. **Use the world's own hand.** If the world annotates itself (drawn notes, stamps, chalk,
   neon, labels on wires), the copy is marked the same way: a phrase underlined or circled, a
   highlighter wiped across a word, a small diagram drawn line by line. Do not bring in a second
   motion language. Take the pen's colour and weight from the world's existing annotations,
   never from a preset.
2. **One moment per block.** Each panel gets one strong entrance when it first arrives, then
   holds still so it can be read.
   - Heading lines rise from behind a mask.
   - What follows comes up after them.
   - A list's items are put down one at a time.
   - At most one pen mark per panel, and only on the phrase that carries the point. Keep pen
     marks to about one or two per page, or they become noise.
3. **Nothing keeps running.** Every effect plays once and stops. A CSS animation that is still
   running, even out of sight or between keyframes, makes the browser recalculate style on every
   display frame, which costs a slow phone tens of milliseconds a second. Check
   `document.getAnimations()` after the entrances: nothing should be left running.

## How it is built (no library)

All of this is a small module run when a page mounts, plus one stylesheet.

- **Nothing is hidden until the script has run.** The script sets an attribute on the page's
  main element (for example `data-motion`), and every "waiting" rule is scoped under it. A page
  whose script fails shows all its copy.
- **Arrival is detected once per panel, just before it comes into view.** An IntersectionObserver
  uses a positive bottom root margin (about 8%) and a threshold of 0, and each panel is unobserved
  once it has arrived. An entrance is triggered once, not scrubbed, so scrolling back up shows
  still text.
  - A negative margin (waiting until the card is well inside the window) looks fine on a slow
    scroll and broken on an ordinary one: at about 1,100 px a second the card slides in empty and
    stays empty for half a second, and an empty card is the loudest thing on screen. Capture a
    steady wheel scroll frame by frame to see it; a scroll that jumps beat to beat hides it.
  - As the page opens, a panel lying in that margin just under the fold (often the first one after
    a full-screen title) would arrive under the loader and be found already in place. Let it
    arrive only once it is scrolled into sight: a second observer with a bottom margin of -1px.
- **The opening title is not observed.** It arrives with the page. Its pen mark waits until the
  page loader has gone, or the stroke is drawn where nobody sees it.
- **The drawn moment waits until the panel is reached, not until it arrives.** In a journey of
  tall beats with sticky panels, a panel's top edge shows at the foot of the window half a screen
  before it settles where it is read, while the previous panel is still being read. Pen marks,
  sketches and diagram strokes started at arrival had all played out by then and looked baked
  in: measured on a reader's scroll (wheel bursts with pauses), 8 of 14 home panels had every
  mark drawn before they were reached. Split the two:
  - The heading's rise and the body still come in on arrival, so a card is never seen empty.
  - The drawn moment starts once the panel is reached, a beat after (about 150 ms): its top past
    the middle of the window (an observer with a bottom root margin of -50%), which is also where
    the scene's own beat changes. On a phone, where sheets dock at the foot of the window and a
    short one rests below the middle, also when it is docked, wholly in sight (bottom margin of
    the dock's offset, threshold about 0.98).
  - It waits for the heading to have landed too, so a panel reached at once (a link to it, a
    quick flick) has the heading rise first and then the mark.
  - The reach observers start only once the loader has gone, so nothing is drawn under it.
  - Test it with a script that scrolls like a reader and, as each panel's top passes the middle,
    counts its drawn animations already `finished`. It should be none.
  - A moment of several steps must also finish while the panel is still in view. Measure how
    long a reader's scroll keeps it there after it is reached (here 4 to 5 seconds), and keep the
    whole sequence well inside that: about 2 seconds, each step overlapping the last so it reads
    as one movement. Spread out to 4 seconds, its last step landed as a phone's card scrolled
    away.
- **Add nothing to the page when a panel arrives.** Put every element the entrances need into
  the page in one batch as it opens, under the loader, once the fonts have loaded
  (`document.fonts.ready`). After that, an arrival only changes attributes. A page with `:has()`
  rules anchored high up (a body that styles its header by what the page holds is common) makes
  the browser restyle the whole document for every element added or removed anywhere beneath.
  - On the first build each card's heading was split as it arrived and joined up after it had
    landed. That cost 16 extra whole-page restyles in one scroll of the home page.
  - The trace names the reason "Affected by :has()", with `allDescendantsMightBeInvalid` on the
    body.
- **Set headings in lines, not words.** Split the heading into words just long enough to find the
  line each sits on: group by `getBoundingClientRect().top`, never `offsetTop`, because a pen
  wrapper with `position: relative` becomes the words' offset parent. Then gather each line into
  one block box (`display: block`) with an inner box, and turn the words back into plain text
  inside it. That is two elements per line instead of two per word, and every element on the page
  is restyled each time anything inherited, such as a tone change, moves.
  - Hide the line boxes from screen readers and add the whole heading once more, visually
    hidden. Do not use `aria-label`: it is not read on a paragraph.
  - If a part of the heading runs across two lines, keep word boxes for that heading.
  - When the window's width changes, set the panels still to come in lines again, and leave the
    ones that have arrived as plain words.
  - Splitting DOM that React rendered is safe only for static copy. Note it next to the code.
- **The mask is a still clip-path on the line box,** there only from arrival until everything in
  the heading has finished playing (`getAnimations({ subtree: true })` and each animation's
  `finished`). The rise itself is then a transform the compositor runs alone. An animated
  clip-path is worked out on the main thread every frame. Keep only the foot of the mask tight
  (`inset(-1em -0.6em -0.2em -0.6em)`).
- **Copy set straight on the scene usually has a glow round it, which any mask cuts off.** Let
  that copy rise into sight with opacity and a short translate instead.
- **Timing is worked out per panel.** Set `--lines` on the panel and derive "after the heading"
  from it with `calc()` (the pen keeps a short fixed delay after the panel is reached). Declare those derived properties on the panel
  itself: a custom property that uses `var()` is resolved where it is declared, and inherited
  already resolved. Declared on the page root, they never see the panel's `--lines`.
- **Pen marks are SVG paths generated to the phrase's measured size** at arrival, seeded from the
  phrase text so they are the same on every visit. They use `pathLength="1"` with
  `stroke-dasharray: 1 1`, and the animation goes from `stroke-dashoffset: 1`. Hide the stroke at
  the start of the keyframes (`opacity: 0`, then 1 at 2%): with a round cap, a stroke of zero
  length still shows as a dot before it is drawn.
- **A marked phrase is held on one line only if it fits on one** where it stands. On a small phone
  a long title would push the page sideways, so let it wrap and move the mark onto the last word.
  Check this at every width with a script: the pen's right edge against the panel's padding edge,
  and `scrollWidth` against `clientWidth`.
- **A highlighter is a band** (`::before`, behind the text) **plus a copy of the words in the
  highlight ink** (`::after` with `content: attr(data-ink)`), both wiped in with `clip-path`. That
  way a highlight still shows when the band colour is transparent in one tone of the world.
- **A loop round a phrase is a superellipse, not an ellipse,** with a little margin either side of
  the phrase. An ellipse wide enough to leave the phrase's ends clear cuts its corners (the full
  stop), and one that takes in the corners runs into the next word.
- **A strike is drawn over the words;** every other mark goes behind them.
- **A highlighter's ink copy and the phrase under it take no text glow.** Copy over a scene often
  carries a dark halo; under dark ink on a bright band it reads as a smudge.
- **Small drawings in a card's corner read as stock icons once they are drawn.** Keep a sketch only
  where it says something the world does not already show next to it, and prefer a stroke that
  leaves its card and points into the world over one that decorates the card.
- **The pen's colour follows the surface it is drawn on.** A pen colour that reads over the scene
  can vanish on a card. Give cards their own pen token for each tone of the world, and remember
  that a phone may put copy that is bare on desktop onto a card. If the world's tone eases from one
  to the other, register the card pen's custom property (`@property`) and ease it with the rest,
  or the marks change colour before their card does.

## Timings that read well

| What | Desktop | Phone |
|---|---|---|
| Line rise | about 1 s, a quart ease-out `cubic-bezier(0.165, 0.84, 0.44, 1)`, 110 ms between lines | 0.7 s, 70 ms |
| What follows | 0.5 s ease-out, as the heading's last line starts to rise (the line stagger plus a tenth of the rise) | 0.4 s |
| List items | 0.46 s with a slight overshoot, 55 ms apart, capped at about eight | same |
| Pen stroke | 0.75 s, once the heading has all but landed (the line stagger plus 55% of the rise) | 0.55 s |

Arriving things take an ease-out. An expo ease-out puts nearly all of the movement in the first
150 ms, so the rise reads as a snap; a quart is quick off the mark and still seen settling.

## Reduced motion

Every panel arrives at once and the animations are held, so the copy and its pen marks are simply
there, already drawn. If the stylesheet that holds animations under reduced motion covers only
`*` and `*::after`, add `*::before` for the highlighter band.

## What it costs, measured

On an emulated phone with its CPU slowed four times, one card's entrance (heading of three lines,
a paragraph, four list items and a pen stroke) was measured over two seconds:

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

Across a whole page, scrolling the 18-panel home page from top to bottom in 12 seconds on the same
slowed phone, with the copy motion compared with none:

| Version | Main-thread time | Slow frames |
|---|---|---|
| First build (animated masks, headings split and joined up on arrival) | 19% more | 15 against 10 |
| Still mask, everything put in the page once, headings set in lines | 12% more | 12 against 11 |

Measure this way, against the same build with the motion switched off, before showing the owner.

## Showing it to the owner

Build the focal moment of the home page (the one statement the site turns on) in two or three
treatments behind a plainly worded on-page switch, and include "as the live site" as one of the
settings. Delete the treatments that were not chosen, and the switch, before anything is
committed.
