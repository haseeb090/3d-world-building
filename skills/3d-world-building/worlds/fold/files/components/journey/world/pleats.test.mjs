import assert from "node:assert/strict"
import { test } from "node:test"
import { PANELS, REST, SHADE, SHEET, THICK, createPaper, creasesAt } from "./pleats.js"

const places = { lies: [0.2, 0, 0.6], stands: [1.5, 1, -2.8] }
// The whole of the move, from flat to a closed ring on its stand.
const poses = [
  ...Array.from({ length: 121 }, (_, step) => ({ ...REST, pleat: step / 120 })),
  ...Array.from({ length: 120 }, (_, step) => ({ ...REST, pleat: 1, roll: (step + 1) / 120, tip: Math.min(1, step / 40), move: Math.min(1, step / 60) })),
]
const apart = (list, a, b) => Math.hypot(list[a] - list[b], list[a + 1] - list[b + 1], list[a + 2] - list[b + 2])

test("the paper is never stretched: every panel's sides keep their length from flat to shade", () => {
  for (const pose of poses) {
    const ends = creasesAt(pose, places)
    for (let panel = 0; panel <= PANELS; panel++) {
      const foot = panel * 6
      for (const [a, b, long] of [[foot, foot + 6, SHEET.wide], [foot + 3, foot + 9, SHEET.wide], [foot, foot + 3, SHEET.crease], [foot, foot + 9, SHEET.corner]]) {
        assert.ok(Math.abs(apart(ends, a, b) / long - 1) < 1e-6, `panel ${panel} at pleat ${pose.pleat}, roll ${pose.roll}`)
      }
    }
  }
})

test("the fold runs on without a jump, and the ring closes on itself with its ends together", () => {
  let before = null
  for (const pose of poses) {
    const ends = creasesAt(pose, places)
    if (before) for (let at = 0; at < ends.length; at++) assert.ok(Math.abs(ends[at] - before[at]) < 0.14, `jump at pleat ${pose.pleat}, roll ${pose.roll}`)
    before = ends
  }
  const last = (PANELS + 1) * 6
  assert.ok(apart(before, 6, last) < 1e-4 && apart(before, 9, last + 3) < 1e-4)
  assert.ok(Math.abs(Math.hypot(before[12] - places.stands[0], before[14] - places.stands[2]) - SHADE.outer) < 1e-4)
})

test("the paper has a side for each way, a thickness, and no broken numbers", () => {
  const paper = createPaper()
  for (const pose of [REST, { ...REST, pleat: 0.5, curl: 0.5 }, { ...REST, pleat: 1, roll: 1, tip: 1, move: 1, turn: 0.6, curl: 0 }]) {
    paper.set(pose, places)
    for (const list of [paper.position, paper.normal, paper.left, paper.right, paper.other]) assert.ok(list.every(Number.isFinite))
  }
})

test("its two sides are one thickness apart all over, but for the corners of the sheet", () => {
  const paper = createPaper(2)
  for (const pose of poses.filter((_, at) => at % 20 === 0)) {
    paper.set({ ...pose, curl: 0 }, places)
    const at = (list, vertex) => list.subarray(vertex * 3, vertex * 3 + 3)
    // A piece of the one side, and after it the same piece of the other, the other way round.
    for (let first = 0; first < paper.count; first += 6) for (let one = 0; one < 3; one++) {
      const [a, v, , side] = paper.sheet.subarray((first + one) * 4, (first + one) * 4 + 4)
      if (!side || ((a === 0 || a === 1) && (v === 0 || v === 1))) continue
      const [up, down, way] = [at(paper.position, first + one), at(paper.position, first + 5 - one), at(paper.normal, first + one)]
      const thick = way.reduce((sum, value, part) => sum + value * (up[part] - down[part]), 0)
      assert.ok(Math.abs(thick / THICK - 1) < 0.01, `${thick} at ${a}, ${v} at pleat ${pose.pleat}, roll ${pose.roll}`)
    }
  }
})
