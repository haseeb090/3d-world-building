// The site's look, in one place: its colours, the light along the journey, its fonts. Everything
// that draws reads from here: how the world is shaded (world/style.js), the sky and light
// (light.js), and the page's own colours (written out as CSS variables by app/layout.js).
//
// The themes below are placeholders to start from. A real site's theme is designed from its own
// brief: its brand colours where it has them, its subject and the mood it is after where it does
// not. Add each candidate here, compare them on the page (the bar at the foot of the page, or
// ?theme=name), and when one is chosen delete the rest and the picker.
//
// Plain JavaScript with no imports, so the tests can load it in Node.

const channels = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))
const toHex = (rgb) => "#" + rgb.map((value) => Math.round(Math.min(255, Math.max(0, value))).toString(16).padStart(2, "0")).join("")
// A colour part of the way from one to another.
export const mix = (from, to, amount) => {
  const a = channels(from)
  const b = channels(to)
  return toHex(a.map((value, index) => value + (b[index] - value) * amount))
}

// How well two colours read against each other, 1 to 21 (WCAG): body text wants 4.5 or more.
export function contrast(one, other) {
  const light = (hex) => {
    const [r, g, b] = channels(hex).map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [high, low] = [light(one), light(other)].sort((a, b) => b - a)
  return (high + 0.05) / (low + 0.05)
}

// A theme's light is a run of stops, each at a point u from 0 to 1, and each stop a "look": the
// sky, the sun, the fill light and the haze at one hour. A look never holds the colour of a
// thing: things keep their own paint and only the light changes. A journey's `daylight` says
// where along the theme's stops a page stands, and the page's tone follows the look's `ui`.
//
// daybreak() is a helper that writes such a run from seven colours. Its four stops (night at 0,
// first light at 0.38, dawn at 0.66, day at 1) and the numbers in them are this helper's
// starting curve, not what the stops mean: a theme may pass its colours through it, replace it
// with stops of its own, or write its looks by hand (as `void` does, below).
//   night, dusk   the top of the night sky, and its horizon
//   glow          first light on the horizon
//   sky, haze     the top of the day sky, and its horizon
//   ink           accepted and not used: no look carries an edge colour any more
//   shade         what colours the shadows by day
export function daybreak({ night, dusk, glow, sky, haze, ink, shade }) {
  const white = "#ffffff"
  return [
    [0, {
      skyTop: night, skyHorizon: dusk, glow: mix(dusk, glow, 0.25), sun: mix(white, dusk, 0.1), sunSize: 0.0011, stars: 1,
      key: mix(dusk, white, 0.25), bounce: mix(night, dusk, 0.3), fog: mix(night, dusk, 0.55),
      light: 1.5, ambient: 1, glowLife: 1, ui: 0, sunY: 0.5,
    }],
    [0.38, {
      skyTop: mix(night, dusk, 0.5), skyHorizon: mix(dusk, sky, 0.45), glow, sun: mix(white, glow, 0.25), sunSize: 0.0016, stars: 0.45,
      key: mix(dusk, white, 0.5), bounce: mix(night, dusk, 0.7), fog: mix(dusk, sky, 0.25),
      light: 1, ambient: 0.9, glowLife: 0.7, ui: 0, sunY: 0.04,
    }],
    [0.66, {
      skyTop: mix(sky, dusk, 0.2), skyHorizon: mix(haze, glow, 0.25), glow: mix(glow, white, 0.4), sun: mix(white, glow, 0.1), sunSize: 0.0026, stars: 0,
      key: mix(white, glow, 0.08), bounce: mix(sky, shade, 0.5), fog: mix(haze, sky, 0.15),
      light: 2.1, ambient: 0.56, glowLife: 0.25, ui: 1, sunY: 0.15,
    }],
    [1, {
      skyTop: sky, skyHorizon: haze, glow: mix(haze, white, 0.5), sun: white, sunSize: 0.0018, stars: 0,
      key: white, bounce: mix(sky, shade, 0.35), fog: haze,
      light: 1.7, ambient: 0.56, glowLife: 0.12, ui: 1, sunY: 0.3,
    }],
  ]
}

const SYSTEM = { display: 'system-ui, "Segoe UI", "Helvetica Neue", sans-serif', mono: 'ui-monospace, "SFMono-Regular", Consolas, monospace' }

// A theme:
//   label    its name in the picker, in a word or two. The picker marks the default itself, so
//            no "(recommended)" here. `why` is the line that says what it is for.
//   style    how things in the world are shaded: "matte", "faceted" or "toon" (world/style.js)
//   accent   the signal colour, for links and the primary button, kept exact (a brand's own
//            colour stays the brand's). The button's text is ink or paper, whichever reads
//            better on it (onAccent); where neither reads at 4.5:1, a mid-tone brand colour, the
//            button alone is taken lighter or darker until it does (button, below), and so is a
//            link on a dark panel.
//   main, deep, soft, tint
//            the brand's own colours, strong to pale: the page's quieter marks (the notes'
//            pen is main by day, soft by night), and paints for a world.
//   card, city, glass, ground
//            paints a world may build with: the surfaces of built things, structures seen
//            together or far off, glazing, and the ground. A world of real places (a valley,
//            a temple, a cafe) mostly has colours of its own (world.js), and takes only a few.
//   ink, paper   the page's dark and light: copy, panels, the header
//   night    the page's background before the scene is up, and where WebGL is not to be had
//   light    the journey's light (daybreak, above, or stops written by hand)
//   fonts    CSS font-family values: `display` for headings, `body` for running text (display
//            where it is not given), `mono` for labels. `note` is the notes pinned to the scene;
//            a handwriting font there changes the site's character a great deal, so it is a
//            choice, not a default.
export const THEMES = {
  slate: {
    label: "Slate",
    why: "Neutral graphite with one amber signal. Takes no side: a placeholder until the brief has a palette.",
    style: "matte",
    accent: "#ffc14a", main: "#5b7083", deep: "#34434f", soft: "#c8d3dc", tint: "#f3e3c0", glass: "#6f8ea6",
    card: "#e6ecf2", city: "#c3ccd5", ground: "#e6e6df", ink: "#15191d", paper: "#dce4ed", night: "#0b0f13",
    light: daybreak({ night: "#070a0d", dusk: "#22303c", glow: "#ffcf87", sky: "#b9cadb", haze: "#eceff0", ink: "#1b2126", shade: "#7f8fa3" }),
    fonts: { ...SYSTEM, note: SYSTEM.display },
  },
  meadow: {
    label: "Meadow",
    why: "Greens with a pale yellow signal, in clear morning light. Outdoors and growing: land, health, climate, travel.",
    style: "matte",
    accent: "#f5e663", main: "#3f7d5a", deep: "#235039", soft: "#cfe5d2", tint: "#ffd9a0", glass: "#5fa37c",
    card: "#f8f9f2", city: "#dfe6d8", ground: "#e7ecdd", ink: "#121c16", paper: "#f1f4e8", night: "#07110c",
    light: daybreak({ night: "#050d09", dusk: "#1d4a35", glow: "#fff0a0", sky: "#9fcbe6", haze: "#eaf3ea", ink: "#17231b", shade: "#7fa890" }),
    fonts: { ...SYSTEM, note: SYSTEM.display },
  },
  cedar: {
    label: "Cedar",
    why: "Dark timber greens with a lantern-gold signal, lit like late afternoon. Quiet and made with care: heritage, craft, hospitality.",
    style: "faceted",
    accent: "#ffd27a", main: "#3d5a4c", deep: "#22352d", soft: "#cfdccf", tint: "#f2c9a0", glass: "#8fb3a8",
    card: "#f5f1e6", city: "#ddd8c8", ground: "#d9d4c2", ink: "#161a17", paper: "#f2eee2", night: "#0a100d",
    light: daybreak({ night: "#080d10", dusk: "#27384a", glow: "#ffb98a", sky: "#b3c7d8", haze: "#f1e8d8", ink: "#1b201c", shade: "#8296a3" }),
    fonts: { ...SYSTEM, note: SYSTEM.display },
  },
  roast: {
    label: "Roast",
    why: "Coffee browns and cream with a warm yellow signal. Close and friendly: food, retail, a neighbourhood business.",
    style: "matte",
    accent: "#ffc857", main: "#7a4b32", deep: "#4a2c1e", soft: "#e7d5c3", tint: "#f3e2b6", glass: "#b9cdd2",
    card: "#faf5ec", city: "#e8dccb", ground: "#e4d6c2", ink: "#1c1410", paper: "#f7efe3", night: "#120c09",
    light: daybreak({ night: "#0d0907", dusk: "#3b2a22", glow: "#ffc98a", sky: "#bfd0dc", haze: "#f4ecdf", ink: "#221812", shade: "#a48f80" }),
    fonts: { ...SYSTEM, note: SYSTEM.display },
  },
  tide: {
    label: "Tide",
    why: "Sea blues with a buoy-orange signal, drawn in flat illustrated light. Bright and open: travel, shipping, the coast.",
    style: "toon",
    accent: "#ffb454", main: "#2f6f8f", deep: "#1c4a60", soft: "#bfdbe6", tint: "#ffd6a8", glass: "#7fb3c9",
    card: "#fbfaf5", city: "#dfe5e3", ground: "#e3e6de", ink: "#10202a", paper: "#f2f5f2", night: "#071722",
    light: daybreak({ night: "#061420", dusk: "#1b4660", glow: "#ffcf8a", sky: "#8fc6ea", haze: "#eef5f2", ink: "#14242c", shade: "#6f9db5" }),
    fonts: { ...SYSTEM, note: SYSTEM.display },
  },
  lamplight: {
    label: "Lamplight",
    why: "Indigo dusk with a mint signal, for places seen after dark and lit from within. Evening and nightlife: music, food, a city's streets.",
    style: "matte",
    accent: "#9ee6c8", main: "#4a4f7a", deep: "#2a2d4a", soft: "#cfd0e6", tint: "#ffd49a", glass: "#ffd58a",
    card: "#ece6dc", city: "#cfc8bd", ground: "#55565c", ink: "#14121c", paper: "#f3f0ea", night: "#0a0a14",
    light: daybreak({ night: "#05060f", dusk: "#1f2350", glow: "#ff9d6b", sky: "#9fb4d8", haze: "#e9e5dc", ink: "#1b1a22", shade: "#7d7f9e" }),
    fonts: { ...SYSTEM, note: SYSTEM.display },
  },
  // One look, written by hand: the light never changes, because in orbit there is no hour. The
  // sky is black with stars, the sun is hard and white, and the shadows are nearly black.
  void: {
    label: "Void",
    why: "Black with an ice-blue signal and one hard sun. Precise and technical: space, deep technology, research.",
    style: "matte",
    accent: "#a6e3ff", main: "#8a96a8", deep: "#4b5566", soft: "#d9e0ea", tint: "#ffcf7a", glass: "#3a5a7a",
    card: "#f2f3f5", city: "#c9cdd4", ground: "#1a1d24", ink: "#0b0f16", paper: "#eef2f6", night: "#000000",
    light: [[0, {
      skyTop: "#000000", skyHorizon: "#03050b", glow: "#0d1626", sun: "#ffffff", sunSize: 0.0012, stars: 1,
      key: "#ffffff", bounce: "#06080e", fog: "#000000",
      light: 2.4, ambient: 0.22, glowLife: 0.85, ui: 0, sunY: 0.32,
    }]],
    fonts: { ...SYSTEM, note: SYSTEM.display },
  },
  // One look, written by hand: a network has no hour. Green-black haze that things fade into
  // with distance, a pale key light that only shapes the hulls, and the world's own lamps doing
  // the rest; no sun shows at all (sunSize: 0). The signal is the colour of the message.
  ember: {
    label: "Ember",
    why: "Green-black haze with amber lamps and one coral signal, lit from within. Things that move between parties: data, infrastructure, AI, developer tools.",
    style: "matte",
    accent: "#ff9670", main: "#5e7a70", deep: "#2c3d37", soft: "#d3ddd7", tint: "#ffc47a", glass: "#ffb04a",
    card: "#f3eee5", city: "#c9c4b9", ground: "#141b19", ink: "#0c1110", paper: "#efeae0", night: "#070b0a",
    light: [[0, {
      skyTop: "#020504", skyHorizon: "#12221d", glow: "#18201a", sun: "#0a1310", sunSize: 0, stars: 0,
      key: "#e4ece4", bounce: "#0a1311", fog: "#11201b",
      light: 2.0, ambient: 0.6, glowLife: 0.9, ui: 0, sunY: 0.42,
    }]],
    fonts: { ...SYSTEM, note: SYSTEM.mono },
  },
  // One look, written by hand: under water there is no hour and no sky. The light comes from high
  // overhead and is scattered all round, so the fill is strong and the shadows fall straight down;
  // the water closes in blue, and above the eye it brightens toward the surface.
  fathom: {
    label: "Fathom",
    why: "Deep sea blues with a coral signal, under light that comes down from the surface. Calm and deep: ocean causes, diving, marine research.",
    style: "matte",
    accent: "#ff9e80", main: "#2c6c86", deep: "#163f52", soft: "#c4dde2", tint: "#ffd3b0", glass: "#6fb0c0",
    card: "#f3f6f4", city: "#d5dedd", ground: "#d8ccaa", ink: "#08161d", paper: "#eef3f2", night: "#04121a",
    light: [[0, {
      skyTop: "#4a9cb5", skyHorizon: "#135a76", glow: "#000000", sun: "#d8f2f2", sunSize: 0.012, stars: 0,
      key: "#e4eef0", bounce: "#24585f", fog: "#135a76",
      light: 1.1, ambient: 1, glowLife: 0.85, ui: 0, sunY: 1.4,
    }]],
    fonts: { ...SYSTEM, note: SYSTEM.display },
  },
  // Daylight through a roof, and a hall whose own lamps burn all day: by day a thing's own light
  // keeps more than half its strength (glowLife), where daybreak() alone would fade it to a tenth.
  shift: {
    label: "Shift",
    why: "Concrete and painted steel with a signal-orange accent, in high daylight through the roof, the hall's own lamps burning all day. Made and moved: manufacturing, logistics, hardware, software for operations.",
    style: "matte",
    accent: "#ff8f45", main: "#4d6070", deep: "#2b3843", soft: "#cdd5da", tint: "#ffd7ae", glass: "#9db4c2",
    card: "#f5f5f2", city: "#d8dad6", ground: "#c9c8c2", ink: "#121619", paper: "#eef0ee", night: "#0c1013",
    light: daybreak({ night: "#090d11", dusk: "#26313b", glow: "#ffc08a", sky: "#b4c3cf", haze: "#ebe4d7", ink: "#1a1f23", shade: "#8a8f96" }).map(([u, look]) => [u, { ...look, glowLife: Math.max(look.glowLife, 0.55) }]),
    fonts: { ...SYSTEM, note: SYSTEM.mono },
  },
  // Two looks written by hand: the blue hour, and the night it turns into. Either way the sun is
  // the lamp's light (warm, high, from the lamp's side of the desk), the sky shows only in the
  // window, and what fills the shadows is the evening's blue.
  walnut: {
    label: "Walnut",
    why: "Walnut, paper and brass under a warm lamp, with a blue evening in the window. Close and personal: a writer, a designer, a consultant, a personal site.",
    style: "matte",
    accent: "#f2c46f", main: "#6e4a32", deep: "#3d2a1e", soft: "#e6d8c3", tint: "#f6e3bd", glass: "#7f9bbd",
    card: "#f7f1e6", city: "#d9cfbf", ground: "#4a3527", ink: "#161921", paper: "#f5eee2", night: "#0b111c",
    light: [
      [0, {
        skyTop: "#060b16", skyHorizon: "#17243b", glow: "#2b2a2a", sun: "#0a1120", sunSize: 0.00002, stars: 0.7,
        key: "#ffc684", bounce: "#3a2416", fog: "#0c1422",
        light: 0.95, ambient: 0.32, glowLife: 1, ui: 0, sunY: 1.35,
      }],
      [1, {
        skyTop: "#1a2f55", skyHorizon: "#7b93b5", glow: "#c98d62", sun: "#2b4572", sunSize: 0.00002, stars: 0.1,
        key: "#ffca8c", bounce: "#3c2818", fog: "#1f2d45",
        light: 0.95, ambient: 0.5, glowLife: 0.9, ui: 0, sunY: 1.35,
      }],
    ],
    fonts: { display: 'ui-serif, "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif', mono: SYSTEM.mono, note: 'ui-serif, "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif' },
  },
  fern: {
    label: "Fern",
    why: "Botanical plates on warm paper, with fern-green ink and light filtered through pale glass.",
    style: "matte",
    accent: "#d4df85", main: "#355e4b", deep: "#244638", soft: "#d2e1c5", tint: "#f1d3a0", glass: "#a6d4c8",
    card: "#f7f2df", city: "#c6d7bc", ground: "#bcb59b", ink: "#192e25", paper: "#f5f1dc", night: "#11251e",
    light: [[0, {
      skyTop: "#a6cfc7", skyHorizon: "#e3e7c8", glow: "#d9d4a5", sun: "#fff0cc", sunSize: 0.001, stars: 0,
      key: "#fff0ce", bounce: "#b3c7a4", fog: "#d2dfc7",
      light: 1.65, ambient: 0.95, glowLife: 0.15, ui: 1, sunY: 0.88,
    }]],
    fonts: { ...SYSTEM, display: 'Georgia, "Times New Roman", serif', note: SYSTEM.mono },
  },
  alpenglow: {
    label: "Alpenglow",
    why: "An alpine railway poster. Vermilion enamel and warm cream stand out against blue rock and spruce.",
    style: "faceted",
    accent: "#ff9776", main: "#803b29", deep: "#203a42", soft: "#ebd6af", tint: "#e79a76", glass: "#9cc4c8",
    card: "#f8edd9", city: "#cba680", ground: "#54765b", ink: "#182e32", paper: "#fff4df", night: "#102a32",
    light: [[0, {
      skyTop: "#5898b3", skyHorizon: "#dfded2", glow: "#f4c59c", sun: "#fff1d8", sunSize: 0.0013, stars: 0,
      key: "#ffe6c2", bounce: "#a9c9dc", fog: "#c5d6d9",
      light: 1.8, ambient: 0.83, glowLife: 0.24, ui: 1, sunY: 0.58,
    }]],
    fonts: { ...SYSTEM, display: 'Bahnschrift, "Franklin Gothic Medium", "Arial Narrow", system-ui, sans-serif', note: SYSTEM.mono },
  },
  velvet: {
    label: "Velvet",
    why: "Ruby upholstery, jade plaster and opal lamps. Pale programme paper keeps the lettering clear against the evening sky.",
    style: "matte",
    accent: "#9ce0d0", main: "#275f61", deep: "#213c48", soft: "#e7e8d7", tint: "#d77d89", glass: "#79b8b2",
    card: "#e8efe8", city: "#78a19b", ground: "#556675", ink: "#172e36", paper: "#f7f7ed", night: "#102b36",
    light: [[0, {
      skyTop: "#326693", skyHorizon: "#96becf", glow: "#bdd4d6", sun: "#ffeedc", sunSize: 0, stars: 0,
      key: "#fff7ea", bounce: "#d6e2df", fog: "#809fa8",
      light: 1.38, ambient: 1.23, glowLife: 0.9, ui: 0, sunY: 0.75,
    }]],
    fonts: { ...SYSTEM, display: '"Bodoni MT", Didot, Georgia, "Times New Roman", serif', note: SYSTEM.mono },
  },
}

// The theme the site ships with. `new-site.cjs --theme name` writes this line.
export const DEFAULT_THEME = "slate"

// While themes are being compared, one can be asked for with ?theme=name, and the picker keeps
// the choice for the visit. A world's colours and its shading are fixed when the page loads,
// which is why a change of theme reloads the page.
export const STORE = "journey-theme"
function asked() {
  if (typeof window === "undefined") return null
  try {
    return new URLSearchParams(window.location.search).get("theme") || window.sessionStorage.getItem(STORE)
  } catch {
    return null
  }
}
export const THEME_ID = THEMES[asked()] ? asked() : DEFAULT_THEME
export const THEME = THEMES[THEME_ID]

// The theme's paints, for a world that builds with the brand's own colours: import { PAINT }.
export const PAINT = (({ card, city, accent, ink, main, deep, soft, tint, glass, ground }) => ({ card, city, accent, ink, main, deep, soft, tint, glass, ground }))(THEME)

// The text set on the accent (the primary button): ink or paper, whichever reads better on it.
export const onAccent = ({ accent, ink, paper }) => (contrast(ink, accent) >= contrast(paper, accent) ? ink : paper)

// A theme as CSS variables, for the page: the stylesheets hold no colour of their own.
const triplet = (hex) => channels(hex).join(" ")
// A colour taken toward another until it reads against a ground.
const readable = (colour, toward, ground, least = 4.5) => {
  let out = colour
  for (let step = 1; step <= 10 && contrast(out, ground) < least; step++) out = mix(colour, toward, step / 10)
  return out
}

// The primary button, [fill, text]: the accent with ink or paper on it, the fill taken away from
// its text only as far as reading needs.
export function button(theme) {
  const on = onAccent(theme)
  return [readable(theme.accent, on === theme.ink ? theme.paper : theme.ink, on), on]
}
export function themeCss(theme) {
  const { accent, main, soft, ink, paper, night, light, fonts } = theme
  const [fill, onFill] = button(theme)
  const ink2 = mix(ink, paper, 0.08)
  const paper2 = mix(paper, "#ffffff", 0.4)
  const first = light[0][1]
  const last = light[light.length - 1][1]
  const set = {
    "--j-accent": accent,
    "--j-accent-rgb": triplet(accent),
    "--j-button": fill,
    "--j-on-button": onFill,
    "--j-accent-deep": readable(mix(accent, ink, 0.45), ink, paper),
    "--j-accent-light": readable(accent, paper, ink2),
    "--j-main": main,
    "--j-main-rgb": triplet(main),
    "--j-main-deep": readable(mix(main, ink, 0.2), ink, paper2),
    "--j-soft-rgb": triplet(soft),
    "--j-ink": ink,
    "--j-ink-rgb": triplet(ink),
    "--j-ink-2": ink2,
    "--j-ink-2-rgb": triplet(ink2),
    "--j-ink-3": mix(ink, paper, 0.18),
    "--j-ink-muted": readable(mix(ink, paper, 0.42), ink, paper),
    "--j-paper": paper,
    "--j-paper-rgb": triplet(paper),
    "--j-paper-2": paper2,
    "--j-paper-2-rgb": triplet(paper2),
    "--j-paper-3": mix(paper, ink, 0.14),
    "--j-paper-muted": readable(mix(paper, ink, 0.38), paper, ink2),
    "--j-night": night,
    "--j-night-rgb": triplet(night),
    // What stands behind the canvas until the scene is up: the sky of the hour, as a gradient.
    "--j-veil-0": mix(first.skyTop, first.skyHorizon, 0.5),
    "--j-veil-1": first.skyHorizon,
    "--j-veil-2": mix(first.skyHorizon, "#ffffff", 0.12),
    "--j-veil-day-0": last.skyTop,
    "--j-veil-day-1": mix(last.skyTop, last.skyHorizon, 0.6),
    "--j-veil-day-2": last.skyHorizon,
    "--display": fonts.display,
    "--body": fonts.body || fonts.display,
    "--mono": fonts.mono,
    "--j-note-font": fonts.note,
  }
  return Object.entries(set).map(([name, value]) => `${name}:${value}`).join(";")
}

// Every theme's variables: the shipped one on :root, the rest for when they are asked for.
export const themeStyles = () => [`:root{${themeCss(THEMES[DEFAULT_THEME])}}`, ...Object.entries(THEMES).filter(([id]) => id !== DEFAULT_THEME).map(([id, theme]) => `:root[data-theme="${id}"]{${themeCss(theme)}}`)].join("\n")
