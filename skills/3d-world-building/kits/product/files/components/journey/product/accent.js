// The page's accent follows the flavour on show. A theme may carry `variants`: for each variant
// of the product that leads the page (`accent: true` in PRODUCTS), the theme names it takes
// there, usually its accent:
//
//   variants: { citrus: { accent: "#f2c230" }, mint: { accent: "#3fbf8a" } }
//
// They are written through themeCss, as the theme itself is, onto the page's root, so every
// colour still comes from theme.js and the button and links stay readable. A variant the theme
// does not name leaves the theme as it is.
import { THEME, themeCss } from "../theme"

const read = (theme) => Object.fromEntries(themeCss(theme).split(";").map((pair) => pair.split(/:(.*)/s).slice(0, 2)))
let base = null
let shown
export function showVariant(id) {
  if (typeof document === "undefined" || id === shown || !THEME.variants) return
  shown = id
  base = base || read(THEME)
  const root = document.documentElement
  const now = THEME.variants[id] ? read({ ...THEME, ...THEME.variants[id] }) : base
  for (const [name, value] of Object.entries(now)) {
    if (value !== base[name]) root.style.setProperty(name, value)
    else root.style.removeProperty(name)
  }
}
