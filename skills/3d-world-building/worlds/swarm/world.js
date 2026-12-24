// One cloud of light on true black, taking shape after shape with the scroll: a word, a galaxy that
// winds itself up into a double helix, a flower that opens petal by petal, and on the second page
// the earth at night and a photograph made of its own dust (the particles kit). It is here as an
// example of a world that is one thing changing rather than a place to travel.
//
// The word is the example's placeholder; a site writes its own, or gives its logo (`image`).
// Metres, y up.
export const CLOUD = { id: "swarm", at: [0, 0, 0] }

const GALAXY = { form: "galaxy", radius: 7.4, twist: 1.3, core: 1.05, start: -1, thick: 0.05, spin: 0.03, fine: 0.6, gas: 0.3, light: 1.7, colors: ["#fff4dc", "#ffc873", "#d3e6ff", "#4c9cff", "#0f5ce0"] }
const HELIX = { form: "helix", radius: 1.25, height: 16, turns: 3.1, rope: 0.17, rungs: 17, spin: 0.1, even: 0.2, dim: 0.5, light: 1.5, colors: ["#0fc09a", "#ffbe52"] }
const PETALS = { form: "flower", radius: 4, petals: 36, light: 3.4, even: 0.4, colors: ["#b40f00", "#ea2600", "#ff4a06", "#ff9420", "#ffd070"] }

export const PARTICLES = [{
  id: CLOUD.id,
  at: CLOUD.at,
  count: 320000,
  look: "glow",
  size: 0.017,
  color: "#fff1d0",
  sweep: [-1, 0.2, -0.15],
  stagger: 0.55,
  flight: 1.1,
  drift: 0.014,
  shy: 0.08,
  maxPx: 60,
  loose: 0.01,
  room: [34, 18, 26],
  shapes: [
    { text: "swarm", width: 12, threads: 0.2, even: 0.6, gas: 0.3, light: 0.9, font: "250 300px var(--display)", colors: ["#fff8e8", "#ffdc90", "#ffb03a", "#e07a14"] },
    GALAXY,
    { ...HELIX, by: "wind" },
    { ...PETALS, open: 0, light: 0.8, by: "dust" },
    { ...PETALS, open: 1, by: "open", seenFrom: [0, 5.4, 9] },
    { form: "globe", radius: 4, map: "/cloud/earth.webp", turn: -2.5, spin: 0.025, even: 0.5, fine: 0.4, gas: 0.02 },
    { photo: "/cloud/forest.webp", depth: "/cloud/forest-depth.png", width: 15, deep: 6, even: 0.7, fine: 0.8, gas: 0.03, light: 4 },
  ],
}]
// Which place in the list each is, for the journeys' `shape`.
export const SHAPE = { word: 0, galaxy: 1, helix: 2, bud: 3, flower: 4, globe: 5, photo: 6 }
export const EVERYTHING = 4.9

// Nothing else: no ground, no air, no lamps. The dark is the theme's.
export const BUILT = null
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const LAMPS = []
export const ASSETS = []
export const SETTING = {
  fog: 0, mist: 0, shade: 0, near: 0.1,
  picture: { exposure: 1, contrast: 1.06, colour: 1.08, vignette: 0.12, bloom: 0.8, corners: 0 },
}
