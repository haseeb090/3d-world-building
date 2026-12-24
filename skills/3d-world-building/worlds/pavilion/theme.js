  pavilion: {
    label: "Pavilion",
    why: "Concrete grey, walnut and birch gold under four lights of one day, then a deep evening blue. Architecture, interiors, furniture, anything that stands still while the light moves.",
    style: "matte",
    accent: "#e3bd52", main: "#7a5636", deep: "#33261a", soft: "#d9dcd6", tint: "#ffe0a8", glass: "#93a7ad",
    card: "#f2f2ec", city: "#c9ccc7", ground: "#d7d9d3", ink: "#14181a", paper: "#f3f2ec", night: "#0b121d",
    light: [
      // First light, through the mist that lies on the pool.
      [0, {
        skyTop: "#7fa6c6", skyHorizon: "#d5dfe1", glow: "#f2e8c8", sun: "#fff3d6", sunSize: 0.0008, stars: 0,
        key: "#ffdf9e", bounce: "#6c7370", fog: "#c6d3d8", light: 2.9, ambient: 0.66, glowLife: 0.12, ui: 1, sunY: 0.085,
      }],
      // Noon.
      [0.33, {
        skyTop: "#4682b9", skyHorizon: "#bfd5e1", glow: "#efe8cf", sun: "#fff8e6", sunSize: 0.0008, stars: 0,
        key: "#fff6e9", bounce: "#87909a", fog: "#b8cad2", light: 5.6, ambient: 1, glowLife: 0, ui: 0, sunY: 0.88,
      }],
      // Late afternoon: low enough to come in under the roof.
      [0.66, {
        skyTop: "#4d86b6", skyHorizon: "#cfdadb", glow: "#f3e7bf", sun: "#fff1cf", sunSize: 0.0009, stars: 0,
        key: "#ffd791", bounce: "#837d6c", fog: "#bfcac8", light: 2.6, ambient: 0.72, glowLife: 0.1, ui: 0, sunY: 0.016,
      }],
      // The sun has gone, and the sky has not.
      [0.79, {
        skyTop: "#3a6794", skyHorizon: "#b4c4c9", glow: "#d9cfae", sun: "#e9dcb4", sunSize: 0.00002, stars: 0,
        key: "#ffd08a", bounce: "#5d6468", fog: "#93a6b1", light: 0.12, ambient: 0.84, glowLife: 0.5, ui: 0, sunY: 0.005,
      }],
      // The blue hour, and the lamps.
      [1, {
        skyTop: "#15294f", skyHorizon: "#5c7da4", glow: "#8197ae", sun: "#5c7da4", sunSize: 0.00002, stars: 0,
        key: "#8fb0d8", bounce: "#2b3b4d", fog: "#4a6688", light: 0, ambient: 0.82, glowLife: 1, ui: 0, sunY: -0.005,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), sans-serif", body: "var(--font-display), sans-serif", mono: "var(--font-display), sans-serif", note: "var(--font-display), sans-serif" },
  },
