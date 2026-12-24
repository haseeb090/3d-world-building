# Reviewing, showing and shipping

On both earlier builds the owner asked for every frame to be audited before they looked, and saw
at once when it had not been. This file is how to do that, how to show
work so that it gets a useful answer, and how to ship without surprises.

## Audit the stills

After any round of changes, look at **every beat of every page**, not only the ones touched: a
change to the world, the light or the stylesheet shows up somewhere unexpected. Where the
graphics card is busy or absent, `JOURNEY_CPU=1` draws the frames on the processor
(`scripts/README.md`): look at them that way rather than not at all. A phone layout that only
breaks in a real browser (copy that never arrives, a panel left empty) is found only by looking.

- Capture each beat at several points through it (start, middle, end) with `scripts/shoot.cjs`,
  which tiles them into contact sheets. `--points all` takes every beat.
- On a page with `stops: true`, also `shoot.cjs --stops`: it wheels through the page a notch at a
  time and takes a picture of each rest, which is what a visitor sees.
- At more than one window: a large desktop, a small laptop (1280x720), a phone (390x844, and
  390x664, which is what it shows with its browser's bars up) and an upright tablet (820x1180),
  which has the phone's page with twice its room.
- In every palette on offer.
- With reduced motion (`--reduced`).

Follow the primary action from the rendered home page. Compare the destination URL, browser
title and visible heading to the page named in the brief. Read what it actually teaches or lets
the visitor do. If a process page repeats the home summary, show how or why a step works and
frame the object that demonstrates it. Look closely for inherited props or labels that still
describe the example world. For each bespoke landmark, show a frame and name the geometry
its camera or note actually targets. Check the title and subtitle against the lit scene at narrow
desktop width (about 1040px) and against the phone layout. Include the destination, a concrete
takeaway and those frames in the handoff.

For a craft or mechanism whose shape carries the explanation, capture its hardest beat with
`shoot.cjs --scene-only --full`. Look at the desktop and phone frames at their intended sizes
before reading the caption. Describe the action you can see and the physical detail that tells
you. If the object suggests a different material or mechanism, revisit its scale, points of
contact or camera angle and take the same frame again. Restore the normal page for handoff
and check that its copy leaves that detail visible.

Look for: a note or flag cropped by the header or the copy; the subject behind the copy column;
anything flickering between two captures of the same moment; text half faded at rest; a roof or
edge vanishing into cloud or fog; a black level that is not black. Measure black levels from the
pixels: a faint lift that cannot be seen on an LCD shows on an OLED.

## Then drive the motion yourself

Stills chosen for a contact sheet look good. Motion, the feel of the scroll and the states in
between only show when the page is driven. A review that skipped this once passed a hero in
which a later hand-driven pass found fourteen faults: steppy motion on wheel notches, half-faded
text at rest, a headline flipping twice, state not restored on scrolling back, among others.

- Scroll in wheel-sized steps, and look at the rest state after each.
- Scroll back to the top: everything must return to how it started.
- Scroll hard through a whole page: no move may cut through its subject or lurch.
- Walk the site by its links (`scripts/tour.cjs`): each page must come up ready, with one canvas.
- Point at and click whatever answers the hand (air that parts, a product that leans or rocks,
  a lens, a card that leans), then take the pointer away: each must come back to exactly where
  it was, and none may move at all with reduced motion (`shoot.cjs --script`, with and without
  `--reduced`). A block that opens through a shape must be open when scrolled to from either
  side.
- Go back and forward through history.
- Hold the frames back as a background tab does (`scripts/loader-hidden.cjs`): the loader must
  still end.
- Take the focus away and bring it back, hide the tab and show it (`scripts/focuscheck.cjs`),
  and lose the graphics context and freeze the page (`scripts/wake.cjs`): the scene must play
  again each time.
- Measure how fast the view changes through each new camera move.

Do this yourself. A report or a contact sheet from a helper is not a review, and the screens a
site turns on are best worked on directly, not handed on.

## Showing work

- Lead with what changed and show stills of it, in all palettes.
- Say plainly what was not checked: motion, a real phone, Safari, Firefox, a slow GPU.
- For any choice of look, put real options on the page (a small picker, or a query parameter),
  each labelled in plain words with what it does, and mark which one is the live site. A label
  that needs explaining ("clouds worked out each picture") is not doing its job.
- Owners review by scrolling and sending a screenshot with a line of comment, often several
  while the last is still being worked on. Keep a list and close every one.
- When something looks wrong in a picture or a clip, change the source. Two rounds of layering
  fixes were rejected before a re-made asset solved it at once.
- State an opinion when asked for one, and build what the owner chooses when they overrule it.
- A choice picked from a list in chat is not the owner trying the options. Before deleting the
  ones not chosen, check they have seen them on the page; they may want two combined.
- Pictures meant to be shown (a README, a deck) come from a production server (`next start`) or
  `scripts/shoot.cjs --clean`: the dev server's badge sits in a corner of every frame, and the
  palette picker is a tool, not the site.
- On Windows, stopping `npm run dev` can leave Next's child process holding the port. End it by
  its process id, once you have checked it is this site's.

## Before a push

Run everything, not the part that changed:

1. Tests and lint.
2. A production build, started locally.
3. Run `scripts/finalcheck.cjs` on every page for working WebGL (the scripts find the pages
   under `app/(journey)` themselves; a `routes` list in `journey.check.json` narrows them, and
   a page it leaves out is named when a script runs) and `scripts/accesscheck.cjs` on
   the generated home ride for HTML fallback and reduced motion. Before shipping, take a poster
   for each page (`scripts/shoot.cjs --route <page> --poster public/posters/<page>.jpg`) and name
   it in the journey's `poster`, so the HTML fallback shows the world behind the copy.
4. The SEO check, if the project has one (metadata, sitemap, structured data, `llms.txt`).
5. `grep -rn "MEASURE\|window\.__" components app`: no measuring line left in.
6. The guards on what must not appear.

Commit and push only on the owner's word, each time. A message says what changed and, for a
performance change, what was measured before and after.

**A site under a sub-path** (a project page such as `example.com/name`, not a domain of its
own): set `basePath = "/name"` in `next.config.mjs` before building. Next puts it before the
pages' links and scripts; files in `public/` take it through `asset()`
(`components/journey/asset.js`), which the engine and the kits use when they load a model, a
picture, a film's frames or a scan. A file the site names itself in the page layer
(`<img src>`, a stylesheet's `url()`) needs `asset("/file.jpg")` too, or it is asked for at the
root and missing. Check with the build served under that path, not at the root.

## After a push

- Confirm the deployment finished. If no status appears within a few minutes, look at the host's
  own list of deployments; a push has gone unnoticed by the host before.
- **Open the live site in a real browser.** Every local check once passed while the live site
  showed a loader that never cleared in a background tab.
- Run `finalcheck.cjs` against the live address.
- Open an address that does not exist. It should answer 404 with the site's own page (`app/not-found.js`).
  A static export puts that page in `404.html`, which a few hosts have to be told about.
- Keep live checks read only. Never submit a real contact form: it sends a real email.

## When a version is approved

In the same commit as the release, remove what it does not use: the options not chosen, the
pickers and query switches, trial pages, measuring hooks, the previous direction's code and
assets. They are in the history if wanted. A site that ships its experiments ships their bugs.

Then leave notes: what the owner chose and in which words, what is still open, and how to check
a change. The next session starts from those notes, not from the code.

## Large rounds

When a round has many independent parts: settle names and brand questions with the owner first,
run only a few helpers at a time, on parts that touch different files, review each one's work
visually yourself, and finish with your own full pass before anything is pushed. Every session
on a machine shares its GPU, its browser profile and any emulator, so timing and capture go to
one of them at a time.
