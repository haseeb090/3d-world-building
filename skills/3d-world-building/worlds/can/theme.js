  // A studio washed in the flavour on show: the sweep pale with it, the floor a deeper tone, soft
  // light from above and the left. The accent follows the flavour too.
  chill: {
    label: "Chill",
    why: "A studio that takes the colour of the pack on show: a pale wash on the sweep, a deeper tone on the floor. Drinks, food, cosmetics: anything sold in a colourful pack.",
    style: "matte",
    accent: "#f2c230", main: "#3e5a5c", deep: "#22353a", soft: "#d3e0dc", tint: "#f1e3a6", glass: "#a9c6c4",
    card: "#f4f6f4", city: "#d8dedb", ground: "#e2e6e3", ink: "#141c1e", paper: "#f3f6f4", night: "#101719",
    // The set's tones (world.js SET, the product kit's Set.js): `wash` on the sweep, `floor` the
    // deeper tone on the floor; each flavour brings its own, and the page's accent with them.
    wash: "#f7f3e0", floor: "#e7d072", riser: "#f3e3a0",
    variants: {
      citrus: { accent: "#f2c230", wash: "#f7f3e0", floor: "#e7d072", riser: "#f3e3a0" },
      mint: { accent: "#3dbb87", wash: "#e5f2ea", floor: "#8acaa8", riser: "#b9e2cd" },
      berry: { accent: "#7466e6", wash: "#e8e6f6", floor: "#716bc4", riser: "#aaa5e2" },
    },
    // `ui: 1` in both stops: a light studio, so light cards with ink type (routes/*.css). A dark
    // palette made from this one sets `ui: 0` in both, and gets dark sheets and a light cue.
    light: [
      [0, {
        skyTop: "#d2d9d7", skyHorizon: "#eaedeb", glow: "#f4f2ea", sun: "#ffffff", sunSize: 0.00002, stars: 0,
        key: "#fff8ee", bounce: "#c6cfcc", fog: "#e3e8e6",
        light: 1.2, ambient: 0.78, glowLife: 0.1, ui: 1, sunY: 1.1,
      }],
      [1, {
        skyTop: "#cfd8da", skyHorizon: "#e6ebec", glow: "#eef1f2", sun: "#ffffff", sunSize: 0.00002, stars: 0,
        key: "#f6f9ff", bounce: "#c2ccce", fog: "#dfe5e6",
        light: 1.25, ambient: 0.8, glowLife: 0.1, ui: 1, sunY: 1.1,
      }],
    ],
    fonts: { display: 'Bahnschrift, "DIN Alternate", "Arial Narrow", system-ui, sans-serif', body: 'system-ui, "Segoe UI", "Helvetica Neue", sans-serif', mono: 'ui-monospace, "SFMono-Regular", Consolas, monospace', note: 'Bahnschrift, "DIN Alternate", "Arial Narrow", system-ui, sans-serif' },
  },
