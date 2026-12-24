  velvet: {
    label: "Velvet",
    why: "Crimson velvet, gold leaf and sea-green glaze under warm bulbs, going down to near black. For an evening out: cinemas, theatres, hotels, restaurants.",
    style: "matte",
    accent: "#e3a83f", main: "#86101f", deep: "#38060d", soft: "#ead8b2", tint: "#ffc27a", glass: "#8fd2c6",
    card: "#f6ecd8", city: "#4d5558", ground: "#140f0d", ink: "#170b08", paper: "#f9eed6", night: "#050304",
    light: [
      // The street, a little after sunset, the rain just over.
      [0, {
        skyTop: "#06204a", skyHorizon: "#2f7f8c", glow: "#5fa99a", sun: "#d9a55a", sunSize: 0.00002, stars: 0,
        key: "#8fd0c4", bounce: "#0b1016", fog: "#0b1a2a", light: 0.6, ambient: 0.4, glowLife: 1, ui: 0, sunY: 0.06,
      }],
      // The hall with its lamps up.
      [0.5, {
        skyTop: "#080403", skyHorizon: "#120806", glow: "#120806", sun: "#120806", sunSize: 0.00002, stars: 0,
        key: "#ffc98a", bounce: "#0a0504", fog: "#1a0a05", light: 0, ambient: 0.2, glowLife: 1, ui: 0, sunY: 0.5,
      }],
      // And with them down.
      [1, {
        skyTop: "#030304", skyHorizon: "#050506", glow: "#050506", sun: "#050506", sunSize: 0.00002, stars: 0,
        key: "#ffc98a", bounce: "#030304", fog: "#04060a", light: 0, ambient: 0.12, glowLife: 0, ui: 0, sunY: 0.5,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), Georgia, serif", body: "var(--font-body), Futura, sans-serif", note: "var(--font-body), Futura, sans-serif" },
  },
