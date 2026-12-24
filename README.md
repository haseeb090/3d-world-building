<p align="center">
  <img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/banner.jpg" alt="3D World Building, over a wall of pictures from its example sites" width="100%">
</p>

<p align="center">
  <b>Websites your visitors travel through.</b><br>
  An agent skill that interviews you and builds a site where scrolling is travelling:<br>
  through a world made in code, round a product, along a film, into a real place.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/3d-world-building"><img alt="npm version" src="https://img.shields.io/npm/v/3d-world-building?color=4B55A6"></a>
  <img alt="Licence: MIT" src="https://img.shields.io/badge/licence-MIT-4B55A6">
  <img alt="Claude Code: plugin and skill" src="https://img.shields.io/badge/Claude_Code-plugin_%2B_skill-D97757">
  <img alt="Codex: skill" src="https://img.shields.io/badge/Codex-skill-111111">
  <img alt="Grok Build, formerly Cursor: skill" src="https://img.shields.io/badge/Grok_Build_(Cursor)-skill-3B3B3B">
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-000000">
  <img alt="three.js r187" src="https://img.shields.io/badge/three.js-r187-049EF4">
  <img alt="React Three Fiber 9" src="https://img.shields.io/badge/React_Three_Fiber-9-2D2D2D">
  <img alt="Examples: 37" src="https://img.shields.io/badge/examples-37-2F6F8F">
</p>

```bash
npx skills add haseeb090/3d-world-building       # or from npm: npx 3d-world-building install
```

<p align="center"><b><a href="https://haseeb090.github.io/3d-world-building/">Explore the live examples</a></b> · <b><a href="https://haseeb090.github.io/3d-world-building/playground/">Try your own label in the playground</a></b></p>

<sub>Every picture on this page is a real frame from a site the skill made, captured in Chrome from
the examples as they ship. No picture was painted over. All of it is drawn in the browser as you
scroll, but for the photographs in <code>vista</code>, which are stand-ins, and the film and the scan, which
the skill's own scripts make.</sub>

## A real ride

<p align="center">
  <img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride.webp" alt="Six of the example sites scrolled in a browser: down a wet temple path, paper folding itself into a lamp, a vault door opening, a bicycle coming apart, a coat rising off the cutting table, and grains of light turning from a word into a galaxy" width="100%">
</p>

Examples straight out of the scaffolder, scrolled in a real browser. The copy is ordinary HTML
riding over one 3D scene that keeps running from page to page: the scroll position is the ride's
clock. The words of each stop come up as the camera comes to rest and are gone before it leaves.

## Four kinds of site

A site is one of four kinds, and a page of one kind can sit beside a page of another. The agent
asks which first, from what you can hand over.

<table>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-valley.jpg" alt="A river winding down a valley between wooded slopes on a clear morning, seen from above"><br><b>A world</b> · built in code<br><sub>A place the visitor travels through: a valley, a cafe, a circuit board, orbit. Made from your idea and your facts. There is nothing to supply but those.</sub><br><sub><code>new my-site --world valley</code></sub></td>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-can.jpg" alt="A cold yellow can of sparkling water standing in shallow water among cut lemons and limes"><br><b>A product</b> · on a stage<br><sub>The thing itself, built from its pack's measurements with your flat print artwork laid on it, so the lettering is yours, on a set lit like a product shoot. It turns, changes flavour, opens, peels its label and comes apart. No 3D model is needed.</sub><br><sub><code>new my-site --kind product --form can --label art.png</code></sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-film.jpg" alt="A paper theatre at night: a train on a viaduct over dark blue paper water, an owl opening its wings before the moon"><br><b>A film</b> · played by the scroll<br><sub>Frames from your video, a render, or a ride of this skill baked to stills, drawn on a flat canvas: for whatever must look like a photograph. A page of films downloads no three.js, so a weak phone shows the same picture as a fast laptop.</sub><br><sub><code>new my-site --kind film</code></sub></td>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-courtyard.jpg" alt="A walled garden with a red maple over raked gravel, seen through an open gate"><br><b>A place</b> · captured as it stands<br><sub>A room or a garden scanned on a phone as a gaussian splat, set down in the world and ridden on the same rails as anything built, with built things beside it.</sub><br><sub><code>new my-site --kind place</code></sub></td>
  </tr>
</table>

**Have a label? Try it first.** In the [playground](https://haseeb090.github.io/3d-world-building/playground/)
you pick a form, drop your artwork, and see it turning in the browser with the same code a site
uses. It says whether the picture is the right shape and gives the one command that makes the
site. Nothing is uploaded.

**Have photographs?** Any kind of site can stand them up in their own depth, so the near rocks
slide across the far peaks as the visitor scrolls (the `depth` kit). `depth-map.cjs` makes the
depth on your own processor with an open model it fetches once, when you say so: no account, no
key, no upload. And any site can have a cloud of points that becomes your word, your mark and
your photograph in turn (the `particles` kit). `vista` and `swarm` below show each.

## Thirty-seven examples to start from

Every site starts from the example nearest its subject, already riding in the first minute. Then
the agent designs the site's own world, palette and light from its brief. The examples are
placeholders that prove the machinery: each has its own set and light, its own typeface and mark,
and its own way of laying words on a picture, so that none of them has to be yours. Each name
links to the live site, and is what goes after `--world`.

### Products

One thing on a stage, built from its real shape and lit like a photograph.

<table>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-can.jpg" alt="A cold yellow can of sparkling water standing in shallow water among cut lemons and limes"><br><b><a href="https://haseeb090.github.io/3d-world-building/can/">Can</a></b> · a cold drink<br><sub>Sollund, a made-up sparkling water, standing in shallow water among its own fruit. Pick a flavour and the whole set turns its colour. On the second page the label peels off flat.</sub><br><sub><i>Suits a drink, a food, anything sold in a printed pack.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-aperture.jpg" alt="A black camera lens lying on black glass, light catching the edge of its front element"><br><b><a href="https://haseeb090.github.io/3d-world-building/aperture/">Aperture</a></b> · a lens, from the inside<br><sub>A camera lens on black glass. Its iris opens as the page begins, its rings turn with the scroll, and every piece of glass draws apart along one beam of light.</sub><br><sub><i>Suits a camera, an instrument, anything with precision inside.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-watch.jpg" alt="An open pocket watch on a watchmaker's bench, its dial and wheels lifted apart in layers"><br><b><a href="https://haseeb090.github.io/3d-world-building/watch/">Watch</a></b> · a small thing that moves<br><sub>A pocket watch at forty times life. The lid opens on its hinge, then crystal, hands, dial and wheels lift apart, each wheel turning at the speed its teeth give it.</sub><br><sub><i>Suits a maker, an engineer, a product with a mechanism inside.</i></sub></td>
  </tr>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-forge.jpg" alt="A blade being drawn out of glowing steel on an anvil, sparks above it"><br><b><a href="https://haseeb090.github.io/3d-world-building/forge/">Forge</a></b> · made in front of you<br><sub>One bar of glowing steel becomes a cook's knife in a single take: drawn out, cooled, ground until its layers show, and laid on wet slate.</sub><br><sub><i>Suits a toolmaker, a kitchen brand, anything with a story of how it is made.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-scent.jpg" alt="A square glass bottle of pale green scent standing in clear water, sunlight caught in ripples on the sand"><br><b><a href="https://haseeb090.github.io/3d-world-building/scent/">Scent</a></b> · glass, water and sun<br><sub>A bottle of scent in a hand's depth of clear water. The glass, the liquid and the light they throw on the sand are followed ray by ray.</sub><br><sub><i>Suits a perfume, a skincare brand, anything sold in glass.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-carton.jpg" alt="A printed carton of whole-leaf tea on wet dark wood, a glass of tea steaming beside it"><br><b><a href="https://haseeb090.github.io/3d-world-building/carton/">Carton</a></b> · a printed box<br><sub>Wrenfold, a made-up tea. The carton opens on its own flaps, the inner bag comes up and hot water does the rest. Three blends to pick between, and the whole sheet unfolded flat.</sub><br><sub><i>Suits a tea, a cosmetic, a game, anything sold in a printed box.</i></sub></td>
  </tr>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-device.jpg" alt="A phone standing on basalt columns at the edge of the sea at night, a tide chart lit on its screen"><br><b><a href="https://haseeb090.github.io/3d-world-building/device/">Device</a></b> · an app on a phone<br><sub>Neap, a made-up tide app. The phone stands on the rocks at night, and the sea comes up round it as its chart turns. It comes apart, changes screens, and stands beside a tablet and a laptop.</sub><br><sub><i>Suits an app, a tool, anything that lives on a screen.</i></sub></td>
    <td width="33%"></td>
    <td width="33%"></td>
  </tr>
</table>

<details><summary>The seven rides, stop by stop</summary>
<br><b>Can</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-can.jpg" alt="The Can home page at each of its stops" width="100%">
<br><b>Aperture</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-aperture.jpg" alt="The Aperture home page at each of its stops" width="100%">
<br><b>Watch</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-watch.jpg" alt="The Watch home page at each of its stops" width="100%">
<br><b>Forge</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-forge.jpg" alt="The Forge home page at each of its stops" width="100%">
<br><b>Scent</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-scent.jpg" alt="The Scent home page at each of its stops" width="100%">
<br><b>Carton</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-carton.jpg" alt="The Carton home page at each of its stops" width="100%">
<br><b>Device</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-device.jpg" alt="The Device home page at each of its stops" width="100%">
</details>

### Shops

Sites to choose and buy in. The scene answers what the visitor picks.

<table>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-cycle.jpg" alt="A bicycle hanging in the air with every part drawn a little away from its place"><br><b><a href="https://haseeb090.github.io/3d-world-building/cycle/">Cycle</a></b> · built to order<br><sub>A bicycle comes apart in the air and flies together again. Then the visitor picks its paint, its bars and its tyres.</sub><br><sub><i>Suits anything sold in parts or options: bicycles, furniture, kitchens.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-records.jpg" alt="A crate of record sleeves in a warm shop in the evening, a blue neon wave in the window"><br><b><a href="https://haseeb090.github.io/3d-world-building/records/">Records</a></b> · a shop after hours<br><sub>Sleeves flick forward in the crate as you scroll. One slides out into the lamplight, its record is played, and the bag counts.</sub><br><sub><i>Suits books, records, prints, any shop with a shelf to browse.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-bouquet.jpg" alt="Buckets of flowers on a wet zinc counter in front of a rain-washed window"><br><b><a href="https://haseeb090.github.io/3d-world-building/bouquet/">Bouquet</a></b> · make up a bunch<br><sub>A flower shop at opening time. The visitor picks the stems, the bunch fills, and brown paper folds round it as they scroll.</sub><br><sub><i>Suits a florist, a food shop, gifts made up to order.</i></sub></td>
  </tr>
</table>

<details><summary>The three rides, stop by stop</summary>
<br><b>Cycle</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-cycle.jpg" alt="The Cycle home page at each of its stops" width="100%">
<br><b>Records</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-records.jpg" alt="The Records home page at each of its stops" width="100%">
<br><b>Bouquet</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-bouquet.jpg" alt="The Bouquet home page at each of its stops" width="100%">
</details>

### Fashion

Cloth, cut and stone, close enough to see how they are made.

<table>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-silk.jpg" alt="Tall lengths of coloured silk hanging in rows in a black hall, light coming through their folds"><br><b><a href="https://haseeb090.github.io/3d-world-building/silk/">Silk</a></b> · cloth that moves<br><sub>A black hall hung with long silks that breathe in the draught and draw aside as the visitor walks in, to a dress cut from the same cloth.</sub><br><sub><i>Suits a fashion house, a textile maker, an interiors brand.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-facet.jpg" alt="A sapphire ring on wet black slate, light turning in the stone"><br><b><a href="https://haseeb090.github.io/3d-world-building/facet/">Facet</a></b> · a stone, cut and lit<br><sub>A sapphire ring on wet slate. Every ray in the stone is traced through its cut. It lifts out of its claws, and throws its light on a pale stone.</sub><br><sub><i>Suits a jeweller, a watchmaker, anything small and precious.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-atelier.jpg" alt="A bottle green coat on a linen form in a tailor's room in morning light"><br><b><a href="https://haseeb090.github.io/3d-world-building/atelier/">Atelier</a></b> · a coat that sews itself<br><sub>Twenty flat pieces of green wool leave a tailor's table, close round a linen form and are stitched in saffron thread.</sub><br><sub><i>Suits a tailor, a designer, anyone who makes things by hand.</i></sub></td>
  </tr>
</table>

<details><summary>The three rides, stop by stop</summary>
<br><b>Silk</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-silk.jpg" alt="The Silk home page at each of its stops" width="100%">
<br><b>Facet</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-facet.jpg" alt="The Facet home page at each of its stops" width="100%">
<br><b>Atelier</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-atelier.jpg" alt="The Atelier home page at each of its stops" width="100%">
</details>

### Design

Buildings, print, paper and pictures.

<table>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-pavilion.jpg" alt="A low house of concrete and glass reflected in its pool on a misty morning, yellow birches behind it"><br><b><a href="https://haseeb090.github.io/3d-world-building/pavilion/">Pavilion</a></b> · a house through one day<br><sub>Concrete, glass and walnut by a pool in the birches. The house stands still and the light goes round it, from first sun to the lamps.</sub><br><sub><i>Suits an architect, a developer, a hotel.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-letterpress.jpg" alt="A brass-handled roller laying vermilion ink on large wood type locked in an iron frame"><br><b><a href="https://haseeb090.github.io/3d-world-building/letterpress/">Letterpress</a></b> · a poster, printed by hand<br><sub>Wood type locked in an iron chase takes wet ink from the roller, the cylinder runs over the sheet, and it peels back the right way round.</sub><br><sub><i>Suits a printer, a studio, a type foundry, a festival.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-fold.jpg" alt="A sheet of heavy white paper folding itself into pleats on a designer's table"><br><b><a href="https://haseeb090.github.io/3d-world-building/fold/">Fold</a></b> · one sheet of paper<br><sub>A sheet on a designer's table creases itself, rolls into a twisted shade, settles on its stand and is lit from inside.</sub><br><sub><i>Suits a product designer, a lighting maker, a packaging studio.</i></sub></td>
  </tr>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-desk.jpg" alt="A writing desk at night under a green glass lamp, an open notebook and a pen, rain on the window"><br><b><a href="https://haseeb090.github.io/3d-world-building/desk/">Desk</a></b> · a still life at night<br><sub>A writing desk at ten times life, with rain at the window. The pen writes as you scroll, and the laptop shows the page you are on.</sub><br><sub><i>Suits a personal site, a writer, a designer, a consultant.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-gallery.jpg" alt="A white gallery under a long skylight with paintings on its walls and a doorway beyond"><br><b><a href="https://haseeb090.github.io/3d-world-building/gallery/">Gallery</a></b> · a museum by daylight<br><sub>White halls under a long skylight, works to come close to, and a doorway into a dark room.</sub><br><sub><i>Suits a museum, a gallery, a portfolio of pictures.</i></sub></td>
    <td width="33%"></td>
  </tr>
</table>

<details><summary>The five rides, stop by stop</summary>
<br><b>Pavilion</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-pavilion.jpg" alt="The Pavilion home page at each of its stops" width="100%">
<br><b>Letterpress</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-letterpress.jpg" alt="The Letterpress home page at each of its stops" width="100%">
<br><b>Fold</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-fold.jpg" alt="The Fold home page at each of its stops" width="100%">
<br><b>Desk</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-desk.jpg" alt="The Desk home page at each of its stops" width="100%">
<br><b>Gallery</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-gallery.jpg" alt="The Gallery home page at each of its stops" width="100%">
</details>

### Software

Things nobody can see, given a place where they can be seen.

<table>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-vault.jpg" alt="A round steel vault door standing open, warm light coming out of it into a concrete room"><br><b><a href="https://haseeb090.github.io/3d-world-building/vault/">Vault</a></b> · a door that opens<br><sub>Tarnhold, a made-up secrets manager, as a great steel door. Its wheel turns, twenty-four bolts draw back, and the light that comes out turns the whole page from dark to light.</sub><br><sub><i>Suits security, banking, anything that is kept safe.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-silicon.jpg" alt="A processor on a dark circuit board with its lid lifted off the lit die, amber light along the traces"><br><b><a href="https://haseeb090.github.io/3d-world-building/silicon/">Silicon</a></b> · a city on a circuit board<br><sub>A low flight over a circuit board at night, along the copper traces to the processor, whose lid lifts off its lit die.</sub><br><sub><i>Suits chips and hardware, AI, developer tools.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-network.jpg" alt="Trees of glass fibre in the dark, their tips lit, round a hub of brass and cut glass"><br><b><a href="https://haseeb090.github.io/3d-world-building/network/">Network</a></b> · one message, carried by light<br><sub>A forest of glass fibre in the dark. One light crosses it with the scroll, goes through a hub of brass and cut glass, and arrives in hundreds of lamps.</sub><br><sub><i>Suits AI, data, infrastructure, developer tools.</i></sub></td>
  </tr>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-panes.jpg" alt="A calendar app made of clear and coloured glass slabs standing in sunlight, its colours thrown on the floor"><br><b><a href="https://haseeb090.github.io/3d-world-building/panes/">Panes</a></b> · an app made of glass<br><sub>A calendar that turns out to be real glass. It comes apart in depth in the morning sun and lays its colours on the floor.</sub><br><sub><i>Suits an app, a design tool, a dashboard.</i></sub></td>
    <td width="33%"></td>
    <td width="33%"></td>
  </tr>
</table>

<details><summary>The four rides, stop by stop</summary>
<br><b>Vault</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-vault.jpg" alt="The Vault home page at each of its stops" width="100%">
<br><b>Silicon</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-silicon.jpg" alt="The Silicon home page at each of its stops" width="100%">
<br><b>Network</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-network.jpg" alt="The Network home page at each of its stops" width="100%">
<br><b>Panes</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-panes.jpg" alt="The Panes home page at each of its stops" width="100%">
</details>

### Places to go

Somewhere to arrive.

<table>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-valley.jpg" alt="A river winding down a valley between wooded slopes on a clear morning, seen from above"><br><b><a href="https://haseeb090.github.io/3d-world-building/valley/">Valley</a></b> · open country<br><sub>Down a river on a clear morning, through pines and tall grass that move in the wind, over a bridge that is built as you reach it, to a cabin.</sub><br><sub><i>Suits a retreat, an outdoor brand, a personal site about a slower life.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-temple.jpg" alt="A wet stone path between lit lanterns leading up to a temple gate at dusk"><br><b><a href="https://haseeb090.github.io/3d-world-building/temple/">Temple</a></b> · a walk after rain<br><sub>A mountain temple in the blue hour. Each stone lantern comes on before you reach it, and the wet path gives its light back.</sub><br><sub><i>Suits heritage, craft, hospitality, a practice built on care.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-cafe.jpg" alt="A green tiled espresso bar in low morning sun, a chrome lever machine on the counter"><br><b><a href="https://haseeb090.github.io/3d-world-building/cafe/">Cafe</a></b> · eight in the morning<br><sub>An espresso bar in low sun: green tile, chrome, pastry on the counter. The lever comes up as you scroll and the cup fills.</sub><br><sub><i>Suits food and drink, a shop, a neighbourhood business.</i></sub></td>
  </tr>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-harbour.jpg" alt="Fishing boats in a small harbour among painted wooden houses, a lighthouse at its mouth"><br><b><a href="https://haseeb090.github.io/3d-world-building/harbour/">Harbour</a></b> · the tide comes in<br><sub>A working harbour at low water. Scroll, and the sea climbs the wall and lifts the boats, until their ropes hang slack.</sub><br><sub><i>Suits travel, trade, a business on the coast.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-street.jpg" alt="A narrow street at night, neon signs and lit shop windows reflected in the wet road"><br><b><a href="https://haseeb090.github.io/3d-world-building/street/">Street</a></b> · the rain has just stopped<br><sub>A small street late in the evening. The shops and their signs light up ahead of you, and the wet road has all of it a second time.</sub><br><sub><i>Suits nightlife, music, restaurants, a city's businesses.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-glasshouse.jpg" alt="Palms and iron arches either side of a brick path in a Victorian glasshouse, sun in the mist"><br><b><a href="https://haseeb090.github.io/3d-world-building/glasshouse/">Glasshouse</a></b> · a palm house<br><sub>A Victorian glasshouse on a warm, wet morning: up the brick path to the lily pond, past the orchids, up the iron stair into the palms.</sub><br><sub><i>Suits a garden, a botanical collection, a museum.</i></sub></td>
  </tr>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-railway.jpg" alt="A red train on a curved stone viaduct, high across a mountain gorge"><br><b><a href="https://haseeb090.github.io/3d-world-building/railway/">Railway</a></b> · over the high viaduct<br><sub>A red train comes out of the rock, crosses seven stone arches above a mountain river and runs on to a small timber halt.</sub><br><sub><i>Suits a railway, a walking holiday, a transport museum.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-cinema.jpg" alt="The lit marquee of an Art Deco cinema on a wet evening"><br><b><a href="https://haseeb090.github.io/3d-world-building/cinema/">Cinema</a></b> · a picture palace<br><sub>A wet evening and a lit marquee: in through the doors, past sixteen rows of velvet, to the picture on the screen.</sub><br><sub><i>Suits a cinema, a festival, a theatre.</i></sub></td>
    <td width="33%"></td>
  </tr>
</table>

<details><summary>The eight rides, stop by stop</summary>
<br><b>Valley</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-valley.jpg" alt="The Valley home page at each of its stops" width="100%">
<br><b>Temple</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-temple.jpg" alt="The Temple home page at each of its stops" width="100%">
<br><b>Cafe</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-cafe.jpg" alt="The Cafe home page at each of its stops" width="100%">
<br><b>Harbour</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-harbour.jpg" alt="The Harbour home page at each of its stops" width="100%">
<br><b>Street</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-street.jpg" alt="The Street home page at each of its stops" width="100%">
<br><b>Glasshouse</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-glasshouse.jpg" alt="The Glasshouse home page at each of its stops" width="100%">
<br><b>Railway</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-railway.jpg" alt="The Railway home page at each of its stops" width="100%">
<br><b>Cinema</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-cinema.jpg" alt="The Cinema home page at each of its stops" width="100%">
</details>

### Work and wonder

How things are made, and what is out there.

<table>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-orbit.jpg" alt="A space station with long blue wings over a planet wrapped in cloud"><br><b><a href="https://haseeb090.github.io/3d-world-building/orbit/">Orbit</a></b> · once round the planet<br><sub>A station over a planet drawn as the page opens, from day into night and out again, until the sunrise runs down its wings.</sub><br><sub><i>Suits space, satellites, deep technology, research.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-reef.jpg" alt="A sandy channel through a bright coral reef, clear blue water beyond"><br><b><a href="https://haseeb090.github.io/3d-world-building/reef/">Reef</a></b> · under the sea<br><sub>Coral grown by rule, light that moves with the surface, a school of fish that turns as one, a wreck, and a diving bell with its lamp lit.</sub><br><sub><i>Suits an ocean cause, a dive school, marine research.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-factory.jpg" alt="Robot arms along a steel works in low sun coming through the roof"><br><b><a href="https://haseeb090.github.io/3d-world-building/factory/">Factory</a></b> · first light on the line<br><sub>A steel works before the shift. The lamps come on bay by bay, and the robots start to weld in time with each other.</sub><br><sub><i>Suits manufacturing, hardware, logistics, software for operations.</i></sub></td>
  </tr>
</table>

<details><summary>The three rides, stop by stop</summary>
<br><b>Orbit</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-orbit.jpg" alt="The Orbit home page at each of its stops" width="100%">
<br><b>Reef</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-reef.jpg" alt="The Reef home page at each of its stops" width="100%">
<br><b>Factory</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-factory.jpg" alt="The Factory home page at each of its stops" width="100%">
</details>

### Film and photographs

Footage, photographs and points of light, played by the scroll.

<table>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-swarm.jpg" alt="A word written in glowing grains of light on black"><br><b><a href="https://haseeb090.github.io/3d-world-building/swarm/">Swarm</a></b> · one cloud, every shape<br><sub>A word written in grains of light lets go of itself and becomes a galaxy, a double helix, a flower, and the earth at night.</sub><br><sub><i>Suits a launch, a studio, research: one idea becoming another.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-vista.jpg" alt="A mountain lake at first light, a larch and lichened rocks close in front of the far peaks"><br><b><a href="https://haseeb090.github.io/3d-world-building/vista/">Vista</a></b> · photographs in depth<br><sub>Four landscape photographs, each stood up in its own depth. You go in past the nearest tree, and the focus goes with you.</sub><br><sub><i>Suits a lodge, a vineyard, a photographer, anyone with a view to sell.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-film.jpg" alt="A paper theatre at night: a train on a viaduct over dark blue paper water, an owl opening its wings before the moon"><br><b><a href="https://haseeb090.github.io/3d-world-building/film/">Film</a></b> · a film, no 3D<br><sub>A paper theatre, played by the scroll. Each section rests on one frame, and the page loads no 3D at all.</sub><br><sub><i>Suits footage, a render, or a ride recorded from a 3D site.</i></sub></td>
  </tr>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-courtyard.jpg" alt="A walled garden with a red maple over raked gravel, seen through an open gate"><br><b><a href="https://haseeb090.github.io/3d-world-building/courtyard/">Courtyard</a></b> · a captured place<br><sub>A garden kept as a gaussian-splat scan, entered through a gate built in code. The scan here is a stand-in, computed when the site is made.</sub><br><sub><i>Suits a garden, a venue, a shop, any room people want to stand in.</i></sub></td>
    <td width="33%"></td>
    <td width="33%"></td>
  </tr>
</table>

<details><summary>The four rides, stop by stop</summary>
<br><b>Swarm</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-swarm.jpg" alt="The Swarm home page at each of its stops" width="100%">
<br><b>Vista</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-vista.jpg" alt="The Vista home page at each of its stops" width="100%">
<br><b>Film</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-film.jpg" alt="The Film home page at each of its stops" width="100%">
<br><b>Courtyard</b><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-courtyard.jpg" alt="The Courtyard home page at each of its stops" width="100%">
</details>

## Pictures that look photographed

What makes a scene look real is rarely how much is in it. It is that each thing is made of
something, has the edges and the thickness real things have, and stands in light that comes from
somewhere. Each of those is a word or two in the world file, worked out on the visitor's own
graphics card. No texture is downloaded.

<p align="center">
  <img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/materials.jpg" alt="Forty-one materials on the same shape under one light, from wood and brick to velvet, wet asphalt, moss and frosted glass" width="100%">
</p>

- **Forty-one materials**, from `wood` and `brick` to `velvet`, `wet` asphalt and `patina`, each with
  its own grain, bumps and shine, at life size.
- **Light that has come off something.** A red awning colours the paving under it, a white wall
  lights the ceiling, a lit sign falls on the wet street.
- **Panels and mirrors.** Softboxes stood round a product as a photographer would stand them, and one
  level surface that gives back what is over it: black glass, wet tarmac, a lake.
- **Glass and water** that bend what is behind them.
- **What grows**: trees, grass, ferns, reeds and flowers, made from numbers and moved by the wind.
- **A picture that is taken, not only drawn**: exposed, focused and graded, with light spilling round
  what is bright. Each world sets its own.

`references/materials-and-light.md` in the skill has every name, the numbers that work, and what to
do when a picture looks wrong.

## One world, any look

The world owns its things and their paints. The theme owns the light, the sky, how things are
shaded (matte, faceted or flat illustrated) and the page's colours. Here is one valley under
the starter's five placeholder themes, and its own:

<table>
  <tr>
    <td width="33%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/look-morning.jpg" alt="The valley in clear morning light"><br><sub><code>morning</code>: its own, clear and low</sub></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/look-meadow.jpg" alt="The valley towards noon, a path leading to its bridge"><br><sub><code>meadow</code>: morning into noon</sub></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/look-slate.jpg" alt="The valley under a pale overcast sky"><br><sub><code>slate</code>: overcast, clearing</sub></td>
  </tr>
  <tr>
    <td width="33%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/look-cedar.jpg" alt="The valley in late afternoon light"><br><sub><code>cedar</code>: late afternoon</sub></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/look-tide.jpg" alt="The valley in flat illustrated light"><br><sub><code>tide</code>: flat, as an illustration</sub></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/look-lamplight.jpg" alt="The valley at night, the windows of its cabin lit"><br><sub><code>lamplight</code>: dusk into night</sub></td>
  </tr>
</table>

A real site's palettes are designed from its brief, never taken from these. The agent offers two
to four as live options on the page, with a picker to compare them while you scroll, and
recommends one.

## A scene that answers the hand

The scroll moves the visitor through the site. The pointer, and a finger on a phone, get an
answer of their own: small, soon over, and belonging to the thing that gives it. Most are one
line in the world file or one component on the page.

<p align="center">
  <img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/hand.jpg" alt="Grains of light parting round the pointer, a record lifted from its crate, a bunch made of the flowers picked, a bicycle in the paint and with the bars chosen" width="100%">
</p>

| The visitor | What answers |
| --- | --- |
| moves the pointer through the air | dust, rain, bubbles, or a whole cloud of light part round it and close again |
| clicks or taps | the air scatters from the spot and drifts back; a product rocks on its foot and settles |
| rests the pointer on a product | it leans toward the hand |
| rests it on a picture or a product that has a second picture | a lens opens on what is underneath: the pencil drawing under the paint, what is behind a screen |
| picks a colour, a flavour, a flower or a record | the scene changes: paint, set, bunch, sleeve |
| scrolls to a product's other face | it turns right over |
| comes to a block of words | it opens through a shape: an iris, a curtain, a wipe, blinds |
| moves over a card | it leans, as a card held in the hand would |
| watches a part arrive | it lands a little past its place and settles, on a spring |

Nothing a visitor needs is found only by pointing: whatever a lens shows is also said in the
words, and whatever can be picked is a real button. A phone is given the tap, a keyboard the
buttons, and a visitor who has asked for less motion is given still pictures.

## On a phone

<table>
  <tr>
    <td width="25%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/phone-1.jpg" alt="A record shop on a phone: a crate of sleeves above, and under the words a row of covers to choose from"></td>
    <td width="25%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/phone-2.jpg" alt="A sapphire ring on a phone, throwing blue light over a pale stone, with three stones to choose from under it"></td>
    <td width="25%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/phone-3.jpg" alt="A fishing harbour on a phone: boats afloat before painted houses and a lighthouse"></td>
    <td width="25%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/phone-4.jpg" alt="A cinema's auditorium on a phone: rows of red seats before a gilded arch and its curtain"></td>
  </tr>
</table>

On a phone the words stand at the foot and the picture has the rest of the screen. A page gives
the phone a camera rail of its own, so the subject sits where it is seen. The picture is drawn the
same way as on a desktop, with the sun's shadows, at a phone's own share of the work. Phones that
cannot keep up get a lighter picture first, then fewer pixels.

## Worlds it can build

The examples are points in a wider catalogue. `references/world-ideas.md` in the skill has many
more, by kind and by trade: who each suits, what it is made of, how the ride goes, and which
example to start from.

| Kind | Ideas | Start from |
|---|---|---|
| Products | a drink, a jar, a pouch, a box that opens, an app on its phone, a book, a thing taken apart, a thing being made | `can`, `carton`, `device`, `aperture`, `forge` |
| Shops | one thing built to order, a shelf to look through, something the visitor puts together | `cycle`, `records`, `bouquet` |
| Fashion | cloth as a place, a stone and its light, from the pattern to the piece, a rail of a collection | `silk`, `facet`, `atelier` |
| Design and architecture | a building before it is built, a thing that makes itself, the making of one print, a hang | `pavilion`, `fold`, `letterpress`, `gallery` |
| Software | what it keeps safe, how fast it is, the interface itself, what it connects | `vault`, `silicon`, `panes`, `network` |
| Open country | a valley walk, a mountain ascent, an alpine railway, a coastline, a vineyard through a day, a desert road | `valley`, `railway` |
| Water | a river from source to sea, a harbour, a lake house, under the sea | `harbour`, `reef` |
| Gardens and sacred places | a temple approach, a cloister, a walled garden through the seasons, a glasshouse, a ruin | `temple`, `glasshouse` |
| Streets and towns | a market street, a hill town, a city at night, a station, a festival ground | `street` |
| Interiors | a coffee shop, a workshop, a library, a home room by room, a restaurant, a cinema | `cafe`, `cinema` |
| Places of work | a factory line, a laboratory, a construction site, a control room, a warehouse, a data centre | `factory` |
| Small worlds | a model on a table, a desk, a map table, inside a watch or an engine, a terrarium | `desk`, `watch` |
| No ground at all | orbit, islands in the air, a cloud of things, one thing changing | `orbit`, `swarm` |
| Journeys through time | a day, a year, a building going up, before and after, the life of a product | any: the light and the build carry it |

## What a world is made of

A world is one plain JavaScript file. Everything fixed is built in code and merged into a single
draw call; anything repeated is instanced; what drifts in the air moves on the graphics card.

```js
const b = createBuilder({ edge: 0.004 })                       // no edge is ever quite sharp
b.box(6, 3.2, 8, { at: [0, 0, -40], color: "#e9e2d0", is: "plaster" })         // a hall
b.roof(7.5, 9.5, 2.4, { at: [0, 3.2, -40], color: "#3d4a52", is: "tiles" })    // a roof that sweeps up at the eaves
b.lathe([[0.4, 0], [0.25, 0.3], [0.3, 1.5], [0, 1.8]], { at: [3, 0, -28], is: "rock" })  // a lantern, turned
b.tube([[-4, 1, -20], [0, 1.2, -24], [4, 1, -28]], 0.05, { color: "#b03a2e", is: "painted" }) // a rail along a curve
b.box(1.2, 1.4, 0.1, { at: [0, 1, -36], color: "#ffd58a", glow: 1 })           // a window lit from within
b.at(2.5)                                                      // from here on: built as the ride arrives
b.box(2, 2, 2, { at: [9, 0, -52], color: "#8a6f4e", is: "planks" })

export const BUILT = b.geometry()                              // all of it, one draw call
export const SCATTER = [{ geometry: pine, spots: pines }]      // four hundred pines, one draw call
export const AIR = [{ kind: "leaves" }]                        // leaves coming down
export const SETTING = { sun: 1.4, ambient: 0.7, clouds: { cover: 0.5, tall: 0.5 } }
```

The builder makes boxes, cylinders, cones, balls, turned profiles, extruded outlines, tubes along
curves, skins through rows of points, slabs, swept roofs, walls with openings and engraved words,
and takes any three.js geometry. A world can add terrain (height and colour as two functions),
water, lamps, panels, a mirror, glass, plants that sway, and air: dust, snow, rain, leaves,
fireflies, embers or bubbles. What code cannot make comes from files: your own 3D model of a
product, a photograph on a wall, your logo on a sign, placed in metres like everything else.

## Try asking

> Build a 3D walkthrough site for my pottery studio. Here is our current site and some photos.

> Turn my CV into a portfolio I can walk through: a valley, one stop for each job.

> Make my cafe's site a walk from the street, through the door, to the counter.

> We sell one chair in six woods and nine fabrics. Let people build theirs on the page.

> Our product is an electric ferry. Make a landing page that rides its route along the coast.

> Here is our brand guide and the 3D model of our speaker. Make its launch page: it comes apart,
> then goes back together.

> I have pictured this for years: the site is a book on my bench that opens as you scroll.
> My storyboard is attached.

> Here is the print artwork for our three drinks. Make the launch page: the can turning, a
> flavour for each section.

> Our visualiser sent a ten-second fly-through of the building. Make it the site: you scroll,
> and you walk through it.

> I scanned our shop on my phone. Let visitors walk in from the door to the counter.

> The 3D scene on my site makes laptops hot. Find out why and fix it.

The agent takes it from there, starting with the interview.

## What it does

1. **Interviews you.** It asks for what already exists (a website, a CV or LinkedIn export,
   product details, print artwork, footage, photographs or a scan of a place), reads it, asks
   only what that leaves open, and writes a brief. What you can hand over decides the kind: an
   idea makes a world, print artwork a product, footage a film, a scan a place. It asks what
   must never appear on the site, and guards that with a test.
2. **Builds on what you already have.** Your own idea of the world leads: the options it shows
   are variations of it, and what is hard to build is said, not swapped out. Brand colours stay
   exact (only a button that would not read is adjusted), fonts are served from the site, your
   logo is used unchanged, your label goes on the product as it went to the printer, and your
   photographs and 3D models are made small without changing how they look, then placed in the
   world. It checks each before using it: whether a label is the shape its pack needs, whether
   a video has black bars, how heavy a scan is and which way is up.
3. **Scaffolds a site that already runs**, from the example nearest in kind.
4. **Proposes worlds and palettes as real options on the page**, designed from your brief, and
   recommends one of each. You judge them by scrolling them, not by reading about them.
5. **Builds the world and the pages.** One world, and a ride through it for each page. The words
   have a typeface and a place on the picture of their own.
6. **Audits every frame**, at several window sizes and on a phone, and drives the motion by hand.
7. **Measures and tunes it** on a weak graphics card and a slowed processor.

The skill carries no look of its own. The world, its palette, its light, its shading and its type
are designed for your site.

## Built to run on ordinary machines

It grew out of a site whose first bug report was "my GPU fans start spinning whenever the site
is open". Everything that fixed that is in the engine every new site starts with:

- **It draws only when a picture is due**: sixty a second on the move, thirty once left alone,
  held still in a window left out of focus, none in a hidden tab. Never the display's 144 or
  240.
- **It fits the machine.** A machine that cannot keep up is given a lighter picture first, then
  fewer pixels, and both come back when it can. A display held to thirty a second (a phone
  saving battery) is not mistaken for a slow machine.
- **Nothing freezes on the first scroll.** Shaders are compiled under the loader.
- **The world is cheap by construction.** Everything built is one draw call, anything repeated
  is instanced, what drifts in the air is moved on the GPU, and shadows are kept while nothing
  moves.
- **It is a real website.** The copy is HTML, so search engines, AI assistants and screen
  readers read the same page the visitor rides through. Text and links are visible from first
  paint. Reduced motion holds a still view in each section and cuts when the reader enters the next.
  An address that is not there gets a page of the site's own.
- **Where there is no WebGL, there is still a site.** A product is drawn turning on a flat
  canvas, a film is the same frames on every machine, and a world gives way to a still picture of
  itself behind the same words, as it does when a graphics card gives up half way.
- **Its tests guard the ride**: every journey well formed, the view held still at every stop,
  the camera above the ground and clear of everything built on every rail, every theme
  readable, every word shown while its view holds, and the pacing rules.

**Slow or hot?** Your agent can find out why, and fix it. The skill gives it scripts that measure
how smoothly the site scrolls, how hard the graphics card works, what each part of the world
costs and what a first visit downloads, and the fixes to go with them: models and photographs
made many times smaller without changing how they look, repeated things drawn together, and a
lighter picture for weaker machines. Each fix is checked against the picture before it, so the
site looks the same, only lighter.

## Install

With the [skills installer](https://github.com/vercel-labs/skills), for Claude Code, Codex,
Grok Build (formerly Cursor), OpenCode and the other agents it supports:

```bash
npx skills add haseeb090/3d-world-building                         # asks which agents
npx skills add haseeb090/3d-world-building -a claude-code -a codex -g  # or say so
```

From npm, which runs that same installer and passes your flags on:

```bash
npx 3d-world-building install                                         # asks which agents
npx 3d-world-building install -a claude-code -a codex -g              # or say so
```

As a Claude Code plugin:

```
/plugin marketplace add haseeb090/3d-world-building
/plugin install 3d-world-building@3d-world-building
```

Or by hand: copy `skills/3d-world-building` into your agent's skills folder
(`~/.claude/skills/` for Claude Code).

## Works well with

The skill owns the world, the rides and the engine. The page over the world (type, panels,
buttons, forms) is ordinary web design, and a design skill does that part well. If you have
[impeccable](https://github.com/pbakaus/impeccable) installed, the skill uses it for that layer,
under one rule: every colour still comes from the site's theme. Nothing requires it.

```bash
npx skills add pbakaus/impeccable
```

## Start a site without an agent

```bash
npx 3d-world-building new my-site --world reef               # npx 3d-world-building worlds lists all of them
npx 3d-world-building new my-site --kind product --form can --label my-label.png
                                                              # or the first example of a kind, with your artwork on it
cd my-site
npm install
npm run dev                                                   # http://localhost:3000
npm test
npx 3d-world-building add . moving                            # one more kind of experience, later (kits lists them)
```

What comes out is a complete Next.js app (App Router, JavaScript, React Three Fiber, three.js):
the chosen example, a home page of four beats, a second page that the scene cuts to without
reloading, a loader, a phone layout and a layout for a page without 3D. While you try out palettes, a bar
at the foot of the page switches between them.
A site carries only the kinds it uses: a world site has no product code in it, and a film site
downloads no three.js.

## What is in the skill

```
skills/3d-world-building/
  SKILL.md                 where an agent starts: the order of work and the rules
  references/              interview, the owner's own material, world ideas, world design,
                           materials and light, products, films, places, moving parts, effects, photographs in
                           depth, particle clouds, material tools,
                           architecture, copy motion, performance, measuring, devices,
                           review and shipping
  scripts/new-site.cjs     the scaffolder
  scripts/                 capture, check and measure tools; and the ones that make an
                           owner's material ready: label-check, cutout, sprites, profile,
                           finish, film-frames, bake-ride, place-check, depth-map,
                           depth-layers
  starter/                 the app a new site begins as: the engine, the builder,
                           materials, light, terrain, plants, air, water, the theme
  kits/                    what a site takes on for one more kind of experience:
                           product, film, place, moving, effects, depth, particles,
                           devices; and a kit written for one site, added from its folder
  worlds/                  the examples and their index
  agents/openai.yaml       how Codex shows the skill
```

## Requirements

- Node 20.9 or later.
- WebGL 2 for the 3D scene. The HTML pages also work with JavaScript or WebGL disabled.
- For the capture and measuring scripts: Chrome, and `playwright-core` installed in the site
  (`npm i --prefix .journey-check/tools playwright-core@1.65.2`). They drive the Chrome already on the
  machine, headless, download nothing, and send nothing anywhere.
- For a film made from a video: `ffmpeg` on the path. Frames from a render or a folder of stills
  need nothing more.

## Status

Version 2.0.2. It fetches each tool at one version, the one it was tried with. Like 2.0.1, which gave three
pages the title they lacked, it draws nothing differently, so what was looked at for 2.0.0 stands. What
was checked, and what was not:

- **All thirty-seven examples** were scaffolded, tested and built for production on Windows 11 with
  Node 22.17, and served as static files, as the live gallery is.
- **Every stop of every page was looked at**, in Chrome on a graphics card, at 1600 by 900, on a very wide
  screen (2560 by 1080), on a small laptop (1366 by 650), on a tablet held upright (820 by 1180) and
  sideways (1180 by 820, and squarer still at 1040 by 820), on a phone with its browser's bars showing
  (390 by 664) and on one held sideways (750 by 342). So was the way from each stop to the next, at
  1280 by 720 and on that phone.
- **Every site was ridden from end to end**, to its second page and back, with the graphics card taken
  away from it once on the way: no errors, and every scene came back. Every chapter's link was clicked, and
  opened by itself, on a desktop and on a phone.
- **With reduced motion** nothing moves on any of the thirty-seven once a stop has been cut to. **Without 3D**
  every page was looked at on a laptop and on a phone.
- **In Firefox and WebKit** every chapter's link on all thirty-seven was clicked, opened by itself and kept
  while a phone was turned on its side. Firefox drew every one of them in 3D, and the first screen of each
  was looked at in it; five were looked at further (`can`, `watch`, `film`, `cafe` and `courtyard`). WebKit
  on Windows has no WebGL 2, so all but the film showed their pages without 3D in it. That is not Safari.
- **No real phone has run it yet.** A phone-sized window is not a phone. `?devicecheck` is there so
  yours can: the page rides itself and shows a line to send back (`references/devices.md`).
- **How fast it runs was not measured for 2.0.** The machine was in other use while this was made. The
  pacing rules, the lighter picture and the tests that hold them are the same engine's; the pictures
  ask more of a card than they did in 1.1. `measuring.md` in the skill has the scripts, and your agent
  can run them on your site.
- **On Linux** all thirty-seven were set up from the packed npm package, tested and built on Ubuntu with
  Node 20.9, and GitHub tests and builds them again on Ubuntu with Node 22 to make the live gallery.
- **From the npm registry** 2.0.1 was installed the way a stranger would. All thirty-seven were tested and
  built from it on Ubuntu with Node 22, and seven on Windows 11, one of them with a label of its own.
  What it puts in an agent, and what the Claude Code plugin brings, are the same files. Nothing has
  been run on macOS.
- **The owner's material.** The kits were tried by three agents, each given only the skill and a
  made-up client's files (three drinks labels and a packshot, a ten-second clip, a phone scan of
  a shop), and their sites were marked against a written rubric. Those files were made by code.
  No printer's real label file, no real footage and no scan from a real phone has been through
  the kits yet. The courtyard's scan is computed too, and says so on its page.
- **Not built:** a kit for forms, scans in SPZ v4, people and animals, sound.

## Made by

<p align="center">
  <a href="https://www.haseebkhizar.com"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/brand/haseeb-khizar.png" alt="Made by Haseeb Khizar, Software Architect and AI Consultant" width="49%"></a>
  <a href="https://hirubix.com"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/brand/rubix-labs.png" alt="Sponsored by Rubix Labs" width="49%"></a>
</p>

3D World Building is made by [Haseeb Khizar](https://www.haseebkhizar.com), and grew out of
building [haseebkhizar.com](https://www.haseebkhizar.com) and [hirubix.com](https://hirubix.com).
It is sponsored by [Rubix Labs](https://hirubix.com).

## Licence

MIT, by Haseeb Khizar. See `LICENSE`.
