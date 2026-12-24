# Tools for the owner's pictures

Five scripts that an agent runs on what an owner hands over (label artwork, a photograph of the
pack, a sheet of cut-outs) before any of it goes into a site. They catch the problems a site
would otherwise show to a visitor: a squeezed name, a seam down the front, a soft label in the
close-up, a halo round a cut-out. Read `owner-material.md` first: these tools change a copy, never
the owner's file, and what is "kept exactly" stays so.

They use `sharp` only, on the processor: no model, no download, no browser. Next.js brings
`sharp`, so in a site they find it as the other scripts do (`scripts/site.cjs`). Run them from
the site's root:

```bash
node <skill>/scripts/label-check.cjs public/product/label.png --form can
```

Each prints what it found and did in plain words, writes beside its input (or to `--out`), and
exits 1 with the reason when the input will not do. Each file's opening comment gives its
arguments in full. Their pure parts (the wrap's arcsine, the piece finder, the point reduction,
the bite, shadow, foot and notch checks) have tests that need no pictures:

```bash
node --test <skill>/scripts/workshop.test.mjs
```

Show the owner the check pictures they write: they are made to be understood without the
numbers.

| Script | Takes | Gives |
|---|---|---|
| `label-check.cjs` | Label artwork and the pack it goes on | A verdict on size, shape, sharpness, seam and clear parts; the label drawn wrapped |
| `cutout.cjs` | A photograph of a thing on a plain ground | The thing alone, its edge softened, trimmed; a warning when it bit into the thing or kept a shadow |
| `profile.cjs` | A photograph or cut-out of a round thing, standing | Its outline as a lathe profile, and a check picture; a warning at a flared foot or a notch |
| `sprites.cjs` | Pictures of cut-outs | One atlas and its cells as JSON |
| `finish.cjs` | Label artwork and where its foil and embossing lie | Roughness, metalness and normal maps |

Usual order: `label-check` then `finish` for a label; `cutout` then `profile` for a pack
photographed on a table; `cutout` (or nothing, for PNGs with clear parts) then `sprites` for
the small things that fly round a product.

## label-check.cjs

Before a label goes on a pack. It knows a few common packs by rough size (`--form can`,
`can-slim`, `can-tall`, `bottle`, `jar`, `card`, `box`); these are typical figures, not
any maker's measurements. `can`, `bottle` and `jar` are the product kit's own forms, with the
same sizes as its `shapes.js` (a test fails if the two drift), so a label that passes here lies
the same on the site. Ask for the printer's drawing of the label (the dieline) and pass
its size with `--wrap 207x100` (millimetres). `--round` is the distance round the pack where a
label covers only part of it (a jar's front label). `--close` is how tall, in pixels, the label
stands on screen in the site's closest view (1080 unless said).

```
$ node label-check.cjs label.png --form can
label.png: 2484x1200 px, for a 330 ml drinks can, about 66 mm across (table size); the label is 208x100 mm, all the way round
  11.9 px a mm across (303 dpi), 12.0 px a mm up (305 dpi)
  shape: matches the label (0.5%)
  sharpness: a close-up 1080 px tall wants 2246x1080 px; this has 111% of that: sharp
  transparency: none; the label covers the pack where it lies
  seam: the left and right edges meet (they differ by 0.0%): the seam will hardly show
wrote label.wrap.png
```

It refuses (exit 1) a picture more than 3% off the label's shape ("NOT this label's shape", with
the pack it was likely made for) or with under three quarters of the pixels the close-up needs. A picture
refused for its shape is often another pack's label: a slim can's wrap (166.5 x 115 mm) handed
over for a standard can is 1.448 wide to 1 tall against 2.08. Try the other forms
(`--form can-slim`), and ask the owner which pack it is for. The product kit's setup
(`--label`) names the likely pack itself, and lays any shape on the site unstretched (a front
label part of the way round where it is too narrow to meet itself; on a card, a box or a screen
it covers the face cropped a little, or stands whole inside it), so the site never squeezes it;
the question to the owner remains. It warns,
without refusing, when the left and right edges do not meet (a hard line up the pack) and when
parts are clear (the pack's own metal or glass shows there, as on a real can).

`label.wrap.png` is the label on the pack, lit from the left with the camera a little above:
the front shows the middle of the picture, the back shows the seam (or the bare pack, for a
label part of the way round). Each column of the label is placed by the arcsine of where it lies
across the body, as a real wrap is, so a name that runs off round the sides, a squeezed word or a
seam is seen here first. It is a check, not the site's look: the site's light is the product
kit's.

Cannot: read the dieline itself, see bleed or safe margins, or tell whether a seam is meant.
It does not judge colour or print (CMYK, spot inks): it reads the picture as the screen will.

## cutout.cjs

Takes a plain ground away from a photograph of a thing: the ground is the colour along the
picture's edges, flooded inward (`--tolerance`, 12% of the colour range unless said). The
thing's rim is softened (`--soft`, 1 px) and takes the colour of the thing just inside it, so no
halo of the old ground is left. Writes `<name>.cut.png`, trimmed to the thing.

```
$ node cutout.cjs packshot.png
packshot.png: 1200x1600, ground #e9e5dc, 100% of the edge within 12% of it
took away 80% of the picture as ground; the thing is 444x1254
  kept as part of the thing: ground it closes round (the hole of a handle), and a shadow with a hard edge
wrote packshot.cut.png
```

It refuses when less than nine tenths of the edge is near one colour ("the ground is not plain
enough to trust: only 52% of the edge is near one colour"), and when nothing is left once the
ground is gone (a white cup on white paper). It writes, but warns, in two cases a plain ground
still goes wrong:

- **The cut bit into the thing.** Ground taken from inside the thing's own outline (between its
  first and last pixel both in that row and in that column) means the flood leaked into a part
  as light as the ground: lit metal, a pale lid. It gives the share and the rows. Clean cuts of
  the pictures it was tried on took none; a bitten one took 2.5%. It warns above 0.1%.
- **A soft shadow is kept.** Pixels joined to the ground that are the ground's own colour made
  darker, by small steps, are a soft shadow: a shadow keeps the hue of what it falls on and fades,
  where the edge of a thing, even a grey one, jumps. It says where, and how much wider than the
  thing it makes the foot.

`--shadow drop` takes that soft shadow away too. It refuses, and writes nothing, when any of
what it would take lies between the thing's own sides in its row (more than 0.1% of the thing):
then the shadow cannot be told from the thing by colour, as with grey that fades from the
ground's colour up into the thing.

### A hard picture: a pale can on a pale ground

A packshot of a bare aluminium can with a yellow label, on a pale grey ground, a soft contact
shadow under it and a highlight down the metal. At the usual tolerance the flood runs into the
lit metal; at a low one the shadow stays:

```
$ node cutout.cjs packshot.jpg --out cut
packshot.jpg: 3000x4000, ground #e8e7e2, 100% of the edge within 12% of it
took away 74% of the picture as ground; the thing is 1244x2628
  warning: the cut bit into the thing. 2.5% of its outline (rows 900 to 3319) was taken as ground, because parts of it (lit metal, a pale lid) are within 12% of the ground's colour. Try a lower --tolerance (6), photograph it on a ground that contrasts with it, or paint a mask by hand; look at the cut-out before using it.
  warning: a soft shadow (rows 3314 to 3398) is kept as part of the thing. --shadow drop takes it away.
  kept as part of the thing: ground it closes round (the hole of a handle), and a shadow with a hard edge
wrote cut\packshot.cut.png

$ node cutout.cjs packshot.jpg --tolerance 5 --out cut
packshot.jpg: 3000x4000, ground #e8e7e2, 100% of the edge within 5% of it
took away 73% of the picture as ground; the thing is 1591x2652
  warning: a soft shadow is kept as part of the thing: rows 3274 to 3385 reach 1587 px wide against the thing's usual 1240 px. --shadow drop takes it away (it refuses if it cannot tell the shadow from the thing); or photograph it in soft light from all round, or paint a mask by hand.
  kept as part of the thing: ground it closes round (the hole of a handle), and a shadow with a hard edge
wrote cut\packshot.cut.png
```

A low tolerance, so the metal is not bitten, and the shadow dropped by its hue, gives a clean
cut: lid whole, base whole, no shadow, the thing as wide as the can.

```
$ node cutout.cjs packshot.jpg --tolerance 5 --shadow drop --out cut
packshot.jpg: 3000x4000, ground #e8e7e2, 100% of the edge within 5% of it
took away 74% of the picture as ground; the thing is 1244x2549
  took away a soft shadow too: rows 3272 to 3422
  kept as part of the thing: ground it closes round (the hole of a handle), and a shadow with a hard edge
wrote cut\packshot.cut.png
```

`--tolerance 8 --shadow drop` gave the same size of thing. This worked because the ground is a
warm grey and the can's metal a cool one, so the shadow and the metal differ in hue even where
they are equally bright. On a neutral grey ground with neutral grey metal it may not: then the
refusal above, or a cut-out that has lost part of its foot. Look at the cut-out on a dark
checker every time. When nothing gives a clean cut, ask the owner for the shot again: the thing
on a ground of a colour it does not have (a mid blue or green behind a silver can), in soft light
from all round so it casts no shadow, or a cut-out they make by hand.

Cannot: take away a ground that is not plain (a kitchen, a patterned cloth), tell a thing from a
ground of nearly its colour and brightness, open a hole that does not reach an edge (the inside
of a mug's handle keeps its ground), or take away a shadow with a hard edge. A bite open to the
thing's foot (a slot cut up from the bottom) is not counted as a bite, only as a soft shadow
where it fades. For the shot itself: one plain sheet behind and under the thing, a colour the
thing does not have, even light, and the thing touching no edge of the frame.

## profile.cjs

The outline of a round thing (a bottle, a jar, a cup, a vase) as `[[radius, height], ...]`, from
the bottom to the top and closed on the axis, as `build.js`'s `lathe` and three's
`LatheGeometry` take it. It reads a cut-out by its clear parts, or a photograph on a plain ground
as `cutout.cjs` would (it takes `--tolerance` and `--shadow drop` too, and repeats cutout's
warnings). `--height 230` gives the figures in that unit (the real height in millimetres);
without it the thing is 1 tall. `--detail` (0.3, in percent of the height) is how far the few
points kept may stray from the outline.

```
$ node profile.cjs packshot.png --height 300
packshot.png: 1200x1600, ground #e9e5dc, 100% of the edge near it
the thing is 1250 px tall; its middle is at x 600; 15 points kept from 1250 rows
[[0,0],[41.68,0.24],[49.92,4.8],[52.8,12],[52.56,158.4],[50.24,166.08],[44.4,175.2],[19.2,198.48],[14.56,205.2],[13.2,210.24],[13.2,278.4],[14.88,281.04],[15.6,298.56],[14.56,300],[0,300]]
wrote packshot.profile.json and .profile.png: look at the outline over the photograph before using it
```

The middle is the one most rows share, and each row's radius is the narrower of its two sides
measured from it, so a handle or a spout on one side is left out (a mug with its handle gives
the mug alone). `<name>.profile.png` draws the profile back over the photograph,
both sides: look at it, the shoulders and the lip above all. It refuses a thing that runs off
the top of the picture, and one where fewer than three rows in ten share a middle: a
thing not upright, photographed from an angle, or not a turned shape at all.

It still writes the profile, but warns, at two shapes a bad cut makes:

- **A foot wider than the body above it** (the lowest 6% of rows more than 5% wider than the
  next 10%): a shadow kept as part of the thing, most often. A custom form made from it stands
  on a saucer. `--shadow drop` is the cure where it works; `--foot cut` draws those rows
  straight down at the body's radius instead, but the height then still counts the shadow's rows,
  so the shape comes out that much too tall. A real foot (a wine glass, a vase) warns too: ignore
  it then.
- **A notch**: rows narrower than 85% of the outline on both sides of them, looking a thirtieth
  of the height up and down. Lit metal taken as ground, most often. A real groove warns too.

On the hard picture above, each of the three cuts gives its own profile:

```
$ node profile.cjs packshot.jpg --height 115 --out cut
packshot.jpg: 3000x4000, ground #e8e7e2, 100% of the edge near it
  warning: the cut bit into the thing (2.5% of its outline, rows 900 to 3319); run cutout.cjs on it for the reason and what to try
  warning: a soft shadow (rows 3314 to 3398) is read as part of the thing; --shadow drop takes it away
  warning: a notch from height 109.4 to 110.4: the radius drops to 11.0 where the outline either side is 24.0. Lit metal or a pale part taken as ground, most often: look at the check picture, cut again with a lower --tolerance, or ignore it if the thing has a groove there.
the thing is 2525 px tall; its middle is at x 1500; 9 points kept from 2525 rows
[[0,0],[28.2376,0.0455],[28.2376,109.2614],[10.9914,109.398],[21.9221,110.7644],[23.8805,111.7663],[23.2733,112.8594],[14.5287,114.4535],[0,115]]

$ node profile.cjs packshot.jpg --tolerance 5 --height 115 --out cut
packshot.jpg: 3000x4000, ground #e8e7e2, 100% of the edge near it
  warning: a soft shadow (rows 3272 to 3422) is read as part of the thing; --shadow drop takes it away
  warning: the foot is wider than the body above it: from height 1.8 to 6.3 the radius reaches 34.3 against the body's 26.9. A shadow kept as part of the thing, most often (--shadow drop); a real foot (a glass, a vase) is fine. --foot cut draws it straight down at the body's radius.
the thing is 2648 px tall; its middle is at x 1500; 13 points kept from 2648 rows
[[0,0],[14.5487,0.3909],[25.102,1.3029],[31.9058,2.5623],[34.3089,4.0389],[32.0072,5.5155],[26.926,6.6012],[26.926,109.5279],[25.5652,109.6582],[22.4238,112.8285],[19.9773,113.6537],[11.1468,114.696],[0,115]]

$ node profile.cjs packshot.jpg --tolerance 5 --shadow drop --height 115 --out cut
packshot.jpg: 3000x4000, ground #e8e7e2, 100% of the edge near it
the thing is 2545 px tall; its middle is at x 1500; 9 points kept from 2545 rows
[[0,0],[24.7773,0.0452],[28.0157,0.9941],[28.0157,109.3065],[26.5999,109.442],[23.3314,112.7407],[20.7859,113.5992],[12.2606,114.6385],[0,115]]
wrote cut\packshot.profile.json and .profile.png: look at the outline over the photograph before using it
```

The last one is true to the photograph: a straight body, the rounded base, the shoulder up to the
lid. (The first two runs end with the same `wrote` line, left out here.)

Cannot: see a shape that is not turned (a flask, a box, a pouch), the inside of an open thing
(a silhouette does not show a cup's wall), or correct perspective. Photograph it
square on, from half its height, from as far back as the lens allows, then crop: from close or
from above, the top and bottom come out as curves and the profile bends with them.

## sprites.cjs

Finds each separate thing in pictures of cut-outs (a citrus wheel, a leaf, berries), trims each
and packs them into one atlas, so a scene draws them all in one draw call. A PNG with clear parts
is read by its alpha; a picture without is read as things on a plain ground, which it takes away
first. Pieces closer than `--gap` (6 px) are one thing (a stalk drawn apart from its seed);
specks are left out and counted. `--max` (512) is the longest side a cell may have; `--pad` (4)
the clear pixels between cells.

```
$ node sprites.cjs sheet.png --name atlas --max 300      # a PNG with clear parts
sheet.png: 1600x1000, read by its clear parts
  sheet-1: 420x420 at 90,90, scaled to 300x300
  sheet-2: 349x503 at 667,90, scaled to 208x300
  sheet-3: 330x310 at 1135,225, scaled to 300x282
  sheet-4: 60x191 at 470,740, 2 pieces joined
  left out 1 speck smaller than 800 px
packed 4 cells into 1024x308
wrote atlas.png and atlas.json
```

`atlas.json` is `{ image, width, height, cells: [{ name, from, x, y, w, h, uv: [u0, v0, u1, v1] }] }`:
`x, y, w, h` in pixels from the top left; `uv` the same box as three.js reads a texture by
default (flipped: v up from the bottom). Cells are named after their picture and numbered in
reading order. The atlas is at most 4096 px a side; the tool refuses past that and says to
lower `--max` or split the pictures.

Cannot: part two things that touch (three berries in a cluster are one cell; draw them apart if
they should fly apart), or cut things off a ground that is not plain.

## finish.cjs

Maps that make a label's foil shine and its embossing catch the light, each the label's own
size. `--foil` is where the foil lies: a colour in the artwork (where the artwork marks the foil
with a flat colour of its own) or a mask picture, white where it lies. `--emboss` is a mask, white
where the label is raised; it is blurred into a gentle rise (`--depth`, 3, is how steep) and
turned into a normal map. Give the foil mask to `--emboss` too for raised foil. `--rough` (0.55)
and `--shine` (0.18) are the roughness of ink and of foil: chosen to read well, not measured.

```
$ node finish.cjs label.png --foil "#c9a227" --emboss emboss.png
label.png: 2484x1200
  foil covers 0.7% of the label; roughness 0.55 on ink, 0.18 on foil
wrote label.roughness.png and .metalness.png
  embossing covers 4.2% of the label, its sides 8 px wide
wrote label.normal.png
```

In three.js these are `roughnessMap`, `metalnessMap` (a grey picture serves both) and
`normalMap` (green points up the picture, as three expects). A colour picked out of the artwork
also catches the soft rims where two other colours meet (green on yellow passes for gold half
way): lines that thin are taken away, and the foil's own shapes keep their size. It refuses a
colour found nowhere, and lists the label's main colours instead; and a mask of another shape
from the label's.

Cannot: tell foil from ink of the same colour (draw a mask then), or read a printer's separate
foil and emboss plates unless they are exported as pictures on the label's canvas. Whether the
maps look right on the pack is seen in the site, under the product's own light.

## Where a model is needed

These tools work by colour and shape. Some of what an owner hands over needs a model that
knows what a thing is, which this skill does not carry:

- **A thing on a ground that is not plain** (a pack on a shop shelf, a dish on a table):
  background removal, or image segmentation, models cut it out. Run one, then hand its cut-out
  to `profile.cjs` or `sprites.cjs`, and look at its edge as hard as at any other.
- **Depth from one photograph** (a product shot to give gentle parallax): monocular depth
  estimation models give a depth map. Its edges are soft where the thing meets the ground.
- **A whole object from photographs**: photogrammetry from many photographs round the thing, or
  image-to-3D generators from one. A generated model garbles lettering: lay the owner's real
  label artwork back on it, never ship its own guess at the words.

Check the licence of any model before its output goes into a site sold or shown for business:
some are for research or non-commercial use only, and a service may keep what is uploaded to it: read its terms. The
owner decides, with the licence in front of them. No such model or service was used in making
these tools, and none is recommended here.
