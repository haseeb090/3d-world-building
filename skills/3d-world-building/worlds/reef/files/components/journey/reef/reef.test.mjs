// Run with: node --test
import assert from "node:assert/strict"
import test from "node:test"
import * as THREE from "three"
import { ABOUT } from "../journeys/about.js"
import { HOME } from "../journeys/home.js"
import { samplePath } from "../path.js"
import { settle } from "../world/coral.js"
import { SCATTER } from "../world/world.js"

const CLEAR = 0.5 // metres

// The engine's own tests keep the visitor clear of what is built, not of what is set down.
test("nothing that grows hangs in the visitor's way", () => {
  const way = [HOME, ABOUT].flatMap(({ id, camera, cameraPortrait }) => [camera, cameraPortrait].flatMap((rail) => Array.from({ length: 301 }, (_, step) => {
    const [t, at] = [(rail.at(-1).t * step) / 300, [0, 0, 0]]
    samplePath(rail, t, at, [0, 0, 0])
    return { at: new THREE.Vector3(...at), where: `${id} at ${t.toFixed(2)}` }
  })))
  const [thing, middle, point] = [new THREE.Object3D(), new THREE.Vector3(), new THREE.Vector3()]
  const met = []
  SCATTER.forEach(({ geometry, spots }, index) => {
    geometry.computeBoundingSphere()
    const { center, radius } = geometry.boundingSphere
    const points = geometry.attributes.position
    for (const { at, turn = 0, scale = 1 } of spots) {
      thing.position.fromArray(at)
      thing.rotation.set(...(Array.isArray(turn) ? turn : [0, turn, 0]))
      thing.scale.setScalar(scale)
      thing.updateMatrix()
      middle.copy(center).applyMatrix4(thing.matrix)
      const near = way.filter((stop) => stop.at.distanceTo(middle) < radius * scale + CLEAR)
      let [least, where] = [CLEAR, null]
      for (let i = 0; near.length && i < points.count; i++) {
        point.fromBufferAttribute(points, i).applyMatrix4(thing.matrix)
        for (const stop of near) if (stop.at.distanceTo(point) < least) [least, where] = [stop.at.distanceTo(point), stop.where]
      }
      if (where) met.push(`set ${index} at ${at.map((n) => n.toFixed(2))} is ${least.toFixed(2)} m from ${where}`)
    }
  })
  assert.deepEqual(met, [])
})

test("what settles stands out of what it settles on, and keeps its room", () => {
  const spots = settle(new THREE.SphereGeometry(2, 40, 20).toNonIndexed(), { count: 60, seed: 3, keep: (at, normal) => (normal.y > 0 ? 1 : 0), room: 0.2, sink: 0, lift: 0, size: [1, 1] })
  assert.equal(spots.length, 60)
  spots.forEach(({ at, turn }, index) => {
    const out = new THREE.Vector3(...at)
    for (const other of spots.slice(index + 1)) assert.ok(out.distanceTo(new THREE.Vector3(...other.at)) >= 0.4)
    assert.ok(at[1] > 0 && Math.abs(out.length() - 2) < 0.03, "it is on the ball's upper half")
    assert.ok(new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(...turn)).dot(out.normalize()) > 0.98, "and stands straight out of it")
  })
})
