  lichen: {
    label: "Lichen",
    why: "Moss, wet stone and a maple in full red, the low sun coming through it. Quiet and outdoors: gardens, guest houses, a place to visit.",
    style: "matte",
    accent: "#d9452b", main: "#4d6b35", deep: "#26361f", soft: "#d5dcc4", tint: "#f0c877", glass: "#8fa9a0",
    card: "#f1ede0", city: "#d3cfbe", ground: "#a7a390", ink: "#14180f", paper: "#f3efe2", night: "#0a0a09",
    // Two hours: 0 the dark the garden gathers out of, 1 the late sun the scan was taken in. The
    // stand-in scan is lit with the second one's numbers (make.cjs reads them from here).
    light: [
      [0, {
        skyTop: "#030506", skyHorizon: "#0a1211", glow: "#0c1412", sun: "#0a100e", sunSize: 0.00002, stars: 0,
        key: "#9fc0c8", bounce: "#070a08", fog: "#050807", light: 0.05, ambient: 0.1, glowLife: 1, ui: 0, sunY: 0.399,
      }],
      [1, {
        skyTop: "#5f94b4", skyHorizon: "#dfe6d6", glow: "#fff0c8", sun: "#fff4d8", sunSize: 0.0006, stars: 0,
        key: "#ffecc0", bounce: "#8b8566", fog: "#a9b79c", light: 1.25, ambient: 0.62, glowLife: 0.5, ui: 0, sunY: 0.399,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), serif", body: "var(--font-body), serif", mono: "var(--font-body), serif", note: "var(--font-body), serif" },
  },
