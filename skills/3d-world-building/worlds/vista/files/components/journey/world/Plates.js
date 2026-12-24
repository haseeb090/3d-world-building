"use client"

// The lake's four sheets as four plates of glass, on the bench of the second page (world.js, ROOM). Each is
// the sheet the ride flies through (public/depth/lake), printed flat and cut to the photograph's own frame,
// and stands on the lines that run from the ring to the photograph's corners: seen from there, and from
// nowhere else, the four are one. A lamp behind them throws their colours on the floor.
import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useState } from "react"
import * as THREE from "three"
import { asset } from "../asset"
import { smooth } from "../path"
import { getRide, holdAsset, stirScene } from "../store"
import { PICTURE } from "./Picture"
import { ROOM, SETTING } from "./world"

const FROM = "/depth/lake/"
const TALL = Math.tan((ROOM.fov * Math.PI) / 360)
const WIDE = TALL * ROOM.shape
const TOP = Math.atan(TALL * (1 + 2 * ROOM.sky)) - 0.008 // how high over the ring's middle the sheets reach
const MOST = (TOP + (ROOM.fov * Math.PI) / 360) / 2 // the widest lens that they fill, half of it
const facing = new THREE.Vector3()
const LAMP = [1.7, 4.3, -4.1] // from the foot of the ring
const real = (value) => value.toFixed(5)

const VERTEX = /* glsl */ `
varying vec2 vPrint;
varying vec3 vPlace;
void main() {
  vPrint = uv;
  vPlace = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
}
`
const END = /* glsl */ `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`
// What is printed, lit from behind as a slide is. It is given what the picture's curve (world/darkroom.js)
// will turn into the photograph's own tones.
const PRINT = /* glsl */ `
uniform sampler2D uPrint;
varying vec2 vPrint;
void main() {
  vec4 ink = texture2D(uPrint, vPrint);
  if (ink.a < 0.01) discard;
  vec3 c = ink.rgb;
  float most = max(c.r, max(c.g, c.b));
  if (most > 0.72) {
    float eased = min(most, 0.93);
    float peak = 0.44 + 0.0784 / (1.0 - eased);
    float white = 1.0 - 1.0 / (0.12 * (peak - eased) + 1.0);
    c = max(pow(c / most, vec3(1.0 / (1.0 - white))) - 0.2 * white, 0.0) / (1.0 - 0.2 * white) * peak;
  }
  c = 0.18 * pow(c / 0.18, vec3(${real(1 / SETTING.picture.contrast)})) / ${real(SETTING.picture.exposure)};
  gl_FragColor = vec4(c, ink.a);
  ${END}
}
`
// The floor, where the lamp behind the plates shines through them: from each place on it, the line to the
// lamp is followed through all four.
const THROWN = /* glsl */ `
uniform sampler2D uPrints[4];
uniform vec4 uBoxes[4];
uniform float uFar[4];
varying vec3 vPlace;
// Through one plate: clear glass where nothing is printed, a dark line at its polished edge.
vec4 through(sampler2D print, vec4 box, float far, vec3 from, vec3 way) {
  float along = (-far - from.z) / way.z;
  vec3 hit = from + way * along;
  vec2 at = vec2(hit.x / ${real(2 * WIDE)}, (${real(ROOM.at[1])} - hit.y) / ${real(2 * TALL)}) / far + 0.5;
  // The further it has come, the softer.
  float soft = 0.004 + 0.011 * along / (1.0 - along) / far;
  vec2 edge = min(at - vec2(0.0, ${real(-ROOM.sky)}), 1.0 - at);
  float glass = min(edge.x, edge.y);
  vec4 ink = vec4(0.0);
  for (int i = 0; i < 9; i++) {
    vec2 to = at + vec2(float(i % 3 - 1), float(i / 3 - 1)) * soft;
    vec2 uv = (to - box.xy) / (box.zw - box.xy);
    vec4 here = textureLod(print, vec2(uv.x, 1.0 - uv.y), log2(max(1.0, soft * 1400.0)));
    ink += here * step(0.0, min(min(uv.x, uv.y), 1.0 - max(uv.x, uv.y))) / 9.0;
  }
  float line = exp(-glass * glass / (soft * soft * 0.6 + 0.00002)) * 0.6;
  return vec4(mix(vec3(1.0), ink.rgb / max(ink.a, 0.001) * 1.9, ink.a) * (1.0 - line), ink.a);
}
void main() {
  vec3 from = vPlace - vec3(${real(ROOM.at[0])}, 0.0, 0.0);
  vec3 way = vec3(${LAMP.map(real).join(", ")}) - from;
  vec4 a = through(uPrints[0], uBoxes[0], uFar[0], from, way);
  vec4 b = through(uPrints[1], uBoxes[1], uFar[1], from, way);
  vec4 c = through(uPrints[2], uBoxes[2], uFar[2], from, way);
  vec4 d = through(uPrints[3], uBoxes[3], uFar[3], from, way);
  // Little comes through where nothing is printed: a white patch would outshine the colours.
  float printed = 1.0 - (1.0 - a.a) * (1.0 - b.a) * (1.0 - c.a) * (1.0 - d.a);
  vec3 light = a.rgb * b.rgb * c.rgb * d.rgb * printed;
  // The lamp is masked to the last plate, as a projector is.
  float along = (-uFar[0] - from.z) / way.z;
  vec3 hit = from + way * along;
  vec2 at = vec2(hit.x / ${real(2 * WIDE)}, (${real(ROOM.at[1])} - hit.y) / ${real(2 * TALL)}) / uFar[0] + 0.5;
  vec2 edge = min(at - vec2(0.0, ${real(-ROOM.sky)}), 1.0 - at);
  float inside = smoothstep(-0.004, 0.022, min(edge.x, edge.y)) * step(from.z, 3.0);
  gl_FragColor = vec4(light * inside * 8.0 / dot(way, way) * way.y / length(way), 1.0);
  ${END}
}
`
// The glass it is on gives back two tall soft lights, which run across it as the visitor goes round.
const SHEEN = /* glsl */ `
uniform float uShow;
varying vec3 vPlace;
float lamp(vec2 at, vec2 middle, vec2 half2) {
  vec2 on = 1.0 - smoothstep(half2 * 0.55, half2 * 1.45, abs(at - middle));
  return on.x * on.y;
}
void main() {
  vec3 way = normalize(vPlace - cameraPosition);
  vec3 back = vec3(way.xy, -way.z);
  vec2 at = vPlace.xy + back.xy * (3.4 - vPlace.z) / max(back.z, 0.05) - vec2(${ROOM.at[0].toFixed(1)}, 0.0);
  float slant = 1.0 - abs(way.z);
  float given = 0.04 + 0.96 * slant * slant * slant * slant * slant;
  float light = lamp(at, vec2(-3.4, 2.6), vec2(0.42, 1.9)) * 5.0 + lamp(at, vec2(-7.6, 2.4), vec2(0.8, 1.7)) * 3.0;
  gl_FragColor = vec4(vec3(0.86, 0.94, 1.0) * (light * given + 0.0035) * uShow, 1.0);
  ${END}
}
`
const LINES = /* glsl */ `
uniform float uShow;
varying vec2 vPrint;
void main() {
  gl_FragColor = vec4(vec3(1.0, 0.76, 0.4) * 0.55 * uShow * smoothstep(0.0, 0.3, vPrint.y), 1.0);
  ${END}
}
`

function print(layer, texture, order, uniforms) {
  const far = ROOM.apart[ROOM.apart.length - 1 - order]
  // As much of the sheet as the photograph's own frame has.
  const [left, top, right, foot] = layer.box
  const [l, t, r, f] = [Math.max(0, left), Math.max(-ROOM.sky, top), Math.min(1, right), Math.min(1, foot)]
  const geometry = new THREE.PlaneGeometry(1, 1)
  const u = (at) => (at - left) / (right - left)
  const v = (at) => 1 - (at - top) / (foot - top)
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute([u(l), v(t), u(r), v(t), u(l), v(f), u(r), v(f)], 2))
  const spot = (mesh, x, y, w, h, off) => {
    mesh.scale.set(w * 2 * WIDE * far, h * 2 * TALL * far, 1)
    mesh.position.set(ROOM.at[0] + (x * 2 - 1) * WIDE * far, ROOM.at[1] - (y * 2 - 1) * TALL * far, ROOM.at[2] - far + off)
    mesh.renderOrder = order * 2 + (off > 0 ? 1 : 0)
    return mesh
  }
  const ink = new THREE.ShaderMaterial({ uniforms: { uPrint: { value: texture } }, vertexShader: VERTEX, fragmentShader: PRINT, transparent: true, side: THREE.DoubleSide })
  const glass = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: SHEEN, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  return [
    spot(new THREE.Mesh(geometry, ink), (l + r) / 2, (t + f) / 2, r - l, f - t, 0),
    spot(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glass), 0.5, 0.5 - ROOM.sky / 2, 1, 1 + ROOM.sky, 0.003),
  ]
}

// The four lines of sight, from the ring to the corners of the last plate.
function lines(uniforms) {
  const far = ROOM.apart[ROOM.apart.length - 1]
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: LINES, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  return [[-1, -1], [1, -1], [1, 1 + 2 * ROOM.sky], [-1, 1 + 2 * ROOM.sky]].map(([x, y]) => {
    const to = new THREE.Vector3(x * WIDE * far, y * TALL * far, -far)
    const geometry = new THREE.CylinderGeometry(0.0011, 0.0011, to.length(), 6, 1, true)
    const line = new THREE.Mesh(geometry, material)
    line.position.fromArray(ROOM.at).addScaledVector(to, 0.5)
    line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().normalize())
    line.renderOrder = 20
    return line
  })
}

function thrown(layers, files) {
  const uniforms = {
    uPrints: { value: files },
    uBoxes: { value: layers.map(({ box }) => new THREE.Vector4(...box)) },
    uFar: { value: [...ROOM.apart].reverse() },
  }
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: THROWN, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(6, 4).rotateX(-Math.PI / 2), material)
  mesh.position.set(ROOM.at[0] - 1.4, 0.004, 0)
  mesh.renderOrder = -1
  return mesh
}

async function make(gl, uniforms) {
  const list = await fetch(asset(`${FROM}layers.json`)).then((reply) => reply.json())
  const files = await Promise.all(list.layers.map(({ image }) => new THREE.TextureLoader().loadAsync(asset(FROM + image))))
  files.forEach((file) => {
    file.colorSpace = THREE.SRGBColorSpace
    file.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
    gl.initTexture(file)
  })
  const group = new THREE.Group()
  group.add(...list.layers.flatMap((layer, order) => print(layer, files[order], order, uniforms)), ...lines(uniforms), thrown(list.layers, files))
  return { group, files }
}
const letGo = ({ group, files }) => {
  group.children.forEach(({ geometry, material }) => [geometry, material].forEach((thing) => thing.dispose()))
  files.forEach((file) => file.dispose())
}

export default function Plates() {
  const gl = useThree((state) => state.gl)
  const [made, setMade] = useState(null)
  const uniforms = useMemo(() => ({ uShow: { value: 0 } }), [])
  useEffect(() => {
    let live = true
    let mine = null
    const release = holdAsset()
    make(gl, uniforms)
      .then((result) => {
        if (!live) return letGo(result)
        mine = result
        setMade(result)
        stirScene()
      })
      .catch((error) => console.warn(`the lake's plates: ${error.message}`))
      .finally(release)
    return () => {
      live = false
      release()
      if (mine) letGo(mine)
    }
  }, [gl, uniforms])
  // Once the photograph is whole it fills the window, whatever the shape of that. A wide one is given a longer
  // lens (Depths.js puts the zoom back) and gives up the foot of the photograph for it: the last words stand in
  // the sky. The sheets' sides draw together toward their top, so that is where they must still reach across.
  // A squarer one, whose lens is wider, is turned down until the sheets' upper edge is out of it.
  useEffect(() => {
    const { before } = PICTURE
    PICTURE.before = (state) => {
      before?.(state)
      const { camera, size } = state
      const whole = smooth(1.3, 1.5, getRide().t)
      if (!whole) return
      const half = (camera.fov * Math.PI) / 360
      const top = Math.asin(camera.getWorldDirection(facing).y) + half
      const across = Math.asin(Math.min(1, (0.98 * WIDE * Math.cos(Math.min(top, TOP)) * size.height) / size.width))
      const zoom = 1 + (Math.tan(half) / Math.tan(Math.min(half, MOST, across)) - 1) * whole
      const over = Math.max(0, top - TOP) * whole
      if (zoom === 1 && !over) return
      camera.rotateX(half - Math.atan(Math.tan(half) / zoom) - over)
      camera.updateMatrixWorld()
      camera.zoom = zoom
      camera.updateProjectionMatrix()
    }
    return () => {
      PICTURE.before = before
    }
  }, [])
  // The lines would cross the lens as it comes to the ring, and the glass is not to be seen from there.
  useFrame(() => {
    uniforms.uShow.value = 1 - smooth(0.75, 1.15, getRide().t)
  })
  return made && <primitive object={made.group} />
}
