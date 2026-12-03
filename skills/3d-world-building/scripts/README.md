# Scripts

Capture, check and measure tools. They drive the Chrome already on the
machine through `playwright-core`, headless, so no window is raised and no browser is downloaded.

Run them from the project's root. They find `playwright-core` (and `sharp`, which Next.js
brings) in the project, or in a git-ignored tools folder:

```bash
npm i --prefix .journey-check/tools playwright-core     # once; git-ignore the folder
node <skill>/scripts/finalcheck.cjs http://localhost:3000
```

They need the site served: `npm run build`, then `npm start` (or `npm run dev`). On Windows,
`npx` and `npm` start the server through a shell of their own, so stopping that one leaves
`next` running and holding the port. There, start it with node directly and stop it by its
port, once you have checked the port's process is the `node` you started (another program may
already listen on a port you would pick):

```powershell
node node_modules/next/dist/bin/next start -p 3000
Get-NetTCPConnection -LocalPort 3000 -State Listen | ForEach-Object { Get-Process -Id $_.OwningProcess }  # yours?
Get-NetTCPConnection -LocalPort 3000 -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess }
```

What differs between sites and machines is read from `journey.check.json` in the project's root
(see the top of `site.cjs`): the list of pages, the live address, and the two graphics adapters.
Output a script makes by itself goes to `.journey-check/`: git-ignore that too.

`JOURNEY_CPU=1` before any of them draws the scene on the processor (SwiftShader) instead of the
graphics card: slow, but the same picture on any machine, and the card is left alone. Use it to
look at frames where the card is busy, absent or not to be touched, never to time anything. A
page drawn this way also starts in `lite`, as a weak machine would.

They were written against the bundled engine and rely on its markup: `.journey-stage` (with
`data-ready` once the scene is up), `.journey-main`, `[data-journey-beat]`, `.journey-note`. A few are tied
to one site's pages and are marked "adapt". Each file's opening comment gives its
arguments in full.

Those marked "not rerun" have not been run since they were generalised: treat them as starting
points. The scripts were written and run on Windows with Chrome; the graphics flags are chosen
by platform, and the parts that read the GPU's load (`gpu.cjs`) are Windows only.

## Starting

| Script | What it does |
|---|---|
| `new-site.cjs <folder> [--world name] [--theme name]` | Lays down a new site from `starter/` and one example world. It builds and rides as it stands. Nothing is installed and nothing outside the folder is touched. |

## Looking at it

| Script | What it tells you |
|---|---|
| `shoot.cjs` | Frames of a page at chosen points of its beats (`--points all` for every beat), tiled into contact sheets. `--size`, `--reduced`, `--base` or `--port`, `--script` for clicks. Use `--clean` for the finished page or `--scene-only --full` to judge the world with its captions hidden. |
| `tour.cjs` | A `--script` for `shoot.cjs` that walks the site by the header's links, back through history and out by the footer, with a frame and a state line at each stop. |
| `finalcheck.cjs` | Every page comes up with its scene ready and no page or console error, and the scene is drawn at rest and on the move. Leaves a picture of each page's first screen. Run before a push and against the live site after. |
| `accesscheck.cjs` | On a generated site's home route, checks painted headings and links during warm-up and with JavaScript or WebGL unavailable. Exercises Back during a scene change, then compares desktop and phone scene pixels across reduced-motion cuts and live preference changes. Takes the same base URL as `finalcheck.cjs`. |
| `loader-hidden.cjs` | Holds animation frames back as a background tab does: the loader must still end "off". |
| `focuscheck.cjs` | Out of focus: thirty a second at once, sixty again when scrolled; a hidden tab is not drawn for. |
| `wake.cjs` | The scene plays again after the graphics context is lost, the page is frozen, or the window is held still for minutes. Not rerun here. |

## Proving a change draws the same

| Script | What it tells you |
|---|---|
| `hook.cjs` | Puts three measuring lines (marked `// MEASURE`) into the stage; `hook.cjs off` takes them out. Needed by `frames.cjs` and `perf.cjs --fix`. Never commit with the hook on. Not rerun here. |
| `frames.cjs` | The scene at every beat of every page with the clock and resolution pinned and the lighter picture held off, by the strict procedure in `references/measuring.md`. Not rerun here. |
| `cmp.cjs` | Two folders of frames compared pixel for pixel. Not rerun here. |
| `layoutcheck.cjs` | Where every beat, box and the footer lie, at three window sizes. Run before and after and diff. `--boxes` adds a site's own things. |
| `styles.cjs` | The computed style of every element on every page, recorded and compared, with a third recording to cancel noise. Not rerun here. |

## Measuring

| Script | What it tells you |
|---|---|
| `pace60.cjs` | Pictures a second while scrolling, how even the gaps are, and how soon the first picture comes after a scroll begins. |
| `resume.cjs` | The first frames after a stop, from rest at sixty, at thirty, and from no rest. |
| `present.cjs` | Frames the browser really puts on the display at rest, from a trace: finds a pointer or a CSS animation that keeps the page compositing. |
| `gpu.cjs` | Pictures a second, draw calls, and the adapter's load at chosen stops, at the real pace. Uses `nvidia-smi` and Windows counters where they exist. |
| `perf.cjs` | What every beat of every page costs to draw, with parts of the picture switched off in turn (`--split`, `--kinds`), on either adapter where they are written down, with the CPU slowed. Not rerun here. |
| `timeline.cjs` | Main-thread time by kind of work while a page loads, and the long tasks with what was in them. `--cpu 6` slows the processor. |
| `prof.cjs` | Where main-thread time goes by function, on load or (`--ride`) while scrolling. |
| `load.cjs` | What a first visit costs: bytes by kind, the biggest files, when things happen. |

## Rules for running them

- Timing runs one at a time, on an idle machine, from one orchestrating script
  (`references/measuring.md`). The looking-at and proving scripts can run alongside other work,
  but not several at once while capturing pixels.
- Pass a route without its leading slash (`about`; `home` or `""` for the front
  page). Git Bash turns a leading slash into a Windows path.
- A live site is checked read only.
