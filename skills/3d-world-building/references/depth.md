# Photographs in depth

The `depth` kit (`kits/depth/`) stands a photograph up in the world from its depth map. Every
pixel is put out along its own line of sight, as far as the map says it was, so from where the
photograph was taken it is exactly the photograph, and from anywhere near that it has true
parallax: the fern slides across the trunks, the rock across the peaks. It is not a stack of
cards slid about; it is the photograph rebuilt in depth. The `vista` example has four, one per
beat, and flies from each into the next: past the trunk of a tree, up a river into mist, down
through ferns. Its second page stands the first photograph's sheets on a bench as four plates of
glass, so that a visitor sees how it is done. Add the kit with

```bash
node <skill>/scripts/add-kit.cjs . depth
```

`world/Depths.js` says every field. This page is about when to use it and how to get it right.

## When it earns its place

- **The owner has photographs that are the point**: a lodge and its view, a vineyard, a venue,
  a walk, a landscape photographer's work. Built in code they would be a likeness; stood up in
  depth they are the place itself, and the visitor feels where they would stand.
- **A world site wants one real view**: the view from the terrace at the end of a ride through
  a world made in code, or a photograph in a frame on a gallery wall that opens up as the
  camera reaches it.
- **Not for a face or a body**, which a depth guess gets subtly wrong and the eye always
  catches, nor for a product (`products.md` builds it from its own artwork), nor for a picture
  that is mostly text.

Where the subject must be seen from all round, or walked through, this is the wrong tool: a
scan is (`places.md`). A photograph in depth gives a window, not a room.

## The photographs

The owner's own, always, where they have them: the largest file they have, never a screenshot
of their site. A photograph taken for it is better still. It wants three things the eye already
likes: something near (a rock, a branch, a rail), something in the middle, and something far.
A view with nothing near is flat however deep the map says it is.

Where the owner has none yet and the concept needs one, a generated stand-in may hold the place,
labelled as such in `copy.js` and in what is told to the owner, and swapped before the site is
public. The `vista` example's four are generated and say so.

## The depth map

```bash
node <skill>/scripts/depth-map.cjs public/depth/lake.webp            # writes lake-depth.png beside it
node <skill>/scripts/depth-map.cjs --setup                            # what it needs, and how big
```

It runs Depth Anything V2 on the processor through `@huggingface/transformers`: no graphics
card, no account, no key, about a minute a photograph. The tools are installed once per machine
outside the site (about 480 MB) and the model fetched once (`small`, about 99 MB, Apache-2.0).
**Both are downloads: ask the owner first**, and say the sizes. The `base` model (about 390 MB)
is sharper but licensed for non-commercial use only: never for a client's site.

Look at every map beside its photograph before using it. White is near. What goes wrong:

- **Still water** read as a second world under the first, because the reflection has depth of
  its own. Paint the water a smooth ramp in the map, darker toward the far shore.
- **A plain sky** read as near. Paint it black.
- **A thin near thing** (a branch, a wire) lost into the far. It will tear across the sky; crop
  it out, or accept it as a fringe that fades.

The script already grows near things a few pixels outward, so a sheet tears in the background
behind a near edge, where the eye forgives it, and not through the edge.

## One sheet or layers

One sheet is the photograph on one bent surface. It is right for a view the camera drifts in
front of. Where a near edge stands against the far, the sheet stretches across the gap, which a
small move hides. A photograph set into a built world can
fade there instead (`tear: 0.3`), so the world shows through; in one that fills the view, the
hole would show more than the stretch.

Layers are for a ride that goes in, or a page that takes the photograph apart:

```bash
node <skill>/scripts/depth-layers.cjs lake.png lake-depth.png --layers 4 --out public/depth/lake
node <skill>/scripts/depth-layers.cjs lake.png lake-depth.png --fill lake-clean.png ...
```

It cuts the photograph where the depth falls naturally into bands, and fills in on each layer
what the layers in front of it hid, so the camera can look behind the larch. The fill is guessed
from round the hole. A **clean plate** is better: a second photograph from the same place
without the near thing (the owner steps the tripod's subject out of frame), or a generated one,
used only as fill and checked at its seams, because a generated plate never quite keeps the
framing. Then `layers` in `DEPTHS` names the `layers.json` it wrote.

**For a ride that goes in deep, cut by hand what the lens passes close to.** Depth alone cuts a
tree out with a rim of the sky on it. The `vista` sheets were cut each with a matte of its own
(what share of every pixel is the leaf and what share the sky behind it), its colour cleaned of
what was behind it, and that filled in behind it with what would be there: the ridge runs on, the
river runs on, never a mirrored patch. A sheet may be larger than the photograph (`box`), with more
sky painted above and more ground below, and may bring its own `near`, `far` and `flow` (what of it
moves, as water does). `world/Depths.js` says how such a `layers.json` is written. Three to five
sheets do for one photograph: what stands clear of what is behind it is a sheet, the ground is one,
the sky is one.

## Setting it in the world

- `fills: true` for a photograph that is the whole picture. It then goes to the screen in its own
  tones: a picture curve, bloom and vignette made for a built world turn a photograph hard. Leave
  it out for one that stands in a built world, which must be exposed with the world.
- `from` and `look`: for one that stands in a built world, where it was taken and what it looked
  at; the camera's rail starts there. Photographs that fill the view need neither: each has a rail
  of its own (`eyes`, below).
- `fov`: the photograph's own lens, top to bottom. From the EXIF focal length on full frame,
  `2 * atan(12 / f)` in degrees (24 mm about 53, 50 mm about 27). A guess is fine: the test is
  that the first frame matches the photograph.
- `near` and `far`: metres to its nearest and farthest parts. Their ratio is how deep it feels:
  a far of 30 times the near is a valley, 2 is a relief. The sky sits at `far`, so a far that
  is too close puts the sky in reach of the camera.
- `edge` fades it into the world at its borders, and `past` carries it on beyond them (0.25 for one
  that fills the view), so that no turn and no pointer ever finds where it ends.

## Riding it

- **Hold near where it was taken.** One sheet stays true within about 15 degrees of `from`. The
  `vista` holds drift by how near the nearest thing is: a fern a metre and a half away moves a
  long way across the picture for every step the camera takes.
- **Give each its own rail.** The journey's `eyes.<id>` says where the camera is in that
  photograph's own metres, whatever the others do; the journey's `camera` still says the lens and
  how long the way takes. Two photographs then need not agree about where they stand.
- **A lens a little longer than the photograph's own** (about 0.85 of its fov) fills a wide screen
  and leaves room to turn. A tall window must see no more from top to bottom than the photograph
  has: give it its own lens (`cameraPortrait`) and turn it to the best of the picture
  (`eyesPortrait`).
- **Never stand behind it.** From behind where it was taken a photograph's edges come into view and
  it reads as a cut-out hanging in the air. Every hold starts there and moves in.
- **Go through, never dissolve.** Two photographs faded over each other are neither place. Each
  passage goes by way of something that covers the lens, and the next is there behind it:
  - *past an edge*: `door` shows the next photograph only beyond a line in this one, the trunk that
    passes close to the lens, or (`shore`) the far end of the ground;
  - *into mist*: both have `mist` of one colour, which thickens on the first and thins on the next,
    the near things first;
  - *under leaves*: a sheet or two of leaves close to the lens, painted for it if the photograph has
    none, and the camera goes down through them and out below.

  Sheets named in `front` stay in front of the next photograph while they go by, out of focus. Let
  the camera slow as it comes to the edge and give the way at least two windows of scroll. `show`
  is 0 or 1, and changes where nothing shows it. The kit's test holds that one is always there.
- **Poses**: `rise` from 0 stands a flat print up into its depth as the page begins; `focus` and
  `blur` together pull focus from the near to the far while the copy is read, as a film does;
  `mist` lies between the sheets at its true depth and drifts; `dawn` brings the light up where the
  photograph's sun is; `apart` draws its layers out along their lines of sight, which only shows
  from the side. Give `focus` in a track's first stop: eased in from its resting value
  (all of it sharp) it sweeps through every depth on the way. The kit's test catches it.
- **The pointer** turns it a little about a point a third of the way in (`pointer`), so the
  visitor looks round the near things. 0.03 is enough, and moves what is a metre off by a hand's
  width: leave that much round every edge. Reduced motion holds it still.
- **Words** want a place that is calm in the photograph itself: a sky, a dark bank, the shadow under
  a log. Set them there, large, and they need no shade (`--journey-shade: 0%`), or a little over moss
  and ferns. Tie their place to the picture's scale and not the window's (`vista`, `site.css`), so
  that they stay on it.

## What it costs

One sheet is a grid of 256 columns (128 on a machine that cannot keep up), a single draw, and
two textures. A 1600 px WebP and its depth PNG together are 250 to 500 kB. Cut into sheets, each is
a draw, a grid of 144 columns and a pair of files: the `vista` photographs are four to six sheets
and 250 to 900 kB each, with no one file over 200. Only the photographs on the screen are drawn, two
at a time in a passage. What is out of focus is gathered from 32 readings of its own sheet, and from
fewer on a weak machine.

## Checking it

Shoot the first frame of each stop and set it beside the photograph: from where it was taken they
must match, in tone too. Then shoot between the stops, every tenth of a beat, with the page's own
words hidden, and read the near edges at full size: no rim of the old sky, no stretched skin, no
border of the photograph, at the pointer's four corners as well. Do it again for a phone, whose tall
window finds the top and the foot of the photograph first. A far wall filling the screen for one
frame is a fault.
