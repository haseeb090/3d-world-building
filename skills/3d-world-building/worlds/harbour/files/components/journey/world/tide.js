// The tide, and how what floats on it lies. Plain numbers, so that the tests can hold them.
import { ramp } from "../journeys/rig.js"
import { clamp } from "./gear.js"

export const TIDE = { low: 0, high: 2.6 } // metres; the world is built round low water

// How high the water stands at a moment of a page: its journey says how full the tide is (`tide`,
// stops of [moment, 0 low to 1 high]).
export const levelAt = (journey, t) => TIDE.low + (TIDE.high - TIDE.low) * (journey?.tide ? ramp(journey.tide, t) : 0)

const KEEL = 2.4 // metres between the two places where a keel is held against the ground

// How high the ground is under a boat, toward her stern and toward her bow.
export const bedOf = ({ at: [x, z], turn }, heightAt) => [-KEEL / 2, KEEL / 2].map((along) => heightAt(x + Math.cos(turn) * along, z - Math.sin(turn) * along))

// How a boat lies: each end of her rides at the water's level or rests on the ground under it (`bed`,
// from bedOf), so on a beach she goes down by the stern. Once the water has left both, she leans over
// on her bilge. `draws` is how much water she needs.
export function lies({ bed, draws = 1.05, lean = 0 }, level) {
  const [low, high] = [Math.min(...bed) + draws, Math.max(...bed) + draws]
  const [stern, bow] = bed.map((ground) => Math.max(level, ground + draws))
  return { y: (stern + bow) / 2, pitch: Math.atan2(bow - stern, KEEL), lean: lean * clamp((low - level) / (draws * 0.8)), afloat: clamp((level - high) / 0.12) }
}

// How far a rope hangs below the line between its two ends when it is longer than that line: the
// long flat curve a mooring makes, whose length is the line and 8/3 of the fall squared over it.
export const slack = (long, apart) => Math.sqrt(Math.max(0, (3 * apart * (long - apart)) / 8))
