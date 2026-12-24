# Devices: other browsers and real phones

Everything else in this skill is checked in desktop Chrome. Visitors arrive in Safari on an
iPhone, Chrome on Android, Firefox, Safari on a Mac. Two checks cover them, and neither replaces
the other:

- `scripts/devices.cjs` runs on this machine, headless, in Chrome, Firefox and WebKit, at a
  desktop size and at phone sizes. It finds what breaks in another engine's JavaScript, CSS and
  layout. It is not a phone.
- The devices kit puts a check in the site itself: open the site with `?devicecheck` on a real
  device and it rides itself and shows its report on that device's screen. It is the only way
  to know what a real phone's graphics do with the scene.

## What `devices.cjs` is, and is not

```bash
cd <project>                                    # every page under app/(journey) is checked
npm run build && npm run start                  # a production build
node <skill>/scripts/devices.cjs http://localhost:3000 [--engines chromium,firefox,webkit] [--phones]
```

For each engine, size and page it says whether the page came up with its scene ready or fell
back to plain HTML as designed, whether any page or console error was raised, whether the page is
wider than its window (a phone then lays the whole page out wider, and the header's last link is
off the screen), whether the scene is blank (its pixels must vary), whether the page scrolls,
whether the ride follows the scroll (with reduced motion the scene must cut to the next beat), and
whether reduced motion holds the scene still. One table; anything not as expected is marked `<`. A
picture of each page's first screen is left in `.journey-check/devices-*.png`: look at them. It
times nothing.

`--phones` adds three phone sizes with touch (and the mobile mode Chrome and WebKit have; Firefox
has none): 390x664 and 360x800 upright, and 750x342 on its side. A phone size is a narrow window
that says it has a touch screen. The page is scrolled by script, not by a finger.

It needs playwright-core and the Firefox and WebKit builds that version of it installs:

```bash
npm i --prefix .journey-check/tools playwright-core@1.65.2
node .journey-check/tools/node_modules/playwright-core/cli.js install firefox webkit   # a download, once: ask first
```

The version of playwright-core must be the one that installed the builds: each version looks
for its own build numbers (`browsers.json` in the package) in the browsers folder
(`%LOCALAPPDATA%\ms-playwright`, `~/Library/Caches/ms-playwright`, `~/.cache/ms-playwright`).
Where builds are already there, find the version whose `browsers.json` names them rather than
download new ones. `PLAYWRIGHT_CORE=<path to the package>` points the script at it. Chrome is the
one already installed (channel `chrome`), as in the other scripts.

An engine whose build is not there prints `DID NOT START` in its rows and the run goes on with
the others. Where the download is not allowed, or nobody can be asked, run what is installed
(`--engines chromium`) and write in the handoff, in these words, which engines were never run:
"Firefox and Safari's engine were not checked on this machine". A row that did not start is not
a pass, and leaving it out of the report reads as one.

**Every engine is kept off the graphics card**, and the run prints how it knows: the graphics
the page is given, and, on Windows, the graphics driver files the engine's own processes have
loaded (a card's driver, or a software one).

| Engine | What is set | What shows it held |
|---|---|---|
| Chrome | `--use-angle=swiftshader --enable-unsafe-swiftshader`, and `VK_LOADER_LAYERS_DISABLE=~implicit~` in its environment | the page is given "SwiftShader"; `vk_swiftshader.dll` loaded and no card driver |
| Firefox | preferences `webgl.angle.force-warp`, `webgl.force-enabled`, `layers.acceleration.disabled`, `gfx.webrender.software` | the page is given "Microsoft Basic Render Driver" (WARP, Windows' software Direct3D); `d3d10warp.dll` loaded and no card driver |
| WebKit | WebGL refused in the page | no WebGL context; no graphics driver loaded |

Without the Vulkan setting, Chrome draws with SwiftShader all the same but loads the card
maker's driver file: it is registered as a layer every Vulkan program takes. WebKit has no
switch: Playwright's WebKit on Windows draws WebGL with the graphics card whatever
`ANGLE_DEFAULT_PLATFORM` says (tried: `warp`, `d3d9`, with `--disable-accelerated-compositing`
too; the card's driver was loaded each time). So **its pages are checked as plain HTML**: the
fallback, never the scene. Both Chrome and Firefox drawn in software choose the `lite` picture
(the shell takes a software renderer for a weak one), so `full` is never seen here either.

What it is not:

- **Playwright's WebKit on Windows is not Safari**, and not Safari on an iPhone. It is WebKit's
  engine built for Windows: the same parser, layout and JavaScript engine family, but not
  Apple's graphics, not iOS's memory limits, not its toolbars that come and go, not its way of
  scrolling. A pass there says the page's code and layout hold in WebKit. It says nothing of
  WebGL on an Apple device.
- Nothing here is a phone's graphics, a phone's memory or a phone's heat.
- Firefox here draws WebGL through WARP, not through a graphics card's driver: a driver's own
  quirks are not seen.

## The check a real phone runs: `?devicecheck`

The devices kit (`--kit devices` on a new site, or `add-kit.cjs <site> devices`) adds one part
over the page that does nothing on an ordinary visit. With `?devicecheck` in the address it:

1. waits for the scene to come up (or notes that the site chose plain HTML),
2. rides the page from top to bottom by itself (about a screen a second and a bit),
3. shows a report on the device's own screen: the browser, the graphics the device says it has,
   which picture the site chose (full, lite, plain HTML), whether the scene came up and how long
   after the page began to load, errors caught while it ran, whether the WebGL context was lost,
   the pictures the scene drew against the frames the display showed while it rode, whether the
   site turned its picture down, reduced motion, and the window's size;
4. gives one line to copy and send back.

Nothing is sent anywhere: it is the owner's reading of their own device, on that device.
Errors raised before the check's part mounted are not caught. The pictures counted are frames
in which the scene drew anything to its own canvas: the engine does not draw on every frame of
a fast display when nothing needs it, so fewer pictures than frames is not by itself a fault.
What fails is a scene that did not come up, an error, a context lost and not given back, or a phone that drew so
few pictures the ride looked like slides (look at the phone while it rides).

To open it on a phone on the same network:

```bash
npm run build
node node_modules/next/dist/bin/next start -H 0.0.0.0   # served to the network
node <skill>/scripts/lan.cjs 3000                       # prints http://<this machine>:3000/?devicecheck
```

The address is plain http, so the phone may say the page is not secure; on plain http the
clipboard is not offered, so "Copy the line" selects the line for the phone's own copy. A
firewall may ask the first time whether to let the server be reached: on a private network,
yes. On a deployed preview, add `?devicecheck` to its address instead.

## Before a site ships: the matrix

Fill it in, with the line each device gave. A row not filled is said to be not checked.

| Device | Browser | How | Pass |
|---|---|---|---|
| This machine | Chrome, Firefox, WebKit, desktop and phone sizes | `devices.cjs --phones` | every row ok, no errors, the pictures looked at |
| An iPhone | Safari | `?devicecheck` over the network or on a preview | scene up (or plain HTML by design), no errors, context kept, the ride moved smoothly to the eye, the copy read at every beat |
| An Android phone | Chrome | `?devicecheck` | the same |
| A Mac | Safari | `?devicecheck` | the same, and the full picture where the Mac's graphics carry it |
| Any desktop | Firefox | `?devicecheck` | the same |

Every browser on an iPhone is Safari's engine underneath, whatever its name: Chrome on an
iPhone is a check of Safari, not of Chrome. An iPad asking for the desktop site says it is a
Mac. A device that falls back to plain HTML passes only if the copy reads, the links work and
nothing is left half drawn. Hand back the lines as they came, with the device's name.

## What was found on each engine here

Run on five examples (valley, cafe, orbit, street, reef), each built for production with its
home page and its second page, on Windows, in Chrome 158, Firefox 158 (Playwright's build) and
WebKit (Playwright's build, version 27.2), at 1280x720 and at both phone sizes: 90 checks.

- **Chrome (SwiftShader)**: every page came up with its scene, `lite` at every size; no page
  or console error; the canvas drew a varied picture; the page scrolled; with reduced motion
  switched on live the scene cut to a later beat and held there.
- **Firefox (WARP)**: the same on every page and size. Firefox has no mobile mode, so its phone
  sizes are a narrow desktop window: body copy wraps a word earlier than in Chrome in places (its
  own text measuring), which moves a bottom-anchored panel up a line. Not a fault, but look at
  Firefox's phone pictures before calling a panel's height final.
- **WebKit (WebGL refused)**: every page fell back to plain HTML as designed: the heading,
  copy and links painted over the theme's own background, no error, and the page scrolled. A
  journey with a `poster` shows that still behind the copy as well. On a
  phone that first screen is the theme's gradient above a panel at the foot: as designed, but
  bare. Its user agent says Safari on a Mac, which it is not.
- **Context loss** (found with `?devicecheck`, by losing the stage's context on purpose in
  Chrome): the stage stayed "ready" and the page was left white behind the copy, with no
  scene and no fallback. Browsers usually give a lost context back at once, and three then takes
  it up again (checked: it did); one not given back leaves the page broken. The fix, falling back
  to plain HTML when a lost context is not given back within three seconds, is asked for in the
  engine (`Stage.js`) and was proved on a test site.
- **Not seen here**: the `full` picture in any engine (software drawing always chooses `lite`);
  WebGL in WebKit; a finger's scroll; a real phone. The first real-phone readings are the
  owner's to take.

What a pass in `devices.cjs` does not prove: that the ride follows the scroll with full motion
(it is checked with reduced motion, where the scene must cut; with full motion only that the page
scrolls and the scene draws), and that the ride follows in the scene rather than in the page's
own background (both change between beats). Its "not blank" check was proved to fail on a
canvas made invisible (`NOT DRAWN`) and on a stage of one colour (`BLANK`).
