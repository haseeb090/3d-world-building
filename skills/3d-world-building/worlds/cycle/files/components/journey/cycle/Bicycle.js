"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useLayoutEffect, useRef, useState } from "react"
import * as THREE from "three"
import { getRide, stirScene } from "../store"
import { SUN, createMaterial } from "../world/style"
import { whole } from "../world/surfaces"
import { BICYCLE } from "../world/world"
import { getChosen, optionOf } from "./choice"
import { COG_TURN, RING, onChain } from "./drive"
import { NAME } from "./frame"
import { hangs } from "./hang"
import { BOTTOM, CRANK, LINE, TYRE } from "./measure"
import { turned } from "./turn"

// The bicycle on its way through the page. A journey says where it stands (`bike(t, seconds)`: `at`,
// `yaw`, `lean`, `apart` from 0 whole to 1 all in the air, `pedalled` in turns of the cranks), the
// visitor what it is (choice.js) and from which side it is seen (turn.js).

// What its metal and its lacquer see behind the visitor: a bright sky over a dark line of trees over
// a pavement in the sun. The scene's own sky is even, and chrome that sees nothing looks like lead.
// The lacquer sees two white strips besides, one along it overhead and one upright at its left, as a
// photographer would hang them: they draw a line of light down every tube.
const street = (strips) => /* glsl */ `
  vec3 journeyStreet(vec3 way, float rough) {
    float soft = 0.012 + rough * 0.42;
    float turn = atan(way.x, way.z);
    float trees = 0.05 + 0.03 * sin(turn * 5.0 + 0.6) + 0.018 * sin(turn * 13.0);
    vec3 low = mix(vec3(dot(uSkyLow, vec3(0.3333))), uSkyLow, 0.35) * 1.9;
    vec3 sky = mix(low, uSkyHigh * 1.1, smoothstep(0.05, 0.8, way.y));
    vec3 paved = uSunColour * mix(vec3(0.052, 0.054, 0.058), vec3(0.098, 0.1, 0.101) * mix(1.0, 0.6, (1.0 - smoothstep(-0.95, -0.4, way.y))), (1.0 - smoothstep(-0.2 - soft, -0.16 + soft, way.y)));
    vec3 land = mix(paved, uSkyHigh * vec3(0.1, 0.14, 0.12), smoothstep(-0.035 - soft, -0.035 + soft, way.y));
    // (Behind the visitor, so that no edge seen aslant throws one back whole and glitters, and soft
    // enough that on a thin tube a line is wider than a pixel.)
    float strip = max(smoothstep(0.34, 0.48, way.y), smoothstep(-0.5, -0.3, way.y) * (1.0 - smoothstep(0.08, 0.26, abs(turn + 0.72))));
    strip *= (1.0 - smoothstep(0.56, 0.74, way.y)) * smoothstep(0.25, 0.5, way.z);
    return mix(land, sky, smoothstep(trees - soft, trees + soft, way.y)) + uSunColour * strip * ${strips.toFixed(1)};
  }
`
const added = (material, add, name) => {
  const { onBeforeCompile: before, customProgramCacheKey: key } = material
  material.onBeforeCompile = (shader, gl) => {
    before(shader, gl)
    add(shader)
  }
  material.customProgramCacheKey = () => `${key()}-${name}`
  return material
}
const outdoors = (options, strips = 0) => added(createMaterial("matte", options), (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace("vec3 journeySky(vec3 way, float rough) {", `${street(strips)}\n  vec3 journeySky(vec3 way, float rough) {`).replace("return sky + uSunColour", "return journeyStreet(way, rough) + uSunColour")
}, `outdoors-${strips}`)

// Metal off a lathe has grooves all round it, too fine to see, and each throws the light out from the
// middle and in toward it: the bright wedges on a chainring, which stand still as it turns.
const lathed = () => added(outdoors(), (shader) => {
  shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n  varying vec3 vOutward;").replace("#include <begin_vertex>", "#include <begin_vertex>\n  vOutward = mat3(modelMatrix) * vec3(position.xy, 0.0);")
  shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\n  varying vec3 vOutward;").replace("radiance += journeySeen;", `
    vec3 outward = normalize(vOutward);
    vec3 facing = inverseTransformDirection(normal, viewMatrix);
    vec3 eye = inverseTransformDirection(geometryViewDir, viewMatrix);
    vec3 fan = vec3(0.0);
    for (int i = -3; i <= 3; i++) fan += journeyStreet(reflect(-eye, normalize(facing + outward * float(i) * 0.12)), 0.12) / 7.0;
    float across = dot(cross(facing, outward), normalize(eye + uSunWay));
    fan = fan * 0.85 + directLight.color * 0.3 * pow(1.0 - across * across, 45.0);
    radiance += mix(fan, journeySeen, smoothstep(0.3, 0.6, abs(dot(facing, outward))));`)
}, "lathed")

// What takes a colour the visitor chose. A new one runs along from where the paint starts, `aDye`
// saying how far on each point is.
function dyed(options, colours, strips) {
  const dyes = { value: colours.map((colour) => new THREE.Color(colour)) }
  const run = { value: 2 }
  const material = added(outdoors(options, strips), (shader) => {
    Object.assign(shader.uniforms, { uDye: dyes, uRun: run })
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\n  attribute vec2 aDye;\n  varying vec2 vDye;").replace("#include <begin_vertex>", "#include <begin_vertex>\n  vDye = aDye;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n  varying vec2 vDye;\n  uniform vec3 uDye[4];\n  uniform float uRun;")
      .replace("journeyLetThrough = journeyThrough;", `journeyLetThrough = journeyThrough;
  if (vDye.y > 0.5) {
    float dyed = smoothstep(uRun - 0.04, uRun, vDye.x);
    diffuseColor.rgb *= vDye.y < 1.5 ? mix(uDye[0], uDye[1], dyed) : mix(uDye[2], uDye[3], dyed);
  }`)
  }, "dyed")
  const dye = (one, two = one) => {
    const [now, was, band, bandWas] = dyes.value
    was.copy(now)
    bandWas.copy(band)
    now.set(one)
    band.set(two)
    run.value = 0
  }
  return { material, dye, run }
}

// The name on the down tube, in the page's own letters.
function lettered() {
  const canvas = document.createElement("canvas")
  canvas.width = 2048
  canvas.height = Math.round((2048 * NAME.turn * 2 * 0.016) / NAME.long)
  const map = new THREE.CanvasTexture(canvas)
  map.anisotropy = 8
  const face = `800 ${Math.round(canvas.height * 1.16)}px ${getComputedStyle(document.documentElement).getPropertyValue("--font-display")}`
  const draw = () => {
    const pen = canvas.getContext("2d")
    pen.fillStyle = "#000"
    pen.fillRect(0, 0, canvas.width, canvas.height)
    pen.fillStyle = "#fff"
    pen.font = face
    pen.textAlign = "center"
    pen.letterSpacing = "120px"
    pen.fillText("CYCLE", canvas.width / 2 + 60, canvas.height * 0.94)
    map.needsUpdate = true
    stirScene()
  }
  document.fonts.load(face, "CYCLE").then(draw, draw)
  return map
}

function build() {
  const { paint, band, name } = optionOf("frame", getChosen().frame)
  const { wall } = optionOf("tyres", getChosen().tyres)
  const lacquer = { clearcoat: 1, clearcoatRoughness: 0.04 }
  const coat = dyed(lacquer, [paint, paint, band, band], 2.4)
  const walls = dyed({}, [wall, wall, wall, wall])
  // (The letters are ink on the lacquer, not under it: the line of light on the tube would cut them in two.)
  const letters = dyed({ alphaMap: lettered(), transparent: true, depthWrite: false }, [name, name, name, name])
  const plain = outdoors()
  const turning = lathed()
  const finishes = { paint: coat.material, tyre: walls.material, name: letters.material, turned: turning }
  // Only for the shadow map: drawn there, and nowhere else.
  const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  const group = new THREE.Group()
  const put = (into, geometry, material, { shadow = true, count } = {}) => {
    const mesh = count ? new THREE.InstancedMesh(whole(geometry), material, count) : new THREE.Mesh(whole(geometry), material)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    mesh.frustumCulled = !count
    into.add(mesh)
    return mesh
  }
  const parts = Object.entries(BICYCLE).map(([id, part]) => {
    const node = new THREE.Group()
    node.matrixAutoUpdate = false
    const inner = new THREE.Group()
    node.add(inner)
    group.add(node)
    for (const { geometry, finish, shade } of part.meshes || []) {
      put(inner, geometry, finishes[finish] || plain, { shadow: !shade && finish !== "name" })
      if (shade) put(inner, shade, unseen)
    }
    const links = (part.links || []).map((geometry) => put(inner, geometry, plain, { count: part.count / 2 }))
    const jockeys = (part.jockeys || []).map((one) => {
      const mesh = put(inner, part.jockey, plain)
      mesh.position.set(...one.at)
      return { ...one, mesh }
    })
    return { id, part, node, inner, links, jockeys }
  })
  return { group, parts, coat, walls, letters, plain, turning, unseen }
}

const TAU = Math.PI * 2
const P = new THREE.Vector3()
const Q = new THREE.Quaternion()
const E = new THREE.Euler()
const M = new THREE.Matrix4()
const ONE = new THREE.Vector3(1, 1, 1)
const [A, B] = [{}, {}]

export default function Bicycle() {
  const [made, setMade] = useState(null)
  const scene = useThree((state) => state.scene)
  const sun = useRef(null)
  const shown = useRef({ chosen: getChosen(), gone: { drop: getChosen().bars === "drop" ? 0 : 1, flat: getChosen().bars === "flat" ? 0 : 1 } })
  useLayoutEffect(() => {
    const built = build()
    setMade(built)
    return () => [built.coat, built.walls, built.letters].map(({ material }) => material).concat(built.plain, built.turning, built.unseen).forEach((material) => (material.alphaMap?.dispose(), material.dispose()))
  }, [])

  useFrame((state, delta) => {
    const ride = getRide()
    const { journey, t, still } = ride
    if (!made || !journey?.bike) return
    const seconds = still ? 0 : state.clock.elapsedTime
    const { at, yaw, lean, apart, pedalled = 0, own = 0 } = journey.bike(t, seconds)
    const { group, parts, coat, walls, letters } = made
    const step = Math.min(delta, 0.05)

    // What was chosen since the last picture: new paint starts to run, other bars change places.
    const { chosen, gone } = shown.current
    const now = getChosen()
    if (now !== chosen) {
      const { paint, band, name } = optionOf("frame", now.frame)
      if (now.frame !== chosen.frame) coat.dye(paint, band)
      if (now.frame !== chosen.frame) letters.dye(name)
      if (now.tyres !== chosen.tyres) walls.dye(optionOf("tyres", now.tyres).wall)
      shown.current.chosen = now
    }
    for (const { run } of [coat, walls, letters]) {
      if (run.value >= 1.1) continue
      run.value = still ? 2 : run.value + step * 0.95
      stirScene()
    }
    for (const kind of ["drop", "flat"]) {
      const wanted = now.bars === kind ? 0 : 1
      if (gone[kind] === wanted || (!wanted && gone[kind === "drop" ? "flat" : "drop"] < 0.42)) continue
      gone[kind] = still ? wanted : Math.min(1, Math.max(0, gone[kind] + Math.sign(wanted - gone[kind]) * step * 1.5))
      stirScene()
    }

    group.position.set(...at)
    group.rotation.set(lean, yaw + turned(own, step, still), 0, "YXZ")
    for (const { id, part, node, inner, links, jockeys } of parts) {
      const away = part.bars ? gone[part.bars] : 0
      node.visible = away < 1
      const up = hangs(part, { apart, gone: away, seconds, upright: state.size.width < state.size.height }, P, Q, E)
      node.matrix.compose(P, Q, ONE).multiply(M.makeTranslation(-part.middle[0], -part.middle[1], -part.middle[2]))
      node.matrixWorldNeedsUpdate = true
      if (part.on) inner.position.set(...part.on)
      // A wheel turns as far as it has rolled, and goes on turning a little while it hangs free.
      if (part.rolls) {
        inner.userData.free = (inner.userData.free || 0) + (still ? 0 : up * step * 0.3)
        inner.rotation.z = -(at[0] + P.x - part.middle[0]) / TYRE - inner.userData.free
      }
      const turn = pedalled * TAU
      if (part.turns === "crank") inner.rotation.z = -turn
      if (part.turns === "cogs") inner.rotation.z = -turn * COG_TURN
      if (part.turns === "pedal") {
        inner.position.set(BOTTOM[0] + Math.cos(turn) * CRANK * part.arm, BOTTOM[1] - Math.sin(turn) * CRANK * part.arm, part.on[2])
        inner.rotation.y = part.arm < 0 ? Math.PI : 0
      }
      const moved = pedalled * RING
      links.forEach((mesh, first) => {
        for (let index = 0; index < mesh.count; index++) {
          const [one, two] = [onChain(index * 2 + first + moved, A), onChain(index * 2 + first + 1 + moved, B)]
          mesh.setMatrixAt(index, M.makeRotationZ(Math.atan2(two.y - one.y, two.x - one.x)).setPosition((one.x + two.x) / 2, (one.y + two.y) / 2, LINE))
        }
        mesh.instanceMatrix.needsUpdate = true
      })
      for (const { mesh, turn: phase, way } of jockeys) mesh.rotation.z = phase + (way * moved * TAU) / 11
    }

    // The scene works its shadows out round the middle of the floor, wide enough for any page. Here
    // they are for what is in view and no more, so that a spoke's is still a line.
    sun.current ||= scene.getObjectByProperty("isDirectionalLight", true)
    if (sun.current && journey.shadow) {
      const [x, y, z, reach] = journey.shadow(t)
      const { position, target, shadow: { camera } } = sun.current
      target.position.set(x, y, z)
      target.updateMatrixWorld()
      position.copy(SUN.value).multiplyScalar(6).add(target.position)
      Object.assign(camera, { left: -reach, right: reach, top: reach, bottom: -reach })
      camera.updateProjectionMatrix()
    }
  }, -4)

  return made && <primitive object={made.group} />
}
