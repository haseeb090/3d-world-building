import assert from "node:assert/strict"
import test from "node:test"
import * as THREE from "three"
import { ABOUT } from "../journeys/about.js"
import { HOME, road } from "../journeys/home.js"
import { BICYCLE } from "../world/world.js"
import { CHOICES, choose, getChosen, optionOf, total } from "./choice.js"
import { CHAIN, onChain } from "./drive.js"
import { hangs } from "./hang.js"
import { BOTTOM, FRONT, REAR, TYRE, seat, steer } from "./measure.js"
import { PITCH, spokes } from "./wheels.js"

const near = (a, b, within, said) => assert.ok(Math.abs(a - b) <= within, `${said}: ${a}, for ${b}`)
const [P, Q, E] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Euler()]

test("it is a bicycle's size and shape", () => {
  for (const line of [seat, steer]) near((Math.atan2(line(1)[1] - line(0)[1], line(0)[0] - line(1)[0]) * 180) / Math.PI, 73, 0.01, "its two leaning tubes")
  near(FRONT[0] - REAR[0], 1, 0.001, "from axle to axle")
  assert.deepEqual([FRONT[1], REAR[1]], [TYRE, TYRE], "both wheels stand on the ground")
  assert.ok(BOTTOM[1] < TYRE, "the cranks turn below the axles")
})

test("each wheel has 28 spokes of one length, spread evenly round the rim", () => {
  const laced = spokes({ flange: [[0.0345, 0.0192], [0.0345, 0.0192]] })
  const long = laced.map(({ hub, rim }) => Math.hypot(...hub.map((value, axis) => value - rim[axis])))
  assert.equal(laced.length, 28)
  near(Math.max(...long) - Math.min(...long), 0, 0.001, "the longest less the shortest")
  const round = laced.map(({ rim }) => ((Math.atan2(rim[1], rim[0]) + Math.PI * 4) % (Math.PI * 2)) * (14 / Math.PI)).sort((a, b) => a - b)
  for (let index = 1; index < 28; index++) near(round[index] - round[index - 1], 1, 0.001, "from one nipple to the next")
})

test("the chain closes on a whole, even number of links, each half an inch long", () => {
  near(CHAIN.parts.at(-1).start + CHAIN.parts.at(-1).long / PITCH, CHAIN.links, 1e-6, "links")
  assert.equal(CHAIN.links % 2, 0)
  for (let link = 0; link < CHAIN.links; link += 0.5) {
    const [a, b] = [onChain(link, {}), onChain(link + 1, {})]
    // (Bent round a small wheel, a link cuts the corner a little.)
    near(Math.hypot(b.x - a.x, b.y - a.y), PITCH, PITCH * 0.05, `link ${link}`)
  }
})

test("flown together, every part is where it was built", () => {
  for (const [id, part] of Object.entries(BICYCLE)) for (const upright of [false, true]) {
    assert.equal(hangs(part, { apart: 0, gone: 0, seconds: 3, upright }, P, Q, E), 0, id)
    near(P.distanceTo(new THREE.Vector3(...part.middle)) + Q.angleTo(new THREE.Quaternion()), 0, 1e-6, id)
  }
})

test("the total is the price of what is chosen", () => {
  assert.equal(total({ frame: "green", bars: "flat", tyres: "black" }), 2380)
  assert.equal(total({ frame: "cream", bars: "drop", tyres: "tan" }), 2380 + 40 + 160 + 24)
  const before = getChosen()
  choose("frame", "no such colour")
  assert.equal(getChosen(), before)
  for (const [kind, { options }] of Object.entries(CHOICES)) for (const { id } of options) assert.ok(optionOf(kind, id))
})

test("along the pavement it goes where it points", () => {
  for (let u = 0.05; u < 1; u += 0.05) {
    const [a, b] = [road(u - 0.001).at, road(u + 0.001).at]
    near(Math.atan2(a[2] - b[2], b[0] - a[0]), road(u).yaw, 0.01, `at ${u}`)
  }
})

test("no camera goes into the bicycle", () => {
  const points = Object.values(BICYCLE).flatMap(({ meshes = [], on = [0, 0, 0] }) => meshes.flatMap(({ geometry: { attributes: { position } } }) => Array.from({ length: Math.ceil(position.count / 97) }, (_, index) => new THREE.Vector3().fromBufferAttribute(position, index * 97).add(new THREE.Vector3(...on)))))
  const Y = new THREE.Vector3(0, 1, 0)
  for (const { id, bike, camera, cameraPortrait } of [HOME, ABOUT]) for (const key of [...camera, ...cameraPortrait]) {
    const { at, yaw } = bike(key.t, 0)
    const eye = new THREE.Vector3(...key.pos).sub(new THREE.Vector3(...at)).applyAxisAngle(Y, -yaw)
    const least = Math.min(...points.map((point) => point.distanceTo(eye)))
    assert.ok(least > 0.4, `${id} at ${key.t}: ${least.toFixed(2)} m from it`)
  }
})
