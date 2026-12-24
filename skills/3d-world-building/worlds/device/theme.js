  // One night by the sea: ink blue overhead, the last light cold and green on the horizon, and a
  // single warm lamp. The accent follows the screen on show: the buoy's amber, sea green, white.
  neap: {
    label: "Neap",
    why: "The sea at the blue hour, black wet stone and one amber lamp. Apps, devices, anything whose screen is the light in the picture.",
    style: "matte",
    accent: "#ffb648", main: "#1c6f78", deep: "#0b2f3f", soft: "#bfe0df", tint: "#ffe1a8", glass: "#8fc0c4",
    card: "#eef6f6", city: "#33505c", ground: "#0c1a22", ink: "#07151e", paper: "#f1f8f8", night: "#040b12",
    variants: {
      tide: { accent: "#ffb648" },
      shore: { accent: "#6fdcc0" },
      week: { accent: "#dcecf4" },
    },
    // Three hours of one night, first light at 0, dusk at a half, the dark at 1. `ui: 0` in all of
    // them: light type on the sea.
    light: [
      [0, {
        skyTop: "#081c33", skyHorizon: "#285c72", glow: "#b4ddd4", sun: "#9ad6cf", sunSize: 0, stars: 0.15,
        key: "#a9dcd8", bounce: "#0a1c22", fog: "#1d4857", light: 0.7, ambient: 0.62, glowLife: 1, ui: 0, sunY: 0.07,
      }],
      [0.5, {
        skyTop: "#030b1a", skyHorizon: "#17415f", glow: "#7fb4c0", sun: "#8fc4da", sunSize: 0, stars: 0.5,
        key: "#9cc8de", bounce: "#07131c", fog: "#0f3044", light: 0.55, ambient: 0.5, glowLife: 1, ui: 0, sunY: 0.06,
      }],
      [1, {
        skyTop: "#01040c", skyHorizon: "#0b2540", glow: "#2b5f78", sun: "#6f9ab8", sunSize: 0, stars: 1,
        key: "#86abc6", bounce: "#040a10", fog: "#081826", light: 0.32, ambient: 0.36, glowLife: 1, ui: 0, sunY: 0.06,
      }],
    ],
    fonts: { display: "var(--font-neap), system-ui, sans-serif", body: 'var(--font-neap), system-ui, "Segoe UI", sans-serif', mono: 'ui-monospace, "SFMono-Regular", Consolas, monospace', note: "var(--font-neap), system-ui, sans-serif" },
  },
