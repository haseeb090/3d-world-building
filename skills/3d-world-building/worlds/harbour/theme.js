  tide: {
    label: "Tide",
    why: "Deep sea green, granite and oxblood under a clear morning sky, with a chart yellow signal. Working places by the water: ports, boats, food, craft, energy.",
    style: "matte",
    accent: "#f2c230", main: "#1f5a5e", deep: "#0f3338", soft: "#c9dad9", tint: "#f0d58a", glass: "#5f9599",
    card: "#f3f5f2", city: "#d5dedd", ground: "#dce4e2", ink: "#0b1a1d", paper: "#f4f6f1", night: "#07171b",
    button: ["#ffffff", "#12324a"], page: { bow: "#d2392a" },
    light: [
      [0, {
        skyTop: "#13549f", skyHorizon: "#b5d3e6", glow: "#dfeaee", sun: "#fff8ea", sunSize: 0.0008, stars: 0,
        key: "#fff5e6", bounce: "#5b645c", fog: "#aec7d2", light: 2.1, ambient: 0.62, glowLife: 0.04, ui: 0, sunY: 0.3,
      }],
      [1, {
        skyTop: "#0f325f", skyHorizon: "#8fb0bf", glow: "#f3dc9c", sun: "#ffeab4", sunSize: 0.0009, stars: 0,
        key: "#ffe6b4", bounce: "#2f3b40", fog: "#668392", light: 0.9, ambient: 0.52, glowLife: 1, ui: 0, sunY: 0.07,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), sans-serif", body: "var(--font-body), sans-serif", mono: "var(--font-display), sans-serif", note: "var(--font-display), sans-serif" },
  },
