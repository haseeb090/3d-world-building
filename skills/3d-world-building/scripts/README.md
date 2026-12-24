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
(see the top of `site.cjs`): the live address, the two graphics adapters, and a list of pages
when only some are to be checked (left out, every page under `app/(journey)` is found).
Output a script makes by itself goes to `.journey-check/`: git-ignore that too.

`JOURNEY_CPU=1` before any of them draws the scene on the processor (SwiftShader) instead of the
graphics card: slow, but the same picture on any machine, and the card is left alone. Use it to
look at frames where the card is busy, absent or not to be touched, never to time anything. A
page drawn this way also starts in `lite`, as a weak machine would.

They were written against the bundled engine and rely on its markup: `.journey-stage` (with
`data-ready` once the scene is up), `.journey-main`, `[data-journey-beat]`, `.journey-note`. A few are tied
to one site's pages and are marked "adapt". Each file's opening comment gives its
arguments in full.

The scripts were written and run on Windows with Chrome; the graphics flags are chosen by
platform, and the parts that read the GPU's load (`gpu.cjs`) are Windows only.

## Starting

| Script | What it does |
|---|---|
| `new-site.cjs <folder> [--world name] [--theme name] [--kit name]` | Lays down a new site from `starter/`, one example and the kits that example needs. It builds and rides as it stands. Nothing is installed and nothing outside the folder is touched. An example asked for by name or kind has the one look it was lit for; with none named, or with `--theme`, the starter's placeholder palettes are there too, and a picker to compare them. |
| `new-site.cjs <folder> --kind product --form can --label art.png` | The same, from the first example of a kind (`world`, `product`, `film`, `place`) and form. An option it does not know (`--label`) is handed to the example and its kits, which put the owner's own file in. |
| `add-kit.cjs <site folder> <kit>[,<kit>]` | Adds a kit to a site that exists: its files, what it needs in `package.json`, and the two lists the engine reads. A file the site already has is left alone and named (`--force` replaces it). A path in place of a name adds a kit written for that site or another (a folder with a `kit.json`), kept in the site's `journey-kits/`. With no arguments it lists the kits. `kits.cjs` is what both scripts share. |

## The owner's pictures

They use `sharp` only (Next.js brings it), and need no server and no browser.
`references/material-tools.md` has an example run of each and what each cannot do.

| Script | What it does |
|---|---|
| `label-check.cjs <label> --form can [--wrap 207x100]` | Checks label artwork against its pack (shape, stretch, sharpness for a close-up, seam, clear parts) and draws it wrapped, front and back. Exits 1 if it will not do. Run it on every label before it goes on a pack, and show the owner the picture. |
| `cutout.cjs <photo>` | Takes a plain ground away and trims to the thing; refuses a ground that is not plain. |
| `profile.cjs <photo> [--height mm]` | A round thing's outline as a lathe profile for a form of its own, with a check picture. |
| `sprites.cjs <pictures...>` | Every cut-out in the pictures, packed into one atlas with its cells as JSON. |
| `finish.cjs <label> --foil <colour or mask> [--emboss mask] [--varnish mask] [--gleam 0.24] [--edge px]` | Roughness, metalness and normal maps for foil, embossing and spot varnish (a gloss over matt print). `--edge` is how wide a raised part's slope is: narrow for small type. With `--varnish` alone it writes the roughness map only. |
| `depth-map.cjs <photo>... [--out folder] [--model small\|base] [--yes]` | A depth map for each photograph (white near, black far), guessed by Depth Anything V2 on the processor. Unlike the rest it needs tools installed once per machine outside the site (about 480 MB, `--setup` says how) and a model fetched on the first run (`--yes`; small is 99 MB, Apache-2.0; base is non-commercial only). Ask the owner before both. `references/depth.md`. |
| `depth-layers.cjs <photo> <depth> [--layers 4] [--fill clean.png] [--out folder]` | Cuts a photograph into layers where its depth falls into bands and fills in on each what the nearer ones hid (from round the hole, or from a clean plate), with `layers.json` for the depth kit. |

## The owner's footage and scan

| Script | What it does |
|---|---|
| `film-frames.cjs <video or folder> --out public/film/home [--count] [--crop auto\|x,y,w,h] [--width 1920] [--half] [--portrait 9:16 [--fit top]] [--focus x,y \| "frame:x frame:x"] [--poster n] [--format webp\|avif\|jpg] [--quality]` | A film's frames from a video (needs `ffmpeg` on the path) or a folder of stills: the frames, a half-size set, a set cut for phones (one that can follow its subject, with keyed `--focus`), posters, and `film.json` with the bytes of each. Finds black bars and cuts them off with `--crop auto`; says whether the phone set will look sharp; writes a contact sheet of the frames beside their phone cut. Prints the lines to put in the journey. `references/films.md`. |
| `bake-ride.cjs --route home --frames 240 --size 1920x1080 --out <folder> [--video ride.mp4]` | Turns a page's live ride into stills (and a video) for a film or a launch clip: the timeline stepped evenly, each frame waited on until the camera rests. Needs `hook.cjs` on and a build with it. |
| `place-check.cjs <scan.spz\|.ply\|.splat> [--room 6.4x4.2 \| --scale n] [--turn r] [--crop box] [--cut box]... [--out file] [--view file.png [--extent x0,z0,x1,z1]] [--walls file.png]` | A scan before it goes in the world: how many splats, how heavy, which way is up, the turn that squares its walls and its size along them, the scale from the room's measured floor (`--room`, warning when its two sides disagree by more than 3%), and the `PLACES` line to paste, with any crop and cuts on it. Points at what may be a person standing clear of the walls and at floaters, with their boxes. Crops and cuts it by boxes in the world's metres and writes PLY or SPZ. `--view` draws it from above and the side; `--walls` draws each wall from inside and a slice at standing height, to find a door, a window or a person and read a `--cut` box off the grid. Warns past a phone's budget. `references/places.md`. |

## Looking at it

| Script | What it tells you |
|---|---|
| `shoot.cjs` | Frames of a page at chosen points of its beats (`--points all` for every beat), tiled into contact sheets. `--size`, `--reduced`, `--base` or `--port`, `--query "theme=name"` for a palette, `--script` for clicks. `--stops` wheels down the page a notch at a time and pictures each place it comes to rest: on a page with section stops, those are what a visitor sees, and `--points` are not (a page that scrolls freely rests at up to sixty places, which takes many minutes drawn on the processor; each sheet is written as it fills, so a run cut short leaves what it took). Use `--clean` for the finished page or `--scene-only --full` to judge the world with its captions hidden. `--poster <file>` writes one picture of the page's opening view, the world alone, for a journey's `poster`. On a page with a scan (the place kit), pictures taken under `JOURNEY_CPU=1` draw at most 12,000 of its splats and are not evidence of how the scan looks: for stills that decide anything, add `--reduced --query splats=all --wait 4000` (every splat drawn; with `--reduced` the ride cuts to the stop, where a moving ride at full count crawls; 4 s was enough at 216,000 splats). |
| `tour.cjs` | A `--script` for `shoot.cjs` that walks the site by the header's links, back through history and out by the footer, with a frame and a state line at each stop. |
| `finalcheck.cjs` | Every page comes up with its scene (or its film) ready and no page or console error, and the scene is drawn at rest and on the move (a film draws only on the move). For a film page it says whether three.js was fetched: on a site of films alone it should not be. Leaves a picture of each page's first screen. Run before a push and against the live site after. |
| `accesscheck.cjs` | On a generated site's home route, checks painted headings and links during warm-up and with JavaScript or WebGL unavailable. Exercises Back during a scene change, then compares desktop and phone scene pixels across reduced-motion cuts and live preference changes. Takes the graphics card away for a moment and gives it back: the scene must start again. Takes the same base URL as `finalcheck.cjs`. |
| `devices.cjs [base] [--engines chromium,firefox,webkit] [--phones]` | The site in Chrome, Firefox and WebKit, at desktop and phone sizes: each page up (or plain HTML as designed), no error, no wider than its window, not blank, scrolls, the ride follows, reduced motion holds. Every engine is kept off the graphics card and the proof is printed. It is not Safari and not a phone (`references/devices.md`). |
| `lan.cjs [port] [route]` | The address a phone on the same network opens, with `?devicecheck`: the report the `devices` kit shows on the device's own screen. |
| `loader-hidden.cjs` | Holds animation frames back as a background tab does: the loader must still end "off". |
| `focuscheck.cjs` | Out of focus: thirty a second at once, sixty again when scrolled; a hidden tab is not drawn for. |
| `wake.cjs` | The scene plays again after the graphics context is lost, the page is frozen, or the window is held still for minutes. |

## Proving a change draws the same

| Script | What it tells you |
|---|---|
| `hook.cjs` | Puts three measuring lines (marked `// MEASURE`) into the stage; `hook.cjs off` takes them out. Needed by `frames.cjs` and `perf.cjs --fix`. Never commit with the hook on. |
| `frames.cjs` | The scene at every beat of every page with the clock and resolution pinned and the lighter picture held off, by the strict procedure in `references/measuring.md`. |
| `cmp.cjs` | Two folders of frames compared pixel for pixel. |
| `layoutcheck.cjs` | Where every beat, box and the footer lie, at three window sizes. Run before and after and diff. `--boxes` adds a site's own things. |
| `styles.cjs` | The computed style of every element on every page, recorded and compared, with a third recording to cancel noise. |

## Measuring

| Script | What it tells you |
|---|---|
| `pace60.cjs` | Pictures a second while scrolling, how even the gaps are, and how soon the first picture comes after a scroll begins. |
| `resume.cjs` | The first frames after a stop, from rest at sixty, at thirty, and from no rest. |
| `present.cjs` | Frames the browser really puts on the display at rest, from a trace: finds a pointer or a CSS animation that keeps the page compositing. |
| `gpu.cjs` | Pictures a second, draw calls, and the adapter's load at chosen stops, at the real pace. Uses `nvidia-smi` and Windows counters where they exist. |
| `perf.cjs` | What every beat of every page costs to draw, with parts of the picture switched off in turn (`--split`, `--kinds`), on either adapter where they are written down, with the CPU slowed. |
| `timeline.cjs` | Main-thread time by kind of work while a page loads, and the long tasks with what was in them. `--cpu 6` slows the processor. |
| `prof.cjs` | Where main-thread time goes by function, on load or (`--ride`) while scrolling. |
| `load.cjs` | What a first visit costs: bytes by kind, the biggest files, when things happen. |

## Rules for running them

- Timing runs one at a time, on an idle machine, from one orchestrating script
  (`references/measuring.md`). The looking-at and proving scripts can run alongside other work,
  but not several at once while capturing pixels.
- Pass a route without its leading slash (`about`; `home` or `""` for the front
  page). Git Bash turns a leading slash into a Windows path (so does `film-frames.cjs --url
  /film/home`: leave `--url` out, or set `MSYS_NO_PATHCONV=1`).
- A live site is checked read only.
