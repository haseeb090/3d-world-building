  shift: {
    label: "Shift",
    why: "A cold steel hall at first light, signal yellow and safety orange, and the blue-white of an arc. Strong and awake: makers, machines, engineering, anything with a floor to walk.",
    style: "matte",
    accent: "#ffc60a", main: "#33505c", deep: "#16262e", soft: "#cfdadf", tint: "#ffe08a", glass: "#8fb4c4",
    card: "#eceeea", city: "#8a969b", ground: "#2f3b40", ink: "#0e1417", paper: "#f3f4ef", night: "#05080a",
    // Three lights: the hall with its lamps out, the hall with them lit, and the morning let in.
    light: [
      [0, {
        skyTop: "#4d7da6", skyHorizon: "#b9d0dc", glow: "#ffe6bd", sun: "#fff4e0", sunSize: 0.0006, stars: 0,
        key: "#fff0cd", bounce: "#070b0e", fog: "#0c1a22", light: 7, ambient: 0.85, glowLife: 0, ui: 0, sunY: 0.246,
      }],
      [0.5, {
        skyTop: "#4d7da6", skyHorizon: "#b9d0dc", glow: "#ffe6bd", sun: "#fff4e0", sunSize: 0.0006, stars: 0,
        key: "#fff0cd", bounce: "#070b0e", fog: "#0e1a20", light: 7, ambient: 0.85, glowLife: 1, ui: 0, sunY: 0.246,
      }],
      [1, {
        skyTop: "#2a6cb0", skyHorizon: "#9cc6e2", glow: "#94783c", sun: "#fff6e4", sunSize: 0.0006, stars: 0,
        key: "#fff0c8", bounce: "#12181a", fog: "#5c7887", light: 3.2, ambient: 0.9, glowLife: 1, ui: 0, sunY: 0.2,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), system-ui, sans-serif", body: "var(--font-body), system-ui, sans-serif", note: "var(--font-body), system-ui, sans-serif" },
  },
