  mask: {
    label: "Solder mask",
    why: "Black green with a satin sheen, gold where the copper is bare, and two lights that run over it: amber and ice blue. Precise and awake at night: software, networks, hardware, anything that carries a signal.",
    style: "matte",
    accent: "#ffb43c", main: "#1f6a55", deep: "#0a2a22", soft: "#cfe5dc", tint: "#9fd9ff", glass: "#9cc9d8",
    card: "#edf2ee", city: "#7f918a", ground: "#050a08", ink: "#0a1210", paper: "#eef4f0", night: "#020504",
    button: ["#070d0d", "#f3f6f4"],
    light: [
      [0, {
        skyTop: "#010303", skyHorizon: "#0b201d", glow: "#0f2c29", sun: "#0a1413", sunSize: 0.00002, stars: 0,
        key: "#dcebf4", bounce: "#0a1512", fog: "#04100e", light: 1, ambient: 0.8, glowLife: 1, ui: 0, sunY: 0.2,
      }],
      [1, {
        skyTop: "#010303", skyHorizon: "#0b201d", glow: "#0f2c29", sun: "#0a1413", sunSize: 0.00002, stars: 0,
        key: "#dcebf4", bounce: "#0a1512", fog: "#04100e", light: 1, ambient: 0.8, glowLife: 1, ui: 0, sunY: 0.62,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), system-ui, sans-serif", body: "var(--font-display), system-ui, sans-serif", mono: "var(--font-small), monospace", note: "var(--font-small), monospace" },
  },
