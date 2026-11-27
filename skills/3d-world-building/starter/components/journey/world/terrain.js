// Ground that is not flat: hills, valleys, a river bed, a garden's mounds, a beach. A terrain is
// a height for every point and a colour for every point, both written as plain functions by the
// world file, laid out as one mesh. `heightAt` is the same function, so the camera's rail and
// everything set down on the ground can ask how high the ground is where they stand.
import * as THREE from "three"

// Smooth noise in two dimensions from a seed, between 0 and 1: the same hills on every load.
export function createNoise(seed = 1) {
  const hash = (x, z) => {
    let value = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(seed, 1274126177)
    value = Math.imul(value ^ (value >>> 13), 1274126177)
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296
  }
  const ease = (value) => value * value * (3 - 2 * value)
  const noise = (x, z) => {
    const x0 = Math.floor(x)
    const z0 = Math.floor(z)
    const u = ease(x - x0)
    const v = ease(z - z0)
    const near = hash(x0, z0) + (hash(x0 + 1, z0) - hash(x0, z0)) * u
    const far = hash(x0, z0 + 1) + (hash(x0 + 1, z0 + 1) - hash(x0, z0 + 1)) * u
    return near + (far - near) * v
  }
  // Several sizes of it laid over one another: `octaves` 1 is rolling, 5 is craggy.
  noise.layered = (x, z, octaves = 4) => {
    let sum = 0
    let weight = 0
    for (let octave = 0, scale = 1, share = 1; octave < octaves; octave++, scale *= 2.03, share *= 0.5) {
      sum += noise(x * scale + octave * 17.1, z * scale - octave * 9.7) * share
      weight += share
    }
    return sum / weight
  }
  return noise
}

export const smoothstep = (edge0, edge1, value) => {
  const u = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return u * u * (3 - 2 * u)
}

// `height(x, z)` in metres. `paint(x, z, y, steep)` gives "#rrggbb": `steep` is 0 on the level
// and about 1 on a 45 degree slope, so rock can show where the ground is too steep for grass.
// `centre` and `size` are in metres; `cell` is how far apart the mesh's points are.
export function createTerrain({ centre = [0, 0], size = [400, 400], cell = 5, height, paint }) {
  const across = Math.max(2, Math.round(size[0] / cell))
  const along = Math.max(2, Math.round(size[1] / cell))
  const geometry = new THREE.PlaneGeometry(size[0], size[1], across, along).rotateX(-Math.PI / 2).translate(centre[0], 0, centre[1])
  const points = geometry.attributes.position
  const colours = new Float32Array(points.count * 3)
  const colour = new THREE.Color()
  for (let index = 0; index < points.count; index++) {
    const x = points.getX(index)
    const z = points.getZ(index)
    const y = height(x, z)
    points.setY(index, y)
    const steep = Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2
    colour.set(paint(x, z, y, steep))
    colours.set([colour.r, colour.g, colour.b], index * 3)
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3))
  geometry.deleteAttribute("uv")
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return { geometry, heightAt: height }
}
