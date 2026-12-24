  roast: {
    label: "Roast",
    why: "Bottle-green glaze, ivory, chrome and brass in low morning sun. Bright and well kept: a cafe, a bakery, a bar, a hotel.",
    style: "matte",
    accent: "#e6b75c", main: "#1f6b4b", deep: "#0f3d2b", soft: "#d5e2d2", tint: "#f0dfae", glass: "#a9c4b8",
    card: "#f7f3e8", city: "#ddd8c8", ground: "#e6dfcd", ink: "#14201a", paper: "#f6f1e4", night: "#0b1711",
    button: ["#f8f2e1", "#0d4a33"],
    light: [
      [0, {
        skyTop: "#bcd3e2", skyHorizon: "#f4f0e4", glow: "#fff3d6", sun: "#fff4da", sunSize: 0.0016, stars: 0,
        key: "#fff3e0", bounce: "#8d8b78", fog: "#efeadb",
        light: 2.1, ambient: 1, glowLife: 1, ui: 0, sunY: 0.16,
      }],
      [1, {
        skyTop: "#bcd3e2", skyHorizon: "#f4f0e4", glow: "#fff3d6", sun: "#fff4da", sunSize: 0.0016, stars: 0,
        key: "#fff3e0", bounce: "#8d8b78", fog: "#efeadb",
        light: 2.1, ambient: 1, glowLife: 1, ui: 1, sunY: 0.16,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), Georgia, serif", body: "var(--font-body), system-ui, sans-serif", note: "var(--font-body), system-ui, sans-serif" },
  },
