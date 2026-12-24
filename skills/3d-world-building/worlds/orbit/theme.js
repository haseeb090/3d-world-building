  void: {
    label: "Void",
    why: "True black, one hard white sun, and the blue of thin air. The planet brings all the colour there is; the page adds a cold white and one line of sunrise gold.",
    style: "matte",
    accent: "#f2c879", main: "#7f93ab", deep: "#3b4a5e", soft: "#d5dfea", tint: "#ffd98f", glass: "#35587c",
    card: "#eef1f4", city: "#c7ced6", ground: "#101318", ink: "#0a0e14", paper: "#eef3f8", night: "#000000",
    // How far up is the sun: from under the planet (0) to high day (1). Its light goes out behind the rim and comes back
    // red, gold and then white (planet.js works out the same for the picture; orbit.test.mjs holds the two together).
    light: [
      [0, { skyTop: "#000000", skyHorizon: "#0d1420", glow: "#000000", sun: "#000000", sunSize: 0, stars: 0, key: "#ff7a2e", bounce: "#33455e", fog: "#000000", light: 0, ambient: 0.3, glowLife: 1, ui: 0, sunY: -0.1999 }],
      [0.2, { skyTop: "#000000", skyHorizon: "#0d1420", glow: "#000000", sun: "#000000", sunSize: 0, stars: 0, key: "#ff7a2e", bounce: "#33455e", fog: "#000000", light: 0, ambient: 0.3, glowLife: 1, ui: 0, sunY: -0.068 }],
      [0.24, { skyTop: "#000000", skyHorizon: "#0a0c10", glow: "#000000", sun: "#000000", sunSize: 0, stars: 0, key: "#ffb15c", bounce: "#3a4c66", fog: "#000000", light: 0.9, ambient: 0.28, glowLife: 0.95, ui: 0, sunY: -0.0623 }],
      [0.3, { skyTop: "#000000", skyHorizon: "#0a0c10", glow: "#000000", sun: "#000000", sunSize: 0, stars: 0, key: "#ffe2b4", bounce: "#465d7a", fog: "#000000", light: 1.3, ambient: 0.28, glowLife: 0.8, ui: 0, sunY: -0.0501 }],
      [0.6, { skyTop: "#000000", skyHorizon: "#5a6f88", glow: "#000000", sun: "#000000", sunSize: 0, stars: 0, key: "#fff6e8", bounce: "#8fb0d6", fog: "#000000", light: 1.36, ambient: 0.45, glowLife: 0.3, ui: 0, sunY: 0.124 }],
      [1, { skyTop: "#000000", skyHorizon: "#5a6f88", glow: "#000000", sun: "#000000", sunSize: 0, stars: 0, key: "#fffaf2", bounce: "#a9c6e6", fog: "#000000", light: 1.38, ambient: 0.55, glowLife: 0.22, ui: 0, sunY: 0.46 }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), sans-serif", body: "var(--font-display), sans-serif", mono: "var(--font-display), sans-serif", note: "var(--font-display), sans-serif" },
  },
