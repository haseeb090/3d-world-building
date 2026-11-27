// The light along the journey: a run of "looks", each the sky, the sun, the fill, the haze and
// the model's edge ink at one hour. The stops are the theme's (theme.js). A look never holds the
// colour of a thing: things keep their own paint and only the light on them changes.
import { THEME } from "./theme.js"

export const PALETTES = {
  journey: { id: "journey", label: THEME.label, stops: THEME.light },
}
export const PALETTE_ORDER = ["journey"]

const NUMERIC = ["sunSize", "stars", "light", "ambient", "glowLife", "ui", "sunY"]
export const LOOK_COLOURS = Object.keys(THEME.light[0][1]).filter((key) => !NUMERIC.includes(key))
export const LOOK_NUMBERS = NUMERIC

// Where the light stands at journey progress u (0..1): the two looks to blend and how far. The
// site has one run of light, so whatever id is asked for gets it.
export function lookAt(id, u) {
  const stops = (PALETTES[id] || PALETTES.journey).stops
  if (stops.length === 1 || u <= stops[0][0]) return { from: stops[0][1], to: stops[0][1], mix: 0 }
  for (let index = 1; index < stops.length; index++) {
    if (u <= stops[index][0]) {
      const [start, from] = stops[index - 1]
      const [end, to] = stops[index]
      return { from, to, mix: (u - start) / (end - start) }
    }
  }
  const last = stops[stops.length - 1][1]
  return { from: last, to: last, mix: 0 }
}

export function lookNumber(id, u, key) {
  const { from, to, mix } = lookAt(id, u)
  return from[key] + (to[key] - from[key]) * mix
}
