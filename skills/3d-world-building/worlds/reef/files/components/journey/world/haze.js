// The starter's air (haze.js) is air. This world is under water: the same names, for the scene that
// calls them, and the water of reef/water.js in place of the fog.
import { SEA, installWater } from "../reef/water"

export const HAZE_CLOCK = { value: SEA.value.subarray(3, 4) }
export const installHaze = installWater
