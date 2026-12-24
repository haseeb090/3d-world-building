// The records in the crate the page looks into, front to back, and what the visitor does with them:
// which one is chosen, and what is in the bag. The scene and the page's buttons both read it here.
export const RECORDS = [
  { id: "late", title: "Late Late Late", artist: "Varnish Choir", price: 24 },
  { id: "water", title: "Low Water", artist: "Moss Telegraph", price: 26 },
  { id: "moon", title: "Moon on Loan", artist: "The Paper Admirals", price: 22 },
  { id: "plants", title: "Houseplants", artist: "Kettle & Crane", price: 24 },
  { id: "wave", title: "Standing Wave", artist: "Lantern Arithmetic", price: 28 },
  { id: "quarter", title: "Quarter Turns", artist: "Ibex Parlour", price: 25 },
  { id: "lamp", title: "Swinging Lamp", artist: "Umber Circuit", price: 27 },
  { id: "orange", title: "Breakfast for One", artist: "Oda Quill", price: 23 },
]
export const LAST = RECORDS.length - 1

const shop = { scrolled: 0, beyond: 0, choice: 0, bag: [] }
const watchers = new Set()
const tell = () => watchers.forEach((watcher) => watcher())
export function watchShop(watcher) {
  watchers.add(watcher)
  return () => watchers.delete(watcher)
}
export const getChoice = () => shop.choice
export const getBag = () => shop.bag

const settle = () => {
  const next = Math.min(LAST, Math.max(0, shop.scrolled + shop.beyond))
  if (next === shop.choice) return
  shop.choice = next
  tell()
}
// How many sleeves the scroll has flicked forward. What the visitor chose by hand is kept as a
// distance from there, so the scroll goes on from it and nothing jumps.
export function scrolledTo(index) {
  if (index === shop.scrolled) return
  shop.scrolled = index
  if (index === 0) shop.beyond = 0
  settle()
}
export function choose(index) {
  shop.beyond = Math.min(LAST, Math.max(0, index)) - shop.scrolled
  settle()
}

export function addToBag(id) {
  shop.bag = [...shop.bag, id]
  tell()
}
