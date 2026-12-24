"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useLayoutEffect, useMemo } from "react"
import * as THREE from "three"
import { NET, SEA, TILE, WATER_GLSL, WAVE_GLSL, createNet, pourWater, waterUniforms } from "../reef/water"
import { SHAFTS } from "../world/darkroom"
import { buildAhead } from "../world/once"

// In place of the starter's sky: the water behind everything, without an end, and the surface seen
// from below. A wave overhead either bends the view out into the sky, steeply up, or gives back
// the deep like a mirror; which of the two is worked out for every pixel from the waves that also
// throw the net on the sand.
const VERTEX = /* glsl */ `
  varying vec3 vWay;
  void main() {
    vWay = position;
    vec4 clip = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
    gl_Position = clip.xyww;
  }
`
const FRAGMENT = /* glsl */ `
  varying vec3 vWay;
  ${WATER_GLSL}
  ${WAVE_GLSL}
  void main() {
    vec3 way = normalize(vWay);
    vec3 colour = reefFar(way);
    if (way.y > 0.03) {
      float far = (reefSea[5].w - cameraPosition.y) / way.y;
      vec2 at = (cameraPosition.xz + way.xz * far) / ${TILE.toFixed(2)};
      // Waves finer than a pixel would only shimmer: the surface calms with distance.
      vec2 lean = (waveLean(at) + 0.45 * waveLean(at * 2.0 + 0.37)) * 3.6 / (1.0 + far * 0.045);
      vec3 down = normalize(vec3(lean.x, -1.0, lean.y));
      float facing = max(dot(-way, down), 0.0);
      float bent = 1.0 - 1.7689 * (1.0 - facing * facing);
      vec3 through = normalize(1.33 * way + (1.33 * facing - sqrt(max(bent, 0.0))) * down);
      vec2 low = reefSea[5].xz * 1.33;
      vec3 sunAbove = normalize(vec3(low.x, sqrt(max(0.05, 1.0 - dot(low, low))), low.y));
      float glint = max(dot(through, sunAbove), 0.0);
      vec3 sky = reefSea[1].rgb * 2.2 + reefSea[6].rgb * (0.5 * pow(glint, 6.0) + 9.0 * pow(glint, 90.0));
      vec3 back = reefFar(normalize(reflect(way, down))) * 1.5 + reefSea[1].rgb * 0.18;
      colour = reefThrough(mix(back, sky, smoothstep(0.0, 0.22, bent)), way * far);
    }
    gl_FragColor = vec4(colour, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// The sun in the water is the engine's sun in the air (darkroom.js), broken into shafts by the net.
function breakShafts(material) {
  material.fragmentShader = material.fragmentShader
    .replace("float lit(vec3 at) {", /* glsl */ `
uniform vec4 reefSea[7];
uniform sampler2D reefNet;
float ray(vec3 at) {
  vec2 over = (at.xz + reefSea[5].xz / reefSea[5].y * (reefSea[5].w - at.y)) / ${(TILE * 1.6).toFixed(2)};
  float net = textureLod(reefNet, over, 3.6).r;
  float far = distance(at, uFrom);
  // None in the first metres: what is close is seen clear.
  return max(0.0, net - 0.72) * 2.6 * exp(-0.055 * far) * smoothstep(1.5, 7.0, far);
}
float lit(vec3 at) {`)
    .replace("return open * (", "return open * ray(at) * (")
    .replace("vec4(uSunColour *", "vec4(uSunColour * vec3(0.32, 0.86, 1.0) *")
  Object.assign(material.uniforms, { reefSea: SEA, reefNet: { value: NET.texture } })
  material.needsUpdate = true
}

export default function Sky({ look, sunDir }) {
  const scene = useThree((state) => state.scene)
  const net = useMemo(() => createNet(), [])
  useEffect(() => {
    const built = buildAhead(net.scene)
    return () => {
      built()
      net.dispose()
    }
  }, [net])
  const uniforms = useMemo(() => ({ ...waterUniforms, ...net.uniforms }), [net])

  // Before the first picture is compiled.
  useLayoutEffect(() => {
    scene.traverse(({ material }) => material?.fragmentShader === SHAFTS && breakShafts(material))
  }, [scene])

  useFrame(({ gl, clock }) => {
    pourWater(look.current, sunDir.current, clock.elapsedTime)
    net.draw(gl, clock.elapsedTime)
  })

  return (
    <mesh frustumCulled={false} renderOrder={1000}>
      <sphereGeometry args={[1, 32, 20]} />
      <shaderMaterial vertexShader={VERTEX} fragmentShader={FRAGMENT} uniforms={uniforms} side={THREE.BackSide} depthWrite={false} />
    </mesh>
  )
}
