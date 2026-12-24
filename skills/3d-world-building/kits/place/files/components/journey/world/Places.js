"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useRef } from "react"
import * as THREE from "three"
import { asset } from "../asset"
import { DRAWN_ON_THE_PROCESSOR } from "../renderer"
import { getRide, holdAsset, stirScene } from "../store"
import { scanMatrix } from "./scans"

// A captured place: a gaussian-splat scan of a real room or garden, set down in the world and
// ridden on the same rails as anything built. The world file lists them as PLACES:
//
//   { splat: "/place/scan.spz", at: [x, y, z], turn, scale, up: "y", walk: [[x, y, z], [x, y, z]],
//     crop: [[x, y, z], [x, y, z]], cut: [[[x, y, z], [x, y, z]], ...] }
//
//   splat  the file, under public/: .spz (smallest), .ply, .splat, .ksplat or .sog
//   at     where the file's own origin goes, in world metres; turn, radians about the vertical;
//          scale, one number (a scan from a phone without depth has no true size: measure one
//          thing in it). scripts/place-check.cjs prints a line to start from.
//   up     which way is up in the file: "y" (SPZ), "-y" (a PLY straight from training), "z", "-z"
//   walk   the box the camera may move in, or a list of boxes (the street, the doorway, the
//          room). Outside them a scan shows its holes and the backs of its walls; the kit's
//          test holds every rail of every page inside one of them.
//   crop, cut  what was taken out of the scan, as place-check.cjs prints them (world metres,
//          where the scene puts the splats): the kit's test fails if the file in public/ has
//          a splat outside the crop or inside a cut, so a person or a neighbour's door cut out
//          cannot come back with a later export. Checked in SPZ (versions 1 to 3) and PLY.
//   lite   how many splats a weak machine draws at most (default 400,000)
//   splat is a path from the site's root, as in public/; a site served under a sub-path finds
//   it there too (asset.js).
//
// Drawn by Spark (@sparkjsdev/spark), which is loaded only when a place is listed. The file is
// waited for like any of the world's (holdAsset), so the first picture has it.
//
// What a scan is, beside what is built:
// - It keeps the light it was captured in. The theme's sun, sky and lamps do not reach it; a
//   palette changes the page and the built things only. Choose the theme's light to match the
//   capture, and build nothing that should cast a shadow on it (it receives none).
// - It is drawn after everything solid and blends over it, depth tested: a counter built in
//   front of a scanned wall hides the wall, and a scanned branch in front of a built thing
//   shows over it.
// - It takes the world's air (fog), worked out at each splat's middle, which three's own
//   shading cannot do for it: see withFog below.
// - The stage draws only when a picture is due. Spark sorts the splats by distance in a worker
//   whenever the view moves, and asks for one more picture when a sort lands (onDirty, here
//   stirScene): at rest nothing is sorted and the view stays still.
// - lite (and a machine found out to be slow while running, getRide().light) draws fewer:
//   a smaller budget of splats chosen by Spark's level of detail, and each one cut off nearer
//   its middle.
// - A machine with no graphics card (the browser draws on the processor: SwiftShader, llvmpipe,
//   WARP) draws at most SOFTWARE splats whatever `lite` says. A picture there costs time in
//   step with the splats drawn, and the ride only moves a tenth of a second a picture, so a
//   bigger budget leaves the visitor scrolling a ride that crawls to its stops. The garden
//   comes out softer, as a painting of itself, and keeps up.
// - ?splats=all in the page's address (shoot.cjs --query splats=all) lifts every budget, for a
//   still that shows the scan as a graphics card draws it, at whatever time that costs. For
//   pictures only: a visitor never has it. Take them with --reduced --wait 4000: at full count
//   a moving ride crawls to its stops.
// - Under reduced motion the page cuts from one held view to the next. Spark draws the splats
//   its last sort found in front of the camera, so the first picture of a new view would be
//   the sky until the sort for it lands, and on a slow machine the stage then draws again only
//   twice a second. So the kit holds the last picture until Spark has its level of detail and
//   its sort for the new view, and draws that (holdForCuts, below): the room is never absent.
//   While it holds, <html> carries data-journey-settling, for a check comparing pictures.
const SOFTWARE = 12000
function onTheProcessor(gl) {
  const context = gl.getContext()
  const info = context.getExtension("WEBGL_debug_renderer_info")
  return DRAWN_ON_THE_PROCESSOR.test(String(context.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : context.RENDERER)))
}
const ALL = typeof location !== "undefined" && new URLSearchParams(location.search).get("splats") === "all"
export default function Places({ world, lite }) {
  const places = world.PLACES || []
  const { gl } = useThree()
  const group = useRef()
  const spark = useRef(null)
  useEffect(() => {
    if (!places.length) return
    const holder = group.current
    const made = []
    let live = true
    const release = holdAsset()
    import("@sparkjsdev/spark")
      .then(({ SparkRenderer, SplatMesh }) => {
        if (!live) return
        const slow = !ALL && onTheProcessor(gl)
        const fewer = !ALL && (lite || slow)
        const budget = fewer ? Math.min(...places.map((place) => place.lite || 400000), slow ? SOFTWARE : Infinity) : undefined
        const renderer = new SparkRenderer({ renderer: gl, onDirty: stirScene, maxStdDev: fewer ? Math.sqrt(5) : Math.sqrt(8), lodSplatCount: budget })
        withFog(renderer.material)
        made.push({ dispose: holdForCuts(gl, renderer, () => live) })
        holder.add(renderer)
        made.push(renderer)
        spark.current = renderer
        return Promise.all(
          places.map((place) => {
            const mesh = new SplatMesh({ url: asset(place.splat), lod: true })
            scanMatrix(place).decompose(mesh.position, mesh.quaternion, mesh.scale)
            holder.add(mesh)
            made.push(mesh)
            return mesh.initialized.catch((error) => {
              console.warn(`place ${place.splat} was left out: ${error?.message || error}`)
              holder.remove(mesh)
            })
          })
        )
      })
      .catch((error) => console.warn(`the place kit could not start Spark: ${error?.message || error}`))
      .finally(release)
    return () => {
      live = false
      spark.current = null
      for (const thing of made) {
        holder.remove(thing)
        thing.dispose?.()
      }
    }
  }, [places, gl, lite])

  // A machine that shows it cannot keep up draws half the splats, and all of them again once it
  // can.
  useFrame(() => {
    const renderer = spark.current
    if (renderer) renderer.lodSplatScale = getRide().light && !ALL ? 0.5 : 1
  })
  return <group ref={group} />
}

// Under reduced motion (the ride still), a picture for the screen is drawn only once Spark has
// worked out the view it is for: its level of detail chosen and its splats sorted from where the
// camera now stands. Until then the last picture stays on the screen (a canvas not drawn to
// keeps what it shows), and Spark is driven here, since the scene it would update itself in is
// not drawn. At most two seconds, then it draws whatever it has. Pictures drawn into a target
// (shadows, Spark's own work) pass straight through. Gives back the renderer's own render.
function holdForCuts(gl, spark, live) {
  const render = gl.render
  const at = new THREE.Vector3()
  const facing = new THREE.Vector3()
  let settling = false
  // The level of detail whose splats were last gathered and sorted. A new level lands after the
  // gathering that asked for it, so a sort alone can still be of the old view's splats.
  let sortedLod = null
  const gather = spark.updateInternal
  spark.updateInternal = async function (options) {
    const lod = this.currentLod
    await gather.call(this, options)
    if (this.currentLod === lod && !this.sorting && !this.sortDirty) sortedLod = lod
  }
  const settled = (camera) => {
    camera.getWorldPosition(at)
    camera.getWorldDirection(facing)
    const lod = spark.currentLod
    return !spark.sorting && !spark.sortDirty && !spark.lodDirty && spark.lastLod === lod && sortedLod === lod && spark.sortedCenter.distanceTo(at) < 1e-3 && spark.sortedDir.dot(facing) > 0.9999 && (!lod || lod.pos.distanceTo(at) < 1e-3)
  }
  gl.render = function (scene, camera) {
    if (!getRide().still || this.getRenderTarget() !== null || settled(camera)) return render.call(this, scene, camera)
    if (settling) return
    settling = true
    // Said on the page while it lasts, for a check that compares pictures after a cut to wait on.
    const page = document.documentElement.dataset
    page.journeySettling = ""
    const begun = performance.now()
    ;(async () => {
      while (live() && !settled(camera) && performance.now() - begun < 2000) {
        await spark.update({ scene, camera })
        await new Promise((done) => setTimeout(done, 16))
      }
      if (live()) render.call(this, scene, camera)
    })().catch((error) => {
      console.warn(`the place kit could not settle a cut: ${error?.message || error}`)
    }).finally(() => {
      settling = false
      delete page.journeySettling
    })
  }
  return () => {
    gl.render = render
    spark.updateInternal = gather
  }
}

// Spark's splats are not shaded by three, so three's fog never reaches them. Its material is
// told it takes fog (three then fills in the fog's colour and thickness every picture, and
// defines USE_FOG / FOG_EXP2), and its fragment shader mixes each splat toward the fog by the
// depth of the splat's middle, as three's own fog does for every pixel, in linear light.
const FOG = /* glsl */ `
    #ifdef USE_FOG
    {
        float depth = (2.0 * near * far) / (far + near - vNdc.z * (far - near));
        #ifdef FOG_EXP2
        float fogged = 1.0 - exp(-fogDensity * fogDensity * depth * depth);
        #else
        float fogged = smoothstep(fogNear, fogFar, depth);
        #endif
        vec3 linear = srgbToLinear(rgba.rgb);
        rgba.rgb = sRGBTransferOETF(vec4(mix(linear, fogColor, fogged), 1.0)).rgb;
    }
    #endif
`
function withFog(material) {
  const shader = material.fragmentShader
  const anchors = ["uniform bool encodeLinear;", "    if (encodeLinear) {"]
  // A later Spark may write its shader differently: then the scan goes without fog, and says so.
  if (!anchors.every((anchor) => shader.includes(anchor))) return console.warn("the place kit could not give the scan the world's fog: Spark's shader has changed")
  Object.assign(material.uniforms, { fogColor: { value: new THREE.Color() }, fogDensity: { value: 0 }, fogNear: { value: 1 }, fogFar: { value: 1000 } })
  material.fog = true
  material.fragmentShader = shader
    .replace(anchors[0], `${anchors[0]}\nuniform vec3 fogColor;\nuniform float fogDensity;\nuniform float fogNear;\nuniform float fogFar;`)
    .replace(anchors[1], FOG + anchors[1])
}
