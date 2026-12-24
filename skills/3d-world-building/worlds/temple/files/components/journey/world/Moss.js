"use client"

import { useFrame } from "@react-three/fiber"
import { useLayoutEffect, useState } from "react"
import * as THREE from "three"
import { seeded } from "./build"
import { MIRROR } from "./mirror"
import { inWorld } from "./style"
import { TERRAIN } from "./world"

// The nap of the moss round the visitor. The ground is drawn again in thin sheets, each a little
// higher than the last, and a sheet shows only where a sprig is as tall as that: so the bank is
// thousands of sprigs standing in cushions, for no more triangles than a dozen strips of ground.
// Beyond NEAR metres the sprigs are finer than a pixel, and the ground's own surface is enough.
const SHEETS = 11
const TALL = 0.036
const NEAR = 10

// One square of moss that repeats: sprigs (red), cushions (green), which way a cushion's side faces
// (blue, alpha).
function napTexture(size = 256) {
  const random = seeded(5)
  const [sprigs, cushions] = [new Float32Array(size * size), new Float32Array(size * size)]
  const drop = (into, count, wide, from, shape) => {
    for (let one = 0; one < count; one++) {
      const [cx, cy, r, high] = [random() * size, random() * size, wide * (0.6 + 0.8 * random()), from + (1 - from) * random()]
      for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const far = Math.hypot(x - cx, y - cy) / r
        const at = ((y + size) % size) * size + ((x + size) % size)
        if (far < 1) into[at] = Math.max(into[at], high * shape(far))
      }
    }
  }
  drop(sprigs, 9000, 2.6, 0.25, (far) => 1 - far * 0.85)
  drop(cushions, 300, 17, 0.35, (far) => Math.sqrt(1 - far * far))
  const data = new Uint8Array(size * size * 4)
  const at = (x, y) => cushions[((y + size) % size) * size + ((x + size) % size)]
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [dx, dy] = [at(x - 2, y) - at(x + 2, y), at(x, y - 2) - at(x, y + 2)]
    data.set([sprigs[y * size + x] * 255, at(x, y) * 255, 127.5 + Math.max(-1, Math.min(1, dx * 1.6)) * 127, 127.5 + Math.max(-1, Math.min(1, dy * 1.6)) * 127], (y * size + x) * 4)
  }
  const texture = new THREE.DataTexture(data, size, size)
  Object.assign(texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true })
  return texture
}

export default function Moss() {
  const [made, setMade] = useState(null)
  useLayoutEffect(() => {
    // The ground's own points, and of its triangles those with moss on them near where anyone walks,
    // row by row, so that the rows about the visitor are one run of the list.
    const { attributes, index } = TERRAIN.geometry
    const place = attributes.position
    const [corners, rows] = [[], []]
    for (let at = 0; at < index.count; at += 3) {
      const three = [0, 1, 2].map((corner) => index.getX(at + corner))
      const [x, z] = [place.getX(three[0]), place.getZ(three[0])]
      if (x < -34 || x > 12 || z < -62 || z > 14) continue
      if (three.every((point) => place.getY(point) < 0 || attributes.aGround.getX(point) > 0.85)) continue
      if (rows.at(-1)?.z !== z) rows.push({ z, from: corners.length })
      corners.push(...three)
    }
    const geometry = new THREE.BufferGeometry()
    for (const [name, attribute] of Object.entries(attributes)) geometry.setAttribute(name, attribute)
    geometry.setIndex(corners)
    const nap = napTexture()
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, alphaTest: 0.5, alphaToCoverage: true })
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uNap = { value: nap }
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vNap;\nvarying float vThick;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          // The tallest sheet first, so that what it hides is not worked out. The pattern is laid out
          // up the banks beside the path as well as across, or it would be drawn long on them.
          vNap = vec3(position.x + sign(position.x) * position.y * 1.6, position.z, 1.0 - float(gl_InstanceID) / ${SHEETS.toFixed(1)});
          vThick = (1.0 - smoothstep(${(NEAR * 0.6).toFixed(1)}, ${NEAR.toFixed(1)}, distance(cameraPosition.xz, position.xz))) * smoothstep(-0.03, 0.05, position.y) * (1.0 - smoothstep(0.2, 0.7, aGround.x));
          transformed += normal * vNap.z * vThick * ${TALL.toFixed(3)};`)
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D uNap;\nvarying vec3 vNap;\nvarying float vThick;")
        .replace("#include <alphatest_fragment>", `
          vec4 sprigs = texture2D(uNap, vNap.xy * 2.1);
          vec4 cushion = texture2D(uNap, vNap.xy * 0.46 + 0.37);
          float stands = mix(0.3, 1.0, cushion.g) * mix(0.42, 1.0, sprigs.r);
          diffuseColor.a = vThick < 0.03 ? 0.0 : 0.5 + stands - vNap.z;
          #include <alphatest_fragment>
          float up = vNap.z / stands;
          diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.24, 0.3, 0.26), vec3(1.7, 1.56, 1.05), up * up) * mix(0.72, 1.16, cushion.g), vThick);`)
        .replace("vec3 journeyAt = cameraPosition", `normal = normalize(normal + (viewMatrix * vec4(cushion.b - 0.5, 0.0, cushion.a - 0.5, 0.0)).xyz * 1.5 * vThick);
          vec3 journeyAt = cameraPosition`)
    }
    material.customProgramCacheKey = () => "temple-moss"
    const mesh = new THREE.InstancedMesh(geometry, inWorld(material, { ground: TERRAIN.ground }), SHEETS)
    for (let sheet = 0; sheet < SHEETS; sheet++) mesh.setMatrixAt(sheet, new THREE.Matrix4())
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    // The stones' mirror does without it.
    mesh.onBeforeRender = () => (mesh.count = MIRROR.drawing ? 0 : SHEETS)
    setMade({ mesh, rows, count: corners.length, way: new THREE.Vector3() })
    return () => (geometry.dispose(), mesh.material.dispose(), nap.dispose())
  }, [])

  useFrame(({ camera }) => {
    if (!made) return
    const { mesh, rows, count, way } = made
    const { z } = camera.position
    camera.getWorldDirection(way)
    const [from, to] = [z - (way.z < 0.5 ? NEAR : 1), z + (way.z > -0.5 ? NEAR : 1)]
    const start = rows.find((row) => row.z > from)?.from ?? count
    mesh.geometry.setDrawRange(start, (rows.find((row) => row.z > to)?.from ?? count) - start)
  })

  return made && <primitive object={made.mesh} />
}
