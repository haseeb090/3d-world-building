# Checking, speed and going online

A build that passes says nothing about the picture. Scenes have built without an error and drawn nothing. Look.

## Look at every beat

Use whatever in this session can open a page and take a picture of it: a browser tool, or a test runner the project already has. If there is none, say so, and ask the owner to open the address and send what they see. Do not say that
something looks right unless a picture of it was looked at.

- The page is ready when the canvas has its `data-ready` attribute: wait for `.journey-stage[data-ready]`, then a second and a half for it to come up. On a machine without a graphics card, add `?render=lite` and wait longer.
- `?render=full` holds the full picture on a slow machine, `?render=lite` the light one. Look at both.
- **Every beat of every page**, at the middle of its rest: scroll to the section's middle and wait until the ride has arrived, which takes up to six seconds after a long turn: on `localhost`, until
  `window.journey.ride.t` is `window.journey.ride.target`, and half a second more. Then take the picture.
- **Sizes**: 1440 × 900 and 1024 × 768; 820 × 1180, a tablet held upright; 390 × 844 and 390 × 664, which is what a phone shows with its browser's bars up; 844 × 390 and
  667 × 375, a phone on its side.
- **After any change to the light, the world or the styles, all of them again.** What changed is rarely only what was changed.

Look at each picture for a full breath, and ask:

1. What is it of? Would a stranger say?
2. What is the first thing seen, and is it the right one?
3. Can the words be read at a glance, over the brightest part they cross? (4.5 to 1 for text and 3 to 1 for headings, measured below.)
4. Is anything cut by the edge, standing in the air, passing through something else, black that should not be, or the sky's colour where a surface is missing?
5. Does it look like a photograph of a place, or like a diagram of one? Then what is missing: light from one side, a near thing, an edge, a shadow under it?

Change the largest thing first, and take the picture again.

**What is that, there?** On `localhost`, `window.journey.at(700, 400)` tells what stands at that dot of the window, the nearest first: its name (what it is made of, for what the builder
made), its place in metres, and how far off it is. `behind: true` is a face seen from its back, which is not drawn. Ask it before guessing at a dark shape, a hole, or a thing in the way of the subject.

## Then let the page measure itself

An eye passes over a line that is a little too faint, or six dots too wide. Run this in the page, as the browser tool runs a script (in a browser's own console, with `await` before it), **at each of the sizes, on
each page**. It rides to the middle of every beat, takes the picture as it stands there with the shade behind the words, and holds each line of text against the brightest fiftieth part of what
lies behind it, or the darkest for dark words. It takes about three seconds a beat and changes nothing.

```js
(async () => {
  const { renderer, ride } = window.journey || {} // (there on localhost alone)
  const [across, down] = [document.documentElement.clientWidth, window.innerHeight]
  const least = Math.min(across, down) < 600 ? 16 : 14
  const wait = (ms) => new Promise((done) => setTimeout(done, ms))
  const paper = (width, height) => Object.assign(document.createElement("canvas"), { width, height }).getContext("2d", { willReadFrequently: true })
  const [pen, dot] = [paper(across, down), paper(1, 1)]
  const read = (color) => (dot.clearRect(0, 0, 1, 1), (dot.fillStyle = color), dot.fillRect(0, 0, 1, 1), dot.getImageData(0, 0, 1, 1).data)
  const light = (dots, at = 0) => [0.2126, 0.7152, 0.0722].reduce((sum, share, part) => sum + share * ((dots[at + part] / 255 + 0.055) / 1.055) ** 2.4, 0)
  const told = {}

  for (const beat of document.querySelectorAll(".journey-beat")) {
    window.scrollTo({ top: beat.offsetTop + beat.offsetHeight / 2 - down / 2, behavior: "instant" })
    for (let tries = 0; tries < 20 && (!ride || Math.abs(ride.t - ride.target) > 0.002); tries++) await wait(ride ? 200 : 100)
    await wait(1200)

    // The scene as it stands now, and over it every shade that the page lays between it and the words. (Those are CSS, and a canvas
    // can draw them only as a picture of a piece of HTML, which is written here and stays in the page.)
    if (renderer) (renderer.info.autoReset = false), renderer.info.reset(), (ride.fresh = true)
    await new Promise((drawn) => requestAnimationFrame(drawn))
    const stage = document.querySelector("canvas.journey-stage")
    pen.fillStyle = getComputedStyle(document.documentElement).backgroundColor
    pen.fillRect(0, 0, across, down)
    if (stage.clientWidth) pen.drawImage(stage, 0, 0, stage.clientWidth, stage.clientHeight)
    const cost = renderer && `${renderer.info.render.calls} calls, ${(renderer.info.render.triangles / 1e6).toFixed(2)} million triangles`
    if (renderer) renderer.info.autoReset = true
    const shades = [...document.body.querySelectorAll("*")].flatMap((one) => ["::before", "::after"].map((part) => {
      const [style, box] = [getComputedStyle(one, part), one.getBoundingClientRect()]
      if (!style.backgroundImage.includes("gradient") || !one.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return ""
      const [x, y] = style.position === "fixed" ? [0, 0] : [box.left, box.top]
      return `<div style="position: absolute; left: ${x + parseFloat(style.left)}px; top: ${y + parseFloat(style.top)}px; width: ${style.width}; height: ${style.height}; opacity: ${style.opacity}; background: ${style.backgroundImage}"></div>`
    }))
    const over = new Image()
    over.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${across}" height="${down}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">${shades.join("")}</div></foreignObject></svg>`)}`
    await over.decode()
    pen.drawImage(over, 0, 0)

    const faults = new Set()
    const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (words.nextNode()) {
      const text = words.currentNode
      const one = text.parentElement
      if (!text.data.trim() || !one.checkVisibility({ visibilityProperty: true })) continue
      let [shown, ground] = [1, null] // (a button has a ground of its own)
      for (let up = one; up; up = up.parentElement) {
        const { opacity, backgroundColor } = getComputedStyle(up)
        shown *= opacity
        if (ground === null && !["BODY", "HTML"].includes(up.tagName) && read(backgroundColor)[3] > 230) ground = light(read(backgroundColor))
      }
      if (shown < 0.5) continue
      const { color, fontSize, fontWeight } = getComputedStyle(one)
      const [ink, size] = [light(read(color)), parseFloat(fontSize)]
      const needs = size >= 24 || (size >= 18.6 && fontWeight >= 700) ? 3 : 4.5
      const range = document.createRange()
      range.selectNodeContents(text)
      for (const line of range.getClientRects()) {
        if (line.bottom < 2 || line.top > down - 2) continue
        const which = `"${text.data.trim().slice(0, 32)}", ${Math.round(line.left)} across and ${Math.round(line.top)} down`
        if (line.left < -1 || line.right > across + 1) faults.add(`cut off by the window: ${which}`)
        if (size < least) faults.add(`${size} px: ${which}`)
        const [x, y] = [Math.max(0, line.left), Math.max(0, line.top)]
        const { data } = pen.getImageData(x, y, Math.max(1, Math.min(across, line.right) - x), Math.max(1, Math.min(down, line.bottom) - y))
        const behind = Array.from({ length: data.length / 4 }, (_, at) => light(data, at * 4)).sort((a, b) => a - b)
        const worst = ground ?? behind[Math.floor(behind.length * (ink > behind[behind.length >> 1] ? 0.98 : 0.02))]
        const ratio = (Math.max(ink, worst) + 0.05) / (Math.min(ink, worst) + 0.05)
        if (ratio < needs) faults.add(`${ratio.toFixed(1)} to 1 where ${needs} is asked: ${which}`)
      }
    }
    told[beat.dataset.journeyBeat] = { cost, faults: [...faults] }
  }
  return told
})()
```

- **Too faint**: move the words or the view first, then raise the alpha of `--shade`. Both example sites come through it at every size with nothing to report.
- **The cost** is that of one picture, without its shadows, which are kept from one to the next. Hold it against the table below.
- A tool that gives up on a script after a few seconds takes it a beat at a time: write `.journey-beat:nth-of-type(2)` in the place of `.journey-beat`.
- It does not see lettering inside a picture, on a product, or on a screen in the scene. Those are looked at.

## Then drive it

Stills hide what is wrong in motion. Scroll in the steps of a mouse's wheel, with pauses, then hard from end to end, then back up.

- No move cuts through a wall or a tree, or swings round something close.
- The words are gone before the camera sets off, and up when it rests.
- Everything that moved is back where it was at the top.
- Every link in the list of chapters lands on its beat with its words up, and so does its address opened afresh (`/#visit`), and from another page. The browser's Back button works.
- What answers the hand comes to rest again.
- **Less motion** (the system's setting, or the browser tool's emulation of it): the page cuts from view to view, and nothing drifts.
- **The keyboard alone**: Tab reaches every link and button, each can be seen when it is reached, and the scene follows.
- **No WebGL** (switch off hardware acceleration, or block `webgl2`): the words are all there over the poster.
- The console has no errors. Three.js may print one warning of its own on Windows, `X3595: gradient instruction used in a loop`, or `X3203`; those are harmless.

## The poster

Once the opening is right, take a picture of it at 1600 × 1000 with the words and header hidden, save it as `public/poster.jpg` at quality 80, and take the picture for sharing (1200 × 630) the same way, as `public/share.jpg`. Take both again when the opening changes, and build again: Next.js serves from `public/` what was there when it was built.

The shared picture is named in the layout, with the site's own address, or a message shows none:

```js
export const metadata = {
  metadataBase: new URL("https://hollowlane.example"),
  openGraph: { images: [{ url: "/share.jpg", width: 1200, height: 630, alt: "A tea house of oak and paper on the edge of a pond" }] },
}
```

## Speed

The engine paces itself, chooses a lighter picture for phones and small machines, and lets go of the finer passes where a machine cannot keep up. What is left is the world's own weight. Aim for these:

| | Wide, full | Phone, lite |
|---|---|---|
| Drawing calls in a view | under 250 | under 160 |
| Triangles in a view | under 2.5 million | under 1.2 million |
| Lamps with light of their own | 4 | 4 |
| Sheets of water that mirror | 1 | 1 |
| Files a page fetches before it is ready | under 3 MB | under 2 MB |
| From the address to ready, on a good machine, first visit | under 3 seconds | under 2.5 |

These hold for a view at rest. While shadows are redrawn (the camera travels, a door opens) a picture costs more, up to twice as much, and that is allowed for. A view with a mirror in it is drawn twice, and counts twice. The two example sites come to 0.7 and 2.1 million triangles wide, and to 0.4 and 1.2 million in `lite`. The function above
counts them. When it is too slow, in the order that pays:

1. **Too many separate meshes.** Build with one builder, plant with `planted`, and keep `b.moving` for what moves.
2. **Small things made too finely.** A cup turned with 48 sides has four thousand triangles. On a shelf across the room, `sides: 18, fine: 2` looks the same.
3. **A mirror nobody sees**: put the water out where no view has it.
4. **Grass, leaves and trees.** Fewer in `lite`, larger and fewer cards far off, nothing planted where no view looks.
5. **Shadows drawn for every picture**: `stirs` that is always true; or lamps whose shadows are drawn again though their room is out of sight (`light-and-picture.md`).
6. **Bounced light**, when it is the opening that is slow: fewer probes in `place.cells`; `fine` on whatever has many small pieces, with a coarse `unseen` sheet in the stead of one that
   must give its light back (`light-and-picture.md`).
7. **The lens**, on wide views that do not need it.
8. **Large pictures**: a 4096 texture takes 85 MB of the card's memory, whatever its file weighs.

Measure in a production build (`build`, then `start`), never in development, on battery and on the weakest machine there is. A number nobody measured is not reported.

## An existing site that is slow, or wrong

Read how its scene is drawn before changing it. To look into any three.js site, a built one too, have the browser tool run `window.__THREE_DEVTOOLS__ = new EventTarget()` before the page's own scripts, and listen on it for
`observe`: three.js hands over each scene and renderer as `event.detail`, and `renderer.info.render` has the calls and the triangles.

Most slow scenes are drawn at the display's full rate while nothing moves: pace the loop as `scene.js` does. Then look at the size of the canvas (more than 1.75 dots for each of the page's), shadows drawn
for every picture, a mesh for every leaf, pictures larger than they are shown, and effects laid over effects. Change one thing at a time and measure after each. A change that alters the picture is a change of design: show it to the owner.

## Going online

1. The production build passes, with the project's own tests and linting. Every page answers, and the title, the description and the shared picture are the owner's.
2. Nothing on the list of what must not appear is there. Search for it, in the words, in file names and in the pictures.
3. Rights and credits are in place.
4. What is not used is taken out: directions not chosen, trial pages, pictures no longer shown.
5. **Commit, push and publish only when the owner says so.** Then open the live address in a real browser and look at every page once more. Never send a real form.

The site is ordinary Next.js and goes to any host that takes it. For a host of plain files, `output: "export"` in `next.config` writes the whole of it to a folder. Under a path that is not the root (`example.com/shop`), set `basePath`, and put it before every
address of a file the scene itself loads, and before the poster's in `journey.css`.

## Telling the owner

Lead with what was made and show pictures of it, wide and on a phone. Then what they have to decide, and what they have to supply. Then, plainly, **what was not checked**: a real phone, Safari, Firefox, an old laptop, whatever it was. Ask them to open it on their
own phone, which is the test that matters.

Leave the project so that it can be carried on: the brief in it, a short README that says how to run it and where the light, the journeys and the world are.
