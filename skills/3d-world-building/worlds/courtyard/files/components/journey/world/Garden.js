"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { ramp } from "../journeys/rig"
import { DRAWN_ON_THE_PROCESSOR } from "../renderer"
import { getReady, getRide, stirScene } from "../store"
import { FALLEN, HANGING } from "./leaves"
import { MIRROR } from "./mirror"
import PLAN from "./plan.cjs"
import { SECONDS, SKY, SUN } from "./style"
import { MAPLE_LEAF, PLACES, leafGeometry } from "./world"

// What moves in the garden, over the scan the place kit draws:
// - on arrival it gathers out of points of light, from the ground up and from the maple's trunk
//   outward, as the day comes up; on a page whose journey says so (`gathered`) the scroll takes it
//   back to points. Every splat is moved, sized and lit for that in Spark's own vertex shader.
// - the maple and the bamboo stir, and the light through them shifts a little;
// - leaves come down, settle and lie; water falls into the basin and its rings go out.
// The scan is only colours, so what stands in it here is lit by hand to agree with it. And the
// maple casts no shadow of its own on what is built: HANGING lists the leaves whose shade falls
// there (make.cjs writes both lists, as it computes the scan).
const GATHER = 5.4 // seconds
const [MX, MZ] = PLAN.MAPLE
const NOW = { come: 0, waited: 0, shown: 0, page: null, spark: null, scan: null, card: true } // how far the arrival has got

// Spark works out levels of detail before it shows a scan: some six seconds for this one, and on a
// phone many more, on a dark page. So the lighter picture has a smaller scan of its own (`small` in
// PLACES), and either is shown as it is. A machine that turns out slow is given its levels then
// (useFrame, below); one with no graphics card, which the kit lets draw very few, at once. The kit
// asks for the scan itself (Places.js), so the loader is told here, as the page loads.
if (typeof window !== "undefined") import("@sparkjsdev/spark").then(({ SplatLoader }) => {
  const { loadInternal } = SplatLoader.prototype
  SplatLoader.prototype.loadInternal = function (options) {
    NOW.scan = options.packedSplats
    const { splat, small } = PLACES[0]
    const url = small && getRide().lite ? options.url.replace(splat, small) : options.url
    return loadInternal.call(this, { ...options, url, lodAbove: NOW.card ? 2.5e6 : undefined })
  }
}).catch(() => {}) // (Places.js says so when Spark cannot be had)
const G = {
  uGathered: { value: 0 },
  uDay: { value: 0 },
  uFrom: { value: new THREE.Vector3() }, // where the splats' numbers are measured from
}

const HEAD = /* glsl */ `
uniform float uGathered;
uniform float uSeconds;
uniform vec3 uFrom;
`
const ANCHOR = "rgba.rgb = max(rgba.rgb, vec3(0.0));"
const DRESS = /* glsl */ `
    {
        // A splat marked solid is a disc with an edge, not a blur (make.cjs).
        if (abs(rgba.a - 1.0) < 0.006) { scales *= 0.544; rgba.a = 1.5; }
        vec3 at = center + uFrom;
        float own = fract(dot(quaternion, vec4(7.13, 13.71, 5.37, 9.19)) + dot(rgba.rgb, vec3(11.3, 17.7, 23.1)));
        float trunk = length(at.xz - vec2(${MX.toFixed(3)}, ${MZ.toFixed(3)}));
        // The crown of the maple, and the bamboo over the wall.
        float crown = smoothstep(1.4, 2.5, at.y) * (1.0 - smoothstep(3.3, 4.0, trunk));
        float grove = smoothstep(2.4, 5.0, at.y) * smoothstep(4.6, 5.4, max(abs(at.x), -at.z));
        center += (0.011 * crown + 0.03 * grove) * vec3(sin(uSeconds * 0.83 + at.x * 1.3 + at.y * 0.7), 0.5 * sin(uSeconds * 1.21 + at.z * 1.7 + at.x), sin(uSeconds * 0.67 + at.z * 1.1 + 2.0));
        float sunny = smoothstep(0.42, 0.75, dot(rgba.rgb, vec3(0.3, 0.6, 0.1)));
        rgba.rgb *= 1.0 + 0.05 * sunny * sin(uSeconds * 0.5 + at.x * 2.3 + at.z * 1.4) * sin(uSeconds * 0.31 + at.z * 2.9 - at.x);
        if (uGathered < 1.0) {
            float turn = clamp(0.5 * at.y / 5.5 + 0.34 * trunk / 9.0 + 0.16 * own, 0.0, 1.0);
            float p = clamp((uGathered * 1.5 - turn) / 0.5, 0.0, 1.0);
            float e = p * p * (3.0 - 2.0 * p);
            // One in twelve is there from the start, as a point; the others come in as they set off.
            if (own > 0.085 + 1.6 * p) return;
            float round = own * 251.3;
            vec3 loose = vec3(cos(round), sin(round * 1.7), sin(round)) * (0.25 + 0.5 * fract(own * 91.7));
            vec3 start = vec3(mix(at.x, ${MX.toFixed(3)}, 0.12), at.y * 0.72 + 0.12, mix(at.z, ${MZ.toFixed(3)}, 0.12)) + loose;
            center = mix(start - uFrom, center, e);
            float off = length(quatVec(renderToViewQuat, center) + renderToViewPos);
            scales = mix(vec3(off * 0.0007), scales, e * e);
            // A point of light keeps its colour, and the stones' shine as the leaves' do.
            float shine = max(dot(rgba.rgb, vec3(0.3, 0.6, 0.1)), 0.02);
            rgba.rgb *= mix(clamp((0.16 + 0.5 * fract(own * 37.0)) / shine, 0.3, 9.0), 1.0, e);
        }
    }
`

// Spark is made by the kit, and its splats are given all this once it is there. Two more things
// are put right on the way:
// - the world is drawn a second time for the wet lane (mirror.js), and Spark would sort for that
//   eye too, and never come to rest;
// - it keeps places near the eye as rounded numbers, by which they shift as the eye moves. There
//   is room to keep them whole where the picture is the full one.
function dress(spark, lite) {
  const { material, onBeforeRender } = spark
  if (!material.vertexShader.includes(ANCHOR)) return console.warn("Garden.js: Spark's shader has changed, and the garden simply stands")
  Object.assign(material.uniforms, G, { uSeconds: SECONDS })
  material.vertexShader = material.vertexShader.replace("uniform float maxStdDev;", `uniform float maxStdDev;${HEAD}`).replace(ANCHOR, ANCHOR + DRESS)
  material.needsUpdate = true
  if (!lite) {
    const Kept = spark.display.constructor
    const kept = () => new Kept({ extSplats: true })
    spark.display = spark.current = kept()
    spark.accumulators = [kept(), kept()]
    spark.sortDirty = false // nothing is in them to sort yet
  }
  // Cut off nearer its middle, as the kit has it where the picture is the lighter one, every soft
  // splat shows an edge, and the stones have scales.
  spark.maxStdDev = Math.sqrt(8)
  NOW.spark = spark
  spark.onBeforeRender = function (...given) {
    spark.autoUpdate = !MIRROR.drawing
    onBeforeRender.apply(this, given)
    if (spark.display.extSplats) G.uFrom.value.set(0, 0, 0)
    else G.uFrom.value.copy(spark.display.viewOrigin)
  }
}

// With reduced motion a page cuts from view to view, and Spark has yet to sort for the new one: the
// last picture stays until it has, two seconds at most. The kit has a hold of its own (Places.js),
// but it takes the sheet the finished picture is put on the screen with for the scene, finds no
// splats in it, and the scan is gone. So this stands in its place, over the renderer's own `plain`.
function holdStill(gl, plain, spark, scene) {
  const kits = gl.render
  const at = new THREE.Vector3(), way = new THREE.Vector3()
  const page = document.documentElement.dataset
  let since = 0
  const settled = (camera) => {
    camera.getWorldPosition(at)
    camera.getWorldDirection(way)
    return spark.activeSplats > 0 && !spark.sorting && !spark.sortDirty && spark.sortedCenter.distanceTo(at) < 1e-3 && spark.sortedDir.dot(way) > 0.9999 && !(spark.currentLod?.pos.distanceTo(at) > 1e-3)
  }
  const mine = (gl.render = function (what, camera) {
    if (what !== scene || MIRROR.drawing || !getRide().still) return plain.call(this, what, camera)
    if (settled(camera)) since = 0
    else {
      since ||= performance.now()
      if (performance.now() - since < 2000) {
        page.journeySettling = "" // for a check that waits on it, as the kit's says
        spark.update({ scene, camera }).then(stirScene, () => {})
        return
      }
    }
    delete page.journeySettling
    plain.call(this, what, camera)
  })
  return () => {
    if (gl.render === mine) gl.render = kits
  }
}

// ---------------------------------------------------------------- the leaves in the air
const TINTS = [[0.86, 0.1, 0.016], [0.92, 0.27, 0.018], [0.66, 0.035, 0.016], [0.8, 0.44, 0.03]]
const createLeaves = () => new THREE.ShaderMaterial({
  uniforms: { uSeconds: SECONDS, uDay: G.uDay, uSun: SUN },
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute vec4 aTo;   // where it comes to lie, and its size
    attribute vec4 aOwn;  // when it sets off, and three numbers of its own
    attribute vec3 aTint;
    uniform float uSeconds;
    uniform vec3 uSun;
    varying vec3 vLit;
    varying float vLong;
    vec3 turned(vec3 p, vec3 axis, float a) { return mix(dot(axis, p) * axis, p, cos(a)) + cross(axis, p) * sin(a); }
    void main() {
      float now = fract(uSeconds / 34.0 + aOwn.x);
      float high = 2.0 + aOwn.y;
      float down = clamp(now * 34.0 / (high / 0.5), 0.0, 1.0);
      float loose = 1.0 - smoothstep(0.9, 1.0, down);
      float beat = uSeconds * (1.5 + aOwn.z) + aOwn.w * 6.283;
      vec3 at = aTo.xyz + vec3(-0.5, high, -0.4) * vec3(1.0 - down, 1.0 - down, 1.0 - down);
      at += loose * vec3(0.16 * sin(beat), 0.03 * cos(beat * 2.0), 0.16 * cos(beat * 0.83));
      vec3 axis = normalize(vec3(cos(aOwn.w * 6.283), 0.0, sin(aOwn.w * 6.283)));
      float tip = loose * (0.75 * cos(beat)) + 0.12;
      float spin = aOwn.w * 40.0 + loose * uSeconds * (0.5 + aOwn.z);
      // It sets off as it leaves the twig, and is gone once it has lain a good while.
      float size = aTo.w * smoothstep(0.0, 0.012, now) * (1.0 - smoothstep(0.97, 1.0, now));
      vec3 p = turned(turned(position * size, vec3(0.0, 1.0, 0.0), spin), axis, tip);
      vec3 n = turned(vec3(0.0, 1.0, 0.0), axis, tip);
      vLit = aTint * (0.16 + 0.95 * mix(0.35, 1.0, loose) * (0.25 + 0.75 * abs(dot(n, uSun))));
      vLong = length(position);
      gl_Position = projectionMatrix * viewMatrix * vec4(at + p, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uDay;
    varying vec3 vLit;
    varying float vLong;
    void main() {
      gl_FragColor = vec4(vLit * (0.82 + 0.3 * vLong) * uDay, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})

// ---------------------------------------------------------------- the water
const { x: BX, z: BZ, top: BRIM, hole: HOLE } = PLAN.BASIN
const DROP = [BX - 0.07, BZ - 0.06]
const createWater = () => new THREE.ShaderMaterial({
  uniforms: { uSeconds: SECONDS, uDay: G.uDay, uSky: SKY },
  vertexShader: /* glsl */ `
    varying vec3 vAt;
    void main() {
      vAt = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uSeconds;
    uniform float uDay;
    uniform vec3 uSky;
    varying vec3 vAt;
    void main() {
      vec2 off = vAt.xz - vec2(${DROP[0].toFixed(3)}, ${DROP[1].toFixed(3)});
      float r = length(off) + 1e-4;
      float ring = 0.13 * sin(r * 120.0 - uSeconds * 6.0) * exp(-r * 8.0);
      vec2 slow = 0.012 * vec2(sin(vAt.x * 31.0 + uSeconds * 0.9), cos(vAt.z * 27.0 - uSeconds * 0.7));
      vec3 n = normalize(vec3(off.x / r * ring + slow.x, 1.0, off.y / r * ring + slow.y));
      vec3 way = normalize(vAt - cameraPosition);
      vec3 back = reflect(way, n);
      // What it gives back: the walls it stands within, the bamboo over them, the sky over that, and
      // the maple's crown before them all.
      vec2 side = (sign(back.xz) * ${PLAN.HALF.toFixed(1)} - vAt.xz) / (back.xz + 1e-4 * sign(back.xz));
      float away = min(side.x, side.y);
      float high = vAt.y + back.y * away;
      vec3 over = mix(vec3(0.1, 0.105, 0.09), vec3(0.03, 0.035, 0.035), smoothstep(1.9, 2.05, high));
      over = mix(over, vec3(0.1, 0.17, 0.05), smoothstep(2.4, 2.6, high));
      over = mix(over, uSky, smoothstep(5.0, 9.0, high));
      float reach = (2.7 - vAt.y) / max(back.y, 0.02);
      vec2 up = vAt.xz + back.xz * reach;
      float crown = (1.0 - smoothstep(2.6, 3.4, length(up - vec2(${MX.toFixed(3)}, ${MZ.toFixed(3)})) + 0.4 * sin(up.x * 3.1 + 1.0) * sin(up.y * 2.7))) * step(reach, away);
      over = mix(over, mix(vec3(0.62, 0.07, 0.012), vec3(0.85, 0.3, 0.03), 0.5 + 0.5 * sin(up.x * 2.0 + up.y)), 0.9 * crown);
      float share = 0.03 + 0.97 * pow(1.0 - max(dot(-way, n), 0.0), 5.0);
      gl_FragColor = vec4((vec3(0.008, 0.012, 0.008) + over * share * 1.6) * uDay, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})
const createThread = () => new THREE.ShaderMaterial({
  uniforms: { uSeconds: SECONDS, uDay: G.uDay, uSky: SKY },
  transparent: true,
  vertexShader: /* glsl */ `
    varying float vDown;
    varying float vEdge;
    void main() {
      vec4 at = modelMatrix * vec4(position, 1.0);
      vDown = position.y;
      vEdge = abs(dot(normalize(cameraPosition - at.xyz), normalize(mat3(modelMatrix) * normal)));
      gl_Position = projectionMatrix * viewMatrix * at;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uSeconds;
    uniform float uDay;
    uniform vec3 uSky;
    varying float vDown;
    varying float vEdge;
    void main() {
      // Clear in the middle, bright along its edges, with beads running down it.
      float bead = smoothstep(0.55, 1.0, sin(vDown * 95.0 + uSeconds * 19.0) * sin(vDown * 37.0 + uSeconds * 11.0));
      gl_FragColor = vec4(uSky * (0.55 + 1.6 * bead) * uDay, 0.16 + 0.34 * (1.0 - vEdge) + 0.4 * bead);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})

export default function Garden({ lite }) {
  const { gl, scene } = useThree()

  useEffect(() => {
    const context = gl.getContext(), info = context.getExtension("WEBGL_debug_renderer_info")
    NOW.card = !DRAWN_ON_THE_PROCESSOR.test(String(context.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : context.RENDERER)))
    const plain = gl.render
    let timer, letGo
    const look = () => {
      let spark = null
      scene.traverse((thing) => {
        if (thing.material?.uniforms?.renderToViewQuat && !thing.material.uniforms.uGathered) spark = thing
      })
      // (Not in the middle of a sort: it would go on to read what has just been taken away.)
      if (spark && !spark.sorting) {
        dress(spark, lite)
        letGo = holdStill(gl, plain, spark, scene)
      } else timer = setTimeout(look, 30)
    }
    look()
    return () => {
      clearTimeout(timer)
      letGo?.()
    }
  }, [gl, scene, lite])

  const made = useMemo(() => {
    const leaves = leafGeometry(MAPLE_LEAF, undefined, new THREE.InstancedBufferGeometry())
    const many = Math.floor(FALLEN.length / 3)
    const [to, own, tint] = [new Float32Array(many * 4), new Float32Array(many * 4), new Float32Array(many * 3)]
    for (let k = 0; k < many; k++) {
      const share = (by) => (k * by) % 1
      to.set([FALLEN[k * 3] / 1000, FALLEN[k * 3 + 1] / 1000 + 0.012, FALLEN[k * 3 + 2] / 1000, 0.036 + 0.014 * share(0.732)], k * 4)
      own.set([share(0.618034), share(0.324718), share(0.8191), share(0.41421)], k * 4)
      tint.set(TINTS[k % TINTS.length], k * 3)
    }
    leaves.setAttribute("aTo", new THREE.InstancedBufferAttribute(to, 4))
    leaves.setAttribute("aOwn", new THREE.InstancedBufferAttribute(own, 4))
    leaves.setAttribute("aTint", new THREE.InstancedBufferAttribute(tint, 3))
    leaves.instanceCount = many
    // Seen by the sun alone: each faces it, turned its own way about.
    const shade = new THREE.InstancedMesh(leafGeometry(MAPLE_LEAF), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), HANGING.length / 4)
    const face = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...PLAN.SUN))
    const roll = new THREE.Quaternion()
    const matrix = new THREE.Matrix4()
    for (let k = 0; k < shade.count; k++) {
      const [x, y, z, size] = HANGING.slice(k * 4, k * 4 + 4).map((value) => value / 1000)
      roll.setFromAxisAngle(new THREE.Vector3(0, 1, 0), k * 2.4).premultiply(face)
      shade.setMatrixAt(k, matrix.compose(new THREE.Vector3(x, y, z), roll, new THREE.Vector3(size, size, size)))
    }
    shade.castShadow = true
    shade.frustumCulled = false
    return { leaves, shade, falling: createLeaves(), water: createWater(), thread: createThread() }
  }, [])
  useEffect(() => () => {
    made.shade.geometry.dispose()
    made.shade.material.dispose()
    for (const name of ["leaves", "falling", "water", "thread"]) made[name].dispose()
  }, [made])

  // Before the scene reads the hour (its own work is at -5): how much of the garden is there, and
  // how much of the day.
  useFrame((state, delta) => {
    const ride = getRide()
    // Come back from the page where it goes to points, it gathers again.
    if (NOW.page !== ride.journey.id) {
      if (NOW.page) NOW.come = NOW.shown
      NOW.page = ride.journey.id
    }
    if (ride.still) NOW.come = 1
    // It waits for the scan, but not for ever: with none, the day comes up on what is built.
    else if (getReady()) {
      NOW.waited += delta
      if (NOW.spark?.activeSplats || NOW.waited > 8) NOW.come = Math.min(1, Math.max(NOW.come + Math.min(delta, 0.05) / GATHER, ride.t * 1.6))
    }
    if (ride.light && NOW.come === 1 && NOW.scan && !NOW.scan.lodSplats) {
      NOW.scan.createLodSplats().catch(() => {})
      NOW.scan = null
    }
    const come = (NOW.shown = Math.min(NOW.come, ramp(ride.journey.gathered || [[0, 1]], ride.t)))
    // The garden first, in the dark; then the day comes up on it.
    G.uGathered.value = Math.min(1, come / 0.84)
    G.uDay.value = THREE.MathUtils.smoothstep(come, 0.66, 1)
    ride.journey.daylight = [[0, G.uDay.value]]
  }, -6)

  return (
    <>
      <primitive object={made.shade} />
      <mesh geometry={made.leaves} material={made.falling} frustumCulled={false} />
      <mesh material={made.water} position={[BX, BRIM - 0.03, BZ]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[HOLE + 0.012, 48]} />
      </mesh>
      <mesh material={made.thread} position={[DROP[0], BRIM + 0.105, DROP[1]]}>
        <cylinderGeometry args={[0.0042, 0.0024, 0.27, 10, 1, true]} />
      </mesh>
    </>
  )
}
