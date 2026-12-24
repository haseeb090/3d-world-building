import { DECK, PICK, SHOW, armTurn } from "../world/world.js"
import { hinge, track } from "../world/moves.js"
import { k, stop, timeline } from "./rig.js"

// The home journey: the room; over the crate while its sleeves fall forward one by one; up with the one
// that was chosen as its disc comes out into the light; and down to the turntable where it plays.
const beats = [
  { key: "room", chapter: "room" },
  { key: "crate", chapter: "crate" },
  { key: "disc", chapter: "disc" },
  { key: "deck", chapter: "deck" },
]
const at = timeline(beats)

// When the shop's own things move (shop/Shop.js): the sleeve up out of the crate, the disc out of the
// sleeve, both over to the counter, and the music.
export const WHEN = {
  lift: [at("crate", 0.84), at("disc", 0.2)],
  out: [at("disc", 0.16), at("disc", 0.46)],
  carry: [at("disc", 0.74), at("deck", 0.22)],
  play: at("deck", 0.38),
}
// How many sleeves the scroll has sent forward by a moment.
const FLICKS = 5
export const flicked = (t) => Math.round(FLICKS * Math.min(1, Math.max(0, (t - at("crate", 0.02)) / 0.42)))

const [px, , pz] = PICK
const [sx, sy, sz] = SHOW.at
const [dx, dy, dz] = DECK.at
const onto = armTurn(1.4)

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "room", label: "Room" },
    { id: "crate", label: "Crate" },
    { id: "disc", label: "Disc" },
    { id: "deck", label: "Deck" },
  ],
  sides: { room: "right", crate: "right", disc: "right", deck: "right" },
  cue: "room",
  cueText: "scroll to the crate",
  camera: [
    ...stop([7.6, 15.9, 28.2], [6.8, 15.8, 27.2], [-1.4, 11.5, -8], 38, at("room", 0), at("room", 0.45)),
    ...stop([px + 3.2, 19.6, pz + 9.4], [px + 2.8, 19.2, pz + 8.8], [px + 1.5, 8.6, pz + 0.4], 36, at("crate", 0.2), at("crate", 0.78)),
    ...stop([sx + 3.3, sy + 2.7, sz + 10.4], [sx + 3.1, sy + 2.6, sz + 9.9], [sx + 2.5, sy + 0.7, sz], 31, at("disc", 0.22), at("disc", 0.74)),
    ...stop([dx + 2.5, dy + 4.2, dz + 11.4], [dx + 2.3, dy + 4.0, dz + 11.0], [dx + 1.6, dy + 1.9, dz], 36, at("deck", 0.24), at("deck", 0.95)),
  ],
  cameraPortrait: [
    ...stop([2.7, 14.8, 32.2], [2.5, 14.7, 31.4], [-2.6, 1.3, -6], 56, at("room", 0), at("room", 0.45)),
    ...stop([px + 1.0, 20.6, pz + 10.8], [px + 0.9, 20.3, pz + 10.4], [px + 0.2, 6.4, pz + 1.6], 46, at("crate", 0.2), at("crate", 0.78)),
    ...stop([sx + 1.8, sy + 3.0, sz + 16.2], [sx + 1.7, sy + 2.9, sz + 15.7], [sx + 1.2, sy - 1.5, sz], 42, at("disc", 0.22), at("disc", 0.74)),
    // Ahead of the disc as it flies: a tall window is narrow, and it would leave the picture on the way.
    k(at("deck", 0), [8.5, 17.2, 20.5], [12.2, 11.9, -7.1], 50),
    ...stop([dx + 0.8, dy + 5.9, dz + 19.6], [dx + 0.7, dy + 5.7, dz + 19.1], [dx - 0.3, dy - 0.5, dz], 45, at("deck", 0.24), at("deck", 0.95)),
  ],
  daylight: [[0, 0], [4, 0]],
  lens: {
    // On the crate, then on the sleeve, then on the disc all the way over to the platter.
    focus: [
      [at("room", 0.45), [px, 8.6, pz]], [at("crate", 0.2), [px, 8.4, pz + 0.6]], [at("crate", 0.8), [px, 8.4, pz + 0.6]], [at("disc", 0.2), SHOW.at], [at("disc", 0.76), SHOW.at],
      [at("disc", 0.9), [5.5, 15.6, 6.4]], [at("deck", 0.02), [12.6, 15, -3]], [at("deck", 0.12), [16, 13, -10]], [at("deck", 0.24), DECK.at],
    ],
    blur: [[at("room", 0.45), 0.3], [at("crate", 0.2), 0.6], [at("crate", 0.8), 0.6], [at("disc", 0.2), 1.35], [at("disc", 0.76), 1.35], [at("deck", 0.24), 0.7]],
  },
  poses: {
    // Up off its rest, over the edge of the disc, and down.
    arm: track(
      hinge(at("deck", 0.2), at("deck", 0.24), -0.05),
      [[at("deck", 0.33), { turn: [-0.05, onto, 0] }], [at("deck", 0.38), { turn: [0, onto, 0] }], [at("deck", 1), { turn: [0, onto - 0.02, 0] }, "linear"]]
    ),
  },
}

export const JOURNEYS = [HOME]
