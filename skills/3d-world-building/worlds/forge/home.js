import { REST } from "../world/world.js"
import { k, rail, stop, timeline } from "./rig.js"

// The home journey: a hot bar on the anvil; the bar drawn out blow by blow as the page is scrolled,
// cooling as it goes; the blade carried forward on to wet stone and ground bare under a passing
// light; and the whole knife, its handle on, with the anvil gone dark behind it.
const beats = [
  { key: "hero", chapter: "bar" },
  { key: "drawn", chapter: "hammer" },
  { key: "pattern", chapter: "layers" },
  { key: "finished", chapter: "knife" },
]
const at = timeline(beats)

// The blows: when each falls, how far along the bar, how hard, and the shape it leaves (forging.js).
const BLOWS = [
  [at("hero", 0.5), 0.72, 0.8, 0.35],
  [at("hero", 0.63), 0.6, 0.9, 0.8],
  [at("hero", 0.76), 0.8, 1, 1.2],
  [at("hero", 0.89), 0.45, 0.9, 1.6],
  [at("drawn", 0.02), 0.66, 1, 2],
  [at("drawn", 0.14), 0.85, 0.8, 2.4],
  [at("drawn", 0.26), 0.55, 0.7, 2.75],
  [at("drawn", 0.38), 0.75, 0.6, 3],
]
const drawing = BLOWS.flatMap(([when, , , stage], index) => [[when - 0.012, index ? BLOWS[index - 1][3] : 0], [when + 0.055, stage, "out"]])

const [x, y, z] = REST.at
// The way from the anvil to the stone: the steel is lifted, carried over the back of the stone and let
// down on it, and the camera and the lens go with it, in step.
const [away, there] = [at("drawn", 0.72), at("pattern", 0.17)]
const [HIGH, TOP, DOWN] = [0.5, 0.45, 1.13] // how high, and at what parts of the way it is there and lies down
const ease = (u) => u * u * (3 - 2 * u)
const carry = (from, to, u) => {
  const lift = HIGH * (u < TOP ? ease(u / TOP) : 1 - ease((u - TOP) / (DOWN - TOP)))
  return from.map((value, axis) => value + (to[axis] - value) * ease(u) + (axis === 1 ? lift : 0))
}
const lens = Array.from({ length: 11 }, (_, step) => [away + ((there - away) * step) / 10, carry([0.5, 0.06, 0.1], [x + 0.1, y, z + 0.1], step / 10)])
// The stops at either end of it, and the camera's way between them. On a phone, where the copy is gone by
// then, it looks up by `middle` metres on the way, so that the steel is in the middle of the window.
const over = (from, to, middle = 0) => [...from, ...[0.2, 0.35, 0.5, 0.65, 0.8].map((u) => {
  const [lookX, lookY, lookZ] = carry(from[1].look, to[0].look, u)
  return k(away + (there - away) * u, carry(from[1].pos, to[0].pos, u), [lookX, lookY + middle * Math.sin(Math.PI * u) ** 2, lookZ], from[1].fov + (to[0].fov - from[1].fov) * u)
}), ...to]

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "bar", label: "Bar" },
    { id: "hammer", label: "Hammer" },
    { id: "layers", label: "Layers" },
    { id: "knife", label: "Knife" },
  ],
  sides: { hero: "right", drawn: "right", pattern: "right", finished: "left" },
  // The title goes before the page could draw it up over the header, or on a phone over the bar; and
  // the blade lies there in the dark a moment, until the light comes to it.
  words: { hero: [0, 0.1], pattern: [0.25, 0.84] },
  cue: "hero",
  cueText: "scroll to strike",
  camera: [
    ...stop([1.3, 0.95, 4.9], [1.22, 0.92, 4.7], [-0.3, 0.3, 0], 35, at("hero", 0), at("hero", 0.6)),
    ...over(
      stop([-0.75, 1.75, 2.45], [-0.7, 1.7, 2.35], [0.78, -0.1, 0], 38, at("drawn", 0.24), away),
      stop([x - 0.58, y + 0.62, z + 1.13], [x - 0.42, y + 0.62, z + 1.13], [x + 0.3, y - 0.25, z + 0.12], 34, there, at("pattern", 0.84)),
    ),
    ...stop([x - 0.1, 1.12, z + 3.24], [x - 0.1, 1.06, z + 3.06], [x - 0.1, -0.09, z], 40, at("finished", 0.34), at("finished", 0.9)),
    // The page ends about here, where the footer pushes the copy up: the knife makes room for it.
    rail(at("finished", 0.985), [x - 0.1, 1.24, z + 3.56], [0, -1.3, -3.2], 40),
  ],
  // A tall window: the steel is looked along from its tang, so all of it fits over the copy.
  cameraPortrait: [
    ...stop([1.5, 1.15, 5.5], [1.44, 1.12, 5.3], [-0.08, -0.62, 0], 44, at("hero", 0), at("hero", 0.6)),
    ...over(
      stop([-3.3, 1.75, 1.35], [-3.22, 1.7, 1.32], [-1.05, 0.03, 0.27], 44, at("drawn", 0.24), away),
      // Too narrow for the whole blade: it goes along it with the light, to the tip.
      stop([x - 1, 0.95, z + 1.35], [x + 0.6, 0.95, z + 1.35], [x - 0.42, -0.22, z + 0.05], 42, there, at("pattern", 0.84)),
      0.3,
    ),
    ...stop([x - 4.0, 2.33, z + 1.2], [x - 3.93, 2.29, z + 1.18], [x - 1.79, 0.5, z + 0.28], 46, at("finished", 0.34), at("finished", 0.9)),
    rail(at("finished", 0.985), [x - 4.28, 2.47, z + 1.29], [2.07, -1.99, -0.87], 46),
  ],
  // The last tenth of it comes as the softboxes come up: what they give the stone and the handle is
  // worked out again only while the hour changes (bounce.js).
  daylight: [[0, 0], [at("drawn", 0.8), 0], [at("pattern", 0.15), 0.9], [at("finished", 0.42), 1]],
  sunSpin: () => -1.66,
  lens: {
    focus: [[at("hero", 0.7), [0.55, 0.2, 0.2]], [at("drawn", 0.3), [0.5, 0.06, 0.1]], ...lens, [at("pattern", 0.82), [x + 0.1, y, z + 0.1]], [at("finished", 0.34), [x, y, z]]],
    blur: [[0, 1.3], [at("drawn", 0.4), 1.1], [there, 1.6], [at("finished", 0.34), 1]],
  },
  blows: BLOWS.map(([when, along, force]) => [when, along, force]),
  steel: {
    stage: [[0, 0], ...drawing, [at("drawn", 0.99), 3], [at("pattern", 0.08), 4]],
    heat: [[0, [1.04, 1.14, 1.08]], [at("hero", 0.55), [1.03, 1.12, 1.05]], [at("drawn", 0.05), [0.98, 0.96, 0.76]], [at("drawn", 0.5), [0.86, 0.68, 0.34]], [at("drawn", 0.8), [0.62, 0.46, 0.16]], [at("pattern", 0), [0.3, 0.2, 0]], [at("pattern", 0.04), [0, 0, 0]]],
    at: [[away, [0.05, 0, 0]], [there, REST.at]],
    lift: [[away, 0], [away + (there - away) * TOP, HIGH], [away + (there - away) * DOWN, 0]],
    handle: [[at("pattern", 0.94), -4.4], [at("finished", 0.27), 0, "out"]],
    turn: [[0, [0, 0.07, 0]], [away, [0, 0.03, 0]], [there, REST.turn]],
    // The stone and the strip of light go along the blade together, the light a little ahead.
    ground: [[at("pattern", 0.05), -2.2], [at("pattern", 0.08), -1.0], [at("pattern", 0.84), 1.8, "linear"], [at("finished", 0.1), 3]],
    wet: [[at("pattern", 0.14), 0], [at("pattern", 0.5), 1]],
    // Once over the black steel as it is carried, once more as it is ground, and then it comes to rest.
    strip: [[at("drawn", 0.78), -1.7], [at("pattern", 0.03), 2.2], [at("pattern", 0.04), -0.95], [at("pattern", 0.07), -0.95], [at("pattern", 0.84), 1.7, "linear"], [at("finished", 0.45), 0.35]],
    lights: [
      [0, [0.3, 1, 1, 0, 0, 0]], [at("drawn", 0.3), [0.55, 1, 1, 0, 0, 0]], [at("drawn", 0.76), [0.5, 1, 1, 0, 0, 0]], [at("drawn", 0.88), [0.3, 0.7, 0.7, 0.8, 0, 0]], [at("drawn", 0.97), [0, 0, 0, 0.8, 0.9, 0.5]], [at("pattern", 0.03), [0, 0, 0, 0, 1.3, 0.8]], [at("pattern", 0.06), [0, 0, 0, 0, 1.3, 0.8]],
      [at("pattern", 0.14), [0, 0, 0, 1, 1.3, 0.8]], [at("pattern", 0.34), [0, 0, 0, 1, 0.1, 0.15]], [at("pattern", 0.8), [0, 0, 0, 1, 0.18, 0.2]], [at("finished", 0.35), [1, 1, 1, 0.9, 1.5, 1]],
    ],
    fire: [[0, 1], [at("drawn", 0.8), 0.92], [at("pattern", 0.4), 0.7], [at("finished", 0.5), 0.74]],
    dawn: [[at("pattern", 0.6), 0], [at("finished", 0.3), 1]],
    onions: [[at("pattern", 0.4), 0], [at("pattern", 0.42), 1]], // the steel is carried in over their place
    key: [[at("drawn", 0.76), 1], [at("pattern", 0), 0], [at("pattern", 0.86), 0], [at("finished", 0.36), 1]],
  },
  poses: {
    collar: [[at("pattern", 0.86), { at: [-4, 0, 0] }], [at("finished", 0.16), { at: [0, 0, 0] }, "out"]],
    ...Object.fromEntries([0, 1, 2].map((pin) => [`pin${pin}`, [[at("finished", 0.22 + 0.04 * pin), { at: [0, 3.4, 0] }], [at("finished", 0.36 + 0.04 * pin), { at: [0, 0, 0] }, "in"]]])),
  },
  labels: [],
}

export const JOURNEYS = [HOME]
