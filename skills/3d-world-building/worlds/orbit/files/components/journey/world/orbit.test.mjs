import assert from "node:assert/strict"
import { test } from "node:test"
import * as THREE from "three"
import { ABOUT } from "../journeys/about.js"
import { HOME } from "../journeys/home.js"
import { ramp } from "../journeys/rig.js"
import { samplePath } from "../path.js"
import { THEME } from "../theme.js"
import { sunLeft } from "./planet.js"
import { AXLE, CATCH, WING } from "./world.js"

test("at sunrise the light on the station comes back with the sun in the picture, red first and then white", () => {
  const dawn = HOME.beats.findIndex(({ key }) => key === "dawn") + 0.5
  const up = new THREE.Vector3(0, 1, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), ramp(HOME.orbit.nose, dawn))
  let [seen, lit] = [-1, -1]
  for (const [hour, { light, key, sunY }] of THEME.light) {
    // (As Scene.js places the sun.)
    const sun = new THREE.Vector3(-0.5, sunY * 1.6 + 0.03, 0.62).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), HOME.sunSpin(dawn))
    const [red, , blue] = sunLeft(HOME.orbit.high, Math.asin(up.dot(sun)))
    assert.equal(light > 0, red > 0.02, `at ${hour} the station and the planet disagree about the sun (${red.toFixed(3)} of it is left)`)
    if (!light) continue
    const { r, b } = new THREE.Color(key)
    assert.ok(blue / red > seen - 1e-6 && b / r > lit, `at ${hour} the light is no whiter than before`)
    ;[seen, lit] = [blue / red, b / r]
  }
})

test("no camera comes within a metre of what turns or slides: the wings and the ring", () => {
  const [eye, look] = [[0, 0, 0], [0, 0, 0]]
  const at = new THREE.Vector3()
  const nearest = ({ attributes: { position } }) => {
    let least = Infinity
    for (let i = 0; i < position.array.length; i += 3) least = Math.min(least, (position.array[i] - at.x) ** 2 + (position.array[i + 1] - at.y) ** 2 + (position.array[i + 2] - at.z) ** 2)
    return Math.sqrt(least)
  }
  for (const journey of [HOME, ABOUT]) for (const rail of ["camera", "cameraPortrait"]) for (let t = 0; t <= journey.beats.length; t += 0.04) {
    samplePath(journey[rail], t, eye, look)
    const where = `${journey.id}, ${rail} at ${t.toFixed(2)}`
    at.fromArray(eye).sub(new THREE.Vector3(...AXLE)).applyAxisAngle(new THREE.Vector3(1, 0, 0), -ramp(journey.orbit.wings, t))
    assert.ok(nearest(WING.geometry) > 1, `${where} is too near a wing`)
    at.fromArray(eye).sub(new THREE.Vector3(...CATCH.at)).setZ(eye[2] - CATCH.at[2] - CATCH.out)
    assert.ok(nearest(CATCH.geometry) > 1, `${where} is too near the ring`)
  }
})
