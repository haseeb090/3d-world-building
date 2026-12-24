// What things are made of. A part of the world names its stuff as it names its colour:
//
//   b.box(2, 0.06, 0.9, { color: "#8a5a34", is: "wood" })
//   b.box(4, 3, 0.2, { color: "#b9b4aa", is: "brick", with: "#d8d2c4" })
//
// and is drawn with that stuff's grain, its bumps and its shine. The colour stays the part's own:
// a surface only says where it is lighter and darker, how rough it is and how it stands up.
// Each is a few lines of arithmetic, drawn once as the scene loads into one layer of a single
// texture (surfaces.js), so a wall of brick costs what a plain wall does, nothing is downloaded,
// and far off it blurs evenly instead of shimmering.
//
// This file is the list, as plain data: build.js reads it in the browser and in the tests.
//   span     metres of the thing one repeat of the pattern covers
//   rough    how rough it is, 0 a mirror to 1 chalk, and `vary` how far that wanders over it
//   bump     how far its bumps tip the light
//   dark, light   what the part's colour is multiplied by in its darkest and lightest places
//   metal    1 for bare metal
//   sheen    the soft bright edge of cloth
//   with     the second colour where the pattern has one (mortar, veins, chips), if the part
//            does not say: a multiple of the part's own
//   veined   that second colour runs through the first in veins, and is not a thing beside it
//   laid     it comes in courses or in one sheet, which run on from one part to the next
//   long     it has a grain, which runs up a post and not round it
//
// Any part may change them for itself: { is: "wood", rough: 0.3, bump: 0.5, size: 2 }, `size`
// drawing the pattern that many times larger.
export const SURFACES = {
  // Timber
  wood: { span: 0.9, rough: 0.5, vary: 0.22, bump: 0.35, dark: 0.52, light: 1.22, long: true },
  planks: { span: 1.6, rough: 0.46, vary: 0.24, bump: 0.6, dark: 0.45, light: 1.25, laid: true },
  bark: { span: 1.1, rough: 0.92, vary: 0.08, bump: 2.2, dark: 0.35, light: 1.3, long: true },
  // Metal
  brushed: { span: 0.5, rough: 0.32, vary: 0.16, bump: 0.16, dark: 0.88, light: 1.06, metal: 1 },
  polished: { span: 0.8, rough: 0.14, vary: 0.16, bump: 0.05, dark: 0.94, light: 1.03, metal: 1 },
  cast: { span: 0.25, rough: 0.56, vary: 0.18, bump: 0.7, dark: 0.75, light: 1.12, metal: 1 },
  hammered: { span: 0.3, rough: 0.26, vary: 0.12, bump: 1.5, dark: 0.82, light: 1.08, metal: 1 },
  patina: { span: 1.4, rough: 0.6, vary: 0.35, bump: 0.6, dark: 0.7, light: 1.1, with: 0.45 },
  painted: { span: 0.35, rough: 0.34, vary: 0.1, bump: 0.12, dark: 0.96, light: 1.03 },
  knurl: { span: 0.04, rough: 0.4, vary: 0.12, bump: 2.6, dark: 0.55, light: 1.15 },
  // Stone and what is poured or laid
  marble: { span: 1.9, rough: 0.16, vary: 0.1, bump: 0.05, dark: 0.96, light: 1.04, with: 0.42, veined: true },
  terrazzo: { span: 0.7, rough: 0.22, vary: 0.1, bump: 0.05, dark: 0.72, light: 1.24, with: 0.5 },
  concrete: { span: 2.6, rough: 0.72, vary: 0.2, bump: 0.55, dark: 0.74, light: 1.12 },
  shuttered: { span: 2.4, rough: 0.7, vary: 0.18, bump: 1.1, dark: 0.7, light: 1.12, laid: true },
  rock: { span: 3.2, rough: 0.88, vary: 0.12, bump: 2.6, dark: 0.45, light: 1.25 },
  paving: { span: 2.4, rough: 0.74, vary: 0.2, bump: 1.2, dark: 0.72, light: 1.16, with: 0.42, laid: true },
  cobble: { span: 1.3, rough: 0.6, vary: 0.3, bump: 2.4, dark: 0.62, light: 1.18, with: 0.3, laid: true },
  brick: { span: 1.8, rough: 0.86, vary: 0.1, bump: 1.6, dark: 0.68, light: 1.22, with: 1.5, laid: true },
  tiles: { span: 1.2, rough: 0.16, vary: 0.14, bump: 0.8, dark: 0.86, light: 1.1, with: 0.55, laid: true },
  asphalt: { span: 1.5, rough: 0.86, vary: 0.12, bump: 1.6, dark: 0.55, light: 1.4, laid: true },
  wet: { span: 5, rough: 0.52, vary: 0.95, bump: 1.1, dark: 0.55, light: 1.25, laid: true },
  plaster: { span: 2.2, rough: 0.88, vary: 0.1, bump: 0.42, dark: 0.9, light: 1.06 },
  clay: { span: 0.6, rough: 0.8, vary: 0.14, bump: 0.5, dark: 0.8, light: 1.12 },
  // Cloth, hide, paper
  linen: { span: 0.09, rough: 0.94, vary: 0.05, bump: 1.5, dark: 0.7, light: 1.14, sheen: 0.35 },
  twill: { span: 0.06, rough: 0.92, vary: 0.05, bump: 1.4, dark: 0.7, light: 1.12, with: 1.9, sheen: 0.25 },
  knit: { span: 0.12, rough: 0.96, vary: 0.03, bump: 2.4, dark: 0.55, light: 1.15, sheen: 0.45 },
  velvet: { span: 0.7, rough: 0.96, vary: 0.04, bump: 0.35, dark: 0.62, light: 1.2, sheen: 1 },
  carpet: { span: 0.3, rough: 0.98, vary: 0.02, bump: 2, dark: 0.6, light: 1.18, sheen: 0.4 },
  leather: { span: 0.16, rough: 0.5, vary: 0.18, bump: 1.1, dark: 0.62, light: 1.1 },
  paper: { span: 0.3, rough: 0.92, vary: 0.05, bump: 0.35, dark: 0.93, light: 1.03 },
  card: { span: 0.4, rough: 0.9, vary: 0.06, bump: 0.4, dark: 0.82, light: 1.08 },
  // The ground
  turf: { span: 2.2, rough: 0.96, vary: 0.04, bump: 0.6, dark: 0.62, light: 1.36 },
  soil: { span: 1.8, rough: 0.96, vary: 0.04, bump: 2.2, dark: 0.55, light: 1.3 },
  gravel: { span: 1.1, rough: 0.86, vary: 0.12, bump: 2.6, dark: 0.55, light: 1.35 },
  sand: { span: 1.8, rough: 0.94, vary: 0.05, bump: 1, dark: 0.82, light: 1.12 },
  snow: { span: 2.6, rough: 0.8, vary: 0.2, bump: 0.7, dark: 0.9, light: 1.04 },
  moss: { span: 0.7, rough: 0.98, vary: 0.02, bump: 2.6, dark: 0.42, light: 1.5, sheen: 0.35 },
  // Made things
  plastic: { span: 0.2, rough: 0.42, vary: 0.05, bump: 0.18, dark: 0.98, light: 1.02 },
  rubber: { span: 0.15, rough: 0.84, vary: 0.06, bump: 0.5, dark: 0.85, light: 1.08 },
  carbon: { span: 0.05, rough: 0.28, vary: 0.2, bump: 0.5, dark: 0.45, light: 1.6 },
  // Moving water's ripples, which style.js draws. A still sheet of water may wear them too (`can`)
  ripple: { span: 6, rough: 0.1, vary: 0, bump: 1, dark: 1, light: 1 },
  frost: { span: 0.5, rough: 0.62, vary: 0.3, bump: 0.6, dark: 0.92, light: 1.06 },
}

// The layers this site's texture has: each surface is given the next one the first time a part
// names it, so a world pays for what it is made of and nothing else.
const layers = []
export const usedSurfaces = () => layers
export const useSurface = (name) => layers.includes(name) || layers.push(name)

// What a part's options come to: the numbers its points carry into the material (build.js).
// `layer` 0 is no surface at all; `rough` 0 leaves the material's own; `metal` below 0 is sheen.
export function surfaceOf(options = {}) {
  const { is, size = 1 } = options
  if (is && !SURFACES[is]) throw new Error(`no surface called "${is}": there are ${Object.keys(SURFACES).join(", ")}`)
  const kind = is ? SURFACES[is] : {}
  if (is) useSurface(is)
  const sheen = options.sheen ?? kind.sheen ?? 0
  return {
    layer: is ? layers.indexOf(is) + 1 : 0,
    span: (kind.span ?? 1) * size,
    rough: options.rough ?? kind.rough ?? 0,
    metal: options.metal ?? kind.metal ?? -sheen,
    bump: options.bump ?? 1,
    dark: options.dark ?? kind.dark ?? 1,
    light: options.light ?? kind.light ?? 1,
    vary: options.vary ?? kind.vary ?? 0,
    colours: kind.veined ? 2 : kind.with ? 1 : 0,
    second: options.with ?? null,
    share: kind.with ?? 1,
    laid: options.laid ?? kind.laid ?? false,
    long: kind.long ?? false,
  }
}
