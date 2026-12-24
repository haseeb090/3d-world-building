  daylit: {
    label: "Daylit",
    why: "White rooms, a pale morning sky and one strong cobalt, with tangerine, leaf green and lemon where glass stands in the sun. Light, exact and cheerful: software, tools, studios, schools.",
    style: "matte",
    accent: "#1a60e6", main: "#1a4fb8", deep: "#0b2a66", soft: "#d3e6f5", tint: "#ffe28a", glass: "#a9d9f6",
    card: "#f8fbfd", city: "#c9d9e6", ground: "#eef2f4", ink: "#0f2342", paper: "#f7fafc", night: "#0a1a33",
    // (No disc for the sun: it stands over the opening, and a squarer window shows sky that far up.
    // Out of focus there it is a white ball.)
    light: [
      [0, {
        skyTop: "#62abe8", skyHorizon: "#dcedf9", glow: "#2a2417", sun: "#fff6e4", sunSize: 0, stars: 0,
        key: "#fff1da", bounce: "#f3f1ec", fog: "#ebf4f9", light: 1.42, ambient: 1.45, glowLife: 1, ui: 1, sunY: 0.304,
      }],
      [1, {
        skyTop: "#62abe8", skyHorizon: "#dcedf9", glow: "#2a2417", sun: "#fff6e4", sunSize: 0, stars: 0,
        key: "#fff1da", bounce: "#f3f1ec", fog: "#ebf4f9", light: 1.42, ambient: 1.45, glowLife: 1, ui: 1, sunY: 0.304,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), Helvetica, sans-serif", body: "var(--font-display), Helvetica, sans-serif", note: "var(--font-display), Helvetica, sans-serif" },
  },
