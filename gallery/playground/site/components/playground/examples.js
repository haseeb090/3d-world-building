// What each form wears until a label is dropped: the can its own example's, the others an invented one
// of their own shape. `size` in pixels, the colour that leads it (0 to 255) and the colours of its top
// and foot are what the page reads from a dropped picture (Playground.js readPicture), read beforehand,
// so the page is right before any picture is loaded.
const EXAMPLES = {
  can: { url: "/product/citrus.webp", name: "the can example’s Lemon & Lime label", size: [2080, 1000], colour: [249, 216, 41], top: null, foot: null },
  bottle: { name: "an invented wine label", size: [1900, 700], colour: [106, 43, 52], top: "#6a2b34", foot: "#6a2b34" },
  jar: { name: "an invented jam label", size: [1100, 700], colour: [79, 42, 101], top: "#3c1d51", foot: "#5d2f7b" },
  tube: { name: "an invented hand cream", size: [1100, 1260], colour: [36, 119, 109], top: "#e9efe6", foot: "#1b7168" },
  pouch: { name: "an invented coffee", size: [2800, 2200], colour: [17, 59, 49], top: "#113b31", foot: "#113b31" },
  card: { name: "an invented library card", size: [1712, 540], colour: [197, 126, 58], top: "#c8803b", foot: "#c8803b" },
  box: { name: "an invented tea carton", size: [2800, 2500], colour: [199, 71, 44], top: "#c7452a", foot: "#c7452a" },
  phone: { name: "an invented tide table", size: [1290, 2794], colour: [14, 57, 67], top: "#0e3f4a", foot: "#0d2c2f" },
  tablet: { name: "an invented garden page", size: [1615, 2296], colour: [133, 171, 126], top: "#baceb5", foot: "#f2efe7" },
  laptop: { name: "an invented record shop", size: [2860, 1790], colour: [223, 86, 46], top: "#e4572e", foot: "#e4572e" },
}
for (const [form, example] of Object.entries(EXAMPLES)) Object.assign(example, { url: example.url || `/labels/${form}.webp`, own: false, drops: 0 })
export default EXAMPLES
