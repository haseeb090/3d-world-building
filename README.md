<p align="center">
  <img src="docs/banner.jpg" alt="3D World Building: one continuous world running from a dawn valley past a temple, a cafe, a harbour and a night street up into orbit, with a camera's path threaded through it" width="100%">
</p>

<p align="center">
  <b>Websites your visitors travel through.</b><br>
  An agent skill that interviews you, designs a world from your brief, and builds a site where<br>
  scrolling is travelling: through a valley, a temple, a coffee shop, a harbour, a street, orbit.
</p>

<p align="center">
  <img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-4B55A6">
  <img alt="Claude Code: plugin and skill" src="https://img.shields.io/badge/Claude_Code-plugin_%2B_skill-D97757">
  <img alt="Codex: skill" src="https://img.shields.io/badge/Codex-skill-111111">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000">
  <img alt="three.js r170" src="https://img.shields.io/badge/three.js-r170-049EF4">
  <img alt="React Three Fiber 9" src="https://img.shields.io/badge/React_Three_Fiber-9-2D2D2D">
</p>

```bash
npx skills add haseeb090/3d-world-building
```

<sub>The banner is an illustration of the idea. Every other picture on this page is a real frame
from a site the skill made.</sub>

## A real ride

<p align="center">
  <img src="docs/ride.gif" alt="Scrolling through four example worlds: down to a harbour, up a temple path under falling leaves, along a street at night in the rain, past a space station over a planet" width="100%">
</p>

Four of the six example worlds, each straight out of the scaffolder and scrolled in a real
browser: the harbour, the temple path, the street at night in the rain, the station in orbit.
The copy is ordinary HTML riding over one 3D scene that keeps running from page to page.

## Try asking

> Build a 3D walkthrough site for my pottery studio. Here is our current site and some photos.

> Turn my CV into a portfolio I can walk through: a valley, one stop for each job.

> Make my cafe's site a walk from the street, through the door, to the counter.

> Our product is a delivery robot. Make a landing page that rides along its route through a city at night.

> The 3D scene on my site makes laptops hot. Find out why and fix it.

The agent takes it from there, starting with the interview.

## What it does

1. **Interviews you.** It asks for what already exists (a website, a CV or LinkedIn export,
   product details, photographs of a place), reads it, asks only what that leaves open, and
   writes a brief. It asks what must never appear on the site, and guards that with a test.
2. **Scaffolds a site that already runs**, from the example world nearest in kind.
3. **Proposes worlds and palettes as real options on the page**, designed from your brief, and
   recommends one of each. You judge them by scrolling them, not by reading about them.
4. **Builds the world and the pages.** One world, and a ride through it for each page.
5. **Audits every frame**, at several window sizes and on a phone, and drives the motion by hand.
6. **Measures and tunes it** on a weak graphics card and a slowed processor.

The skill carries no look of its own. The world, its palette, its light and its shading are
designed for your site. The example worlds are placeholders that prove the machinery.

## Six worlds to start from

<table>
  <tr>
    <td width="50%"><img src="docs/world-valley.jpg" alt="A valley seen from above: a river, pine woods and seed drifting in the air"><br><b><code>valley</code></b>, open country<br><sub>Terrain from two small functions, hundreds of instanced trees and rocks, a river, seed in the morning air.</sub></td>
    <td width="50%"><img src="docs/world-temple.jpg" alt="A temple approach: a red gate, stone lanterns and maple leaves falling over the path"><br><b><code>temple</code></b>, buildings and gardens<br><sub>Swept roofs, turned shapes, one stone lantern set down many times, leaves coming down over the path.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/world-cafe.jpg" alt="Inside a coffee shop: a counter, shelves, pendant lamps and sunlight on a wooden floor"><br><b><code>cafe</code></b>, an interior<br><sub>Walls with openings, lamps of the room's own, light through the windows, dust turning in it.</sub></td>
    <td width="50%"><img src="docs/world-harbour.jpg" alt="A harbour from the air: a quay, jetties and moored boats on rippling water"><br><b><code>harbour</code></b>, land meeting water<br><sub>One terrain from hills to sea bed, a moving sea, jetties, boats, a striped lighthouse. Flat illustrated light.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/world-street.jpg" alt="A street at night in the rain: lit windows, glowing signs and lamps on the road"><br><b><code>street</code></b>, a place at night<br><sub>Shopfronts lit from within, glowing signs and lamp heads, real lamps on the road, rain.</sub></td>
    <td width="50%"><img src="docs/world-orbit.jpg" alt="A ring-shaped space station over the curve of a planet against a black sky"><br><b><code>orbit</code></b>, no ground at all<br><sub>A station from three.js's own shapes, a planet painted point by point, one hard sun.</sub></td>
  </tr>
</table>

`references/world-ideas.md` in the skill has about forty-five more, by kind: who each suits,
what it is made of, and how the ride goes.

## Built to run on ordinary machines

It grew out of a site whose first bug report was "my GPU fans start spinning whenever the site
is open". Everything that fixed that is in the engine every new site starts with:

- **It draws only when a picture is due**: sixty a second on the move, thirty once left alone,
  held still in a window left out of focus, none in a hidden tab. Never the display's 144 or
  240.
- **It fits the machine.** A machine that cannot keep up is given a lighter picture first, then
  fewer pixels, and both come back when it can. A display held to thirty a second (a phone
  saving battery) is not mistaken for a slow machine.
- **Nothing freezes on the first scroll.** Shaders are compiled under the loader.
- **The world is cheap by construction.** Everything built is one draw call, anything repeated
  is instanced, what drifts in the air is moved on the GPU, and shadows are kept while nothing
  moves.
- **It is a real website.** The copy is HTML, so search engines, AI assistants and screen
  readers read the same page the visitor rides through. Reduced motion holds it still.

On the site it came from, at 4K on a desktop card, the fans now stay off at rest, and scrolling
went from a mean of 96 W to 67 W. Every number, and what was tried and thrown out, is in
`references/performance.md`.

## Install

With the [skills installer](https://github.com/vercel-labs/skills), for Claude Code, Codex and
the other agents it supports:

```bash
npx skills add haseeb090/3d-world-building                         # asks which agents
npx skills add haseeb090/3d-world-building -a claude-code -a codex -g  # or say so
```

As a Claude Code plugin:

```
/plugin marketplace add haseeb090/3d-world-building
/plugin install 3d-world-building@3d-world-building
```

Or by hand: copy `skills/3d-world-building` into your agent's skills folder
(`~/.claude/skills/` for Claude Code).

## Works well with

The skill owns the world, the rides and the engine. The page over the world (type, panels,
buttons, forms) is ordinary web design, and a design skill does that part well. If you have
[impeccable](https://github.com/pbakaus/impeccable) installed, the skill uses it for that layer,
under one rule: every colour still comes from the site's theme. Nothing requires it.

```bash
npx skills add pbakaus/impeccable
```

## Start a site without an agent

```bash
git clone https://github.com/haseeb090/3d-world-building
node 3d-world-building/bin/cli.cjs new my-site --world temple   # cli.cjs worlds lists them all
cd my-site
npm install
npm run dev                                                     # http://localhost:3000
npm test
```

What comes out is a complete Next.js app (App Router, JavaScript, React Three Fiber, three.js):
the chosen world, a home page of four beats, a second page, a loader, a phone layout, and a bar
for comparing palettes.

## What is in the skill

```
skills/3d-world-building/
  SKILL.md                 where an agent starts: the order of work and the rules
  references/              interview, world ideas, world design, architecture,
                           performance, measuring, review and shipping
  scripts/new-site.cjs     the scaffolder
  scripts/                 capture, check and measure tools
  starter/                 the app a new site begins as: the engine, the builder,
                           terrain, scatter, air, water, shading, the theme
  worlds/                  the six example worlds
  agents/openai.yaml       how Codex shows the skill
```

## Requirements

- Node 20.9 or later.
- A browser with WebGL 2 to view a site.
- For the capture and measuring scripts: Chrome, and `playwright-core` installed in the site
  (`npm i --prefix .journey-check/tools playwright-core`). They drive the Chrome already on the
  machine, headless, download nothing, and send nothing anywhere.

## Status

Version 0.2.0. Say what you find.

- Built and checked on Windows 11 with Chrome. Not yet run on macOS or Linux, and sites made
  with it have not been checked in Safari, Firefox or on real phones.
- All six example worlds are scaffolded, tested, built and checked page by page. The skill has
  not yet been used to build a whole site from interview to launch.
- Not built yet: flocks and shoals, people and animals, sound. Loaded 3D models are covered in
  the guides but not exercised by an example. `references/world-ideas.md` says how each would
  be added.

## Made by

<p align="center">
  <a href="https://www.haseebkhizar.com"><img src="docs/brand/haseeb-khizar.png" alt="Made by Haseeb Khizar, Software Architect and AI Consultant" width="49%"></a>
  <a href="https://hirubix.com"><img src="docs/brand/rubix-labs.png" alt="Sponsored by Rubix Labs" width="49%"></a>
</p>

3D World Building is made by [Haseeb Khizar](https://www.haseebkhizar.com), and grew out of
building [haseebkhizar.com](https://www.haseebkhizar.com) and [hirubix.com](https://hirubix.com).
It is sponsored by [Rubix Labs](https://hirubix.com).

## Licence

MIT, by Haseeb Khizar. See `LICENSE`.
