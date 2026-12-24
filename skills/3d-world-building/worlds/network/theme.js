  ember: {
    label: "Ember",
    why: "Deep petrol green with amber and white light in it, copper and brass. Quiet and exact: networks, energy, optics, anything carried from one place to many.",
    style: "matte",
    accent: "#ffb340", main: "#2f6d60", deep: "#0d2a26", soft: "#cfe3da", tint: "#ffd08a", glass: "#7fc4b2",
    card: "#eef0e8", city: "#8d9a94", ground: "#050b0a", ink: "#0b1311", paper: "#eef3ec", night: "#020505",
    button: ["#d3fbe6", "#06261c"],
    light: [
      [0, {
        skyTop: "#04100f", skyHorizon: "#0f322d", glow: "#0a2320", sun: "#06100f", sunSize: 0, stars: 0,
        key: "#e9f7ee", bounce: "#06120f", fog: "#0b2a26", light: 1, ambient: 0.5, glowLife: 0.02, ui: 0, sunY: 1.1,
      }],
      [1, {
        skyTop: "#04100f", skyHorizon: "#0f322d", glow: "#0a2320", sun: "#06100f", sunSize: 0, stars: 0,
        key: "#e9f7ee", bounce: "#06120f", fog: "#0b2a26", light: 1, ambient: 0.5, glowLife: 1, ui: 0, sunY: 1.1,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), sans-serif", body: "var(--font-display), sans-serif", note: "var(--font-note), monospace" },
  },
