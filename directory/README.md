# 3D World Building

Websites your visitors travel through. Tell Claude what you do and hand over what you have, and it
builds a site where scrolling is travelling: through a 3D world made in code, round your product, along
a film, or into a real place.

![3D World Building, beside pictures from its example sites: a ring, a reef, a vault door, a cinema at night, a can among blueberries](../docs/banner.jpg)

See it before you install it: [every example, live](https://haseeb090.github.io/3d-world-building/), and
[a playground](https://haseeb090.github.io/3d-world-building/playground/) that puts your own label on a
can, a bottle or a box in your browser, with nothing uploaded.

## Install

With the button on the plugin's page in Claude's directory, or by typing this in Claude Code:

```
/plugin install 3d-world-building --marketplace haseeb090/3d-world-building
```

## Four kinds of site

- **A world**: a place built in code from your idea and your facts, such as a valley, a cafe, a circuit
  board or orbit.
- **A product**: the thing itself on a lit stage, made from its measurements with your flat print artwork
  on it. It turns, opens and comes apart. You need no 3D model.
- **A film**: your footage, or a render, played by the scroll.
- **A place**: a room or a garden you scanned on a phone.

Any of them can also have photographs that open into 3D depth, clouds of light that take the shape of
your word or your mark, and parts that move. The plugin brings 37 examples to start from. They are
starting points only: the world, the colours and the type of your site are designed for it.

## Try asking

- "Turn my CV into a portfolio I can walk through: a valley, one stop for each job."
- "Here is the print artwork for our three drinks. Make the launch page: the can turning, a flavour for
  each section."
- "Make my cafe's site a walk from the street, through the door, to the counter."
- "Our visualiser sent a ten-second fly-through of the building. Make it the site: you scroll, and you
  walk through it."
- "I scanned our shop on my phone. Let visitors walk in from the door to the counter."
- "The 3D scene on my site makes laptops hot. Find out why and fix it."

## How it goes

1. **Claude interviews you.** It asks for what already exists (a website, a logo, print artwork, photos,
   footage, a scan), reads it, and asks only what that leaves open.
2. **It sets up a site that already runs**, from the nearest example, with your name and your own material
   in it.
3. **It shows you two or three worlds and palettes** as real pages to scroll, and recommends one of each.
4. **It builds the pages**, looks at every stop on a laptop screen and a phone's, and makes the picture
   lighter where a weak machine would struggle.
5. **It puts the site online only when you say so.**

What you get is an ordinary Next.js project in your own folder, to edit and to host wherever you like. The
words are real HTML, so search engines and screen readers read the same page, and where a browser has no
3D there is still a site.

## What you need

- **Claude Code.** That is where the plugin was made and tested. It needs to run commands and keep files in
  a folder, and it has not been tried in Claude's chat or in Cowork.
- **Node 20.9 or later.**
- **Google Chrome**, so that Claude can look at the site while it works.
- **ffmpeg**, only to turn a video into a film site. It comes from [ffmpeg.org](https://ffmpeg.org).

## What it runs, fetches and sends

The plugin is one skill: guides for Claude to read, and plain Node scripts and source files. It has no
hooks, no MCP server and nothing that runs by itself. Claude runs the scripts as you work together, under
the permissions you have set.

**It runs, on your computer:**

- The skill's own scripts. They set up the site, check and cut out your artwork, turn a video into frames,
  make depth maps, take pictures of the site, and measure how smoothly it runs. They write to your site's
  folder, and to a temporary folder that they remove.
- The site's own commands: install, test, build, and serve on your computer. When you want to see it on your
  phone, it can be served to your own network too.
- Your Chrome, with no window, to open the site on your own computer and take pictures of it.
- ffmpeg, when you hand over a video.
- When it measures speed or checks other browsers, a reading of the graphics card's counters and driver: with
  nvidia-smi where there is one, and with PowerShell on Windows.

**It fetches:**

- The site's packages from npm, when the site is installed: Next.js, React, React Three Fiber and three.js.
- The site's typefaces from Google Fonts, when the site is built. They are then served from your own site,
  so your visitors' browsers never ask Google for them.
- Tools from npm, each at a fixed version and only when the work needs it: playwright-core 1.65.2, to drive
  your Chrome; @gltf-transform/cli 4.5.1, to make a 3D model's file smaller; and for depth maps
  @huggingface/transformers 4.3.2 with sharp 0.35.6. Those last two take about 480 MB, are kept in the
  folder .cache/3d-world-building in your home folder, and are asked about first.
- Only when you say yes: the model that guesses depth from a photograph, about 99 MB from Hugging Face, and
  test builds of Firefox and WebKit from Playwright's servers.

**It sends nothing of yours anywhere.**

## Privacy

The plugin has no server, no account, no key and no analytics. It collects nothing, and sends nothing to
its maker. Your artwork, photographs, footage and scans stay on your computer: even the depth model runs
there, on the processor. The sites it makes have no trackers and set no cookies.

Next.js, which the sites are built with, sends its own makers anonymous usage figures unless you turn that
off: [nextjs.org/telemetry](https://nextjs.org/telemetry) says what and how. What you tell Claude and the
files you show it are handled by Claude, as in any conversation.

## If something goes wrong

- **The words are there, but no 3D.** The browser has no WebGL 2, or its graphics acceleration is switched
  off. The site is made to work without it.
- **The install or the build fails.** Check that Node is 20.9 or later, and that the computer is online: the
  typefaces are fetched while the site is built.
- **A script says that playwright-core was not found.** Its message gives the one command that puts it in.
- **The site feels slow, or a laptop runs hot.** Ask Claude to find out why and fix it. The skill has the
  scripts to measure it with.

## Help

Questions and faults go to [the project's issues](https://github.com/haseeb090/3d-world-building/issues). Say
which Node and which browser you use, and what the page shows. Found a security problem? Please write in
private, through [the maker's contact page](https://www.haseebkhizar.com/contact), and not in an issue.

## What was checked, and what was not

All 37 examples were set up, tested and built on Windows 11 and on Ubuntu. Every stop of every page was
looked at in Chrome at desktop, tablet and phone sizes, and every chapter's link was followed in Firefox and
WebKit. Nothing has been run on macOS, and no real phone has been through it yet.
[The project's own page](https://github.com/haseeb090/3d-world-building#status) has the full account.

A few of the examples hold shapes as long lines of numbers: a coat, a length of silk, the outlines of
letters. Each of those files says at its top what it holds.

## Licence

MIT. Made by [Haseeb Khizar](https://www.haseebkhizar.com) and sponsored by
[Rubix Labs](https://www.hirubix.com). The source is
[on GitHub](https://github.com/haseeb090/3d-world-building).
