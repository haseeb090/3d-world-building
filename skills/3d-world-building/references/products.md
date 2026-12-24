# Products: the thing itself on a stage

A product site puts the one thing a business sells in the middle of the page and lets the
visitor look at it: it turns, changes flavour or colour, opens, comes apart, lies flat to show
its print. The `product` kit draws it. A drinks can, a bottle, a jar, a tube, a pouch, a card,
a box, a phone, a tablet or a laptop is built in code from its real measurements and the
owner's own flat artwork, so the lettering on screen is the lettering on the shelf. The examples
drawn with it:

- `worlds/can` (`--kind product --form can`): a cold can of lemon water in a set of one yellow, the
  sun coming through water over it and cut fruit round its foot. The other two flavours come up
  beside it, each with its own fruit, and the whole set takes the colour of the one picked.
- `worlds/carton` (`--form box`): a carton of whole-leaf tea on wet slate with the light behind it.
  Its top opens on foil flaps, hot water falls on dry leaves in a glass beside it and their colour
  comes out in threads, the visitor picks between three blends, and a second page lays the sheet out
  flat.
- `worlds/device` (`--form phone`): a tide app on a phone that stands on basalt at the sea's edge.
  One night goes by and the sea climbs to its foot and drops again; then the phone comes apart, turns
  between its three screens, and stands with a laptop and a tablet.

**A thing the kit has no form for is built in the world itself**, by hand in `world.js` or in parts of
its own: `worlds/watch` and `worlds/aperture` come apart by the `moving` kit, `worlds/forge` changes
shape as it is made, `worlds/scent` and `worlds/facet` follow the light through glass and stone,
`worlds/cycle` is ordered in parts, `worlds/fold` folds itself. Start from the one that moves the way
the owner's thing should.

**The bar is a product shoot.** A visitor should take the opening view for a photograph of the
real thing until it moves. A plain box with a picture on each face, standing on a block, does not
pass. "The look of a real shoot" below lists what gets it there.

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
glass and deeper in the tint on coloured; in the full picture it bends what is behind it), `liquid`,
`dark`, `screen` (lit from within, behind glass). A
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
the shader, one running down the front. A drink standing in a cup or a bowl on the set is
`{ kind: "liquid", still: true }`: darker, and smoother on top.

**The studio's lights are the world's** (`PANELS`, `materials-and-light.md`). Stand them round the
product at its own size with one line, and the product, the set and every prop give back the same
ones:

```js
import { softboxes } from "./studio.js"
export const PANELS = softboxes(BOTTLE.at, BOTTLE.height, { colour: "#fff6ea", key: 1, turn: 0 })
```

A tall strip up and to the left draws the long band down a can; a thinner one behind on the right
draws its far edge; a wide one overhead and a dim one by the camera do the rest. `key`, `edge`, `top`
and `fill` are how strong each is, `turn` swings them all round for a product seen from another
side. A world that leaves `PANELS` out has nothing for metal and glass to give back, and they look it.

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
  the fizz). Its end is made as a real one is, with the groove round the panel, the scored line of the
  tear and the riveted tab, so a camera may come right up to it. A part of a form of your own opens by its `open` in `forms.js`: a pivot, an axis and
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
  finger taps it. It is for a product whose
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
  does, in its first tone's colour. One with no tones and no finish keeps the colours the builder
  gave it. `mottle: [0.07, 0.4]` clouds a piece's tone in soft patches (how much, patches a metre):
  a painted backdrop instead of a flat fill.
- What comes and goes on the set: `variant: "citrus"` on a piece puts it there only while that
  picture is on show. It drops in where it stands as the flavour changes (`after` seconds late, so
  that a handful do not land as one) and sinks away with it. `track: "props"` has a page say when a
  piece is there (`poses: { props: [[t, { amount: 0 }], ...] }`), to clear the set for a page about
  the thing alone.
- What is too fine to build is a picture on a piece: `map`, and `relief` for its ups and downs
  (light is high, `raise` how high), with `cut: true` to drop what is clear in it and `twice: true` for
  a leaf seen from both sides. The can's lemons are two pictures each, a slice and its relief, on a disc
  with a real rind. Build such a piece with `createBuilder({ mapped: true })`: without it there is
  nowhere for the picture to go and the piece does not show. `glass: { thick, bend }` makes one of
  ice, or a tumbler.
- In a set of one colour the light that comes off its walls is that colour, so its shadows are
  deeper in it and not greyer. `STUDIO.bounce` (0.2) is how much of it there is. What is polished
  gives the set back too: bare aluminium, ice and glass show its walls round them and its floor
  under them, in the tone of the flavour on show, with the softboxes over that. The printed label is
  left out of it, so the owner's colours stay their own.
- The studio's own light on the set (`world.STUDIO`): `gobo` throws a soft shadow across the
  backdrop, as a photographer does with a branch held before the lamp (a grey picture that
  repeats, `toward` the way the light travels, a `strength` near 0.3, a slight `sway` by the
  clock, and `above`: the height it starts at, so the floor round the product stays clean;
  `gobo: false` on a piece keeps it off). A strength below 0 throws light and not shade: the can's
  is the bright net the sun draws through water, over floor and wall alike (`above: -3`). `contact: [{ at, radius, strength }]` (four at most)
  darkens the set a little under and close round each thing that stands on it. Without these a
  thing floats on its floor; with them it sits.

To end on the thing beside the next step, keep a box free on the page (`data-journey-stand`)
and give the journey a `stand`; with `data-journey-turn` and a tab stop on that box, the arrow
keys turn it too. Say how to turn it in a `<span className="with-scene">`: a page where no scene can be
drawn leaves those words out (and shows what is in a `without-scene` in their place).

## The look of a real shoot

In the order it paid off in the examples.

1. **The thing is built as it is made.** Board with a thickness, flaps on creases, a lid with a
   rolled edge, a cap with its knurling. The forms do this; do not flatten them. Then add the one or
   two things that only this pack has: the carton's round window with real leaves behind it and its
   raised gold name (`worlds/carton/files/…/world/board.js` lays both over the kit's box), the phone's
   machined frame with its seams and lenses (`worlds/device/files/…/world/handset.js`).
2. **One light does the work.** Put the strongest light behind or beside the thing, not in front of
   it: tea and juice glow, edges draw themselves, wet stone shines. The can stands in full sun with
   water between; the carton has one pool of light on the cloth behind; the phone has the last light
   on the horizon. Then `contact` under everything that stands, and a `gobo` if the backdrop is plain.
3. **A place that belongs to it.** Wet slate and moss for tea, basalt and a rising sea for a tide app,
   one lemon yellow for a can of lemon water. A grey sweep with a riser says nothing. Give the place
   one thing that is hard to believe was built (water that stands in the stone, a real reflection).
4. **Print finishes.** Foil, a raised name and a spot varnish (`finish.cjs`), then a `rock` or a
   slow `spin` so the light moves over them. A matt pack with no finish maps looks like a
   picture of a pack.
5. **Something that says what it is for**, at its real size beside it: a glass of the tea, cut fruit,
   a hand towel by a soap. One prop, made well, with the scatter the real thing leaves (dry leaves,
   drops). Not a row of ornaments. Or **the rest of the range**, standing beside the one on show: the
   same product again with `beside: ["can", 0]` and `beside: ["can", 1]`, each showing a picture the
   lead is not, whatever the visitor picks (the can example).
6. **Depth.** Something near, the thing, something mid and something far. And the journey's `lens`
   focused on the thing (0.4 to 1.8 of blur at a close view, 0 while a flat sheet is read).
7. **One moment that only this product has.** The pour, the tide coming in, the lid coming up. The page
   is built round it, and it goes on for a while after the camera has come to rest.
8. **Everything stirs a little.** Steam rises, water moves, the pack rocks, and the view shifts with
   the pointer (`parallax: 0.16` on the journey, in `journeys/README.md`). Small and slow: what moves is
   the air, never the camera on its own.
9. **A choice the visitor makes** (`pick` and `<Variants>`), with the whole stage following it: the
   light behind, what is in the glass, the page's accent.

Look at it at full quality before judging it: `?render=full` on the address holds the full
picture and the drawing resolution, even on a slow machine.

## A pour

"It opens and pours into a glass" is a likely drinks brief. The kit has no glass or pour part: the
page draws its own, as a page `Scene` (the journey's `Scene`), beside the product the kit already
moves. Read one of these first; each is a few hundred lines that can be taken whole:

- `worlds/carton/files/components/journey/tea/`: a tumbler whose glass and tea are followed ray by ray
  (`optics.js`), leaves that unroll by the pour's own seconds (`leaves.js`), and their colour as a small
  fluid simulation on the graphics card (`veils.js`).
- `worlds/cafe/files/components/journey/bar/pour.js`: two streams of coffee that twist as they fall and
  fill a small glass, the crema closing over it, from two numbers (how full, how hard it runs).

What both hold to, and a simpler one should:

- **The drink is lit from behind.** A dark drink in front of a dark set is a black cup.
- **The pour runs by its own clock once the page has reached it**, so it finishes while the visitor
  reads; scrolling back undoes it. Under reduced motion it stands poured.
- Every material is made at the start and hidden until wanted, so nothing compiles mid-pour.
- A can or a bottle tips by its pose: `turn: [0, y, z]` (z the tip) and `at` moving its foot over the
  glass, back to a number turn and its place afterwards. `applyPose` turns in YXZ order, so the
  tip's direction depends on the y-turn: keep the y-turn a whole number of turns at the pour
  (`4 * TURN`, say), and the tip goes the same way each time.
- The plain version: a `LatheGeometry` tumbler in `makeFinish("glass", { envMap })`, the drink the
  inside of the glass as a lathe one unit tall in a `liquid` finish, scaled up by the ride, an open
  cylinder for the stream, and one `InstancedMesh` of bubbles.
- With no WebGL the 2D picture shows the product, upright and turned, but no glass: say the pour in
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

The beats' words take turns beside the drawing, one beat's at a time, while it turns with the scroll.
Props of the set, steam and the studio's shadow are not in the 2D picture, and a journey whose
product is drawn takes no `poster`: a still of the scene would stand a second product beside it.
Give the page a ground of its own instead (`.journey-root[data-flat] .journey-backdrop` in `site.css`): a
colour or a soft gradient, or a still of the set taken with the product out of it, one for each flavour (the
`can` example: the page's root says which is on show, `:root[data-variant="mint"]`). The drawing fades in
over it once its label has come. It stands beside the copy, so a first screen with words on both sides of the
product keeps them to the left there; on a phone it has the room over the words that are up.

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
  owner as stand-ins until their own photographs come. The can's own atlas (`fizz.webp`) and the
  pictures of cut fruit on its set must never ship as the owner's: `SPRITES` and `SET` keep pointing
  at them, so replace each file and its `atlas` together. The same goes for the carton's three printed
  sheets and the phone's screens.
- **No numbers painted on the thing** unless the real pack has them.
