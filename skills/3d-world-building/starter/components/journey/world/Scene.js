"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { createElement, useEffect, useMemo, useRef, useSyncExternalStore } from "react"
import * as THREE from "three"
import { frameStand } from "../standView"
import { HOME } from "../journeys/home"
import { ramp } from "../journeys/rig"
import { samplePath, smooth } from "../path"
import { plainPicture } from "../renderer"
import { assetsArrived, getRide, getJourney, setUi, shadowsStirred, watchJourney } from "../store"
import Sky from "../shared/Sky"
import { createLook, resolveLook } from "../shared/look"
import { THEME } from "../theme"
import Air from "./Air"
import Assets from "./Assets"
import Beams from "./Beams"
import { moveHand } from "./hand"
import { HAZE_CLOCK, installHaze } from "./haze"
import { SCENE_PARTS } from "./kits"
import Scatter from "./Scatter"
import { SHADE, bakeShade, footed, setShade } from "./shade"
import { GLOW, SECONDS, SKY, SUN, TIME, createDepth, createMaterial, createWater } from "./style"
import * as world from "./world"

// The scene: what is worked out for every picture, and what is drawn. It knows nothing about
// what the world is. The world file (world.js) hands it these eight, each empty (null, []) or {}
// where the world has none; the bundler wants every name there:
//   TERRAIN   { geometry, heightAt }: ground that is not flat (terrain.js)
//   BUILT     one geometry of everything fixed (build.js)
//   SCATTER   [{ geometry, spots }]: small things set down many times (Scatter.js); `afloat:
//             true` for what stands on nothing, which is then not shaded toward a foot
//   WATER     [{ at: [x, y, z], size: [w, d], color, waves }]: level sheets of water that move
//             (`waves` 0 still, 1 a harbour, 2 open sea; style.js)
//   AIR       [{ kind, ...changes }]: what drifts in the air: dust, snow, rain, leaves,
//             fireflies, embers, bubbles (Air.js)
//   LAMPS     [{ at: [x, y, z], color, power, reach }]: lights of the world's own
//   ASSETS    [{ model | image, at, ... }]: what is loaded from files, the owner's own model or
//             photograph or logo (Assets.js)
//   SETTING   how the world is lit and seen (below): an interior is not lit like a hillside
// and the theme says how things are shaded (theme.js `style`, style.js).
//
// A world may also name BEAMS: light seen in the air, from a lamp, a projector or a window
// (Beams.js). Optional, like a kit's names.
//
// A kit (a product on a stage, parts that move, a captured place) adds names of its own
// (PRODUCTS, MOVING, PLACES...) and the component that draws them (kits.js, written by the
// skill's scripts). Those names are optional: a world that has none simply leaves them out.

// Read through a copy, so that a name a world does not export is plain undefined here. Asked of
// the module itself, the bundler refuses a name that is not there.
const WORLD = { ...world }

// The defaults suit open country. A room, a street at night or a model on a table each want
// their own: see the example worlds.
const SETTING = {
  sun: 1, // how strong the sun is, against the theme's own light
  ambient: 1, // and the light from the sky that fills the shadows
  fog: 1, // how thick the air is; 0 for a room
  shadow: [64, 560], // metres round the view that shadows are worked out for, least and most
  sunAt: 900, // how far off the sun's light is set, in metres: about 40 for a room, so that its
  // shadows are worked out over the room's depth and not a landscape's
  bias: [-0.0004, 0.5], // shadow bias and normal bias: both far smaller indoors (-0.0003, 0.02)
  near: 0.3, // the nearest the camera sees, in metres; 0.05 where it passes close to things
  floor: 0, // the height of the ground the shadows are worked out round (a sea bed below 0, say)
  sunY: null, // the sun's height, where it belongs to the world and not the palette (a desk lamp
  // overhead): every palette tried then keeps it. Otherwise the theme's light says it.
  evenFog: false, // true: the air is as thick high up as low down (under water, inside a hall);
  // otherwise it thins with height, so open country reads from the air
  mist: null, // how much of the air lies low along the ground (haze.js): 0 none, 1 open country,
  // 3 a misty morning. Left out: 1, or none where the air is even
  mistTop: 14, // metres above the floor by which that mist has thinned to about a third
  sunHaze: 0.5, // how far the air takes the sun's colour, looking toward the sun (0 to 1)
  shade: 1, // how deep the shade is where things meet (shade.js): 0 none, up to about 1.6
  shadeBox: null, // [x0, y0, z0, x1, y1, z1]: the part of the world that shade is worked out
  // for. Left out, it is where what was built stands
  rim: 0.2, // how much of the sky's light glances off the edges of upright and round things
  ...world.SETTING,
}

const UP = new THREE.Vector3(0, 1, 0)

// A page may bring things of its own into the scene: its journey names the component (`Scene`).
function Extras(props) {
  const scene = useSyncExternalStore(watchJourney, () => getJourney()?.Scene, () => undefined)
  return scene ? createElement(scene, props) : null
}

export default function Scene({ lite }) {
  const gl = useThree((state) => state.gl)
  const look = useRef(createLook())
  const sunDir = useRef(new THREE.Vector3(-0.5, 0.5, 0.62).normalize())
  const fogDensity = useRef(0.0008)
  const position = useRef([0, 0, 0])
  const aim = useRef([0, 0, 0])
  const lean = useRef([0, 0]) // the pointer, eased
  const projected = useRef(new THREE.Vector3())
  const pens = useRef(new Map()) // how much of each note is written, 0..1
  const widths = useRef({ across: 0, of: new Map() }) // each note's width and rise, measured once
  const sun = useRef()
  const sunTarget = useRef()
  const sky = useRef()
  const fog = useRef()
  const riding = useRef(null) // the journey the notes were last written for
  const turns = useRef([new THREE.Quaternion(), new THREE.Quaternion()]) // the rail's view, and the framed one
  const shadowFrom = useRef([]) // what the shadows were last worked out from

  // Everything is made once, with every material there from the start: shaders are compiled
  // under the loader, and one that turned up later would hold the page while it compiled.
  const made = useMemo(() => {
    const style = THEME.style || "matte"
    // The shade where things meet is worked out here, once (shade.js), and every material made
    // below reads it. A lighter picture looks about it twice a pixel, a full one four times.
    // On a machine with no graphics card the lighter picture goes without the shade, the low
    // air and the light seen in the air (renderer.js): it is drawn as fast as it ever was.
    const plain = lite && plainPicture(gl.getContext())
    // The air is three's own fog, written over once for everything drawn (haze.js), here, before
    // the first material is compiled.
    installHaze(plain ? { mist: 0, sunHaze: 0 } : { mist: SETTING.mist ?? (SETTING.evenFog ? 0 : 1), mistTop: SETTING.mistTop, sunHaze: SETTING.sunHaze, floor: SETTING.floor })
    SHADE.on = SETTING.shade > 0
    SHADE.taps = lite ? 2 : 4
    SHADE.rim.value = SETTING.rim
    // No side longer than the device can hold in a texture of three dimensions (256 at the least).
    const context = gl.getContext()
    const most = Math.min(lite ? 256 : 512, context.getParameter(context.MAX_3D_TEXTURE_SIZE) || 256)
    const shadeMap = setShade(SHADE.on && !plain ? bakeShade({ built: world.BUILT, terrain: world.TERRAIN, scatter: world.SCATTER || [], box: SETTING.shadeBox, cells: lite ? 600000 : 1400000, most }) : null, SETTING.shade)
    return {
      plain,
      shadeMap,
      ground: createMaterial(style),
      things: createMaterial(style, { reveal: true }),
      depth: createDepth(),
      strewn: createMaterial(style, { footed: true }),
      water: (world.WATER || []).map((sheet) => createWater({ color: sheet.color, waves: sheet.waves ?? 1 })),
    }
  }, [])
  useEffect(() => () => Object.values(made).flat().forEach((material) => material?.dispose?.()), [made])

  useEffect(() => {
    sun.current.target = sunTarget.current
  }, [])

  useFrame((state, delta) => {
    const ride = getRide()
    const journey = ride.journey || HOME
    // A film page has no rail and no light of the scene's: its own stage draws it.
    if (journey.film) return
    const t = ride.t
    const camera = state.camera
    const from = resolveLook(look.current, ride.palette, ramp(journey.daylight, t))
    setUi(from.ui)
    TIME.value = ride.world
    // Things that give light of their own show most at night.
    GLOW.value = from.glowLife
    // Water moves by the scene's clock (which stops when the scene holds still, and for reduced
    // motion), and gives back the sky of the hour.
    SECONDS.value = state.clock.elapsedTime
    HAZE_CLOCK.value[0] = state.clock.elapsedTime
    // A machine that cannot keep up lets the shade go, over a second or so, and has it back the
    // same way (fitMachine in the store): the foot shade and the sheen stay, which cost nothing.
    const block = ride.light ? 0 : 1
    SHADE.block.value = ride.still ? block : THREE.MathUtils.clamp(SHADE.block.value + Math.sign(block - SHADE.block.value) * delta * 1.2, 0, 1)
    SKY.value.copy(from.skyHorizon).lerp(from.skyTop, 0.25)

    // The camera rides a rail. Where it is and where it looks both come straight off the path:
    // nothing trails behind, so nothing swings when the scroll starts or stops. The pointer leans
    // the view a touch, eased so a flick of the mouse cannot jolt it.
    const portrait = state.size.width < state.size.height
    // A tall window sees a narrow slice. A journey may give a rail made for it (`cameraPortrait`);
    // without one the wide rail is used, tipped down and opened up so the subject clears the
    // sheet of copy docked at the foot of a phone.
    const tall = portrait && journey.cameraPortrait
    const fov = samplePath(tall || journey.camera, t, position.current, aim.current)
    camera.position.set(position.current[0], position.current[1], position.current[2])
    camera.lookAt(aim.current[0], aim.current[1], aim.current[2])
    if (portrait && !tall) camera.rotateX(-0.2)
    let wanted = fov + (portrait && !tall ? 14 : 0)
    // Where the page keeps a box free for a thing of the scene's (`data-journey-stand`, and `stand`
    // in the journey), the visitor walks on to it and the view is set so the thing fills that
    // box, whatever the window's shape.
    const framed = !portrait && ride.stand && journey.stand ? journey.stand.amount(t) : 0
    if (framed > 0) {
      const [rest, set] = turns.current
      const { eye } = journey.stand
      rest.copy(camera.quaternion)
      camera.position.set(
        position.current[0] + (eye[0] - position.current[0]) * framed,
        position.current[1] + (eye[1] - position.current[1]) * framed,
        position.current[2] + (eye[2] - position.current[2]) * framed
      )
      wanted += framed * (frameStand(camera, journey.stand, ride.stand, state.size.width, state.size.height) - wanted)
      if (framed < 1) camera.quaternion.slerpQuaternions(rest, set.copy(camera.quaternion), framed)
    }
    if (ride.still) {
      lean.current[0] = lean.current[1] = 0
    } else {
      const settle = 1 - Math.exp(-Math.min(delta, 0.1) * 2.5)
      // A finger is not a pointer: where it last touched says nothing about where to look from.
      lean.current[0] += ((ride.pointerLive ? ride.pointer[0] : 0) - lean.current[0]) * settle
      lean.current[1] += ((ride.pointerLive ? ride.pointer[1] : 0) - lean.current[1]) * settle
      // A journey may let the view shift a little with the pointer, round what it looks at
      // (`parallax`, metres at the most): near things and far ones part, which is depth on a
      // stop where nothing else moves the camera.
      if (journey.parallax) {
        const reach = Math.hypot(aim.current[0] - camera.position.x, aim.current[1] - camera.position.y, aim.current[2] - camera.position.z)
        const across = lean.current[0] * journey.parallax
        const up = lean.current[1] * journey.parallax * 0.5
        camera.translateX(across)
        camera.translateY(up)
        camera.rotateY(Math.atan2(across, reach))
        camera.rotateX(-Math.atan2(up, reach))
      }
      camera.rotateY(-lean.current[0] * 0.007)
      camera.rotateX(lean.current[1] * 0.004)
    }
    camera.updateMatrixWorld()
    // High up nothing is close, so the near plane moves out and far ground keeps its precision.
    // Both only change past a threshold: a projection made over on every picture costs, and a
    // picture compared pixel for pixel must knock them off first (references/measuring.md).
    const near = THREE.MathUtils.clamp(camera.position.y * 0.04, SETTING.near, 24)
    if (Math.abs(camera.fov - wanted) > 0.01 || Math.abs(camera.near - near) > near * 0.04) {
      camera.fov = wanted
      camera.near = near
      camera.updateProjectionMatrix()
    }
    // Where the visitor's hand is in the world now, for what answers it (hand.js).
    moveHand(camera, ride, state.clock.elapsedTime, Math.min(delta, 0.1))

    // Light: the sun behind the visitor's left shoulder, so the faces they see are the lit ones
    // and the shadows run away ahead of them. The sky fills those shadows. A page that travels
    // the other way takes the sun round with it (`sunSpin`, radians about the vertical).
    sunDir.current.set(-0.5, (SETTING.sunY ?? from.sunY) * 1.6 + 0.03, 0.62).normalize()
    if (journey.sunSpin) sunDir.current.applyAxisAngle(UP, journey.sunSpin(t))
    SUN.value.copy(sunDir.current)
    // The shadows are worked out round the patch of ground the camera is looking at.
    const reach0 = THREE.MathUtils.clamp((camera.position.y - SETTING.floor) / Math.max(camera.position.y - aim.current[1], 1), 0, 1)
    const focusX = camera.position.x + (aim.current[0] - camera.position.x) * reach0
    const focusZ = camera.position.z + (aim.current[2] - camera.position.z) * reach0
    sun.current.position.set(focusX + sunDir.current.x * SETTING.sunAt, SETTING.floor + sunDir.current.y * SETTING.sunAt, focusZ + sunDir.current.z * SETTING.sunAt)
    sunTarget.current.position.set(focusX, SETTING.floor, focusZ)
    sunTarget.current.updateMatrixWorld()
    sun.current.color.copy(from.key)
    sun.current.intensity = from.light * 2.7 * SETTING.sun
    const reach = THREE.MathUtils.clamp(camera.position.y * 1.5, SETTING.shadow[0], SETTING.shadow[1])
    const shadowCamera = sun.current.shadow.camera
    if (Math.abs(shadowCamera.right - reach) > reach * 0.03) {
      shadowCamera.left = -reach
      shadowCamera.right = reach
      shadowCamera.top = reach
      shadowCamera.bottom = -reach
      shadowCamera.updateProjectionMatrix()
    }
    // The shadows are worked out again only when something they depend on has changed: where the
    // sun stands, how far its shadows reach, how much of the world is built, a file arriving, a
    // thing posed by the ride (`poses`) or moved by itself (stirShadows in the store), or a page's own
    // things (which may move, every frame unless its journey says `sceneMoves: "ride"`: only as
    // the ride does). At rest none of these change, and the whole world was being drawn
    // a second time, into the shadow map, thirty times a second for the same picture.
    const shadows = state.gl.shadowMap
    if (shadows.enabled) {
      shadows.autoUpdate = false
      const was = shadowFrom.current
      const at = sun.current.position
      const aimed = sunTarget.current.position
      const now = [at.x, at.y, at.z, aimed.x, aimed.z, shadowCamera.right, TIME.value, journey, assetsArrived(), journey.Scene || journey.poses ? t : 0, shadowsStirred()]
      if ((journey.Scene && journey.sceneMoves !== "ride") || now.some((value, index) => value !== was[index])) {
        shadows.needsUpdate = true
        shadowFrom.current = now
      }
    }
    sky.current.color.copy(from.skyTop).lerp(from.skyHorizon, 0.55)
    sky.current.groundColor.copy(from.bounce)
    sky.current.intensity = from.ambient * 1.6 * SETTING.ambient

    // Air: thin from altitude so the whole place reads, thicker near the ground.
    fogDensity.current = (SETTING.evenFog ? 0.0016 : THREE.MathUtils.lerp(0.0016, 0.00042, THREE.MathUtils.smoothstep(camera.position.y - SETTING.floor, 20, 420))) * SETTING.fog
    fog.current.color.copy(from.fog)
    fog.current.density = fogDensity.current

    // Notes: pinned to the world. Each is written out, in its own time, once the visitor reaches
    // it. Tying the pen to the scroll left a note half written wherever the visitor stopped.
    const { width, height } = state.size
    const wrote = Math.min(delta, 0.1)
    if (widths.current.across !== width || riding.current !== journey) {
      widths.current.across = width
      widths.current.of.clear()
    }
    if (riding.current !== journey) {
      riding.current = journey
      pens.current.clear()
    }
    ;(journey.labels || []).forEach((label) => {
      const element = ride.labels.get(label.id)
      if (!element) return
      const due = t >= label.from
      const before = pens.current.get(label.id) || 0
      const fade = 1 - smooth(label.to - 0.12, label.to, t)
      const point = projected.current.set(label.anchor[0], label.anchor[1], label.anchor[2]).project(camera)
      // Close to, the top of a tall thing leaves the frame. Its note stays, and slides down it;
      // it only goes once the point is far above the view.
      const above = point.y - 1
      // Nor is a note written while its point is still behind the copy: it waits to come clear.
      const left = (point.x * 0.5 + 0.5) * width
      const column = label.loose ? 0 : ride.clear[1]
      const clear = column ? smooth(column - 10, column + 36, left) : 1
      const visible = !(label.wide && portrait) && (due || before > 0) && fade * clear > 0.01 && point.z < 1 && Math.abs(point.x) < 1.05 && point.y > -1.05 && above < 1.1
      if (!visible) {
        if (element.style.opacity !== "0") element.style.opacity = "0"
        if (!due && before > 0) pens.current.set(label.id, 0)
        return
      }
      // Written in about a second, and rubbed out faster if the visitor goes back past it.
      const written = ride.still ? (due ? 1 : 0) : THREE.MathUtils.clamp(before + (due ? wrote / (label.kind === "lead" ? 1.15 : 0.8) : -wrote / 0.3), 0, 1)
      let side = label.side
      let size = widths.current.of.get(label.id)
      if (size === undefined) {
        // From the point to the far end of the words, and how far the words stand above it. A
        // long title runs past its box, so the box alone would measure short.
        const words = element.lastElementChild
        const offset = (name) => parseFloat(element.style.getPropertyValue(name)) || 0
        size = [Math.max(words?.offsetWidth || 260, words?.firstElementChild?.scrollWidth || 0) + offset("--tx"), (words?.offsetHeight || 56) + offset("--ty") + 4]
        widths.current.of.set(label.id, size)
      }
      // A note turns the other way where it would run off the edge or under the copy.
      const room = size[0] + 28
      const toRight = width - left
      const toLeft = left - column
      if (side === "right" && toRight < room && toLeft > toRight) side = "left"
      else if (side === "left" && toLeft < room && toRight > toLeft) side = "right"
      // Words below their point have no other side to turn to: they slide in from the edge, a
      // little. On a phone there is rarely room on either side, so every note may slide, and far.
      const slide = portrait ? 420 : side === "below" ? 160 : 0
      const placed = side === "left" ? Math.min(Math.max(left, room), left + slide) : Math.max(Math.min(left, width - room), left - slide)
      // Words above the point need their own height clear below the header bar.
      let top = (-point.y * 0.5 + 0.5) * height
      if (side !== "below") top = Math.max(top, ride.clear[0] + size[1] + 10)
      element.style.transform = `translate3d(${placed.toFixed(1)}px, ${top.toFixed(1)}px, 0)`
      // A note slides whole, its ring and leader with its words: slid far on a phone it would point
      // at nothing, so there it fades out instead of standing beside the wrong thing.
      const astray = portrait ? 1 - smooth(24, 64, Math.abs(placed - left)) : 1
      element.style.opacity = (fade * clear * astray * (1 - smooth(0.7, 1.1, above))).toFixed(2)
      if (element.dataset.side !== side) element.dataset.side = side
      if (written !== before) {
        pens.current.set(label.id, written)
        element.style.setProperty("--draw", written.toFixed(3))
      }
    })
  }, -5)

  return (
    <>
      <fogExp2 ref={fog} attach="fog" args={["#000000", 0.0008]} />
      <Sky look={look} sunDir={sunDir} />
      <hemisphereLight ref={sky} intensity={1} />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={lite ? [1024, 1024] : [2048, 2048]}
        shadow-camera-near={0.5}
        shadow-camera-far={SETTING.sunAt * 2.9}
        shadow-bias={SETTING.bias[0]}
        shadow-normalBias={SETTING.bias[1]}
      />
      <object3D ref={sunTarget} />
      {world.TERRAIN && <mesh geometry={world.TERRAIN.geometry} material={made.ground} receiveShadow />}
      {world.BUILT && <mesh geometry={world.BUILT} material={made.things} customDepthMaterial={made.depth} castShadow receiveShadow frustumCulled={false} />}
      {(world.SCATTER || []).map((set, index) => (
        <Scatter key={index} geometry={footed(set.geometry, set.afloat)} material={made.strewn} spots={set.spots} />
      ))}
      {(world.WATER || []).map((sheet, index) => (
        <mesh key={index} rotation-x={-Math.PI / 2} position={sheet.at} material={made.water[index]} receiveShadow>
          <planeGeometry args={sheet.size} />
        </mesh>
      ))}
      {(world.AIR || []).map((set, index) => (
        <Air key={index} index={index} set={set} look={look} lite={lite} />
      ))}
      {(world.LAMPS || []).map((lamp, index) => (
        <pointLight key={index} position={lamp.at} color={lamp.color} intensity={lamp.power} distance={lamp.reach} decay={2} />
      ))}
      {world.ASSETS?.length > 0 && <Assets list={world.ASSETS} />}
      {WORLD.BEAMS?.length > 0 && !made.plain && <Beams list={WORLD.BEAMS} fogDensity={fogDensity} floor={SETTING.floor} soft={lite} />}
      {SCENE_PARTS.map((Part, index) => (
        <Part key={index} world={WORLD} setting={SETTING} look={look} fogDensity={fogDensity} lite={lite} />
      ))}
      <Extras look={look} fogDensity={fogDensity} lite={lite} />
    </>
  )
}
