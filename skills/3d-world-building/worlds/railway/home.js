import { rail, timeline } from "./rig.js"

function stop(at, key, start, finish, focus, lens, first = 0.18) {
  const bearing = focus.map((value, i) => value - start[i])
  return [rail(at(key, first), start, bearing, lens), rail(at(key, 0.87), finish, bearing, lens)]
}

const beats = [
  { key: "hero", chapter: "crossing" },
  { key: "viaduct", chapter: "crossing" },
  { key: "carriage", chapter: "train" },
  { key: "platform", chapter: "arrive" },
]
const at = timeline(beats)

export const HOME = {
  id: "home",
  beats,
  chapters: [
    { id: "crossing", label: "Viaduct" },
    { id: "train", label: "Train" },
    { id: "arrive", label: "Station" },
  ],
  cue: "hero",
  cueText: "follow the line",
  camera: [
    ...stop(at, "hero", [110, 53, 64], [105, 52, 60], [0, 37, 4], 47, 0),
    ...stop(at, "viaduct", [89, 16, -2], [84, 16, -3], [0, 23, -5], 45),
    ...stop(at, "carriage", [37, 50, -60], [34, 50, -58], [0, 46, -23], 43),
    ...stop(at, "platform", [26, 53, 77], [24, 52, 76], [-11, 45, 66], 47),
  ],
  cameraPortrait: [
    ...stop(at, "hero", [104, 50, 48], [100, 49, 44], [0, 31, -23], 61, 0),
    ...stop(at, "viaduct", [82, 17, -4], [78, 17, -6], [0, 24, -20], 59),
    ...stop(at, "carriage", [35, 53, -68], [33, 52, -66], [0, 44, -35], 60),
    ...stop(at, "platform", [24, 52, 82], [22, 51, 81], [-10.5, 43, 59], 56),
  ],
  daylight: [[0, 0.73]],
  sunSpin: () => 1.45,
  labels: [
    { id: "span", title: "the keystone", anchor: [3.8, 40.1, -18], from: at("viaduct", 0.23), to: at("viaduct", 0.91), side: "right", kind: "lead" },
    {
      id: "cab",
      title: "the driver's cab",
      anchor: [2.24, 46.5, -38.1],
      from: at("carriage", 0.23),
      to: at("carriage", 0.91),
      side: "right",
      kind: "lead",
    },
    {
      id: "station",
      title: "the platform shelter",
      anchor: [-10.5, 47.8, 59],
      from: at("platform", 0.23),
      to: at("platform", 0.91),
      side: "right",
      kind: "lead",
    },
  ],
}
export const JOURNEYS = [HOME]
