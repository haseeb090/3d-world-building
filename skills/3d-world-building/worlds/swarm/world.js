// One cloud of lit beads in the dark, taking shape after shape with the scroll: a word, a
// galaxy, a double helix, a photograph made of its own dust, and a globe (the particles kit).
// It is here as an example of a world that is one thing changing rather than a place to
// travel: the camera moves little, and what it looks at becomes something else.
//
// The word is the example's placeholder; a site writes its own, or gives its logo (`image`).
// The photograph is the generated lake of the vista example. Metres, y up.
export const CLOUD = { id: "swarm", at: [0, 0, 0] }

export const PARTICLES = [{
  id: CLOUD.id,
  at: CLOUD.at,
  count: 48000,
  look: "bead",
  size: 0.045,
  color: "#efe6d2",
  sweep: [1, 0.3, 0],
  stagger: 0.5,
  flight: 0.7,
  shapes: [
    { text: "SWARM", width: 7.5, depth: 0.5, color: "#f1e7d0" },
    { form: "galaxy", radius: 5.5, arms: 3, twist: 2.6, colors: ["#ffd9a0", "#7fb4ff"] },
    { form: "helix", radius: 1.3, height: 7.5, turns: 2.5, strands: 2, colors: ["#9fe7ff", "#f0d7a8"] },
    { photo: "/depth/lake.webp", depth: "/depth/lake-depth.png", width: 8.5, deep: 3 },
    { form: "sphere", radius: 3.2, colors: ["#f3e6c8", "#8fb8ff"] },
  ],
}]
export const EVERYTHING = 4.9

// Nothing else: no ground, no air, no lamps. The dark is the theme's.
export const BUILT = null
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const LAMPS = []
export const ASSETS = []
export const SETTING = { sun: 0.6, ambient: 1, fog: 0, mist: 0, shadow: [10, 20], near: 0.1, shade: 0 }
