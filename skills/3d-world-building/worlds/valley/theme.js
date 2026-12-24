  morning: {
    label: "Morning",
    why: "Clear greens and river blue under a low warm sun, with a pale straw signal. Outdoors and growing: land, travel, health, climate.",
    style: "matte",
    accent: "#f3d873", main: "#3f6b4c", deep: "#1f3a2c", soft: "#d3e0cf", tint: "#ffe0a6", glass: "#6c9a86",
    card: "#f7f6ec", city: "#dfe4d4", ground: "#e4e7d6", ink: "#10190f", paper: "#f5f3e6", night: "#0b140f",
    button: ["#5d3b21", "#f8eab9"],
    light: [
      [0, {
        skyTop: "#1f5a9c", skyHorizon: "#cddde2", glow: "#e6ead9", sun: "#fff6e2", sunSize: 0.0009, stars: 0,
        key: "#ffe0a8", bounce: "#4c5e40", fog: "#a9c2cc", light: 1.85, ambient: 0.7, glowLife: 0.8, ui: 0, sunY: 0.14,
      }],
      [1, {
        skyTop: "#1f66b6", skyHorizon: "#c4dcec", glow: "#e4e9de", sun: "#fff8ea", sunSize: 0.0008, stars: 0,
        key: "#ffe7bd", bounce: "#5d6a40", fog: "#b4c9d3", light: 2.05, ambient: 0.82, glowLife: 0.55, ui: 0, sunY: 0.3,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), sans-serif", body: "var(--font-body), Georgia, serif", mono: "var(--font-display), sans-serif", note: "var(--font-display), sans-serif" },
  },
