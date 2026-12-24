// The playground's world: a photographer's studio with nothing standing in it. The sweep of paper
// and the product on it change while the page is open, so the journey's own Scene draws them
// (components/playground/Studio.js); what is here is what they stand in: the softboxes, the satin
// floor, and how the picture is taken.
import { createBuilder } from "./build.js"
import { softboxes } from "./studio.js"

export const EVERYTHING = 4

// One small block under the floor, never seen: with something built the engine works out its
// cells, and with them the softboxes give soft light and a clean look along every reflection.
const hidden = createBuilder()
hidden.box(0.1, 0.1, 0.1, { at: [1.9, -0.28, 1.9], color: "#808080" })
export const BUILT = hidden.geometry()

// The softboxes round a product a metre high. Studio.js changes how strong each is, by the stage.
export const PANELS = softboxes([0, 0, 0], 1, { colour: "#ffffff" })

export const MIRROR = { y: 0, strength: 1, scale: 0.75, reach: 0.02 }

export const SETTING = {
  sun: 1.2,
  ambient: 0.62,
  fog: 0,
  evenFog: true,
  shadow: [1.4, 2],
  sunAt: 6,
  bias: [-0.0003, 0.012],
  near: 0.05,
  rim: 0,
  soft: 2.4,
  shadeBox: [-2, -0.3, -2, 2, 2.4, 2],
  picture: { contrast: 1.06, colour: 1.06, bloom: 0.4, corners: 0.6, reach: 0.2, vignette: 0.1 },
}

export const PRODUCTS = []
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const AIR = []
export const LAMPS = []
export const ASSETS = []
