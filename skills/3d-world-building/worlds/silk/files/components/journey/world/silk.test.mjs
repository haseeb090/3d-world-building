import assert from "node:assert/strict"
import { test } from "node:test"
import { HOME } from "../journeys/home.js"
import { samplePath } from "../path.js"
import { unpack } from "./cut.js"
import { DRAPE } from "./drape.js"
import { FALL } from "./fall.js"
import { poseTrack } from "./pose.js"
import { LENGTHS } from "./world.js"

test("the draped cloths read back whole, and lie on the floor and not in it", () => {
  for (const [name, packed] of Object.entries({ DRAPE, FALL })) {
    const { at, shade, columns, rows } = unpack(packed)
    assert.equal(at.length, (rows + 1) * columns * 3, name)
    assert.equal(shade.length, at.length / 3, name)
    assert.ok(at.every((metres) => Math.abs(metres) < 6), `${name}: every point is a real place`)
    for (let i = 1; i < at.length; i += 3) assert.ok(at[i] > 0, `${name}: point ${(i - 1) / 3} is under the floor`)
  }
})

test("every length has more cloth than rail, let go and drawn aside, so its folds have depth", () => {
  for (const { silk, row, from, shut, drawn, cloth } of LENGTHS) {
    for (const edge of [shut, drawn]) assert.ok(cloth > Math.abs(edge - from) * 1.08, `${silk}, ${row}`)
  }
})

test("the visitor never walks through a silk: each has been drawn aside when the camera comes to it", () => {
  for (const rail of ["camera", "cameraPortrait"]) {
    const eye = [0, 0, 0]
    let before = null
    for (let t = 0; t <= HOME.beats.length; t += 0.002) {
      samplePath(HOME[rail], t, eye, [0, 0, 0])
      if (before) for (const { silk, row, z, from, shut, drawn } of LENGTHS) {
        const pose = poseTrack(HOME.poses[row], { drawn: 0 })(t)
        // A row that is dark is not there (Silks.js).
        if (z >= before[2] || z < eye[2] || pose.lit === 0) continue
        const edge = shut + (drawn - shut) * pose.drawn
        const clear = from < 0 ? eye[0] - edge : edge - eye[0]
        assert.ok(clear > 0.4, `${rail}: ${silk} of the ${row} row hangs ${clear.toFixed(2)} m from the eye`)
      }
      before = [...eye]
    }
  }
})
