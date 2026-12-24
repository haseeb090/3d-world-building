import { onLine } from "../world/line.js"
import { curve } from "../world/relief.js"
import { SUN_TURN } from "../world/world.js"
import { rail, ramp, timeline, toward } from "./rig.js"

const beats = [
  { key: "hero", chapter: "crossing" },
  { key: "viaduct", chapter: "crossing" },
  { key: "carriage", chapter: "train" },
  { key: "platform", chapter: "arrive" },
]
const at = timeline(beats)

// How far along the line the train's nose is (metres from the tunnel's mouth), by the beats: out on
// the arches, past the eye that waits for it by the parapet, and on beside it to the halt, where it
// comes slowly to a stand.
const nose = curve([[0, 92], [at("hero", 0.9), 100], [at("viaduct", 0.4), 112], [at("viaduct", 0.9), 118], [at("carriage", 0.35), 131], [at("carriage", 0.9), 139], [at("platform", 0.06), 166], [at("platform", 0.42), 316], [at("platform", 0.52), 330], [beats.length, 330]])

const GORGE = [[4, -36, 104], [8.5, -11, 0]]
const VALLEY = [[26, 16, 180], [15, 1.5, -40]]
const PARAPET = [onLine(110, 14, 3.5), onLine(127, 2.2, 1.5)]
const HALT = [[110.4, 2.25, -172], [107, 3.8, -205]]
// On the way to the halt the eye keeps beside the train and over the grass, looking up the line.
const ahead = (s, off, up) => [onLine(s, off, up), toward(onLine(s, off, up), onLine(s + 34, off - 5, up - 1.5))]
const BESIDE = [[0.13, 160, 7.2, 5.2], [0.2, 181, 6.2, 4.3], [0.28, 213, 5.8, 3.7], [0.36, 249, 5.6, 3.4]] // [part of the beat, along, out, up]

// On a phone: from further down the river; from the wall over the tunnel; face to face with the
// locomotive on the last arch, till it has gone by; and further back on the platform.
const TALL = {
  gorge: [[4, -36, 150], [2, 1, 0]],
  tunnel: [[-66, 12, 80], [20, -14, -10]],
  face: [onLine(146, 5.6, 2.9), onLine(124, 0, 0.6)],
  halt: [[111, 2.6, -163.5], [110.5, 9, -205]],
}

export const HOME = {
  id: "home",
  // The still the page shows where WebGL cannot run (scripts/shoot.cjs --poster).
  poster: "/posters/home.webp",
  beats,
  chapters: [
    { id: "crossing", label: "Viaduct" },
    { id: "train", label: "Train" },
    { id: "arrive", label: "Halt" },
  ],
  sides: { hero: "center", viaduct: "right", carriage: "right", platform: "right" },
  cue: "hero",
  cueText: "Follow the line",
  camera: [
    rail(at("hero", 0), GORGE[0], toward(...GORGE), 50),
    rail(at("hero", 0.85), [5, -34.5, 101], toward(...GORGE), 50),
    rail(at("viaduct", 0.35), VALLEY[0], toward(...VALLEY), 46),
    rail(at("viaduct", 0.85), [25.5, 15.5, 177], toward(...VALLEY), 46),
    rail(at("carriage", 0.35), PARAPET[0], toward(...PARAPET), 40),
    rail(at("carriage", 0.85), onLine(110.5, 13.6, 3.5), toward(...PARAPET), 40),
    rail(at("platform", 0.06), ...ahead(142, 9, 6.2), 44),
    ...BESIDE.map(([part, s, off, up]) => rail(at("platform", part), ...ahead(s, off, up), 44)),
    rail(at("platform", 0.5), HALT[0], toward(...HALT), 44),
    rail(at("platform", 0.95), [HALT[0][0] - 0.1, HALT[0][1], HALT[0][2] - 1.6], toward(...HALT), 44),
  ],
  cameraPortrait: [
    rail(at("hero", 0), TALL.gorge[0], toward(...TALL.gorge), 60),
    rail(at("hero", 0.85), [3, -35, 146], toward(...TALL.gorge), 60),
    rail(at("viaduct", 0.35), TALL.tunnel[0], toward(...TALL.tunnel), 60),
    rail(at("viaduct", 0.85), [-65, 11.6, 78], toward(...TALL.tunnel), 60),
    rail(at("carriage", 0.35), TALL.face[0], toward(...TALL.face), 54),
    rail(at("carriage", 0.8), onLine(146.6, 5.7, 2.95), toward(...TALL.face), 54),
    rail(at("platform", 0.05), onLine(150, 8, 4.7), toward(onLine(150, 8, 4.7), onLine(151, 0, 2.4)), 56),
    rail(at("platform", 0.13), onLine(161, 8, 5), toward(onLine(161, 8, 5), onLine(181, 0, 2.2)), 56),
    ...BESIDE.slice(1).map(([part, s, off, up]) => rail(at("platform", part), ...ahead(s, off, up), 56)),
    rail(at("platform", 0.5), TALL.halt[0], toward(...TALL.halt), 62),
    rail(at("platform", 0.95), [TALL.halt[0][0], TALL.halt[0][1], TALL.halt[0][2] - 1.2], toward(...TALL.halt), 62),
  ],
  nose,
  arrives: 98,
  mist: () => [1, 1],
  shadows: (t) => ramp([[at("viaduct", 0.9), 150], [at("carriage", 0.3), 52], [at("platform", 0.5), 40]], t),
  labels: [
    { id: "halt", title: "The halt", anchor: onLine(326, 11, 9), from: at("viaduct", 0.33), to: at("viaduct", 0.84), side: "right", kind: "note", wide: true },
  ],
  daylight: [[0, 0]],
  sunSpin: () => SUN_TURN,
}

export const JOURNEYS = [HOME]
