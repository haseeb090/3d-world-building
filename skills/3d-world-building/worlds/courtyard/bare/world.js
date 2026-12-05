import { createBuilder } from "./build.js"
import { SCAN } from "./scan.js"

// A bare room: the owner's scan (new-site.cjs --kind place --scan room.ply wrote this in place of
// the courtyard), with nothing built round it yet. Its entry is the one scripts/place-check.cjs
// printed (scan.js): the room's floor at 0 and its middle at the origin, its walls along x and z.
// Build what the scan cannot carry here (a shopfront, a street through a cropped window, a thing
// to see close up) and take the size of each from the scan (place-check --walls).
//
// The room's size in metres along its walls, from the scan.
export const ROOM = { width: 6, depth: 4, height: 2.6, ...SCAN?.room }
export const EVERYTHING = 4

export const PLACES = SCAN ? [SCAN] : []

// A floor a little under the scan's own, so a gap in the scanned floor shows something solid.
const b = createBuilder()
b.box(ROOM.width + 0.4, 0.04, ROOM.depth + 0.4, { at: [0, -0.07, 0], color: "#45433f" })
export const BUILT = b.geometry()

export const MOVING = []
export const AIR = []
// Inside a room: the camera stands close to things, and the air is as thick high as low.
export const SETTING = { sun: 1, ambient: 1.2, fog: 0.4, shadow: [10, 18], sunAt: 40, near: 0.05, evenFog: true }
export const TERRAIN = null
export const SCATTER = []
export const WATER = []
export const LAMPS = []
export const ASSETS = []
