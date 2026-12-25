# What moves, and what answers

Three clocks can move a thing in the world, and a good site uses all three, each for its own kind of thing:

- **the scroll** (`t`): what the visitor makes happen. A lid opens, a screen slides, a machine comes apart. It runs back when they go back.
- **time**: what goes on by itself. Water, leaves, a lamp in a draught, steam. Small and slow; it stops with less motion asked for.
- **the hand**: what answers. The view leans a little to the mouse in every site. Beyond that, one thing in the world that stirs when it is
  brushed past is worth more than ten that move alone.

What moves is moved in the world's `step({ time, delta, t, camera, ride })`, never by a loop or a tween library of its own.

## Parts that move

`b.moving(options, make)` builds a part and gives it back as a group. **Build it about the point it turns on**: a lid from its hinge, a door from its
jamb, a wheel round its middle. What does not move stays in the builder, where it costs nothing.

```js
const lid = b.moving({ at: [0, 0.9, -0.7] }, (part) => part.box(1.8, 0.12, 1.4, { is: "oak", at: [0, 0, 0.7], edge: 0.02 }))   // hinged at its back edge
const drawer = b.moving({ at: [0, 0.5, 0] }, (part) => { part.box(0.6, 0.18, 0.5, { is: "oak" }) })
const wheel = b.moving({ at: [0, 1.5, 0.1] }, (part) => part.plate(cog(36, 0.06), 0.07, { is: "brass", edge: 0.006 }))

// in step:
lid.rotation.x = -1.9 * smooth(1.2, 1.7, t)            // opens during the second beat
drawer.position.z = 0.4 * smooth(2.1, 2.5, t)          // slides
wheel.rotation.z = 0.8 * t                             // turns with the ride
```

with `smooth(from, to, t)` from `rail.js`. A few rules:

- **Finish before the words are read.** A move that starts as the camera arrives and is done by the first third of the rest reads as its answer. Something still
  moving behind the words is only a distraction.
- **Only what is seen to move.** Six to ten parts are plenty. Two that always go together are one part.
- **Shadows** are kept from picture to picture. While a part that throws one moves, say so: `stirs: (t) => lid.rotation.x !== was && ((was = lid.rotation.x), true)`.
- **Bounced light is worked out once**, with everything as it stands at the opening. A door that opens on a bright room does not brighten the hall: put a
  lamp by it that comes up with it.
- **With less motion** `t` stands at the middle of each beat: look at the picture there too.

### Coming apart

A thing made of layers, a watch, a speaker, a shoe, comes apart by one number, so that the layers can never drift out of step. Look at it from the
side of the way it opens, with the layers far enough apart to see between, and name each with a note (`engine.md`) that is up only while it is open.

```js
const open = apart([[cover, [0, 0.5, 0]], [works, [0, 0.25, 0]], [base, [0, 0, 0]]])
// in step:
open(smooth(1.3, 1.8, t) - smooth(2.6, 3, t))
```

### Wheels in mesh

`cog(teeth, size)` cuts real teeth; painted ones look false at once. All wheels in a train have the same `size`. Two of them stand
`(teeth + teeth) * size / 2` apart, in any direction, and `driven` turns the second by the first so that tooth meets gap:

```js
second.rotation.z = driven(first.rotation.z, 36, 12, direction)     // direction: which way the second lies from the first, in radians
```

A watch's or a clock's hands take their ratio from the hour: the minute hand `t`, the hour hand `t / 12`.

## What answers the hand

```js
const swings = lamps.map(() => spring({ rate: 0.55, loss: 0.07 }))
let touched = -1
// in step:
const now = under(lamps, { camera, ride })
if (now >= 0 && now !== touched) swings[now].push(0.13)
touched = now
lamps.forEach((lamp, index) => (lamp.rotation.z = swings[index].step(delta)))
```

- **A product** is taken hold of and turned (`Turn.js` in `products.md`), or knocked on its foot by a click: `tell({ knocked: performance.now() })` on the
  page, a `push` in the world when the number changes.
- **A choice** changes the world: a colour, a flavour, day or night, one room or the other (`tell`, in `engine.md`). Let the change take half a second in
  the world, and say it on the page at once.
- **Touch** has no hover. Whatever only answers the mouse is an extra: nothing the visitor needs may depend on it.
- **The keyboard** reaches every button and link, and the scene goes where it goes. What only the mouse can do has a button too.

## The opening, and other set pieces

Take one. Three on a page is a demonstration, not a site.

- **An iris**: the scene opens from where its subject stands. In `globals.css`:

```css
.journey-stage { clip-path: circle(0 at 62% 48%); transition: opacity 0.3s ease, clip-path 1.5s cubic-bezier(0.7, 0, 0.2, 1); }
.journey-stage[data-ready] { clip-path: circle(125% at 62% 48%); }
```

- **A dolly zoom**: the camera draws near while the lens widens, so that the subject keeps its size and the place behind it falls away. It takes five
  keys or more along a straight line, each with its lens worked out from its own distance; with two, the subject shrinks by a quarter on the way. Once in
  a site, at the point of it:

```js
// From 8 m to 3 m of what stands at [0, 1.6, 0], beginning with a lens of 20 degrees.
const draw = [0, 0.25, 0.5, 0.75, 1].map((u) => key(at("statue", 0.1 + 0.6 * u), [0, 1.6, 8 - 5 * u], [0, 1.6, 0], (Math.atan((Math.tan(Math.PI / 18) * 8) / (8 - 5 * u)) * 360) / Math.PI))
```

- **A pull of focus**: `focus.at` moves from what is near to what is behind while the camera stands still: `smooth` between the two places.
- **From page to page** the camera flies to the new page's opening by itself.
- **An hour that changes** on the way down is not in this engine: one light holds for the whole site. Two hours are two pictures of one place, or a film.

**`components/journey/world/moves.js`**

```js
// Moves that are easy to get wrong, and what answers the hand. A part that moves comes from `b.moving(...)`, built
// about the point it turns on; these say how far, in the world's `step`.
import * as THREE from "three"

// Something on a spring: a lamp that is brushed past, a sign in the wind, a product knocked on its foot. `push` sets
// it going, `step(delta, to)` gives where it is. `rate`: swings a second; `loss`: 0.04 swings long, 1 not at all.
export function spring({ rate = 0.9, loss = 0.08 } = {}) {
  const stiff = 2 * Math.PI * rate
  let [at, speed] = [0, 0]
  return {
    push: (much) => (speed += much * stiff),
    step(delta, to = 0) {
      for (let left = delta; left > 0; left -= 1 / 120) {
        const part = Math.min(left, 1 / 120)
        speed += (stiff * stiff * (to - at) - 2 * loss * stiff * speed) * part
        at += speed * part
      }
      return at
    },
  }
}

// Which of a few things the mouse is on, by its number, or -1: `under(lamps, { camera, ride })`. Give it simple
// things, and few: it looks at every face of them.
const ray = new THREE.Raycaster()
const mouse = new THREE.Vector2()
export function under(things, { camera, ride }) {
  if (ride.still || !(ride.pointer[0] || ride.pointer[1])) return -1
  ray.setFromCamera(mouse.fromArray(ride.pointer), camera)
  let [found, near] = [-1, Infinity]
  things.forEach((thing, index) => {
    const [hit] = ray.intersectObject(thing)
    if (hit && hit.distance < near) [found, near] = [index, hit.distance]
  })
  return found
}

// A thing that comes apart into its layers and goes together again, by one number from 0 to 1, so that the layers
// can never drift out of step: `const open = apart([[lid, [0, 0.4, 0]], [works, [0, 0.2, 0]]])`, then `open(amount)`.
export function apart(list) {
  const homes = list.map(([part]) => part.position.clone())
  return (amount) => list.forEach(([part, away], index) => part.position.set(...away).multiplyScalar(amount).add(homes[index]))
}

// Wheels with real teeth. `b.plate(cog(24, 0.02), 0.01, { holes: [...] })` cuts one: `size` is the wheel's width over
// its teeth, the same for all that mesh, which then stand (teeth + teeth) * size / 2 apart.
export function cog(teeth, size) {
  const radius = (teeth * size) / 2
  const outline = []
  for (let tooth = 0; tooth < teeth; tooth++) for (const [along, out] of [[-0.29, -0.55], [-0.2, 0.05], [-0.1, 0.45], [0.1, 0.45], [0.2, 0.05], [0.29, -0.55]]) {
    const turn = ((tooth + along) / teeth) * 2 * Math.PI
    outline.push([Math.cos(turn) * (radius + out * size), Math.sin(turn) * (radius + out * size)])
  }
  return outline
}
// How far a wheel is turned by the one that drives it: the driver's turn and teeth, its own teeth, and which way it
// lies from the driver (radians, 0 to the right). The first tooth of each points right when its turn is 0.
export const driven = (turn, teeth, own, toward) => toward + Math.PI - Math.PI / own + ((toward - turn) * teeth) / own
```
