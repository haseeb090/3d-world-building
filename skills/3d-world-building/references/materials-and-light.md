# What things are made of, and how they are lit

The difference between a scene that looks made and one that looks like a diagram is rarely how
many things are in it. It is that each thing is made of something, has the edges and the
thickness real things have, and stands in light that comes from somewhere. All three are a few
words each in the world file. This guide is those words, the numbers that work, and what to do
when a picture looks wrong.

Read it before building a world or a set, and again with the first capture in front of you.
`products.md` has the product kit's own stage; `world-design.md` says what to build.

## The order that works

1. **Light and one shape.** The subject as a rough form, the light that will be there, the real
   camera. Capture it. A subject that is dull in good light will not be saved by detail.
2. **What it stands on and against.** A floor that takes a shadow or gives a reflection, and
   something behind it that is lighter or darker than it is.
3. **What it is made of**, part by part, at the right size for how close the camera comes.
4. **Edges, seams, thickness, fixings.** Then wear, if it has been used.
5. **The lens and the picture's own grade.** Last, and little.

Capture after each. Change the big thing first: a wrong light is not cured by a better texture.

## What a part is made of

Any part from the builder takes `is`, and is then drawn with that stuff's grain, bumps and shine.
The colour stays the part's own.

```js
b.box(2, 0.06, 0.9, { color: "#8a5a34", is: "wood", edge: 0.004 })
b.wall([0, 0], [6, 0], 3, { color: "#b9b4aa", is: "brick", with: "#d8d2c4" })
b.lathe(profile, { color: "#c9a24a", is: "brushed", rough: 0.24, edge: 0.002 })
```

| Family | `is` |
|---|---|
| Timber | `wood` `planks` `bark` |
| Metal | `brushed` `polished` `cast` `hammered` `patina` `painted` `knurl` |
| Stone, and what is poured or laid | `marble` `terrazzo` `concrete` `shuttered` `rock` `paving` `cobble` `brick` `tiles` `asphalt` `wet` `plaster` `clay` |
| Cloth, hide, paper | `linen` `twill` `knit` `velvet` `carpet` `leather` `paper` `card` |
| Ground | `turf` `soil` `gravel` `sand` `snow` `moss` |
| Made things | `plastic` `rubber` `carbon` `frost` |

A part may change its stuff for itself: `size` draws the pattern that many times larger, `rough`
is 0 for a mirror and 1 for chalk, `metal` 1 is bare metal, `bump` is how far the bumps tip the
light, `with` is the second colour (mortar, veins, chips), `through` is how much light comes
through it (a leaf, a shade, a curtain). `world/surface.js` has each one's numbers and what they
mean. They are drawn once, as the scene loads, into one texture: nothing is downloaded, and a
wall of brick costs what a plain wall does.

- **Size is what gives a scale away.** The patterns are drawn at life size. A thing built at ten
  times life wants `size: 10`; a close-up wants it finer than you think.
- **Neighbours differ in roughness, not only in colour.** A knob, its ring and the panel behind
  them in one roughness are one lump of plastic.
- **To add a stuff of the site's own** (woven cane, a glaze, salt), write a line in `surface.js`
  and a few lines of GLSL under the same name in `surfaces.js`. The head of each file says how.
- **A stuff only one thing wears** (one bar's marble, a planet's land and clouds) is drawn the same way
  into a picture of its own, once, by a shader the design brings: `drawOnce` in `world/once.js` has it
  built while the loader moves. `cafe` (`bar/stone.js`) and `orbit` (`world/planet.js`) do this.

## Shapes that look made

- **`edge`** rounds the edges of a box, an outline or a turned profile by so many metres. Nothing
  real has a sharp edge, and the line of light along a rounded one is most of what makes a thing
  look made. `createBuilder({ edge: 0.004 })` gives every box one.
- **`b.skin(rows)`** is for whatever is not a box or a cylinder: a hull, a petal, a saddle, a
  sleeve. Rows of points, and a smooth sheet through them; `closed` for a ring, `thick` for a
  sheet with a second side and a rim. It faces row × column: if it is not there, `flip: true`.
- **`b.lathe(profile)`** for what is turned. A profile that ends where it began is a tube with
  walls, so a glass or a pot has a real lip.
- **`write(b, words, ...)`** (`world/letters.js`) engraves a dial, a barrel, a sign. With `edge`
  its letters are sawn from one piece and stand on the set as big as you like.
- **`b.group({ scale: [-1, 1, 1] }, ...)`** makes the other hand of what has two.
- **Thickness, seams, fixings.** A sheet shows its edge. A lid has a gap round it. What is held
  is held by something: a screw, a pin, a stitch. Three of these do more than thirty more boxes.
- **What grows** (drawn with fewer and wider leaves far off, by itself) is in `world/flora.js`:
  `tree`, `pine`, `bush`, `grass`, `reeds`, `fern`, `flowers`, `climber`, `leaf`, set down by `strew`.
  They sway in the wind (`SETTING.wind`). A
  meadow wants about twice the blades that seem enough, and `near: 40` on its set, so that only
  those round the visitor are drawn.
- **Ground** (`world/terrain.js`) takes `is`, and two more stuffs: `trod` where it is walked and
  `steep` where it falls away. What is set down on it asks `lieAt`, not `heightAt`.
- **A picture on a part.** `createBuilder({ mapped: true })` keeps each part's own uv, for what is
  too fine to build: a cut lemon, a printed cloth, a leaf's veins.

## Light

Light here is in real proportion: what is seen is about colour × light ÷ 3, and what passes 1.35
begins to bloom. Whites are 0.8 and blacks 0.03, never 1 and 0.

| Name | What it is | Numbers that work |
|---|---|---|
| `SETTING.sun`, `ambient` | The theme's sun, and the sky that fills the shadows | A set: sun 1.2, ambient 0.6. A room lit by its own lamps: 0.1, 0.4 |
| `SETTING.soft` | How soft the edge of the sun's shadows is | 1.4; 1 for the sharpest, 2 for a hazy sun |
| `LAMPS` | Lamps of the world's own. With `aim` and `wide`, one that points; `shadow: true` for sharp shadows | In candela: 90 to 470 at 5 to 8 m in a dark set, a few for a small one close by. One or two cast shadows |
| `PANELS` | Big soft lights, as a photographer stands round a product. What is polished gives them back as shapes | Six at most, `power` 0.5 to 5 |
| `MIRROR` | One level surface that gives back what stands over it: black glass, wet tarmac, a pool | `strength: 1`, the surface's `rough` below 0.55. The whole world is drawn again: one, or none |
| `GLASS`, or `glass` on a moving part | What is seen through, and bends what is behind it | `bend` 1.5 glass, 1.33 water; `thick` in metres |
| `BEAMS` | Light seen in the air | 0.05 to 0.11 seen from the side |
| `SETTING.bounce` | Light that has come off something: a red awning on the paving, a white wall on the ceiling | 1; up to 1.4 for a pale room |
| `SETTING.clouds` | Heaped clouds with a lit side | `cover` 0.5, `tall` 0.5 |
| `SETTING.rim` | The sky glancing off edges | 0.2 outdoors, 0 for a product |

- **One light gives the shape, and has a side.** Everything else is there to draw an edge or to
  stop a shadow going dead. Light from beside the camera makes everything flat.
- **Polished things are only as good as what stands round them.** Metal with nothing to give
  back is grey. A tall strip on each side draws the edges of anything round; a wide panel
  overhead draws the top; a large dim one near the camera keeps the front from going black.
- **Put something behind the subject.** A pool of light on the wall behind a dark thing, a darker
  wall behind a pale one. A silhouette nobody can find is the commonest fault of a dark set.
- **The sun can be moved round.** It stands front left as given. A journey's `sunSpin: () => 3.42`
  puts it ahead of the camera, which is what lights leaves, water and mist through from behind.
- **A strong colour wants less light, not more.** Lit past 1 it goes to white by way of its lighter
  neighbour, as it does on film: orange through gold, blue through sky. Right for a flame, wrong for
  a red dress. Bring the light down and the colour comes up.

## The picture

`SETTING.picture` is the camera and the darkroom: `exposure` 1, `contrast` 1.06, `colour` 1.04,
`shadows` and `lights` (a colour each leans toward), `bloom` 0.5, `vignette` 0.18, `corners` 0.7
and their `reach` in metres, `shafts` 0 (0.2 for a low sun through trees). Grade for one scene:
cool shadows and nearly neutral lights outdoors, a little contrast indoors. If it takes more than
a tenth either way, the light is wrong, not the grade.

A journey's `lens` keeps the subject sharp and lets the rest go soft: `blur` 0.5 for a landscape,
1.7 for a watch. It is what says how large a thing is: a real small thing photographed close is
never sharp from front to back. A bright thing out of focus opens into a soft round, so a few small
lamps behind the subject are worth more than a painted glow.

## Four sets that are known to work

**A dark thing on dark glass** (`aperture`). A black table at `rough: 0.09` with `MIRROR: { y: 0,
strength: 1, scale: 0.75, reach: 0.02 }`. A wide panel overhead, a tall strip each side, a large
dim one along the camera's line. A second lamp makes a pool of one colour on the wall behind.

**A set in one colour** (`can`). Floor, wall and whatever stands on them a step apart in one hue,
the thing itself the only other colour. The sun from the front left at 1.2, ambient 0.6. The
product kit's set gives its own colour back into its shadows (`STUDIO.bounce`), which is what
keeps them clean.

**Under one lamp** (`watch`). A lamp with a shadow close over a bench, ambient 0.4, panels turned
low for the metal, `rim: 0`. The rest of the room is nearly black, and is there: a stitched edge, a
tool out of focus.

**Outdoors** (`valley`). A low sun ahead, `shafts: 0.2`, thin air with low mist, clouds, a
blue-grey horizon, a mirror at the height of the water, and a foreground: grass and flowers
within ten metres of the lens, soft.

## The page is part of the picture

Each site has two files of its own for this: `app/fonts.js` loads its typefaces (from Google's
list, fetched once when the site is built and served from the site), and `app/site.css` says how
the words stand. Both are read after the engine's own, so what is written there wins.

- **One display face that belongs to the subject**, large, and one plain face for reading. A
  watch is set in the letters of its own century and a drinks can in fat round ones.
- **Type goes straight on the scene.** Behind light type the picture itself is darkened, as a
  photographer holds a graduated filter before the lens: the sky behind the words is still the sky, with
  less light in it. It is as large as the words, and comes and goes with them. On `.journey-main`,
  `--journey-shade` says how deep it is (68 % as it comes, 40 to 50 % over a dark picture, none on a plain
  ground), `--journey-shade-foot` how deep on a phone, and `--journey-scrim` what colour it leans to.
  Deepen it before you reach for a card, and never shade a whole side of a bright picture. A site that
  wants a shade of its own draws one as the `background` of `.journey-main::before` (behind the words),
  `::after` (the notes) or `.site-header::before`, and the picture is then left alone there. Dark type on a
  light scene has a pale pool under it in place of the filter, with the same numbers.
- **Move the copy from site to site**: across the foot, down a narrow column, split either side
  of the subject, one line as wide as the window.
- **Leave the subject its room.** If a word crosses it, move the camera before the word.
- **A tall window is a page of its own.** A phone, an upright tablet and half of a wide screen all
  have the words at the foot and the subject above them. Where the subject stands low (a viaduct, a
  reef) put them at the head: `top` and `bottom: auto` for the panels, and `--journey-start: 0.4` on
  `.journey-main`, the part of the window's height above where the words stand. In `app/site.css` the
  test for a tall window is
  `(max-width: 767px) and (min-height: 481px), (orientation: portrait)`; what belongs to a wide window
  goes under
  `(min-width: 768px) and (orientation: landscape), (max-height: 480px) and (orientation: landscape)`.
  An upright tablet has room for more: under
  `(min-width: 768px) and (orientation: portrait)` set the titles at 7 to 12 vw.
- **A phone is shorter than it says.** One of 390 by 844 shows a page 390 by 664 while its browser's
  bars are up, which is the first thing anyone sees. Set a large title in both measures,
  `min(30vw, 14svh)`, and look at every beat at both heights.
- **Held sideways it is a wide window, and a very low one**: about 750 by 342. It has the wide page, so a
  site that sets sizes of its own sets them once more, last in `app/site.css`, under
  `(max-height: 480px) and (orientation: landscape)`: a title near `min(11svh, 5vw)`, the small words at
  0.9rem in a column of 40vw beside the subject, never across it. Marks, the cue and a note's second
  line are left out there by themselves.

## When it looks wrong

| What you see | What it is |
|---|---|
| Flat, though there is plenty of light | The light is beside the camera. Turn it to one side, or take `ambient` down |
| Grey, plastic metal | Nothing for it to give back. Stand `PANELS` round it, and `metal: 1` |
| A colour paler than the one you chose | Lit past 1. Less light |
| Shadows grey on a coloured set | `bounce`, or `STUDIO.bounce` in a product's set |
| A skin, a sail or a leaf that is black, or not there | It faces away. `flip: true`; a leaf drawn from both sides wants `twice` |
| Shimmer on a far surface | Its pattern is finer than a pixel there. A larger `size`, or a rougher surface |
| Shadows of thin things lost in a soft smear | The sun's shadows cover more ground than they need: bring the first number of `SETTING.shadow` down, then `soft: 1`. For a small thing, a lamp close by with `shadow: true` |
| A thing floating | No shade under it: `SETTING.shadeBox` round the subject, or `contact` in a product's studio |
| Glass that vanishes behind other glass | What bends light sees only what is solid. Draw the one behind as a thin coloured skin |
| Reflections with hard steps | The panel is too small or too near. Larger, further off |
| A dark subject nobody can find | Nothing behind it. A pool of light on the wall |
| Everything sharp and toy-like | No `lens`, no eased edges, patterns too large |
| Haze over everything | Too much `fog`, `bloom` or `shafts`. Blacks must be black |
