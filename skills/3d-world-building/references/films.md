# Films: frames played by the scroll

The backdrop is a film, and the scroll is its clock: one frame for each point of the page. There is no 3D scene, three.js is
never fetched, and a weak machine shows it as well as a strong one.

**Right for** real footage, a drone's flight, a finished render, anything with light or cloth or smoke that is not worth building; and
for a path that only goes down the page and back up. **Wrong for** whatever answers the visitor: a thing to turn, a choice, a world that
goes on living while they read. A film holds still while the page does.

## The footage

- **One steady move**, or a few with cuts between them that fall between beats. A hand-held clip jitters when it is stepped through.
- **Ask who made it and whether it may be shown.** The same goes for the music in it, which is not used here.
- **Black bars are cut off.** Many clips are wide pictures inside a 16:9 file. Look at one frame, measure the bars, and crop them.
- **120 to 240 frames** for a page of four to six beats. Fewer, and a slow scroll shows its steps; more is weight.
- **1600 wide in WebP at quality 74** is about 15 KB a frame for soft footage and 40 for sharp. Stay under 8 MB in all. Frames come in an
  order that makes the whole page scrubbable early, so the visitor does not wait for all of them.
- **A cut for phones**: a tall window shows a third of a wide frame. If what matters moves across the frame, make a second set cut
  round it, 900 × 1200 or so, and give it as `tall`. Otherwise `focus` says which part is kept.

With ffmpeg on the machine, the frames come out numbered from 0001 with a filter such as `crop=1920:804:0:138,fps=15,scale=1600:-2`,
WebP as the format and `/film/%04d.webp` under `public/` as the name. If it is not there, ask the owner for the frames, or for leave to
install it. Look at the first, the last and one from each beat's rest before writing the page.

## The page

The film takes the place of `scene.js`. In `Stage.js`, import `./film` instead of `./scene`, and take out the test for WebGL 2 before it. The
files needed are `ride.js`, `rail.js`, `Stage.js`, `Journey.js`, `journey.css` and `film.js`: no theme, no light, no world, and no three.js in
`package.json`.

A whole home page. Each entry of `frames` is a rest: from, to, the frame it stands on, and the frame it has drifted to by the end. The words
of a beat are up while its rest lasts, and the film runs on between two of them.

**`components/journey/Home.js`**

```js
"use client"

import Journey from "./Journey"
import { timeline } from "./rail"
import { frames } from "./film"

const beats = [
  { name: "gate", chapter: "The gate", words: <><h1>Nine homes round one yard</h1><p>On the site of a file works, in the brick it left behind.</p></> },
  { name: "yard", chapter: "The yard", side: "right", words: <><h2>Every front door opens onto the tree</h2><p>No cars inside the yard. A store for twenty-four bicycles.</p></> },
  { name: "stair", chapter: "The stair", words: <><h2>Up from the yard in oak</h2><p>Two and three bedrooms, over two floors or three.</p></> },
  { name: "roof", chapter: "The roof", side: "right", words: <><h2>One terrace, shared</h2><p>Open to all nine homes, facing the hills.</p><a className="button" href="mailto:hello@example.com">Register interest</a></> },
]
const at = timeline(beats)
const journey = {
  beats,
  film: { url: "/film/####.webp", count: 150, size: [1600, 670], focus: [0.5, 0.5] },
  camera: frames([[at("gate"), at("gate", 0.2), 0], [at("yard", 0.3), at("yard", 0.8), 56, 60], [at("stair", 0.3), at("stair", 0.8), 92, 96], [at("roof", 0.45), at("roof", 1), 140, 149]]),
}
export default function Home() {
  return <Journey journey={journey} />
}
```

- **Choose the frames of the rests by looking**, not by dividing evenly: each is the composition its words sit in, with room for them.
- **Let a rest drift** by four to ten frames, so that the page breathes while it is read.
- **Words over footage** need the shade more than words over a built scene: raise the alpha of `--shade` in `globals.css` until they read over
  the brightest frame. Footage that is bright all through, in the sun or in snow, takes dark words and a light shade: `--ink: #2c1d17`,
  `--shade: rgb(255 238 214 / 0.82)`, in the footage's own warm or cold white. A dark cloud on it looks like a smudge.
- **The poster** is the first frame, saved as `public/poster.jpg`.
- **Say what is seen** in the words of the beat as well. The film is hidden from screen readers.
- `notes` are for scenes. On a film, write them into the words.

With less motion asked for, the page cuts from rest to rest, and only those frames are fetched.

## Making a film of something

From a 3D program: one camera move, rendered as numbered pictures at 1600 wide with motion blur, 15 frames for each second of the
move. From photographs taken all round a product: 60 to 90 of them on a turntable, the camera and the light fixed. Neither may be
smoothed by blending two frames: a blend of a moving picture is a double one.

## The code

**`components/journey/film.js`**

```js
// A film played by the scroll, in the place of a scene: `Stage` loads this file and not `scene.js`, and three.js
// is never fetched. The journey says what is played and when:
//
//   film: { url: "/film/####.webp", count: 240, size: [1600, 900], focus: [0.6, 0.5], tall: { url, size, focus } }
//   camera: frames([[at("arrive"), at("arrive", 0.2), 0], [at("door", 0.3), at("door", 0.8), 90, 96], [at("room", 0.4), at("room", 1), 231, 239]])
//
// An entry is a rest, [from, to, frame, frame it has drifted on to by then]: the words of its beat are up in it, and
// the film runs on between two of them. `focus` is what is kept in the window when it is of another shape than the
// film, [across, down]; `tall` a cut of its own for phones.
import { ride, setPhase } from "./ride"
import { key, sample, travel } from "./rail"

const at = (t, frame) => key(t, [0, 0, 0], [0, 0, -1], frame * 2)
export const frames = (list) => list.flatMap(([from, to, frame, on = frame]) => [at(from, frame), { ...at(to, on), rest: true }])

const spare = { pos: [], look: [] }
export function startScene(canvas) {
  const pen = canvas.getContext("2d")
  const files = new Map() // frames as they came
  const ready = new Map() // the few near the visitor, decoded
  const asked = new Set()
  const busy = new Set()
  const { film, camera } = ride.journey
  const tall = window.innerWidth < window.innerHeight && film.tall
  const { url, size, focus = [0.5, 0.5] } = { ...film, ...tall }
  const { count } = film
  const keep = Math.max(8, Math.floor(200e6 / (size[0] * size[1] * 4))) // decoded frames, in 200 MB
  const frameAt = (t) => sample(camera, t, spare) / 2
  // Where the film rests comes first, then every sixteenth frame, every eighth, and so on down to all of them, so
  // that there is always one near by to show.
  const rests = camera.map(({ fov }) => Math.round(fov / 2))
  const order = [...new Set([...rests, ...[16, 8, 4, 2, 1].flatMap((step) => Array.from({ length: Math.ceil(count / step) }, (_, index) => index * step))])].filter((frame) => frame < count)
  let [alive, frame, now, drawn, stale, last] = [true, 0, frameAt(ride.t), -1, true, performance.now()]
  let fetching = 0

  function fetchMore() {
    while (alive && fetching < 6) {
      const left = order.filter((one) => !asked.has(one))
      if (!left.length || (ride.still && !rests.includes(left[0]))) return
      // Of the next few in the order, the nearest to the visitor.
      const next = left.slice(0, 24).sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0]
      asked.add(next)
      fetching += 1
      fetch(url.replace(/#+/, (marks) => String(next + 1).padStart(marks.length, "0")))
        .then((answer) => (answer.ok ? answer.blob() : Promise.reject(new Error(answer.status))))
        .then((blob) => files.set(next, blob), () => {})
        .finally(() => ((fetching -= 1), fetchMore()))
    }
  }
  function decode(one) {
    if (!files.has(one) || ready.has(one) || busy.has(one) || busy.size > 2) return
    busy.add(one)
    createImageBitmap(files.get(one))
      .then((picture) => {
        if (!alive) return picture.close()
        ready.set(one, picture)
        stale = true
        for (const far of [...ready.keys()].sort((a, b) => Math.abs(b - now) - Math.abs(a - now)).slice(0, Math.max(0, ready.size - keep))) {
          ready.get(far).close()
          ready.delete(far)
        }
      }, () => files.delete(one))
      .finally(() => busy.delete(one))
  }

  const tick = (time) => {
    frame = requestAnimationFrame(tick)
    const delta = Math.min((time - last) / 1000, 0.1)
    last = time
    travel(ride, camera, delta)
    const before = now
    now = Math.min(count - 1, Math.max(0, frameAt(ride.t)))
    const [here, way] = [Math.round(now), now < before ? -1 : 1]
    decode(here)
    for (let step = 1; step < Math.min(10, keep / 2); step++) decode(here + step * way), step < 4 && decode(here - step * way)
    // The nearest frame in hand, and never two of them blended: a blend of a moving picture is a double one.
    const best = [...ready.keys()].sort((a, b) => Math.abs(a - here) - Math.abs(b - here))[0]
    const ratio = Math.min(window.devicePixelRatio, 2)
    const [w, h] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)]
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h }), (drawn = -1)
    if (best === undefined || (best === drawn && !stale)) return
    stale = false
    if (best === drawn) return
    const scale = Math.max(w / size[0], h / size[1])
    const [wide, high] = [size[0] * scale, size[1] * scale]
    const place = (room, whole, part) => Math.min(0, Math.max(room - whole, room / 2 - whole * part))
    pen.imageSmoothingQuality = "high"
    pen.drawImage(ready.get(best), place(w, wide, focus[0]), place(h, high, focus[1]), wide, high)
    drawn = best
    setPhase("ready")
  }
  fetchMore()
  frame = requestAnimationFrame(tick)
  return () => {
    alive = false
    cancelAnimationFrame(frame)
    ready.forEach((picture) => picture.close())
  }
}
```
