// Which stone is in the ring: the page's buttons set it and the scene reads it.
import { stirScene } from "../store"

let chosen = "sapphire"
const watchers = new Set()
export const chosenStone = () => chosen
export function chooseStone(name) {
  chosen = name
  stirScene()
  for (const tell of watchers) tell()
}
export const watchStone = (tell) => {
  watchers.add(tell)
  return () => watchers.delete(tell)
}
