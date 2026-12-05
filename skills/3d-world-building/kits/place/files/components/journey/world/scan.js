// The owner's scan as the place kit's setup placed it (new-site.cjs --kind place --scan room.ply):
// its PLACES entry as scripts/place-check.cjs printed it, and the room's size along its walls
// in metres ({ width, depth, height }; its floor at 0 and its middle at the origin). A bare
// room's world file reads it. null until a scan is given; edit the world's PLACES after that.
export const SCAN = null
