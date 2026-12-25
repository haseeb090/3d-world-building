# 3D World Building

Websites your visitors travel through. Tell Claude what you do and hand over what you have, and it designs and writes a site where scrolling is travelling: through a 3D world made in code, round your product, along a film, or into a real place.

![Sites made with it: a tea house on a pond by day, at dusk and at night, a cold can of tonic on pale stone, an observatory under turning stars, Saturn in an eyepiece, a walled garden with a red maple, a forest.](images/banner.jpg)

## Five kinds of site

- **A world**: a place built in code from your idea and your facts, such as a cafe, a street, a garden or a valley.
- **A product**: the thing itself on a lit set, made from its measurements with your flat print artwork on it: a can, a bottle, a jar, a tube, a pouch, a carton, a phone or a laptop. It turns, it opens, and visitors can take hold of it. You need no 3D model.
- **A film**: your footage, or a render, played by the scroll.
- **A place**: a room or a garden you scanned on a phone.
- **A photograph with depth**: one picture that opens up as the visitor moves.

## Try asking

- "Make my cafe's site a walk from the street, through the door, to the counter."
- "Here is the print artwork for our three drinks. Make the launch page: the can turning, a section for each flavour."
- "Turn my CV into a portfolio I can walk through: a valley, one stop for each job."
- "Our architect sent a ten-second fly-through of the building. Make it the site: you scroll, and you walk through it."
- "The 3D scene on my site makes laptops hot. Find out why and fix it."

## How it goes

1. **Claude interviews you.** It asks for what already exists (a website, a logo, print artwork, photographs, footage, a scan), looks at it, and asks only what that leaves open.
2. **It proposes a direction**: a place or a set for your subject, its light, colours and type. You choose, or let it choose.
3. **It writes the site into your project**: an engine that paces itself, then your world, your words and your pages.
4. **It looks at every stop**, wide and on a phone, where your session has a browser it can use, and mends what it sees.
5. **It puts nothing online unless you say so.**

What you get is an ordinary Next.js project in your own folder, yours to edit and to host wherever you like. The words are real HTML, so search engines and screen readers read the same page, and where a browser cannot draw 3D there is still a site.

## What is in the plugin

One skill, and all of it is text: 17 guides in Markdown, with the code for the site standing in them to be read. There are no programs, scripts, hooks or servers in the plugin, and nothing runs when you install it. Claude reads the guides and writes the code into your project, where you can read it too.

It is the smaller edition of a larger open-source project, [3D World Building on GitHub](https://github.com/haseeb090/3d-world-building), which also has thirty-seven finished examples and tools that measure and photograph a site.

## What you need

- **Claude Code**, or another place where Claude can write files and run your project.
- **Node 20.9 or later**, and a package manager.
- A browser with WebGL 2, which is every current one.
- For a film: your clip cut into frames. Claude does it with ffmpeg if you have it.
- For a scanned place: the file your scanning app exports. For a photograph with depth: the picture and its depth map.

## What happens on your computer

The plugin itself runs, fetches and sends nothing. While Claude builds a site with it, under the permissions you have set, this happens in your project:

- **Files are written**: the site's pages, styles and scene.
- **Your package manager installs the site's packages** from its usual registry: Next.js, React and three.js, and, for a scanned place, Spark, which draws scans. For a film, ffmpeg cuts your clip into frames, if you have it.
- **The site is run and built on your computer**, and opened in whatever browser tool your session has, to look at it.
- **Typefaces are fetched from Google Fonts when the site is built.** They are then served from your own site, so your visitors' browsers do not ask Google for them.

## Privacy

The plugin has no server, no account, no key and no analytics. It collects nothing, and its maker is sent nothing and keeps nothing. The sites it makes have no trackers and set no cookies.

- **What Claude reads for it**: what you hand over for your site (words, pictures, a logo, print artwork and, for a site about a person, perhaps a CV, a name or an address), the project you have it work in, and the web pages you name.
- **Where that goes**: into the files of your site, in your own project, on your computer. It goes nowhere else until you put the site online. Claude asks what must not appear before any words are written.
- **What other services are told**: the package registry and Google Fonts are asked for files, as above, and Next.js sends its own makers anonymous usage figures unless you turn that off ([nextjs.org/telemetry](https://nextjs.org/telemetry) says what and how). None of them is sent what you handed over.

What you tell Claude and the files you show it are handled by Claude, as in any conversation.

## If something goes wrong

- **The words are there, but no 3D.** The browser has no WebGL 2, or its graphics acceleration is switched off. The site is made to work without it.
- **The build fails.** Check that Node is 20.9 or later, and that the computer is online: typefaces are fetched while the site is built.
- **It feels slow, or a laptop runs hot.** Tell Claude which computer and which page. The skill has a guide for that.
- **It does not look good enough.** Say what you see, or send a picture of it. One change to the light does more than ten new things.

## Help

Questions and faults go to [the project's issues](https://github.com/haseeb090/3d-world-building/issues). Say which browser and which device you use, and what the page shows. Found a security problem? Please write in private, through [the maker's contact page](https://www.haseebkhizar.com/contact), and not in an issue.

## What was checked, and what was not

**Checked**, on Windows 11 with Chrome:

- Two example sites stand in the guides in full. Each was written out from the guides alone, built, and looked at stop by stop, wide, on a tablet and at phone size, upright and sideways, with the contrast of every line of text measured.
- The same two with less motion, by keyboard alone, without scripts, without WebGL, and with the graphics card lost halfway.
- Claude built two more whole sites from nothing but these guides and a short brief: a drinks launch and an observatory.
- New projects made from the guides install, build and run on Ubuntu 22.04 with Node 22, and the engine builds in a plain React project too.

**Not checked**: Safari and Firefox, a phone or a tablet in the hand (only windows of their size), a Mac, an older laptop, and the skill in Claude chat or Cowork.

## Licence

MIT. Made by [Haseeb Khizar](https://www.haseebkhizar.com) and sponsored by [Rubix Labs](https://www.hirubix.com).
