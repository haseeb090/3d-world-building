---
name: "3d-world-building"
description: "Build a website the visitor travels through by scrolling, with three.js in a Next.js or React project. Five kinds: a 3D world made in code (a room, a street, a garden, a valley); a product on a lit set, built from its measurements and its own print artwork with no 3D model (a can, a bottle, a jar, a tube, a pouch, a carton, a phone, a laptop), which turns and opens; a film played by the scroll; a real place scanned on a phone; a photograph with depth. It interviews, designs from what the owner has, writes the site into their project, and looks at every stop. Use it whenever the user asks for a 3D website, a journey or walkthrough, a cinematic, immersive or scroll-story site, a 3D product, packaging, cafe, hotel, portfolio or launch page, a scroll-driven video, a gaussian splat or parallax photo page, or wants an existing three.js scene to look better or run lighter, even if they do not say 3D."
license: "MIT"
---

# 3D World Building

A site made with this skill is one scene and a way through it. The scene is mounted once and lives on from page to page. Each page hands it a **journey**: where the camera goes, what the words say at each
stop, notes pinned to places. The page itself is ordinary HTML in tall sections over the scene, and how far it is scrolled is the clock.

The guides beside this page hold the method and the code: an engine, a light with bounced light and real shade, a builder for anything made of parts, twenty-seven materials, land, trees, water and weather, packs at their
real measures, films, scans, photographs with depth, and two whole sites to read. The code stands in the guides as text. **You write it into the user's project**, file by file, only the files that site uses, changed as that site asks.

The skill carries no look of its own. The world, the hour, the colours and the type are designed for each site from its own brief.

## Which kind

| Kind | The visitor gets | Made from |
|---|---|---|
| **A world** | A ride through a place | Code: shapes, land, light |
| **A product** | The thing itself on a set: it turns, opens, is taken hold of, changes flavour | Its measures and the owner's flat artwork. No model needed |
| **A film** | Real footage or a finished render, one frame for each point of the scroll | The owner's clip |
| **A place** | A real room or garden, as it is | A scan made on a phone |
| **A photograph with depth** | One picture with room in it | The picture, and a grey picture of its depth |

What the owner has decides it, more than taste: artwork makes a product, footage a film, a scan a place, a story a world. They mix.

## The order of work

Each stage ends in something the owner can say yes or no to. Weeks have gone into directions that were then rejected on sight.

1. **Interview.** Ask for what exists, look at every file of it, ask only what it leaves open, write the brief. Read `references/interview.md`. When the request already says enough, say what you understood in a few lines and go on.
2. **Direction.** Two or three places or sets for this subject, each with its hour, colours and type, and the one thing that happens there. Show them as rough pages and recommend one. Read `references/design.md` and `references/world-ideas.md`.
   When the user wants no choosing, or cannot be asked, choose, say which and why, and go on.
3. **The engine, and a first picture.** Write the files of `references/engine.md` and `references/light-and-picture.md`, and see sky, sun, shadow and scroll work over one plain shape before building anything.
4. **The words and the views, together.** Four to seven beats, each one thing said and one composed view. Read `references/copy.md`.
5. **The world, a part at a time**, the one thing that happens first, looked at after each part from the camera's real stops. Read the guide for the kind, and the whole example nearest to it before starting.
6. **Look at everything**, at every stop, wide and on a phone, with less motion, without WebGL, and in motion. Mend the largest fault first, and look again. Read `references/checking.md`.
7. **Hand over.** Say what was made, what was not checked, and what the owner has to supply. Put it online only when they say so.

For something smaller on a site that exists (a new page, a dull picture, a slow scene) go straight to the guide that covers it.

## What to read, and when

| Guide | What is in it | Read it |
|---|---|---|
| `references/interview.md` | What to ask for, which kind it makes, what is kept exactly, the brief | First |
| `references/design.md` | From the brief to a place, its views, its light | Before anything is drawn |
| `references/world-ideas.md` | Worlds by trade and by kind of place | When proposing |
| `references/engine.md` | The files, the packages, the page, the camera, the scene, the journey's fields, what a world gives back | Before writing any code |
| `references/light-and-picture.md` | The hour, lamps, bounced light, the developed picture, the lens, and what is wrong when it looks wrong | With the engine, and again with each picture |
| `references/building.md` | Shapes, true measures, materials, the owner's models, pictures and lettering | For anything made of parts |
| `references/land.md` | Land, grass, trees, stones, water, leaves, snow, rain, steam | For anything out of doors |
| `references/moving.md` | Parts that hinge, slide, mesh and come apart, what answers the hand, openings | When something moves |
| `references/products.md` | Packs, finishes, the set, the look of a real shoot, what to ask for | For a product |
| `references/films.md` | Footage into frames, and the page | For a film |
| `references/places.md` | A scan, and riding inside it | For a scanned place |
| `references/photographs.md` | A picture and its depth | For a photograph with depth |
| `references/copy.md` | The words, the type, reading over a picture, how words arrive | Before writing words |
| `references/example-world.md` | A whole world site: a tea house on a pond | Before building a world |
| `references/example-product.md` | A whole product site: a tonic on stones | Before building a product's set |
| `references/checking.md` | Looking, driving it, speed, going online, telling the owner | Before showing anything |

The guides with code are long. Read each when its stage comes, not all at once. Every file stands whole in a block, under a line that is only its path. Copy it out exactly the first time, notes and all, then change it: most of its odd-looking lines mend a fault that was seen. A few lines of script of your own, which write each block to the path above it, do that without slips and without typing it all again.

## What a good one has

- **An opening that would work as a photograph on its own**, and be known for this business at the size of a thumbnail.
- **One thing that happens** that could not happen on a flat page, done by the visitor's scroll or hand.
- **A light that comes from somewhere**, a lit side and a shaded side on everything.
- **Near, middle and far** in every view.
- **Things made properly where the camera comes near**: rounded edges, true thickness, true measures, held up by something.
- **Words that belong to their view** and can be read at a glance.
- **An end at the visitor's next step.**

And what gives a poor one away: floating shapes with nothing to do with the subject, plain boxes, a flat even light, a purple glow, glass cards over the scene, words that would fit any business, everything moving at once.

## Rules that hold everywhere

- **Design for this subject.** The two example sites show how, and are never given to an owner with the names changed.
- **What the owner gives outranks what you would invent**: their idea, colours, typefaces, logo, artwork, photographs, scan. They are used as they are.
- **Never invent a fact**: a number, a date, a client, a claim, a review. Mark what is missing.
- **Ask what must not appear**, before any words are written.
- **Never let generated lettering stand in for real artwork**, and tell the owner what is a stand-in.
- **Nobody is shown who has not said yes**, and nothing that is not the owner's to show.
- **Show it in the scene.** A section with no place in the world is a slide with a wallpaper behind it.
- **The camera holds still while the visitor reads**, never cuts through a thing, and never turns faster than the eye can follow.
- **The words are real HTML**, complete without the scene, in the right order, reachable by the keyboard.
- **Less motion is honoured**: views cut, and nothing drifts.
- **One canvas, one loop.** What moves is moved in the world's `step`.
- **Look before you say it is good.** A build that passes can draw nothing. If you could not look, say so.
- **Say what was not checked**: a real phone, Safari, an old laptop.
- **Install, commit, push and publish only as the user has allowed.**
