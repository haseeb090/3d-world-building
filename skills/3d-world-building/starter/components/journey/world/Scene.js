"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { createElement, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import * as THREE from "three"
import { frameStand, widen } from "../standView"
import { HOME } from "../journeys/home"
import { ramp } from "../journeys/rig"
import { samplePath, smooth } from "../path"
import { placeNote } from "../placeNote"
import { plainPicture } from "../renderer"
import { assetsArrived, getRide, getJourney, setUi, shadowsStirred, watchJourney } from "../store"
import Sky from "../shared/Sky"
import { createPuffs } from "../shared/clouds"
import { createLook, resolveLook } from "../shared/look"
import { THEME } from "../theme"
import Air from "./Air"
import Assets from "./Assets"
import Beams from "./Beams"
import { BOUNCE, createBounce, setPanels } from "./bounce"
import { moveHand } from "./hand"
import { HAZE_CLOCK, installHaze } from "./haze"
import { SCENE_PARTS } from "./kits"
import { createMirror } from "./mirror"
import { buildAhead } from "./once"
import Picture, { PICTURE, installCurve } from "./Picture"
import Scatter from "./Scatter"
import { SHADE, bakeShade, footed, setShade } from "./shade"
import { GLOW, GROWS, SECONDS, SKY, SUN, TIME, WIND, createDepth, createGlass, createMaterial, createWater, installShadows, waterSheet } from "./style"
import { useSurface, usedSurfaces } from "./surface"
import { drawSurfaces, evenSurface, whole } from "./surfaces"
import { THIN, createThinDepth, leavesOf } from "./thin"
import * as world from "./world"

// The scene: what is worked out for every picture, and what is drawn. It knows nothing about
// what the world is. The world file (world.js) hands it these eight, each empty (null, []) or {}
// where the world has none; the bundler wants every name there:
//   TERRAIN   { geometry, heightAt }: ground that is not flat (terrain.js)
//   BUILT     one geometry of everything fixed (build.js)
//   SCATTER   [{ geometry, spots }]: small things set down many times (Scatter.js); `afloat:
//             true` for what stands on nothing, which is then not shaded toward a foot
//   WATER     [{ at: [x, y, z], size: [w, d], color, waves, ... }]: level sheets of water that
//             move (`waves` 0 still, 1 a harbour, 2 open sea; style.js has the rest)
//   AIR       [{ kind, ...changes }]: what drifts in the air: dust, snow, rain, leaves,
//             fireflies, embers, bubbles (Air.js)
//   LAMPS     [{ at: [x, y, z], color, power, reach }]: lights of the world's own
//   ASSETS    [{ model | image, at, ... }]: what is loaded from files, the owner's own model or
//             photograph or logo (Assets.js)
//   SETTING   how the world is lit and seen (below): an interior is not lit like a hillside
// and the theme says how things are shaded (theme.js `style`, style.js).
//
// A world may also name, and only where it has them:
//   BEAMS     light seen in the air, from a lamp, a projector or a window (Beams.js)
//   MIRROR    one level surface that gives back what stands over it: a wet street, a polished
//             floor, a pool (mirror.js)
//   PANELS    big soft lights round a product, as a photographer sets them (bounce.js)
//   GLASS     [{ geometry, color, thick, bend, rough, split }]: what is seen through, and bends
//             what is behind it (style.js createGlass)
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
  shade: 1, // how deep the shade is where things meet (shade.js): 0 none, up to about 1.6. The light
  // that comes off things (`bounce`) and `lampShade` are worked out from the same cells, and go with it
  shadeBox: null, // [x0, y0, z0, x1, y1, z1]: the part of the world that shade is worked out
  // for. Left out, it is where what was built stands
  rim: 0.2, // how much of the light round a thing glances off its edges
  bounce: 1, // the light that comes off things (bounce.js): 0 none, more than 1 for a lighter room
  lampShade: 4, // how many of LAMPS, from the first, are stopped by what stands in their way
  soft: 1.4, // how soft the edge of the sun's shadows is: 1 is the sharpest
  wind: 1, // how hard the leaves and the grass are blown (flora.js)
  clouds: null, // { cover, tall, size, drift, soft }: heaped clouds (shared/clouds.js)
  picture: {}, // how the picture is exposed, graded and finished (Picture.js)
  ...world.SETTING,
}

const UP = new THREE.Vector3(0, 1, 0)

// A page may bring things of its own into the scene: its journey names the component (`Scene`).
function Extras(props) {
  const scene = useSyncExternalStore(watchJourney, () => getJourney()?.Scene, () => undefined)
  return scene ? createElement(scene, props) : null
}

// A lamp that lights one way: a shaded pendant, a spotlight, a torch. `aim` is the way it points,
// `wide` how far from that its light reaches (radians), `soft` how much of that is its soft edge (0
// to 1), and `shadow: true` gives it sharp shadows of its own (for the one or two that matter).
function Spot({ lamp, bias, lite }) {
  const target = useMemo(() => {
    const at = new THREE.Object3D()
    at.position.set(lamp.at[0] + lamp.aim[0], lamp.at[1] + lamp.aim[1], lamp.at[2] + lamp.aim[2])
    at.updateMatrixWorld()
    return at
  }, [lamp])
  return (
    <spotLight
      position={lamp.at}
      target={target}
      color={lamp.color}
      intensity={lamp.power}
      distance={lamp.reach}
      angle={lamp.wide ?? 0.7}
      penumbra={lamp.soft ?? 0.6}
      decay={2}
      castShadow={Boolean(lamp.shadow) && !lite}
      shadow-mapSize={[640, 640]}
      shadow-camera-near={0.05}
      shadow-bias={bias[0]}
      shadow-normalBias={Math.min(bias[1], 0.02)}
    />
  )
}

// Everything is made once, with every material there from the start: shaders are compiled
// under the loader, and one that turned up later would hold the page while it compiled.
function make(gl, lite) {
  // (Asked now, and remembered: a question waits until the card has done all it has been given to do.)
  gl.capabilities.getMaxAnisotropy()
  const style = THEME.style || "matte"
  // The shade where things meet is worked out here, once (shade.js), and every material made
  // below reads it. A lighter picture looks about it twice a pixel, a full one four times.
  // On a machine with no graphics card the lighter picture goes without the shade, the low
  // air and the light seen in the air (renderer.js): it is drawn as fast as it ever was.
  const plain = lite && plainPicture()
  // The air is three's own fog, written over once for everything drawn (haze.js), here, before
  // the first material is compiled.
  installHaze(plain ? { mist: 0, sunHaze: 0 } : { mist: SETTING.mist ?? (SETTING.evenFog ? 0 : 1), mistTop: SETTING.mistTop, sunHaze: SETTING.sunHaze, floor: SETTING.floor })
  installShadows({ lite })
  installCurve(SETTING.picture)
  SHADE.on = SETTING.shade > 0
  SHADE.taps = lite ? 2 : 4
  SHADE.rim.value = SETTING.rim
  WIND.value = SETTING.wind
  // No side longer than the device can hold in a texture of three dimensions (256 at the least).
  const context = gl.getContext()
  const most = Math.min(lite ? 256 : 512, context.getParameter(context.MAX_3D_TEXTURE_SIZE) || 256)
  const baked = SHADE.on && !plain ? bakeShade({ built: world.BUILT, terrain: world.TERRAIN, scatter: world.SCATTER || [], box: SETTING.shadeBox, cells: lite ? 600000 : 1400000, most }) : null
  const shadeMap = setShade(baked, SETTING.shade)
  // The light that comes off things, worked out from the same cells (bounce.js). What it knows
  // of the wider corners need not be shaded a second time.
  const lamps = world.LAMPS || []
  setPanels(WORLD.PANELS, WORLD.MIRROR?.y)
  const bounce = shadeMap ? createBounce(gl, baked, { amount: SETTING.bounce, lamps, glow: GLOW, sharp: !lite }) : null
  if (bounce) SHADE.weigh.value.set(SHADE.weigh.value.x, SHADE.weigh.value.y * 0.8, SHADE.weigh.value.z * 0.3, 0)
  const stopped = lite ? [] : lamps.slice(0, SETTING.lampShade)
  SHADE.lamps = { point: stopped.filter((lamp) => !lamp.aim).length, spot: stopped.filter((lamp) => lamp.aim).length }
  // What everything is made of is drawn once the world and the page's own things are known (Drawn, below),
  // and what they have none of is not drawn at all (surfaces.js).
  if (world.WATER?.length) useSurface("ripple")
  const surfaces = evenSurface()
  const mirror = !lite && WORLD.MIRROR ? createMirror(WORLD.MIRROR) : null
  PICTURE.mirror = mirror
  // The moments at which something grows into the world: its shadows are its own only about them.
  const births = new Set()
  const born = world.BUILT?.attributes.aBorn?.array || []
  for (let index = 0; index < born.length; index++) if (born[index] !== born[index - 1]) births.add(born[index])
  const sets = (world.SCATTER || []).map((set) => ({ near: set.near, spots: set.spots, geometry: whole(footed((lite && set.lite) || set.geometry, set.afloat)) }))
  // Plants enough to matter have fewer leaves the further off they stand (thin.js).
  for (const { geometry, spots } of sets) if (geometry.attributes.aSway && (geometry.attributes.position.count / 3) * spots.length > 60000) leavesOf(geometry)
  const thinDepth = createThinDepth()
  if (world.TERRAIN) whole(world.TERRAIN.geometry)
  if (world.BUILT) whole(world.BUILT)
  return {
    plain,
    births,
    shadeMap,
    bounce,
    surfaces,
    drawn: 0, // how many of them there were
    mirror,
    puffs: SETTING.clouds && !plain ? createPuffs(gl, lite ? 40 : 64) : null, // (shared/clouds.js)
    ground: createMaterial(style, { ground: world.TERRAIN?.ground }),
    things: createMaterial(style, { reveal: true }),
    depth: createDepth(),
    thinDepth,
    sets: sets.map((set) => {
      const sway = Boolean(set.geometry.attributes.aSway)
      const near = set.near ? set.near * (lite ? 0.6 : 1) : 0
      const { leaves } = set.geometry.userData
      const spots = lite && near ? set.spots.filter((_, at) => at % 3 === 0) : set.spots
      return { geometry: set.geometry, spots, near, leaves, depth: leaves && thinDepth, material: createMaterial(style, { footed: true, sway: sway || Boolean(near), thin: Boolean(leaves), near, side: sway ? THREE.DoubleSide : THREE.FrontSide }) }
    }),
    water: (world.WATER || []).map((sheet) => createWater(sheet)),
    sheets: (world.WATER || []).map((sheet) => waterSheet(sheet, world.TERRAIN)),
    glass: (WORLD.GLASS || []).map(({ geometry, ...kind }) => (whole(geometry), createGlass({ ...kind, lite }))),
  }
}
const unmake = (made) => [...Object.values(made).flat(), ...made.sets.map(({ material }) => material)].forEach((thing) => thing?.dispose?.())

export default function Scene({ lite }) {
  const gl = useThree((state) => state.gl)
  const [made, setMade] = useState(null)
  // In an effect and not in a memo: every material is told of what is made here through uniforms
  // they share (shade.js, bounce.js, mirror.js), and React's strict mode makes a memo twice and
  // keeps the first, which those no longer point at.
  useLayoutEffect(() => {
    const next = make(gl, lite)
    setMade(next)
    return () => unmake(next)
  }, [gl, lite])
  return made && <Drawn made={made} lite={lite} />
}

function Drawn({ made, lite }) {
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
  const cast = useRef({ way: new THREE.Vector3(), at: new THREE.Vector3(), across: new THREE.Vector3(), up: new THREE.Vector3(), due: false, since: 0, reach: 0 })
  const settled = useRef(false) // whether the light that comes off things has been worked out once

  useEffect(() => {
    sun.current.target = sunTarget.current
  }, [])

  // The surfaces: under the loader, and again where a page brings one the world had none of. One that comes
  // later still, with the scene on show, is drawn `now`.
  const gl = useThree((state) => state.gl)
  const surface = useCallback((now) => {
    if (made.plain || usedSurfaces().length === made.drawn) return
    made.surfaces.dispose()
    made.surfaces = drawSurfaces(gl, lite ? 512 : 1024, now)
    made.drawn = usedSurfaces().length
  }, [gl, made, lite])
  useEffect(() => buildAhead(() => surface(false)), [surface])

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
    const portrait = state.size.width <= state.size.height
    surface(true)
    // A tall window sees a narrow slice. A journey may give a rail made for it (`cameraPortrait`);
    // without one the wide rail is used, tipped down and opened up so the subject clears the
    // sheet of copy docked at the foot of a phone.
    const tall = portrait && journey.cameraPortrait
    const fov = samplePath(tall || journey.camera, t, position.current, aim.current)
    camera.position.set(position.current[0], position.current[1], position.current[2])
    camera.lookAt(aim.current[0], aim.current[1], aim.current[2])
    if (portrait && !tall) camera.rotateX(-0.2)
    let wanted = fov + (portrait && !tall ? 14 : 0)
    const wider = widen(state.size.width, state.size.height)
    if (wider > 1) wanted = (Math.atan(Math.tan((wanted * Math.PI) / 360) * wider) * 360) / Math.PI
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
      // (Put to rest outright once it is too near to see, or the camera would be moving its last digit
      // for a quarter of a minute.)
      for (let axis = 0; axis < 2; axis++) {
        const left = (ride.pointerLive ? ride.pointer[axis] : 0) - lean.current[axis]
        lean.current[axis] += Math.abs(left) < 2e-4 ? left : left * settle
      }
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
    const above = camera.position.y - SETTING.floor
    const near = THREE.MathUtils.clamp(above * 0.04, SETTING.near, 24)
    if (Math.abs(camera.fov - wanted) > 0.01 || Math.abs(camera.near - near) > near * 0.04) {
      camera.fov = wanted
      camera.near = near
      camera.updateProjectionMatrix()
    }
    // How much of the world one dot of the picture covers, for the plants (thin.js). Where the machine cannot
    // keep up it is as if the dots were larger, over a second or two.
    THIN.eye.value.copy(camera.position)
    THIN.dot.value.x = ((lite ? 2.8 : 2) * Math.tan((camera.fov * Math.PI) / 360)) / (state.size.height * Math.sqrt(state.viewport.dpr))
    THIN.dot.value.z = THREE.MathUtils.damp(THIN.dot.value.z, ride.light ? 2.5 : 1, ride.still ? 1e3 : 2, delta)
    // Where the visitor's hand is in the world now, for what answers it (hand.js).
    moveHand(camera, ride, state.clock.elapsedTime, Math.min(delta, 0.1))

    // Light: the sun behind the visitor's left shoulder, so the faces they see are the lit ones
    // and the shadows run away ahead of them. The sky fills those shadows. A page that travels
    // the other way takes the sun round with it (`sunSpin`, radians about the vertical).
    sunDir.current.set(-0.5, (SETTING.sunY ?? from.sunY) * 1.6 + 0.03, 0.62).normalize()
    if (journey.sunSpin) sunDir.current.applyAxisAngle(UP, journey.sunSpin(t))
    SUN.value.copy(sunDir.current)
    // The shadows are worked out round the patch of ground the camera is looking at. That patch
    // moves a thirty-second part of its width at a time, which is a whole number of the shadow map's
    // dots: an edge lies where it lay, so it does not crawl as the view moves, and most pictures need
    // no new shadows. The light itself is turned once the sun has gone a tenth of a degree (a third,
    // in the lighter picture).
    const reach0 = THREE.MathUtils.clamp(above / Math.max(camera.position.y - aim.current[1], 1), 0, 1)
    const focusX = camera.position.x + (aim.current[0] - camera.position.x) * reach0
    const focusZ = camera.position.z + (aim.current[2] - camera.position.z) * reach0
    sun.current.color.copy(from.key)
    sun.current.intensity = from.light * 2.7 * SETTING.sun
    const reach = THREE.MathUtils.clamp(above * 1.5, SETTING.shadow[0], SETTING.shadow[1])
    const shadowCamera = sun.current.shadow.camera
    const { way, at, across, up } = cast.current
    if (cast.current.reach !== shadowCamera.right || Math.abs(cast.current.reach - reach) > reach * 0.03) {
      way.copy(sunDir.current)
      cast.current.reach = reach
      shadowCamera.left = -reach
      shadowCamera.right = reach
      shadowCamera.top = reach
      shadowCamera.bottom = -reach
      shadowCamera.updateProjectionMatrix()
    }
    if (way.distanceTo(sunDir.current) > (lite ? 0.006 : 0.0015)) way.copy(sunDir.current)
    across.crossVectors(UP, way).normalize()
    up.crossVectors(way, across)
    at.set(focusX, SETTING.floor, focusZ)
    const pace = shadowCamera.right / 16
    const steps = [across, up, way].map((axis, index) => Math.round(at.dot(axis) / pace / (index < 2 ? 1 : 4)))
    at.set(0, 0, 0).addScaledVector(across, steps[0] * pace).addScaledVector(up, steps[1] * pace).addScaledVector(way, steps[2] * pace * 4)
    sunTarget.current.position.copy(at)
    sunTarget.current.updateMatrixWorld()
    sun.current.position.copy(at).addScaledVector(way, SETTING.sunAt)
    THIN.cast.value.set(THIN.dot.value.x * 1.5, (shadowCamera.right / sun.current.shadow.mapSize.x) * 0.9, Math.max(THIN.dot.value.z, 2))
    THIN.reach = Math.hypot(focusX - camera.position.x, focusZ - camera.position.z) + (shadowCamera.right * 1.5) / Math.max(way.y, 0.17)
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
      let grown = 0
      for (const born of made.births) grown += THREE.MathUtils.clamp((TIME.value - born) / GROWS, 0, 1)
      const now = [...steps, way.x, way.y, way.z, shadowCamera.right, grown, journey, assetsArrived(), journey.Scene || journey.poses ? t : 0, shadowsStirred()]
      if ((journey.Scene && journey.sceneMoves !== "ride") || now.some((value, index) => value !== was[index])) {
        cast.current.due = true
        shadowFrom.current = now
      }
      // In the lighter picture, for every third picture at the most.
      cast.current.since += 1
      if (cast.current.due && (!lite || cast.current.since > 2)) {
        shadows.needsUpdate = true
        cast.current.due = false
        cast.current.since = 0
      }
    }
    sky.current.color.copy(from.skyTop).lerp(from.skyHorizon, 0.55)
    sky.current.groundColor.copy(from.bounce)
    sky.current.intensity = from.ambient * 1.6 * SETTING.ambient
    // The same sky as light coming from each side of it, for what is worked out from the cells and
    // for what is polished. It is worked out again only when it has changed.
    const share = sky.current.intensity / Math.PI
    BOUNCE.high.value.copy(from.skyTop).lerp(from.skyHorizon, 0.35).multiplyScalar(share)
    BOUNCE.low.value.copy(from.skyTop).lerp(from.skyHorizon, 0.85).multiplyScalar(share)
    BOUNCE.ground.value.copy(from.bounce).multiplyScalar(share)
    BOUNCE.sun.value.copy(sunDir.current)
    BOUNCE.sunColour.value.copy(sun.current.color).multiplyScalar(sun.current.intensity)
    if (made.bounce) {
      const { high, low, ground, sunColour } = BOUNCE
      // All of it at once where the view cuts (the first picture, another page, reduced motion, which
      // draws two pictures a second at rest); on the way, a share of it a picture.
      const cut = !settled.current || ride.still || riding.current !== journey
      made.bounce.changed([high, low, ground, sunColour].flatMap(({ value }) => value.toArray()).concat(sunDir.current.toArray(), GLOW.value), cut)
      made.bounce.work(cut ? made.bounce.all * 3 : Math.ceil(made.bounce.all / (ride.light ? 24 : 6)))
      settled.current = true
    }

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
    for (const label of journey.labels || []) {
      const element = ride.labels.get(label.id)
      if (!element) continue
      const { x, y, z } = projected.current.set(label.anchor[0], label.anchor[1], label.anchor[2]).project(camera)
      // Close to, the top of a tall thing leaves the frame. Its note stays, and slides down it;
      // it only goes once the point is far above the view.
      const seen = z < 1 && Math.abs(x) < 1.05 && y > -1.05 ? 1 - smooth(0.7, 1.1, y - 1) : 0
      placeNote(label, element, { point: [(x * 0.5 + 0.5) * width, (-y * 0.5 + 0.5) * height], seen }, { ride, t, width, height, delta: wrote, pens: pens.current, sizes: widths.current.of })
    }
  }, -5)

  return (
    <>
      <fogExp2 ref={fog} attach="fog" args={["#000000", 0.0008]} />
      <Picture lite={lite} plain={made.plain} setting={SETTING.picture} sun={sun} />
      <Sky look={look} sunDir={sunDir} clouds={made.puffs && SETTING.clouds} puffs={made.puffs} lite={lite} plain={made.plain} />
      <hemisphereLight ref={sky} intensity={1} />
      <directionalLight
        ref={sun}
        castShadow={SETTING.sun > 0}
        shadow-mapSize={Array(2).fill(Math.round((lite ? 1024 : 2048) / SETTING.soft))}
        shadow-camera-near={0.5}
        shadow-camera-far={SETTING.sunAt * 2.9}
        shadow-bias={SETTING.bias[0]}
        shadow-normalBias={SETTING.bias[1]}
      />
      <object3D ref={sunTarget} />
      {world.TERRAIN && <mesh geometry={world.TERRAIN.geometry} material={made.ground} receiveShadow />}
      {world.BUILT && <mesh geometry={world.BUILT} material={made.things} customDepthMaterial={made.depth} castShadow receiveShadow frustumCulled={false} />}
      {(world.SCATTER || []).map((set, index) => (
        <Scatter key={index} {...made.sets[index]} shadow={set.shadow !== false && !set.near} />
      ))}
      {(world.WATER || []).map((sheet, index) => (
        <mesh key={index} rotation-x={-Math.PI / 2} position={sheet.at} geometry={made.sheets[index]} material={made.water[index]} receiveShadow />
      ))}
      {(world.AIR || []).map((set, index) => (
        <Air key={index} index={index} set={set} look={look} lite={lite} />
      ))}
      {(WORLD.GLASS || []).map((piece, index) => (
        <mesh key={index} geometry={piece.geometry} material={made.glass[index]} />
      ))}
      {(world.LAMPS || []).map((lamp, index) => (lamp.aim ? <Spot key={index} lamp={lamp} bias={SETTING.bias} lite={lite} /> : <pointLight key={index} position={lamp.at} color={lamp.color} intensity={lamp.power} distance={lamp.reach} decay={2} />))}
      {world.ASSETS?.length > 0 && <Assets list={world.ASSETS} />}
      {WORLD.BEAMS?.length > 0 && !made.plain && <Beams list={WORLD.BEAMS} fogDensity={fogDensity} floor={SETTING.floor} />}
      {SCENE_PARTS.map((Part, index) => (
        <Part key={index} world={WORLD} setting={SETTING} look={look} fogDensity={fogDensity} lite={lite} />
      ))}
      <Extras look={look} fogDensity={fogDensity} lite={lite} />
    </>
  )
}
