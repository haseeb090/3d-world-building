// A route through four photographs, each stood in the world in its own depth (the depth kit):
// a lake at first light, a gorge, a forest at dawn, ridges at blue hour. It is here as an
// example of a world made of the owner's photographs rather than built in code: every beat holds
// where its photograph was taken, drifting a little so its near things slide across its far
// ones, and between beats the camera pushes on into the photograph as it dissolves into the
// next, taken from where the push ends. They overlap in the world, but only one shows at a time,
// except in the dissolve.
//
// The photographs are generated stand-ins, labelled as such: replace them with the owner's own
// (references/depth.md: which photographs work, and scripts/depth-map.cjs to make their depth).
// Metres, y up. The route runs toward -z; each photograph looks along it.
export const PLATES = [
  // A 24 mm lens on full frame sees about 53 degrees top to bottom; the photographs say which
  // lens they stand in for. near and far are guessed from what is in them.
  { id: "lake", at: 0, fov: 53, near: 3, far: 95, layers: "/depth/lake/layers.json" },
  { id: "gorge", at: -2, fov: 62, near: 2.5, far: 70, image: "/depth/gorge.webp", depth: "/depth/gorge-depth.png" },
  { id: "forest", at: -4, fov: 46, near: 1.8, far: 60, image: "/depth/forest.webp", depth: "/depth/forest-depth.png" },
  // The ridges are cut into layers: the pine on its rock stands far in front of the valley, and
  // one sheet would hang curtains from its branches to the valley floor as the camera moves. A
  // long lens sees little parallax, and its near is set well out to keep it so: the mist round
  // thin branches is read as near as the branches, and moves with them.
  { id: "ridges", at: -6, fov: 16, near: 20, far: 260, layers: "/depth/ridges/layers.json" },
]
export const EYE = 1.6
export const plate = (id) => PLATES.find((entry) => entry.id === id)

export const DEPTHS = PLATES.map(({ at, ...entry }) => ({
  ...entry,
  from: [0, EYE, at],
  look: [0, EYE, at - 10],
  edge: 0.05,
  pointer: 0.035,
}))
export const EVERYTHING = 3.9

// Nothing is built: the photographs are the world. No ground, no water, no lamps.
export const BUILT = null
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const LAMPS = []
export const ASSETS = []
// A little air in the far of each photograph, no sun to speak of (nothing here takes light), and no
// shadows to work out.
export const SETTING = { sun: 0.4, ambient: 1, fog: 0.5, mist: 0, shadow: [10, 20], near: 0.1, shade: 0 }
