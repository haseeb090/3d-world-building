  quench: {
    label: "Quench",
    why: "True black, the orange of steel out of the fire, and the cold blue it turns in water. For things made with heat and hands: tools, metal, kitchens, engines.",
    style: "matte",
    accent: "#ff5a1f", main: "#3f5a70", deep: "#16222d", soft: "#cfd8df", tint: "#ffb072", glass: "#9db7ca",
    card: "#f1ece4", city: "#7d8790", ground: "#0a0a0b", ink: "#101214", paper: "#f3ede4", night: "#020202",
    light: [
      [0, {
        skyTop: "#020203", skyHorizon: "#050506", glow: "#070708", sun: "#020203", sunSize: 0.00002, stars: 0,
        key: "#bcd6f2", bounce: "#0a0a0c", fog: "#020203", light: 0, ambient: 0.3, glowLife: 1, ui: 0, sunY: 0.3,
      }],
      [1, {
        skyTop: "#04070b", skyHorizon: "#070b10", glow: "#080c11", sun: "#04070b", sunSize: 0.00002, stars: 0,
        key: "#bcd6f2", bounce: "#0a0c10", fog: "#030506", light: 1, ambient: 0.4, glowLife: 0, ui: 0, sunY: 0.3,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), \"Franklin Gothic Medium\", Bahnschrift, sans-serif", body: "var(--font-body), Bahnschrift, system-ui, sans-serif", note: "var(--font-body), Bahnschrift, sans-serif" },
  },
