# Reviewing, showing and shipping

On both earlier builds the owner asked for every frame to be audited before they looked, and saw
at once when it had not been. This file is how to do that, how to show
work so that it gets a useful answer, and how to ship without surprises.

## Audit the stills

After any round of changes, look at **every beat of every page**, not only the ones touched: a
change to the world, the light or the stylesheet shows up somewhere unexpected.

- Capture each beat at several points through it (start, middle, end) with `scripts/shoot.cjs`,
  which tiles them into contact sheets. `--points all` takes every beat.
- At more than one window: a large desktop, a small laptop (1280x720), and a phone (390x844).
- In every palette on offer.
- With reduced motion (`--reduced`).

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
3. `scripts/finalcheck.cjs` on every page: no page or console error, the scene up.
4. The SEO check, if the project has one (metadata, sitemap, structured data, `llms.txt`).
5. `grep -rn "MEASURE\|window\.__" components app`: no measuring line left in.
6. The guards on what must not appear.

Commit and push only on the owner's word, each time. A message says what changed and, for a
performance change, what was measured before and after.

## After a push

- Confirm the deployment finished. If no status appears within a few minutes, look at the host's
  own list of deployments; a push has gone unnoticed by the host before.
- **Open the live site in a real browser.** Every local check once passed while the live site
  showed a loader that never cleared in a background tab.
- Run `finalcheck.cjs` against the live address.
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
