# Products: the thing itself on a stage

A product site puts the one thing a business sells in the middle of the page and lets the
visitor look at it: it turns, changes flavour or colour, opens, comes apart, lies flat to show
its print. The `product` kit draws it. A drinks can, a bottle, a jar, a tube, a pouch, a card,
a box, a phone, a tablet or a laptop is built in code from its real measurements and the
owner's own flat artwork, so the lettering on screen is the lettering on the shelf. The examples
are `worlds/can` (`--kind product --form can`: a cold can of sparkling water on a painted sweep,
water light on the backdrop, the other two flavours standing behind it, its tab lifted and the
fizz up, three flavours to pick), `worlds/carton` (`--form box`: a printed carton of tea on a photographer's paper sweep, a
cup poured beside it; its top opens on real flaps, an inner bag comes up, the visitor picks
between three blends, and a second page lays the sheet out flat and looks close at the foil) and
`worlds/device` (`--form phone`: an app on a phone in a night studio, its screens on a turn,
apart into layers, with a laptop and a tablet).

**The bar is a product shoot.** A visitor should take the opening view for a photograph of the
real thing until it moves. A plain box with a picture on each face, standing on a block, does not
pass. "The look of a real shoot" below lists what gets it there, and `worlds/carton` is the
example to read.

## When a product site is right

- The thing is the reason to buy, and how it looks is part of it: a drink, a cosmetic, a
  boxed gift, a printed card, an app on a phone.
- There are a few of it (flavours, colours, editions) and seeing them change is the point.
- The owner has the print file, or can take a few photos on a phone.

It is wrong for a service (there is no thing; use a world of the place or the work), for a
range of hundreds (a shop's grid does that better; give the range one product page and link
the rest), and for a thing whose shape no form here fits and that no photo outline describes
(a shoe, a chair: see "Their own model" below).

## From what the owner has to the thing on screen

| What they have | What it gives | Honest when |
| --- | --- | --- |
| **The print file** (label, wrap, carton dieline, screen shots) and the pack's kind | A real form from `forms.js` with their artwork wrapped on it: lettering sharp, light true | Almost always for packs. It is their print, on the right shape. |
| **A photo of the pack standing on plain paper** | `scripts/profile.cjs` reads its outline; the outline is the form (`form: { profile, band }`) | A turned pack no form fits (a cosmetic bottle, an odd jar). Its label still comes from the print file. |
| **A depth photograph** (portrait mode, or a depth model run on one photo) | A photo with gentle parallax, not an object | A thing that must look exactly as photographed and only needs to move a little. It cannot turn. |
| **Turntable frames** (36 to 72 photos round it on a turntable) | The film kit draws them as the scroll turns it | A thing with texture no artwork describes (knitwear, food, wood). Heavy, and it only turns one way. |
| **Their own model** (glTF from the product's CAD or a 3D artist) | `ASSETS` in the world, posed by `poses` | Shapes no form or outline makes. Check the model's own lettering: lay the real artwork on its label faces instead. |
| **A scan** (photogrammetry, gaussian splats) | The place kit, or a model | Food, crafts, things with no print. Shiny and see-through things scan badly. |

A model made by an image-to-3D generator from a photo garbles lettering every time: the letters
come out as plausible shapes that are not words. If one is used for the shape, the owner's real
artwork is laid back on its label (a form of the kit, or the model's label faces mapped to the
print file); never ship its own guess at the words. The same holds for a generated picture of
the pack.

## The forms

`world/shapes.js` holds each form's measures in millimetres from a real pack, and the size of
the artwork it wants (`label`, mm). Ask the owner for artwork of that shape at 10 pixels a
millimetre or more for a close-up (a can's label: about 2080 x 1000 px). `setup.cjs` and
`scripts/label-check.cjs` say when a picture is not the form's own shape, which pack it is likely
for, and when it would be soft. `label-check.cjs` PACKS and these forms agree; a test fails when
they drift.

| form | from | the artwork |
| --- | --- | --- |
| `can` | a 330 ml drinks can, 66.2 x 115.2 mm | one picture the way round (208 x 100 mm), seam at the back |
| `bottle` | a 330 ml glass bottle with a crown cap | one band (190 x 70 mm) |
| `jar` | a 370 ml glass jar with a metal lid | a front label (110 x 70 mm) |
| `tube` | a 125 ml squeeze tube with a flip-top cap | front and back side by side |
| `pouch` | a stand-up pouch with a bottom gusset | front and back side by side (front on the left) |
| `card` | a card of the ISO ID-1 size | front and back side by side |
| `box` | a folding carton, any size (`size: [w, h, d]`) | the net (dieline), or a picture a face |
| `device` (`kind`: `phone`, `tablet`, `laptop`) | a 6.1 inch phone, an 11 inch tablet, a 13 inch laptop | the screen |

**A label is never stretched.** Each turned form has a `printable` range (mm up from the foot,
where a label can lie flat on its wall; where each number comes from is in `shapes.js`, and a
maker's dieline outranks it). `fitLabel(shape, { wrap, aspect })` lays the label: given a
product's `wrap: [w, h]` in mm (from the printer's drawing), or else the picture's own width to
height, it goes all the way round when it fits the printable height (a shorter or taller band
than the form's own), and otherwise the full printable height and part of the way round, centred
on the front. It is never stretched more than 1.5% to meet itself at the back. A part-way label
peels, cross-fades, takes drops and is drawn in 2D like a whole one. The setup prints which it
did. Each variant is laid by its own picture, so a flavour printed for a slim can goes on as
a front label beside one that goes all the way round. `--label a.png,b.png,c.png` gives the
variants in that order (`ARTWORK.labels`), each checked and reported; more flavours are added as
`variants` in `world.js`.

On a flat form (a card, a pouch, a tube, a box, a screen) the same function lays it: a picture of
the whole label's shape covers it; any other goes on the front, covering it cropped from the
middle when its shape is within 4% of the front's, otherwise standing whole inside it with a
ground round it: the product's `ground`, or the picture's own edge colour (clear edges stay
clear). The note says "cropped by N%" or "stands inside the front", never "stretched". A box
given a picture a face lays each the same way on its face.

A turned pack of the owner's own is `form: { profile: [[radius, height], ...], band: [low, high] }`
in millimetres, from the foot up: `profile.cjs` gives the profile from a photo.

Where the artwork is transparent the pack's own material shows through, as bare metal does
through the clear parts of a can's print. Ask for a PNG with its clear parts kept.

**A box is a real folding carton**, not a block. Each panel is board with a thickness and a
plain inside; the top and the bottom close as a carton does, with a tuck flap and two dust
flaps each (`shapes.js boxFlaps` sizes them from the box), and a glue flap joins the back to the
side. `open` lifts the lid on its crease, the tuck coming out from behind the front and the
dust flaps after it; `peel` lays the whole sheet out flat, flaps and all, which is the printer's
dieline. `bag: true` on the product stands an inner bag inside (or `bag: { kind, color, ... }`,
a finish), and it rises a little as the lid opens. The board's own colour is `finish.body`
(`{ kind: "card", color: "#c9c0aa" }` for unbleached card).

## Finishes

`world/finish.js`: `aluminium`, `brushed`, `gloss` (printed and varnished; `metal` for ink on
metal), `matte`, `paper`, `card`, `plastic`, `softTouch`, `glass` (clear, amber, green, blue,
frosted: what it holds shows through the face, the rim thicker and reflecting, light on clear
glass and deeper in the tint on coloured; no refraction pass), `liquid`, `dark`, `screen`. A
product's `finish` names one for all its parts or one a part (`{ body, label, lid, cap }`).
Foil, embossing and spot varnish come from `scripts/finish.cjs` as maps on the label's own canvas
(`maps: { roughness, metalness, normal }`): `--foil` a mask or the colour that marks it,
`--emboss` a mask of what is raised, `--varnish` a mask of what is glossed over matt print (it
shines as the pack turns, and costs nothing to draw). One set of maps serves every variant, so
emboss and varnish only what all the variants share: a name embossed from one flavour's sheet
shows as a ghost on the others. Small type wants a narrow slope (`--edge 6`). A bottle or a jar holds something
with a colour of its own, seen through the glass (`liquid: "#e9c46a"` on the product; a pale
drink in a bottle and a golden preserve in a jar unless it says): never leave it a dark fill. Its
cap or lid is gold lacquered metal unless `finish.cap` says. `cold: true` beads a drink with drops worked out in
the shader, one running down the front. The studio light (`world/studio.js`) is made in code
and lights only the products, so the world round them is lit as before. A drink standing in a
cup or a bowl on the set is `{ kind: "liquid", still: true }`: it keeps its own colour instead
of mirroring the studio, which turns tea pink.

## The moves

A journey moves a product by its id: `poses: { can: [[t, pose], ...] }`.

- `turn`: radians, never wrapped. A quarter turn as the page begins, one full turn close to the
  label, a fast spin to change flavour. Hold still while the visitor reads. A positive turn brings
  the part of the label left of its middle round to the front (a quarter turn shows the point a
  quarter of the way across). At turn 0 the label's middle faces the camera, or the product's
  `front`: a fraction across the label (`front: 0.31` where the brand name sits at 31% of the
  print's width), so a print whose front is not its middle still faces the visitor, in 3D and 2D.
- `variant`: which picture shows. Set it at a stop in the middle of a fast spin: the change is a
  short cross-fade and every picture is loaded from the start. With `accent: true` the page's
  accent follows (the theme's `variants`, through `themeCss`). Hold each flavour still well
  either side of its stop (a third of the beat to two thirds), so a page reached in a hurry, or
  drawn slowly with no WebGL, still shows the right one there.
- `open`: a can's tab, a bottle's cap, a jar's lid, a box's lid, a laptop's screen. A can opens
  as a can does: the tab's ring lifts and is pressed flat again, and the mouth under its nose is
  open by then, dark as the inside of a can (a sprite set with `move: "rise"` above the mouth is
  the fizz). A part of a form of your own opens by its `open` in `forms.js`: a pivot, an axis and
  an angle, `from` (how far into the pose it starts), `lift` (mm it rises by) and `back: true`
  (there and back again, as the tab goes).
- `apart`: every part goes its own way (lid up, cap up, a box's faces out). A can's lid and tab
  also tip toward the camera as they rise (a part's `tip`: a pivot, an axis and an
  angle in `forms.js`), so their top shows.
- `peel`: the label unwinds from the seam and stands flat beside the thing; a box unfolds into
  its net. This shows the owner what to hand over.
- `spin`, radians a second on average: a slow turn of its own by the clock while the page rests
  there (an opening view that turns, 0.2 to 0.35 reads as slow). It lingers on the view the pose
  gives, at half its pace there and twice it past the back, so set `turn` to the view that sells
  the thing. None under reduced motion; once a pose stops asking, it comes home to the nearest
  whole turn.
- `rock`, radians each way: a slow turn to and fro by the clock while the page rests there
  (0.25 to 0.4), so light runs across foil and varnish and the front never leaves the view. Use
  it where the front must stay readable (a carton's opening view, a close-up of the foil); use
  `spin` where every side is worth seeing (a can). None under reduced motion.
- `drag: 1` where the visitor may turn it with the pointer or a sideways swipe (`drag: true` on
  the product). Vertical swipes still scroll. It coasts and comes to rest on a whole turn.
- `pick: 1` where the visitor's own choice is the picture on show. Put the buttons in that
  beat's panel, in the route file:
  `<Variants product="carton" options={[["green", "Jasmine Green"], ["dusk", "Dusk Oolong"]]} label="Choose a blend" />`
  (`product/Variants.js`). Each button carries its variant's accent as a dot, the one on show is
  marked, and the set and the page's accent change with it. Still give the pose a `variant`
  there: it is what shows until they choose, and with no WebGL. A real choice on the page beats
  a list of the range in the copy.
- `flip`: radians, turned over about its own middle on the axis that lies across the view,
  never wrapped: a phone that tumbles end over end to its next screen, a card that shows its
  back. Set `variant` at the stop where it is edge on, and the change of picture is hidden in
  the tumble as a fast spin hides it.
- `tilt`, radians at most: it leans toward the mouse, as a thing held in the hand is turned to
  look at it. `tilt: 0.12` on the product is how it stands everywhere (0.1 to 0.15 reads as
  alive; past 0.25 it looks loose on its foot); a pose may change it by beat, to 0 where the
  small print is read. Only a mouse leans it.
- `knock: true` on the product: a click or a tap on it rocks it on its foot, away from where
  it was struck, gives it a little turn, and lets it settle on a spring. A drag that turns it
  is not a knock.
- `under: "/product/inside.png"` on the product, with `lens: 0.2` (its radius as a part of the
  product's height, 0.6 at most): a second picture laid on the label's own shape, seen through
  a round lens where the mouse is held on the product, or for a couple of seconds where a
  finger taps it. The phone example shows what is behind its screen. It is for a product whose
  label is one picture, and the second is drawn to the first one's size so the two line up.
  Layers over a screen (`layers`) are not drawn inside the lens. Use it for what is really
  under the surface (the works of a device, the ingredients behind a claim, the dieline under
  the print); a visitor on a phone may never find it, so nothing the page needs said may live
  only there.
- None of `tilt`, `knock` and the lens runs under reduced motion, where the product stands as
  its pose says.
- Cut-outs round it (`SPRITES`, `world/Sprites.js`): one atlas, one draw call, `orbit`, `float`,
  `burst`, `fall`, `rise` (up out of the thing's top, fanning out as they climb: what an
  opened box holds) or `whirl` (a funnel that turns round the thing, the inner ones faster,
  each climbing from the foot of `rise` to its top: leaves drawn up out of an opened carton),
  brought in by a track's `amount`, tied to a variant if wanted. `shy: 0.14` on a set makes it
  part round the pointer and scatter from a click, then drift back (the distance kept, as a
  part of the view at the set's depth; 0.3 at most). A `grid`'s
  cells are numbered row by row from the top left (`grid: [3, 2]`: 0 1 2 along the top, 3 4 5
  below), which is what `use` names.
  `scripts/sprites.cjs` packs the owner's pictures into an atlas; its JSON is the `sheet`.
  A set placed `at` a point and tied to a variant follows the product that has the variant.
  They thin out over the copy (the column beside it on a wide window, the sheet on a phone), so
  the words stay clear. Twelve to eighteen a flavour, at three depths, read as lively.
  `upright: true` keeps a set standing with a slight sway and no turn of its own: steam off a
  cup, smoke, a flame. For depth, give the far sets an atlas of the same cut-outs blurred (a
  second file, softer and a little paler), larger and slower the further back they hang: they
  read as out of focus behind the thing even where the lens is off.
- The set (`world.SET`, `world/Set.js`): the floor and sweep the product stands on, drawn from
  the world's own geometry with two theme tones blended by its vertex colours (`tones: ["wash",
  "floor"]`; red is light, green the blend). The tones come from the theme's `variants` when the
  lead product shows one, and cross-fade with the flavour: the whole stage takes the pack's
  colour. On a fixed set, leave `SET` out and build it in `BUILT`.
  A piece may be a prop made of something (`finish: { kind: "gloss" }` for a glazed cup,
  `"liquid"` for what is in it, `"paper"` for petals): it reflects the studio as the product
  does, in its first tone's colour. `mottle: [0.07, 0.4]` clouds a piece's tone in soft patches
  (how much, patches a metre): a painted backdrop instead of a flat fill.
- The studio's own light on the set (`world.STUDIO`): `gobo` throws a soft shadow across the
  backdrop, as a photographer does with a branch held before the lamp (a grey picture that
  repeats, `toward` the way the light travels, a `strength` near 0.3, a slight `sway` by the
  clock, and `above`: the height it starts at, so the floor round the product stays clean;
  `gobo: false` on a piece keeps it off). The picture need not be a shadow: the can's is the
  bright threads water throws, at half the strength, over floor and wall alike (`above: -3`). `contact: [{ at, radius, strength }]` (four at most)
  darkens the set a little under and close round each thing that stands on it. Without these a
  thing floats on its floor; with them it sits.

To end on the thing beside the next step, keep a box free on the page (`data-journey-stand`)
and give the journey a `stand`; with `data-journey-turn` and a tab stop on that box, the arrow
keys turn it too.

## The look of a real shoot

What made the carton read as a photograph, in the order it paid off. Each is a few lines in the
world or the journey.

1. **The thing is built as it is made.** Board with a thickness, flaps on creases, a lid with a
   rolled edge, a cap with its knurling. The forms do this; do not flatten them.
2. **Print finishes.** Foil, a raised name and a spot varnish (`finish.cjs`), then a `rock` or a
   slow `spin` so the light moves over them. A matt pack with no finish maps looks like a
   picture of a pack.
3. **A set in the pack's own colours** (`SET`, tones from the theme's `variants`), `mottle` on
   the backdrop, and a riser a shade off the floor. No block under it.
4. **Something that says what it is for**, at its real size beside it: a poured cup by a tea
   carton, a hand towel by a soap. One prop, made well, with the scatter the real thing leaves
   (loose leaves, a few petals, drops). Not a row of ornaments. Or **the rest of the range**,
   standing behind the one on show: the same product again with `beside: ["can", 0]` and
   `beside: ["can", 1]`, each showing a picture the lead is not, whatever the visitor picks (the
   can example). A group shot is depth made of the thing itself.
5. **Shaped light.** One key lamp close in, the `gobo` across the backdrop, `contact` under
   everything that stands.
6. **Depth.** Something near, the thing, something mid and something far: the scatter on the
   floor, soft cut-outs hanging at two depths behind, the backdrop. With the effects kit, a
   `lens` that focuses on the thing (0.5 to 0.8 of blur at a close view, 0 while a flat sheet is
   read).
7. **Everything stirs a little.** The far layers drift, the shadow sways, steam rises, the pack
   rocks, and the view shifts with the pointer (`parallax: 0.24` on the journey, in
   `journeys/README.md`). Small and slow: what moves is the air, never the camera on its own.
8. **A choice the visitor makes** (`pick` and `<Variants>`), with the whole stage following it.

Look at it at full quality before judging it: `?render=full` on the address holds the full
picture and the drawing resolution, even on a slow machine.

## A pour

"It opens and pours into a glass" is a likely drinks brief. The kit has no glass or pour part;
the page draws its own, as a page `Scene` (the journey's `Scene`, attached once in the route,
`{ ...HOME, Scene: Pour }`), beside the can the kit already moves:

- The glass: a `LatheGeometry` tumbler from a handful of points (the outside up from the foot,
  the lip, the inside down to a thick base) in `makeFinish("glass", { envMap })`, set down by a
  scale that follows the ride. The drink: the inside of the glass as a lathe one unit tall, in a
  `liquid` finish, scaled up by the ride from the start of the pour to its end. The stream: an
  open cylinder from the can's mouth to the top of the drink, shown only while it runs. Bubbles:
  one `InstancedMesh` of small spheres rising through the drink by the `useFrame` clock and born
  again at the bottom; they stand still where the clock is held.
- Every material made at the start and hidden until wanted, so nothing compiles mid-pour.
- The can tips by its pose: `turn: [0, y, z]` (z the tip) and `at` moving its foot over the
  glass, back to a number turn and its place afterwards. `applyPose` turns in YXZ order, so the
  tip's direction depends on the y-turn: keep the y-turn a whole number of turns at the pour
  (`4 * TURN`, say), and the tip goes the same way each time.
- Poses ride the same paced clock as the camera (`journeys/README.md`): with `stops: true` a beat
  with little camera movement goes by as fast as the page gets there, so give the pour a camera
  move as well.
- With no WebGL the 2D picture shows the can, upright and turned, but no glass: say the pour in
  the copy too.

## What to ask the owner for

A shot list they can follow with a phone:

1. **The print file**, as the printer has it: PDF or SVG, or a PNG with clear parts at 10 px a
   millimetre. The dieline for a box, with its size in millimetres.
2. **Each variant's** print file, and which one leads.
3. **Where any foil, embossing or spot varnish lies**: a mask on the label's canvas, or the
   colour that marks it.
4. **For a pack no form fits**: one photo standing on a sheet of plain paper, square on, the
   phone at half its height, two metres back and zoomed in (less bending at the edges), in soft
   daylight. And its height in millimetres, measured.
5. **The things that go with it** (fruit, leaves, beans): photos of each on plain paper, or
   their own cut-outs. They become the cut-outs that orbit it.
6. **The words**: what it is, who it is for, where to buy it.

Never ask for photographs of people for this; a product site has none.

## Files under a base path

Products, cut-outs and the 2D picture load their files through `asset()` (the starter's
`components/journey/asset.js`), so a site served under a sub-path finds them. Keep plain
`"/product/x.svg"` paths in the world; a `blob:` or `https:` address is left as it is.

## With no WebGL

Where the scene cannot run, the kit's backdrop part (`product/Illusion.js`) draws the
products on a 2D canvas as the page scrolls: a turned form column by column, each column taking
its strip of the label by the arcsine of where it lies across the body, so the label turns as
it would; shading and a band of light over it; cold drops; the flat label beside it when
peeled. Boxes, cards and screens are drawn as faces. It follows the journey's `poses` (turn,
variant, peel, apart, open) and the accent changes with the flavour. `ProductPicture`
(`product/Picture.js`) is the same drawing as an element in the copy: a row of flavours that
each turn under the pointer.

Props of the set, steam and the studio's shadow are not in the 2D picture. Give each journey a
`poster` (`journeys/README.md`), taken at full quality from the built site
(`scripts/shoot.cjs --route home --poster public/posters/home.jpg --query render=full`): it
stands dimly behind the copy, and the 2D product is drawn over it.

## Traps

- **A label that reads backwards** has been drawn mirrored: the middle of the picture is the
  front, and it reads left to right as the thing turns toward the visitor's left.
- **The seam** is at the back, at the picture's left and right edges. Artwork with something
  important at its edges loses it into the seam. Where the printer puts the seam elsewhere (under
  the barcode, say), the front is not the picture's middle: give the product `front`.
- **Artwork of another pack's shape**: it is laid as a front label rather than stretched, and
  `setup.cjs` says it is not the form's own shape and which pack it is likely for (a slim can's
  label on a standard can, say). Ask the owner which pack it is for; with the printer's drawing,
  give the product `wrap: [w, h]` in mm.
- **The back of a peeled sheet** is plain stock. A see-through material drawn on both sides is
  drawn twice with the faces flipped for its back (`FLIP_SIDED` in the shader), so a shader that
  asks which side it sees must allow for it.
- **Drops that read as polka dots**: keep them small and few; they are a sheen with a few beads,
  not a pattern.
- **A note over the thing**: a note anchored on the edge of a close-up turns to the side that
  has room, often over the thing itself. Anchor it below (`side: "below"`) or leave room.
- **On a phone** the copy docks low: give `cameraPortrait` stops that stand the whole thing large
  in the upper part at every stop, and look at each stop (`stops: true` snaps the page to them).
- **A plain block under the thing** reads as furniture; a low disc with a rounded lip on a
  tinted sweep reads as a studio.
- **A lathe profile runs from the foot up.** Listed from the top down its faces point inward:
  a riser comes out dark and flat however it is lit.
- **A curved sweep shaded in bands**: its normals were worked out after its points were split
  apart. Round it first (`computeVertexNormals()` before `toNonIndexed()`, as the examples'
  `tinted()` does).
- **Pictures on the software renderer look soft and half-moved.** Captures with `JOURNEY_CPU=1`
  draw in `lite`; ask for `--query render=full` and wait longer (`--wait 9000`), or a pose is
  caught half way.
- **A brand rule of one flavour's colour at a time** (common for drinks) forbids the can
  example's range standing behind the lead (`beside`) and its second page's row of every variant
  (`ProductPicture`). Take the two behind out and show one at a time, or ask.
- **No cut-outs from the owner**: drawn stand-ins in the label's own manner are fine, said to the
  owner as stand-ins until their own photographs come. The examples' own atlases (the can's
  `fruit.webp`, `fruit-soft.webp` and `fizz.webp`, the carton's `botanicals.webp`,
  `botanicals-soft.webp` and `steam.webp`) must never ship as the owner's: `SPRITES` keeps
  pointing at them, so replace each file and its `atlas` together.
- **No numbers painted on the thing** unless the real pack has them.
