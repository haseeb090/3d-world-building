  obsidian: {
    label: "Obsidian",
    why: "True black, and light for everything else: gold and white, deep blue, sea green, ember, one at a time. For a launch, a brand, a studio, a subject best drawn in light.",
    style: "matte",
    accent: "#ffcb74", main: "#2f6fd6", deep: "#0d2148", soft: "#e6ecf5", tint: "#ffe2b0", glass: "#6b9fd0",
    card: "#f3f1ea", city: "#c9cdd6", ground: "#050506", ink: "#08090b", paper: "#f4f1e9", night: "#000000",
    // Written by hand, one look: black all the way down, as an OLED screen shows it. What light
    // there is, the cloud gives.
    light: [[0, {
      skyTop: "#000000", skyHorizon: "#000000", glow: "#000000", sun: "#000000", sunSize: 0, stars: 0,
      key: "#fff1dc", bounce: "#050505", fog: "#000000",
      light: 1, ambient: 0.4, glowLife: 0.8, ui: 0, sunY: 0.4,
    }]],
    fonts: { ...SYSTEM, display: "var(--font-display), sans-serif", body: "var(--font-body), sans-serif", note: "var(--font-display), sans-serif" },
  },
