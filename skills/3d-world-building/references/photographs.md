# A photograph with depth

One good photograph and a grey picture of how far away everything in it is. The picture stands in the scene as a relief, and as the
visitor scrolls, or moves the mouse, what is in front slides over what is behind. It does not turn, and nothing new is seen: it is a photograph with
room in it.

**Right when** there is one picture worth a whole window: a view, a portrait of a place, a founder at their bench (who has said yes), a dish. **Wrong
when** the visitor should walk in: use a built world or a scan.

## The two pictures

- **The photograph**: at least 2400 wide, WebP at quality 82, sharp from front to back, with something near, something in the middle and something
  far. The owner's own, or one they have the right to use.
- **Its depth**: a grey picture of the same view, **light for near**, 1000 wide or so. Some come with the photograph (a phone's portrait mode keeps
  one); most are made by a depth-estimation model. If a tool in this session can make one, use it, and look at the result; if not, tell the owner
  exactly what is needed and what makes it. A depth picture that is dark for near has to be turned round.
- **Look at its edges.** They should follow the edges of the things in the photograph within a few dots, and be blurred slightly, or the
  outline of what is in front will tear.

## The ride

The camera stands `eye` units before the picture and stays near there: within about a twelfth of `eye` to any side, and up to a tenth
nearer. That is little, and enough: 20 to 40 cm at 5 units reads as a step to the side. Farther round, what the lens never saw is drawn out into
streaks. Two or three beats to a picture is right; more want more pictures.

- **A phone** sees the middle third of a wide picture, or the part that `cover` is given. The journey's `portrait` is its `camera` again, so that
  the engine does not widen and tip the view as it does in a built place. If the subject does not fit in a third, ask for a tall photograph too.
- **More than one photograph**: one group for each, all at the same place, shown in turn while the words between them are down, and the camera
  back in the middle as they change.
- **Something in the air** in front of it (dust in a beam, snow, rain) does more than a longer move: `createDrift` in `land.md`.
- **Its light is its own**: in the theme, `picture` left alone and no mist, as for a scanned place (`places.md`).

**`components/journey/world/index.js`**

```js
import * as THREE from "three"
import { createPhoto } from "./photo"
import { createDrift } from "./air"

export default async function createWorld() {
  const group = new THREE.Group()
  const photo = await createPhoto({ image: "/photo/forest.webp", depth: "/photo/forest-depth.png", eye: 5, deep: 3 })
  const motes = createDrift("dust", { min: [-3, -1.6, -2.5], max: [3, 1.8, 1.5], count: 160, light: 1.5 })
  group.add(photo.mesh, motes.mesh)
  return { group, reach: 20, step: ({ time, camera }) => ((motes.time.value = time), photo.cover(camera, camera.aspect < 1 ? [0.56, 0.5] : undefined)) }
}
```

**`components/journey/Home.js`**

```js
"use client"

import Journey from "./Journey"
import { key, stop, timeline } from "./rail"

const beats = [
  { name: "in", words: <><h1>The wood before anyone is up</h1><p>One photograph, with room in it.</p></> },
  { name: "on", side: "right", words: <><h2>Lean a little</h2><p>What stands in front moves, and what is behind comes out from it.</p></> },
]
const at = timeline(beats)
const camera = [key(at("in"), [-0.3, 0.05, 5], [0, 0, -1.5], 40), ...stop([0.22, -0.04, 4.5], [0.34, 0, 4.4], [0.1, 0, -1.5], 40, at("on", 0.4), at("on", 1))]
// (A tall window takes the same keys: the picture fills it, and the words lie over its foot.)
const journey = { beats, camera, portrait: camera }
export default function Home() {
  return <Journey journey={journey} />
}
```

**`components/journey/world/photo.js`**

```js
// A photograph with depth: the picture stands in the world as a relief, so that a small move of the camera looks
// round what is in front. `depth` is a grey picture of the same view, light for near.
import * as THREE from "three"

// `eye`: how far before it the camera stands, on +z and looking at its middle. `deep`: metres from its nearest point
// to its farthest. The camera should stay within about a twelfth of `eye` of that place: farther round, what the lens
// never saw is drawn out into streaks. Call `cover(camera, [0.5, 0.5])` in `step`: it fills a window of any shape, with a
// rim to spare for the camera's own moves, and keeps that part of the picture in the middle, counted from its lower left.
export async function createPhoto({ image, depth, eye = 5, deep = 2, fine = 360, spare = 1.16 }) {
  const load = new THREE.TextureLoader()
  const [picture, far] = await Promise.all([load.loadAsync(image), load.loadAsync(depth)])
  picture.colorSpace = THREE.SRGBColorSpace
  picture.anisotropy = 8
  const high = picture.image.height / picture.image.width // one metre across, and as tall as the picture is
  const rows = Math.round(fine * high)
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, high, fine, rows), new THREE.ShaderMaterial({
    uniforms: { uPicture: { value: picture }, uFar: { value: far }, uDeep: { value: deep }, uEye: { value: eye }, uCell: { value: new THREE.Vector2(1 / fine, 1 / rows) }, uShift: { value: new THREE.Vector2() } },
    vertexShader: `
      uniform sampler2D uFar;
      uniform float uDeep, uEye;
      uniform vec2 uCell, uShift;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        // The nearest of what is round it: the edge of a thing in front stays whole, and what is behind is stretched.
        float near = 0.0;
        for ( int i = 0; i < 9; i ++ ) near = max( near, texture2D( uFar, clamp( uv + uCell * vec2( i % 3 - 1, i / 3 - 1 ), 0.002, 0.998 ) ).r );
        // Every point goes back along its own line of sight, so that from the middle the photograph is as it was.
        float back = ( near - 1.0 ) * uDeep;
        float grown = ( uEye - back ) / uEye;
        gl_Position = projectionMatrix * modelViewMatrix * vec4( position.xy * grown + uShift * ( grown - 1.0 ), back, 1.0 );
      }`,
    fragmentShader: "uniform sampler2D uPicture; varying vec2 vUv; void main() { gl_FragColor = vec4( texture2D( uPicture, vUv ).rgb, 1.0 ); }",
  }))
  mesh.frustumCulled = false
  const cover = ({ fov, aspect }, [u, v] = [0.5, 0.5]) => {
    const tall = 2 * eye * Math.tan(THREE.MathUtils.degToRad(fov) / 2) * spare
    const size = Math.max(tall * aspect, tall / high)
    const moved = [[u, size, tall * aspect], [v, size * high, tall]].map(([part, whole, seen]) => THREE.MathUtils.clamp((0.5 - part) * whole, (seen - whole) / 2, (whole - seen) / 2))
    mesh.scale.set(size, size, 1)
    mesh.position.set(...moved, 0)
    mesh.material.uniforms.uShift.value.set(...moved).divideScalar(size)
  }
  return { mesh, cover }
}
```
