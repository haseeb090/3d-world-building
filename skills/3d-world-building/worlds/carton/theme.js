  // A dark room, wet slate and one light through the tea. The accent is the colour of the blend on show.
  steep: {
    label: "Steep",
    why: "Near darkness with one warm light from behind. Tea, whisky, honey, perfume, oil: anything the light goes through.",
    style: "matte",
    accent: "#e0a13c", main: "#0c1f18", deep: "#060d0a", soft: "#c9b98f", tint: "#e9d9b0", glass: "#d9e8e0",
    card: "#0d1512", city: "#0b1210", ground: "#0b0f0e", ink: "#0a0f0c", paper: "#f0e4c8", night: "#040605",
    variants: {
      oolong: { accent: "#e0a13c" },
      jasmine: { accent: "#8fc78a" },
      breakfast: { accent: "#d9783a" },
    },
    light: [
      [0, {
        skyTop: "#020303", skyHorizon: "#050606", glow: "#0a0c0b", sun: "#050606", sunSize: 0.00002, stars: 0,
        key: "#ffe9cc", bounce: "#0a0d0c", fog: "#030404",
        light: 1, ambient: 0.3, glowLife: 1, ui: 0, sunY: 1.1,
      }],
      [1, {
        skyTop: "#020303", skyHorizon: "#050606", glow: "#0a0c0b", sun: "#050606", sunSize: 0.00002, stars: 0,
        key: "#ffe9cc", bounce: "#0a0d0c", fog: "#030404",
        light: 1, ambient: 0.3, glowLife: 1, ui: 0, sunY: 1.1,
      }],
    ],
    fonts: { display: 'var(--font-cormorant), "Times New Roman", serif', body: 'var(--font-alegreya), system-ui, "Segoe UI", sans-serif', mono: 'ui-monospace, "SFMono-Regular", Consolas, monospace', note: 'var(--font-cormorant), "Times New Roman", serif' },
  },
