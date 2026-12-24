  // One colour, the flavour's: wall, water and letters a shade apart, under a hard summer sun. The
  // accent follows the flavour too.
  chill: {
    label: "Chill",
    why: "A set painted in the colour of the pack on show, wall to floor, under a hard sun. Drinks, food, cosmetics: anything sold in a colourful pack.",
    style: "matte",
    accent: "#ffd91a", main: "#12333a", deep: "#0c262b", soft: "#fff0b0", tint: "#fff3c4", glass: "#d9e8e6",
    card: "#fffdf4", city: "#e8d9a0", ground: "#f7bd0e", ink: "#0f2529", paper: "#fffdf4", night: "#0c1f23",
    // The set's tones (world.js SET, the product kit's Set.js): each flavour brings its own, and
    // the page's accent with them. All three are light enough for the page's ink to be read on.
    wall: "#ffe434", high: "#fff08a", letters: "#fff07a", water: "#ffe02a",
    variants: {
      citrus: { accent: "#ffd91a", wall: "#ffe434", high: "#fff08a", letters: "#fff07a", water: "#ffe02a" },
      mint: { accent: "#5fcfa3", wall: "#7ccfae", high: "#ade6d0", letters: "#a0dfc7", water: "#68c19e" },
      berry: { accent: "#8aaaf4", wall: "#86a5f0", high: "#b4c9fb", letters: "#a9c0f9", water: "#7093e6" },
    },
    // `ui: 1` in both stops: ink type on the set. A dark palette made from this one sets `ui: 0`
    // in both, and gets light type and a light cue.
    light: [
      [0, {
        skyTop: "#f3f6f4", skyHorizon: "#ffffff", glow: "#ffffff", sun: "#ffffff", sunSize: 0.00002, stars: 0,
        key: "#fffaf0", bounce: "#f2f1ec", fog: "#f6f0c8",
        light: 1.7, ambient: 0.62, glowLife: 0.2, ui: 1, sunY: 1.1,
      }],
      [1, {
        skyTop: "#f3f6f4", skyHorizon: "#ffffff", glow: "#ffffff", sun: "#ffffff", sunSize: 0.00002, stars: 0,
        key: "#fffaf0", bounce: "#f0f0ec", fog: "#eef0ea",
        light: 1.7, ambient: 0.66, glowLife: 0.2, ui: 1, sunY: 1.1,
      }],
    ],
    fonts: { display: 'var(--font-round), system-ui, sans-serif', body: 'var(--font-round), system-ui, "Segoe UI", sans-serif', mono: 'ui-monospace, "SFMono-Regular", Consolas, monospace', note: 'var(--font-round), system-ui, sans-serif' },
  },
