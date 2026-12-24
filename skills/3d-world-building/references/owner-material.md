# The owner's own material

What the owner hands over outranks anything this skill would invent: their idea of the world,
their brand, the site they have now, their photographs and their models. This file says how to
take each in, what to keep exactly, and what is still free to design. Read it whenever a brief
comes with any of them.

## Take stock first

Before designing anything, list what was handed over in the brief (`interview.md`), one row a
thing:

| Thing | What it is | What it is for | Kept exactly | Free to change | Source and rights |
|---|---|---|---|---|---|
| `logo.svg` | The mark and wordmark | Header, site icon, the shop sign | The drawing, its two colour pairings, clear space | Its size | The owner's own |
| `kestrel-one.glb` | The product, 10 MB | The hero of the home ride | Its shape and colours | Its file size, scale, orientation | The owner's own |
| `studio.jpg` | Photograph | The studio panel | The picture | Its crop and size | The owner's own; no client in it |

"Kept exactly" is what the owner, or their brand guide, would call a mistake if it changed.
Ask where the guide is silent. Anything without clear rights (a model from a marketplace, a
photograph found online) is marked and asked about before it is used.

**Open every file and read what it says, before building.** A file's name and its metadata are
what somebody typed; the picture is what the visitor will see. Render each one (an SVG to a PNG
with `sharp`, a label through `label-check.cjs`, a model through `@gltf-transform/cli inspect`
and a first render, a clip through `film-frames.cjs` and its contact sheet, a scan through
`place-check.cjs --view`) and look at it: the
name a logo actually spells, the flavour and the size printed on a label, who and what is in a
photograph or a scan, the numbers on a printer's note. Write down every place where a file
disagrees with the brief or with another file (a logo that spells another name, a label made
for another pack, a size that does not match the lease plan) and ask about each before it is
built on. One logo once shipped a name in its `aria-label` and a different one in its
lettering; it was found only when the header was on screen.

**When the owner cannot be asked** and a file is plainly wrong: do not correct it, redraw it or
quietly leave it out. Use the part of it that is right (the mark without the wrong lettering,
the label on the pack it was made for), set what is missing in plain type from the brief, and
put the disagreement at the top of the handoff as an open question with a picture of it. The
site must be honest about the business without the file being changed.

## The owner's idea of the world

When the owner already pictures the world ("the site IS a book", a storyboard, a sketch of
the shop), that is the direction. The concept stage changes shape:

- **Build their world, not a catalogue one.** `world-ideas.md` becomes a source of technique,
  never a list of alternatives to it. Follow a storyboard panel by panel, and name any departure
  and why.
- **Say plainly what is hard**, and offer the nearest version that works and keeps the idea
  (a cover that opens with the scroll, yes; paper that folds itself, as cut layers that rise).
  Never quietly swap in something easier.
- **Offer variations of their idea**, not other ideas: two ways the book could open, three
  palettes in their colours. Put them on the page as the concept stage does. Variations of one
  idea can share one world file and differ in their rail, their timing or their palette.
- **Rough out the hardest part first** (`SKILL.md`, stage 4): the one that would sink the idea if
  it could not be built.

When the owner would rather not choose ("you decide"), recommend, build that one, say which it
was, and keep the others on the page until they have seen it.

## Brand

**Colours.** The brand's colours go into the theme exactly as given: the signal one as `accent`,
the others as `main`, `deep`, `soft`, `tint` and the paints a world builds with. Never nudge a
brand colour to pass contrast. The theme does that only where it must and only on the parts that
must be read: the primary button's fill (`--j-button`, with `--j-on-button` on it) and links on
dark panels (`--j-accent-light`). `npm test` checks those, and keeps the accent itself as given.
Where the guide has a button of its own, hand its colours over as they are: `button: [fill, text]`.
Where the guide pairs colours ("clay on oat, oat on slate"), use only those pairs, and say which
on-page pairs were checked. Build a palette or two round the brand anyway: the light of the
journey, the sky and the night are still free to design.

**Type.** Self-host the brand's fonts with `next/font` (`next/font/google` downloads them at
build time; `next/font/local` takes the owner's own files), never a stylesheet `@import` from a
font service at run time. Give each a CSS variable on `<html>` and hand them to the theme:
`fonts: { display: "var(--font-display), Georgia, serif", body: "var(--font-body), system-ui,
sans-serif", mono: ... }`. Headings take `display`, running text takes `body`. Keep the guide's
weights. Where the brand has no monospace face, give `mono` the body font: the starter's
navigation and notes use it, and a system monospace looks like no one chose it.

```js
// app/layout.js
import { Fraunces, Inter } from "next/font/google"   // or: import localFont from "next/font/local"
const display = Fraunces({ subsets: ["latin"], variable: "--font-display", display: "swap" })
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" })
// const display = localFont({ src: "../brand/fonts/Fraunces.woff2", variable: "--font-display", display: "swap" })
...
<html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>

// components/journey/theme.js, in each theme
fonts: { display: "var(--font-display), Georgia, serif", body: "var(--font-body), system-ui, sans-serif", mono: "var(--font-body), system-ui, sans-serif", note: "var(--font-display), Georgia, serif" },
```

`next/font/google` fetches the files when the site is built, so it needs the network once, at
build. Where a build may not download (no network, or a rule against it), ask the owner for the
font files, or for leave to download the family once, and use `next/font/local`. A face only
named in a stack (`"Fraunces", Georgia, serif`) is not self-hosted: visitors without it see the
fallback, and the pictures show Georgia. The tests refuse it: a family a theme names must be
loaded by the site (a `next/font` variable, or an `@font-face`) or be one a device brings
(`BROUGHT` in `journey.test.mjs`). Where the files cannot be had yet, keep the theme on a system
stack that is near the brand's face, look at a heading in a picture, and say in the report which
face it is really set in and what is needed to set the real one.

**The logo.** Use the owner's file as it is: never redraw, re-colour off its allowed pairings,
stretch or crowd it. Replace the starter's stand-in mark everywhere: `components/brand/Mark.js`
(the header and the loader) and `app/icon.svg` (the site icon). An SVG goes into the page as an
image or inline, with its own `aria-label` or the site's name beside it.

The site icon is drawn at 16 to 32 px, where a wide lockup (a symbol beside a name) cannot be
read. Use the brand's own icon or app symbol if the guide has one. Otherwise propose the symbol
alone, on a ground the guide allows, and ask the owner before launch: it is a new use of their
logo, not a copy of it.

Lettering in a logo must be outlined (paths, not `<text>`) wherever it is shown: an `<img>`
cannot reach the page's fonts, and inline, `next/font` has renamed the family the SVG names, so
either way its text falls back to a system face. Ask the owner for an outlined file first:
whoever drew it usually has one. Otherwise make an outlined copy (`inkscape logo.svg
--export-text-to-path --export-plain-svg --export-filename=logo-outlined.svg`, or a short
opentype.js script with the brand's font file), check it against the original, and keep the
original beside it unchanged. That copy is the same drawing, not a redrawing.

Either way the font has to be at hand, at the weight the logo names. Inkscape uses the fonts
installed on the machine; a script needs the file. Take a static TTF or OTF: the owner's own
files, or for a Google font the `static/` folder of the family's download from
fonts.google.com (one file a weight). A variable font or a WOFF2 file is what `next/font` and
font packages hand you, and most outlining code reads it wrongly or not at all (opentype.js
reads TTF, OTF and WOFF, not WOFF2). Set in the real font, lettering can run past the SVG's
`viewBox`, which then cuts it off: widen the copy's canvas to fit, and say so.

Where neither Inkscape nor the font file is to be had, and the logo names a face the build
machine has (Georgia, Arial), draw it once to a PNG with `sharp` at two or three times the size
it is shown (`sharp("sign.svg", { density: 300 }).png()`): `sharp` sets an SVG's text in the
fonts of the machine it runs on, so the picture is fixed there and looks the same everywhere.
It is the same drawing at one resolution, good for a header or a sign in the world, not for
print; keep the SVG beside it and say so. On a machine without that face the PNG is wrong, so
look at it.

**No licence and no download.** Where the brand's face cannot be had at all (no files, no
licence, a build that may not download), a system stack is the honest choice, and the tests
accept it. Pick one near the brand's face and say what each platform shows: a book serif is
`"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif` (Apple
devices, Windows, then Georgia); Android has none of these and shows its own serif. Put it in
the handoff as a question: which face, and may it be licensed.

The starter's header is a see-through bar over the world (`.site-header` and `.nav-shell` in
`globals.css`), dark or light with the scene. Where the guide allows the logo only on certain
grounds, give the header one of them, solid. A notice across the top of the window (a sale, a
language choice) goes over it: set `--bar-top` on `body` to the notice's height, and the header,
with whatever a design keeps in its line, begins under it.

**Voice.** Words the guide bans, and claims it forbids, go into a test with the other things
that must not appear (`SKILL.md`).

## The site they have now

Read every page at desktop and phone width (the browser can do both). Take:

- The copy worth keeping and every fact, each with the page it came from.
- The palette and fonts the site really uses: read the computed styles of the body, a heading
  and a button, not only the stylesheet.
- The logo, the icon and the photographs, from the owner's own site, with their alt text.
- What it does well and what the owner wants gone. A new site that looks nothing like the old
  one is a fair request.

Files from it go into the new project's `public/`, optimised (below), never linked from the
old host.

## Photographs and pictures

- **In the page:** with `next/image`, sized for phones, with the alt text kept or written.
  Crop for the panel, never stretch.
- **In the world:** as an image in `ASSETS` (below): a photograph on a wall, a menu board, a
  poster, a screen (`glow: true` for something lit from inside). A picture in the world has no
  alt text, so any meaning it carries is also in the copy.
- **Size:** 1,600 px on the long side for a full-width panel, 1,024 for one in the world, as
  WebP or JPEG at about 80. Keep the original out of `public/`. A photograph already that size
  and small is used as it is: re-encoding it again only loses quality.

## 3D models

### Inspect before use

```bash
npx -y @gltf-transform/cli@4.5.1 inspect model.glb
```

Report, before doing anything to it:

- **File size and triangles.** Tens of thousands of triangles is normal for a product; hundreds
  of thousands is a scan or a CAD export that wants care.
- **Textures:** how many, at what size, in what format. A 2,048 or 4,096 PNG is most of a file.
- **Units:** the bounding box says. A 20 cm speaker whose box runs to 20 was exported in
  centimetres.
- **Up axis:** a model taller in Z than in Y was exported Z-up, and lies on its side.
- **Colours:** compare it with a photograph of the real thing or the brand's hex. A product
  that comes out pale was usually exported with sRGB values in `baseColorFactor`: the hex
  divided by 255 (`#f2b632` as 0.949, 0.714, 0.196), where glTF holds linear values (0.888,
  0.468, 0.032). Ask for a re-export, or turn those factors from sRGB to linear in the file
  (below), the red, green and blue of `baseColorFactor` and all of `emissiveFactor`, never
  alpha. A texture is already read as sRGB and needs nothing. Never paint over it in the world.
  A CAD export that rounded its factors to two places comes back within a step of the hex, not
  on it: test to one step a channel, and say so.
- **Moving parts and animations**, if any, and whether the brief needs them.

### Make it small without changing it

Keep the original out of `public/`. If its colours were typed as sRGB (above), fix them first,
with `@gltf-transform/core` and `@gltf-transform/extensions` installed as dev dependencies:

```js
// node linear.mjs model.glb fixed.glb [material names]: colour factors typed as sRGB, made linear.
// With names, only those materials; without, every one.
import { NodeIO } from "@gltf-transform/core"
import { ALL_EXTENSIONS } from "@gltf-transform/extensions"
const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const [input, output, ...only] = process.argv.slice(2)
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read(input)
for (const material of doc.getRoot().listMaterials()) {
  if (only.length && !only.includes(material.getName())) continue
  const [r, g, b, a] = material.getBaseColorFactor()
  material.setBaseColorFactor([linear(r), linear(g), linear(b), a])
  material.setEmissiveFactor(material.getEmissiveFactor().map(linear))
}
await io.write(output, doc)
```

Then:

```bash
G="npx -y @gltf-transform/cli@4.5.1"
$G resize model.glb a.glb --width 1024 --height 1024   # textures no larger than they are seen
$G webp a.glb b.glb                                     # textures to WebP
$G weld b.glb c.glb                                     # shared corners joined (only exact matches)
$G meshopt c.glb public/models/model.glb                # geometry: quantised, meshopt-compressed
```

Run them in that order. On the eval models this took 10.2 MB to 630 KB, and 22.4 MB to 871 KB,
their look unchanged. `weld` matters most for a model whose every triangle has corners of its
own (`inspect` shows no indices, or about three vertices a triangle): it took that one from 4.9
MB to 871 KB, and it merges only corners that are the same in every value, so nothing moves.
Avoid `optimize` with its defaults: it also simplifies, joins and re-palettes, which changes the
look. Simplifying (`simplify --ratio 0.5 --error 0.001`) is a design change: compare frames
before and after and let the owner see it. KTX2 textures (`uastc`, `etc1s`) save GPU memory
as well as download, but need the `ktx` tool installed and a `KTX2Loader` with its transcoder
copied into `public/`. Reach for them when a model brings many large textures.

### Put it in the world

Still things go in `ASSETS` in `world.js`:

```js
export const ASSETS = [
  { model: "/models/kestrel-one.glb", at: [8, 1.4, 12], turn: 0.6, height: 0.2, up: "z" },
  { image: "/images/studio.jpg", at: [11, 3.6, 7], turn: -0.5, width: 4 },
  { image: "/images/logo.svg", at: [11, 5.9, 2.1], turn: -0.4, width: 3 }, // on a board built there
]
```

`world/Assets.js` loads them (meshopt included). It stands each model upright (`up: "z"`),
scales it to `height` metres (or by `scale`), and sets the middle of its foot on `at`. Its own
materials are kept: it takes the world's light, never its colours. The stage waits for every
file before the first picture, as it waits for shaders. A file that fails is left out with a
warning, and the page carries on. Place it in metres like everything else, and aim the
journey's camera at its `at`.

- **A product is the subject.** Give it the light that sells it: a stop that frames it, the
  sun or a lamp on its good side, a floor that catches its shadow. A journey's `stand` frames
  it into a box the page lays out beside the copy (`journeys/README.md`); on a phone there is
  no box, and the rail frames it.
- **Anything under about a metre** (a speaker, a watch, a cup) is built round at ten times life,
  as the `desk` world is: `height` ten times its real one, and the world round it to match.
  The near plane, the shadow box, the terrain's grid and the pace of the camera's moves
  (`path.js` takes nothing to be nearer than 40 m) are all set for things a metre to a few
  hundred metres off. Say so in the world file, and give real sizes in the copy, never the
  world's. Shown at real size, each of those has to be retuned by hand: it took one test build
  most of its frames.
- **One file, many copies:** list it as often as it appears. It is fetched and decoded once.
- **A logo or wordmark in the world** is drawn from its SVG at `px` (1,024 by default). Its
  lettering must be outlined first, because an image cannot use the page's fonts: live `<text>`
  falls back to a system face (the eval logo did). Use the allowed pairing for the surface it
  is on: put it on a sign or a board built in the world, never floating.
- **Something that moves** (a lid that opens, a part that turns with the ride) belongs in a
  page's `Scene` (`journeys/README.md`): load it the way `Assets.js` does and move its parts by
  the ride or the clock.

## Check it

- Look at the frames where each of the owner's things appears: the model's size and
  orientation, its colours against the photograph, the logo's edges and pairing. Without a
  usable graphics card, `JOURNEY_CPU=1` before any capture script draws on the processor
  (`scripts/README.md`).
- `npm test` holds the brand's button and links to contrast. Add tests for what the brand rules
  out (banned words, a colour used where the guide forbids it, the logo file unchanged). A test
  that holds a file byte for byte (a hash of the logo) also needs a `.gitattributes` line that
  keeps Git off its line endings, such as `public/brand/* -text`: otherwise a Windows checkout
  with `core.autocrlf` rewrites the SVG and the test fails on a fresh clone.
- Say in the report which of the owner's things were used, where, what was done to each
  (before and after sizes), and what was left out and why.
