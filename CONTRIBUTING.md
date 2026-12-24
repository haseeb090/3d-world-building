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
set -e
sites=$(mktemp -d)
for world in $(node -p "Object.keys(require('./skills/3d-world-building/worlds/index.json')).join(' ')"); do
  node bin/cli.cjs new "$sites/$world" --world "$world"
  (cd "$sites/$world" && npm install && npm test && npm run build)
done
```

Then look at the pictures. A build that passes and a log with no errors have, before now, gone
with a scene that drew nothing at all:

```bash
cd "$sites/valley"
npm i --prefix .journey-check/tools playwright-core@1.65.2
node node_modules/next/dist/bin/next start -p 3000 &
node <repo>/skills/3d-world-building/scripts/finalcheck.cjs http://localhost:3000
node <repo>/skills/3d-world-building/scripts/accesscheck.cjs http://localhost:3000
node <repo>/skills/3d-world-building/scripts/shoot.cjs --port 3000 --route home --tag home --points all
```

`finalcheck.cjs` says whether every page comes up with its scene drawing; `shoot.cjs` leaves
contact sheets in `.journey-check/shots/`.

### Trying a release in Codex

Open an empty temporary project and install the local candidate there with
`npx skills add <repo> --skill 3d-world-building -a codex --copy -y`.
Give a fresh Codex chat the same private brief used for the previous release. A useful brief
asks for a process with visible steps and a primary action leading to a second page.
Save the first desktop and phone frames before giving feedback. Follow the action and describe
what the destination adds. For the hardest step, look at a full-size capture with the captions
hidden and record what the object actually appears to do. Keep the brief, frames and follow-up
prompts together in the local test project.

### Checking the public gallery

Run `node gallery/build.cjs <new-output-directory>` to test and export all the rides listed in
the README. The gallery installs the starter's dependencies from `gallery/package-lock.json`.
Serve the output at `/3d-world-building/` to try the same links as GitHub Pages. A push to
`main` builds and deploys the gallery.

### Checking the plugin directory's folder

Anthropic's plugin directory reads the branch `claude-directory`. Do not edit that branch: a release makes
it, from `directory/`. `node directory/build.cjs <new-folder>` makes the same folder here and refuses what
the directory would refuse: a large file, a tool without an exact version, a README that does not name
every tool the skill fetches. `claude plugin validate <new-folder> --profile directory --strict` checks
its card. When the skill starts to run, fetch or send something new, say so in `directory/README.md`.

## Adding an example world

A world is a folder in `skills/3d-world-building/worlds/` with four files, and a line in
`worlds/index.json`:

- `world.js`: the world. It exports `TERRAIN`, `BUILT`, `SCATTER`, `WATER`, `AIR`, `LAMPS`,
  `ASSETS` and `SETTING` (each empty where the world has none), the places its rides name, and `EVERYTHING`.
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
