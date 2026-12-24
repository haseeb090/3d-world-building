"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import { asset } from "../asset"
import { samplePath } from "../path"
import { widen } from "../standView"
import { getRide, holdAsset } from "../store"
import { seeded } from "./build"
import { VERTEX } from "./darkroom"
import { filterUniforms, newFilter, setFilter, stepFilter } from "./filter"
import { buildAhead } from "./once"
import { PICTURE } from "./Picture"
import { poseTrack } from "./pose"
import { FRAGMENT_BODY, FRAGMENT_END, FRAGMENT_HEAD, orderOf, PRINT, sheetsOf, VERTEX_BODY, VERTEX_END, VERTEX_HEAD } from "./sheets"
import { SECONDS } from "./style"

// Photographs in depth. A photograph and its depth map (white near, black far: scripts/
// depth-map.cjs makes one) are stood in the world as what a camera saw: every pixel is put out
// along its own line of sight, as far as the map says it was. Seen from where the photograph was
// taken it is exactly the photograph; from anywhere near that it has true parallax, the near rock
// sliding across the far peaks as the camera moves, because it is built in depth and not slid
// about in layers. The world file lists them:
//
//   DEPTHS = [{
//     id: "lake",                   what a journey's `poses` and `eyes` call it
//     image: "/depth/lake.webp",    the photograph, and
//     depth: "/depth/lake-depth.png",  its depth map, the same shape (any size); or
//     layers: "/depth/lake/layers.json",  the photograph cut into sheets, each with what the nearer
//                                   ones hid painted in (scripts/depth-layers.cjs). One sheet is
//                                   fine for a view that moves a little; sheets for one that goes in.
//     fov: 50,                      degrees it saw from top to bottom (a 24 mm lens on full frame
//                                   held level sees about 53, a 50 mm about 27)
//     near: 3, far: 80,             metres from the lens to its nearest and farthest parts. The
//                                   ratio is the depth: 2 is a shallow relief, 30 a deep valley
//     from: [0, 0, 0],              where in the world it was taken from,
//     look: [0, 0, -1],             a point its middle looked at, and
//     size: 1,                      how many of the world's metres one of its own is: 0.1 is a model
//     fills: true,                  the photograph is the whole picture: it goes to the screen in
//                                   its own colours, and the picture's exposure, curve, bloom and
//                                   vignette are kept off it. Leave it out for a photograph that
//                                   stands in a built world, which is then exposed with the world
//     past: 0.2,                    how far it is carried on past its own borders, mirrored, as a
//                                   share of itself (0): a view that turns or draws back a little
//                                   does not find where it ends
//     edge: 0.08,                   how much of its shorter side it then fades away over (0: hard)
//     tear: 0,                      one sheet only: where a near edge stands against the far, how
//                                   big a leap (a share of the distance, across one cell of the
//                                   sheet) it fades at instead of stretching across. 0 stretches,
//                                   which a small move hides; 0.3 for one that stands in a world
//     cards: [9, 6, 4],             metres off each sheet stands when it is flat (`rise` 0); left
//                                   out, the middle of its own depth
//     front: ["larch"],             sheets, by name, that stay in front of the next photograph
//     door: { of: "lake", line: [[x, y, z], ...] },  it is seen only to the right of a line in
//                                   another photograph (points in that one's metres, foot to top):
//                                   the trunk that stands there passes the lens, and this place
//                                   is behind it. With `shore: true` the line lies across the
//                                   ground (points left to right) and this place is beyond it.
//                                   `soft` (0.006) is how wide the edge is, as a share of the
//                                   distance. Once the line is out of view it is all there
//     mist: { colour: "#dfe3e6", floor: -1.6, top: 4 },  what mist it has when `mist` is posed: its
//                                   colour, the height it lies on and how high it stands, in metres
//                                   from the lens
//     sun: { from: [1, 0], colour: "#fff1d0", bars: 0.6, reach: 0.8 },  where in the photograph the
//                                   light comes from (across, down): mist glows that way, the day
//                                   comes up there when `dawn` is posed, and `bars` is how much the
//                                   shafts of it shift, as leaves do
//     pointer: 0.04,                radians it turns toward the pointer, about a point a third of
//                                   the way in, so the near parts swing across the far (0: still)
//     fog: true,                    in a world: takes its air (false: always crisp)
//     lit: 0,                       in a world: 0 to 1, how much the hour's light tints it
//   }]
//
// A layers.json made by hand may say more of a sheet than the script does: its `name`; the `box` of
// the photograph it has; its own `near` and `far`, which its depth map is then white and black at;
// `past`, side by side (left, top, right, bottom); and `flow`, a small picture of what moves on it:
// red and green the way it goes (128 is still, 0 and 255 a twentieth of the sheet in three seconds),
// blue how much light it catches as it does.
//
// The journey's `poses.<id>` change it along the ride (world/pose.js), any of:
//   rise   0 to 1: how much of its depth it has. At 0 each sheet stands flat, as a card.
//   focus  0 (far) to 1 (near): the depth that is sharp; -1, the default, is all of it
//   blur   0 to 1: how wide the lens is open. focus and blur together pull focus from the near to
//          the far, as a film does, and what passes close to the lens is soft.
//   apart  0 to 1: its sheets drawn further apart along their lines of sight than they stood.
//   mist   0 to 1: 0.1 is a haze over the far hills; at 1 you see your hand. Between two
//          photographs with mist of one colour it hides the one going and gives up the next, the
//          near things first.
//   dawn   0 to 1: how far the light has come up where `sun.from` says, past what was photographed.
//   show   0 to 1. Change it where nothing shows it: behind a trunk, in mist, under leaves.
//
// The journey's `eyes.<id>` (and `eyesPortrait.<id>`, for a tall window) is a rail of the
// photograph's own: keys as `camera` has, in the photograph's metres, from where it was taken
// ([0, 0, 0], looking down -z). It is then seen from there whatever the world's camera does, so two
// photographs that follow one another need not agree about where they stand. The world's camera
// still says the lens and sets the pace of the ride.
//
// Wider than 16:9, a window sees as much across as one of 16:9 does and less up and down, so that a
// photograph framed to fill that one fills every one. On a machine that cannot keep up the sheets
// are coarser and what is out of focus is gathered from fewer readings. Reduced motion: nothing
// drifts and nothing turns to the pointer. No WebGL: the page has its own pictures.
//
// A thing of the page's own that belongs in a photograph (motes in its light) finds it in PLACES, by
// its id: a group in the photograph's metres, whether it is `visible`, and what is in focus in it
// (`userData.focus`: one over the metres that are sharp, px of blur for each unit off it, the most px).
export const PLACES = new Map()
const NONE = []
const REST = { rise: 1, focus: -1, blur: 0, apart: 0, mist: 0, dawn: 0, show: 1 }
const OPEN = 0.045 // the disc of a thing at `near`, with the far in focus and the lens open: its radius, as a share of the picture's height
const MOST = 0.085 // and the widest any disc gets
const WIDE = 16 / 9
const UP = new THREE.Vector3(0, 1, 0)

const load = async (url, color) => {
  const texture = await new THREE.TextureLoader().loadAsync(asset(url))
  texture.flipY = false
  texture.wrapS = texture.wrapT = THREE.MirroredRepeatWrapping
  if (color) texture.colorSpace = THREE.SRGBColorSpace
  else {
    texture.generateMipmaps = false
    texture.minFilter = THREE.LinearFilter
  }
  return texture
}

// A tile of soft cloud, for mist, light and water: four sizes of smooth noise over each other, each
// a whole number of times across, so that it repeats without a seam. One for the life of the page.
let tile = null
function clouds() {
  if (tile) return tile
  const size = 128
  const random = seeded(11)
  const sizes = [4, 8, 16, 32].map((cells) => ({ cells, at: Array.from({ length: cells * cells * 2 }, random) }))
  const data = new Uint8Array(size * size * 4)
  const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10)
  for (let index = 0; index < size * size * 2; index++) {
    const x = (index >> 1) % size
    const y = Math.floor((index >> 1) / size)
    let sum = 0
    sizes.forEach(({ cells, at }, order) => {
      const [u, v] = [(x / size) * cells, (y / size) * cells]
      const [i, j] = [Math.floor(u), Math.floor(v)]
      const read = (a, b) => at[(((j + b) % cells) * cells + ((i + a) % cells)) * 2 + (index & 1)]
      const [s, t] = [ease(u - i), ease(v - j)]
      sum += ((read(0, 0) * (1 - s) + read(1, 0) * s) * (1 - t) + (read(0, 1) * (1 - s) + read(1, 1) * s) * t) * 0.53 * 0.5 ** order
    })
    data[(index >> 1) * 4 + (index & 1)] = Math.min(255, sum * 256)
  }
  tile = new THREE.DataTexture(data, size, size)
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping
  tile.minFilter = tile.magFilter = THREE.LinearFilter
  tile.needsUpdate = true
  return tile
}

// What a photograph's sheets all go by, told once a picture for all of them.
function shared(plate, aspect) {
  const tall = Math.tan(THREE.MathUtils.degToRad(plate.fov ?? 50) / 2)
  const { mist = {}, sun = {} } = plate
  const [across, down] = sun.from ?? [0.5, 0.5]
  const haze = new THREE.Color(mist.colour ?? "#d8dde0")
  return {
    uLens: { value: new THREE.Vector2(tall * aspect, tall) },
    uRise: { value: 1 },
    uSize: { value: plate.size ?? 1 },
    uFocus: { value: new THREE.Vector3() },
    uLeave: { value: new THREE.Vector2(0.05, 0.2).multiplyScalar(plate.near ?? 3) },
    uTaps: { value: 32 },
    uShow: { value: 1 },
    uSeconds: SECONDS,
    uClouds: { value: clouds() },
    uEye: { value: new THREE.Vector3() },
    uMist: { value: new THREE.Vector3(0, mist.floor ?? 0, mist.top ?? 1e6) },
    uMistColour: { value: haze },
    uSun: { value: new THREE.Vector4(across, down, sun.bars ?? 0, sun.reach ?? 1) },
    uSunWay: { value: new THREE.Vector3((across * 2 - 1) * tall * aspect, (1 - down * 2) * tall, -1).normalize() },
    uSunColour: { value: sun.colour ? new THREE.Color(sun.colour) : haze },
    uDawn: { value: 0 },
    uDoor: { value: (plate.door?.line || [[], []]).map((point) => new THREE.Vector3(...point)) },
    uOpen: { value: new THREE.Vector3(1, plate.door?.shore ? 1 : 0, plate.door?.soft ?? 0.006) },
    uOwn: { value: 0 },
  }
}

function makeSheet(sheet, files, plate, common, { index, order, lite, gl }) {
  const [image, depth, flow] = files
  const { width, height } = image.image
  const columns = sheet.tears ? (lite ? 128 : 256) : lite ? 72 : 144
  const rows = Math.max(12, Math.round((columns * height) / width))
  const geometry = new THREE.PlaneGeometry(1, 1, columns, rows)
  image.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
  const uniforms = {
    ...common,
    uMap: { value: image },
    uDepth: { value: depth },
    uFlow: { value: flow },
    uTexels: { value: new THREE.Vector2(width, height) },
    uBox: { value: new THREE.Vector4(...sheet.box) },
    uPast: { value: new THREE.Vector4(...sheet.past) },
    uEdge: { value: new THREE.Vector4(...sheet.edge) },
    uGrow: { value: new THREE.Vector4(...sheet.grow) },
    uNear: { value: new THREE.Vector3(...sheet.near) },
    uSpread: { value: 1 },
    uCell: { value: new THREE.Vector2(1 / columns, 1 / rows) },
    uTear: { value: sheet.tears },
  }
  const material = new THREE.MeshBasicMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: !plate.fills, fog: !plate.fills && plate.fog !== false, side: THREE.DoubleSide })
  material.defines = { DOOR: common.uDoor.value.length, ...(sheet.tears && { TEARS: "" }), ...(flow && { FLOWS: "" }) }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace("#include <begin_vertex>", VERTEX_BODY).replace("#include <project_vertex>", VERTEX_END)
    shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader.replace("#include <map_fragment>", FRAGMENT_BODY).replace("#include <premultiplied_alpha_fragment>", FRAGMENT_END)
  }
  material.customProgramCacheKey = () => "depth-sheet"
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false // where each point is, is worked out on the GPU
  mesh.renderOrder = orderOf(order, index, sheet.front)
  return { mesh, uniforms, material, geometry, files: files.filter(Boolean) }
}

const letGo = ({ sheets }) => sheets.forEach(({ geometry, material, files }) => [geometry, material, ...files].forEach((thing) => thing.dispose()))

// Everything a photograph needs, loaded, made, and on the graphics card before it is first drawn.
async function develop(plate, { order, lite, gl }) {
  const list = plate.layers && (await fetch(asset(plate.layers)).then((reply) => reply.json()))
  const base = plate.layers ? plate.layers.slice(0, plate.layers.lastIndexOf("/") + 1) : ""
  const named = list ? list.layers : [plate]
  const got = {} // a picture two sheets share is loaded once
  const once = (name, color) => (got[name] ??= load(base + name, color))
  const files = await Promise.all(named.map(({ image, depth, flow }) => Promise.all([once(image, true), once(depth, false), flow && once(flow, false)])))
  const [{ image }] = files[0]
  const aspect = list ? list.width / list.height : image.width / image.height
  const common = shared(plate, aspect)
  const sheets = sheetsOf(plate, list, aspect).map((sheet, index) => makeSheet(sheet, files[index], plate, common, { index, order, lite, gl }))
  for (const file of new Set(files.flat().filter(Boolean))) {
    gl.initTexture(file)
    // One at a time: a photograph takes a moment to unpack, and the loader keeps moving.
    await new Promise((next) => setTimeout(next))
  }
  return { sheets, common }
}

function Plate({ plate, order, look, lite }) {
  const gl = useThree((state) => state.gl)
  const [made, setMade] = useState(null)
  const stand = useRef()
  const release = useRef()
  const pose = useRef({})
  const tilt = useRef([0, 0])
  const tracks = useMemo(() => new WeakMap(), [])

  // Where the camera that took it stood and how it was turned, and the point it turns about, a third
  // of the way into its depth, where the eye rests.
  const own = useMemo(() => {
    const { from = [0, 0, 0], look: to = [from[0], from[1], from[2] - 1], size = 1, near = 3, far = 80 } = plate
    // Turned as a camera is, its -z toward what it looked at (Object3D.lookAt would turn +z).
    const place = new THREE.Matrix4().lookAt(new THREE.Vector3(...from), new THREE.Vector3(...to), UP)
    const step = new THREE.Matrix4().makeScale(size, size, size)
    place.setPosition(...from).multiply(step)
    return { place, step, pivot: 1 / THREE.MathUtils.lerp(1 / far, 1 / near, 0.33), eye: new THREE.Matrix4(), turn: new THREE.Matrix4(), at: new THREE.Vector3(), to: new THREE.Vector3(), lean: new THREE.Euler(), list: [[0, 0, 0], [0, 0, 0]], size: new THREE.Vector2() }
  }, [plate])

  useEffect(() => {
    let live = true
    let mine = null
    const done = holdAsset()
    release.current = done
    develop(plate, { order, lite, gl })
      .then((result) => {
        if (!live) return letGo(result)
        mine = result
        setMade(result)
      })
      .catch((error) => {
        console.warn(`depth photograph ${plate.id || plate.image}: ${error.message}`)
        done()
      })
    return () => {
      live = false
      PLACES.delete(plate.id)
      setMade(null)
      done()
      if (mine) letGo(mine)
    }
  }, [plate, order, lite, gl])
  // The page waits for it until it stands in the scene.
  useEffect(() => {
    if (made) release.current()
  }, [made])

  useFrame(({ camera, size }, delta) => {
    const group = stand.current
    if (!made || !group) return
    const ride = getRide()
    const { journey, t } = ride
    let read = journey && tracks.get(journey)
    if (journey && !read) {
      read = poseTrack(journey.poses?.[plate.id], REST)
      tracks.set(journey, read)
    }
    const now = read ? read(t, pose.current) : REST
    group.visible = now.show > 0.004
    PLACES.set(plate.id, group)

    const { place, step, pivot, eye, turn, at, to, lean, list } = own
    const eyes = (size.width < size.height && journey?.eyesPortrait?.[plate.id]) || journey?.eyes?.[plate.id]
    if (eyes) {
      samplePath(eyes, t, ...list)
      eye.lookAt(at.fromArray(list[0]), to.fromArray(list[1]), UP).setPosition(at)
      group.matrix.copy(camera.matrixWorld).multiply(step).multiply(eye.invert())
    } else group.matrix.copy(place)
    // It turns toward the pointer, eased, and back to rest when the pointer leaves.
    const reach = ride.still ? 0 : plate.pointer ?? 0.04
    const aim = ride.pointerLive ? ride.pointer : [0, 0]
    const ease = 1 - Math.exp(-Math.min(delta, 0.1) * 3)
    tilt.current.forEach((value, axis) => (tilt.current[axis] = value + (aim[axis] * reach - value) * ease))
    turn.makeRotationFromEuler(lean.set(tilt.current[1] * 0.6, -tilt.current[0], 0)).setPosition(0, 0, -pivot)
    group.matrix.multiply(turn).multiply(turn.makeTranslation(0, 0, pivot))
    group.updateMatrixWorld(true)
    if (!group.visible) return

    const { sheets, common } = made
    const tall = gl.getDrawingBufferSize(own.size).y
    const [near, far] = [1 / (plate.near ?? 3), 1 / (plate.far ?? 80)]
    common.uRise.value = now.rise
    common.uShow.value = now.show
    common.uFocus.value.set(far + (near - far) * now.focus, now.focus < 0 ? 0 : (now.blur * OPEN * tall) / near, MOST * tall)
    common.uTaps.value = lite || ride.light ? 14 : 32
    common.uMist.value.x = now.mist
    common.uDawn.value = now.dawn
    group.userData.focus = common.uFocus.value
    common.uEye.value.copy(camera.position).applyMatrix4(turn.copy(group.matrixWorld).invert())
    // Drawn into the light of a whole picture, a photograph that is all of it is laid down as a
    // screen shows it; straight to the screen (Picture.js) three does that itself.
    common.uOwn.value = plate.fills && gl.toneMapping === THREE.NoToneMapping ? 1 : 0
    const beyond = plate.door && PLACES.get(plate.door.of)
    common.uOpen.value.x = 1
    if (beyond?.visible) {
      // Where the line lies in the view, and whether it is still in it: the middle of it says.
      const line = common.uDoor.value
      line.forEach((point, index) => {
        point.fromArray(plate.door.line[index]).applyMatrix4(beyond.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
        if (plate.door.shore) point.set(point.y, point.x, point.z)
      })
      const middle = line[line.length >> 1]
      common.uOpen.value.x = 1 - THREE.MathUtils.smoothstep(-middle.z / Math.hypot(middle.x, middle.z), 0.4, 0.6)
      for (const point of line) point.multiplyScalar(1 / Math.max(-point.z, 1e-3))
    }
    // One whole sheet hides what is behind it, but not while another photograph shows: then it
    // would cut its own shape out of the one that shows over or under it.
    const alone = sheets.length === 1 && now.show > 0.995 && [...PLACES].every(([id, its]) => id === plate.id || !its.visible)
    sheets.forEach(({ uniforms, material }, index) => {
      // Apart: the nearer a sheet, the further it comes toward the eye along its own lines.
      uniforms.uSpread.value = sheets.length > 1 ? 1 - now.apart * 0.35 * (index / (sheets.length - 1)) : 1
      material.depthWrite = alone
      if (plate.lit) material.color.setScalar(THREE.MathUtils.lerp(1, THREE.MathUtils.clamp(look.current.light * 0.42 + look.current.ambient * 0.45, 0.12, 1.3), plate.lit))
    })
  })

  return made && <group ref={stand} matrixAutoUpdate={false}>{made.sheets.map(({ mesh }, index) => <primitive key={index} object={mesh} />)}</group>
}

export default function Depths({ world, look, lite }) {
  const plates = world.DEPTHS || NONE
  const passed = useRef(0)
  const print = useMemo(() => {
    const uniforms = { uColor: { value: null }, ...filterUniforms() }
    const material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERTEX, fragmentShader: PRINT, uniforms, depthTest: false, depthWrite: false })
    return new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  }, [])

  // A picture that is only photographs is put on the screen as it was laid down, over what the
  // darkroom (Picture.js) made of it, with the same filter behind the words.
  useEffect(() => {
    const before = PICTURE.after
    const flat = new THREE.Camera()
    const filter = newFilter()
    const { uniforms } = print.material
    PICTURE.after = (state) => {
      const { gl, size } = state
      const ride = getRide()
      setFilter(uniforms, stepFilter(filter, ride.copy, passed.current, ride.still), size)
      const whole = gl.toneMapping === THREE.NoToneMapping && plates.some((plate) => plate.fills && PLACES.get(plate.id)?.visible)
      if (whole) {
        const auto = gl.autoClear
        gl.autoClear = false
        uniforms.uColor.value = PICTURE.target.texture
        print.visible = true
        gl.setRenderTarget(null)
        gl.render(print, flat)
        print.visible = false
        gl.autoClear = auto
      }
      before?.(state)
    }
    const built = buildAhead(print, true)
    return () => {
      PICTURE.after = before
      built()
    }
  }, [plates, print])

  useFrame(({ camera, size }, delta) => {
    passed.current = delta
    const whole = plates.some((plate) => plate.fills && PLACES.get(plate.id)?.visible)
    // (A photograph that fills the view is filled by it in a squarer window too: the wider lens is undone.)
    const zoom = whole ? Math.max(1, size.width / size.height / WIDE) * widen(size.width, size.height) : 1
    if (Math.abs(camera.zoom - zoom) > 1e-4) {
      camera.zoom = zoom
      camera.updateProjectionMatrix()
    }
  })

  return (
    <>
      {plates.map((plate, index) => <Plate key={plate.id || index} plate={plate} order={index} look={look} lite={lite} />)}
      <primitive object={print} visible={false} frustumCulled={false} />
    </>
  )
}
