"use client"

import { useFrame } from "@react-three/fiber"
import { useLayoutEffect, useState } from "react"
import * as THREE from "three"
import { getRide } from "../store"
import { seeded } from "./build"
import { BOUGHS, GREENS, SPRAYS, TREES, drawFoliage, mistPicture } from "./foliage"
import { TALL, fallenLeaf } from "./garden"
import { SECONDS, createMaterial } from "./style"
import { whole } from "./surfaces"
import { BLADES, CEDARS, FAR, FERNS, MAPLE, MAPLES, MISTS } from "./world"

// The wood round the temple: the boughs that hang from the near cedars' trunks, the cedars further
// off, which are pictures of cedars standing in the mist, the mist, the maples' leaves, a few of
// those coming down, and the ferns. All of it is drawn as the page opens (foliage.js) and cut to its outline.
const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height })
const UP = new THREE.Vector3(0, 1, 0)
const mix = (a, b, u) => a + (b - a) * u

// One set of flat pictures, `across` of them side by side in the texture. `spots` is a list of
// { matrix, kind, tint }; `sway` metres its far edge moves in the air; `facing` turns each about its
// own foot to face the visitor; `low` things are lit as the ground they grow from is.
function cut(picture, across, spots, geometry, { material: Kind = THREE.MeshBasicMaterial, color = "#ffffff", facing = false, sway = 0, low = false }) {
  const map = new THREE.CanvasTexture(picture)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  const material = new Kind({ map, color, alphaTest: 0.42, alphaToCoverage: true, side: THREE.DoubleSide })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSeconds = SECONDS
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aKind;\nuniform float uSeconds;")
      .replace("#include <uv_vertex>", `#include <uv_vertex>\n  vMapUv.x = (vMapUv.x + aKind) / ${across.toFixed(1)};`)
      .replace("#include <project_vertex>", facing ? `
        vec3 foot = instanceMatrix[3].xyz;
        vec2 toward = normalize(cameraPosition.xz - foot.xz);
        vec4 mvPosition = viewMatrix * vec4(foot + vec3(toward.y, 0.0, -toward.x) * position.x * length(instanceMatrix[0].xyz) + vec3(0.0, position.y * length(instanceMatrix[1].xyz), 0.0), 1.0);
        gl_Position = projectionMatrix * mvPosition;` : `
        vec3 place = (instanceMatrix * vec4(transformed, 1.0)).xyz;
        place.y += position.x * ${sway.toFixed(4)} * sin(uSeconds * 0.7 + place.x * 0.6 + place.z * 0.9);
        vec4 mvPosition = viewMatrix * vec4(place, 1.0);
        gl_Position = projectionMatrix * mvPosition;`)
  }
  if (low) {
    const { onBeforeCompile } = material
    material.onBeforeCompile = (shader) => {
      onBeforeCompile(shader)
      shader.vertexShader = shader.vertexShader.replace("#include <defaultnormal_vertex>", "vec3 transformedNormal = normalMatrix * vec3(0.0, 1.0, 0.0);")
      shader.fragmentShader = shader.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("normal *= faceDirection;", ""))
    }
  }
  material.customProgramCacheKey = () => `temple-${across}-${facing}-${sway}-${low}`
  geometry.setAttribute("aKind", new THREE.InstancedBufferAttribute(new Float32Array(spots.map(({ kind }) => kind)), 1))
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length)
  const tone = new THREE.Color()
  spots.forEach(({ matrix, tint }, index) => (mesh.setMatrixAt(index, matrix), mesh.setColorAt(index, tone.setScalar(tint))))
  mesh.frustumCulled = false
  return mesh
}

// A sheet from `at` along `way`, `long` metres, turned `roll` about it from lying level.
const [across, face, sheet] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
function laid(at, way, long, tall, roll) {
  across.crossVectors(way, UP).normalize()
  face.crossVectors(across, way).normalize()
  sheet.copy(across).multiplyScalar(Math.cos(roll)).addScaledVector(face, Math.sin(roll))
  return new THREE.Matrix4().makeBasis(way.clone().multiplyScalar(long), sheet.clone().multiplyScalar(tall), new THREE.Vector3().crossVectors(way, sheet).normalize().multiplyScalar(long)).setPosition(at)
}

// Mist lying between the trunks and over the water, each bank a soft picture that faces the visitor,
// drifts a little, and is gone before anyone walks into it.
function banks() {
  const material = new THREE.MeshBasicMaterial({ map: mistPicture(), color: "#8fb4c2", transparent: true, depthWrite: false, fog: false })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSeconds = SECONDS
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uSeconds;\nvarying float vThick;")
      .replace("#include <project_vertex>", `
        vec3 foot = instanceMatrix[3].xyz;
        vec2 toward = cameraPosition.xz - foot.xz;
        vThick = instanceMatrix[2].z * smoothstep(5.0, 16.0, length(toward));
        toward = normalize(toward);
        foot.xz += vec2(toward.y, -toward.x) * (position.x * instanceMatrix[0].x + 1.6 * sin(uSeconds * 0.06 + foot.x));
        vec4 mvPosition = viewMatrix * vec4(foot + vec3(0.0, position.y * instanceMatrix[1].y, 0.0), 1.0);
        gl_Position = projectionMatrix * mvPosition;`)
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vThick;")
      .replace("#include <map_fragment>", "diffuseColor.a = texture2D(map, vMapUv).r * vThick;")
  }
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), material, MISTS.length)
  MISTS.forEach(([at, wide, tall, thick], index) => mesh.setMatrixAt(index, new THREE.Matrix4().makeScale(wide, tall, thick).setPosition(...at)))
  mesh.frustumCulled = false
  return mesh
}

export default function Wood() {
  const [made, setMade] = useState(null)
  useLayoutEffect(() => {
    const random = seeded(31)
    const between = (a, b) => a + (b - a) * random()
    const { boughs, trees, maples, green } = drawFoliage(canvas)
    const plane = (x, y, parts = 1) => new THREE.PlaneGeometry(1, 1, parts, 1).translate(x, y, 0)
    const way = new THREE.Vector3()

    // Each near cedar's boughs, the longest lowest, every one a pair of sheets through its stem.
    const hung = CEDARS.flatMap(({ at, scale }) => Array.from({ length: 32 }, (_, index) => {
      const u = (index + random() * 0.8) / 32
      const a = index * 2.39996 + at[0]
      const long = (4 * (1 - u) ** 0.8 + 1) * between(0.75, 1.15) * scale
      way.set(Math.cos(a), between(-0.34, 0.02) + u * 0.5, Math.sin(a)).normalize()
      const from = new THREE.Vector3(at[0] + way.x * 0.2, at[1] + (8.8 + (TALL - 9) * u ** 0.86) * scale, at[2] + way.z * 0.2)
      const roll = between(0.95, 1.25)
      return [roll, Math.PI - roll].map((turn) => ({ matrix: laid(from, way, long, long * 0.86, turn), kind: Math.floor(random() * BOUGHS), tint: between(0.7, 1.25) }))
    })).flat()
    const cedars = cut(boughs, BOUGHS, hung, plane(0.5, -0.2), { color: "#2f4f4c", sway: 0.05 })
    const wood = cut(trees, TREES, FAR.map(({ at, scale }, index) => ({ matrix: new THREE.Matrix4().makeScale(8.4 * scale * between(0.9, 1.15), 31 * scale, 1).setPosition(at[0], at[1] - 0.6, at[2]), kind: index % TREES, tint: between(0.75, 1.2) })), plane(0, 0.5), { color: "#36564f", facing: true })

    // The maples' leaves: sprays along every twig, lying in tiers, gold in some boughs and red in most.
    const [from, to, at, stand] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4()]
    const leafy = MAPLES.flatMap((spot, tree) => {
      stand.makeRotationY(spot.turn).scale(at.setScalar(spot.scale)).setPosition(...spot.at)
      return MAPLE.twigs.flatMap(([a, b], twig) => {
        from.copy(a).applyMatrix4(stand)
        to.copy(b).applyMatrix4(stand)
        const gold = Math.sin(Math.floor(twig / 11) * 2.7 + tree * 1.9)
        return [0.05, 0.62].map((u) => {
          at.lerpVectors(from, to, u)
          way.subVectors(to, from).normalize().add(across.set(between(-0.3, 0.3), between(-0.32, 0.06), between(-0.3, 0.3))).normalize()
          const size = spot.scale ** 0.7
          return { matrix: laid(at, way, between(0.8, 1.1) * size, between(0.8, 1.05) * size, between(-0.75, 0.75)), kind: gold > 0.72 ? 2 : random() < 0.42 ? 1 : 0, tint: between(0.8, 1.15) }
        })
      })
    })
    const leaves = cut(maples, SPRAYS, leafy, plane(0.5, 0), { material: THREE.MeshLambertMaterial, sway: 0.03 })

    // The undergrowth: a fern's fronds rise and arch over all round it, and sword leaves stand up.
    const arched = plane(0.5, 0, 6)
    const bend = arched.attributes.position
    for (let index = 0; index < bend.count; index++) bend.setZ(index, 0.62 * bend.getX(index) ** 2)
    arched.computeVertexNormals()
    const fronds = FERNS.flatMap(({ at: foot, turn, scale }) => Array.from({ length: 14 }, (_, index) => {
      const a = turn + index * 2.4 + between(-0.2, 0.2)
      way.set(Math.cos(a), mix(0.5, 1.9, index / 14), Math.sin(a)).normalize()
      return { matrix: laid(from.fromArray(foot), way, between(0.55, 0.8) * scale, between(0.26, 0.34) * scale, between(-0.3, 0.3)), kind: index % 2, tint: between(1.1, 1.7) }
    }))
    const ferns = cut(green, GREENS, fronds, arched, { material: THREE.MeshLambertMaterial, sway: 0.02, low: true })
    const blades = cut(green, GREENS, BLADES.flatMap(({ at: foot, turn, scale }) => [0, 1.1, 2.1].map((by) => ({ matrix: new THREE.Matrix4().makeRotationY(turn + by).scale(at.set(0.8, 0.95, 1).multiplyScalar(scale)).setPosition(...foot), kind: 2, tint: between(0.8, 1.15) }))), plane(0, 0.5), { material: THREE.MeshLambertMaterial, low: true })

    // Leaves coming down, each in its own time.
    const falling = Array.from({ length: 26 }, (_, index) => {
      const { at: foot } = MAPLES[index % MAPLES.length]
      return { x: foot[0] + between(-3.6, 4.2), z: foot[2] + between(-3.6, 3.6), from: between(3.4, 5.4), long: between(11, 19), start: random() * 19, turn: between(-1, 1), wide: between(0.4, 1.1), scale: between(0.8, 1.25) }
    })
    const loose = new THREE.InstancedMesh(whole(fallenLeaf()), createMaterial("matte", { side: THREE.DoubleSide }), falling.length)
    falling.forEach((_, index) => loose.setColorAt(index, new THREE.Color(["#96160e", "#a02c0e", "#9a7210"][index % 3])))
    loose.frustumCulled = false
    const sets = [cedars, wood, leaves, ferns, blades, banks(), loose]
    setMade({ sets, loose, falling, matrix: new THREE.Matrix4(), turn: new THREE.Quaternion(), euler: new THREE.Euler(), at: new THREE.Vector3(), scale: new THREE.Vector3() })
    return () => sets.forEach((mesh) => (mesh.geometry.dispose(), mesh.material.map?.dispose(), mesh.material.dispose()))
  }, [])

  useFrame(({ clock }) => {
    if (!made) return
    const time = getRide().still ? 0 : clock.elapsedTime
    made.falling.forEach(({ x, z, from, long, start, turn, wide, scale }, index) => {
      const u = ((time + start) / long) % 1
      const swing = time * 0.9 + start * 3
      made.at.set(x + Math.sin(swing) * wide, 0.02 + from * (1 - u), z + Math.cos(swing * 0.8) * wide * 0.7)
      made.turn.setFromEuler(made.euler.set(Math.sin(swing + 0.8) * 0.9, turn * time * 0.8 + start, Math.cos(swing * 1.1) * 0.8))
      // It opens as it leaves the bough and is gone as it lands.
      const size = scale * Math.min(1, u * 14, (1 - u) * 14)
      made.loose.setMatrixAt(index, made.matrix.compose(made.at, made.turn, made.scale.setScalar(size)))
    })
    made.loose.instanceMatrix.needsUpdate = true
  })

  return made && made.sets.map((mesh, index) => <primitive key={index} object={mesh} />)
}
