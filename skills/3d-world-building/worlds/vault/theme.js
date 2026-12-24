  strongroom: {
    label: "Strongroom",
    why: "Blue steel and brass, nearly dark, then ivory light. Heavy, exact and calm: security, infrastructure, banks, anything that has to be trusted before it is opened.",
    style: "matte",
    accent: "#e3b057", main: "#41566d", deep: "#22303d", soft: "#cfd9e2", tint: "#ffe3b3", glass: "#8fb0cc",
    card: "#efe8da", city: "#8f989f", ground: "#7d8185", ink: "#15191d", paper: "#f4eee2", night: "#06080a",
    button: ["#cdd5db", "#13171b"],
    // Four lights, and the ride slides from one to the next as the door swings and is gone through
    // (home.js `daylight`): the room with the door shut; the same room, still dark above, with the
    // gallery's light let out across its floor; the gallery; and the gallery turned down, so that the
    // key in its box is the brightest thing there.
    light: [
      [0, {
        skyTop: "#0a0f14", skyHorizon: "#0c1218", glow: "#0c1218", sun: "#0c1218", sunSize: 0.00002, stars: 0,
        key: "#ffe0ae", bounce: "#07090b", fog: "#0b1016", light: 0, ambient: 0.35, glowLife: 0, ui: 0, sunY: 0.22,
      }],
      [0.5, {
        skyTop: "#5d6b78", skyHorizon: "#77808a", glow: "#8d8f8e", sun: "#fff7df", sunSize: 0.00002, stars: 0,
        key: "#fff5da", bounce: "#8e8875", fog: "#8f8d88", light: 2.5, ambient: 0.5, glowLife: 1, ui: 1, sunY: 0.22,
      }],
      [0.8, {
        skyTop: "#b4ad9b", skyHorizon: "#cec6b1", glow: "#cec6b1", sun: "#fff7df", sunSize: 0.00002, stars: 0,
        key: "#fff5da", bounce: "#8e8875", fog: "#d2ccb9", light: 2.2, ambient: 0.7, glowLife: 1, ui: 1, sunY: 0.22,
      }],
      [1, {
        skyTop: "#898579", skyHorizon: "#a29c8a", glow: "#a29c8a", sun: "#fff7df", sunSize: 0.00002, stars: 0,
        key: "#fff2d2", bounce: "#5e594c", fog: "#a7a090", light: 0.85, ambient: 0.5, glowLife: 1, ui: 1, sunY: 0.22,
      }],
    ],
    fonts: { ...SYSTEM, display: "var(--font-display), system-ui, sans-serif", body: "var(--font-display), system-ui, sans-serif", note: "var(--font-display), system-ui, sans-serif" },
  },
