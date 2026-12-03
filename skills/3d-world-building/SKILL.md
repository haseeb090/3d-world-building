---
name: 3d-world-building
license: MIT
description: Build a website that is a 3D world the visitor travels through by scrolling, page after page (Next.js App Router, React Three Fiber, three.js). Any world, made in code - a valley, a temple, a cafe, a street, a workshop, a factory, orbit - for a person, a product, a place or a company. It interviews for the source material (a previous website, a CV or LinkedIn export, product details, photos of a place), builds on what the owner already has (their own idea of the world, brand, logo, fonts, photographs, 3D models), proposes worlds and palettes designed from that brief as real options, scaffolds a site that already runs, audits every frame, and tunes it to run on weak devices. Use this skill whenever the user asks for a 3D website, a 3D journey or walkthrough, a cinematic, immersive or scroll-story site, a 3D portfolio or landing page, a virtual tour of a place, or wants to extend, restyle, audit or optimise such a site, even if they only say "make my site more cinematic" or "turn my shop into an experience".
---

# 3D World Building

A site made with this skill is one 3D world and many rides through it. The scene is mounted once
and keeps running from page to page. Each page hands it a **journey**: a rail for the camera,
where the light stands, notes pinned to places in the world, and how much of the world is built.
The page's copy is ordinary HTML that scrolls over the scene, and the scroll position is the
ride's clock.

The skill carries no look of its own. The world, its buildings or landscape, its palette, its
light, how things are shaded and how the notes are drawn are all designed for the site in hand,
from its own brief. What it does carry is what makes that fast and safe: a builder for any kind
of world, thirteen example worlds of different kinds, an engine that paces itself, the order of
work, and the lessons of two earlier builds.

## What is in this folder

| Path | What it is | Read it |
|---|---|---|
| `references/interview.md` | What to ask for and how to turn it into a brief | First, before any design |
| `references/owner-material.md` | The owner's own idea, brand, current site, photographs and 3D models: what to keep exactly, how to make files small, how they go into the page and the world | Whenever a brief comes with any of them |
| `references/world-ideas.md` | A catalogue of worlds by kind: who each suits, what it is made of, how the ride goes | When proposing worlds |
| `references/world-design.md` | Turning the brief into a world, rides, a palette and a look | Before the concept stage |
| `scripts/new-site.cjs` | One command that lays down a new site that already builds and rides | To start a site |
| `worlds/` | Thirteen working examples. `worlds/index.json` describes each, including the glasshouse, alpine railway and picture palace. | Start from the nearest and consult the others for technique |
| `starter/` | The new site's own files: the builder, terrain, scatter and shading, the theme, the app | To see what a new site begins as |
| `starter/components/journey/journeys/README.md` | The journey API: every field a page can set | When writing a page |
| `references/architecture.md` | How the engine and the world-building layer fit together | Before changing either |
| `references/performance.md` | What makes it cheap to run, in order of payoff, and what was tried and thrown out | Before the performance pass, and before changing the frame loop |
| `references/measuring.md` | How to measure honestly: weak-GPU stand-in, real pace, pixel comparison | Before any number is quoted |
| `references/copy-motion.md` | Entrances for the copy over the world, in each world's own hand: headings arriving, key phrases marked, all played once and measured | When the copy reads flat next to the journey, before animating any text |
| `references/review-and-shipping.md` | Auditing frames and motion, showing work, shipping, cleaning up | Before showing anything |
| `scripts/` | Capture, check and measure tools (`scripts/README.md`) | When checking or measuring |

## The order of work

Work in this order. Each stage ends in something the owner can say yes or no to, which is what
keeps weeks from going into a direction they then reject (it happened twice on the first build).

1. **Interview.** Ask for the sources, read them, ask only what they leave open, and write the
   brief. List everything of the owner's that was handed over, and what of it is kept exactly.
   Design nothing yet. → `references/interview.md`, `references/owner-material.md`
2. **Skeleton.** Scaffold the site (below) from the example world nearest in kind, and put the
   owner's name in. It rides from the first minute.
3. **Concept.** Two or three worlds, and two to four palettes, each designed from the brief and
   shown as a real option in the skeleton: a world file of plain shapes with a home ride, a
   theme in the picker. They are judged by scrolling them, not by reading about them. Recommend
   one of each and say why; the owner picks, or takes the recommendation. Where the owner
   already pictures the world, it is the direction: the options are variations of it, and the
   palettes are built round their brand.
   → `references/world-ideas.md`, `references/world-design.md`
4. **World and pages.** Build the home journey first, then the other pages as rides through the
   same world. For a bespoke brief, build each named landmark before writing its panel. For a
   craft or mechanism, rough out the hardest action first and check what a visitor can recognise
   with its caption hidden. Use the close-up guidance in `references/world-design.md`.
   Aim its camera and note at that landmark's actual coordinates in the world file. One page at a
   time, each checked as it lands. Give the copy its own entrances in
   the world's hand, so it holds its own against the scene. → `references/copy-motion.md`
5. **Audit.** Every beat of every page, at several scroll positions and window sizes, and the
   motion driven by hand. Follow the primary link and check its URL, tab title and heading.
   Match each promised step to an object you can point to in its frame. For a "learn more"
   destination, name one thing the visitor learns there beyond the home page. Revise any stop
   or page that misses its promise. → `references/review-and-shipping.md`
6. **Performance.** The engine already paces itself; measure the new world on a weak GPU and a
   slowed CPU and fix what the numbers show. → `references/performance.md`, `references/measuring.md`
7. **Ship.** Tests, build, the page checks, push on the owner's word, then open the live site in
   a real browser. Remove what the release does not use in the same commit.

For a smaller request on an existing site (a new page, a slow page, a new palette, a look that
is off), skip to the reference that covers it.

## Starting a new site

```bash
node <skill>/scripts/new-site.cjs <folder> --world valley     # or any in worlds/index.json
cd <folder> && npm install && npm run dev                      # http://localhost:3000
npm test                                                       # journeys, world, theme, pacing
```

What comes out is a complete Next.js app (App Router, JavaScript): the chosen example world, a
home page of four beats, a second page that shows the scene cutting from one ride to another
without reloading, a loader, a phone layout, a bar for comparing palettes, and every pacing rule
in `references/performance.md`. Each example was built, served and pictured as it stands. Then:

- `data/site.js`: the site's name and address.
- `components/journey/theme.js`: the look. Replace the placeholder themes with ones designed from
  the brief.
- `components/journey/world/world.js`: the world. Replace the example with the subject's own,
  using `build.js`, `terrain.js` and scatter, and `ASSETS` for the owner's own models and
  pictures.
- `components/brand/Mark.js` and `app/icon.svg`: a stand-in mark, in the header, the loader and
  the browser tab. Replace both with the owner's logo, unchanged.
- `components/journey/journeys/` and `routes/copy.js`: a journey and its words for each page.

If the installed Next.js is newer than the one you know, read its own docs in
`node_modules/next/dist/docs/` before writing anything Next-specific.

A world may also say what drifts in its air (`AIR`: dust, snow, rain, leaves, fireflies,
embers, bubbles) and how its water moves (`waves`). Every example has one or the other; see
`references/world-design.md` for when a world wants them.

## Companion skills

This skill owns the world, the rides, the engine and its performance. The page that floats over
the world (type, panels, buttons, the header, forms, the words of the loader) is ordinary web
design, and a design skill does that part well. None is required. If one is installed, use it
there, once the world and the palette are chosen:

- **impeccable** (`npx skills add pbakaus/impeccable`). Treat the site as its *Experience* mode:
  the world is the subject and the page layer is a guest in it. Its critique, typeset, layout,
  polish and audit passes suit the routes and their CSS. Two of this skill's rules hold over
  it: every colour still comes from `theme.js` (the page reads the `--j-*` variables, and no
  stylesheet names a colour of its own), and nothing may hide the world the copy is about.
- Any other design skill, on the same terms.

Say which companion was used, and what it changed, when showing the work. Without one, the page
rules in `references/world-design.md` are enough.

## Rules that hold everywhere

Each of these cost a round of rework to learn. The reasons matter more than the wording: apply
the reason when a case is not listed.

- **Design the look for this site.** The example worlds and the themes that come with the
  starter are placeholders that prove the machinery. A real site's world, palette, light,
  shading and notes come from its own brief. Never carry one site's look into another, and
  never ship a placeholder as the design.
- **Offer choices as real options on the page**, with labels in plain words that say what each
  is for and which one is live, and recommend one. Described options get approved and then
  rejected on sight. Where the owner would rather not choose, take the recommendation and say
  which it was.
- **The owner's material outranks the skill's.** Their idea of the world, brand colours, fonts,
  logo, photographs and models are used as given. Say what is hard to build and offer the
  nearest version that keeps it; never swap it for something easier without asking.
  → `references/owner-material.md`
- **Never invent a fact.** Dates, numbers, employers, clients and product claims come from a
  source the owner gave or confirmed. The site is read as their word.
- **Ask what must not appear** before writing any copy or diagram: unreleased work, client and
  supplier names, personal contact details, a face. Then guard it with a test, because a later
  edit by someone who did not hear the answer will otherwise put it back.
- **Show it in the world, do not list it.** A section of copy that has no place in the scene
  showing it reads as a slideshow with a 3D wallpaper.
- **The camera holds one view while the visitor reads** and turns only between stops. Sway,
  chasing a subject and cutting through a subject were each reported as faults.
- **In this engine a palette sets the light and the page.** The paints of things belong to the
  world and are baked in when the page loads, so a palette that recolours things needs a reload
  or world paints that read the theme.
- **Whatever moves takes its time from the scene's clock**, never from a count of frames or a
  timer of its own. The scene is not drawn on every frame the display shows, so frame counts lie.
- **A performance change that alters a pixel is a design change.** Put it behind a switch on the
  page and let the owner choose. Compare frames to prove the ones that claim to change nothing.
- **Measure before and after, at the pace the page really runs.** Flat-out timings on an
  integrated GPU mislead in ways `references/measuring.md` explains.
- **Stills hide motion faults, and a passing build hides a blank scene.** Scroll the page
  yourself in wheel-sized steps and look at the pictures before saying it is ready. A contact
  sheet of chosen frames once hid fourteen faults; this skill's own starter once built cleanly,
  ran without an error and drew nothing, until its frames were looked at.
- **Commit and push only when the owner says so**, and say plainly what was not checked.

## When the work is done

Leave the project able to carry on without this conversation: the brief in the repo, the README
beside the journeys kept true, tests that guard the form of every journey, the theme's
legibility and the things that must not appear, and notes in memory for what the owner said
that no file records.
