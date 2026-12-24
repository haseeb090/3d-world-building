// The die: the bare silicon under the lid. It is laid out as a processor is, in blocks (rows of
// cores, the memory between them, the lanes that go off it along two sides), and each block is a
// quad that knows what it holds. The blocks themselves are dark metal. Their colours are light parted
// by lines about as fine as light is long: how fine, and which way they run, is each block's own, so
// the colours lie across the die in bands and slide as the view goes over it. In the gaps between the
// blocks the light runs that has come in by the board's traces.
import * as THREE from "three"
import { seeded } from "./build"

const MEMORY = 0 // rows upon rows of cells
const LOGIC = 1 // standard cells, no two rows alike
const LANES = 2 // the drivers along the edges
const TILES = 3 // one small unit, over and over

// Blocks on a die `w` by `d`: { at: [x, z] of its corner, size, kind, film: 0..1, along: 0 or 1 }.
export function floorplan(w, d) {
  const random = seeded(23)
  const between = (low, high) => low + (high - low) * random()
  const blocks = []
  const put = (x, z, bw, bd, kind, film, along = 0) => blocks.push({ at: [x, z], size: [bw, bd], kind, film, along })
  const GAP = 0.012
  // A row of blocks from x to x + w, cut at the given shares.
  const cut = (x, z, bw, bd, shares, make, down = false) => {
    const total = shares.reduce((sum, share) => sum + share, 0)
    let from = 0
    shares.forEach((share, index) => {
      const long = ((down ? bd : bw) - GAP * (shares.length - 1)) * (share / total)
      if (down) make(x, z + from, bw, long, index)
      else make(x + from, z, long, bd, index)
      from += long + GAP
    })
  }
  const even = (count) => Array(count).fill(1)
  const edge = 0.05
  // Down the left side, toward the memory chips: eight channels, a strip of drivers and its logic.
  cut(edge, edge, 0.24, d - 2 * edge, even(8), (x, z, bw, bd, index) => {
    put(x, z, 0.15, bd, LANES, 0.1 + 0.05 * (index % 2), 1)
    put(x + 0.162, z, 0.078, bd, LOGIC, 0.62)
  }, true)
  // Along the front, toward the gold fingers.
  cut(0.31, d - edge - 0.16, w - 0.31 - edge, 0.16, even(12), (x, z, bw, bd, index) => put(x, z, bw, bd, LANES, index < 7 ? 0.7 : 0.2, 0))
  cut(0.31, edge, w - 0.31 - edge, 0.1, [3, 1, 2, 2, 1, 4, 1, 2, 3, 1], (x, z, bw, bd) => put(x, z, bw, bd, random() < 0.5 ? LOGIC : LANES, between(0.5, 0.8)))
  // A core: its two memories, and round them everything that thinks. Its neighbour is its mirror.
  const core = (x, z, cw, cd, over, down) => {
    const px = (u, bw) => (over ? x + cw - u - bw : x + u)
    const pz = (v, bd) => (down ? z + cd - v - bd : z + v)
    const one = (u, v, bw, bd, kind, film, along) => put(px(u, bw), pz(v, bd), bw, bd, kind, film, along)
    const [a, h] = [cw * 0.44, cd * 0.4]
    one(0, 0, a, h, MEMORY, 0.3, 0)
    one(a + GAP, 0, cw - a - GAP, h * 0.45, LOGIC, 0.56)
    one(a + GAP, h * 0.45 + GAP, (cw - a) * 0.5 - GAP, h * 0.55 - GAP, MEMORY, 0.22, 1)
    one(a + (cw - a) * 0.5 + GAP, h * 0.45 + GAP, (cw - a) * 0.5 - GAP, h * 0.55 - GAP, MEMORY, 0.24, 1)
    one(0, h + GAP, cw * 0.3, cd * 0.26, MEMORY, 0.36, 1)
    one(0, h + cd * 0.26 + GAP * 2, cw * 0.3, cd * 0.34 - GAP * 2, LOGIC, 0.75)
    one(cw * 0.3 + GAP, h + GAP, cw * 0.42, cd * 0.36, LOGIC, 0.66)
    one(cw * 0.3 + GAP, h + cd * 0.36 + GAP * 2, cw * 0.42, cd * 0.24 - GAP * 2, TILES, 0.48)
    one(cw * 0.72 + GAP * 2, h + GAP, cw * 0.28 - GAP * 2, cd * 0.6 - GAP, TILES, 0.44)
  }
  const [left, wide] = [0.31, w - 0.31 - edge]
  cut(left, 0.168, wide, 0.6, even(4), (x, z, bw, bd, index) => core(x, z, bw, bd, index % 2 === 1, false))
  // What the cores share, in the middle.
  cut(left, 0.785, wide, 0.36, even(8), (x, z, bw, bd, index) => {
    put(x, z, bw, 0.15, MEMORY, 0.86 + 0.02 * (index % 2), 0)
    put(x, z + 0.162, bw, 0.036, LOGIC, 0.52)
    put(x, z + 0.21, bw, 0.15, MEMORY, 0.88 - 0.02 * (index % 2), 0)
  })
  // Below it the array, and two cores more.
  const low = d - edge - 0.16 - GAP - 1.16
  for (let row = 0; row < 4; row++) for (let column = 0; column < 7; column++) {
    const [tw, td] = [(wide * 0.5 - GAP * 7) / 7, (low - GAP * 3) / 4]
    put(left + column * (tw + GAP), 1.16 + row * (td + GAP), tw, td, TILES, 0.4 + 0.03 * ((row + column) % 2), row % 2)
  }
  cut(left + wide * 0.5 + GAP, 1.16, wide * 0.5 - GAP, low, even(2), (x, z, bw, bd, index) => core(x, z, bw, bd, index % 2 === 1, true))
  return blocks
}

export function dieGeometry({ w, d, high }) {
  const [position, local, block, corners] = [[], [], [], []]
  const quad = (x, z, bw, bd, y, kind, film, along, seed) => {
    const from = position.length / 3
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      position.push(x + u * bw - w / 2, y, z + v * bd - d / 2)
      local.push(u * bw, v * bd, bw, bd)
      block.push(kind, film, along, seed)
    }
    corners.push(from, from + 2, from + 1, from, from + 3, from + 2)
  }
  quad(0, 0, w, d, high, -1, 0.1, 0, 0)
  floorplan(w, d).forEach(({ at: [x, z], size: [bw, bd], kind, film, along }, index) => quad(x, z, bw, bd, high + 0.0012, kind, film, along, (index * 0.618034) % 1))
  const built = new THREE.BufferGeometry()
  built.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  built.setAttribute("aLocal", new THREE.Float32BufferAttribute(local, 4))
  built.setAttribute("aBlock", new THREE.Float32BufferAttribute(block, 4))
  built.setIndex(corners)
  return built
}

export const createDie = (uniforms) => new THREE.ShaderMaterial({
  uniforms: { ...uniforms, uLamp: { value: new THREE.Vector2(-0.62, -0.55) } },
  vertexShader: /* glsl */ `
    attribute vec4 aLocal;
    attribute vec4 aBlock;
    varying vec4 vLocal;
    varying vec4 vBlock;
    varying vec3 vPlace;
    void main() {
      vLocal = aLocal;
      vBlock = aBlock;
      vec4 place = modelMatrix * vec4(position, 1.0);
      vPlace = place.xyz;
      gl_Position = projectionMatrix * viewMatrix * place;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec2 uLamp;
    uniform float uBoardOpen;
    uniform float uBoardRun;
    uniform float uBoardHome;
    varying vec4 vLocal;
    varying vec4 vBlock;
    varying vec3 vPlace;
    // Light of one length, in thousandths of a millimetre: blue, ice, teal, gold, amber. Its violets
    // and its reds are left out.
    vec3 dieSpectrum(float um) {
      float x = (um - 0.4) / 0.3;
      vec3 light = mix(vec3(0.0, 0.17, 0.6), vec3(0.05, 0.5, 1.0), smoothstep(0.0, 0.3, x));
      light = mix(light, vec3(0.03, 0.56, 0.5), smoothstep(0.3, 0.5, x));
      light = mix(light, vec3(1.0, 0.64, 0.07), smoothstep(0.5, 0.74, x));
      light = mix(light, vec3(1.0, 0.43, 0.02), smoothstep(0.74, 1.0, x));
      return light * smoothstep(-0.16, 0.12, x) * (1.0 - smoothstep(0.86, 1.2, x));
    }
    float dieHash(vec2 cell) {
      uvec2 v = uvec2(ivec2(cell) + 8192);
      v = v * 1664525u + 1013904223u;
      v.x += v.y * 1664525u;
      v.y += v.x * 1664525u;
      v ^= v >> 16u;
      v.x += v.y * 1664525u;
      return float((v.x >> 8u) & 65535u) / 65535.0;
    }
    // Lines \`every\` metres apart, each a share of that wide. Finer than a pixel they are an even grey.
    float dieLines(float at, float every, float share) {
      float x = at / every;
      float wide = fwidth(x);
      float near = abs(fract(x) - 0.5) * 2.0;
      float line = smoothstep(1.0 - share - wide * 2.0, 1.0 - share + wide * 2.0, near);
      return mix(line, share, smoothstep(0.25, 0.7, wide));
    }
    // What lines \`fine\` apart send this way of a lamp's light, \`path\` being how far one line's light
    // falls behind the next one's for each. The spectra come one after another, darker each time.
    vec3 dieParted(float path) {
      return dieSpectrum(path) + 0.7 * dieSpectrum(path * 0.5) * step(0.74, path) + 0.45 * dieSpectrum(path / 3.0) * step(1.46, path);
    }
    void main() {
      vec3 eye = normalize(cameraPosition - vPlace);
      float kind = vBlock.x, seed = vBlock.w;
      bool turned = vBlock.z > 0.5;
      vec2 at = turned ? vLocal.yx : vLocal.xy;
      vec2 size = turned ? vLocal.wz : vLocal.zw;
      vec3 light;
      if (kind < -0.5) {
        // Between the blocks: the light on its way, amber from one side and blue from the other. (They
        // meet in teal: mixed as they are, they would meet in pink.)
        vec2 p = vPlace.xz;
        float wave = 0.5 + 0.5 * sin((abs(p.x) + abs(p.y)) * 7.0 - uBoardRun * 3.0);
        float over = smoothstep(-0.5, 0.6, p.x + 0.4 * p.y) * 2.0;
        light = mix(mix(vec3(1.0, 0.41, 0.03), vec3(0.1, 0.6, 0.5), min(over, 1.0)), vec3(0.16, 0.5, 1.0), max(over - 1.0, 0.0)) * (0.12 + 0.75 * wave * wave) * (0.7 + 1.6 * uBoardHome);
        // Past the last blocks there is only the rim it was sawn along.
        vec2 rim = min(vLocal.xy, vLocal.zw - vLocal.xy);
        light = mix(vec3(0.03, 0.034, 0.036), light, smoothstep(0.034, 0.04, min(rim.x, rim.y)));
      } else {
        // How much metal there is here, how strongly it parts the light, and how fine its lines are.
        float metal = 1.0, parts = 1.0;
        float fine = 0.78 + 0.62 * vBlock.y;
        vec2 bank;
        if (kind < 0.5) {
          // Memory: cells too small to tell apart, in banks, with aisles between them.
          bank = max(vec2(1.0), floor(size / vec2(0.074, 0.05)));
          vec2 every = size / bank;
          float aisle = max(dieLines(at.x + every.x * 0.5, every.x, 0.07), dieLines(at.y + every.y * 0.5, every.y, 0.1));
          float spine = 1.0 - smoothstep(0.004, 0.0065 + fwidth(at.x), abs(at.x - size.x * 0.5));
          metal = (0.75 + 0.5 * dieLines(at.y, 0.0052, 0.4)) * (1.0 - 0.8 * max(aisle, spine));
          parts = 1.0 - 0.9 * max(aisle, spine);
        } else if (kind < 1.5) {
          // Logic: rows of cells of many widths, denser in some places than in others.
          bank = max(vec2(1.0), floor(size / 0.06));
          vec2 cell = at / vec2(0.0085, 0.0062);
          float row = floor(cell.y);
          float run = cell.x * (0.55 + 0.9 * dieHash(vec2(row, 3.0 + seed * 97.0))) + dieHash(vec2(row, 7.0)) * 9.0;
          float each = dieHash(vec2(floor(run), row + seed * 511.0));
          float far = smoothstep(0.35, 0.9, max(fwidth(cell.x), fwidth(cell.y)));
          vec2 cloud = at * 21.0 + seed * 40.0;
          float dense = 0.5 + 0.25 * (sin(cloud.x + 1.7 * sin(cloud.y * 0.7)) + sin(cloud.y * 1.3 + 1.1 * sin(cloud.x * 0.9)));
          metal = mix(0.25 + 1.1 * each * each, 0.62, far) * (0.55 + 0.75 * dense);
          parts = 0.26 * (0.4 + dense);
          fine += 0.05 * dense;
        } else if (kind < 2.5) {
          // Drivers: broad fingers in three ranks.
          bank = vec2(1.0, 3.0);
          float finger = dieLines(at.x, 0.03, 0.46);
          float gap = dieLines(at.y + size.y / 6.0, size.y / 3.0, 0.12);
          metal = 0.35 + 1.1 * finger * (1.0 - gap);
          parts = 0.55 * finger * (1.0 - gap);
        } else {
          bank = max(vec2(1.0), floor(size / 0.034));
          vec2 every = size / bank;
          float inner = dieLines(at.x, every.x, 0.62) * dieLines(at.y, every.y, 0.62);
          metal = 0.35 + 0.9 * inner;
          parts = 0.25 + 0.7 * inner;
        }
        // No two banks are quite alike.
        float own = dieHash(floor(at / size * bank) + floor(seed * 911.0));
        metal *= 0.8 + 0.4 * own;
        fine += 0.03 * (own - 0.5);
        vec2 way = turned ? vec2(0.0, 1.0) : vec2(1.0, 0.0);
        vec3 plate = mix(vec3(0.035, 0.07, 0.085), vec3(0.13, 0.085, 0.034), smoothstep(0.35, 0.65, fract(vBlock.y * 1.7 + seed * 0.3)));
        light = plate * metal;
        light += dieParted(abs(dot(eye.xz + uLamp, way)) * fine) * parts * 0.8;
        // A broad soft light stands behind it, and lies on the glass in a band.
        vec3 back = vec3(-eye.x, eye.y, -eye.z);
        float band = smoothstep(0.82, 1.0, dot(back, normalize(vec3(0.62, 0.36, -0.7))));
        light += vec3(0.5, 0.58, 0.62) * band * band * (0.06 + 0.12 * metal);
        // Its edges are cut, and catch it.
        vec2 rim = min(vLocal.xy, vLocal.zw - vLocal.xy);
        light += plate * 1.6 * (1.0 - smoothstep(0.0, 0.004 + fwidth(rim.x), min(rim.x, rim.y)));
        light *= 1.0 + 0.4 * uBoardHome;
      }
      // Under a grey light gold stays brass, and does not turn to the colour of skin.
      vec2 over = light.rb / max(light.g, 0.0001);
      light.b *= 1.0 - 0.55 * smoothstep(1.1, 1.45, over.x) * (1.0 - smoothstep(0.75, 1.0, over.y));
      // Where gold and blue lie over one another they pass through teal, and never through violet.
      light.r = min(light.r, light.g * mix(0.5, 9.0, smoothstep(0.25, 0.8, 1.0 - light.b / max(light.g, 0.0001))));
      // Held under what a screen can show, or its colours would only go pale.
      light *= 1.35;
      gl_FragColor = vec4(light / (1.0 + 0.3 * max(light.r, max(light.g, light.b))) * uBoardOpen, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
})
