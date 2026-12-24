import { cables, dropBar, flatBar, gearCable, race, stem } from "./bars.js"
import { frontBrake, rearBrake } from "./brakes.js"
import { CHAIN, JOCKEYS, cogPhase, jockey, leftCrank, link, mechanism, pedal, rightCrank, ring } from "./drive.js"
import { fork, frame } from "./frame.js"
import { BOTTOM, CLAMP, CRANK, FRONT, REAR, SADDLE, UP } from "./measure.js"
import { saddle } from "./saddle.js"
import { cassette, tyre, wheel, wheelShade } from "./wheels.js"

// The bicycle as the pieces it is put together from. Each piece is one or more geometries, built
// where it belongs on the finished bicycle unless it says where it stands (`on`).
//   on      the place its geometry is built about: an axle
//   middle  the place it turns about while it is in the air
//   off     the way it comes off, square to what it is fastened to
//   to      where it hangs when the bicycle is apart, and `turn` how it is turned there; `tall` is the
//           place it has in a tall window, where the parts hang over one another instead of side by side
//   when    the part of the flight it is in the air for: 0 the first to leave, and the last to land.
//           Coming together, the wheels roll in along the ground, the fork and the frame come down
//           on them, then the drive goes on, the saddle, the bars, the brakes and the cables
//   finish  "paint" for the frame's colour, "name" for the letters on it, "tyre" for the tyres',
//           "turned" for metal off a lathe, the metal and leather of the rest where left out
const back = [...REAR, 0]
const front = [...FRONT, 0]
const axle = [...BOTTOM, 0]
const up = [UP[0], UP[1], 0]
export function bicycle() {
  const [f, k] = [frame(), fork()]
  const [shade, rubber] = [wheelShade(), tyre()]
  const left = pedal()
  return {
    frame: { meshes: [{ geometry: f.paint, finish: "paint" }, { geometry: f.bright }, { geometry: f.name, finish: "name" }], middle: [0, 0.55, 0], off: up, to: [0.02, 0.8, 0], tall: [0.0, 1.5, 0], turn: [0, 0, 0], when: [0.4, 0.86] },
    fork: { meshes: [{ geometry: k.paint, finish: "paint" }, { geometry: k.bright }, { geometry: race() }], middle: [0.49, 0.53, 0], off: [0, 1, 0], to: [0.725, 0.69, 0.12], tall: [0.6, 1.37, 0.1], turn: [0, 0.5, 0.1], when: [0.5, 0.92] },
    stem: { meshes: [{ geometry: stem() }], middle: CLAMP, off: up, to: [0.39, 1.29, 0.12], tall: [0.09, 2.0, 0.1], turn: [0, 0.45, 0], when: [0.22, 0.7] },
    drop: { meshes: [{ geometry: dropBar() }], middle: CLAMP, off: [1, 0, 0], to: [0.83, 1.265, 0.3], tall: [0.42, 2.02, 0.15], turn: [0, 0.8, -0.08], when: [0.14, 0.62], bars: "drop" },
    flat: { meshes: [{ geometry: flatBar() }], middle: CLAMP, off: [1, 0, 0], to: [0.83, 1.265, 0.3], tall: [0.42, 2.02, 0.15], turn: [0, 0.8, -0.08], when: [0.14, 0.62], bars: "flat" },
    cablesDrop: { meshes: [{ geometry: cables("drop") }], middle: [0.17, 0.85, 0], off: [0, 1, 0], to: [0.12, 1.31, -0.12], tall: [-0.05, 1.97, -0.15], turn: [0, 0, 0], when: [0, 0.46], bars: "drop" },
    cablesFlat: { meshes: [{ geometry: cables("flat") }], middle: [0.17, 0.85, 0], off: [0, 1, 0], to: [0.12, 1.31, -0.12], tall: [-0.05, 1.97, -0.15], turn: [0, 0, 0], when: [0, 0.46], bars: "flat" },
    gears: { meshes: [{ geometry: gearCable() }], middle: [0, 0.4, 0.03], off: [0, 0, 1], to: [0.155, 0.625, 0.3], tall: [0.1, 1.3, 0.2], turn: [0, 0, 0], when: [0, 0.44] },
    saddle: { meshes: [{ geometry: saddle() }], middle: SADDLE, off: up, to: [-0.32, 1.32, 0.12], tall: [-0.42, 2.02, 0.1], turn: [0, -0.35, 0], when: [0.2, 0.68] },
    frontBrake: { meshes: [{ geometry: frontBrake() }], middle: [0.46, 0.66, 0], off: [1, 0, 0], to: [0.98, 1.02, 0.35], tall: [0.62, 1.78, 0.2], turn: [0, 0.9, 0], when: [0.1, 0.56] },
    rearBrake: { meshes: [{ geometry: rearBrake() }], middle: [-0.25, 0.65, 0], off: [-1, 0.4, 0], to: [-0.635, 1.095, 0.35], tall: [-0.6, 1.72, 0.2], turn: [0, -0.9, 0], when: [0.1, 0.56] },
    front: { meshes: [{ geometry: wheel("front"), shade }, { geometry: rubber, finish: "tyre" }], on: front, middle: front, off: [1, 0, 0], to: [1.23, 0.62, 0], tall: [0.37, 0.8, 0], turn: [0, 0.36, 0], when: [0.62, 1], rolls: true },
    rear: { meshes: [{ geometry: wheel("rear"), shade }, { geometry: rubber, finish: "tyre" }], on: back, middle: back, off: [-1, 0, 0], to: [-1.15, 0.62, 0], tall: [-0.37, 0.8, 0], turn: [0, -0.36, 0], when: [0.62, 1], rolls: true },
    cassette: { meshes: [{ geometry: cassette(cogPhase), finish: "turned" }], on: back, middle: back, off: [0, 0, 1], to: [-0.59, 0.365, 0.6], tall: [-0.6, 0.36, 0.35], turn: [0, -0.75, 0], when: [0.54, 0.95], turns: "cogs" },
    chain: { links: [link(true), link(false)], count: CHAIN.links, middle: [-0.2, 0.28, 0.043], off: [0, 0, 1], to: [-0.1, 0.37, 0.4], tall: [-0.13, 0.3, 0.3], turn: [0, 0, 0], when: [0.32, 0.74] },
    right: { meshes: [{ geometry: rightCrank() }, { geometry: ring(), finish: "turned" }], on: axle, middle: axle, off: [0, 0, 1], to: [0.325, 0.415, 0.6], tall: [0.32, 0.36, 0.35], turn: [0, 0.5, -0.3], when: [0.24, 0.68], turns: "crank" },
    left: { meshes: [{ geometry: leftCrank() }], on: axle, middle: axle, off: [0, 0, -1], to: [0.635, 0.33, 0.5], tall: [0.5, 0.25, 0.35], turn: [0, 0.4, 2.7], when: [0.24, 0.7], turns: "crank" },
    rightPedal: { meshes: [{ geometry: left }], on: [BOTTOM[0] + CRANK, BOTTOM[1], 0.0725], middle: [BOTTOM[0] + CRANK, BOTTOM[1], 0.11], off: [0, 0, 1], to: [0.535, 0.56, 0.6], tall: [0.62, 0.43, 0.35], turn: [0.3, 0.7, 0], when: [0.06, 0.52], turns: "pedal", arm: 1 },
    leftPedal: { meshes: [{ geometry: left }], on: [BOTTOM[0] - CRANK, BOTTOM[1], -0.0725], middle: [BOTTOM[0] - CRANK, BOTTOM[1], -0.11], off: [0, 0, -1], to: [0.875, 0.32, 0.5], tall: [0.66, 0.22, 0.35], turn: [0.3, 2.4, 0], when: [0.06, 0.52], turns: "pedal", arm: -1 },
    mechanism: { meshes: [{ geometry: mechanism() }], middle: [-0.42, 0.27, 0.06], off: [0, 0, 1], to: [-0.415, 0.32, 0.6], tall: [-0.44, 0.36, 0.35], turn: [0, -0.5, 0], when: [0.36, 0.78], jockeys: JOCKEYS, jockey: jockey() },
  }
}
