  gallery: {
    label: "Gallery",
    why: "White walls, limed oak and dark steel with a cobalt signal, in daylight from above. Quiet so the work can be loud: a gallery, a studio, a maker, a museum.",
    style: "matte",
    accent: "#2f55d4", main: "#34507e", deep: "#1e2d4a", soft: "#d8e0ec", tint: "#f1e4c4", glass: "#a9c4dc",
    card: "#f4f1ea", city: "#ddd6ca", ground: "#cbc3b4", ink: "#1a1b1f", paper: "#f7f4ee", night: "#12141a",
    // Written by hand: a room lit from above, where the light that fills the shadows comes
    // back off pale oak and white walls, not blue from the open sky.
    light: [
      [0, {
        skyTop: "#27314a", skyHorizon: "#6c7b94", glow: "#ffd79a", sun: "#fff1dc", sunSize: 0.0016, stars: 0,
        key: "#ffe6c4", bounce: "#4a4038", fog: "#6c7b94",
        light: 1, ambient: 0.9, glowLife: 0.7, ui: 0, sunY: 0.3,
      }],
      [1, {
        skyTop: "#8fb4de", skyHorizon: "#e6edf2", glow: "#fff4dc", sun: "#ffffff", sunSize: 0.0018, stars: 0,
        key: "#fff7ea", bounce: "#efe1cc", fog: "#eef0f0",
        light: 1.6, ambient: 0.75, glowLife: 0.15, ui: 1, sunY: 0.3,
      }],
    ],
    fonts: { display: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif', body: SYSTEM.display, mono: SYSTEM.mono, note: SYSTEM.display },
  },
