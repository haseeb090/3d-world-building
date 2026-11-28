# Contributing

Thank you for looking. A few things keep this skill what it is.

## The rule that matters most

**The skill carries no look of its own.** The starter and the example worlds are placeholders
that prove the machinery. Nothing in `starter/` may name a colour or a font outside
`components/journey/theme.js`, and no example may be presented as a design to ship. A site's
world, palette, light, shading and notes are designed from that site's own brief.

## Checking a change

Every change is checked the way a user meets it: scaffold a site, test it, build it, look at it.

```bash
for world in valley temple cafe harbour street orbit; do
  node bin/cli.cjs new /tmp/site-$world --world $world
  (cd /tmp/site-$world && npm install && npm test && npx next build)
done
```

Then look at the pictures. A build that passes and a log with no errors have, before now, gone
with a scene that drew nothing at all:

```bash
cd /tmp/site-valley
npm i --prefix .journey-check/tools playwright-core
npx next start -p 3000 &
node <repo>/skills/3d-world-building/scripts/finalcheck.cjs http://localhost:3000
node <repo>/skills/3d-world-building/scripts/shoot.cjs --port 3000 --route home --tag home --points all
```

`finalcheck.cjs` says whether every page comes up with its scene drawing; `shoot.cjs` leaves
contact sheets in `.journey-check/shots/`.

## Adding an example world

A world is a folder in `skills/3d-world-building/worlds/` with four files, and a line in
`worlds/index.json`:

- `world.js`: the world. It exports `TERRAIN`, `BUILT`, `SCATTER`, `WATER`, `AIR`, `LAMPS` and
  `SETTING` (each empty where the world has none), the places its rides name, and `EVERYTHING`.
- `home.js` and `about.js`: the two rides.
- `copy.js`: the words of both pages.

It should differ from the others in kind, not only in looks, and say in its copy what it is an
example of. Keep it to the builder, the terrain and scatter: no downloaded assets.

## Changing the engine

The frame loop and its pacing (`store.js`, `Stage.js`) are covered by tests because they are
easy to break in ways that only show as heat. Read `references/performance.md` first, keep the
pacing rules as pure functions, and measure before and after as `references/measuring.md` says.

## Style

- Plain JavaScript, no build step for the skill itself, and no dependency a site does not need.
- A comment says why, not what, in a sentence a newcomer can read.
- The guides are written for a reader who was not there. Say what was found, what it cost and
  what to do; say plainly what has not been checked.
