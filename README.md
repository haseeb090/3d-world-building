# 3D World Building

An agent skill that builds websites which are 3D worlds travelled by scrolling. It works with
Claude Code, Codex and other coding agents that read `SKILL.md` skills.

The world can be anything, and is made in code: natural terrain, a temple approach, a coffee
shop interior, a harbour, a street after dark, a station in orbit, a workshop, a factory line. Its palette, light and shading are
designed from the site's own brief and offered as real options to choose between. The skill
carries no look of its own.

![A valley: terrain, a river, woods, a footbridge and a cabin](docs/world-valley.jpg)
![A temple approach: gate, lantern path, pond, hall](docs/world-temple.jpg)
![A coffee shop: one room, seen from inside](docs/world-cafe.jpg)
![A harbour: quay, jetties, boats, a breakwater out to a lighthouse](docs/world-harbour.jpg)
![A street after dark: lit shopfronts, lamps, strings of lights](docs/world-street.jpg)
![A station in orbit over a planet](docs/world-orbit.jpg)

The six pictures are the example worlds that come with it, each straight out of the
scaffolder. They are placeholders that prove the machinery, not designs to ship.

## What the skill does

1. **Interviews.** It asks for the source material (a previous website, a CV or LinkedIn export,
   product details, photographs of a place), reads it, asks only what that leaves open, and
   writes a brief.
2. **Scaffolds a site that already runs**, from the example world nearest in kind.
3. **Proposes worlds and palettes as options on the page**, designed from the brief, and
   recommends one of each.
4. **Builds the world and its pages**: one scene that keeps running from page to page, and a
   ride through it for each page, with the copy as ordinary HTML over the top.
5. **Audits every frame**, at several window sizes and on a phone, and drives the motion by hand.
6. **Measures and tunes** it for weak machines.

A site made this way draws the scene sixty times a second while someone is at it, thirty once it
has been left alone, and holds still in a window left out of focus. The copy is real HTML, so
search engines, AI assistants and screen readers read the same page the visitor rides through.

## Install

With the [skills installer](https://github.com/vercel-labs/skills), for Claude Code, Codex and
many other agents:

```bash
npx skills add haseeb090/3d-world-building -a claude-code -a codex -g
```

As a Claude Code plugin:

```
/plugin marketplace add haseeb090/3d-world-building
/plugin install 3d-world-building@3d-world-building
```

Or by hand: copy the folder `skills/3d-world-building` into your agent's skills folder
(`~/.claude/skills/` for Claude Code).

## Use

Ask your agent for a 3D site. For example:

> Build a 3D walkthrough site for my pottery studio. Here is our current site and some photos.

The agent takes it from the interview. `skills/3d-world-building/SKILL.md` is where it starts.

## Start a site without an agent

```bash
node bin/cli.cjs new my-site --world temple     # node bin/cli.cjs worlds lists them all
cd my-site
npm install
npm run dev                                     # http://localhost:3000
npm test
```

What comes out is a complete Next.js app (App Router, JavaScript, React Three Fiber, three.js):
the chosen world, a home page of four beats, a second page, a loader, a phone layout, and a bar
for comparing palettes.

| World | Kind | Made of |
|---|---|---|
| `valley` | Open country | A terrain from height and colour functions, hundreds of instanced trees and rocks, water, a bridge and a cabin that are built as the visitor arrives |
| `temple` | Buildings and gardens | Swept roofs, turned shapes, a railing along a curve, one stone lantern set down many times |
| `cafe` | An interior | Walls with openings for a door and windows, furniture, lamps of the room's own, light through the windows |
| `harbour` | Land meeting water | One terrain from hills to sea bed under a sheet of water, a quay wall, jetties, a dozen boats from one, a striped lighthouse; drawn in flat illustrated light |
| `street` | A place at night | Shopfronts lit from within, signs and lamp heads that give light of their own, a few real lamps on the road, strings of lights |
| `orbit` | No ground at all | A station from three.js's own shapes, a planet painted point by point, black sky with stars, one hard sun |

## What is in the skill

```
skills/3d-world-building/
  SKILL.md                 where an agent starts: the order of work and the rules
  references/              interview, world ideas, world design, architecture,
                           performance, measuring, review and shipping
  scripts/new-site.cjs     the scaffolder
  scripts/                 capture, check and measure tools
  starter/                 the app a new site begins as, without its world
  worlds/                  the six example worlds
```

`references/world-ideas.md` is a catalogue of about forty-five worlds by kind, with who each
suits and how it is built.

## Requirements

- Node 20.9 or later.
- A browser with WebGL 2 to view a site.
- For the capture and measuring scripts: Chrome, and `playwright-core` installed in the site
  (`npm i --prefix .journey-check/tools playwright-core`). They drive the Chrome already on the
  machine, headless, and download nothing.

## Status

Version 0.1.0. Say what you find.

- Built and checked on Windows 11 with Chrome. Not yet run on macOS or Linux, and sites made
  with it have not been checked in Safari, Firefox or on real phones.
- It has scaffolded, tested, built and pictured its six example worlds. It has not yet been
  used to build a whole site from interview to launch.
- Not built: weather and particles, moving water, people and animals, loaded 3D models, sound.
  `references/world-ideas.md` says how each would be added.
- Six of the measuring scripts have not been rerun since they were generalised
  (`skills/3d-world-building/scripts/README.md` marks them).
- The scripts send nothing anywhere: they open local pages in a local browser.

## Sponsors

3D World Building is sponsored by [Rubix Labs](https://hirubix.com).

## Licence

MIT, by Haseeb Khizar. See `LICENSE`.
