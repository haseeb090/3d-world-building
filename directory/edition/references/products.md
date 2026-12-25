# Products: the thing itself on a set

A product site puts the one thing a business sells in the middle of the page and lets the visitor look at
it: it turns, opens, changes flavour, stands among its range. The forms on this page are built from real
measurements and take the owner's own flat artwork, so that the lettering on the screen is the lettering on
the shelf. `example-product.md` is a whole site made this way: read it before writing one.

**The bar is a product shoot.** A visitor should take the opening view for a photograph of the real thing until
it moves. A plain box with a picture on each face, standing on a block, does not pass.

## When a product site is right

- The thing is the reason to buy, and how it looks is part of it: a drink, a cosmetic, a boxed gift, a printed
  pack, an app on a phone.
- There are a few of it, and seeing them change is the point.
- The owner has the print file, or can take a few photographs with a phone.

It is wrong for a service (use a world of the place or of the work), and for a range of hundreds (a shop's grid
does that better: give one product a page like this and link the rest).

## From what the owner has to the thing on the screen

| What they have | What it gives | Honest when |
|---|---|---|
| **The print file** (a label, a wrap, a carton's flat sheet, screen shots) and the pack's kind | One of the forms below with their artwork on it, sharp and truly lit | Almost always, for packs |
| **A photograph of the pack on plain paper** | Read its outline off the photograph as `[radius, height]` pairs in millimetres: a turned form of its own | A turned pack that no form fits. Its label still comes from the print file |
| **A model** (`.glb`, from its maker's CAD or a 3D artist) | `model()` in `building.md` | A shape no form makes: a shoe, a chair, a machine |
| **A scan** | `places.md` | Food, crafts, things with no print. Shiny and see-through things scan badly |
| **A clip or a set of photographs going round it** | `films.md` | A thing whose texture no artwork describes |

A model or a picture made by a generator garbles lettering every time. If one is used for the shape, lay the
owner's real artwork on its label. Never ship its own guess at the words, and never show the visitor a product
that differs from what will be sent to them.

## The forms

One unit is ten centimetres on a product's set, so `group.scale.setScalar(MM)` puts a form, which is in
millimetres, into it at its true size.

| Form | From | Its artwork, across × up, in millimetres |
|---|---|---|
| `can` | a 330 ml drinks can | 208 × 100, all the way round |
| `bottle` | a 330 ml glass bottle with a crown cap | 190 × 70, all the way round |
| `jar` | a 370 ml glass jar with a metal lid | 110 × 70, on the front |
| `tube` | a 125 ml squeeze tube, standing on its cap | 110 × 126, all the way round |
| `pouch` | a stand-up pouch, `size: [wide, high, deep]` | twice its width × its height: the front, then the back |
| `carton` | a folding carton, `size: [wide, high, deep]` | the printer's sheet: 2w + 2d across, h + 2d up, laid out as its note in the code shows |
| `phone` `tablet` `laptop` | 6.1, 11 and 13 inches | the screen: 64.5 × 139.7, 161.5 × 229.6, 286 × 179 |
| your own | `{ body, band, label, cap, drink, rim }`: profiles of `[radius, height]` from the foot up | `label: [across, up]`, lying on `band: [low, high]` |

**Look at the artwork before it goes on**, and measure it:

- **Where its front is.** A printer's sheet often has the ingredients beside the name, so that the middle of the sheet is not the
  middle of the pack's front. Measure how far along the picture the middle of the name lies, and give that as `front`, 0 to 1.
- **Ten dots to the millimetre** or more for a close view: a can's label is about 2080 × 1000.
- **Its size.** A label is never stretched. One of another shape is given its own size, `wrap: [across, up]`, and goes as far round as
  it goes. One made for a taller can is brought to this one's height at a single even scale, and its plain ground carried on round the
  back. Say so to the owner.
- **What is clear in a can's picture is bare metal**, as on a real can. Ask for a PNG with its clear parts kept, and load it with
  `clear: true`: there is black under the clear parts of most files, which draws a dark line round the print.
- **Which print must be read**: the name, the flavour, the small print, as boxes `[x, y, wide, high]` in the artwork's own
  millimetres from its top left. Drops of water keep off `words`; without them one always lies on a letter.
- **The seam is at the back**, opposite the front.

```js
import { MM, copies, createProduct, drawn, picture, typeOf } from "./product"

const label = await picture("/product/label.png", { clear: true })                 // the owner's file
const can = createProduct("can", { label, front: 0.34, cold: true, words: [[35, 52, 70, 20], [48, 75.5, 44, 5]] })
can.group.scale.setScalar(MM)
can.group.position.set(0, 0.75, 0)
group.add(can.group)
// in step: can.open(smooth(2.3, 2.6, t)); can.group.rotation.y = ...
```

`drawn([w, h], (pen) => ..., dots)` paints a picture with a canvas's pen, in millimetres: for a stand-in while the
owner's artwork is on its way (say so to them), for a small thing on the set, or for a site with an invented
product. `await typeOf("--display", 700)` gives the page's own typeface to paint with.

| Option | Meaning |
|---|---|
| `front` `wrap` `words` | As above |
| `finish: { body, label, cap }` | What each part is: `aluminium` `brushed` `gold` `gloss` `matte` `paper` `card` `plastic` `soft` `dark`, or one changed for itself: `{ is: "plastic", color: "#f6c92f" }`. A can printed in matt ink is `label: "matte"` |
| `drink` | The colour of what is in a bottle or a jar. Lighter than you think: it is seen in depth |
| `glass` | The tint of the glass |
| `cold: true` | Beads of water, one size for the near view and none from far off |
| `mouth` | How far round from the front a can's mouth is, in radians: a can that pours to one side while its name is seen has it at that side |

What it gives back: `group`; `open(amount)` for a can's tab, a cap, a lid, a carton's top, a laptop, 0 to 1;
`fold(amount)` for a carton, 1 shut and 0 the flat sheet; `dress(picture)` for another label at once, out of sight;
`change(from, to, part, camera)` for another in the sight of all.

**Many of one**, a case or a shelf of it, are drawn together. They are the product's own parts, so that what it wears they wear:

```js
const twelve = copies(can, 12)
group.add(twelve.group)
const [spot, turn, size] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3().setScalar(MM)]
for (let index = 0; index < 12; index++) twelve.place(index, spot.compose(new THREE.Vector3((index % 4) * 0.72, 0, -Math.floor(index / 4) * 0.72), turn, size))
```

## The moves

- **The product turns, the camera goes round, or both, never at once.** A quarter turn as the page begins, a slow one
  close to the label. Hold still while the visitor reads.
- **Close to, turn it to the lens.** A name that runs far round a can loses its last letter when the can stands twenty degrees aside. Read every word of
  the front in every view that shows it, on a phone as well.
- **Open it with the scroll**, a little before the camera has come to rest over it.
- **A choice the visitor makes** beats a list of the range: buttons in the beat's words that call `tell({ flavour })`
  (`engine.md`), read in `step`. Say on the page which is chosen.
- **Let them take hold of it** in one or two beats, the opening above all: `Turn.js` below, put before the words.
- **Everything stirs a little**: water, a shadow of leaves on the wall, a drift of the camera. Small and slow.
- **Hold a hard scroll back.** The camera hardly moves on a set, so nothing slows the ride down, and a spin or an opening can go by
  in two pictures. `quickest: 0.9` in the journey is right for most sets (`engine.md`).

**Another flavour.** A pack's colour goes all the way round it, so a label changed in one picture is seen to jump, whichever side is
in view. `change` turns the pack once round while the new label comes from behind it, and the join is at the pack's own seam. By the scroll it is
one line, `can.change(lime, plum, smooth(1.3, 1.7, t), camera)`. By a button:

```js
const labels = { lime: await picture("/product/lime.png"), plum: await picture("/product/plum.png") }
Object.values(labels).forEach((label) => renderer.initTexture(label))    // on the card before it is asked for, or the page stops for a moment
let [from, to, part] = ["lime", "lime", 1]

// in step({ delta, camera, ride }):
const asked = ride.told.flavour || "lime"
if (part === 1 && asked !== to) {
  ;[from, to, part] = [to, asked, 0]
  tell({ turn: 0 })                                                      // what the visitor turned by hand goes back
}
part = ride.still ? 1 : Math.min(1, part + delta / 1.6)
can.change(labels[from], labels[to], smooth(0, 1, part), camera)
```

It begins with the front to the camera, or not far from it. A case made with `copies` turns with it when each spot's `turn` has the same `part * 2π`.
The set's colour, the light behind and the page's accent go with the flavour. **Ask whether two may be seen together**: some brands forbid
it, and then the range is a choice and not a shelf.

**`components/journey/Turn.js`**

```js
"use client"

// Where the visitor takes hold of a product: drawn sideways with a mouse or a finger it turns, and with the arrow
// keys. Stand it in the words of a beat, before them. The world turns the product by `ride.told.turn` in its `step`.
import { useRef } from "react"
import { ride, tell } from "./ride"

export default function Turn({ label }) {
  const from = useRef(null) // where the finger was last (some phones leave an event's own `movementX` at nothing)
  const by = (radians) => tell({ turn: (ride.told.turn || 0) + radians })
  return (
    <div
      className="journey-turn"
      role="group"
      tabIndex={0}
      aria-label={label}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        from.current = event.clientX
      }}
      onPointerMove={({ buttons, isPrimary, clientX }) => {
        if (!buttons || !isPrimary) return
        by((clientX - from.current) * 0.012)
        from.current = clientX
      }}
      onKeyDown={({ key }) => (key === "ArrowLeft" ? by(-0.5) : key === "ArrowRight" && by(0.5))}
    />
  )
}
```

```css
.journey-turn { position: fixed; z-index: -1; inset: 6rem 12vw 12vh 42vw; touch-action: pan-y; user-select: none; cursor: grab; }
.journey-turn:active { cursor: grabbing; }
@media (max-width: 767px) and (min-height: 521px), (max-aspect-ratio: 1) { .journey-turn { inset: 5rem 0 45vh; } }
```

## The look of a real shoot

In the order it pays off.

1. **The thing is built as it is made.** The forms have rolled edges, board with a thickness, a real tab. Add the one
   or two things only this pack has: a window cut in the carton, a raised name, a cork.
2. **One light does the work.** It comes from the side or from behind, not from beside the camera. In the theme that is
   `sun` at about 5 with a dim sky (`STUDIO` in `light-and-picture.md`). Then `group.add(softboxes(at, tall))`: a tall strip to
   the left draws the long bright band down a can, a thin one behind draws its far edge. Without them metal and glass have
   nothing to give back, and look it.
3. **A place that belongs to it.** Cut stone and shallow water for a tonic with samphire in it, wet slate for tea, a
   workbench for a knife. A grey sweep with a disc says nothing. Two or three colours in the whole set, the product the
   strongest thing in it.
4. **It fills the picture.** The hero stands at about half the window's height on the opening, and larger close to.
5. **Something that says what it is for**, at its real size beside it: cut fruit, the leaf it is made of, a glass. One or
   two, made well, not a row of ornaments.
6. **Depth.** Something near and soft, the thing, something behind. Set the lens on the product with `soft` at 0.7 to 0.9 on a set
   with a wall, and at about 0.35 where hills or a street stand behind: more turns them to mush.
7. **Shade where it stands.** `corners` in the theme with a small `reach` (0.4) keeps it on its foot.
8. **A bottle needs something bright behind it.** Glass and drink are seen by the light that comes through them.
9. **The rest of the range**, a step back, out of the lens's reach, then walked along in a beat of its own.

A set usually is: `sweep()` from `studio.js` or a wall of the set's own, two or three blocks of stone or wood at different
heights, the product on the front one, a prop, the range behind, and one thing that is a little hard to believe (real water
round the stones).

```js
sweep(b, [16, 9, 3, 6], 2.5, { is: "paper" })           // a floor that runs up into a wall in one curve
b.box(2.9, 1.1, 2.5, { is: "stone", at: [0, -0.35, 0], turn: 0.16, edge: 0.05 })
group.add(softboxes([0, 0.75, 0], 1.6))                  // round a thing 1.6 units high whose foot is at that place
```

What such a world gives back: `place` a box round the set with 80 to 280 probes in it, `eye` at the product's middle,
`sharp: 512`, `reach` about 26, and `userData.subject = true` on the product, so that it is not seen in its own reflections.

## An app

The phone or the laptop is the product, and its screen is the artwork: real screens from the app that exists, with invented
data in them, never a real person's. Change the screen with `dress()` while it turns edge on. Stand it in a place where the app is used.
Words the visitor must read are said in the page too.

## Food and drink: how the things beside it are made

Each of these was made for a drink in the snow, and looked at from a hand's breadth away. Lengths are for a set where one unit is ten centimetres.

**Fruit, whole.** A ball blown out of a cube's faces rather than a globe, so that its skin has no poles, with its radius pushed about by `createNoise`
(4 to 5 per cent of it in slow lumps, 1 to 2 in quicker ones) and sunk round the stalk. Skin is `leather` at two or three times its size. Colour it
by its corners: greener by the stalk, deeper where the lumps go in.

**Fruit, cut.** A half of that ball, and a disc over it whose face is painted with `drawn`: rind, pith, ten segments a little uneven, each with
fine pale lines running outward. `example-product.md` has a lime done so. The skin comes up over the edge of the cut in a small round;
`clearcoat: 0.6` makes it wet; a few stones, a little proud, make it real. It is for the middle distance. For a face that fills the window use a photograph.

**Berries and leaves.** A berry is a small ball with `clearcoat` at 0.5, a dried tuft at the end away from its stalk, each a little different in size and
hue; push apart any that stand in one another, and join them in one mesh. A leaf is a plane of 26 by 10 pieces pressed to the leaf's outline, folded up from
its rib by a fifth to a third of its half width, bent along its length, with a slow wave at its margin, a rib that stands out, and `thin` so that
light comes through it. Three or four, never a wreath.

**Frost.** One number for all that frosts together, 0 to 1, given to each material in `onBeforeCompile` (keep what it does already, and give
`customProgramCacheKey` a name of its own). After `#include <emissivemap_fragment>` mix toward white ice where a slow noise of the thing's own place, in
millimetres (features of 20 mm, broken up by ridges of 3), is under the number: colour from `vec3( 0.70, 0.79, 0.91 )` in its hollows to `vec3( 0.90, 0.94, 0.98 )` on its
points, roughness toward 0.85, metalness toward 0, and the way it faces tipped by a fur of grain about a millimetre apart. Let it climb from the foot. **It
covers a change of flavour better than anything**: white over, the label changes under it with `dress`, and it thaws.

**Snow that is near.** One function for its height, `snowAt(x, z)`, asked by whatever lies on it: low drifts of `createNoise`, ripples across the
wind 1.4 mm high, a hollow and a raised rim where the product stands, 5 mm deep. One sheet, its squares small before the camera and wide at the ends. Light goes
into snow, so its shaded side begins softly and is blue. Half a million triangles of it are drawn a thousand times for the bounced light unless
a coarse sheet stands in for it (`light-and-picture.md`).

**A pour.** What the owner of a drink asks for first. One number, 0 to 1, says how far it has got, and everything follows from it:

- **It runs by the clock**, about ten seconds, once the page has reached it, and ends while the visitor reads. When they go back it is undone out of
  sight: the glass goes up out of the picture and the number returns to 0. A pour seen running backwards is absurd. With less motion asked for it stands poured.
- **The can**: opened (to 0.07), lifted and carried (to 0.27), tipped about its own lip, not its middle, a quarter turn at first and 120 degrees as it empties (0.31 to
  0.7), righted and put down (to 0.97). Keys and `sample` from `rail.js` carry the lip along; the can hangs from it. Its `mouth` faces the glass.
- **The glass**: a turned shape with a true wall (3 mm), a thick foot and a rounded lip. Clear glass is what it mirrors and a dark edge: a physical
  material, `transparent`, `roughness` 0.03, both sides, `depthWrite: false`, `envMapIntensity` 1.5, its alpha about 0.04 seen straight on and 0.8 seen along. (`transmission` would draw the scene twice.)
  For the lens it needs the second mesh described in `light-and-picture.md`.
- **The stream**: a tube of 30 rings of 10 points, set anew for each picture along the path a thing falls by. `s` seconds after the lip it is `speed * s` along and
  `1.2 * s + 49 * s * s` below. It is 6 mm wide and flat at the lip, round a third of the way down, and thinner as it is quicker: `0.031 * Math.sqrt(3.6 / quick)`,
  with a small quick ripple. Its head arrives before the glass begins to fill, and its tail leaves the lip before the level stops.
- **The drink**: one side and one top, their rows set again as it rises, the rim 1.4 mm higher where it climbs the glass. Its colour is by depth: palest where little of
  it is crossed and on the side away from the sun, deepest at its middle and foot. (`drinkOf` in `product.js` shows what stands behind through the drink's colour. That is right before a pale wall;
  a yellow drink before a blue hill goes olive.)
- **Foam** 1 cm deep while it runs, gone a second and a half after; a cloud of fine bubbles that clears in the same time; and some 300 bubbles as points on the inside of
  the glass, a third of them clinging and the rest rising in a few threads, larger as they come up.
- **Light through the drink** lies on the ground behind the glass, away from the sun, in the drink's colour. It is what makes the glass stand there.

## What to ask the owner for

1. **The print file** as the printer has it, or a PNG with clear parts, at ten dots to the millimetre; the flat sheet for a box,
   with its size in millimetres.
2. **Each variant's**, which one leads, and whether two may be seen together.
3. **The finish**: matt or varnished, bare metal or white under the ink. And **the colour of what is inside**, by a photograph of it in a plain glass
   before white paper.
4. **For a pack no form fits**: one photograph of it standing on plain paper, taken square on from two metres off and zoomed in,
   and its height in millimetres.
5. **What goes with it**: fruit, leaves, beans, and where it is used.
6. **The words**: what it is, who it is for, what it costs, where to buy it. Never invent a claim, a prize or a review.

## Faults seen

- **Lettering squeezed or drawn out**: the picture is not the form's shape. Give `wrap`.
- **The name looks past the visitor**: the front is not the middle of the sheet. Give `front`.
- **An owner's label for a can of another size** on this one: ask which can it is for. When nobody can be asked, one even scale, as above, and say so.
- **Lines of small print that run off the artwork's edge**: it is the owner's to know, before it is printed.
- **Drops that look like polka dots**: `cold` on something that is not cold, or seen from too far.
- **A pale product before a pale wall**: change the wall.
- **On a phone** the words are at the foot and the product above them. Look at every stop there: a tall window turns to
  `focus.at`, or to `focus.tall` where that is given (a point lower down lifts the product clear of the words), and `portrait` gives keys
  of its own where that is not enough.
- **Text painted on the set** that the real place would not have. Take it away.

## The code

The file holds nine kinds of pack. Leave out what the site does not sell: each kind is a function or an entry of its own, named once more in
`createProduct`. The can and the bottle are `FORMS`, `lathe`, `labelOf`, `canEnd`, `glassOf` and `drinkOf`; the paper ones `cartonOf`, `pouchOf` and `tubeOf`; the screens
`screenOf`, `slabOf` and `laptopOf`.

**`components/journey/world/product.js`**

```js
// Products at their real measures: a can, a bottle, a jar, a tube, a pouch, a carton, a phone, a laptop, or a turned
// form of one's own. All in millimetres, each standing on its foot and facing +z; `scale: MM` puts one into a studio
// where one unit is ten centimetres.
//
//   const tonic = createProduct("can", { label: await picture("/label.png"), cold: true })
//   tonic.group.scale.setScalar(MM); scene.add(tonic.group); tonic.open(0.6)
import * as THREE from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

export const MM = 0.01
const TURN = Math.PI * 2
const { smoothstep, clamp, lerp } = THREE.MathUtils

// From the wall of a bottle to its neck in one curve, upright at both ends.
const shoulder = ([r0, y0], [r1, y1], lift, drop, steps = 16) => Array.from({ length: steps + 1 }, (_, step) => {
  const [t, s] = [step / steps, 1 - step / steps]
  return [r0 * s * s * (s + 3 * t) + r1 * t * t * (t + 3 * s), y0 * s ** 3 + 3 * s * s * t * (y0 + lift) + 3 * s * t * t * (y1 - drop) + y1 * t ** 3]
})

// Turned forms as [radius, height] from the foot up, measured from real packs. `label` is the picture each
// wants, [round, up] in mm, and `band` how far up it lies: a can's print goes all the way round.
export const FORMS = {
  can: { // 330 ml
    body: [[0, 9], [8, 8.6], [16, 6.8], [21.5, 3.6], [23.6, 1.2], [24.5, 0], [25.6, 0.3], [27.6, 1.7], [30.6, 4.7], [32.6, 8], [33.1, 11], [33.1, 104], [32.6, 106.6], [30.6, 109.6], [28.4, 111.8], [27.4, 113]],
    rim: [[27.2, 112.6], [27.7, 113.6], [27.5, 115], [26.6, 115.2], [25.9, 114.6], [25.6, 112], [25.3, 110], [24.9, 109.6], [24.4, 109.7], [23.9, 110.4], [23.3, 111], [22.5, 111.25], [21.6, 111.3]],
    band: [7.5, 107.5], label: [208, 100],
  },
  bottle: { // 330 ml, with a crown cap
    body: [[0, 3.4], [12, 3], [20, 1.9], [23.4, 0.6], [25, 0.1], [26.6, 0.2], [28, 0.9], [29.1, 2.2], [29.8, 4], [30.1, 6], [30.2, 8], ...shoulder([30.2, 128], [13.4, 182], 26, 21), [13.1, 202.5], [13.4, 204], [14.4, 205.2], [15, 206.8], [15, 208.4], [14.4, 210], [13.4, 211.2], [13, 212.6], [13.1, 214.6], [13.7, 215.8], [14, 218]],
    cap: [[14.2, 220.5], [15.3, 219.9], [15.8, 220.2], [15.7, 221.1], [15.2, 222.5], [14.8, 223.9], [14.4, 225.1], [13.8, 226], [12.8, 226.6], [11.4, 226.9], [7, 227], [0, 227]],
    drink: [[0, 4.6], [22, 4.4], [26.6, 5], [28.8, 6.8], [29.7, 9.4], ...shoulder([29.8, 128], [13, 182], 26, 21), [12.9, 194.6], [12.6, 193.9], [11.4, 193.5], [0, 193.4]],
    band: [30, 100], label: [190, 70],
  },
  jar: { // 370 ml, with a metal lid
    body: [[0, 3.2], [20, 2.6], [27.5, 1.2], [29.6, 0.3], [31.2, 0.1], [32.8, 0.5], [34.1, 1.5], [35, 3], [35.4, 5], [35.5, 7], [35.5, 83], [35.4, 85], [35.1, 87], [34.5, 89], [33.7, 90.8], [32.7, 92.3], [31.9, 93.5], [31.6, 95], [31.6, 98.5]],
    cap: [[32.4, 95.7], [33.1, 95], [34, 95.1], [34.5, 95.8], [34.4, 96.7], [33.8, 97.3], [33.5, 98], [33.6, 105.2], [33.4, 106.8], [32.8, 107.9], [31.8, 108.5], [30.6, 108.6], [29.8, 108.2], [29.3, 107.6], [28, 107.3], [15, 107.3], [14, 107.7], [9, 108], [0, 108.1]],
    drink: [[0, 3.6], [28, 3.4], [32.4, 4], [34.3, 5.6], [35.1, 8], [35.2, 11], [35.2, 82.6], [34.6, 81.7], [32.5, 81.2], [0, 81]],
    band: [10.5, 80.5], label: [110, 70],
  },
}

// ---- What a pack is made of. An entry of `finish` is one of these names, or one of them changed for itself:
// { is: "plastic", color: "#d9482b" }.
const FINISH = {
  aluminium: { color: "#eceef0", metalness: 1, roughness: 0.24 },
  brushed: { color: "#c9cdd2", metalness: 1, roughness: 0.36 },
  gold: { color: "#d2a850", metalness: 1, roughness: 0.26 },
  gloss: { roughness: 0.3, clearcoat: 0.85, clearcoatRoughness: 0.1 }, // printed and varnished
  matte: { roughness: 0.74 },
  paper: { color: "#f3f1ea", roughness: 0.9, sheen: 0.25, sheenRoughness: 0.9 },
  card: { color: "#ece8de", roughness: 0.86 },
  plastic: { color: "#eef0ec", roughness: 0.3, clearcoat: 0.25, clearcoatRoughness: 0.2 },
  soft: { color: "#30343a", roughness: 0.72, sheen: 0.6, sheenRoughness: 0.75 }, // a velvety coat
  dark: { color: "#0c0e11", roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }, // black glass
}

// Beads of water, each a small lens over what is under it. Laid out by the pack's own shape, in mm. No big one lies on
// `words`, the print that must be read, and half as many small ones; on small print, thinner than a bead, there are none.
const coldOf = (words) => `
  uniform float uCold;
  varying vec3 vPack, vRound, vUpward;
  float chance( vec2 p ) { vec3 q = fract( p.xyx * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
  float printed( vec2 at ) {
    float on = 0.0;
    ${words.map(([x, y, w, h]) => `on = max( on, step( abs( at.x - ${x.toFixed(2)} ), ${w.toFixed(2)} ) * step( abs( at.y - ${y.toFixed(2)} ), ${h.toFixed(2)} ) * ${h < 3 ? "2.0" : "1.0"} );`).join("\n    ")}
    return on;
  }
  vec3 beads( vec2 at, float cell, float round1, float seed, float full, float shy ) { // which way it tips the light, and its height
    vec3 best = vec3( 0.0 );
    for ( int i = 0; i < 9; i ++ ) {
      vec2 c = floor( at / cell ) + vec2( i % 3 - 1, i / 3 - 1 ), own = vec2( mod( c.x, round1 ), c.y ) + seed;
      vec2 middle = ( c + 0.2 + 0.6 * vec2( chance( own ), chance( own + 1.7 ) ) ) * cell;
      if ( chance( own + 3.3 ) >= full * ( 1.0 - shy * printed( middle ) ) ) continue;
      float r = cell * ( 0.12 + 0.24 * chance( own + 7.1 ) );
      vec2 to = ( at - middle ) * vec2( 1.0, 0.84 ) / r;
      float high = sqrt( max( 1.0 - dot( to, to ), 0.0 ) );
      if ( high * r > best.z ) best = vec3( to / max( high, 0.25 ), high * r );
    }
    return best;
  }`
const COLD_AT = `
  float packRound = 6.2831853 * uCold;
  vec2 packAt = vec2( atan( vPack.x, vPack.z ) * uCold, vPack.y );
  float packFine = fwidth( packAt.y ); // from far off a bead is smaller than a dot, and would only sparkle
  float bigs = 1.0 - smoothstep( 0.3, 0.75, packFine ), littles = 1.0 - smoothstep( 0.16, 0.34, packFine ), wet = bigs;
  vec3 bead = beads( packAt, 4.4, floor( packRound / 4.4 ), 0.0, 0.36, 1.0 ) * bigs, little = beads( packAt, 1.7, floor( packRound / 1.7 ), 9.0, 0.5, 0.5 ) * littles;
  if ( little.z > bead.z ) { bead = little; wet = littles; }
  wet *= step( 0.001, bead.z );`

// From one label to the next as a pack turns: what has been out of sight behind it since the turn began wears the new one.
// (By which way each face of it looks; for a lid, which looks up, by where on it the place is.)
const FROM_FOOT = `
  vFromFoot = ( modelMatrix * vec4( position, 1.0 ) ).xyz - uPackAt;
  #ifdef USE_INSTANCING
    vFromFoot = mat3( modelMatrix ) * mat3( instanceMatrix ) * position;
  #endif`
const NEXT = `
  if ( uSeen < 3.5 ) {
    vec3 looks = cross( dFdx( vFromFoot ), dFdy( vFromFoot ) );
    if ( abs( looks.y ) > 0.7 * length( looks ) ) looks = vFromFoot;
    float packRoundTo = mod( atan( looks.x, looks.z ) - uPack + PI - 0.02, PI2 ) - PI + 0.02;
    sampledDiffuseColor = mix( sampledDiffuseColor, texture2D( uNext, packUv ), step( uSeen, packRoundTo ) );
  }`

// `spec`: a finish. `map`: its picture. `bare`: what is clear in the picture is bare metal. `cold`: the radius in
// mm of a pack with beads of water on it, and `words` what they keep off. `next`: what a change of label goes by.
export function finish(spec, { map, bare, cold, words = [], next } = {}) {
  const { is, ...own } = typeof spec === "string" ? { is: spec } : spec
  const made = new THREE.MeshPhysicalMaterial({ ...FINISH[is], ...own, map: map || null })
  if (!bare && !cold && !next) return made
  made.customProgramCacheKey = () => `pack ${[bare, cold, next].map(Boolean)} ${words}`
  made.onBeforeCompile = (shader) => {
    const lay = (part, from, to) => (shader[part] = shader[part].replace(from, to))
    if (cold) {
      shader.uniforms.uCold = { value: cold }
      lay("vertexShader", "#include <common>", "#include <common>\nvarying vec3 vPack, vRound, vUpward;")
      lay("vertexShader", "#include <begin_vertex>", `#include <begin_vertex>
        vPack = position;
        mat3 packTurn = normalMatrix;
        #ifdef USE_INSTANCING
          packTurn = normalMatrix * mat3( instanceMatrix );
        #endif
        vRound = packTurn * vec3( position.z + 0.0001, 0.0, -position.x );
        vUpward = packTurn * vec3( 0.0, 1.0, 0.0 );`)
      lay("fragmentShader", "#include <common>", `#include <common>\n${coldOf(words)}`)
      lay("fragmentShader", "#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor + 0.06, 0.03, wet );\ndiffuseColor.rgb = mix( mix( diffuseColor.rgb, vec3( 0.86, 0.9, 0.92 ), 0.035 ), diffuseColor.rgb * ( 1.0 - 0.3 * smoothstep( 0.55, 1.6, length( bead.xy ) ) ), wet );")
      lay("fragmentShader", "#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize( normal + 0.62 * ( bead.x * normalize( vRound ) + bead.y * normalize( vUpward ) ) * wet );")
      lay("fragmentShader", "#include <clearcoat_normal_fragment_maps>", "#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\n clearcoatNormal = normal;\n#endif")
    }
    if (next) {
      Object.assign(shader.uniforms, next)
      lay("vertexShader", "#include <common>", "#include <common>\nuniform vec3 uPackAt;\nvarying vec3 vFromFoot;")
      lay("vertexShader", "#include <begin_vertex>", `#include <begin_vertex>\n${FROM_FOOT}`)
      lay("fragmentShader", "#include <common>", "#include <common>\nuniform sampler2D uNext;\nuniform float uSeen, uPack;\nvarying vec3 vFromFoot;")
    }
    lay("fragmentShader", "#include <map_fragment>", `
      ${cold ? COLD_AT : ""}
      #ifdef USE_MAP
        vec2 packUv = vMapUv${cold ? " - bead.xy * 0.0035" : ""};
        vec4 sampledDiffuseColor = texture2D( map, packUv );
        ${next ? NEXT : ""}
        diffuseColor *= sampledDiffuseColor;
      #endif`)
    if (bare) lay("fragmentShader", "#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nfloat ink = diffuseColor.a;\nmetalnessFactor = mix( 1.0, metalnessFactor, ink );\ndiffuseColor = vec4( mix( vec3( 0.84, 0.86, 0.88 ), diffuseColor.rgb, ink ), 1.0 );")
  }
  return made
}

// Glass with something in it. The glass bends what is behind it; the drink is a lens of its own, in which the
// studio stands turned about, in the drink's colour, the deeper where there is more of it to cross.
export const glassOf = ({ color = "#e4efec", lite, cold }) => {
  const made = finish({ color, roughness: 0.03 }, { cold })
  return Object.assign(made, lite ? { transparent: true, opacity: 0.24, depthWrite: false } : { transmission: 1, thickness: 0.02, ior: 1.5 })
}
export function drinkOf(color) {
  const made = new THREE.MeshPhysicalMaterial({ color, roughness: 0.12 })
  made.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWall, vThere;").replace("#include <begin_vertex>", "#include <begin_vertex>\nmat4 drinkTo = modelMatrix;\n#ifdef USE_INSTANCING\n drinkTo = modelMatrix * instanceMatrix;\n#endif\nvWall = mat3( drinkTo ) * normal;\nvThere = ( drinkTo * vec4( position, 1.0 ) ).xyz;")
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vWall, vThere;").replace("vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;", `
      vec3 seen = normalize( vThere - cameraPosition ), wall = normalize( vWall ), inside = refract( seen, wall, 0.75 );
      vec2 way1 = normalize( inside.xz + 0.0001 ), side1 = normalize( wall.xz + 0.0001 );
      float wide1 = clamp( -dot( way1, side1 ), 0.0, 1.0 ); // the share of the glass's whole width the light has crossed
      vec3 far1 = normalize( vec3( side1.x + 2.0 * wide1 * way1.x, wall.y, side1.y + 2.0 * wide1 * way1.y ) ), out1 = refract( inside, -far1, 1.33 );
      if ( dot( out1, out1 ) < 0.5 ) out1 = inside;
      vec3 behind = vec3( 0.0 );
      #ifdef ENVMAP_TYPE_CUBE_UV
        behind = textureCubeUV( envMap, envMapRotation * out1, 0.22 ).rgb;
      #endif
      // The white card a photographer stands behind a bottle.
      behind = max( behind, vec3( 1.1 ) * pow( max( dot( normalize( out1.xz + 0.0001 ), normalize( seen.xz + 0.0001 ) ), 0.0 ), 5.0 ) );
      vec3 outgoingLight = behind * pow( max( diffuseColor.rgb, vec3( 0.002 ) ), vec3( mix( 1.5, 0.6, wide1 * wide1 ) ) ) + totalDiffuse * 0.12 + totalSpecular;`)
  }
  return made
}

// ---- Shapes.
const lathe = (profile, round = 128) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), round, Math.PI, TURN) // (its seam is at the back)
function widest(profile, y) {
  let most = 0
  for (let index = 1; index < profile.length; index++) {
    const [[r0, y0], [r1, y1]] = [profile[index - 1], profile[index]]
    if (y >= Math.min(y0, y1) && y <= Math.max(y0, y1)) most = Math.max(most, y0 === y1 ? Math.max(r0, r1) : lerp(r0, r1, (y - y0) / (y1 - y0)))
  }
  return most
}
// The label: the wall itself between two heights, a hair proud of it, `part` of the way round, with the place `front`
// along its picture to the front. The picture runs up with height, so that nothing of it is drawn out where the wall bends.
function labelOf(profile, [low, high], part, front) {
  const heights = [...new Set([low, ...profile.map(([, y]) => y).filter((y) => y > low && y < high), high])].sort((a, b) => a - b)
  const made = new THREE.LatheGeometry(heights.map((y) => new THREE.Vector2(widest(profile, y) + 0.12, y)), Math.ceil(160 * part), Math.PI * (2 - part), TURN * part)
  const { position, uv } = made.attributes
  for (let index = 0; index < position.count; index++) uv.setY(index, (position.getY(index) - low) / (high - low))
  return made.rotateY(TURN * part * (0.5 - front))
}
const outline = (points, holes = []) => {
  const [shape, ...cut] = [points, ...holes].map((list) => list.map(([x, z]) => new THREE.Vector2(x, -z)))
  return Object.assign(new THREE.Shape(shape), { holes: cut.map((hole) => new THREE.Path(hole)) })
}
const lying = (shape, y, thick) => (thick ? new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }) : new THREE.ShapeGeometry(shape)).rotateX(-Math.PI / 2).translate(0, y, 0)
const rolled = (points, y, thick) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, y, z)), true), points.length * 2, thick, 8, true)
const merged = (list) => mergeGeometries(list.map((geometry) => (geometry.index ? geometry.toNonIndexed() : geometry)).map((geometry) => new THREE.BufferGeometry().setAttribute("position", geometry.attributes.position).setAttribute("normal", geometry.attributes.normal).setAttribute("uv", geometry.attributes.uv)))
export function rounded(w, h, r, y = 0) {
  const [x, low, shape] = [w / 2, y - h / 2, new THREE.Shape()]
  shape.absarc(x - r, low + r, r, -Math.PI / 2, 0).absarc(x - r, low + h - r, r, 0, Math.PI / 2).absarc(r - x, low + h - r, r, Math.PI / 2, Math.PI).absarc(r - x, low + r, r, Math.PI, Math.PI * 1.5)
  return shape
}

// ---- The end of a can: a pressed panel with its mouth and its tab.
const MOUTH = [11.8, 10.4, 7.8] // its middle in front of the rivet, half its width, half its depth
const FINGER = [-9.9, 4.9, 3.7]
const RING = [[1.6, 6.2], [-8.6, 7.6]] // two circles, the tab's nose and its ring: middle, radius
const oval = ([at, wide, deep], grow = 0) => Array.from({ length: 48 }, (_, step) => {
  const [c, s] = [Math.cos((step / 48) * TURN), Math.sin((step / 48) * TURN)]
  return [(wide + grow) * Math.sign(c) * Math.abs(c) ** 0.86, at + (deep + grow) * Math.sign(s) * Math.abs(s) ** 0.86]
})
const tabLine = (inset) => Array.from({ length: 64 }, (_, step) => {
  const way = [Math.sin((step / 64) * TURN), Math.cos((step / 64) * TURN)]
  const [at, r] = RING[way[1] * RING[0][0] + RING[0][1] > way[1] * RING[1][0] + RING[1][1] ? 0 : 1]
  return [way[0] * (r - inset), at + way[1] * (r - inset)]
})
const fromOval = ([at, wide, deep], x, z) => ((Math.abs(x / wide) ** 2.32 + Math.abs((z - at) / deep) ** 2.32) ** 0.431 - 1) * Math.min(wide, deep)
function fromTab(x, z) {
  const [[far, r1], [near, r0]] = RING
  const part = clamp((z - near) / (far - near), 0, 1)
  return Math.hypot(x, z - lerp(near, far, part)) - lerp(r0, r1, part)
}
// The panel's ups and downs in mm, drawn once into a picture of the way each place of it faces.
let relief = null
function panelRelief(size = 46, dots = 512) {
  if (relief) return relief
  const high = new Float32Array(dots * dots)
  const data = new Uint8Array(dots * dots * 4)
  for (let row = 0; row < dots; row++) for (let column = 0; column < dots; column++) {
    const [x, z] = [((column + 0.5) / dots - 0.5) * size, -((row + 0.5) / dots - 0.5) * size]
    const [mouth, tab] = [fromOval(MOUTH, x, z), fromTab(x, z)]
    const near = Math.max(3 - Math.abs(mouth - tab + 0.2), 0) / 3
    high[row * dots + column] = 0.45 * smoothstep(Math.min(mouth - 1.6, tab - 1.8) - near * near * 0.75, -0.8, 0.6) - 0.16 * Math.exp(-((mouth / 0.22) ** 2)) + 0.3 * Math.exp(-(((mouth + 2.3) / 0.65) ** 2)) * smoothstep(z, 8.8, 14.8) - 0.55 * (1 - smoothstep(fromOval(FINGER, x, z), -2.6, 1.6))
  }
  const [way, at] = [new THREE.Vector3(), (row, column) => high[clamp(row, 0, dots - 1) * dots + clamp(column, 0, dots - 1)]]
  for (let row = 0; row < dots; row++) for (let column = 0; column < dots; column++) {
    way.set(at(row, column - 1) - at(row, column + 1), at(row - 1, column) - at(row + 1, column), (2 * size) / dots).normalize()
    data.set([way.x, way.y, way.z].map((value) => 127.5 + 127.5 * value).concat(255), (row * dots + column) * 4)
  }
  relief = Object.assign(new THREE.DataTexture(data, dots, dots), { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true })
  return relief
}
export function canEnd(rim, metal) {
  const top = rim.at(-1)[1]
  const edge = Array.from({ length: 96 }, (_, step) => [21.6 * Math.sin((step / 96) * TURN), 21.6 * Math.cos((step / 96) * TURN)])
  const fromAbove = (geometry) => {
    const { position, uv } = geometry.attributes
    for (let index = 0; index < position.count; index++) uv.setXY(index, 0.5 + position.getX(index) / 46, 0.5 - position.getZ(index) / 46)
    return geometry
  }
  const pressed = Object.assign(metal.clone(), { normalMap: panelRelief() })
  const whole = new THREE.Group()
  whole.add(new THREE.Mesh(lathe(rim), metal), new THREE.Mesh(fromAbove(lying(outline(edge, [oval(MOUTH)]), top)), pressed))
  // Behind the mouth it is dark. What gives way folds down into it, pressed by the nose of the tab.
  const hole = new THREE.Mesh(new THREE.CircleGeometry(24, 48).rotateX(-Math.PI / 2).translate(0, top - 6.5, 0), new THREE.MeshPhysicalMaterial({ color: "#0b0d0e", roughness: 0.15 }))
  const tear = new THREE.Group()
  tear.position.set(0, top, 4.6)
  tear.add(new THREE.Mesh(fromAbove(lying(outline(oval(MOUTH)), top)).translate(0, -top, -4.6), pressed))
  const tab = new THREE.Group()
  tab.position.y = top + 0.4
  const rivet = lathe([[2.5, 0], [2.5, 0.3], [2.25, 0.72], [1.65, 0.9], [1.1, 0.78], [0.55, 0.6], [0, 0.56]].map(([r, up]) => [r, up + 0.4]), 28)
  tab.add(new THREE.Mesh(merged([rolled(tabLine(0.8), 0.2, 0.8), rolled(oval(FINGER, 0.5), 0.2, 0.55), lying(outline(tabLine(0.8), [oval(FINGER, 0.5)]), 0, 0.3), rivet]), metal))
  whole.add(hole, tear, tab)
  whole.userData.open = (amount) => {
    tear.rotation.x = 1.95 * smoothstep(amount, 0.1, 0.8)
    tab.rotation.x = 0.62 * Math.sin(Math.PI * clamp(amount, 0, 1))
  }
  whole.userData.open(0)
  return whole
}

// ---- A tube standing on its cap: round at the shoulder, pressed flat at its crimp.
function tubeOf({ label, body, cap }) {
  const [R, foot, crimp, high] = [17.5, 20, 160, 170]
  const skin = (from, to, grow) => {
    const made = new THREE.PlaneGeometry(1, 1, 96, 40)
    const { position, uv } = made.attributes
    for (let index = 0; index < position.count; index++) {
      const [round, y] = [Math.PI + uv.getX(index) * TURN, lerp(from, to, uv.getY(index))]
      const flat = smoothstep(y, foot + 6, crimp) ** 1.15
      const soft = 0.4 * flat * Math.sin(y * 0.1 + 2.1 * Math.sin(round)) * Math.sin(Math.PI * Math.min(1, (crimp - y) / 60)) // what fills it presses unevenly
      position.setXYZ(index, R * (1 + 0.571 * flat) * grow * Math.sin(round), y, (R * (1 - 0.965 * flat) + soft) * grow * Math.cos(round))
    }
    made.computeVertexNormals()
    return made
  }
  const seal = new THREE.PlaneGeometry(55, high - crimp, 264, 1).translate(0, (high + crimp) / 2, 0)
  const back = seal.clone().rotateY(Math.PI)
  for (const [side, face] of [[1, seal], [-1, back]]) for (let index = 0; index < 530; index++) face.attributes.position.setZ(index, side * (0.62 + 0.17 * Math.cos(face.attributes.position.getX(index) * 5)))
  seal.computeVertexNormals()
  back.computeVertexNormals()
  const whole = new THREE.Group()
  whole.add(new THREE.Mesh(merged([skin(foot, crimp, 1), seal, back]), body), new THREE.Mesh(skin(26, 152, 1.004), label))
  whole.add(new THREE.Mesh(lathe([[0, 0], [15.4, 0], [16.6, 0.3], [17.3, 1], [R, 2], [R, 12.2], [17.1, 12.5], [17.1, 12.9], [R, 13.2], [R, 18.8], [17.2, 19.5], [16.4, foot], [0, foot]], 72), cap))
  return whole
}

// ---- A stand-up pouch, [wide, high, deep at its foot]: two faces sealed at the sides and the head, held open by the
// gusset it stands on. Its picture has the front on the left half and the back on the right.
function pouchOf([w, h, d], print) {
  const face = (side) => {
    const made = new THREE.PlaneGeometry(1, 1, 90, 90)
    const { position, uv } = made.attributes
    for (let index = 0; index < position.count; index++) {
      const [u, v] = [uv.getX(index) * 2 - 1, uv.getY(index)]
      const full = (1 - smoothstep(v, 0.04, 0.9)) ** 0.7
      const swell = full * Math.max(0, 1 - Math.abs(u / 0.95) ** 2.4) ** 0.6
      // Film gives where it is pulled: folds from the lower corners, and slack under the seal.
      const slack = Math.max(0, 1 - Math.abs(u / 0.95) ** 6) * smoothstep(v, 0, 0.1) * (1 - smoothstep(v, 0.84, 0.92))
      const fold = 1.5 * Math.sin((Math.abs(u) * 1.1 + v * 1.6) * 11 + side) * smoothstep(Math.abs(u), 0.3, 0.8) * (1 - smoothstep(v, 0.3, 0.7)) + 1.3 * Math.sin(u * 7 + side * 2 + 5 * v) * smoothstep(v, 0.5, 0.8)
      const seal = v > 0.93 ? 0.25 * Math.sin(v * h * 3.2) : 0
      position.setXYZ(index, side * u * (w / 2) * (1 - 0.07 * full), v * h - 1.6 * (1 - v) ** 8 * u * u, side * (0.3 + swell * (d / 2) + fold * slack + seal))
      uv.setX(index, (uv.getX(index) + (side < 0 ? 1 : 0)) / 2)
    }
    made.computeVertexNormals()
    return made
  }
  return new THREE.Group().add(new THREE.Mesh(merged([face(1), face(-1)]), print))
}

// ---- A folding carton, [wide, high, deep]. Its picture is the printer's sheet, 2w + 2d across and h + 2d up:
//                    | top    |
//   left | front | right | back   |
//        | bottom |
// `open` lifts the lid; `fold` 1 is shut and 0 the flat sheet.
function cartonOf([w, h, d], print, board) {
  const [across, up, thick] = [2 * w + 2 * d, h + 2 * d, 0.5]
  const whole = new THREE.Group()
  const hinges = []
  // A face hangs on its parent by a hinge: where that stands, how far it folds, the face from there, and its
  // place on the sheet. Board rounds over within a millimetre of a fold: the line of light down a real edge.
  function face(parent, at, axis, folded, [x, y, wide, high], [u, v]) {
    const hinge = new THREE.Group()
    hinge.position.set(...at)
    const front = new THREE.PlaneGeometry(wide, high, 3, 3)
    const { position, normal, uv } = front.attributes
    for (let index = 0; index < position.count; index++) {
      const [a, b] = [uv.getX(index), uv.getY(index)]
      const [px, py] = [[a, wide], [b, high]].map(([part, side]) => [0, 0.9, side - 0.9, side][Math.round(part * 3)])
      const lean = [a === 0 ? -1 : a === 1 ? 1 : 0, b === 0 ? -1 : b === 1 ? 1 : 0]
      const long = Math.hypot(...lean, 1.2)
      normal.setXYZ(index, lean[0] / long, lean[1] / long, 1.2 / long)
      position.setXYZ(index, x + px, y + py, lean[0] || lean[1] ? -0.3 : 0)
      uv.setXY(index, (u + px) / across, (v + py) / up)
    }
    hinge.add(new THREE.Mesh(front, print), new THREE.Mesh(new THREE.BoxGeometry(wide - 0.4, high - 0.4, thick).translate(x + wide / 2, y + high / 2, -0.32 - thick / 2), board))
    parent.add(hinge)
    hinges.push([hinge, axis, folded])
    return hinge
  }
  const front = face(whole, [0, 0, d / 2], "y", 0, [-w / 2, 0, w, h], [d, d])
  const right = face(front, [w / 2, 0, 0], "y", Math.PI / 2, [0, 0, d, h], [d + w, d])
  const back = face(right, [d, 0, 0], "y", Math.PI / 2, [0, 0, w, h], [2 * d + w, d])
  face(front, [-w / 2, 0, 0], "y", -Math.PI / 2, [-d, 0, d, h], [0, d])
  const lid = face(back, [0, h, 0], "x", -Math.PI / 2, [0, 0, w, d], [2 * d + w, d + h])
  face(front, [0, 0, 0], "x", Math.PI / 2, [-w / 2, -d, w, d], [d, 0])
  const tuck = new THREE.Group()
  tuck.position.set(w / 2, d - 0.9, -0.4)
  tuck.add(new THREE.Mesh(new THREE.ExtrudeGeometry(rounded(w - 4, 16, 6, 8), { depth: thick, bevelEnabled: false }), board))
  lid.add(tuck)
  let [shut, lifted] = [1, 0]
  const pose = () => {
    for (const [hinge, axis, folded] of hinges) hinge.rotation[axis] = folded * shut
    lid.rotation.x += 1.9 * lifted * shut
    tuck.rotation.x = -(Math.PI / 2) * shut * (1 - 0.3 * lifted)
  }
  pose()
  whole.userData.open = (amount) => ((lifted = amount), pose())
  whole.userData.fold = (amount) => ((shut = amount), pose())
  return whole
}

// ---- Screens: a slab with its picture lit from within, or a laptop that opens.
const screenOf = (map) => new THREE.MeshPhysicalMaterial({ color: "#000000", roughness: 0.09, emissive: "#ffffff", emissiveMap: map || null, emissiveIntensity: map ? 1.05 : 0 })
function flat(shape, z, [w, h], y) {
  const made = new THREE.ShapeGeometry(shape, 12).translate(0, 0, z)
  const { position, uv } = made.attributes
  for (let index = 0; index < position.count; index++) uv.setXY(index, position.getX(index) / w + 0.5, (position.getY(index) - y) / h + 0.5)
  return made
}
function slabOf([w, h, d], corner, bezel, { screen, body }) {
  const whole = new THREE.Group()
  const ease = Math.min(1, d / 6)
  const shell = new THREE.ExtrudeGeometry(rounded(w - 2 * ease, h - 2 * ease, corner - ease, h / 2), { depth: d - 2 * ease, bevelThickness: ease, bevelSize: ease, bevelSegments: 3, curveSegments: 12 }).translate(0, 0, ease - d / 2)
  whole.add(new THREE.Mesh(shell, body), new THREE.Mesh(new THREE.ShapeGeometry(rounded(w - 0.6, h - 0.6, corner - 0.3, h / 2), 12).translate(0, 0, d / 2 + 0.1), finish("dark")))
  whole.add(new THREE.Mesh(flat(rounded(w - 2 * bezel, h - 2 * bezel, Math.max(1, corner - bezel), h / 2), d / 2 + 0.25, [w - 2 * bezel, h - 2 * bezel], h / 2), screen))
  return whole
}
function laptopOf({ screen, body }) {
  const [w, d, thick, lid] = [304, 215, 11, 5]
  const whole = new THREE.Group()
  const slab = (high, y) => new THREE.ExtrudeGeometry(rounded(w - 1, d - 1, 8.5, y), { depth: high - 1, bevelThickness: 0.5, bevelSize: 0.5, bevelSegments: 2, curveSegments: 12 }).translate(0, 0, 0.5)
  const keys = []
  for (let row = 0; row < 6; row++) for (let column = 0; column < 15; column++) {
    if (row === 5 && column > 4 && column < 9) continue
    keys.push(new THREE.BoxGeometry(row === 5 && column === 4 ? 85 : 15.4, 0.8, 15.4).translate(-w / 2 + 29 + column * 17.6 + (row === 5 && column === 4 ? 35 : 0), thick + 0.2, -d / 2 + 24 + row * 17.6))
  }
  const dark = finish("dark")
  whole.add(new THREE.Mesh(slab(thick, 0).rotateX(-Math.PI / 2), body), new THREE.Mesh(merged(keys), finish({ is: "matte", color: "#15171a" })))
  whole.add(new THREE.Mesh(new THREE.ShapeGeometry(rounded(118, 72, 4), 8).rotateX(-Math.PI / 2).translate(0, thick + 0.05, d / 2 - 48), finish({ is: "brushed", color: "#aeb3b8" })))
  const cover = new THREE.Group()
  cover.position.set(0, thick, -d / 2 + 2)
  cover.add(new THREE.Mesh(slab(lid, d / 2).translate(0, 0, -lid), body), new THREE.Mesh(new THREE.ShapeGeometry(rounded(w - 2, d - 2, 8, d / 2), 12).translate(0, 0, 0.1), dark), new THREE.Mesh(flat(rounded(286, 179, 3, d / 2 + 5), 0.3, [286, 179], d / 2 + 5), screen))
  whole.add(cover)
  whole.userData.open = (amount) => (cover.rotation.x = Math.PI / 2 - 1.92 * amount) // 0 is shut, 1 as it is used
  whole.userData.open(1)
  return whole
}

// `kind`: can, bottle, jar, tube, pouch, carton, phone, tablet, laptop, or a turned form { body, band, label, cap?, drink? }.
// `label`: a texture. `wrap`: [across, up] in mm where the picture is not of the usual size, and `front` how far along it, 0 to
// 1, the middle of the pack's front lies. `size`: a carton's own, or a pouch's ([130, 200, 70]).
// `finish`: { body, label, cap }. `drink` and `glass`: colours. `mouth`: how far round from the front a can's mouth is.
// `cold`: beads of water on it; they keep off `words`, the print that must be read, as boxes [x, y, wide, high] in the
// artwork's own mm from its top left.
export function createProduct(kind, { label = null, wrap, front = 0.5, size = [90, 150, 50], finish: own = {}, drink = "#e9c75e", glass, mouth = 0, cold, words = [], lite } = {}) {
  const form = typeof kind === "string" ? FORMS[kind] : kind
  const next = { uNext: { value: null }, uSeen: { value: 4 }, uPack: { value: 0 }, uPackAt: { value: new THREE.Vector3() } }
  let made = null
  if (form) {
    made = new THREE.Group()
    const { body, band, cap, rim } = form
    const [across, up] = wrap || form.label
    const middle = (band[0] + band[1]) / 2
    const round = TURN * widest(body, middle)
    const radius = cold ? widest(body, middle) : 0
    if (form.drink) made.add(new THREE.Mesh(lathe(form.drink, 96), drinkOf(drink)))
    made.add(new THREE.Mesh(lathe(body), form.drink ? glassOf({ color: glass, lite, cold: radius }) : finish(own.body || "aluminium", { cold: radius })))
    if (label) {
      const kept = words.map(([x, y, w, h]) => [x + w / 2 - across * front, middle + up / 2 - y - h / 2, w / 2, h / 2])
      const printed = finish(own.label || (rim ? { is: "gloss", metalness: 0.4 } : "paper"), { map: label, bare: !!rim, cold: rim ? radius : 0, words: kept, next })
      made.add(new THREE.Mesh(labelOf(body, [middle - up / 2, middle + up / 2], Math.min(1, across / round > 0.97 ? 1 : across / round), front), printed))
    }
    if (rim) {
      const end = canEnd(rim, finish(own.cap || "aluminium"))
      end.rotation.y = mouth
      made.add(end)
      made.userData.open = end.userData.open
    }
    if (cap) {
      const lid = new THREE.Mesh(lathe(cap), finish(own.cap || "gold"))
      made.add(lid)
      made.userData.open = (amount) => (lid.position.set(0, 26 * amount, 0), (lid.rotation.y = -3 * amount))
    }
  } else if (kind === "carton") made = cartonOf(size, finish(own.label || "matte", { map: label, next }), finish(own.body || "card"))
  else if (kind === "pouch") made = pouchOf(size, finish(own.label || { is: "matte", roughness: 0.5 }, { map: label, next }))
  else if (kind === "tube") made = tubeOf({ label: finish(own.label || "gloss", { map: label, next }), body: finish(own.body || "plastic"), cap: finish(own.cap || { is: "plastic", color: "#2c3034" }) })
  else if (kind === "laptop") made = laptopOf({ screen: screenOf(label), body: finish(own.body || "brushed") })
  else if (kind === "phone" || kind === "tablet") made = slabOf(...(kind === "phone" ? [[71.5, 146.7, 7.8], 10, 3.5] : [[179.5, 247.6, 6.1], 13, 9]), { screen: screenOf(label), body: finish(own.body || "brushed") })
  else throw new Error(`no product called "${kind}"`)
  made.traverse((part) => part.isMesh && Object.assign(part, { castShadow: !part.material.transmission && !part.material.transparent, receiveShadow: true }))
  const worn = []
  made.traverse(({ material }) => label && [material?.map, material?.emissiveMap].includes(label) && worn.push(material))
  const wear = (picture) => worn.forEach((material) => (material[material.emissiveMap ? "emissiveMap" : "map"] = picture))
  const group = new THREE.Group().add(made)
  return {
    group,
    open: (amount) => made.userData.open?.(amount),
    fold: (amount) => made.userData.fold?.(amount),
    // Another picture of the same size, at once: a screen's, or a pack's while it is out of sight.
    dress: (picture) => (wear(picture), (next.uSeen.value = 4)),
    // Another flavour in the sight of all: the pack makes one whole turn, `part` of it done, 0 to 1, and the new label comes
    // round from the back. It begins with its front to the camera, or not far from it. `group`'s own turn is left alone.
    change(from, to, part, camera) {
      wear(from)
      made.rotation.y = part * TURN
      group.updateWorldMatrix(true, false)
      const { elements } = group.matrixWorld
      const at = next.uPackAt.value.setFromMatrixPosition(group.matrixWorld)
      const looks = Math.atan2(elements[8], elements[10])
      const facing = THREE.MathUtils.euclideanModulo(looks - Math.atan2(camera.position.x - at.x, camera.position.z - at.z) + Math.PI, TURN) - Math.PI
      next.uNext.value = to
      next.uPack.value = looks + part * TURN
      next.uSeen.value = part <= 0 ? 4 : part >= 1 ? -4 : Math.PI - facing - part * TURN
    },
  }
}

// `many` of one product drawn at once, a case of it or a shelf: in its own parts and materials, so that what changes the one
// changes them all. `place(index, matrix)` puts one: the matrix says where it stands, how it is turned, and its size.
export function copies({ group }, many) {
  const all = new THREE.Group()
  all.userData.fine = true
  group.updateWorldMatrix(true, true)
  const back = group.matrixWorld.clone().invert()
  group.traverse((part) => {
    if (!part.isMesh) return
    const each = new THREE.InstancedMesh(part.geometry.clone().applyMatrix4(back.clone().multiply(part.matrixWorld)), part.material, many)
    all.add(Object.assign(each, { castShadow: part.castShadow, receiveShadow: true, frustumCulled: false }))
  })
  const place = (index, matrix) => all.children.forEach((each) => (each.setMatrixAt(index, matrix), (each.instanceMatrix.needsUpdate = true)))
  return { group: all, place }
}

// ---- Pictures. An owner's artwork goes on as it is: a file in `public/`, ten dots to the millimetre or more. `clear: true`
// for a can's with clear parts, where its metal shows: a clear dot has no colour of its own, and the print would have a dark
// line round it, so each is given that of the ink beside it.
const ready = (texture) => Object.assign(texture, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8, needsUpdate: true })
export async function picture(url, { clear } = {}) {
  const texture = await new THREE.TextureLoader().loadAsync(url)
  if (!clear) return ready(texture)
  const { width, height } = texture.image
  const [pen, small] = [[width, height], [1, 1]].map(([w, h]) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d", { willReadFrequently: true }))
  pen.drawImage(texture.image, 0, 0)
  const own = pen.getImageData(0, 0, width, height).data
  pen.globalCompositeOperation = "destination-over" // smaller and smaller copies of it, laid under it at its full size
  for (let part = 2; part < width; part *= 2) {
    const [w, h] = [width, height].map((side) => Math.max(1, Math.round(side / part)))
    Object.assign(small.canvas, { width: w, height: h })
    small.imageSmoothingQuality = "high"
    small.drawImage(texture.image, 0, 0, w, h)
    pen.drawImage(small.canvas, 0, 0, width, height)
  }
  const filled = new Uint8Array(pen.getImageData(0, 0, width, height).data.buffer)
  for (let dot = 3; dot < filled.length; dot += 4) filled[dot] = own[dot]
  return ready(Object.assign(new THREE.DataTexture(filled, width, height), { flipY: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }))
}
// One drawn here: `paint(pen, w, h)` draws with a canvas's own pen, in millimetres from the top left.
export function drawn([w, h], paint, dots = 10) {
  const canvas = Object.assign(document.createElement("canvas"), { width: w * dots, height: h * dots })
  const pen = canvas.getContext("2d")
  pen.scale(dots, dots)
  paint(pen, w, h)
  return ready(new THREE.CanvasTexture(canvas))
}
// The page's own type for it: `await typeOf("--display", 600)` gives the family once it is there to draw with.
export async function typeOf(name, weight = 400) {
  const family = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "sans-serif"
  await document.fonts.load(`${weight} 40px ${family}`)
  return family
}
```

**`components/journey/world/studio.js`**

```js
// A photographer's studio. One unit is ten centimetres here, so a can is a little over one unit tall.
import * as THREE from "three"

// The lights stood round a product: a tall strip up and to the left, which draws the long bright band down a can;
// a thinner one behind on the right for the far edge; a wide one overhead; a large dim one by the camera, so that
// metal is never black. What is polished is only as good as what stands round it. They are seen in the product
// and lie on the set, and never show in the picture themselves. `turn` swings them all round it.
const BOXES = {
  key: [[-2.5, 1.6, 1.9], [0.9, 3.6], 3.4],
  edge: [[2.4, 1.3, -1.7], [0.55, 3.4], 4.2],
  top: [[0.1, 3.3, 0.2], [3.2, 2], 1.7],
  fill: [[1.6, 1.2, 4.6], [4.2, 2.6], 0.42],
}
export function softboxes([x, y, z], tall, { color = "#fff6ea", turn = 0, ...power } = {}) {
  const all = new THREE.Group()
  for (const [name, [at, [wide, high], own]] of Object.entries(BOXES)) {
    const box = new THREE.Mesh(new THREE.PlaneGeometry(wide * tall, high * tall), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(own * (power[name] ?? 1)), side: THREE.DoubleSide }))
    box.position.set(...at).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn).multiplyScalar(tall).add(new THREE.Vector3(x, y, z))
    box.lookAt(x, y + tall * 0.5, z)
    box.visible = false
    box.userData.unseen = true
    all.add(box)
  }
  return all
}

// A sweep of paper: the floor runs back and up into the wall in one curve, so there is no corner behind the
// product. [wide, high, how far back it starts to rise, how far forward it comes], and the bend's radius.
export function sweep(b, [wide, high, back, front], bend, options) {
  const line = [[front, 0], [front * 0.5, 0], [0, 0], [-back * 0.5, 0], [-back, 0]]
  for (let step = 1; step <= 14; step++) line.push([-back - bend * Math.sin((step / 14) * Math.PI / 2), bend * (1 - Math.cos((step / 14) * Math.PI / 2))])
  line.push([-back - bend, high * 0.6], [-back - bend, high])
  const made = new THREE.PlaneGeometry(wide, 1, 24, line.length - 1)
  const { position, uv } = made.attributes
  let along = 0
  line.forEach(([z, y], row) => {
    along += row ? Math.hypot(z - line[row - 1][0], y - line[row - 1][1]) : 0
    for (let column = 0; column <= 24; column++) {
      position.setXYZ(row * 25 + column, (column / 24 - 0.5) * wide, y, z)
      uv.setXY(row * 25 + column, column / 24, along)
    }
  })
  // (Its rows run from the front to the top, so its face is turned to the camera.)
  made.setIndex(Array.from(made.index.array).reverse())
  made.computeVertexNormals()
  b.add(made, options, [wide, 1])
}
```
