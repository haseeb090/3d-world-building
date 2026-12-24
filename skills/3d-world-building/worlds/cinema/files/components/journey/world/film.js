// The picture on the screen, and what it lights. The hills, the banks and the boat are painted
// layers; the sky, the moon and the river are worked out live. The film is drawn small once for every
// picture of the scene, with smaller and smaller copies: a wide one is what falls on the seats from
// that part of the screen, a sharp one what gilding gives back.
import * as THREE from "three"
import { asset } from "../asset"
import { PORT, ROWS, SCREEN } from "./world"

const n = (value) => value.toFixed(5)
const [HALF_X, HALF_Y] = SCREEN.half
// `set`: how bright the lamp of the projector is, how far the curtain is open (metres).
// `moon`: where it stands in the picture, 0..1 each way.
export const SHOW = { film: { value: null }, seconds: { value: 0 }, set: { value: new THREE.Vector2(0, 0) }, moon: { value: new THREE.Vector2(0.655, 0.735) } }
export const PICTURE = { uFilmTime: SHOW.seconds, uMoon: SHOW.moon, uHills: { value: null }, uBanks: { value: null }, uBoat: { value: null }, uWaves: { value: null } }

export const FILM = /* glsl */ `
  uniform sampler2D uHills;
  uniform sampler2D uBanks;
  uniform sampler2D uBoat;
  uniform sampler2D uWaves;
  uniform float uFilmTime;
  uniform vec2 uMoon;
  const float SHORE = 0.4;     // where the river ends, up the picture
  const float TALL = 0.72794;  // of the picture a metre off; the eye is 3 m over the water
  const vec2 SIDE = vec2(${n(HALF_X / HALF_Y)}, 1.0);

  vec4 filmLayer(sampler2D map, vec2 q) {
    vec4 seen = texture2D(map, q) * step(0.0, q.y) * step(q.y, 1.0);
    return vec4(pow(seen.rgb / max(seen.a, 0.003), vec3(2.2)) * seen.a, seen.a);
  }
  // Gold when it stands low, paler as it climbs.
  vec3 filmMoonlight() { return mix(vec3(1.0, 0.4, 0.06), vec3(1.0, 0.7, 0.3), smoothstep(0.5, 0.74, uMoon.y)); }
  // A sheet of broken cloud, seen from under: how thick it is.
  float filmThick(vec2 uv) {
    vec2 q = vec2((uv.x - 0.5) * SIDE.x, 0.5) / (max(uv.y - SHORE, 0.0) + 0.24);
    vec2 drift = vec2(uFilmTime * 0.0021 + 0.17, 0.1);
    return textureLod(uWaves, q * vec2(0.1, 0.27) + drift, 0.0).r * 0.66 + textureLod(uWaves, q * vec2(0.36, 0.9) + drift * 1.7 + 0.4, 0.0).g * 0.34;
  }
  float filmClear() { return 1.0 - 0.7 * smoothstep(0.5, 0.72, filmThick(uMoon)); }

  vec3 filmSky(vec2 uv, float clear) {
    vec2 off = (uv - uMoon) * SIDE;
    float far = length(off);
    vec3 gold = filmMoonlight();
    float up = clamp((uv.y - SHORE) / 0.6, 0.0, 1.0);
    vec3 sky = mix(vec3(0.02, 0.15, 0.17), vec3(0.0, 0.024, 0.045), pow(up, 0.7));
    float near = 0.8 * exp(-far * 6.5) + 0.2 * exp(-far * 2.4);
    sky = mix(sky, gold * vec3(0.62, 0.62, 0.5), near * (0.25 + 0.75 * clear));
    float face = texture2D(uWaves, off * 1.7 + vec2(0.13, 0.57)).r;
    vec3 moon = mix(gold, vec3(1.0, 0.9, 0.66), 0.6) * (1.3 - 0.34 * smoothstep(0.38, 0.66, face)) * (0.8 + 0.2 * sqrt(max(1.0 - far * far / 0.0028, 0.0)));
    sky = mix(sky, moon, (1.0 - smoothstep(0.0515, 0.0529, far)));
    float thick = filmThick(uv);
    // The cloud is open round the moon.
    float open = 0.17 * exp(-far * far * 26.0);
    float cover = smoothstep(0.43 + open, 0.68 + open, thick);
    // Lit on the side that faces the moon, and through where it is thin.
    float lit = clamp((thick - filmThick(uv - off / max(far, 0.05) * 0.035)) * 7.0 + 0.3, 0.0, 1.0);
    vec3 cloud = mix(vec3(0.002, 0.026, 0.036), vec3(0.012, 0.075, 0.088), lit * (0.4 + 0.6 * (1.0 - up)));
    cloud += gold * ((0.16 + 0.84 * lit) * 0.62 * exp(-far * 4.6) + 0.9 * (1.0 - cover) * exp(-far * 3.4) * lit) * (0.3 + 0.7 * clear);
    return mix(sky, cloud, cover * 0.94);
  }
  // All that stands over the river. \`low\` puts the near banks down to where water shows them.
  vec3 filmAbove(vec2 uv, float clear, float low) {
    vec3 seen = filmSky(uv, clear);
    float dim = 0.5 + 0.5 * clear;
    vec4 hills = filmLayer(uHills, vec2(uv.x, (uv.y - 0.36) / ${n(((640 / 1536) * HALF_X) / HALF_Y)}));
    seen = seen * (1.0 - hills.a) + hills.rgb * dim;
    vec4 banks = filmLayer(uBanks, vec2(uv.x, (uv.y - 0.27 - low * mix(mix(0.09, 0.17, smoothstep(0.0, 0.14, uv.x)), 0.03, smoothstep(0.3, 0.7, uv.x))) / ${n(((900 / 1536) * HALF_X) / HALF_Y)}));
    return seen * (1.0 - banks.a) + banks.rgb * dim;
  }

  vec3 filmAt(vec2 uv) {
    float clear = filmClear();
    vec3 gold = filmMoonlight() * clear;
    const vec2 LONG = vec2(0.2245, ${n((0.2245 * (2 / 3) * HALF_X) / HALF_Y)});
    vec2 boat = vec2(0.6 + 0.012 * sin(uFilmTime * 0.05), 0.26 + 0.0012 * sin(uFilmTime * 0.9));
    float roll = 0.012 * sin(uFilmTime * 0.62);
    vec2 on = uv - boat;
    on = (on + vec2(-on.y, on.x) * roll) / LONG + vec2(0.5, 0.172);
    vec2 lamp = boat + vec2(-0.0602, 0.0826);
    vec3 seen;
    float down = SHORE - uv.y;
    if (down <= 0.0) seen = filmAbove(uv, clear, 0.0);
    else {
      float dip = down * TALL;
      float away = 3.0 / max(dip, 0.004);
      vec2 at = vec2((uv.x - 0.5) * TALL * SIDE.x * away, away);
      vec2 small = texture2D(uWaves, at * vec2(0.05, 0.12) + uFilmTime * vec2(0.004, -0.011)).bg - 0.5;
      vec2 swell = texture2D(uWaves, at * vec2(0.013, 0.034) + uFilmTime * vec2(-0.0024, -0.0045)).gb - 0.5;
      vec2 fine = (texture2D(uWaves, at * vec2(0.17, 0.5) + uFilmTime * vec2(-0.011, -0.03)).gb - 0.5) * (1.0 - smoothstep(12.0, 34.0, away));
      vec2 slope = small * vec2(0.2, 0.13) + swell * vec2(0.1, 0.06) + fine * vec2(0.26, 0.16);
      float give = 0.06 + 0.94 * pow(1.0 - min(dip, 1.0), 5.0);
      vec2 up = vec2(uv.x + slope.x * dip * 1.6, SHORE + max(down + slope.y * 0.75, 0.001));
      vec3 sent = filmAbove(up, clear, 1.0);
      // The boat upside down, and its lantern.
      vec2 under = vec2(on.x + slope.x * 0.35, 0.344 - on.y + slope.y * 1.6);
      vec4 hull = filmLayer(uBoat, under) * step(0.17, under.y) * step(0.0, under.x) * step(under.x, 1.0);
      sent = sent * (1.0 - hull.a) + hull.rgb;
      // The moon's path: every facet that leans the right way gives it back.
      vec2 rise = (uMoon - vec2(uv.x, SHORE)) * TALL * SIDE;
      vec2 need = vec2(rise.x / (rise.y + dip), (rise.y - dip) * 0.5);
      vec2 miss = slope * 2.1 - need;
      float loose = mix(0.055, 0.12, smoothstep(12.0, 110.0, away));
      float path = exp(-dot(miss, miss) / (2.0 * loose * loose)) * (1.0 - hull.a);
      seen = vec3(0.002, 0.02, 0.026) * (1.0 - give) + sent * give + gold * path * 1.5 * (0.35 + 0.65 * give);
      vec2 glow = vec2(uv.x - lamp.x + slope.x * 0.22, uv.y - 2.0 * boat.y + lamp.y + slope.y * 0.9);
      seen += vec3(1.0, 0.4, 0.07) * 0.75 * exp(-glow.x * glow.x / 0.00016 - glow.y * glow.y / 0.0022);
      // Mist lies along the far shore.
      vec3 mist = mix(vec3(0.008, 0.08, 0.1), vec3(0.34, 0.2, 0.06), exp(-pow((uv.x - uMoon.x) * 2.4, 2.0)) * clear);
      seen = mix(seen, mist, 0.6 * exp(-down / 0.009));
      vec4 banks = filmLayer(uBanks, vec2(uv.x, (uv.y - 0.27) / ${n(((900 / 1536) * HALF_X) / HALF_Y)}));
      seen = seen * (1.0 - banks.a) + banks.rgb * (0.5 + 0.5 * clear);
    }
    if (on.x > 0.0 && on.x < 1.0 && on.y > 0.168) {
      vec4 hull = filmLayer(uBoat, on);
      seen = seen * (1.0 - hull.a) + hull.rgb;
    }
    vec2 halo = (uv - lamp) * SIDE;
    seen += vec3(1.0, 0.4, 0.08) * 0.32 * exp(-dot(halo, halo) / 0.0011);
    vec2 middle = uv - 0.5;
    seen *= 1.0 - 0.6 * dot(middle, middle);
    // The colours of the old stock: deeper than life.
    return max(mix(vec3(dot(seen, vec3(0.25, 0.6, 0.15))), seen, 1.32), 0.0) * 1.2;
  }
`

// What the screen comes to where it falls: eight patches of it, each in its own colour, hidden from
// what stands low by the row in front.
export const SCREEN_HEAD = /* glsl */ `
  uniform sampler2D uFilm;
  uniform vec2 uShow;
  const vec3 SCREEN_AT = vec3(0.0, ${n(SCREEN.at[1])}, ${n(SCREEN.at[2])});
  const vec2 SCREEN_HALF = vec2(${n(HALF_X)}, ${n(HALF_Y)});
  float palaceRow(vec3 at, vec3 to) {
    float r = length(at.xz - vec2(0.0, -38.0));
    float first = r > 19.6 ? 19.95 : ${n(ROWS[0])};
    float last = r > 19.6 ? 7.0 : min(7.0, floor((r - first - 0.13) / 0.98));
    float k = min(last, floor((r - first - 0.13) / 0.98));
    if (k < 0.0) return 1.0;
    float gone = (r - (first + k * 0.98)) / max(length(to.xz), 0.01);
    float top = -0.045 * (28.4 - (first + k * 0.98)) + 0.95;
    return smoothstep(-0.05, 0.09, at.y + to.y * gone - top);
  }
  // Gives the light that lands on a surface, and in \`round\` all that passes, whichever way it faces.
  vec3 palaceScreen(vec3 at, vec3 facing, float rows, out vec3 round) {
    vec3 sum = vec3(0.0);
    round = vec3(0.0);
    if (at.z < SCREEN_AT.z + 0.02 || uShow.x <= 0.0) return sum;
    ${Array.from({ length: 8 }, (_, i) => {
      const [u, v] = [((i % 4) + 0.5) / 4, i < 4 ? 0.25 : 0.75]
      return `{
      vec3 to = SCREEN_AT + vec3(${n((u * 2 - 1) * HALF_X)}, ${n((v * 2 - 1) * HALF_Y)}, 0.0) - at;
      float d2 = dot(to, to);
      float d = sqrt(d2);
      vec3 light = textureLod(uFilm, vec2(${n(u)}, ${n(v)}), 5.0).rgb * smoothstep(-0.7, 0.7, uShow.y - ${n(Math.abs((u * 2 - 1) * HALF_X))});
      light *= ${n((4 * HALF_X * HALF_Y) / 8)} * max(-to.z, 0.0) / d / (d2 + ${n((HALF_X * HALF_Y) / 6)});
      if (rows > 0.5) light *= palaceRow(at, to);
      round += light;
      sum += light * max(dot(facing, to) / d, 0.0);
    }`
    }).join("\n    ")}
    round *= uShow.x;
    return sum * uShow.x;
  }
  // The screen as it is seen in what shines.
  vec3 palaceShown(vec3 at, vec3 way, float alpha) {
    float far = (SCREEN_AT.z - at.z) / min(way.z, -0.001);
    if (way.z > -0.02 || uShow.x <= 0.0) return vec3(0.0);
    vec2 on = (at.xy + way.xy * far - SCREEN_AT.xy) / SCREEN_HALF;
    float blur = clamp(far * alpha * 0.9 / SCREEN_HALF.y, 0.12, 1.4);
    vec2 edge = 1.0 - smoothstep(1.0 - blur, 1.0 + blur, abs(vec2(on.x / clamp(uShow.y / SCREEN_HALF.x, 0.01, 1.0), on.y)));
    return textureLod(uFilm, clamp(on * 0.5 + 0.5, 0.02, 0.98), log2(max(1.0, blur * 128.0))).rgb * edge.x * edge.y * uShow.x / (1.0 + blur * blur * 0.6);
  }
  // What the whole of it comes to in the hall: thrown back by the seats, and by the haze in the beam.
  vec3 palaceRoom() {
    vec3 all = textureLod(uFilm, vec2(0.55, 0.5), 7.0).rgb;
    return mix(all, dot(all, vec3(0.3, 0.6, 0.1)) * vec3(1.22, 1.0, 0.68), 0.55) * uShow.x * (0.25 + 0.75 * smoothstep(0.0, SCREEN_HALF.x, uShow.y));
  }
`
// Added to a material of the hall's. `rows` says whether the seats in front keep the light off it,
// `off` what colour the light has come off on its way, `rim` how bright a velvet edge is against it.
export const screenBody = ({ rows = "0.0", gain = 14, room = 5, off = "vec3(1.0)", rim = 0.04, soft = 2.6, from = -9 } = {}) => /* glsl */ `
  vec3 eye = inverseTransformDirection(geometryViewDir, viewMatrix);
  float turned = dot(journeyFacing, eye);
  // (An edge thinner than a dot of the picture is let go, and the screen as a thin gold pipe shows it,
  // or they would sparkle.)
  float thin = 1.0 - saturate(abs(turned) + 0.7 * fwidth(turned));
  float even = 1.0 - smoothstep(0.03, 0.15, length(fwidth(journeyPlain)));
  if (journeyAt.z < ${n(from)} && journeyAt.y < 12.0 && uShow.x > 0.0) {
    vec3 round;
    vec3 fallen = palaceScreen(journeyAt, journeyFacing, ${rows}, round) * ${n(gain)};
    round *= ${n(gain)};
    // The haze lit up over the seats.
    vec3 over = vec3(0.0, 5.4, -22.5) - journeyAt;
    float d = length(over);
    over /= d;
    vec3 hall = palaceRoom() * ${off} * ${n(room)};
    float square = max(dot(journeyFacing, over) * 0.75 + 0.25, 0.0);
    // And the beam where it passes behind and over, on the backs that face away from the screen.
    vec3 aft = vec3(0.0, 6.0, min(journeyAt.z + 3.4, -9.6)) - journeyAt;
    float past2 = max(dot(journeyFacing, normalize(aft)), 0.0) * 0.4;
    reflectedLight.directDiffuse += (fallen * RECIPROCAL_PI + hall * (square * 24.0 / (24.0 + d * d) + past2 * 24.0 / (24.0 + dot(aft, aft)))) * material.diffuseContribution;
    vec3 give = material.specularColorBlended + (1.0 - material.specularColorBlended) * pow(thin, 5.0) * (1.0 - material.roughness);
    float alpha = max(material.roughness * material.roughness, 0.04);
    float peak = max(dot(journeyFacing, normalize(over + eye)), 0.0);
    float lobe = alpha * alpha / pow(peak * peak * (alpha * alpha - 1.0) + 1.0, 2.0);
    vec3 back = reflect(-eye, journeyFacing);
    reflectedLight.directSpecular += palaceShown(journeyAt, back, alpha) * give * even;
    // Gold gives back the lit haze and the walls under it, and the dark where it looks away from them.
    if (material.metalness > 0.4) reflectedLight.directSpecular += hall * material.specularColorBlended * (0.05 + 0.4 * smoothstep(-0.4, 0.9, dot(back, over)) + square * min(lobe * 0.16, 1.4)) * 24.0 / (24.0 + d * d);
    // Pile stands up along every edge the light comes past: the rim of a velvet back, and it is the
    // picture's colour and not the cloth's.
    if (journeySheen > 0.0) {
      float past = smoothstep(-0.75, 0.3, dot(journeyFacing, normalize(SCREEN_AT - journeyAt)));
      vec3 edge = max(mix(vec3(dot(round, vec3(0.3, 0.6, 0.1))), round, 1.7), 0.0);
      reflectedLight.directDiffuse += (round * material.diffuseContribution * 0.9 + edge * ${n(rim)} * min(1.0, 6.0 / length(vViewPosition)) * pow(thin, ${n(soft / 2)})) * pow(thin, ${n(soft)}) * past;
    }
  }
`
export const SCREEN_LIGHT = (options) => ({ head: SCREEN_HEAD, body: screenBody(options), uniforms: { uFilm: SHOW.film, uShow: SHOW.set }, key: `screen-${JSON.stringify(options || {})}` })

// From the lens to where a point stands in the picture: xy across it, -1..1; z how far along the beam.
export const THROWN = /* glsl */ `
  const vec3 PORT = vec3(${PORT.map(n).join(", ")});
  vec3 palaceThrown(vec3 at) {
    float along = (at.z - PORT.z) / ${n(SCREEN.at[2] - PORT[2])};
    return vec3(((at.xy - PORT.xy) / max(along, 0.001) + PORT.xy - vec2(0.0, ${n(SCREEN.at[1])})) / vec2(${n(HALF_X)}, ${n(HALF_Y)}), along);
  }
`
// The beam: how much haze the eye looks through between where it enters the light and where it leaves,
// in the colours of the picture it carries.
export function createBeam() {
  const [z0, z1] = [PORT[2] - 0.05, SCREEN.at[2] + 0.02]
  const corner = (z, x, y) => {
    const along = (z - PORT[2]) / (SCREEN.at[2] - PORT[2])
    return [PORT[0] + (x * HALF_X + SCREEN.at[0] - PORT[0]) * along, PORT[1] + (y * HALF_Y + SCREEN.at[1] - PORT[1]) * along, z]
  }
  const round = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([z0, z1].flatMap((z) => round.flatMap(([x, y]) => corner(z, x, y))), 3))
  geometry.setIndex([0, 1, 2, 3].flatMap((k) => { const next = (k + 1) % 4; return [k, k + 4, next, next, k + 4, next + 4] }))
  const planes = round.map(([x, y], k) => {
    const [p, q] = [new THREE.Vector3(...corner(z1, x, y)), new THREE.Vector3(...corner(z1, ...round[(k + 1) % 4]))].map((point) => point.sub(new THREE.Vector3(...PORT)))
    return p.cross(q).normalize()
  })
  const middle = new THREE.Vector3(...SCREEN.at).sub(new THREE.Vector3(...PORT))
  for (const plane of planes) if (plane.dot(middle) > 0) plane.negate()
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { ...PICTURE, uFilm: SHOW.film, uShow: SHOW.set },
    vertexShader: "varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      varying vec3 vAt;
      uniform sampler2D uFilm;
      uniform sampler2D uWaves;
      uniform float uFilmTime;
      uniform vec2 uShow;
      ${THROWN}
      void main() {
        vec3 way = normalize(vAt - cameraPosition);
        float from = 0.0, to = 200.0;
        vec3 off = PORT - cameraPosition;
        ${planes.map((plane) => `{ vec3 N = vec3(${plane.toArray().map(n).join(", ")}); float lean = dot(N, way), far = dot(N, off) / lean; if (lean > 0.0) to = min(to, far); else from = max(from, far); }`).join(" ")}
        float a = (${n(z0)} - cameraPosition.z) / way.z, b = (${n(z1)} - cameraPosition.z) / way.z;
        from = max(from, min(a, b));
        to = min(to, max(a, b));
        // One face speaks for the whole: the near one, or the far one from inside the light.
        float here = distance(vAt, cameraPosition);
        if (to <= from || abs(here - (from > 0.0 ? from : to)) > 0.02 * here + 0.02) discard;
        vec3 sum = vec3(0.0);
        for (int k = 0; k < STEPS; k++) {
          vec3 at = cameraPosition + way * mix(from, to, (float(k) + 0.5) / float(STEPS));
          vec3 on = palaceThrown(at);
          vec2 edge = 1.0 - smoothstep(0.9, 1.0, abs(on.xy));
          float haze = 0.55 + 0.9 * textureLod(uWaves, vec2(at.x * 0.03 + at.y * 0.05, at.z * 0.035) + uFilmTime * vec2(0.0016, 0.003), 2.0).r;
          vec3 carried = textureLod(uFilm, clamp(on.xy * 0.5 + 0.5, 0.0, 1.0), 3.4).rgb;
          // Shafts: what is bright in the picture stands out in the haze, what is dark hardly shows.
          float bright = dot(carried, vec3(0.3, 0.6, 0.1));
          sum += mix(carried, bright * vec3(1.4, 1.0, 0.5), 0.62) * mix(0.16, 1.9, smoothstep(0.05, 0.6, bright)) * edge.x * edge.y * haze * (1.0 - smoothstep(0.62, 1.0, on.z)) / (on.z * on.z + 0.035);
        }
        gl_FragColor = vec4(sum * (to - from) / float(STEPS) * uShow.x * mix(0.1, 0.03, smoothstep(-14.0, -8.8, cameraPosition.z)), 1.0); // (from beside the lens, all of it lies in line)
        #include <colorspace_fragment>
      }`,
    defines: { STEPS: 24 },
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  return mesh
}

// Draws the film small, and loads its layers. Gives back { scene, draw(gl), dispose }.
export function createFilm() {
  const loader = new THREE.TextureLoader()
  const layers = Object.entries({ uHills: "hills", uBanks: "banks", uBoat: "boat", uWaves: "waves" }).map(([name, file]) => {
    const layer = loader.load(asset(`/cinema/${file}.webp`))
    layer.premultiplyAlpha = name !== "uWaves"
    if (name === "uWaves") layer.wrapS = layer.wrapT = THREE.RepeatWrapping
    return (PICTURE[name].value = layer)
  })
  const target = new THREE.WebGLRenderTarget(256, 188, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false })
  const material = new THREE.ShaderMaterial({
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `varying vec2 vUv; ${FILM} void main() { gl_FragColor = vec4(filmAt(vUv), 1.0); }`,
    uniforms: PICTURE, depthTest: false, depthWrite: false, toneMapped: false,
  })
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  sheet.frustumCulled = false
  const scene = new THREE.Scene().add(sheet)
  const camera = new THREE.Camera()
  SHOW.film.value = target.texture
  return {
    scene, // for the stage to build ahead
    draw(gl) {
      const before = gl.getRenderTarget()
      gl.setRenderTarget(target)
      gl.render(scene, camera)
      gl.setRenderTarget(before)
    },
    dispose() {
      for (const thing of [target, material, sheet.geometry, ...layers]) thing.dispose()
    },
  }
}
