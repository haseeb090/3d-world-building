"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import { asset } from "../asset"
import { getRide, holdAsset } from "../store"
import { poseTrack } from "./pose"

// Photographs in depth. A photograph and its depth map (white near, black far: scripts/
// depth-map.cjs makes one) are stood in the world as what a camera saw: every pixel is put out
// along its own line of sight, as far as the map says it was. Seen from where the photograph was
// taken it is exactly the photograph; from anywhere else on the rail it has true parallax, the
// near rock sliding across the far peaks as the camera moves, because it is built in depth and
// not slid about in layers. The world file lists them:
//
//   DEPTHS = [{
//     id: "lake",                   what a journey's `poses` call it
//     image: "/depth/lake.webp",    the photograph
//     depth: "/depth/lake-depth.png",  its depth map, the same shape (any size)
//     from: [x, y, z],              where it was taken from, in the world
//     look: [x, y, z],              the point its middle looked at
//     fov: 50,                      degrees it saw from top to bottom (a 24 mm lens on full frame
//                                   held level sees about 53, a 50 mm about 27)
//     near: 3, far: 80,             metres from `from` to its nearest (white) and farthest
//                                   (black) parts. The ratio is the depth: far / near of 2 is a
//                                   shallow relief, 30 a deep valley. Sky is at `far`.
//     layers: "/depth/lake/layers.json",  optional: the photograph cut into sheets by depth
//                                   (scripts/depth-layers.cjs), with what each nearer sheet hid
//                                   filled in on the sheet behind it. One sheet is fine for a
//                                   view that moves a little; layers for a ride that goes in.
//     edge: 0.08,                   how far in from its edges it fades away, as a share of its
//                                   shorter side, so it lies in the world with no frame (0: a hard
//                                   edge, for a photograph that fills the view)
//     tear: 0,                      one sheet only: where a near edge stands against the far, how
//                                   big a leap (a share of the distance, across one cell of the
//                                   sheet) it fades at instead of stretching across, showing the
//                                   world behind. 0, the default, always stretches, which a small
//                                   move hides and a hole in a photograph that fills the view
//                                   does not; 0.3 for a photograph that stands in a built world.
//     pointer: 0.04,                radians it turns toward the pointer, about the point it is in
//                                   focus at, so the near parts swing across the far: the
//                                   visitor looks round it. 0: it holds still.
//     fog: true,                    takes the world's air (false: always crisp)
//     lit: 0,                       0 to 1: how much the hour's light darkens and tints it
//   }]
//
// The journey's `poses.<id>` move it along the ride (world/pose.js), any of:
//   rise   0 to 1: how much of its depth it has. At 0 it lies flat: one sheet a print at the
//          middle of its depth, each layer a card at the middle of its own (a paper theatre,
//          which with `apart` reads cleanly from well round to the side). The same picture from
//          `from`; rising to 1 as the camera moves is the photograph coming alive.
//   focus  0 (far) to 1 (near): the depth that is sharp; -1, the default, is all of it
//   blur   0 to 1: how soft what is out of focus goes. focus and blur together pull focus
//          from the near to the far as the page scrolls, as a film does.
//   apart  0 to 1: layers drawn further apart along their lines of sight than they stood (the
//          photograph comes apart into its planes). Unchanged from `from`; deeper anywhere else.
//   show   0 to 1: how much it shows (it fades in and out). A photograph later in DEPTHS is
//          drawn over an earlier one, so to dissolve from one to the next, bring the later up
//          while the earlier stays whole under it, and let the earlier go once it is covered.
//
// Where a layer tears (a near edge against the far, where the sheet would stretch across the
// gap), it fades away there instead, onto the layer beyond, which is filled in. One sheet
// stretches across the gap unless `tear` says otherwise. Keep the camera within about 15
// degrees of `from` for one sheet, and in front of `from` whenever the sheet shows: from
// behind, its edges come into view.
//
// On a machine that cannot keep up the sheets are coarser and nothing is softened. Reduced
// motion: they do not turn to the pointer. No WebGL: the page has its own pictures.
const NONE = []
const REST = { rise: 1, focus: -1, blur: 0, apart: 0, show: 1 }
const FLAT = 0.5 // one sheet lies flat at the middle of the depth; a layer, at the middle of its own

const VERTEX_HEAD = /* glsl */ `
uniform sampler2D uDepth;
uniform vec4 uFrame; // tan of half the angle across, tan of half the angle up, 1 / near, 1 / far
uniform float uRise;
uniform float uSpread;
uniform float uFlat;
uniform vec2 uCell; // one cell of the sheet's grid, across and up
varying float vNear;
varying float vJump;
varying vec2 vSheet;
float sightOf(float near) {
  return uSpread / mix(uFrame.w, uFrame.z, mix(uFlat, near, uRise));
}
`
// Where the pixel was: its line of sight from the camera that took it, as far out as its depth.
// Depth maps hold nearness, and nearness falls as one over distance, so it is mixed that way.
// vJump is how far the distance leaps to the next point of the grid, as a share of itself: a
// near edge against the far. Worked out here, from the map, it eases across the cells round the
// edge, so the sheet fades there smoothly and not in steps.
const VERTEX_BODY = /* glsl */ `
float near = texture2D(uDepth, uv).r;
float dist = sightOf(near);
vec3 transformed = vec3((uv.x * 2.0 - 1.0) * uFrame.x * dist, (uv.y * 2.0 - 1.0) * uFrame.y * dist, -dist);
float reach = max(
  max(abs(sightOf(texture2D(uDepth, uv + vec2(uCell.x, 0.0)).r) - dist), abs(sightOf(texture2D(uDepth, uv - vec2(uCell.x, 0.0)).r) - dist)),
  max(abs(sightOf(texture2D(uDepth, uv + vec2(0.0, uCell.y)).r) - dist), abs(sightOf(texture2D(uDepth, uv - vec2(0.0, uCell.y)).r) - dist)));
vNear = near;
vJump = reach / dist;
vSheet = uv;
`
const FRAGMENT_HEAD = /* glsl */ `
uniform float uFocus;
uniform float uBlur;
uniform float uLod;
uniform vec2 uTexel;
uniform float uEdge;
uniform float uAspect;
uniform float uShow;
uniform float uTear;
varying float vNear;
varying float vJump;
varying vec2 vSheet;
`
// Out of focus, the photograph is read from a smaller copy of itself (its mipmaps) at nine
// points round the pixel, so the softening is round and has no blocks.
const FRAGMENT_MAP = /* glsl */ `
#ifdef USE_MAP
  float soft = uFocus < 0.0 ? 0.0 : clamp(uBlur * abs(vNear - uFocus) * 1.6, 0.0, 1.0);
  vec4 picture;
  if (soft * uLod < 0.05) {
    picture = texture2D(map, vMapUv);
  } else {
    float lod = soft * uLod;
    vec2 reach = uTexel * exp2(lod) * 1.2;
    picture = textureLod(map, vMapUv, lod) * 0.2;
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 2.39996;
      float r = sqrt((float(i) + 0.5) / 8.0);
      picture += textureLod(map, vMapUv + vec2(cos(a), sin(a)) * r * reach, lod) * 0.1;
    }
  }
  diffuseColor *= picture;
#endif
vec2 inside = min(vSheet, 1.0 - vSheet) * vec2(max(uAspect, 1.0), max(1.0 / uAspect, 1.0));
diffuseColor.a *= uEdge > 0.0 ? smoothstep(0.0, uEdge, min(inside.x, inside.y)) : 1.0;
// A tear: across one cell of the sheet the distance leaps by more than a share of itself.
diffuseColor.a *= uTear > 0.0 ? 1.0 - smoothstep(uTear, uTear * 2.0, vJump) : 1.0;
diffuseColor.a *= uShow;
if (diffuseColor.a < 0.004) discard;
`

const load = (url, color) => new THREE.TextureLoader().loadAsync(asset(url)).then((texture) => {
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
  if (!color) {
    texture.generateMipmaps = false
    texture.minFilter = THREE.LinearFilter
  }
  return texture
})

// Everything a photograph needs, loaded: [{ image, depth }] far to near, and its shape.
async function sheetsOf(plate) {
  if (!plate.layers) {
    const [image, depth] = await Promise.all([load(plate.image, true), load(plate.depth, false)])
    return [{ image, depth, flat: FLAT }]
  }
  const url = asset(plate.layers)
  const list = await fetch(url).then((reply) => reply.json())
  const base = url.slice(0, url.lastIndexOf("/") + 1)
  // Each layer lies flat, when it does, at the middle of its own band of depth.
  const cuts = [0, ...(list.cuts || []), 255]
  return Promise.all(list.layers.map(async (layer, index) => {
    const [image, depth] = await Promise.all([load(base + layer.image, true), load(base + layer.depth, false)])
    const flat = cuts.length === list.layers.length + 1 ? (cuts[index] + cuts[index + 1]) / 2 / 255 : FLAT
    return { image, depth, flat }
  }))
}

function makeSheet({ image, depth, flat }, plate, { index, count, order, lite, gl }) {
  const width = image.image.width
  const height = image.image.height
  const aspect = width / height
  const columns = lite ? 128 : 256
  const rows = Math.max(8, Math.round(columns / aspect))
  const geometry = new THREE.PlaneGeometry(1, 1, columns, rows)
  image.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
  const tall = Math.tan(THREE.MathUtils.degToRad(plate.fov ?? 50) / 2)
  const uniforms = {
    uDepth: { value: depth },
    uFrame: { value: new THREE.Vector4(tall * aspect, tall, 1 / (plate.near ?? 3), 1 / (plate.far ?? 80)) },
    uRise: { value: 1 },
    uSpread: { value: 1 },
    uFlat: { value: flat },
    uCell: { value: new THREE.Vector2(1 / columns, 1 / rows) },
    uFocus: { value: -1 },
    uBlur: { value: 0 },
    uLod: { value: lite ? 0 : 4.5 },
    uTexel: { value: new THREE.Vector2(1 / width, 1 / height) },
    uEdge: { value: plate.edge ?? 0.08 },
    uAspect: { value: aspect },
    uShow: { value: 1 },
    // One sheet tears only where it must; a layer tears sooner, for there is a layer behind it.
    // The back layer has nothing behind it, and is filled in where the nearer ones hid it: it
    // never tears.
    uTear: { value: count === 1 ? plate.tear ?? 0 : index === 0 ? 0 : 0.12 },
  }
  const material = new THREE.MeshBasicMaterial({ map: image, transparent: true, depthWrite: false, toneMapped: false, fog: plate.fog !== false, side: THREE.DoubleSide })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = VERTEX_HEAD + shader.vertexShader.replace("#include <begin_vertex>", VERTEX_BODY)
    shader.fragmentShader = FRAGMENT_HEAD + shader.fragmentShader.replace("#include <map_fragment>", FRAGMENT_MAP)
  }
  material.customProgramCacheKey = () => "depth-sheet"
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false // where each point is, is worked out on the GPU
  // Far sheets first, so the near ones blend over them; and a photograph later in DEPTHS over an
  // earlier one, so that in a dissolve the one coming up is drawn over the one it replaces.
  mesh.renderOrder = 1 + order * 16 + index
  return { mesh, uniforms, material, geometry, textures: [image, depth] }
}

function Plate({ plate, order, showing, look, lite }) {
  const gl = useThree((state) => state.gl)
  const [sheets, setSheets] = useState(null)
  const [built, setBuilt] = useState(null)
  const turner = useRef()
  const pose = useRef({})
  const tilt = useRef([0, 0])

  // Where the camera that took it stood and how it was turned; the sheets turn about the point
  // a third of the way into their depth, where the eye rests.
  const frame = useMemo(() => {
    // Turned as a camera is, its -z toward what it looked at (Object3D.lookAt would turn +z).
    const aim = new THREE.Matrix4().lookAt(new THREE.Vector3(...plate.from), new THREE.Vector3(...plate.look), THREE.Object3D.DEFAULT_UP)
    const pivot = 1 / THREE.MathUtils.lerp(1 / (plate.far ?? 80), 1 / (plate.near ?? 3), 0.33)
    return { position: plate.from, quaternion: new THREE.Quaternion().setFromRotationMatrix(aim).toArray(), pivot }
  }, [plate])

  useEffect(() => {
    let live = true
    const release = holdAsset()
    sheetsOf(plate)
      .then((loaded) => {
        if (!live) return loaded.forEach((sheet) => sheet.image.dispose() || sheet.depth.dispose())
        setSheets(loaded)
      })
      .catch((error) => console.warn(`depth photograph ${plate.id || plate.image}: ${error.message}`))
      .finally(release)
    return () => {
      live = false
    }
  }, [plate])

  // The sheets, made once their pictures are in, and let go with them.
  useEffect(() => {
    if (!sheets) return
    const made = sheets.map((sheet, at) => makeSheet(sheet, plate, { index: at, count: sheets.length, order, lite, gl }))
    setBuilt(made)
    return () => made.forEach((sheet) => {
      sheet.geometry.dispose()
      sheet.material.dispose()
      sheet.textures.forEach((texture) => texture.dispose())
    })
  }, [sheets, plate, order, lite, gl])
  const tracks = useMemo(() => new WeakMap(), [])

  useFrame((state, delta) => {
    if (!built) return
    const ride = getRide()
    const journey = ride.journey
    let read = journey && tracks.get(journey)
    if (journey && !read) {
      read = poseTrack((journey.poses || {})[plate.id], REST)
      tracks.set(journey, read)
    }
    const now = read ? read(ride.t, pose.current) : REST
    const count = built.length
    showing.set(plate, now.show)
    let alone = true
    for (const [other, shown] of showing) if (other !== plate && shown > 0.004) alone = false
    built.forEach((sheet, at) => {
      const u = sheet.uniforms
      u.uRise.value = now.rise
      u.uFocus.value = now.focus
      u.uBlur.value = now.blur
      u.uShow.value = now.show
      // Apart: the nearer a layer, the further it comes toward the eye along its own lines.
      u.uSpread.value = count > 1 ? 1 - now.apart * 0.35 * (at / (count - 1)) : 1
      sheet.mesh.visible = now.show > 0.004
      // One whole sheet hides what is behind it, but not while another photograph shows: then it
      // would cut its own shape out of the one dissolving over or under it.
      sheet.material.depthWrite = count === 1 && now.show > 0.995 && alone
      if (plate.lit) sheet.material.color.setScalar(THREE.MathUtils.lerp(1, THREE.MathUtils.clamp(look.current.light * 0.42 + look.current.ambient * 0.45, 0.12, 1.3), plate.lit))
    })
    // It turns toward the pointer, eased, and back to rest when the pointer leaves.
    const reach = ride.still ? 0 : plate.pointer ?? 0.04
    const aim = ride.pointerLive ? ride.pointer : [0, 0]
    const ease = 1 - Math.exp(-delta * 4)
    tilt.current[0] += (aim[0] * reach - tilt.current[0]) * ease
    tilt.current[1] += (aim[1] * reach - tilt.current[1]) * ease
    if (turner.current) turner.current.rotation.set(tilt.current[1] * 0.6, -tilt.current[0], 0)
  })

  if (!built) return null
  return (
    <group position={frame.position} quaternion={frame.quaternion}>
      <group position={[0, 0, -frame.pivot]} ref={turner}>
        <group position={[0, 0, frame.pivot]}>
          {built.map((sheet, at) => <primitive key={at} object={sheet.mesh} />)}
        </group>
      </group>
    </group>
  )
}

export default function Depths({ world, look, lite }) {
  const plates = world.DEPTHS || NONE
  // How much each photograph shows, written by each as it draws, so each knows if it is alone.
  const showing = useMemo(() => new Map(), [])
  return plates.map((plate, index) => <Plate key={plate.id || index} plate={plate} order={index} showing={showing} look={look} lite={lite} />)
}
