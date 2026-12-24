import { ramp } from "../journeys/rig.js"

// A shop's lights coming on, by the seconds since its switch was thrown. The tube of the sign
// catches, goes out, catches again and holds; the bulbs come up slowly, a moment behind it.
const TUBE = [[0, 0], [0.05, 0.8], [0.12, 0.72], [0.16, 0.04], [0.44, 0.04], [0.5, 0.66], [1.25, 1]]
const BULB = [[0.42, 0], [0.62, 0.22], [0.95, 0.68], [1.6, 1]]
export const LONG = 1.6
export const strike = (seconds) => [ramp(TUBE, seconds), ramp(BULB, seconds)]
