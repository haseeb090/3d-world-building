  fern: {
    label: "Palm house",
    why: "Deep leaf green and white iron in a soft, wet morning light, with the yellow of an orchid's throat. Gardens, plants, slow travel, anything raised with care.",
    style: "matte",
    accent: "#f2dc7a", main: "#2f5b40", deep: "#16301f", soft: "#d8e4cf", tint: "#fbe9a8", glass: "#a8c9b4",
    card: "#f6f6ea", city: "#d9e2d0", ground: "#dfe6d2", ink: "#0f1a12", paper: "#f6f4e6", night: "#081009",
    button: ["#f5f0dd", "#1b3a24"],
    light: [
      // A clear humid morning, and then the misting on: `glowLife` brings up the sun that stands in it.
      [0, {
        skyTop: "#9fc3d6", skyHorizon: "#dfeae6", glow: "#eef0e0", sun: "#fffaf0", sunSize: 0.0009, stars: 0,
        key: "#fffaf0", bounce: "#4d6040", fog: "#a9c4c2", light: 2.3, ambient: 0.66, glowLife: 0, ui: 0, sunY: 0.5,
      }],
      [1, {
        skyTop: "#a9cad9", skyHorizon: "#e6eee9", glow: "#eef0e0", sun: "#fffaf0", sunSize: 0.0009, stars: 0,
        key: "#fffaf0", bounce: "#4d6040", fog: "#bcd2cc", light: 2.3, ambient: 0.66, glowLife: 1, ui: 0, sunY: 0.5,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), Georgia, serif", body: "var(--font-body), Georgia, serif", mono: "var(--font-body), Georgia, serif", note: "var(--font-display), Georgia, serif" },
  },
