  // A photographer's sweep of paper in the colour of the blend on show: the wall pale with it,
  // the floor and the riser deeper, the tea in the cup and what lies about the blend's own. The
  // accent follows the blend too: deep green, indigo, burnt amber.
  steep: {
    label: "Steep",
    why: "A product photographer's set for a printed carton: a sweep of coloured paper, a low riser, a cup of what is in the box, soft light from the left. Tea, coffee, chocolate, cosmetics: anything sold in a box worth looking at.",
    style: "matte",
    accent: "#1d6a4b", main: "#28594a", deep: "#143b2c", soft: "#d5e2d8", tint: "#ead9a4", glass: "#a8c6bc",
    card: "#f7f3e8", city: "#d9d6c6", ground: "#dfe2d2", ink: "#13201a", paper: "#f8f5ec", night: "#0e1915",
    // The set's tones (world.js SET, the product kit's Set.js). The cup keeps its glaze whatever
    // the blend; the rest are the blend's (`variants`), and these are the first blend's.
    cup: "#f3eee2",
    wash: "#b5d0bc", floor: "#8fb69f", riser: "#79a68d", tea: "#9a8c40", leaf: "#222e1b", bloom: "#fbf8ee", heart: "#e0a92c",
    variants: {
      green: { accent: "#1d6a4b", wash: "#b5d0bc", floor: "#8fb69f", riser: "#79a68d", tea: "#9a8c40", leaf: "#222e1b", bloom: "#fbf8ee", heart: "#e0a92c" },
      dusk: { accent: "#3b48b4", wash: "#b9bfe6", floor: "#959ed6", riser: "#7f89c8", tea: "#8c511e", leaf: "#2a2932", bloom: "#eeeafc", heart: "#e3b24a" },
      marigold: { accent: "#b46a0c", wash: "#f0cf7a", floor: "#e6b649", riser: "#dba634", tea: "#6f2c12", leaf: "#3a2413", bloom: "#f28f1a", heart: "#6e300c" },
    },
    // `ui: 1` in both stops: a light studio, so light cards with ink type (routes/*.css). A dark
    // palette made from this one sets `ui: 0` in both, and gets dark sheets and a light cue.
    light: [
      [0, {
        skyTop: "#dfe6de", skyHorizon: "#f1f1e8", glow: "#f8f4e8", sun: "#ffffff", sunSize: 0.00002, stars: 0,
        key: "#fff6e6", bounce: "#cfdcd2", fog: "#e9ede4",
        light: 1.2, ambient: 0.8, glowLife: 0.1, ui: 1, sunY: 1.1,
      }],
      [1, {
        skyTop: "#dfe4e8", skyHorizon: "#f0f0ee", glow: "#f6f4ee", sun: "#ffffff", sunSize: 0.00002, stars: 0,
        key: "#fff8ec", bounce: "#d2d8dc", fog: "#e9ecea",
        light: 1.22, ambient: 0.8, glowLife: 0.1, ui: 1, sunY: 1.1,
      }],
    ],
    fonts: { display: '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif', body: 'system-ui, "Segoe UI", "Helvetica Neue", sans-serif', mono: 'ui-monospace, "SFMono-Regular", Consolas, monospace', note: 'Bahnschrift, "DIN Alternate", "Arial Narrow", system-ui, sans-serif' },
  },
