  // A night studio for a screen: a deep ink-blue sweep, the screen the brightest thing on it, a
  // rim of light along the metal. The accent and the sweep's tone follow the screen on show: sea
  // blue for the tide, saffron for the weather, leaf green for the shore.
  neap: {
    label: "Neap",
    why: "A night studio where the screen is the light: a deep ink-blue sweep, a rim of light on the metal, the accent taken from the screen on show. Apps, devices, anything sold by what is on its screen.",
    style: "matte",
    accent: "#4aa3e6", main: "#1f5f9e", deep: "#0d2a4f", soft: "#a9c8e6", tint: "#f6d58a", glass: "#7fb0d8",
    card: "#e9f0f7", city: "#2a3d5a", ground: "#0d1a2e", ink: "#0a1322", paper: "#eef3f8", night: "#060c17",
    // The set's tones (world.js SET, the product kit's Set.js): `wash` up the sweep, `floor` the
    // floor round the riser; each screen brings its own, and the page's accent with them.
    wash: "#1d4f94", floor: "#0c2143",
    variants: {
      tide: { accent: "#4aa3e6", wash: "#1d4f94", floor: "#0c2143" },
      weather: { accent: "#f2a71b", wash: "#34397a", floor: "#151d3c" },
      shore: { accent: "#5cb860", wash: "#14506a", floor: "#0b2a3c" },
    },
    // `ui: 0` in both stops: a dark studio, so dark sheets with paper type (routes/device.css) and
    // a light cue. A light palette made from this one sets `ui: 1`, and gets light cards.
    light: [
      [0, {
        skyTop: "#060c17", skyHorizon: "#0e1a2e", glow: "#1a2c4a", sun: "#0b1424", sunSize: 0.00002, stars: 0,
        key: "#dfe9ff", bounce: "#1b2d4d", fog: "#0a1424",
        light: 1.05, ambient: 0.5, glowLife: 1, ui: 0, sunY: 1.1,
      }],
      [1, {
        skyTop: "#070d19", skyHorizon: "#101c31", glow: "#1c2e4c", sun: "#0b1424", sunSize: 0.00002, stars: 0,
        key: "#e6eeff", bounce: "#1d3050", fog: "#0b1526",
        light: 1.1, ambient: 0.52, glowLife: 1, ui: 0, sunY: 1.1,
      }],
    ],
    fonts: { display: 'Bahnschrift, "DIN Alternate", "Arial Narrow", system-ui, sans-serif', body: 'system-ui, "Segoe UI", "Helvetica Neue", sans-serif', mono: 'ui-monospace, "SFMono-Regular", Consolas, monospace', note: 'Bahnschrift, "DIN Alternate", "Arial Narrow", system-ui, sans-serif' },
  },
