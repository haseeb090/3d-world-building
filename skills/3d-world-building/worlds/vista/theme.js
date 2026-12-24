  alpine: {
    label: "Alpine",
    why: "Slate blue air and granite with a sunlit amber signal: the colours of high places at first light. For guides, outdoor makers, photographers, hotels in the mountains.",
    style: "matte",
    accent: "#f2b552", main: "#5b7088", deep: "#2c3a4c", soft: "#d6dee6", tint: "#ffd89a", glass: "#9fb8cc",
    card: "#f3f1ec", city: "#c9cdd2", ground: "#3b4652", ink: "#0f1722", paper: "#f5f2ea", night: "#0b1017",
    // The photographs bring their own light; what changes is the ink. The lake's words stand on a pale
    // sky and are dark (`ui` 1), all the others on something dark. The dark room of the second page is
    // lit by its lamps alone.
    light: [
      [0, { skyTop: "#86aee6", skyHorizon: "#c4d3e4", glow: "#f2c98a", sun: "#fff4e0", sunSize: 0, stars: 0, key: "#fff1dc", bounce: "#2c3a4c", fog: "#4d6278", light: 1, ambient: 0.9, glowLife: 0, ui: 1, sunY: 0.3 }],
      [1, { skyTop: "#5d7896", skyHorizon: "#46596f", glow: "#1a2532", sun: "#fff4e0", sunSize: 0, stars: 0, key: "#fff1dc", bounce: "#141c27", fog: "#0b1017", light: 1, ambient: 0.9, glowLife: 1, ui: 0, sunY: 0.3 }],
    ],
    fonts: { display: "var(--font-display), Georgia, serif", body: "var(--font-body), Georgia, serif", mono: SYSTEM.mono, note: "var(--font-body), Georgia, serif" },
  },
