"use client"

// The tea table: what this world has that no kit makes. The slate, the cloth behind, the glass and
// the pot, the water poured, the steam. A page's journey names it as its `Scene`; both pages name
// the same one, so it is made once and kept.
import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"
import { getRide } from "../store"
import { poseTrack } from "../world/pose"
import { LIVE } from "../world/Products"
import { FEET, POT, TUMBLER } from "../world/world"
import Glass, { levelAt } from "./Glass"
import Glassware from "./Glassware"
import Slate from "./Slate"
import Steam from "./Steam"
import { LONG, poured } from "./leaves"
import { CLOTH, CLOTH_GLSL, LIGHT, setBlend } from "./light"

function Cloth() {
  const mesh = useMemo(() => {
    const material = new THREE.ShaderMaterial({
      uniforms: { uPool: LIGHT.uPool },
      vertexShader: "varying vec2 vAt; void main() { vec4 at = modelMatrix * vec4(position, 1.0); vAt = at.xy; gl_Position = projectionMatrix * viewMatrix * at; }",
      fragmentShader: `varying vec2 vAt;\n${CLOTH_GLSL}\nvoid main() { gl_FragColor = vec4(teaCloth(vAt), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
    })
    const made = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), material)
    made.position.set(0, 14.9, CLOTH.z)
    made.renderOrder = -5
    return made
  }, [])
  return <primitive object={mesh} />
}

// The glass's own track in a journey's `poses`: `water` 0 to 1, `steep` (how far the colour has come),
// `open` (the leaves), `steam`; `away`, 1 where the glass is off the table; `run`, 1 where the pour is played; `front`, how much light falls on the
// board from before it; and `flat`, 1 where the second page has laid it out.
const REST = { water: 1, steep: 1, open: 1, steam: 1, away: 0, run: 0, front: 0, flat: 0 }
const tracks = new WeakMap()
function track(journey) {
  if (!journey) return null
  if (!tracks.has(journey)) tracks.set(journey, poseTrack(journey.poses?.tea, REST))
  return tracks.get(journey)
}

const STILL = 13 // the second of the pour shown to a visitor who asked for no motion

const SHEETS = [
  { at: [TUMBLER.at[0] - 0.05, TUMBLER.at[1] + 0.84, TUMBLER.at[2] - 0.05], wide: 0.62, tall: 1.75, strong: 1 },
  { at: [TUMBLER.at[0] + 0.10, TUMBLER.at[1] + 0.84, TUMBLER.at[2] + 0.06], wide: 0.50, tall: 1.35, strong: 0.7 },
  { at: [POT.at[0] + POT.spout[0] * (POT.radius + 0.40), POT.at[1] + 0.86, POT.at[2] + POT.spout[1] * (POT.radius + 0.40)], wide: 0.40, tall: 1.5, strong: 0.8 },
]

export default function Shoot({ lite }) {
  const now = useMemo(() => ({ ...REST, pour: 0, stir: 0, turned: 0, seconds: 0, level: 0, played: LONG, left: 0 }), [])
  const glow = useRef(null)
  const front = useRef(null)
  const heap = useRef(null) // the leaves in the carton's window
  const built = useRef(null)
  useFrame((state, delta) => {
    const ride = getRide()
    track(ride.journey)?.(ride.t, now)
    now.seconds = ride.still ? 0 : state.clock.elapsedTime
    // Whoever comes down to it sees it poured; whoever comes back up to it finds it made.
    now.played += Math.min(delta, 0.1)
    if (now.run < 0.01) now.left = ride.t
    else if (now.left !== null) {
      now.played = now.left > ride.t ? Math.max(LONG, now.played) : 0
      now.left = null
    }
    now.still = ride.still
    if (ride.still) now.played = STILL
    const made = poured(now.played)
    now.pour = made.pour * now.run
    now.stir = made.stir * now.run
    for (const key of ["water", "steep", "open"]) now[key] = Math.max(now[key], made[key] * now.run)
    now.turned = made.turned
    now.level = levelAt(now.water)
    LIGHT.uSeconds.value = now.seconds % 1000
    LIGHT.uLevel.value = now.level
    LIGHT.uFolded.value = 1 - now.flat
    LIGHT.uBrewed.value = THREE.MathUtils.smoothstep(now.steep, 0, 0.7)
    const carton = LIVE.get("carton")
    setBlend(carton?.variant, carton?.next, carton?.next ? carton.fade : 0)
    // Once for each carton that is built.
    if (carton && built.current !== carton.root) {
      built.current = carton.root
      heap.current = null
      carton.root.traverse((part) => {
        const { geometry, material } = part
        // Ink on rough board: hardly any shine of its own, so its green stays deep.
        if (material?.isMeshPhysicalMaterial && material.map) material.specularIntensity = 0.3
        const tea = geometry?.userData.tea
        if (!tea) return
        if (tea === "behind") {
          material.side = THREE.FrontSide
          material.specularIntensity = 0
          material.emissive.setRGB(0.034, 0.0115, 0.003)
        } else material.vertexColors = true
        if (tea === "window") heap.current = part
        material.needsUpdate = true
      })
    }
    if (heap.current) {
      heap.current.material.color.copy(LIGHT.uHeap.value)
      // Nothing lies behind the window of a sheet of board.
      heap.current.visible = now.flat < 0.5
    }
    glow.current.color.copy(LIGHT.uLamp.value)
    glow.current.intensity = 1.7 * now.water * LIGHT.uBrewed.value * (1 - now.away)
    front.current.intensity = 90 * now.front
  }, -2)
  return (
    <>
      <Cloth />
      <Slate lite={lite} feet={FEET} />
      <Glass state={now} lite={lite} />
      <Glassware state={now} />
      <Steam state={now} sheets={SHEETS} />
      {/* What the tea throws on the carton beside it. */}
      <pointLight ref={glow} position={[TUMBLER.at[0], 0.5, TUMBLER.at[2]]} distance={3} decay={2} />
      <pointLight ref={front} position={[2.4, 4.4, 4.6]} color="#fff0d8" distance={9} decay={2} />
    </>
  )
}
