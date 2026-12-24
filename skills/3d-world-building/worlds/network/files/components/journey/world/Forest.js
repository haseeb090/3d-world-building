"use client"

import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { ramp } from "../journeys/rig"
import { getRide } from "../store"
import { knit, lampsOf, spine } from "./fibre"
import { BLUR_SHARE, lensAt, lensOn, read } from "./focus"
import { HUB, ROUTE, grow, inHub } from "./grove"
import { DRUM_FRAGMENT, DRUM_VERTEX, LAMP_FRAGMENT, LAMP_VERTEX, SKY_FRAGMENT, SKY_VERTEX, STRAND_FRAGMENT, STRAND_VERTEX } from "./rods"
import { SECONDS } from "./style"
import { CUT, DRUM } from "./world"

// The forest: its strands, the lamps at their ends, the haze they stand in, and the message that
// runs through them. A journey says where the message is (`message`: [[moment, share of the way to
// the hub]], past 1 in the boughs beyond it), and it eases after that in its own time; and where
// the pool of light in the haze lies (`pool`: [[moment, [x, y, z]]]), as a photographer would move it.
const STEP = 0.1

function createForest(lite) {
  const { bundles, hub } = grow(lite)
  const uniforms = {
    uSeconds: SECONDS,
    uPixel: { value: 0.001 },
    uLens: { value: new THREE.Vector2(5, 0) },
    uAhead: { value: new THREE.Vector3(0, 0, -1) },
    uPool: { value: new THREE.Vector3(0, 0, -1) },
    uRun: { value: 0 },
    uHub: { value: hub },
    uHead: { value: new THREE.Vector4() },
    uHeart: { value: new THREE.Vector4(...HUB.at, 0) },
  }
  // The drum's glass is worked out in the hub's own space, where it stands upright.
  const turned = new THREE.Euler(...HUB.turn, "YXZ")
  uniforms.uTurned = { value: new THREE.Matrix4().makeRotationFromEuler(turned).invert() }
  uniforms.uCut = { value: new THREE.Vector2(...CUT) }
  const material = (vertexShader, fragmentShader, more) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...more })
  return {
    hub,
    uniforms,
    route: spine(ROUTE, STEP).at,
    strands: knit(bundles),
    lamps: lampsOf(bundles),
    sky: new THREE.SphereGeometry(1, 32, 20),
    drum: new THREE.LatheGeometry(DRUM.flat().map(([r, y]) => new THREE.Vector2(r + 0.001, y)), 64),
    turned,
    under: inHub(-0.1, HUB.under - 0.5, 0.5),
    // Counted as see-through, though they are not: three.js draws all that is solid a second time
    // for the drum's glass to bend, and the strands are nearly all there is to draw. (The lighter
    // picture's glass bends nothing, and is drawn over what is solid.)
    rods: material(STRAND_VERTEX, STRAND_FRAGMENT, { side: THREE.DoubleSide, transparent: !lite, blending: THREE.NoBlending }),
    globes: material(LAMP_VERTEX, LAMP_FRAGMENT, { side: THREE.DoubleSide, alphaToCoverage: true, transparent: !lite, blending: THREE.NoBlending }),
    shine: material(DRUM_VERTEX, DRUM_FRAGMENT, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    air: material(SKY_VERTEX, SKY_FRAGMENT, { side: THREE.BackSide, depthWrite: false }),
  }
}

export default function Forest({ lite }) {
  const made = useMemo(() => createForest(lite), [lite])
  const lamp = useRef()
  const below = useRef()
  const run = useRef(null)
  useEffect(() => () => {
    for (const thing of Object.values(made)) thing?.dispose?.()
  }, [made])

  useFrame(({ camera, size, viewport }, delta) => {
    const { journey, t, still, light } = getRide()
    const { uniforms: u, hub, route } = made
    const wanted = ramp(journey?.message || [[0, 0]], t) * hub
    // The page may be scrolled faster than light should run: it catches up over a moment.
    if (run.current === null || still || Math.abs(wanted - run.current) > 9) run.current = wanted
    run.current += (wanted - run.current) * (1 - Math.exp(-Math.min(delta, 0.1) * 4))
    const here = run.current
    u.uRun.value = here
    u.uPixel.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / (size.height * viewport.dpr)
    camera.getWorldDirection(u.uAhead.value)
    const { focus, blur } = lensAt(journey?.lens, t, (point) => u.uAhead.value.dot(new THREE.Vector3(...point).sub(camera.position)))
    u.uLens.value.set(focus, lensOn(blur, { lite, light, still }) ? blur * BLUR_SHARE * size.height * viewport.dpr : 0)
    const pool = read(journey?.pool || [[0, [5, 5, -46]]], t, (a, b, k) => a.map((value, axis) => value + (b[axis] - value) * k))
    u.uPool.value.fromArray(pool).sub(camera.position).normalize()
    const at = Math.min(route.length - 1, Math.max(0, (here - 0.4) / STEP))
    const point = route[Math.floor(at)].clone().lerp(route[Math.min(route.length - 1, Math.floor(at) + 1)], at % 1)
    const lit = THREE.MathUtils.smoothstep(here, hub - 0.1, hub + 0.7)
    u.uHead.value.set(point.x, point.y, point.z, 1 - lit)
    u.uHeart.value.w = lit
    lamp.current.position.copy(point).lerp(new THREE.Vector3(...HUB.at), lit)
    lamp.current.intensity = 2 + lit * 0.9
    below.current.intensity = lit * 1.6
  })

  return (
    <>
      <mesh geometry={made.strands} material={made.rods} frustumCulled={false} />
      <mesh geometry={made.lamps} material={made.globes} frustumCulled={false} />
      <mesh geometry={made.sky} material={made.air} frustumCulled={false} renderOrder={1001} />
      <mesh geometry={made.drum} material={made.shine} position={HUB.at} rotation={made.turned} renderOrder={5} />
      <pointLight ref={lamp} color="#ffe2a0" distance={9} decay={2} />
      {/* What the lit strands give back to the plate they go into. */}
      <pointLight ref={below} position={made.under} color="#ffe2a0" distance={4} decay={2} />
    </>
  )
}
