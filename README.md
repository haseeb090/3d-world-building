<p align="center">
  <img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/banner.jpg" alt="3D World Building: one continuous world running from a dawn valley past a temple, a cafe, a harbour and a night street up into orbit, with a camera's path threaded through it" width="100%">
</p>

<p align="center">
  <b>Websites your visitors travel through.</b><br>
  An agent skill that interviews you and builds a site where scrolling is travelling:<br>
  through a world made in code, round a product built from its own label, along a film, into a real place.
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
  <img alt="Examples: 22" src="https://img.shields.io/badge/examples-22-2F6F8F">
</p>

```bash
npx skills add haseeb090/3d-world-building       # or from npm: npx 3d-world-building install
```

<p align="center"><b><a href="https://haseeb090.github.io/3d-world-building/">Explore the live examples</a></b> · <b><a href="https://haseeb090.github.io/3d-world-building/playground/">Try your own label in the playground</a></b></p>

<sub>The banner is an illustration of the idea. Every other picture on this page is a real frame
from a site the skill made, captured in Chrome from the examples as they ship.</sub>

## A real ride

<p align="center">
  <img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride.gif" alt="Scrolling through four example worlds: down to a harbour, up a temple path under falling leaves, along a street at night in the rain, past a space station over a planet" width="100%">
</p>

Four example worlds, each straight out of the scaffolder and scrolled in a real
browser. The copy is ordinary HTML riding over one 3D scene that keeps running from page to page:
the scroll position is the ride's clock.

## Four kinds of site

A site is one of four kinds, and a page of one kind can sit beside a page of another. The agent
asks which first, from what you can hand over.

<table>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-valley.jpg" alt="A river valley in morning light: pine woods on the slopes, a cabin by the water, a small jetty"><br><b>A world</b> · built in code<br><sub>A place the visitor travels through: a valley, a cafe, a factory line, orbit. Made from your idea and your facts. There is nothing to supply but those.</sub><br><sub><code>new my-site --world valley</code></sub></td>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-can.jpg" alt="A cold yellow can of lemon and lime sparkling water seen from above on a white plate, beaded with drops, its tab pressed flat and its mouth open with bubbles rising, the blackcurrant and mint cans standing behind it on a pale sweep with water light across it"><br><b>A product</b> · on a stage<br><sub>The thing itself, built from its pack's measurements with your flat print artwork laid on it, so the lettering is yours, on a set lit like a product shoot. It turns, changes flavour, opens, peels its label and comes apart. No 3D model is needed.</sub><br><sub><code>new my-site --kind product --form can --label art.png</code></sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-film.jpg" alt="Paper hills in layers under a rising sun, a small white house among dark pines, drawn in flat colours"><br><b>A film</b> · played by the scroll<br><sub>Frames from your video, a render, or a ride of this skill baked to stills, drawn on a flat canvas: for whatever must look like a photograph. A page of films downloads no three.js, so a weak phone shows the same picture as a fast laptop.</sub><br><sub><code>new my-site --kind film</code></sub></td>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-courtyard.jpg" alt="A red maple over gravel in a walled courtyard, a stone lantern and a bench, drawn as soft points of colour"><br><b>A place</b> · captured as it stands<br><sub>A room or a garden scanned on a phone as a gaussian splat, set down in the world and ridden on the same rails as anything built, with built things beside it.</sub><br><sub><code>new my-site --kind place</code></sub></td>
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
your photograph in turn (the `particles` kit). The `vista` and `swarm` examples below show each.

## A scene that answers the hand

The scroll moves the visitor through the site. The pointer, and a finger on a phone, get an
answer of their own: small, soon over, and belonging to the thing that gives it. Each is one
line in the world file or one component on the page.

<p align="center">
  <img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/hand.jpg" alt="Four answers to the pointer: a lens open on a phone showing what is behind its screen, a pencil drawing showing through a painting, motes scattering from a click beside a network hub, and a phone turning over to its back" width="100%">
</p>

| The visitor | What answers |
| --- | --- |
| moves the pointer through the air | dust, rain, bubbles and whatever drifts round a product part round it, or turn about it in a whirl |
| clicks or taps | the air scatters from the spot and drifts back; a product rocks on its foot and settles |
| rests the pointer on a product | it leans toward the hand |
| rests it on a picture or a product that has a second picture | a lens opens on what is underneath: the pencil drawing under the paint, what is behind a screen |
| scrolls to a product's other face | it turns right over |
| comes to a block of words | it opens through a shape: an iris, a curtain, a wipe, blinds |
| moves over a card | it leans, as a card held in the hand would |
| watches a part arrive | it lands a little past its place and settles, on a spring |

Nothing a visitor needs is found only by pointing: whatever a lens shows is also said in the
words. A phone is given the tap, a keyboard is given neither, and a visitor who has asked for
less motion is given none of it. The gallery, the carton and the phone app among the examples
below each use some of these.

## Twenty-two examples to start from

Every site starts from the example nearest its subject, already riding in the first minute. Then
the agent designs the site's own world, palette and light from its brief. The examples are
placeholders that prove the machinery: seventeen worlds (one of them made of photographs, one
a single cloud of points), three products, a film and a captured place. Between them they show how to build landscapes, interiors, mechanisms, abstract spaces,
packaging and devices.

<table>
  <tr>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-glasshouse.jpg" alt="Arched ironwork and planting beds inside a botanical glasshouse"><br><b><a href="https://haseeb090.github.io/3d-world-building/glasshouse/">Glasshouse</a></b> · botanical architecture<br><sub>Repeated iron bays frame a lily pond, a propagation bench and a palm canopy.</sub><br><sub><i>Suits a garden, a botanical collection or a museum.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-railway.jpg" alt="A red alpine train on a stone viaduct above a wooded gorge"><br><b><a href="https://haseeb090.github.io/3d-world-building/railway/">Alpine Railway</a></b> · mountain transport<br><sub>Follow a red passenger train from the open arches above a mountain river to the station platform.</sub><br><sub><i>Suits a railway, a walking holiday or a transport museum.</i></sub></td>
    <td width="33%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-cinema.jpg" alt="Velvet seats, a gilded proscenium and the screen of an Art Deco cinema"><br><b><a href="https://haseeb090.github.io/3d-world-building/cinema/">Picture Palace</a></b> · Art Deco cinema<br><sub>Step beneath the marquee into ruby velvet seats, jade plasterwork and opal lamps, with a moonlit skyline on the screen.</sub><br><sub><i>Suits an independent cinema, a film festival or a performing arts venue.</i></sub></td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-valley.jpg" alt="A river valley in morning light: pine woods on the slopes, a cabin by the water, a small jetty"><br><b><code>valley</code></b> · open country<br><sub>Terrain from two small functions, hundreds of instanced trees and rocks, a river, grass and flowers along the path, seed in the morning air.</sub><br><sub><i>Suits a retreat, an outdoor brand, a personal site about a slower life.</i></sub></td>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-temple.jpg" alt="A temple approach: stone lanterns along a paved path to a hall, maples and a red bridge"><br><b><code>temple</code></b> · buildings and gardens<br><sub>Swept roofs, turned shapes, one stone lantern set down eighteen times, leaves coming down over the path.</sub><br><sub><i>Suits heritage, craft, hospitality, a practice built on care.</i></sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-cafe.jpg" alt="A coffee shop counter: an espresso machine, shelves of jars and pendant lamps"><br><b><code>cafe</code></b> · an interior<br><sub>Walls with openings, lamps of the room's own, light through the windows, dust turning in it.</sub><br><sub><i>Suits food and drink, a shop, a neighbourhood business.</i></sub></td>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-harbour.jpg" alt="A harbour town on a green hill above a quay with cranes, boats and a curved breakwater"><br><b><code>harbour</code></b> · land meeting water<br><sub>One terrain from hills to sea bed, a moving sea, a working quay with its lamps, ropes and fish boxes, jetties, boats, a striped lighthouse. Flat illustrated light.</sub><br><sub><i>Suits trade and logistics, travel, a business on the coast.</i></sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-reef.jpg" alt="A sunken wooden ship on pale sand in blue water, its ribs bare and its mast still standing"><br><b><code>reef</code></b> · under water<br><sub>A reef by a drop-off, eight hundred instanced corals, kelp and rocks, a hull from one function, a lit bell, bubbles in blue water.</sub><br><sub><i>Suits an ocean cause, a dive school, a marine research group.</i></sub></td>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-street.jpg" alt="A street at night: lit shop windows, signs and strings of lights over a wet road"><br><b><code>street</code></b> · a place at night<br><sub>Dressed shop windows lit from within, glowing signs and lamp heads, a town of roofs and lit windows behind, real lamps on the road, rain.</sub><br><sub><i>Suits nightlife, music, restaurants, a city's businesses.</i></sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-factory.jpg" alt="Two orange robot arms welding in a fenced cell on a factory floor, racking with cartons behind"><br><b><code>factory</code></b> · a place of work<br><sub>Trusses and skylights the sun comes through, presses and robots built in code, hundreds of instanced parts and cartons, warm dust in the air.</sub><br><sub><i>Suits manufacturing, logistics, hardware, software for operations.</i></sub></td>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-desk.jpg" alt="A walnut desk at evening under a brass lamp: a laptop, an open notebook, pencils and a mug by a window"><br><b><code>desk</code></b> · a small world<br><sub>A desk at ten times life under one real lamp, instanced keys and books, a page written as you arrive, dust in the lamplight.</sub><br><sub><i>Suits a personal site, a writer, a designer, a consultant.</i></sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-orbit.jpg" alt="A space station's solar panels and hull over the curve of a planet against a black sky"><br><b><code>orbit</code></b> · no ground at all<br><sub>A station from three.js's own shapes, a planet painted point by point with coasts, cloud and an edge of air, one hard sun.</sub><br><sub><i>Suits space, satellites, deep technology, research.</i></sub></td>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-network.jpg" alt="Glowing network hubs in green-black haze, a coral route running through a cage of struts"><br><b><code>network</code></b> · a structure in open space<br><sub>A network in deep haze: hubs built in code, hundreds of instanced devices, one message's route lit piece by piece as you scroll.</sub><br><sub><i>Suits AI, data, infrastructure, developer tools.</i></sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-watch.jpg" alt="A pocket watch on a green bench, its dial, plates and wheels lifted apart in layers above the case"><br><b><code>watch</code></b> · a small thing that moves<br><sub>A pocket watch at forty times life: the lid opens on its hinge, and crystal, hands, dial and wheels lift apart with the scroll, each wheel turning at the speed its teeth give it.</sub><br><sub><i>Suits a maker, an engineer, a product with a mechanism inside.</i></sub></td>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-gallery.jpg" alt="A white gallery under a skylight: a blue ring on a plinth, framed works on the walls, a doorway beyond"><br><b><code>gallery</code></b> · pictures in the scene<br><sub>Framed works on white walls under a long skylight: the page's own pictures drawn in the scene, a lens that pulls focus, a change of page through a door.</sub><br><sub><i>Suits a gallery, a museum, a portfolio of pictures.</i></sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-can.jpg" alt="A cold yellow can of lemon and lime sparkling water seen from above on a white plate, beaded with drops, its tab pressed flat and its mouth open with bubbles rising, the blackcurrant and mint cans standing behind it on a pale sweep with water light across it"><br><b><code>can</code></b> · a product<br><sub>Sollund, a made-up sparkling water: a cold can on a painted sweep with water light playing over it, the other two flavours standing behind and changing places with it, buttons that pick a flavour and turn the whole set its colour, the can opened and fizzing. On the second page the label peeled flat and the lid lifted.</sub><br><sub><i>Suits a drink, a food, anything sold in a printed pack.</i></sub></td>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-carton.jpg" alt="A dark green carton of jasmine tea on a round riser in a pale green studio, its top open on its flaps with the inner bag showing, jasmine flowers and tea leaves rising out of it, a cup of green tea steaming beside it"><br><b><code>carton</code></b> · a product in a box<br><sub>Wrenfold, a made-up tea: a real folding carton in foil and varnish, its tuck and dust flaps opened, the inner bag drawn up and blossom rising out of it, a cup steaming beside it, three blends to pick between. On the second page the sheet unfolds flat with every face named.</sub><br><sub><i>Suits a tea, a cosmetic, a game, anything sold in a printed box.</i></sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-device.jpg" alt="A phone on a round riser in a night-blue studio, a tide chart on its screen, the suns, clouds, waves and drops of the app floating out of focus behind it"><br><b><code>device</code></b> · a product on a screen<br><sub>Neap, a made-up tide app: a phone in a night studio, three screens to pick between with the set's colour following, a notice lifting off the glass as the phone comes apart, the same app on a laptop and a tablet beside it.</sub><br><sub><i>Suits an app, a tool, anything that lives on a screen.</i></sub></td>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-film.jpg" alt="Paper hills in layers under a rising sun, a small white house among dark pines, drawn in flat colours"><br><b><code>film</code></b> · a film<br><sub>Frames played by the scroll on a flat canvas, with no 3D at all: a paper theatre drawn as SVG when the site is made. Each section rests on one frame.</sub><br><sub><i>Suits footage, a render, or a ride recorded from a 3D site.</i></sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-courtyard.jpg" alt="A red maple over gravel in a walled courtyard, a stone lantern and a bench, drawn as soft points of colour"><br><b><code>courtyard</code></b> · a captured place<br><sub>A garden as a gaussian-splat scan, ridden like a world, with the lane and the gate built in code round it. The scan here is a stand-in computed when the site is made.</sub><br><sub><i>Suits a garden, a venue, a shop or a room a visitor would want to stand in.</i></sub></td>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-vista.jpg" alt="A mountain lake at first light, peaks lit gold and mirrored in still water under mist, a larch and lichened rocks close in front"><br><b><code>vista</code></b> · photographs in depth<br><sub>Four photographs, each stood up in 3D from its own depth map: the near rocks slide across the far peaks as you scroll, the focus is pulled from the shore to the mountains, and each photograph dissolves into the next as the camera pushes in. On the second page the lake comes apart into the sheets it was cut into. The photographs are generated stand-ins.</sub><br><sub><i>Suits a lodge, a vineyard, a walk, a photographer: anyone with a view to sell.</i></sub></td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/world-swarm.jpg" alt="A spiral galaxy of small lit beads, gold at its heart and blue at the ends of its arms, on black"><br><b><code>swarm</code></b> · one thing changing<br><sub>Forty-eight thousand lit beads in the dark that are a word, then a galaxy, a double helix, a photograph made of its own dust and a globe, each change crossing the cloud as a wave, worked out on the graphics card. On the second page it is blown apart and gathered again.</sub><br><sub><i>Suits a launch, a brand, a studio, research: one idea becoming another.</i></sub></td>
    <td width="50%" valign="top"></td>
  </tr>
</table>

### Every ride, beat by beat

Each home page is four beats: an opening, two stops that each show something the builder can do,
and an ending that stands for the visitor's next step.

<details><summary><b>glasshouse</b> · from the iron entrance to the palm canopy</summary><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-glasshouse.jpg" alt="The entrance, lily pond, propagation bench and canopy" width="100%"></details>
<details><summary><b>railway</b> · across the gorge</summary><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-railway.jpg" alt="Four stops along the railway, from the viaduct to the carriage and platform" width="100%"></details>
<details><summary><b>cinema</b> · an evening at the picture palace</summary><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-cinema.jpg" alt="Four views of the picture palace, including its marquee, auditorium and screen" width="100%"></details>

<details><summary><b>valley</b>: down the river to a cabin</summary><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-valley.jpg" alt="The valley ride in four frames: from the air, the river, a bridge built as you arrive, the cabin" width="100%"></details>
<details><summary><b>temple</b>: through the gate to the hall</summary><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-temple.jpg" alt="The temple ride in four frames: the gate, the lantern path, the bridge, the hall" width="100%"></details>
<details><summary><b>cafe</b>: from the door to the counter</summary><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-cafe.jpg" alt="The cafe ride in four frames: the room from the door, the counter, the window seats, the shelves" width="100%"></details>
<details><summary><b>harbour</b>: from the hill to the lighthouse</summary><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-harbour.jpg" alt="The harbour ride in four frames: the town from the hill, the quay, the moorings, the lighthouse" width="100%"></details>
<details><summary><b>reef</b>: down onto the reef, past the wreck, to a diving bell</summary><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-reef.jpg" alt="The reef ride in four frames: the reef garden from above, corals close to, the wreck, the lit diving bell" width="100%"></details>
<details><summary><b>street</b>: down the street at night to a lit doorway</summary><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-street.jpg" alt="The street ride in four frames: the street from above, lit shopfronts, lamps on the road, the doorway" width="100%"></details>
<details><summary><b>factory</b>: from the roof, along the line, to the loading dock</summary><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-factory.jpg" alt="The factory ride in four frames: the hall from the roof walkway, the line, the weld cell, the loading dock" width="100%"></details>
<details><summary><b>desk</b>: from the lamp, across the desk, to a notebook</summary><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-desk.jpg" alt="The desk ride in four frames: the whole desk under the lamp, the books and the plant, the laptop, the open notebook" width="100%"></details>
<details><summary><b>orbit</b>: in to a station and round to the dock</summary><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-orbit.jpg" alt="The orbit ride in four frames: the station over the planet, the ring, the solar panels, the docking capsule" width="100%"></details>
<details><summary><b>network</b>: one message, from a device to its answer</summary><br><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/ride-network.jpg" alt="The network ride in four frames: the whole network, the first hop, the hubs, the answering node" width="100%"></details>

## One world, any look

The world owns its things and their paints. The theme owns the light, the sky, how things are
shaded (matte, faceted or flat illustrated) and the page's colours. Here is the same temple under
four of the starter's placeholder themes:

<table>
  <tr>
    <td width="50%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/look-cedar.jpg" alt="The temple path in late afternoon light, shaded in facets"><br><sub><code>cedar</code>: late afternoon, faceted</sub></td>
    <td width="50%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/look-tide.jpg" alt="The temple path in bright, flat illustrated light"><br><sub><code>tide</code>: bright, flat illustrated light</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/look-lamplight.jpg" alt="The temple path under a lilac evening sky"><br><sub><code>lamplight</code>: a lilac evening</sub></td>
    <td width="50%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/look-walnut.jpg" alt="The temple path at night with its lanterns lit"><br><sub><code>walnut</code>: night, the lanterns lit</sub></td>
  </tr>
</table>

A real site's palettes are designed from its brief, never taken from these. The agent offers two
to four as live options on the page, with a picker to compare them while you scroll, and
recommends one.

## On a phone

<table>
  <tr>
    <td width="25%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/phone-desk.jpg" alt="The desk world on a phone: the desk above, the copy on a sheet below"></td>
    <td width="25%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/phone-reef.jpg" alt="The reef world on a phone"></td>
    <td width="25%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/phone-street.jpg" alt="The street world on a phone"></td>
    <td width="25%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/phone-network.jpg" alt="The network world on a phone"></td>
  </tr>
</table>

On a phone the copy docks as a sheet over the lower half and the world fills the top. A page can
give the phone a camera rail of its own, so the subject sits where it is seen. Phones that cannot
keep up get a lighter picture first, then fewer pixels.

<details><summary>Glasshouse, Railway and Cinema on a phone</summary>
<table><tr>
  <td width="33%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/phone-glasshouse.jpg" alt="Lily pond and planting beds above the glasshouse reading panel"></td>
  <td width="33%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/phone-railway.jpg" alt="The alpine railway framed for a portrait screen"></td>
  <td width="33%"><img src="https://raw.githubusercontent.com/haseeb090/3d-world-building/main/docs/phone-cinema.jpg" alt="The picture palace framed for a portrait screen"></td>
</tr></table>
</details>

## Worlds it can build

The examples are points in a wider catalogue. `references/world-ideas.md` in the skill has many
more, by kind: who each suits, what it is made of, how the ride goes, and which example to start
from. It lists products, films and places the same way.

| Kind | Ideas | Start from |
|---|---|---|
| Open country | a valley walk, a mountain ascent, an alpine railway, a coastline, a vineyard through a day, a desert road, a forest floor, terraces | `valley`, `railway` |
| Water | a river from source to sea, a harbour, a lake house, under the sea | `harbour`, `reef` |
| Gardens and sacred places | a temple approach, a cloister, a walled garden through the seasons, a glasshouse, a ruin | `temple`, `glasshouse` |
| Streets and towns | a market street, a hill town, a city at night, a station, a festival ground | `street` |
| Interiors | a coffee shop, a workshop, a gallery, a library, a home room by room, a restaurant, a shop, a cinema | `cafe`, `cinema`, `gallery` |
| Places of work | a factory line, a laboratory, a construction site, a control room, a warehouse, a data centre | `factory` |
| Small worlds | a model on a table, a desk, a map table, inside a watch or an engine, a terrarium | `desk`, `watch` |
| No ground at all | orbit, islands in the air, a cloud of things, a network made visible | `orbit`, `network` |
| Journeys through time | a day, a year, a building going up, before and after, the life of a product | any: the light and the build carry it |

## What a world is made of

A world is one plain JavaScript file. Everything fixed is built in code and merged into a single
draw call; anything repeated is instanced; what drifts in the air moves on the GPU.

```js
const b = createBuilder()
b.box(6, 3.2, 8, { at: [0, 0, -40], color: "#e9e2d0" })                       // a hall
b.roof(7.5, 9.5, 2.4, { at: [0, 3.2, -40], color: "#3d4a52" })                // a roof that sweeps up at the eaves
b.lathe([[0.4, 0], [0.25, 0.3], [0.3, 1.5], [0, 1.8]], { at: [3, 0, -28] })  // a lantern, turned
b.tube([[-4, 1, -20], [0, 1.2, -24], [4, 1, -28]], 0.05, { color: "#b03a2e" }) // a rail along a curve
b.box(1.2, 1.4, 0.1, { at: [0, 1, -36], color: "#ffd58a", glow: 1 })          // a window lit from within
b.at(2.5)                                                                     // from here on: built as the ride arrives
b.box(2, 2, 2, { at: [9, 0, -52], color: "#8a6f4e" })

export const BUILT = b.geometry()                              // all of it, one draw call
export const SCATTER = [{ geometry: pine, spots: pines }]      // four hundred pines, one draw call
export const AIR = [{ kind: "leaves" }]                        // leaves coming down, moved on the GPU
```

The builder makes boxes, cylinders, cones, balls, turned profiles, extruded outlines, tubes along
curves, slabs, swept roofs and walls with openings, and takes any three.js geometry. A world can
add terrain (height and colour as two functions), water that moves in the light, real lamps, and
air: dust, snow, rain, leaves, fireflies, embers or bubbles. What code cannot make comes from
files: your own 3D model of a product, a photograph on a wall, your logo on a sign, placed in
metres like everything else (`ASSETS`).

## Try asking

> Build a 3D walkthrough site for my pottery studio. Here is our current site and some photos.

> Turn my CV into a portfolio I can walk through: a valley, one stop for each job.

> Make my cafe's site a walk from the street, through the door, to the counter.

> Our product is an electric ferry. Make a landing page that rides its route along the coast.

> Here is our brand guide and the 3D model of our speaker. Make its launch page.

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
5. **Builds the world and the pages.** One world, and a ride through it for each page. The copy
   gets entrances of its own, drawn in the world's own hand.
6. **Audits every frame**, at several window sizes and on a phone, and drives the motion by hand.
7. **Measures and tunes it** on a weak graphics card and a slowed processor.

The skill carries no look of its own. The world, its palette, its light, its shading and how its
notes are drawn are designed for your site.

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
- **Where there is no WebGL, there is still a site.** A product is drawn turning on a flat
  canvas, a film is the same frames on every machine, and a world gives way to the plain page,
  as it does when a graphics card gives up half way.
- **Its tests guard the ride**: every journey well formed, the view held still at every stop,
  the camera above the ground and clear of everything built on every rail, every theme
  readable, and the pacing rules.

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
npx 3d-world-building new my-site --world reef               # npx 3d-world-building worlds lists the examples, by kind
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
reloading, a loader, a phone layout, and a bar for comparing palettes. A site carries only the
kinds it uses: a world site has no product code in it, and a film site downloads no three.js.

## What is in the skill

```
skills/3d-world-building/
  SKILL.md                 where an agent starts: the order of work and the rules
  references/              interview, the owner's own material, world ideas, world design,
                           products, films, places, moving parts, effects, photographs in
                           depth, particle clouds, material tools,
                           architecture, copy motion, performance, measuring, devices,
                           review and shipping
  scripts/new-site.cjs     the scaffolder
  scripts/                 capture, check and measure tools; and the ones that make an
                           owner's material ready: label-check, cutout, sprites, profile,
                           finish, film-frames, bake-ride, place-check, depth-map,
                           depth-layers
  starter/                 the app a new site begins as: the engine, the builder,
                           terrain, scatter, air, water, shading, the theme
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
  (`npm i --prefix .journey-check/tools playwright-core`). They drive the Chrome already on the
  machine, headless, download nothing, and send nothing anywhere.
- For a film made from a video: `ffmpeg` on the path. Frames from a render or a folder of stills
  need nothing more.

## Status

Version 1.1.0. What was checked, and what was not:

- **The two examples new in 1.1.0** (`vista` and `swarm`, with the depth and particles kits)
  were scaffolded, tested and built on Windows 11 with Node 22.17, and every beat of both pages
  pictured in headless Chrome at desktop and phone sizes, drawn on the processor. On Linux
  (Ubuntu, under WSL) both were tested and built on Node 22.17 and on Node 20.9, served by Node
  there and scrolled through in headless Chrome with no errors. They have not been run on macOS,
  in other browsers, or measured on a graphics card. The depth maps were made on the processor
  by `depth-map.cjs` with the small Depth Anything V2 model.
- **All twenty-two, as published.** On Linux (Ubuntu, under WSL), 1.1.0 was installed from the npm
  registry, and every example was started from it, tested and built on Node 22.17, with no
  warnings. On Windows and on Linux, `npx skills add` put down the same files as the package.
- **The twenty examples before them** were scaffolded, tested and built for production on Windows 11 with
  Node 22.17, and each page opened in Chrome for a working scene and no errors. On Linux
  (Ubuntu, under WSL) the package was installed from its tarball, and every example was started
  with its own command, tested and built on Node 22.17, and four of them (valley, street, can,
  gallery) on Node 20.9. Nothing has been run on macOS.
- **Other browsers.** Five examples were run in Chrome, Firefox and WebKit on Windows, at desktop
  size and two phone sizes: ninety page checks, none unexpected. Firefox drew the same scenes as
  Chrome. WebKit was held to the plain HTML page, because its build for Windows could not be kept
  off the graphics card, so WebKit's 3D is unchecked. That is not Safari, and a phone-sized
  window is not a phone.
- **No real phone has run it yet.** `?devicecheck` is there so yours can: the page rides itself
  and shows a line to send back (`references/devices.md`).
- **Every picture and check of the new kinds was drawn on the processor**, because the machine's
  graphics card was in use throughout. The checks ran in the lighter of the two pictures the
  engine has, which is what a machine with no graphics card is given; the product pictures on
  this page are the fuller one, held with `?render=full` and still drawn on the processor. They
  work; how fast they run on a graphics card was not measured for products, films, places or
  the effects. Drawn on the processor at 1600 by 900, the product pages made 9 to 21 pictures a
  second (the can's page the slowest: three cans stand on it), which is slow to look at and
  says little about a graphics card. What "Built to run on ordinary machines" describes was
  measured on a graphics card for the worlds, in 0.4. Four of those worlds have more in them
  now (the street has six times the triangles, still in one draw call) and were not measured
  again.
- **The owner's material.** The kits were tried by three agents, each given only the skill and a
  made-up client's files (three drinks labels and a packshot, a ten-second clip, a phone scan of
  a shop), and their sites were marked against a written rubric. Those files were made by code.
  No printer's real label file, no real footage and no scan from a real phone has been through
  the kits yet. The courtyard's scan is computed too, and says so on its page.
- **Not built:** pouring liquid (`references/products.md` says how to do one today), a kit for
  forms, scans in SPZ v4, flocks and shoals, people and animals, sound.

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
