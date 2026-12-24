// What stands far off: a low basalt headland running out into the sea, an island beyond it, one
// lit buoy at the mouth of the bay, a little mist lying on the water, and long thin cloud low in
// the last of the light.
import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { noise } from "./basalt.js"
import { seeded } from "./build.js"
import { SKY_GLSL } from "./glow.js"

// A run of coast. `line` is its waterline as [x, z] points, the land on the left hand of one who walks
// along it, `high` how high it stands (0 to 1 of the way: metres), `deep` how far back the land goes.
function coast(line, high, deep, { across = 260, seed = 0 } = {}) {
  const path = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z)))
  // From the sea up: how far back, and how much of the height is climbed by there.
  const RISE = [[0, -0.05], [0.01, 0.22], [0.02, 0.5], [0.03, 0.74], [0.05, 0.84], [0.12, 0.93], [0.26, 1.02], [0.48, 1.06], [0.75, 0.9], [1, 0.3]]
  const places = []
  const told = []
  const corners = []
  const [at, way] = [new THREE.Vector3(), new THREE.Vector3()]
  for (let i = 0; i <= across; i++) {
    const share = i / across
    path.getPointAt(share, at)
    path.getTangentAt(share, way)
    const [bx, bz] = [way.z, -way.x] // inland
    const top = Math.max(0, high(share)) * (1 + 0.16 * noise(share * 14, seed, 2) + 0.07 * noise(share * 46, seed, 5) + 0.05 * noise(share * across * 0.6, seed, 7))
    // The cliff is of columns too: it stands in ribs, and has fallen in places.
    const rib = 1.6 * noise(share * across * 0.55, seed, 9) + 7 * noise(share * 23, seed, 12)
    RISE.forEach(([back, up], row) => {
      const face = row < 4 ? rib * (1 - row * 0.12) : rib * 0.4 + 5 * noise(share * 30, row * 1.7, seed + 20)
      const far = back * deep + face
      const y = top * up * (row > 0 && row < 5 ? 1 + 0.14 * noise(share * across * 0.3, row * 2.1, seed + 30) : 1) + (row > 4 ? 1.4 * noise(share * 60, row, seed + 40) : 0)
      places.push(at.x + bx * far, row ? y : -1, at.z + bz * far)
      told.push(-0.02, 0.9, seed / 7)
      if (i < across && row < RISE.length - 1) {
        const here = i * RISE.length + row
        corners.push(here, here + RISE.length, here + 1, here + 1, here + RISE.length, here + RISE.length + 1)
      }
    })
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(places, 3))
  geometry.setAttribute("aStone", new THREE.Float32BufferAttribute(told, 3))
  geometry.setIndex(corners)
  geometry.computeVertexNormals()
  return geometry
}

// Smooth noise that repeats, as a picture: what the cloud and the mist are drawn from.
function drift() {
  const [w, h] = [512, 256]
  const dots = new Uint8Array(w * h)
  // Laid round two circles, so that both its edges meet.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let [sum, much] = [0, 0.5]
      for (let k = 0; k < 5; k++) {
        const [wide, high] = [5 << k, 5 << k]
        const [px, py] = [(x / w) * wide, (y / h) * high]
        const [i, j] = [Math.floor(px), Math.floor(py)]
        const [u, v] = [px - i, py - j].map((f) => f * f * (3 - 2 * f))
        const at = (a, b) => noise((i + a) % wide, (j + b) % high, k * 17)
        sum += much * ((at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v)
        much *= 0.5
      }
      dots[y * w + x] = Math.min(255, Math.max(0, (0.5 + sum * 0.72) * 255))
    }
  }
  const texture = new THREE.DataTexture(dots, w, h, THREE.RedFormat)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.anisotropy = 8
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

// Long low cloud in bars that break up toward their ends: how thick it is, seen that way.
const CLOUD = /* glsl */ `
  uniform sampler2D uDrift;
  uniform float uSeconds;
  float cloudAt(vec3 way) {
    vec2 u = vec2(atan(way.x, -way.z) * 0.477465 + uSeconds * 0.00012, way.y * 3.3);
    u.y += (textureLod(uDrift, u * vec2(2.0, 0.6) + 0.3, 0.0).r - 0.5) * 0.09;
    float thick = textureLod(uDrift, u + vec2(0.22, 0.05), 0.0).r * 0.6 + textureLod(uDrift, u * vec2(3.0, 2.7) + vec2(0.17, 0.4), 0.0).r * 0.27 + textureLod(uDrift, u * vec2(9.0, 6.1) + 0.7, 0.0).r * 0.13;
    float here = smoothstep(0.02, 0.075, way.y) * (1.0 - smoothstep(0.1, 0.33, way.y));
    return smoothstep(0.5, 0.66, thick - 0.1 * (1.0 - here)) * here;
  }
`
const HAZE = /* glsl */ `
  varying vec3 vWay;
  varying vec3 vAt;
  ${CLOUD}
  ${SKY_GLSL}
`
// The dome of the sky, drawn over the engine's own: its light (glow.js), and long flat cloud, seen
// along its length near the horizon, dark against the light and lit where it is thin.
const DOME = /* glsl */ `
  ${HAZE}
  uniform vec3 uFog;
  uniform float uMoon;
  // The seas on the moon's face: where each lies on it, and how wide it is.
  const vec3 SEAS[8] = vec3[8](vec3(-0.24, 0.5, 0.075), vec3(0.24, 0.45, 0.028), vec3(0.46, 0.16, 0.045), vec3(0.8, 0.28, 0.01), vec3(0.72, -0.12, 0.03), vec3(-0.74, 0.26, 0.09), vec3(-0.27, -0.34, 0.035), vec3(-0.56, -0.4, 0.012));
  void main() {
    vec3 way = normalize(vWay);
    vec3 sky = skySeen(way, 0.0);
    // The moon, some days past full: grey seas on it, and its dark side toward the night.
    vec3 aside = normalize(cross(vec3(0.0, 1.0, 0.0), uBayMoon));
    vec2 q = vec2(dot(way, aside), dot(way, cross(uBayMoon, aside))) / 0.0105;
    float r = length(q), fine = max(fwidth(r), 0.0001);
    vec3 ball = vec3(q, sqrt(max(0.0, 1.0 - r * r)));
    vec2 on = q + 0.075 * sin(q.yx * vec2(6.3, 7.1) + vec2(0.4, 1.9)) + 0.04 * sin(vec2(q.y * 14.0 + q.x * 5.0, q.x * 15.0 - q.y * 6.0));
    float seas = 0.0;
    if (r < 1.1) for (int k = 0; k < 8; k++) seas += exp(-dot(on - SEAS[k].xy, on - SEAS[k].xy) / SEAS[k].z);
    float moonlit = (1.0 - smoothstep(1.0 - fine, 1.0 + fine, r)) * step(0.0, dot(way, uBayMoon)) * uMoon;
    float day = mix(0.03, 1.0, smoothstep(0.0, 0.55, dot(ball, vec3(-0.52, 0.12, 0.845))));
    vec3 moon = vec3(0.86, 0.93, 0.97) * (1.0 - 0.55 * smoothstep(0.12, 1.15, seas)) * day;
    float low = smoothstep(0.0, 0.03, way.y) * (0.5 + 0.5 * smoothstep(0.02, 0.1, way.y));
    sky += moon * 1.35 * moonlit * low;
    float near = acos(clamp(dot(way, uBayMoon), -1.0, 1.0));
    sky += vec3(0.5, 0.68, 0.8) * 0.1 * exp(-near / 0.022) * low * step(0.0, uBayMoon.y);
    // The cloud is dark against what light there is, lit along its underside by the last of the sun
    // and at its thin edges by the moon.
    float cover = cloudAt(way);
    float under = clamp(cover - cloudAt(normalize(way - vec3(0.0, 0.011, 0.0))), 0.0, 1.0);
    float toward = pow(max(0.0, 0.5 + 0.5 * dot(normalize(way.xz), normalize(uBaySun.xz))), 7.0);
    vec3 cloud = mix(uBayTop, uBayHorizon, 0.36) * 0.8 + uBayGlow * (0.03 + 0.42 * under) * toward * exp(-way.y * 7.0);
    cloud += vec3(0.5, 0.68, 0.8) * 0.35 * exp(-near / 0.07) * (1.0 - cover) * low * step(0.0, uBayMoon.y);
    sky = mix(sky, cloud, cover * 0.94);
    gl_FragColor = vec4(mix(sky, uFog, (1.0 - smoothstep(-0.1, 0.0, way.y))), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
// Mist: low banks of it, with an uneven top.
const MIST = /* glsl */ `
  ${HAZE}
  uniform float uFoot;
  uniform float uTall;
  void main() {
    float up = (vAt.y - uFoot) / uTall;
    float round = atan(vAt.x, -vAt.z);
    float broad = texture2D(uDrift, vec2(round * 1.3 + uSeconds * 0.0006, up * 0.05 + 0.2)).r;
    float fine = texture2D(uDrift, vec2(round * 5.0 - uSeconds * 0.001, up * 0.35)).r;
    float top = 0.14 + 0.62 * smoothstep(0.35, 0.72, broad); // (well under the top of the sheet it is drawn on)
    float cover = smoothstep(0.0, 0.05, up) * (1.0 - smoothstep(top * 0.1, top, up + (fine - 0.5) * 0.3)) * smoothstep(0.3, 0.62, broad);
    gl_FragColor = vec4(skySeen(normalize(vec3(vWay.x, 0.0, vWay.z)), 0.25) * 0.9 + uBayGlow * 0.03, cover * 0.6);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
// Stars: points that stay as they are, a few of them larger.
function stars(glow, shared) {
  const random = seeded(8)
  const [places, sizes] = [[], []]
  while (sizes.length < 900) {
    const [x, y, z] = [random() * 2 - 1, random(), random() * 2 - 1]
    const far = Math.hypot(x, y, z)
    if (far > 1 || far < 0.2 || y / far < 0.04) continue
    places.push((x / far) * 6800, (y / far) * 6800, (z / far) * 6800)
    sizes.push(0.5 + 2.2 * random() ** 5) // (many faint, a few bright)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(places, 3))
  geometry.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1))
  return new THREE.Points(geometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, uBayStars: glow.uniforms.uBayStars, uDots: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aSize;
      uniform float uDots;
      varying float vBright;
      ${CLOUD}
      void main() {
        vec3 way = position / 6800.0;
        vBright = aSize * smoothstep(0.045, 0.16, way.y) * (1.0 - cloudAt(way)) * step(0.001, uDots);
        gl_PointSize = (aSize + 1.0) * uDots;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uBayStars;
      varying float vBright;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vec3(0.72, 0.84, 1.0) * vBright * 0.8 * uBayStars * (1.0 - smoothstep(0.1, 0.5, r)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
}
function weather(tide, glow, fog) {
  const group = new THREE.Group()
  const uDrift = { value: drift() }
  const { uBayTop, uBayHorizon, uBayGlow, uBaySun, uBayMoon } = glow.uniforms
  const shared = { uDrift, uSeconds: tide.uSeconds, uBayTop, uBayHorizon, uBayGlow, uBaySun, uBayMoon }
  const place = (far) => /* glsl */ `
    varying vec3 vWay;
    varying vec3 vAt;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.0);
      ${far ? "world.xyz += cameraPosition;" : ""}
      vAt = world.xyz;
      vWay = world.xyz - cameraPosition;
      gl_Position = projectionMatrix * viewMatrix * world;
      ${far ? "gl_Position = gl_Position.xyww;" : ""}
    }
  `
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({ vertexShader: place(true), fragmentShader: DOME, depthWrite: false, side: THREE.BackSide, uniforms: { ...shared, uFog: fog, uMoon: { value: 1 } } }))
  dome.renderOrder = 1001
  // (The water has its own way of giving back the moon, wide and broken: water.js.)
  dome.onBeforeRender = (gl, scene, camera) => (dome.material.uniforms.uMoon.value = camera.name === "under" ? 0 : 1)
  // Banks of mist, one behind the other.
  const banks = [[420, 17], [230, 8], [120, 3.2]].map(([far, tall]) => new THREE.Mesh(
    new THREE.CylinderGeometry(far, far, tall, 96, 1, true).translate(0, tall / 2, 0),
    new THREE.ShaderMaterial({ vertexShader: place(false), fragmentShader: MIST, transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { ...shared, uFoot: tide.uLevel, uTall: { value: tall } } }),
  ))
  const night = stars(glow, shared)
  // (Not in the water: a star is too small to be seen in a sea that moves.)
  night.onBeforeRender = (gl, scene, camera) => (night.material.uniforms.uDots.value = camera.name === "under" ? 0 : gl.getPixelRatio())
  for (const mesh of [dome, night, ...banks]) mesh.frustumCulled = false
  for (const mesh of [night, ...banks]) mesh.renderOrder = -2 // behind everything else that is clear
  group.add(dome, night, ...banks)
  return { group, dispose: () => uDrift.value.dispose() }
}

// Where the buoy lies at the mouth of the bay, and its lamp over the water there.
const BUOY = [9, 0, -98]
export const LAMP = [BUOY[0], 3.5, BUOY[2]]

export function createShore(tide, glow, land) {
  const group = new THREE.Group()
  const sky = weather(tide, glow, tide.uFog)
  group.add(sky.group)
  // It goes down to the sea in cliffs, as old lava does, and the sea has cut its last piece off.
  const cliff = THREE.MathUtils.smoothstep
  const head = (share, out = 1 - share) => cliff(out, 0, 0.04) + 7 * (cliff(out, 0.012, 0.03) - cliff(out, 0.05, 0.062)) + 11 * cliff(out, 0.085, 0.1) + 8 * cliff(out, 0.2, 0.225) + 9 * cliff(out, 0.4, 0.8)
  const isle = (share) => 46 * Math.sin(share * Math.PI) ** 0.8 * (0.75 + 0.25 * Math.sin(share * 7))
  group.add(
    new THREE.Mesh(coast([[-450, -180], [-275, -260], [-165, -310], [-86, -328], [-24, -338]], head, 150), land),
    new THREE.Mesh(coast([[760, -1500], [980, -1480], [1240, -1430], [1500, -1330]], isle, 260, { across: 160, seed: 3 }), land),
  )

  // The buoy: a steel float with a cage on it, and a lamp on that. Its own lamp is all that lights
  // it, so what each part gets of it is worked out here and painted on.
  const buoy = new THREE.Group()
  const lampAt = new THREE.Vector3(0, 3.75, 0)
  const amber = new THREE.Color("#ff9d2e")
  const parts = []
  const add = (geometry, x, y, z, turn) => {
    if (turn) geometry.applyQuaternion(turn)
    parts.push(geometry.translate(x, y, z).toNonIndexed())
  }
  add(new THREE.LatheGeometry([[0.01, -0.5], [1.02, -0.5], [1.16, -0.2], [1.16, 0.36], [1.04, 0.52], [0.34, 0.62], [0.01, 0.62]].map(([r, y]) => new THREE.Vector2(r, y)), 28), 0, 0, 0)
  const up = new THREE.Vector3(0, 1, 0)
  const bar = (from, to, radius) => {
    const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)]
    const middle = a.clone().add(b).multiplyScalar(0.5)
    add(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 7), middle.x, middle.y, middle.z, new THREE.Quaternion().setFromUnitVectors(up, b.sub(a).normalize()))
  }
  const corner = (k, r) => [Math.cos(k * 1.5708 + 0.5) * r, Math.sin(k * 1.5708 + 0.5) * r]
  for (let k = 0; k < 4; k++) {
    const [low, top, next] = [corner(k, 0.78), corner(k, 0.34), corner(k + 1, 0.56)]
    const middle = corner(k, 0.56)
    bar([low[0], 0.5, low[1]], [top[0], 3.2, top[1]], 0.045)
    bar([middle[0], 1.85, middle[1]], [next[0], 1.85, next[1]], 0.03)
    bar([low[0], 0.55, low[1]], [next[0], 1.85, next[1]], 0.02)
  }
  add(new THREE.CylinderGeometry(0.42, 0.38, 0.09, 18), 0, 3.24, 0)
  add(new THREE.CylinderGeometry(0.17, 0.2, 0.3, 14), 0, 3.42, 0)
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 14), 0, 4.02, 0)
  // Two boards that throw back a ship's radar.
  add(new THREE.BoxGeometry(0.62, 0.66, 0.02), 0, 2.55, 0, new THREE.Quaternion().setFromAxisAngle(up, 0.5))
  add(new THREE.BoxGeometry(0.02, 0.66, 0.62), 0, 2.55, 0, new THREE.Quaternion().setFromAxisAngle(up, 0.5))
  for (const part of parts) {
    const { position, normal } = part.attributes
    const paint = new Float32Array(position.count * 3)
    const [at, facing] = [new THREE.Vector3(), new THREE.Vector3()]
    for (let index = 0; index < position.count; index++) {
      at.fromBufferAttribute(position, index)
      facing.fromBufferAttribute(normal, index)
      const to = lampAt.clone().sub(at)
      const far = to.length()
      const lit = (Math.max(0, facing.dot(to.normalize())) * 0.9 + 0.1) * (0.55 / (0.25 + far * far))
      paint.set([0.006 + amber.r * lit, 0.009 + amber.g * lit, 0.013 + amber.b * lit], index * 3)
    }
    part.setAttribute("color", new THREE.BufferAttribute(paint, 3))
    part.deleteAttribute("uv")
  }
  buoy.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true })))
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12).scale(1, 1.25, 1), new THREE.MeshBasicMaterial({ color: amber.clone().multiplyScalar(14) }))
  lamp.position.copy(lampAt)
  buoy.add(lamp)
  buoy.position.set(...BUOY)
  group.add(buoy)
  return { group, buoy, dispose: sky.dispose }
}
