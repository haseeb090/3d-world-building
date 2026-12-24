  cobalt: {
    label: "Cobalt",
    why: "One strong blue and paper white, with a single spot of vermilion. Clear, confident, a little playful: design, furniture, print, architecture.",
    style: "matte",
    accent: "#ff5a36", main: "#1857c9", deep: "#0a2f78", soft: "#cfdcf4", tint: "#ffd9a6", glass: "#7fa6e6",
    card: "#f5f3ee", city: "#8fa3c4", ground: "#0b45ac", ink: "#0d1a33", paper: "#f7f5f0", night: "#04112e",
    light: [
      [0, {
        skyTop: "#b4cbf4", skyHorizon: "#d3e0f7", glow: "#ffffff", sun: "#fff3e0", sunSize: 0.00002, stars: 0,
        key: "#fffbf5", bounce: "#4a7fd8", fog: "#1857c9", light: 1.7, ambient: 0.62, glowLife: 0, ui: 0, sunY: 0.27,
      }],
      // Closer to: the same light, stopped down, so that the paper keeps its grain.
      [0.2, {
        skyTop: "#b4cbf4", skyHorizon: "#d3e0f7", glow: "#ffffff", sun: "#fff3e0", sunSize: 0.00002, stars: 0,
        key: "#fffbf5", bounce: "#4a7fd8", fog: "#1857c9", light: 0.96, ambient: 0.56, glowLife: 0, ui: 0, sunY: 0.27,
      }],
      [0.55, {
        skyTop: "#2c4f9a", skyHorizon: "#5f7fbd", glow: "#8ea6d6", sun: "#c9d8ff", sunSize: 0.00002, stars: 0,
        key: "#a9c2ff", bounce: "#20407f", fog: "#0c2a66", light: 0.2, ambient: 0.24, glowLife: 0, ui: 0, sunY: 0.2,
      }],
      [0.9, {
        skyTop: "#0a1c44", skyHorizon: "#132a5e", glow: "#1d3873", sun: "#c9d8ff", sunSize: 0.00002, stars: 0,
        key: "#a9c2ff", bounce: "#142a57", fog: "#081c47", light: 0, ambient: 0.07, glowLife: 1, ui: 0, sunY: 0.2,
      }],
      // The same evening from inside the lit shade, where the type is ink on paper.
      [1, {
        skyTop: "#0a1c44", skyHorizon: "#132a5e", glow: "#1d3873", sun: "#c9d8ff", sunSize: 0.00002, stars: 0,
        key: "#a9c2ff", bounce: "#142a57", fog: "#081c47", light: 0, ambient: 0.07, glowLife: 1, ui: 1, sunY: 0.2,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), sans-serif", body: "var(--font-display), sans-serif", note: "var(--font-display), sans-serif" },
  },
