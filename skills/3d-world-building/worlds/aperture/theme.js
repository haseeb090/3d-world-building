  coated: {
    label: "Coated",
    why: "Black, with the amber and sea green that coated glass gives back, and an engraver's orange. Exact and quiet: optics, instruments, audio, anything taken apart.",
    style: "matte",
    accent: "#ffab3d", main: "#2f6f68", deep: "#0f2b29", soft: "#cfe0da", tint: "#ffd79a", glass: "#8fc4ba",
    card: "#efeee8", city: "#8d9491", ground: "#0a0b0b", ink: "#0f1211", paper: "#f1efe8", night: "#030404",
    button: ["#181a1b", "#f6f7f7"],
    light: [
      [0, {
        skyTop: "#020303", skyHorizon: "#070909", glow: "#0d1010", sun: "#050606", sunSize: 0.00002, stars: 0,
        key: "#fff0da", bounce: "#0c1010", fog: "#040505", light: 1, ambient: 0.3, glowLife: 1, ui: 0, sunY: 1.1,
      }],
      [1, {
        skyTop: "#020303", skyHorizon: "#070909", glow: "#0d1010", sun: "#050606", sunSize: 0.00002, stars: 0,
        key: "#fff0da", bounce: "#0c1010", fog: "#040505", light: 1, ambient: 0.3, glowLife: 0, ui: 0, sunY: 1.1,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), Futura, sans-serif", note: "var(--font-display), Futura, sans-serif" },
  },
