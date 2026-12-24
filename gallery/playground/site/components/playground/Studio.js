"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"
import * as THREE from "three"
import { getRide, stirScene, stirShadows } from "../journey/store"
import { THEME } from "../journey/theme"
import { BOUNCE } from "../journey/world/bounce"
import { PICTURE } from "../journey/world/Picture"
import { patch } from "../journey/world/finish"
import Products, { LIVE } from "../journey/world/Products"
import { SHAPES } from "../journey/world/shapes"
import { inWorld } from "../journey/world/style"
import { whole } from "../journey/world/surfaces"
import { CAST, CAST_GLSL, createCast } from "./cast"
import { getSet, setSet, standOf, watchSet } from "./set"

// The playground's studio: the paper sweep, the light on it, and the product the page asks for
// (set.js). The colours, the lights and the product change while the page is open, so they are
// the journey's own Scene and not the world file's.

// The light the engine draws by is the theme's one look (light.js reads this very object), so it
// is changed here and everything the engine lights follows.
const LOOK = THEME.light[0][1]
const COLOURS = ["skyTop", "skyHorizon", "glow", "key", "bounce", "fog"]
for (const name of COLOURS) LOOK[name] = new THREE.Color(LOOK[name])

// What is lit by day and by night: the sky and the key on the product, how strong each softbox is
// (key, edge, top, fill: studio.js), and the paper.
const DAY = { light: 0.85, ambient: 1.0, panels: [6.4, 4.4, 1.9, 0.9], turn: -0.42, high: 0.56, tinted: 0.5, gloss: 0.34, rough: 0.4, pool: 0 }
const NIGHT = { light: 0.95, ambient: 0.2, panels: [3.8, 5.4, 1.9, 0.5], turn: -0.75, high: 0.5, tinted: 0.3, gloss: 0.7, rough: 0.12, pool: 1 }

// Something to show at once. In reduced motion the engine draws twice a second while the ride rests on
// its mark (store.js drawGap), so the ride is set a hair off it: the next picture puts it back.
export function hurry() {
  stirScene()
  if (getRide().still) getRide().t += 1e-6
}

// How far the key has been carried round the product (radians), read by the journey's sunSpin.
export const SPIN = { angle: 0 }

// The product's poses, by the slot it stands in (Room.js puts them on the journey), and the turn
// both read. The journey's first beat is a product coming on: a new label is laid on it, wound on
// from the seam or folded up with its carton, and then it turns or rocks of its own.
export const POSES = {}
const TURN = [0, 0, 0]
const PEEL = 0.5 // how far off a new label starts: unwound, not yet swung round to stand by the pack
function posesOf({ form }, fresh) {
  const { spin = 0, rock = 0 } = standOf(form)
  return [
    [0, { turn: TURN, peel: fresh ? PEEL : 0, spin: 0, rock: 0, drag: 0 }],
    [1, { peel: 0, drag: 1 }],
    [1.5, { spin, rock }],
  ]
}

// On a flat face the print runs on from its left edge, with that edge's shadow just ahead of it. What
// it runs over: bare film on a pouch, a screen still dark, the pack itself on anything else.
const LAID = { value: 1 }
function runOn(mesh, { form, spec }) {
  const { boundingBox } = mesh.geometry.boundingBox ? mesh.geometry : (mesh.geometry.computeBoundingBox(), mesh.geometry)
  const bare = form === "pouch" ? new THREE.Color(spec.finish.body.color).toArray() : [0, 0, 0]
  const uniforms = {
    uLaid: LAID,
    uLaidFrom: { value: new THREE.Vector2(boundingBox.min.x, boundingBox.max.x - boundingBox.min.x) },
    uBare: { value: new THREE.Vector4(...bare, ["tube", "card"].includes(form) ? 0 : 1) },
  }
  patch(mesh.material, "run-on", (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\n  uniform vec2 uLaidFrom;\n  varying float vLaidAt;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vLaidAt = (position.x - uLaidFrom.x) / uLaidFrom.y;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n  uniform float uLaid;\n  uniform vec4 uBare;\n  varying float vLaidAt;")
      .replace("#include <alphatest_fragment>", `float laidGap = vLaidAt - uLaid * 1.02;
  float laidShade = 0.5 * exp(-max(laidGap, 0.0) * 24.0);
  diffuseColor = mix(vec4(uBare.rgb * (1.0 - laidShade), mix(laidShade, 1.0, uBare.a)), diffuseColor, 1.0 - smoothstep(0.0, fwidth(vLaidAt) * 1.5, laidGap));
  #include <alphatest_fragment>`)
  })
}

// The sheet's outline, from under the camera to over its head: floor, one curve, wall.
const [FRONT, FOLD, ROUND, TOP] = [8, -1.7, 2.6, 9]
function sweepGeometry() {
  const line = [[FRONT, 0, 0, 1]]
  for (let step = 0; step <= 24; step++) {
    const angle = (step / 24) * (Math.PI / 2)
    line.push([FOLD - ROUND * Math.sin(angle), ROUND * (1 - Math.cos(angle)), Math.sin(angle), Math.cos(angle)])
  }
  line.push([FOLD - ROUND, TOP, 1, 0])
  const geometry = new THREE.BufferGeometry()
  const [position, normal, colour, corners] = [[], [], [], []]
  line.forEach(([z, y, nz, ny], index) => {
    for (const x of [-18, 18]) {
      position.push(x, y, z)
      normal.push(0, ny, nz)
      colour.push(1, 1, 1)
    }
    if (index) corners.push(index * 2 - 2, index * 2 - 1, index * 2, index * 2 - 1, index * 2 + 1, index * 2)
  })
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3))
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3))
  geometry.setIndex(corners)
  return whole(geometry)
}

// The paper is lit by hand, as a photographer flags and feathers a light until the backdrop is the
// colour wanted: the engine lights the product, and gives the floor its reflection.
const PAPER = /* glsl */ `
  uniform vec3 uFloor;
  uniform vec3 uWall;
  uniform vec3 uPool;
  uniform float uNight;
  uniform float uGloss;
  ${CAST_GLSL}
  vec3 paperLit(vec3 at, vec3 plain, float rough) {
    // The way up the sheet, floor and wall as one length, so the light runs on through the curve.
    float up = at.z > ${FOLD.toFixed(1)} ? -at.z : ${(-FOLD).toFixed(1)} + (at.y > ${ROUND.toFixed(1)} ? ${((ROUND * Math.PI) / 2 - ROUND).toFixed(4)} + at.y : ${ROUND.toFixed(1)} * acos(clamp(1.0 - at.y / ${ROUND.toFixed(1)}, -1.0, 1.0)));
    float wall = smoothstep(${(-FOLD).toFixed(1)}, ${(-FOLD + (ROUND * Math.PI) / 2).toFixed(1)}, up);
    // By day: a wide soft light from up on the left, feathered off to the right and up the wall.
    vec2 from = vec2(at.x + 1.1, up - 1.6) / vec2(at.x > -1.1 ? 5.2 : 4.2, up > 1.6 ? 4.4 : 3.6);
    float day = 0.56 + 0.5 * exp(-dot(from, from));
    vec3 key = castLight(at);
    vec3 paper = mix(uFloor, uWall, wall);
    vec3 lit = paper * day * mix(vec3(0.36), vec3(1.0), key);
    // By night: black glass, and one lamp's pool of colour on the wall behind.
    vec2 spot = vec2(at.x + 0.35, up - 4.4) / vec2(2.5, 1.9);
    float pool = exp(-dot(spot, spot) * 1.15);
    vec3 dark = paper * (0.5 + 0.5 * key) + uPool * pool * wall;
    vec3 seen = mix(lit, dark, uNight);
    #ifdef JOURNEY_MIRROR
      // The satin floor gives back what stands on it. Mixed in and not added, so that where it gives
      // back only the wall it stays the paper's colour, and no line shows where the floor ends.
      float level = journeyLevel(at, plain) * smoothstep(${FOLD.toFixed(1)}, ${(FOLD + 1.2).toFixed(1)}, at.z);
      if (level > 0.0) {
        float graze = pow(1.0 - clamp(normalize(cameraPosition - at).y, 0.0, 1.0), 3.0);
        seen = mix(seen, journeyReflected(at, plain, rough), level * uGloss * (0.25 + 0.75 * graze));
      }
    #endif
    return seen;
  }
`

function createPaper(lite) {
  const uniforms = {
    uFloor: { value: new THREE.Color() }, uWall: { value: new THREE.Color() }, uPool: { value: new THREE.Color() },
    uNight: { value: 0 }, uGloss: { value: 1 },
    uCastLight: CAST.light, uCastNear: CAST.near, uCastView: CAST.view,
  }
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 })
  material.defines = { ...material.defines, CAST_TAPS: lite ? 1 : 2 }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `${PAPER}\nvoid main() {`)
      .replace("vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;", "vec3 outgoingLight = paperLit(journeyAt, journeyPlain, material.roughness);")
  }
  material.customProgramCacheKey = () => "playground-paper"
  return { material: inWorld(material), uniforms }
}

// Everything that eases when the stage is changed, as one flat list of numbers.
const WHITE = new THREE.Color("#ffffff")
function wanted(stage, form, out) {
  const set = stage.night ? NIGHT : DAY
  const { shine } = standOf(form)
  const [key, edge, top, fill] = set.panels
  const paper = new THREE.Color(stage.paper)
  const pool = new THREE.Color(stage.pool)
  // The room gives its own colour back to what stands in it.
  const room = (stage.night ? pool.clone().multiplyScalar(0.5) : paper.clone()).lerp(WHITE, 1 - set.tinted)
  const floor = stage.night ? new THREE.Color("#050607") : paper
  const wall = stage.night ? new THREE.Color("#07090b") : paper
  const list = [set.light + (1 - shine) * 0.5, set.ambient + (1 - shine) * 0.3, key * shine, edge * shine, top, fill, set.turn, set.high, set.gloss, set.rough, set.pool, ...floor.toArray(), ...wall.toArray(), ...pool.toArray(), ...room.toArray()]
  list.forEach((value, index) => (out[index] = value))
  return out
}

function easeStage(now, to, by) {
  let left = 0
  for (let index = 0; index < to.length; index++) {
    const gap = to[index] - now[index]
    left = Math.max(left, Math.abs(gap))
    now[index] = by >= 1 || Math.abs(gap) < 1e-4 ? to[index] : now[index] + gap * by
  }
  return left > 1e-4
}

// Whether a material's shaders are ready to be drawn with. One since let go counts as ready.
function isBuilt(gl, material) {
  const program = gl.properties.get(material).currentProgram
  return !program || !gl.info.programs.includes(program) || program.isReady()
}

// A label goes on dry: the cold thing's drops (world/finish.js coldPatch) bead up once it is there.
const BEADS = { value: 1 }
function beadUp(material) {
  patch(material, "bead-up", (shader) => {
    shader.uniforms.uBeads = BEADS
    shader.fragmentShader = shader.fragmentShader
      .replace("uniform float uDrops;", "uniform float uDrops;\n  uniform float uBeads;")
      .replace("coldHash(key + 7.1));", "coldHash(key + 7.1)) * uBeads;")
      .replace("dot(coldD, coldD) / 4.4;", "dot(coldD, coldD) / (4.4 * uBeads * uBeads);")
      .replace("float coldOn = uCold.y", "float coldOn = uBeads * uCold.y")
  })
}

export default function Studio({ lite }) {
  const { gl, scene, camera } = useThree()
  const product = useSyncExternalStore(watchSet, () => getSet().product, () => null)
  const [slots, setSlots] = useState({ live: "one", one: null, two: null })
  const groups = { one: useRef(null), two: useRef(null) }
  const waiting = useRef(null)
  // What is on the stage and how it came there: `t` is the journey's own clock (0 to 1 coming on),
  // `angle` how it stood when last drawn.
  const show = useRef({ key: null, form: null, drops: 0, t: 1.5, seconds: 1, rest: 0, wound: 0, from: 0, angle: 0 })
  const now = useRef(null)
  const to = useRef([])
  // Made and let go together, in a layout effect: strict mode runs it twice, and the first time's
  // render targets would be left behind, empty, by a memo.
  const [made, setMade] = useState(null)
  useLayoutEffect(() => {
    const next = { paper: createPaper(lite), sheet: sweepGeometry(), cast: createCast(gl) }
    setMade(next)
    return () => {
      next.paper.material.dispose()
      next.sheet.dispose()
      next.cast.dispose()
    }
  }, [gl, lite])

  // Another product waits in the free slot, unseen, until its shaders and its picture are there.
  useEffect(() => {
    if (!product) return
    setSlots((was) => {
      const free = was.live === "one" ? "two" : "one"
      if (was[was.live]?.key === product.key) return { ...was, [free]: null }
      const slot = was[was.live] ? free : was.live
      POSES[slot] = posesOf(product, product.drops > show.current.drops)
      return { ...was, [slot]: product }
    })
  }, [product])

  // It is on: its label is laid, or it turns in from where the last thing stood.
  const live = slots[slots.live]
  useLayoutEffect(() => {
    const was = show.current
    if (!live || was.key === live.key) return
    const fresh = live.drops > was.drops
    const rest = standOf(live.form).turn
    const wound = fresh && SHAPES[live.form].kind === "turned" ? live.arc * Math.PI * 2 : 0
    const back = was.angle - rest
    const round = back - Math.PI * 2 * Math.round(back / (Math.PI * 2))
    const same = was.form === live.form && !fresh
    const from = !was.key || wound ? 0 : same ? round : THREE.MathUtils.clamp(round, -0.9, 0.9)
    setSet({ shown: live.form })
    show.current = { key: live.key, form: live.form, drops: live.drops, t: was.key && !getRide().still ? 0 : 1.5, seconds: fresh ? 1.15 : 0.8 + 0.45 * Math.abs(from), fresh, rest, wound, from, same, angle: rest }
  }, [live])

  const next = slots.live === "one" ? "two" : "one"
  useEffect(() => {
    waiting.current = slots[next] ? { coming: slots[next], since: performance.now(), materials: null } : null
    hurry()
  }, [slots, next])
  useEffect(() => watchSet(hurry), [])

  useFrame((state, delta) => {
    if (!made) return
    const ride = getRide()
    // The stage: every number a step nearer to what is wanted, all the way there in reduced motion.
    const { stage } = getSet()
    wanted(stage, show.current.form || "can", to.current)
    const first = !now.current
    now.current ??= to.current.slice()
    if (easeStage(now.current, to.current, first || ride.still ? 1 : 1 - Math.exp(-Math.min(delta, 0.1) * 7))) stirScene()
    const [light, ambient, key, edge, top, fill, turn, high, gloss, rough, night, ...colours] = now.current
    const { uniforms, material } = made.paper
    uniforms.uFloor.value.fromArray(colours, 0)
    uniforms.uWall.value.fromArray(colours, 3)
    uniforms.uPool.value.fromArray(colours, 6)
    uniforms.uNight.value = night
    uniforms.uGloss.value = gloss
    material.roughness = rough
    LOOK.light = light
    LOOK.sunY = high
    LOOK.ambient = ambient
    LOOK.skyHorizon.fromArray(colours, 9)
    LOOK.skyTop.copy(LOOK.skyHorizon).lerp(WHITE, 0.3)
    LOOK.glow.copy(LOOK.skyHorizon)
    LOOK.fog.copy(LOOK.skyHorizon)
    LOOK.bounce.copy(uniforms.uFloor.value).multiplyScalar(0.8)
    BOUNCE.panel.colour.value.forEach((panel, index) => panel.setScalar([key, edge, top, fill][index] ?? 0))
    SPIN.angle = turn

    // The product comes on: the journey's clock is run from here and not by a scroll.
    const on = show.current
    if (on.t < 1.5) stirShadows()
    on.t = ride.still ? 1.5 : Math.min(1.5, on.t + Math.min(delta, 0.1) / on.seconds)
    ride.t = ride.target = on.t
    ride.speed = 0
    const done = Math.min(1, on.t)
    const eased = done * done * (3 - 2 * done)
    LAID.value = on.fresh ? eased : 1
    BEADS.value = on.fresh ? THREE.MathUtils.smoothstep(on.t, 0.85, 1.5) + 0.001 : 1
    // Wound on, the pack turns as the sheet comes to it, so that it is laid on at one place all the
    // while: by the share of the label still off it (world/finish.js labelPatch).
    const off = THREE.MathUtils.smoothstep(PEEL * (1 - eased), 0, 0.6)
    TURN[1] = on.rest + on.wound * off + on.from * (on.same ? 1 - eased : (1 - done) ** 3)
  }, -6)

  useFrame((state) => {
    // The next product: everything it is drawn with is compiled and its pictures sent to the card
    // while it is still hidden, so the change is one clean cut.
    const wait = waiting.current
    if (wait && made) {
      const group = groups[next].current
      const labels = []
      group?.traverse((mesh) => mesh.material?.map?.isTexture && mesh.material.userData.patches && labels.push(mesh.material.map))
      const loaded = labels.length && LIVE.get(next) && labels.every((map) => map.image?.width > 1)
      if (loaded || performance.now() - wait.since > 6000) {
        if (!wait.materials) {
          labels.forEach((map) => gl.initTexture(map))
          const { coming } = wait
          if (coming.drops > show.current.drops) group.traverse((mesh) => {
            const patches = mesh.material?.userData.patches
            if (patches?.some(([name]) => name.startsWith("cold"))) beadUp(mesh.material)
            if (patches && mesh.material.map && !["turned", "box"].includes(SHAPES[coming.form].kind)) runOn(mesh, coming)
          })
          // three writes a shader for where it draws: into any target of floats, not to the screen.
          const before = gl.getRenderTarget()
          gl.setRenderTarget(PICTURE.target || made.cast.target)
          wait.materials = [...gl.compile(group, camera, scene)]
          gl.setRenderTarget(before)
        } else if (wait.materials.every((one) => isBuilt(gl, one))) {
          waiting.current = null
          // Unless the page has asked for something else since: then this one is not in the slot any more.
          setSlots((was) => (was[next] === wait.coming ? { ...was, live: next, [was.live]: null } : was))
          stirShadows()
        }
      }
      hurry()
    }
    const shown = LIVE.get(slots.live)
    if (!made || !shown?.root) return
    show.current.angle = shown.root.rotation.y
    made.cast.draw(shown.root, BOUNCE.sun.value, shown.height, show.current.t)
  }, -2)

  return (
    <>
      {made && <mesh geometry={made.sheet} material={made.paper.material} />}
      {["one", "two"].map((id) => slots[id] && (
        <group key={id} ref={groups[id]} visible={id === slots.live}>
          <Products key={slots[id].key} world={{ PRODUCTS: [{ ...slots[id].spec, id }] }} lite={lite} />
        </group>
      ))}
    </>
  )
}

