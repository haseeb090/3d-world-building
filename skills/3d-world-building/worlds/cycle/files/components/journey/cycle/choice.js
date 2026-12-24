import { stirScene } from "../store.js"

// What can be chosen, and what it costs: `paint` the frame's colour, `band` its panels', `name` the
// lettering's, `wall` a tyre's sides. The shop and the prices are made up: put the owner's here.
export const CHOICES = {
  frame: {
    label: "Frame",
    options: [
      { id: "green", label: "Racing green", paint: "#0c3d2a", band: "#e9ddbd", name: "#0c3d2a", extra: 0 },
      { id: "cobalt", label: "Cobalt", paint: "#0a4f9e", band: "#e9ddbd", name: "#083a78", extra: 0 },
      { id: "saffron", label: "Saffron", paint: "#cd930b", band: "#efe5ca", name: "#0a2f38", extra: 40 },
      { id: "cream", label: "Cream", paint: "#dccfab", band: "#cd930b", name: "#0a2f38", extra: 40 },
    ],
  },
  bars: { label: "Bars", options: [{ id: "drop", label: "Drop bars", extra: 160 }, { id: "flat", label: "Flat bars", extra: 0 }] },
  tyres: { label: "Tyres", options: [{ id: "tan", label: "Tan tyres", wall: "#a5845a", extra: 24 }, { id: "black", label: "Black tyres", wall: "#1c1c1d", extra: 0 }] },
}
const BASE = 2380
export const optionOf = (kind, id) => CHOICES[kind].options.find((option) => option.id === id)
export const total = (chosen) => Object.entries(chosen).reduce((sum, [kind, id]) => sum + optionOf(kind, id).extra, BASE)

let chosen = { frame: "saffron", bars: "drop", tyres: "tan" }
const watchers = new Set()
export const getChosen = () => chosen
export const watchChosen = (tell) => {
  watchers.add(tell)
  return () => watchers.delete(tell)
}
export function choose(kind, id) {
  if (!optionOf(kind, id) || chosen[kind] === id) return
  chosen = { ...chosen, [kind]: id }
  watchers.forEach((tell) => tell())
  stirScene()
}
