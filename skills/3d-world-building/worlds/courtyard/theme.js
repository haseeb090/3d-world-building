  lichen: {
    label: "Lichen",
    why: "Moss greens and weathered stone with a maple-red signal, in clear afternoon light. Quiet and outdoors: gardens, guest houses, a place to visit.",
    style: "matte",
    accent: "#c4402a", main: "#4f6a3d", deep: "#2c3a24", soft: "#d4dccb", tint: "#e7c37a", glass: "#8fa9a0",
    card: "#f1ece0", city: "#d8d2c2", ground: "#cfc9bb", ink: "#151a14", paper: "#efebe0", night: "#0c100b",
    // A clear afternoon: the sun a touch warm, to agree with the light the scan was captured
    // in, and cool shade and haze, so limewash reads grey-white and never peach.
    light: daybreak({ night: "#0a0e0c", dusk: "#2a3530", glow: "#ffc98a", sky: "#a9c1d3", haze: "#e1e6df", ink: "#1a1f18", shade: "#8a9a92" }).map(([u, look]) => [u, u === 1 ? { ...look, key: "#fff4e4" } : look]),
    fonts: { ...SYSTEM, note: SYSTEM.display },
  },
