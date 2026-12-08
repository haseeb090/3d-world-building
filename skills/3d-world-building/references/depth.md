# Photographs in depth

The `depth` kit (`kits/depth/`) stands a photograph up in the world from its depth map. Every
pixel is put out along its own line of sight, as far as the map says it was, so from where the
photograph was taken it is exactly the photograph, and from anywhere near that it has true
parallax: the fern slides across the trunks, the rock across the peaks. It is not a stack of
cards slid about; it is the photograph rebuilt in depth. The `vista` example has four, one per
beat, and flies from each into the next. Add the kit with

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
front of, and it is all a phone needs. Where a near edge stands against the far, the sheet
stretches across the gap, which a small move hides. A photograph set into a built world can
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

## Setting it in the world

- `from` and `look`: where the photograph was taken and what it looked at. The camera's rail
  starts there.
- `fov`: the photograph's own lens, top to bottom. From the EXIF focal length on full frame,
  `2 * atan(12 / f)` in degrees (24 mm about 53, 50 mm about 27). A guess is fine: the test is
  that the first frame matches the photograph.
- `near` and `far`: metres to its nearest and farthest parts. Their ratio is how deep it feels:
  a far of 30 times the near is a valley, 2 is a relief. The sky sits at `far`, so a far that
  is too close puts the sky in reach of the camera.
- `edge` fades it into the world at its borders; 0 for a photograph that fills the view.

## Riding it

- **Hold near where it was taken.** One sheet stays true within about 15 degrees of `from`. The
  `vista` holds drift by how near the nearest thing is: a fern a metre and a half away moves a
  long way across the picture for every step the camera takes.
- **A longer lens than the photograph's own** (about 0.8 of its fov) fills a wide screen without
  showing the edge. A phone keeps the photograph's own lens and sees its middle.
- **Never stand behind it.** From behind `from`, a photograph's edges come into view and it
  reads as a cut-out hanging in the air. Every hold starts at `from` and moves in.
- **Push on, and dissolve.** Between two photographs the camera pushes a metre or two into the
  first, which dissolves into the second, taken from where the push ends (in the world they
  overlap; `show` keeps one at a time). The second comes up only in the last of the push, when
  the camera is all but at its `from`. A push deeper than about half the nearest thing's
  distance smears the ground under the lens.
- **Poses**: `rise` from 0 stands a flat print up into its depth as the page begins; `focus` and
  `blur` together pull focus from the near to the far while the copy is read, as a film does;
  `apart` draws its layers out along their lines of sight, which only shows from the side;
  `show` fades it. Give `focus` in a track's first stop: eased in from its resting value
  (all of it sharp) it sweeps through every depth on the way. The kit's test catches it.
- **The pointer** turns it a little about the depth it is in focus at (`pointer`), so the
  visitor looks round the near things. Reduced motion holds it still.

## What it costs

One sheet is a grid of 256 columns (128 on a machine that cannot keep up), a single draw, and
two textures. A 1600 px WebP and its depth PNG together are 250 to 500 kB. Four layers are four
draws and four pairs of files. Nothing moves unless the page does. Soften the out-of-focus part
only while it is being looked at: `blur` is a few texture reads a pixel, and a weak machine
skips it.

## Checking it

Shoot the first frame of each stop and set it beside the photograph: from `from` they must
match. Then shoot the drift's two ends and look for tearing along near edges, a sky that bends,
and water that dips. Drive the scroll by hand through each fly-through; a far wall filling the
screen for one frame is a fault.
