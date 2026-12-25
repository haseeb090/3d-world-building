# Scanned places

A room, a garden or a street that exists, captured with a phone or a drone and ridden like a built one. The capture is a gaussian splat:
a million soft points that keep the light they were seen in, so glass, leaves and worn wood look as they did that morning.

**Right when** the place itself is what is sold or told: a hotel, a venue, a studio, a home, a workshop, a museum's room. **Wrong when**
the place is not worth showing as it stands, or is not theirs to show.

## What the owner needs

- **A file**: `.spz`, `.sog`, `.ply`, `.splat` or `.ksplat`, from whichever scanning app they use. Ask for `.spz` where there is a choice: it is
  about a tenth of a `.ply`. Up to about 25 MB for a page.
- **A place that is theirs, tidied**, with nobody in it, and no papers, screens or number plates that can be read. Ask before showing it.
- If it is not captured yet: two to four minutes of slow video in even light, walking round at three heights with everything overlapping,
  exposure locked, nothing moving. Then the app does the rest. Shiny floors, bare white walls and windows against the sun come out worst.

If they have only a few photographs, `photographs.md` is more honest than a poor scan.

## Packages

One more than the engine needs. Only this kind of page uses it.

```json
{ "dependencies": { "@sparkjsdev/spark": "2.4.0" } }
```

## Laying out the ride

The scan has edges and holes: the ride stays where the capture was good.

1. Open the page with one camera in the middle of the place at eye height, and look: is it upright (`up`), the right way round (`turn`), the
   right size (`scale`: a door is 2.1 m)? Set those first, then the origin with `at`, so that the floor is at 0.
2. Take pictures from a dozen places and directions, and choose the four or five that would be worth a photograph.
3. Write the stops there. **Stay on the paths that were walked** while it was captured, move no more than a few metres between stops, and
   look for walls that the path goes through: a scan has no thickness, and lets the camera into it.
4. Lenses of 45 to 55 degrees. A narrow one shows the points; a wide one shows the holes.

The light is the scan's own. In the theme that means a picture that is left alone, and no mist:

```js
air: { far: 4000, mist: 0, top: 16 },
picture: { exposure: 1, contrast: 1, colour: 1, dark: "#ffffff", light: "#ffffff", bloom: 0.2, corners: 0, frame: 0.2 },
```

with `sky` and `ground` in colours that belong to the edge of the capture, since that is what shows through a hole.

- **Notes** pinned to things in the place (`engine.md`) are what makes it more than a video: a name, a year, who made it.
- **Built things can stand in it**: lettering, a model, falling leaves. Nothing that needs a shadow on the scan: it takes none.
- **It must not be shown half loaded.** `settled` in what the world gives back keeps the page on its ground colour until the picture is sharp.

**`components/journey/world/index.js`**

```js
import * as THREE from "three"
import { openPlace } from "./place"

export default async function createWorld({ renderer, lite, redraw }) {
  const group = new THREE.Group()
  const { place, settled } = await openPlace({ url: "/place/courtyard.spz", renderer, lite, redraw })
  group.add(place)
  return { group, reach: 20, settled }
}
```

**`components/journey/Home.js`**

```js
"use client"

import Journey from "./Journey"
import { key, stop, timeline } from "./rail"

const beats = [
  { name: "wall", chapter: "The wall", words: <><h1>A garden you can only see from inside</h1><p>Scanned one morning in May, and open here all year.</p></> },
  { name: "basin", chapter: "The basin", side: "right", words: <><h2>Rain, kept for the birds</h2><p>The basin was cut from one stone, and has never been emptied.</p></> },
  { name: "bench", chapter: "The bench", words: <><h2>Sit a while</h2><p>The bench faces the maple. It was planted that way round.</p></> },
]
const at = timeline(beats)
const camera = [
  ...stop([0.62, 1.4, 3.3], [0.5, 1.4, 2.95], [-1.35, 1.12, -1], 52, at("wall", 0), at("wall", 0.5)),
  ...stop([0.62, 1.4, 3.3], [0.5, 1.4, 2.95], [-1.35, 1.12, -1], 52, at("basin", 0.3), at("basin", 0.8)),
  ...stop([1.75, 1.18, 1.9], [1.85, 1.16, 1.8], [2.9, 0.62, -1.4], 44, at("bench", 0.45), at("bench", 1)),
]
const journey = { beats, camera }
export default function Home() {
  return <Journey journey={journey} />
}
```

**`components/journey/world/place.js`**

```js
// A place that was scanned: a gaussian splat file of a real room or garden, ridden like anything built. It keeps the
// light it was captured in: the theme's sun does not reach it, and it takes no shadows.
import * as THREE from "three"
import { SparkRenderer, SplatMesh } from "@sparkjsdev/spark"

const UP = { y: [0, 0, 0], "-y": [Math.PI, 0, 0], z: [-Math.PI / 2, 0, 0], "-z": [Math.PI / 2, 0, 0] }

// `url`: a .spz, .sog, .ply, .splat or .ksplat under public/. `up`: which way is up in the file ("y" for .spz, "-y"
// for most .ply). `at`, `turn` (radians) and `scale` set it down in metres. `redraw` is handed to createWorld.
export async function openPlace({ url, up = "y", at = [0, 0, 0], turn = 0, scale = 1, renderer, lite, redraw }) {
  const place = new THREE.Group()
  // A small machine draws fewer of them, chosen by distance, and each a little smaller.
  const spark = new SparkRenderer({ renderer, onDirty: redraw, maxStdDev: Math.sqrt(lite ? 5 : 8), ...(lite && { lodSplatCount: 400000 }) })
  const scan = new SplatMesh({ url, lod: true })
  scan.rotation.set(...UP[up])
  const set = new THREE.Group()
  set.position.set(...at)
  set.rotation.y = turn
  set.scale.setScalar(scale)
  set.add(scan)
  place.add(spark, set)
  await scan.initialized
  // Whether what is on the screen is as fine as it will be.
  let quiet = 0
  const settled = () => (quiet = spark.currentLod && spark.currentLod === spark.lastLod && !spark.lodDirty && !spark.sorting && !spark.sortDirty ? quiet + 1 : 0) > 6
  return { place, settled }
}
```
