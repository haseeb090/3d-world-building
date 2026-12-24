  // Clear warm water at noon: blue-green overhead, a saturated blue level, dark below, and the
  // colours of the reef in it. In this world the look's sky is water (reef/water.js).
  fathom: {
    label: "Fathom",
    why: "Deep saturated blue lit from above, with the gold of a brass lamp. Under the sea, or anywhere quiet and lit from far off: oceans, diving, aquariums, research, sleep.",
    style: "matte",
    accent: "#ffc85a", main: "#0c5f86", deep: "#07334d", soft: "#cfe8ef", tint: "#ffe0a0", glass: "#7fc4d6",
    card: "#f3f8f8", city: "#bcd6da", ground: "#0b3e5c", ink: "#062033", paper: "#eefafb", night: "#03141f",
    button: ["#f2fdff", "#07456a"],
    light: [
      [0, {
        skyTop: "#1f9cc6", skyHorizon: "#1581b0", glow: "#4cbcdc", sun: "#fdfff4", sunSize: 0, stars: 0,
        key: "#fff4d8", bounce: "#8a8a58", fog: "#0a5a96", light: 1.5, ambient: 0.9, glowLife: 1, ui: 0, sunY: 0.37,
      }],
      [1, {
        skyTop: "#13719a", skyHorizon: "#0a4f7a", glow: "#1f86a6", sun: "#eafcff", sunSize: 0, stars: 0,
        key: "#e2f4e6", bounce: "#3d5a56", fog: "#06365f", light: 0.7, ambient: 0.5, glowLife: 1, ui: 0, sunY: 0.37,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), Georgia, serif", body: "var(--font-body), sans-serif", note: "var(--font-body), sans-serif" },
  },
