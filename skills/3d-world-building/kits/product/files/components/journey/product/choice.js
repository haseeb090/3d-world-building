// The visitor's own choice of a product's picture (a flavour, a blend, a colourway). The page
// offers it with <Variants> (product/Variants.js); the scene shows it wherever the journey's pose
// lets the visitor choose (`pick: 1`), in place of the picture the ride would show there.
const chosen = new Map()
const watchers = new Set()

export const choiceOf = (product) => chosen.get(product)

export function choose(product, variant) {
  if (chosen.get(product) === variant) return
  chosen.set(product, variant)
  watchers.forEach((watcher) => watcher())
}

export function watchChoice(watcher) {
  watchers.add(watcher)
  return () => watchers.delete(watcher)
}

// One of a range standing by the lead product (`beside: [leadId, n]` in PRODUCTS): the nth of
// the pictures the lead is not showing, so the range behind is always the others.
export const besideVariant = (variants, leadShows, n) => variants.map((variant) => variant.id).filter((id) => id !== leadShows)[n]
