// The courtyard's measures, in metres: read by the world (world.js), by the garden's own scene
// (Garden.js) and by the script that computes the stand-in scan (the skill's make.cjs), so the
// scan and what is built round it agree. The visitor comes out of the lane, from +z, toward -z.
module.exports = {
  HALF: 4.5, // the garden runs from -HALF to HALF, in x and in z
  WALL: 2, // the top of the plaster
  CAP: 2.44, // the ridge of the tiles on it
  GATE: { half: 1.65, high: 2.46, post: 0.24, z: 4.62 },
  MAPLE: [-0.95, -1.25],
  LANTERN: [1.2, -2.85],
  BASIN: { x: -2.35, z: 0.7, top: 0.47, hole: 0.23 },
  BENCH: { x: 3.86, z: 0.75, long: 1.7, deep: 0.44, seat: 0.42 },
  SPIN: -1.8, // how far the sun is turned from the engine's own place for it (a journey's sunSpin)
  SUN: [-0.4715, 0.6428, -0.6037], // where that puts it: the way to the late sun of theme.js
  // Where the ride stands to look (journeys/): the scan is finest near these.
  EYES: [[-0.8, 1.42, 7.5], [0, 1.45, 5.2], [0.5, 1.4, 2.95], [1.85, 1.16, 1.8], [0.95, 1.45, -1.05], [3.2, 2.45, 3.25], [1.8, 1.15, 0.35]],
}
