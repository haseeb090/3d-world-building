// What the visitor has asked for. The page's buttons change it, the shop (Shop.js) reads it: a click is
// told to both at once and nothing is drawn again but the stems that fly.
import { BRINGS } from "./bunch.js"

// The five kinds on the slate: what each is called (a phone leaves out the first word), and what a handful of
// it costs, in pounds.
export const FLOWERS = [
  { kind: "ranunculus", name: ["White", "ranunculus"], price: 8 },
  { kind: "tulip", name: ["Yellow", "tulips"], price: 6 },
  { kind: "delphinium", name: ["Blue", "delphinium"], price: 9 },
  { kind: "daisy", name: ["Ox-eye", "daisies"], price: 5 },
  { kind: "poppy", name: ["Orange", "poppies"], price: 7 },
].map((flower) => ({ ...flower, stems: BRINGS[flower.kind] }))
export const LEAVES = 4

const watchers = new Set()
// A new Set each time, so that whoever holds the last one can tell.
let chosen = new Set(["ranunculus", "tulip", "delphinium"])
export const chosenKinds = () => chosen
export function choose(kind) {
  chosen = new Set(chosen)
  if (!chosen.delete(kind)) chosen.add(kind)
  watchers.forEach((tell) => tell())
}
export function watchChoice(tell) {
  watchers.add(tell)
  return () => watchers.delete(tell)
}
export const totalOf = (kinds) => LEAVES + FLOWERS.reduce((sum, { kind, price }) => sum + (kinds.has(kind) ? price : 0), 0)
