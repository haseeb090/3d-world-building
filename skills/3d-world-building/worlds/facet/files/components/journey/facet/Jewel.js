"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useState } from "react"
import * as THREE from "three"
import { getRide, stirShadows } from "../store"
import { BOUNCE } from "../world/bounce"
import { MIRROR, MIRROR_HEAD, mirrorUniforms } from "../world/mirror"
import { buildAhead } from "../world/once"
import { applyPose, poseTrack } from "../world/pose"
import { SECONDS } from "../world/style"
import { PANELS, PLACES } from "../world/world"
import { chosenStone } from "./choice"
import { MELEE, STONE } from "./cut"
import { metalMaterial } from "./metal"
import { createNet } from "./net"
import { CLAW, CLAWS, HEAD, METAL, PAVE, RAILS, SEATS } from "./ring"
import { createRoom } from "./room"
import { LOOKS, STONES, stoneGeometry, stoneMaterial } from "./stone"

// The ring and its stones: what this site draws beside the world. The journey says where the ring is
// (`ring`), where the stone is when it is not in it (`stone`), where the lamp stands that throws the
// shadows and the net of light (`lamp`), and how far the black behind the ring is let down (`cloth`).
const NET = 2.6 // half the width of the piece of table its net is kept for

function createJewel(gl, lite) {
  const group = new THREE.Group()
  const ring = new THREE.Group()
  group.add(ring)
  const add = (geometry, material, parent) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }

  const room = createRoom()
  // Polished metal is all contrast: wide lights, and dark between them.
  const metal = { ...room, uHigh: { value: new THREE.Vector3(0.74, 0.78, 0.83) }, uLow: { value: new THREE.Vector3(0.05, 0.055, 0.06) }, uWide: { value: 2.4 }, uDark: { value: 0.3 }, uCardColour: { value: new THREE.Vector3() }, uStone: { value: new THREE.Vector4(0, 0, 0, HEAD.half) }, uStoneColour: { value: new THREE.Vector3() }, uTurn: { value: new THREE.Matrix3() } }
  add(METAL, metalMaterial(metal, { band: true }), ring)
  const held = metalMaterial(metal)
  const claws = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => {
    const corner = new THREE.Object3D() // a Group would be drawn in an order of its own, before the cloth
    corner.scale.set(x, 1, z)
    ring.add(corner)
    const claw = add(CLAWS, held, corner)
    claw.matrixAutoUpdate = false
    return claw
  })

  const own = {
    ...room, uGain: { value: 1 }, uSpark: { value: 12 }, uFire: { value: 0.6 }, uSheen: { value: new THREE.Vector2(0.7, 0) }, uMetal: { value: 0.08 }, uHeld: { value: 1 }, uTaps: { value: 8 }, uLooks: { value: LOOKS[8] },
    uBend: { value: new THREE.Vector3(...STONES.sapphire.bend) }, uDrinks: { value: new THREE.Vector3(...STONES.sapphire.drinks) },
  }
  const stone = add(stoneGeometry(STONE), stoneMaterial(STONE, own, { ...(lite ? { steps: 5, taps: 2 } : { steps: 7, taps: 8 }), head: RAILS }), group)
  stone.scale.setScalar(HEAD.half)
  // Fewer looks do in the water, where the stone fills the picture, and on a slow machine.
  stone.onBeforeRender = (_, __, camera) => {
    const count = lite ? 2 : MIRROR.drawing || getRide().light || camera.position.distanceTo(stone.position) < 1.6 ? 4 : 8
    own.uTaps.value = count
    own.uLooks.value = LOOKS[count]
    stone.material.uniformsNeedUpdate = true
  }
  const small = { ...own, uHeld: { value: 0 }, uGain: { value: 1.6 }, uSpark: { value: 16 }, uSheen: { value: new THREE.Vector2(1, 1) }, uTaps: { value: lite ? 2 : 4 }, uLooks: { value: LOOKS[lite ? 2 : 4] }, uBend: { value: new THREE.Vector3(...STONES.clear.bend) }, uDrinks: { value: new THREE.Vector3(...STONES.clear.drinks) } }
  const melee = new THREE.InstancedMesh(stoneGeometry(MELEE), stoneMaterial(MELEE, small, { steps: lite ? 3 : 5, taps: lite ? 2 : 4 }), SEATS.length)
  const seat = new THREE.Object3D()
  seat.scale.setScalar(PAVE.radius)
  SEATS.forEach(({ at, turn }, index) => {
    seat.position.set(...at)
    seat.rotation.z = turn
    seat.updateMatrix()
    melee.setMatrixAt(index, seat.matrix)
  })
  melee.castShadow = true
  melee.frustumCulled = false
  ring.add(melee)

  const water = new THREE.Mesh(new THREE.PlaneGeometry(14, 12).rotateX(-Math.PI / 2), waterMaterial())
  water.position.set(PLACES.slate[0], 0, PLACES.slate[2] - 1)
  group.add(water)

  // The black that can be let down behind the ring. It is drawn after the slate and the sky (1000) and
  // before the ring, whatever stands nearer, so all else goes dark alike. It does not reach the pale stone.
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(16, 40), new THREE.MeshBasicMaterial({ color: 0, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }))
  cloth.position.set(PLACES.slate[0], 2.4, PLACES.slate[2] - 1.3)
  cloth.renderOrder = 1001
  ring.renderOrder = stone.renderOrder = 1002
  group.add(cloth)

  // The one lamp whose shadows are seen, in either place.
  const lamp = new THREE.SpotLight("#eef3ff", 0, 0, 0.35, 1, 2)
  lamp.castShadow = true // in the lighter picture too: without it the ring floats
  lamp.shadow.mapSize.setScalar(2048) // there too: at half of it the shadow on the pale stone has teeth
  lamp.shadow.camera.near = 1
  lamp.shadow.camera.far = 18
  lamp.shadow.bias = -0.0004
  lamp.shadow.normalBias = 0.008
  group.add(lamp, lamp.target)
  // And the blue along the slate behind it.
  const blue = new THREE.SpotLight("#7fb0e8", 0, 16, 0.4, 1, 2)
  blue.position.set(5.5, 4.4, -5)
  blue.target.position.set(0.1, 0.2, -0.4)
  group.add(blue, blue.target)
  const net = createNet(gl, STONE, own, { lite, table: [PLACES.pale[0], PLACES.pale[1], PLACES.pale[2] + 0.9], half: NET })
  group.add(net.over)
  return { group, ring, stone, claws, room, metal, own, cloth, lamp, blue, net, tracks: new WeakMap(), ringAt: {}, stoneAt: {}, lampAt: {}, clothAt: {}, thrown: "" }
}

// The water that lies in the slate: black, still, and it gives back what stands over it.
const waterMaterial = () => new THREE.ShaderMaterial({
  uniforms: mirrorUniforms(),
  vertexShader: "varying vec3 vAt;\nvoid main() { vec4 at = modelMatrix * vec4(position, 1.0); vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }",
  fragmentShader: /* glsl */ `
    varying vec3 vAt;
    ${MIRROR_HEAD}
    void main() {
      vec3 way = normalize(vAt - cameraPosition);
      float give = 0.09 + 0.9 * pow(1.0 - max(-way.y, 0.0), 5.0);
      gl_FragColor = vec4(uMirrorSet.y > 0.0 ? journeyReflected(vAt, vec3(0.0, 1.0, 0.0), 0.04) * give : vec3(0.0), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})

const SEATED = new THREE.Vector3(0, HEAD.girdle, 0)
const foot = new THREE.Vector3(...CLAW.foot)
const back = foot.clone().negate()
const axis = new THREE.Vector3(...CLAW.axis)
const UPWARD = new THREE.Vector3(0, 1, 0)
const REST = {
  ring: { at: [0, 0, 0], turn: [0, 0, 0], open: 0 },
  stone: { free: 0, at: [0, 0, 0], turn: [0, 0, 0], spin: 0 },
  lamp: { round: -2.31, high: 0.62, far: 11.4, power: 280, blue: 1 },
  cloth: { down: 0 },
}
const { smoothstep, damp, clamp } = THREE.MathUtils
const to = new THREE.Vector3()
const euler = new THREE.Euler()
const turned = new THREE.Quaternion()
const spun = new THREE.Quaternion()
const hinge = new THREE.Matrix4()
const off = new THREE.Matrix4()
const at3 = new THREE.Vector3()
const FREED = new THREE.Vector3()

// The soft lights as the world sets them (PANELS), about the middle of what they light.
const MIDDLE = new THREE.Vector3(0, 1.4, 0)
const HANGS = 2.72 // where the stone hangs, clear of its claws, when they stand so
const ACROSS = new THREE.Vector3(1, 0, 0)
const STOOD = 0.593 // how far the stone leans in the slate, which is what they are set for
const LEAN = 0.8
const lean = new THREE.Quaternion()
// The one low at the back: the slate gives it back, so it goes down with the lamp. While the stone is
// out of its claws it stands higher, where the stone's table gives it back from its far edge.
const BEHIND = 4
const RISEN = { at: new THREE.Vector3(0.3, 2.5, -5.2), right: new THREE.Vector3(2.4, 0, 0), up: new THREE.Vector3(0, 0.95, 0.95) }
const RIG = PANELS.map(({ at, to: aim, size, color, power }) => {
  const from = new THREE.Vector3(...at)
  const face = new THREE.Vector3(...aim).sub(from).normalize()
  const right = new THREE.Vector3(0, 1, 0).cross(face).normalize()
  return { at: from.sub(MIDDLE), colour: new THREE.Vector3(...new THREE.Color(color).toArray()).multiplyScalar(power), right: right.clone().multiplyScalar(size[0] / 2), up: new THREE.Vector3().crossVectors(face, right).multiplyScalar(size[1] / 2) }
})

export default function Jewel({ lite }) {
  const gl = useThree((state) => state.gl)
  const [made, setMade] = useState(null)
  // In an effect and not in a memo: strict mode runs a memo twice, and would leave the net without a picture.
  useLayoutEffect(() => {
    const next = createJewel(gl, lite)
    const drop = buildAhead(next.net.scene)
    setMade(next)
    return () => {
      drop()
      next.net.dispose()
      next.lamp.dispose()
      next.group.traverse((part) => { part.geometry?.dispose(); part.material?.dispose() })
    }
  }, [gl, lite])
  useFrame(({ camera }, delta) => {
    const ride = getRide()
    const { journey, t } = ride
    if (!made || !journey) return
    let read = made.tracks.get(journey)
    if (!read) made.tracks.set(journey, (read = Object.fromEntries(Object.keys(REST).map((name) => [name, poseTrack(journey[name], REST[name])]))))
    const { ring, stone, claws, room, metal, cloth, lamp, blue, net } = made

    // The ring, and its claws about their feet.
    const held = read.ring(t, made.ringAt)
    applyPose(ring, held)
    ring.updateMatrixWorld()
    hinge.makeRotationAxis(axis, held.open * 0.24)
    for (const claw of claws) {
      claw.matrix.makeTranslation(foot).multiply(hinge).multiply(off.makeTranslation(back))
      claw.matrixWorldNeedsUpdate = true
    }

    // The stone: in its claws, or clear of them; and while the camera is carried from one place to
    // the other, wherever the camera is.
    const free = read.stone(t, made.stoneAt)
    const { carry } = journey
    const carried = carry && t > carry.from ? (t >= carry.to ? 1 : 0.5) : 0
    stone.position.copy(SEATED).applyMatrix4(ring.matrixWorld)
    stone.quaternion.copy(ring.quaternion)
    if (free.free > 0 && carried < 1) {
      const weight = free.free
      stone.position.lerp(FREED.set(...free.at), weight)
      stone.quaternion.slerp(turned.setFromEuler(euler.set(free.turn[0], free.turn[1], free.turn[2], "YXZ")), weight)
      if (carried) stone.position.set(...free.at).add(camera.position).sub(at3.set(...carry.start))
      // It goes on turning a little by itself, and is home again when the claws have it.
      const life = weight * (carry ? 1 - smoothstep(t, carry.from - 0.16, carry.from) : 1)
      stone.quaternion.multiply(spun.setFromAxisAngle(UPWARD, free.spin + 0.22 * Math.sin(SECONDS.value * 0.11) * life))
    }
    stone.updateMatrixWorld()
    made.own.uHeld.value = carried === 1 ? 1 : 1 - smoothstep(free.free, 0, 0.25)

    // Another stone is chosen: one turns into the other.
    const kind = STONES[chosenStone()]
    const { uBend, uDrinks } = made.own
    const pace = ride.still ? 1e6 : 4
    for (let index = 0; index < 3; index++) {
      uBend.value.setComponent(index, damp(uBend.value.getComponent(index), kind.bend[index], pace, delta))
      uDrinks.value.setComponent(index, damp(uDrinks.value.getComponent(index), kind.drinks[index], pace, delta))
      metal.uStoneColour.value.setComponent(index, 0.42 * Math.exp(-1.3 * uDrinks.value.getComponent(index)))
    }

    // The room goes with the stone and the ring: what is lit from one side here is lit so there. Drawing
    // back from the stone, its lights rise to where they stand over the pale one, and the table is pale.
    const pale = PLACES.pale[0]
    const over = carry ? smoothstep(t, carry.to, carry.to + 0.3) : 0
    const share = clamp(carried === 1 ? 1 : carried ? (camera.position.x - carry.start[0]) / carry.by[0] : 0, 0, 1)
    // They lean as the stone does, so whichever way its table looks there is light before it.
    to.set(0, 1, 0).applyQuaternion(stone.quaternion)
    lean.setFromAxisAngle(ACROSS, LEAN * (Math.acos(clamp(to.y, -1, 1)) - STOOD))
    const { at: ats, right, up, colour } = BOUNCE.panel
    const stands = read.lamp(t, made.lampAt)
    const risen = free.free * smoothstep(to.y, 0.6, 0.9)
    const rise = free.free * (free.at[1] - HANGS)
    const dimmed = Math.max(risen, carry ? smoothstep(stands.power, 10, 200) : 1)
    RIG.forEach((panel, index) => {
      if (!ats.value[index]) return
      ats.value[index].copy(panel.at).applyQuaternion(lean).add(MIDDLE)
      ats.value[index].x += pale * share
      if (carry) ats.value[index].y += (carry.by[1] * share + rise) * (1 - over)
      colour.value[index].copy(panel.colour).multiplyScalar(index === BEHIND ? dimmed : 1)
      right.value[index].copy(panel.right).applyQuaternion(lean)
      up.value[index].copy(panel.up).applyQuaternion(lean)
      if (index === BEHIND && risen > 0) {
        ats.value[index].lerp(at3.copy(RISEN.at).add(FREED), risen)
        right.value[index].lerp(RISEN.right, risen)
        up.value[index].lerp(RISEN.up, risen)
      }
    })
    // The lamp goes round, by the page and a very little by itself; over the pale stone the stone's net
    // of light goes with it.
    const { far } = stands
    const round = stands.round + 0.05 * Math.sin(SECONDS.value * 0.16) * over
    const now = [round.toFixed(3), stands.high.toFixed(3), uDrinks.value.x.toFixed(2), uDrinks.value.z.toFixed(2), stone.position.x.toFixed(3), ring.position.x, over > 0].join()
    lamp.intensity = stands.power
    blue.intensity = 90 * stands.blue
    cloth.material.opacity = read.cloth(t, made.clothAt).down
    cloth.visible = cloth.material.opacity > 0.01
    if (now !== made.thrown) {
      made.thrown = now
      to.set(Math.sin(round) * Math.cos(stands.high), Math.sin(stands.high), Math.cos(round) * Math.cos(stands.high))
      room.uLamp.value.set(to.x, to.y, to.z, 0.8)
      lamp.target.position.copy(over > 0 ? stone.position : MIDDLE)
      lamp.position.copy(to).multiplyScalar(far).add(lamp.target.position)
      // It shines a little past the ring, so the ring stands in the middle of its light, and that light
      // is drawn in: it has gone where the picture ends.
      if (over > 0) lamp.target.position.addScaledVector(at3.set(to.x, 0, to.z), -1)
      lamp.angle = over > 0 ? 0.33 : 0.35
      lamp.updateMatrixWorld()
      lamp.target.updateMatrixWorld()
      if (over > 0) net.throws(lamp.position, ring, stone)
      stirShadows()
    }
    net.over.visible = over > 0
    net.over.material.uniforms.uGive.value.setScalar((over * 3 * stands.power * 0.55) / (Math.PI * far * far))

    // What the metal finds below it: a pale card before the ring, and over the pale stone the pool
    // of light on the lamp's side, no brighter than the lamp yet makes it.
    metal.uCardColour.value.copy(room.uCardColour.value).multiplyScalar(carried === 1 ? dimmed : 1)
    const { x, z } = room.uLamp.value
    room.uCard.value.set(-0.8 + pale * share + 1.5 * x * over, 0.8 + (1.7 * z - 1.2) * over, 1.35 + 1.2 * over, 0.9 + 1.6 * over)
    room.uUnder.value.set(0.004 + 0.03 * over, 0.005 + 0.033 * over, 0.007 + 0.036 * over)
  }, -3)
  return made && <primitive object={made.group} />
}
