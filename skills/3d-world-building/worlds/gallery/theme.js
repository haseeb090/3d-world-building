  gallery: {
    label: "Gallery",
    why: "Daylight on plaster and oak, with ultramarine kept for the paint and a red that is only ever light. Quiet and exact: a museum, a gallery, an auction house, an architect.",
    style: "matte",
    accent: "#e5431c", main: "#23348f", deep: "#141c4f", soft: "#d5d9e4", tint: "#e2b03a", glass: "#a9bccb",
    card: "#efeae0", city: "#d9d2c4", ground: "#a9814f", ink: "#0b0b0d", paper: "#f4f0e7", night: "#0b0b0d",
    // One day, and how much of it is let in: [u, sun, sky, the skylights' glow, the type (0 light, 1 dark),
    // what the ground outside gives back, and what else]. Lights that differ only in that ground are pairs:
    // going from one to the other has the light in the rooms worked out again (world/Works.js).
    light: [
      [0, 0.34, 0.16, 0.2, 0, "#000000"], [0.02, 0.34, 0.16, 0.2, 0, "#2a2a2a"], // in the dark room, facing its light
      [0.2, 1.5, 0.45, 1, 0, "#000000"], [0.22, 1.5, 0.45, 1, 0, "#2a2a2a"], // and turned round to its door
      [0.5, 0.2, 0.16, 0.12, 0, "#4c4438", { skyTop: "#43618a", skyHorizon: "#7f93a6", glow: "#9a958a", key: "#ffe9c4" }], // gone in, for the paint
      [0.8, 0.95, 0.52, 0.6, 0, "#3b372f", { skyTop: "#5c81b2", skyHorizon: "#b4c1cc", glow: "#cbc5b8" }],
      [0.98, 1.5, 0.8, 1, 1, "#2a2a2a", { fog: "#dfe3e4" }], [1, 1.5, 0.8, 1, 1, "#6b604f", { fog: "#dfe3e4" }], // day in the halls
    ].map(([u, light, ambient, glowLife, ui, bounce, more]) => [u, {
      skyTop: "#6f9bd0", skyHorizon: "#dbe6ee", glow: "#f3ecdb", sun: "#ffffff", sunSize: 0.0012, stars: 0,
      key: "#fff0d6", bounce, fog: "#101012", light, ambient, glowLife, ui, sunY: 0.5, ...more,
    }]),
    fonts: { display: "var(--font-display), system-ui, sans-serif", body: "var(--font-body), system-ui, sans-serif", mono: SYSTEM.mono, note: "var(--font-body), system-ui, sans-serif" },
  },
