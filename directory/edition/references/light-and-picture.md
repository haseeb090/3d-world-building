# Light, materials seen in it, and the picture

The difference between a scene that looks made and one that looks like a diagram is rarely how many
things are in it. It is that each thing is made of something, has the edges and the thickness real
things have, and stands in light that comes from somewhere. This page has the light. `building.md` has
what things are made of.

## The order that works

1. **Light and one shape.** The subject as a rough form, the hour, the real camera. Look at it. A subject
   that is dull in good light will not be saved by detail.
2. **What it stands on and against.** A floor that takes a shadow, and something behind the subject that is
   lighter or darker than it is.
3. **What it is made of**, part by part, as fine as the camera comes close.
4. **Edges, seams, thickness, fixings.** Then wear, if it has been used.
5. **The lens and the grade.** Last, and little.

Look after each. Change the big thing first: a wrong light is not cured by a better material.

## The hour

One file says where the sun stands, what the sky is, how thick the air is and how the picture is
developed. Choose it from the brief, before anything is detailed.

**`components/journey/theme.js`**

```js
// The hour, the air and the picture: the one place where this site's light is chosen.
export const theme = {
  // Where the sun stands (x, y up, z), its colour, how strong it is against the sky.
  sun: { from: [-0.52, 0.36, 0.6], color: "#ffd8a2", power: 6.4 },
  // The sky overhead and along the horizon, and the glow round the sun. `clouds` 0 to 1, `stars` 0 to 1.
  sky: { top: "#3f86b8", low: "#f1e3bd", glow: "#ffb14e", power: 1.15, clouds: 0.4, stars: 0 },
  // What open land gives back from below.
  ground: "#6d6a48",
  // How far off a thing is half lost in the air, how much of the air lies low, and how low (metres).
  air: { far: 420, mist: 0.8, top: 16 },
  // bloom: how far what is brighter than the screen spills. corners: the shade where things meet. frame: how
  // much the edges of the picture are held back. dark and light: what shadows and lights lean to. lens: whether
  // the journey's `focus` is used, for what stands off it to go soft.
  picture: { exposure: 1.05, contrast: 1.08, colour: 1.1, dark: "#f4f7ff", light: "#fffaf2", bloom: 0.5, corners: 0.9, frame: 0.26, lens: true },
}
```

`sun.from` points from the scene to the sun: x to the right, y up, z toward an unturned camera. With the
low sun beside and a little behind the subject, everything has a lit side and a shaded one, leaves and
water glow, and shadows fall toward the visitor. A sun behind the camera makes everything flat.

Hours that were tried on one house by a pond, each as a whole `theme`. Take the nearest and move it.
The one above is a low evening sun.

```js
const NOON = {
  sun: { from: [-0.42, 0.8, 0.45], color: "#fff3df", power: 6 },
  sky: { top: "#2f78bf", low: "#cfe2ea", glow: "#fff1d6", power: 1.35, clouds: 0.45, stars: 0 },
  ground: "#6f6d4e",
  air: { far: 900, mist: 0.3, top: 18 },
  picture: { exposure: 0.92, contrast: 1.08, colour: 1.08, dark: "#f2f7ff", light: "#fffdf6", bloom: 0.4, corners: 0.95, frame: 0.2, lens: true },
}
const OVERCAST = {
  sun: { from: [-0.45, 0.7, 0.55], color: "#f4f3ee", power: 2 },
  sky: { top: "#93a7b4", low: "#dde3e2", glow: "#f6f6f0", power: 1.7, clouds: 0.3, stars: 0 },
  ground: "#6c6c52",
  air: { far: 480, mist: 0.9, top: 14 },
  picture: { exposure: 0.92, contrast: 1.18, colour: 1.12, dark: "#eef4fb", light: "#fbfdff", bloom: 0.3, corners: 1.1, frame: 0.24, lens: true },
}
const DUSK = {
  sun: { from: [-0.8, 0.16, 0.3], color: "#ffab78", power: 2 },
  sky: { top: "#4166b0", low: "#c7a9b0", glow: "#ff8448", power: 0.85, clouds: 0.7, stars: 0.1 },
  ground: "#4b4a4c",
  air: { far: 520, mist: 0.8, top: 10 },
  picture: { exposure: 1.22, contrast: 1.12, colour: 1.12, dark: "#e8eeff", light: "#fff5e8", bloom: 0.6, corners: 0.9, frame: 0.28, lens: true },
}
const NIGHT = {
  sun: { from: [0.5, 0.62, 0.45], color: "#a9c2f0", power: 1.1 }, // the moon
  sky: { top: "#173264", low: "#3c5888", glow: "#7f9fd8", power: 0.5, clouds: 0.25, stars: 0.9 },
  ground: "#1f2833",
  air: { far: 420, mist: 0.9, top: 9 },
  picture: { exposure: 1.4, contrast: 1.08, colour: 1.08, dark: "#e6edff", light: "#fff8ee", bloom: 0.7, corners: 0.8, frame: 0.3, lens: true },
}
// A photographer's studio for a product (products.md): one hard, warm light from a high window on the left, and the
// set's own colour coming back from all round. One unit is ten centimetres there.
const STUDIO = {
  sun: { from: [-0.62, 0.78, 0.5], color: "#fff0d6", power: 5 },
  sky: { top: "#cfe4df", low: "#a9d0c8", glow: "#fff0cf", power: 0.42, clouds: 0, stars: 0 },
  ground: "#8fb5a8",
  air: { far: 4000, mist: 0, top: 10 },
  picture: { exposure: 1, contrast: 1.08, colour: 1.08, dark: "#f0fbff", light: "#fffaf0", bloom: 0.4, corners: 0.95, reach: 0.4, frame: 0.3, lens: true },
}
```

- **The sky stays a sky.** The brand's colours go on the page and on what is built. A sky tinted to match
  them looks ill.
- **Dusk and night are carried by lamps.** The sky is only there so that what is unlit has a shape. Light
  the windows, and let the visitor walk toward them.
- **A strong colour wants less light, not more.** Lit too hard it goes toward white. Bring the light down
  and the colour comes up.
- **Real things are not black or white.** Whites are about `#d9d5cc` and blacks about `#1a1a1c` before the
  light falls on them.
- **The stars are scattered by chance**, which is right over a street and wrong for a site about the sky. There, draw the real ones: points set
  out by a star catalogue (right ascension, declination, brightness), turned for the place and the hour, with the catalogue and its licence named on the site.

## Lamps

A lamp in a world is two things: something that glows, and the light that comes from it.

```js
const stuff = createStuff({ lamp: { glow: 5, color: "#ffd08a" } })      // seen, and blooming
b.ball(0.06, { is: "lamp", at: [0, 2.1, 0] })
const light = new THREE.PointLight("#ffcd94", 5, 9, 2)                   // candela, metres of reach, fall-off
light.position.set(0, 2, 0)
group.add(light)
```

A room as large as a cafe wants two or three of 4 to 8 candela; a street lamp 40 to 80 at 15 m. Every one
is paid for by every material, so keep to about four, and let glowing things without a light of their own
make up the number. Bounced light is worked out from them, so one lamp near a wall lights the room.

A lamp with `castShadow` draws what stands round it again whenever shadows are redrawn, a point light six times over, in sight or not. The sun and
one lamp are enough. While that lamp's room is out of sight, set `lamp.shadow.autoUpdate = false`; as it comes back, `true`, and
`renderer.shadowMap.needsUpdate = true`.

**A shade of paper or cloth glows all over**, brightest where the lamp is behind it, or it looks like a plaster ball. Give its stuff
`thin` and hang the light in the middle of it, as one part with it, so that they move together:

```js
// in the palette:  shade: { is: "paper", color: "#fff0cf", both: true, thin: 0.03 }
const lantern = b.moving({ at: [0, 3.2, 0] }, (part) => {
  part.turned([[0.1, 0], [0.2, 0.1], [0.235, 0.22], [0.2, 0.34], [0.1, 0.44]], { is: "shade", at: [0, -1.1, 0] })
  part.keep(new THREE.PointLight("#ffcd94", 5, 9, 2)).position.y = -0.88
})
```

## Bounced light

`place` (what a world gives back, `engine.md`) is the box in which light that has come off things is worked
out as the page opens: sunlight on a floor warms the ceiling, a red wall tints what stands by it, a corner
is dark. It is most of what makes a room look like a room.

- Put the box round where the visitor goes, a little inside the outer walls' far faces, and share out **80 to 300 probes**
  in it, the three numbers of `cells` multiplied together: 80 to 120 for a small set, 250 for a house. It costs 0.3 to 1 second at the opening.
- **Everything that is not `fine` is drawn for it six times for each probe, twice over**: a thousand times and more. What has many small pieces
  is marked `userData.fine = true` and gives no light back. Where it should, because it is most of what is seen (near snow, a beach), lay a coarse sheet of the same shape and
  material under it and mark that one `userData.unseen = true`: it is there for the light alone.
- `eye` is where the picture for reflections is taken: the middle of the place, at eye height, clear of
  things.
- **A glow through a wall** means the wall is thinner than the space between two probes. Build walls at their
  true thickness, and floors at least 20 cm deep.
- **Sunlight through a wall** is another thing: a shadow begins some seven centimetres behind the face that casts it. Whatever keeps the sun out (a wall, a
  roof, a shutter) is 12 cm thick or more, and its parts overlap where they meet.
- **It is worked out once**, for the world as it stands when the page opens, and so is the one picture that shiny things mirror. A room that is dark until its
  roof opens, or a night that turns to day, goes past what they can follow. Build such a room shut, so that it is dark, and let the light that comes in be lamps of your own,
  whose `intensity` grows with the opening in `step`; or tell it as two places.

## When it looks wrong

| What you see | What it is |
|---|---|
| Flat, though there is plenty of light | The sun is behind the camera. Turn `sun.from` to one side, or take `sky.power` down |
| Grey, plastic metal | Nothing for it to give back. In a set, softboxes; in a room, lamps and a window near `eye` |
| A colour paler than the one you chose | Lit too hard. Less `sun.power`, or a deeper colour |
| Shadows with hard steps, or thin things lost in a smear | `reach` covers more ground than the view needs. Bring it down |
| Shadows too sharp for the hour | `reach` up, or the thing that casts them farther from where they fall |
| A thing floating | No shade under it: it does not touch, or `corners` is at 0 |
| Every surface plain, and lit from the wrong side | `drawPatterns` was not called, or before the last `createStuff`. It is the last thing `createWorld` does |
| Bright flecks in a dark room, a line of sun along a joint | A wall or a roof under 12 cm, or two parts that meet without overlapping |
| A surface that is black, or shows the sky | It faces away. `skin` rows the other way round, or `both: true` in its material. To see which, make it glow |
| Shimmer on a far surface | Its pattern is finer than a dot there. A larger `size` in the palette, or a rougher surface |
| Fog over everything | `air.far` too small, or `bloom` too high. Something in the picture should be nearly black |
| A dark subject nobody can find | Nothing behind it. Light the wall |
| Everything sharp and toy-like | No `focus`, no rounded edges, patterns too large |
| Noon in a room | The hour's sky comes in at every window. Lower `sky.power`, and give the room its own lamps |

The grade (`exposure`, `contrast`, `colour`, `dark`, `light`) is for one picture's last tenth. If it takes
more than that, the light is wrong.

## The light

**`components/journey/light.js`**

```js
// The light of one hour: the sky, the sun and its shadows, the light that comes off things, what shiny things
// mirror, and the air. The first three are written into three's own shaders, so every material takes them.
import * as THREE from "three"
import { LightProbeGridWebGL } from "three/addons/lighting/LightProbeGridWebGL.js"

const vec3 = (color) => `vec3( ${color.toArray().map((value) => value.toFixed(5)).join(", ")} )`
const shade = (color, by = 1) => new THREE.Color(color).multiplyScalar(by)

// Called once, before the first material is compiled.
export function installLight({ sun, sky, ground, air }) {
  const chunk = THREE.ShaderChunk
  const way = new THREE.Vector3(...sun.from).normalize()

  // Shadows with a soft and even edge: nine readings of four texels each, weighed so that no step between two
  // texels shows (after Ignacio Castano). three's own five are turned about by chance, which shows as grain.
  const from = chunk.shadowmap_pars_fragment.indexOf("float getShadow( sampler2DShadow")
  const to = chunk.shadowmap_pars_fragment.indexOf("#elif defined( SHADOWMAP_TYPE_VSM )", from)
  if (from > 0 && to > 0 && !chunk.shadowmap_pars_fragment.includes("soften")) {
    const three = [0, 1, 2]
    chunk.shadowmap_pars_fragment = `${chunk.shadowmap_pars_fragment.slice(0, from)}
      vec3 soften( float part ) { return vec3( 4.0 - 3.0 * part, 7.0, 1.0 + 3.0 * part ); }
      float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
        shadowCoord.xyz /= shadowCoord.w;
        shadowCoord.z += shadowBias;
        vec2 edge = min( shadowCoord.xy, 1.0 - shadowCoord.xy );
        if ( min( edge.x, edge.y ) <= 0.0 || shadowCoord.z > 1.0 ) return 1.0;
        vec2 at = shadowCoord.xy * shadowMapSize + 0.5, base = floor( at ), part = at - base;
        vec3 row = soften( part.x ), column = soften( part.y );
        vec3 across = vec3( ( 3.0 - 2.0 * part.x ) / row.x - 2.0, ( 3.0 + part.x ) / 7.0, part.x / row.z + 2.0 );
        vec3 up = vec3( ( 3.0 - 2.0 * part.y ) / column.x - 2.0, ( 3.0 + part.y ) / 7.0, part.y / column.z + 2.0 );
        float sum = ${three.flatMap((i) => three.map((j) => `row[ ${i} ] * column[ ${j} ] * texture( shadowMap, vec3( ( base - 0.5 + vec2( across[ ${i} ], up[ ${j} ] ) ) / shadowMapSize, shadowCoord.z ) )`)).join(" + ")};
        return mix( 1.0, sum / 144.0, shadowIntensity * smoothstep( 0.0, 0.06, min( edge.x, edge.y ) ) );
      }
    ${chunk.shadowmap_pars_fragment.slice(to)}`
  }

  // Air that lies low, so that hills stand out of it, and that takes the sun's colour toward the sun.
  chunk.fog_pars_vertex = "#ifdef USE_FOG\n varying vec3 vFogRay;\n#endif"
  chunk.fog_vertex = "#ifdef USE_FOG\n vFogRay = mvPosition.xyz * mat3( viewMatrix );\n#endif"
  chunk.fog_pars_fragment = "#ifdef USE_FOG\n uniform vec3 fogColor;\n uniform float fogDensity;\n varying vec3 vFogRay;\n#endif"
  chunk.fog_fragment = `#ifdef USE_FOG
    float fogFar = length( vFogRay );
    float fogFrom = max( cameraPosition.y, -${air.top.toFixed(1)} ) / ${air.top.toFixed(1)};
    float fogTo = max( cameraPosition.y + vFogRay.y, -${air.top.toFixed(1)} ) / ${air.top.toFixed(1)};
    float fogLow = abs( fogTo - fogFrom ) > 0.001 ? ( exp( -fogFrom ) - exp( -fogTo ) ) / ( fogTo - fogFrom ) : exp( -fogFrom );
    float fogThick = 1.0 - exp( -fogFar * fogDensity * ( fogFar * fogDensity + ${air.mist.toFixed(3)} * fogLow ) );
    float fogSun = pow( max( dot( vFogRay / max( fogFar, 0.001 ), ${vec3(way)} ), 0.0 ), 5.0 );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor + ${vec3(shade(sky.glow, 0.5 * sky.power))} * fogSun, fogThick );
  #endif`

  // Inside the box of probes a thing is lit by what they saw; outside it, by the open sky and the ground, and
  // over its last metres one gives way to the other. And what a thing mirrors is dimmed as it is itself: the
  // mirrored picture was taken in the middle of the place, and would shine under a table otherwise.
  const above = shade(sky.top, 0.6 * sky.power).add(shade(sky.low, 0.4 * sky.power)).multiplyScalar(Math.PI)
  const below = shade(ground, 0.3 * sun.power * way.y).add(shade(ground, 0.5 * sky.power)).multiplyScalar(Math.PI * 0.5)
  if (!chunk.lights_fragment_maps.includes("probeLit")) {
    chunk.lights_fragment_maps = chunk.lights_fragment_maps
      .replace("iblIrradiance += getIBLIrradiance( geometryNormal );", `
        #if NUM_LIGHT_PROBE_GRIDS > 0
          vec3 probeEdge = min( probeWorldPos - probesMin[ 0 ], probesMax[ 0 ] - probeWorldPos ) * probesResolution[ 0 ] / ( probesMax[ 0 ] - probesMin[ 0 ] );
          irradiance = mix( mix( ${vec3(below)}, ${vec3(above)}, 0.5 + 0.5 * probeWorldNormal.y ), irradiance, probeGrid < 0 ? 0.0 : smoothstep( 0.0, 1.0, min( probeEdge.x, probeEdge.z ) ) );
          float probeLit = clamp( dot( irradiance, vec3( 1.0 ) ) / max( dot( getIBLIrradiance( geometryNormal ), vec3( 1.0 ) ), 0.001 ), 0.0, 1.0 );
        #else
          iblIrradiance += getIBLIrradiance( geometryNormal );
        #endif`)
      .replace("radiance += iblRadiance;", "#if NUM_LIGHT_PROBE_GRIDS > 0 && ( defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG ) )\n iblRadiance *= probeLit;\n #endif\n radiance += iblRadiance;")
  }
}

const SKY = `
  uniform vec3 uTop, uLow, uGlow, uSun, uWay;
  uniform float uClouds, uStars, uDisc, uTime;
  varying vec3 vWay;
  float hash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ) * 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
  float noise( vec2 p ) {
    vec2 i = floor( p ), f = fract( p );
    f = f * f * ( 3.0 - 2.0 * f );
    return mix( mix( hash( vec3( i, 1.0 ) ), hash( vec3( i + vec2( 1, 0 ), 1.0 ) ), f.x ), mix( hash( vec3( i + vec2( 0, 1 ), 1.0 ) ), hash( vec3( i + 1.0, 1.0 ) ), f.x ), f.y );
  }
  float puffs( vec2 p ) {
    float sum = 0.0, share = 0.5;
    for ( int i = 0; i < 6; i ++ ) { sum += share * noise( p ); p = mat2( 1.6, 1.2, -1.2, 1.6 ) * p + 7.0; share *= 0.5; }
    return sum;
  }
  void main() {
    vec3 way = normalize( vWay );
    float toward = max( dot( way, uWay ), 0.0 );
    vec3 color = mix( uLow, uTop, pow( smoothstep( -0.04, 0.7, way.y ), 0.62 ) );
    // Warm along the horizon on the side the light comes from.
    color += uGlow * exp( -abs( way.y - uWay.y * 0.35 ) * 7.0 ) * ( 0.14 + 0.5 * pow( toward, 2.5 ) ) + uGlow * 0.5 * pow( toward, 24.0 );
    if ( uStars > 0.0 ) {
      vec3 cell = floor( way * 150.0 );
      float own = hash( cell );
      color += step( 0.985, own ) * ( 1.0 - smoothstep( 0.05, 0.1 + 0.2 * fract( own * 1731.0 ), length( fract( way * 150.0 ) - 0.5 ) ) ) * ( 0.7 + 0.3 * sin( uTime + own * 4000.0 ) ) * uStars * smoothstep( 0.0, 0.15, way.y );
    }
    if ( uClouds > 0.0 && way.y > 0.0 ) {
      // One layer of them, lit from the sun's side: thick where the same cloud goes on toward it.
      vec2 at = way.xz / ( way.y + 0.16 ) * 1.5 + uTime * vec2( 0.004, 0.002 );
      float here = puffs( at ), on = puffs( at + normalize( uWay.xz ) * 0.16 );
      float thick = smoothstep( 0.72 - uClouds * 0.5, 0.96 - uClouds * 0.42, here ) * smoothstep( 0.0, 0.22, way.y );
      vec3 lit = mix( mix( uLow, uTop, 0.35 ) * 0.62, uSun * ( 0.9 + 1.6 * pow( toward, 6.0 ) ), clamp( 0.55 + ( here - on ) * 3.4, 0.0, 1.0 ) );
      color = mix( color, lit, thick * 0.92 );
    }
    color += uSun * uDisc * smoothstep( 0.99965, 0.99982, toward );
    gl_FragColor = vec4( mix( uLow, color, smoothstep( -0.12, 0.01, way.y ) ), 1.0 );
  }`

export function createLight(renderer, scene, { sun, sky, air }, lite) {
  const way = new THREE.Vector3(...sun.from).normalize()

  // The sky rides with the camera, at the far end of what it sees, and is drawn last: only where it shows.
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTop: { value: shade(sky.top, sky.power) }, uLow: { value: shade(sky.low, sky.power) }, uGlow: { value: shade(sky.glow, sky.power) }, uSun: { value: shade(sun.color, sky.power) }, uWay: { value: way }, uClouds: { value: sky.clouds }, uStars: { value: sky.stars }, uDisc: { value: 30 }, uTime: { value: 0 } },
    vertexShader: "varying vec3 vWay; void main() { vWay = position; vec4 at = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = at.xyww; }",
    fragmentShader: SKY,
  }))
  dome.frustumCulled = false
  dome.renderOrder = 1000
  scene.add(dome)
  scene.fog = new THREE.FogExp2(shade(sky.low, sky.power), 0.83 / air.far)

  // The sun, and shadows round what is looked at. They are worked out again only when that has moved.
  const lamp = new THREE.DirectionalLight(sun.color, sun.power)
  lamp.castShadow = true
  lamp.shadow.mapSize.setScalar(lite ? 1024 : 2048)
  scene.add(lamp, lamp.target)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const [right, up] = [new THREE.Vector3(0, 1, 0).cross(way).normalize(), new THREE.Vector3()]
  up.crossVectors(way, right)
  const middle = new THREE.Vector3()
  let shown = ""
  // `centre` where the shadows are wanted, `reach` how many metres across.
  function shadowsAt(centre, reach) {
    const step = reach / 16 // a whole number of the map's texels, or their edges would crawl
    const [x, y, z] = [centre.dot(right), centre.dot(up), centre.dot(way)].map((value) => Math.round(value / step) * step)
    const now = [x, y, z, reach].join()
    if (now === shown) return
    shown = now
    middle.set(0, 0, 0).addScaledVector(right, x).addScaledVector(up, y).addScaledVector(way, z)
    // On a set of small things the lamp stands nearer and the offset that keeps a surface out of its own shadow is
    // smaller, or a berry's shadow would begin beside the berry.
    const small = reach < 30
    const [away, texel] = [small ? reach * 4 : 300, reach / lamp.shadow.mapSize.x]
    lamp.target.position.copy(middle)
    lamp.position.copy(middle).addScaledVector(way, away)
    Object.assign(lamp.shadow.camera, { left: -reach / 2, right: reach / 2, top: reach / 2, bottom: -reach / 2, near: away / 300, far: away * 2 })
    lamp.shadow.camera.updateProjectionMatrix()
    lamp.shadow.bias = small ? (-0.45 * texel) / (away * 2) : -0.00012
    lamp.shadow.normalBias = texel * (small ? 0.8 : 1.6)
    renderer.shadowMap.needsUpdate = true
  }

  const mirror = new THREE.PMREMGenerator(renderer)
  const only = new THREE.Scene()
  let mirrored = null
  // What shiny things mirror: the sky alone at first, and once the place is lit, the place itself.
  const mirrorFrom = (what, position, size = 256) => {
    const next = mirror.fromScene(what, 0, 0.1, 5000, { size, position })
    scene.environment = next.texture
    mirrored?.dispose()
    mirrored = next
  }

  let grid = null
  return {
    dome,
    sun: lamp,
    shadowsAt,
    begin(place) {
      dome.material.uniforms.uDisc.value = 0
      only.add(dome)
      mirrorFrom(only, new THREE.Vector3(), lite ? 256 : place?.sharp) // (the size it keeps: another would have every shader compiled again)
      scene.add(dome)
      if (!place || !renderer.extensions.has("EXT_color_buffer_float")) return
      const cells = lite ? place.cells.map((count) => Math.max(2, Math.round(count * 0.66))) : place.cells
      grid = new LightProbeGridWebGL(...place.max.map((far, axis) => far - place.min[axis]), ...cells)
      grid.position.set(...place.max.map((far, axis) => (far + place.min[axis]) / 2))
      // (Of 16 bits and not 32, which many phones cannot blend between.)
      grid._ensureTextures()
      grid.texture.type = THREE.HalfFloatType
      scene.add(grid)
    },
    // The light that comes off things: from every probe the scene is drawn all round, eight dots to a side, sky,
    // sunlit walls and all, and what is seen lights whatever stands near it. A second round takes in the first.
    // (Left out: lamps, whose light is a lamp's own; mirrors; and what is `fine`, grass and far trees, which would
    // cost much and give back what the ground under them does.) What is `unseen`, a studio's softboxes, is there
    // for this alone; and a `subject`, a product, does not stand in the way of what it mirrors itself.
    async bake(place, rest) {
      const [hidden, unseen, subjects] = [[], [], []]
      scene.traverse((object) => {
        if (object.userData.unseen) unseen.push(object)
        if (object.userData.subject && object.visible) subjects.push(object)
      })
      unseen.forEach((object) => (object.visible = true))
      scene.traverse((object) => object.visible && (object.material?.userData.glow || object.userData.mirror || object.userData.fine) && hidden.push(object))
      hidden.forEach((object) => (object.visible = false))
      shadowsAt(grid ? grid.position : new THREE.Vector3(...(place?.eye || [0, 2, 0])), Math.max(30, grid ? Math.hypot(grid.width, grid.depth) * 1.2 : 60))
      if (grid) {
        const all = grid.resolution.x * grid.resolution.y * grid.resolution.z
        let many = 16 // probes between two pictures of the loader: as many as this machine draws in the time
        for (let turn = 0; turn < (lite ? 1 : 2); turn++) {
          for (let start = 0; start < all; ) {
            const [count, before] = [Math.min(many, all - start), performance.now()]
            grid.bake(renderer, scene, { cubemapSize: 8, near: 0.03, far: 3000, start, count, pass: turn })
            start += count
            await rest()
            many = Math.max(4, Math.round(many * THREE.MathUtils.clamp(24 / (performance.now() - before), 0.5, 2)))
          }
        }
      }
      hidden.forEach((object) => (object.visible = true))
      subjects.forEach((object) => (object.visible = false))
      if (place) mirrorFrom(scene, new THREE.Vector3(...place.eye), lite ? 256 : place.sharp)
      subjects.forEach((object) => (object.visible = true))
      unseen.forEach((object) => (object.visible = false))
      dome.material.uniforms.uDisc.value = 30
    },
    dispose() {
      grid?.dispose()
      mirrored?.dispose()
      mirror.dispose()
    },
  }
}
```

## The picture

The world is drawn into a picture brighter than a screen can show, and developed from there: shade where
things meet, a glow round what is too bright, the lens, then exposure, contrast and colour.

**`components/journey/picture.js`**

```js
// The picture: the world is drawn in light brighter than a screen can show, and developed from there. Shade
// where things meet, a soft glow round what is too bright, then exposure, contrast and colour as film has them.
import * as THREE from "three"
import { createLens } from "./lens"

const HEAD = "precision highp float; precision highp int; in vec2 vUv; out vec4 outColor;"

// Every point looks about it, and is darker for what rises over the plane it lies in, close by.
const CORNERS = `${HEAD}
  uniform highp sampler2D uDepth;
  uniform mat4 uBack;
  uniform vec2 uTexel, uLook;
  uniform float uReach;
  vec3 place( vec2 uv ) {
    vec2 size = vec2( textureSize( uDepth, 0 ) ), one = floor( uv * size + 0.25 );
    vec4 at = uBack * vec4( vec3( ( one + 0.5 ) / size, texelFetch( uDepth, ivec2( clamp( one, vec2( 0.0 ), size - 1.0 ) ), 0 ).r ) * 2.0 - 1.0, 1.0 );
    return at.xyz / at.w;
  }
  void main() {
    if ( textureLod( uDepth, vUv, 0.0 ).r >= 0.999999 ) { outColor = vec4( 1.0 ); return; }
    vec3 at = place( vUv );
    vec3 left = at - place( vUv - vec2( uTexel.x, 0.0 ) ), right = place( vUv + vec2( uTexel.x, 0.0 ) ) - at;
    vec3 down = at - place( vUv - vec2( 0.0, uTexel.y ) ), up = place( vUv + vec2( 0.0, uTexel.y ) ) - at;
    vec3 facing = normalize( cross( abs( left.z ) < abs( right.z ) ? left : right, abs( down.z ) < abs( up.z ) ? down : up ) );
    vec2 wide = uReach * uLook * 0.5 / max( -at.z, 0.01 );
    float held = min( 1.0, 0.16 / max( wide.y, 0.00001 ) ), reach = uReach * held;
    wide *= held;
    // Sixteen starts in every square of four by four, the same in every picture: the smoothing after it covers
    // one such square, so nothing of the pattern is left and nothing moves.
    ivec2 c = ivec2( gl_FragCoord.xy ) & 3;
    int odd = ( c.x ^ c.y ) & 3;
    float from = ( float( ( odd & 1 ) * 8 + ( c.y & 1 ) * 4 + ( odd >> 1 ) * 2 + ( c.y >> 1 ) ) + 0.5 ) / 16.0, shut = 0.0;
    for ( int i = 0; i < 6; i ++ ) {
      vec2 way = vec2( cos( ( float( i ) + from ) * 1.0471976 ), sin( ( float( i ) + from ) * 1.0471976 ) );
      for ( int j = 0; j < 4; j ++ ) {
        float out1 = ( float( j ) + 0.35 + 0.6 * fract( from * 7.0 + float( i ) * 0.38 ) ) / 4.0;
        vec3 to = place( vUv + way * wide * out1 * out1 ) - at;
        float far = length( to );
        shut += max( dot( facing, to ) / max( far, 0.0001 ) - 0.12, 0.0 ) * max( 0.0, 1.0 - far * far / ( reach * reach ) );
      }
    }
    outColor = vec4( 1.0 - min( 1.0, shut / 24.0 * 3.4 ) * smoothstep( 1.0, 4.0, wide.y / uTexel.y ) );
  }`

// That square made even, one way and then the other, without crossing an edge.
const SMOOTH = `${HEAD}
  uniform sampler2D uMap;
  uniform highp sampler2D uDepth;
  uniform vec2 uStep, uNearFar;
  float along( vec2 at ) { return uNearFar.x * uNearFar.y / ( uNearFar.y - textureLod( uDepth, at, 0.0 ).r * ( uNearFar.y - uNearFar.x ) ); }
  void main() {
    float here = along( vUv ), weigh = 1.0;
    vec4 sum = texture( uMap, vUv );
    for ( int i = -2; i <= 2; i ++ ) {
      if ( i == 0 ) continue;
      vec2 at = vUv + uStep * float( i );
      float share = ( abs( i ) == 2 ? 0.5 : 1.0 ) * ( 1.0 - smoothstep( 0.01, 0.05, abs( along( at ) - here ) / here ) );
      sum += texture( uMap, at ) * share;
      weigh += share;
    }
    outColor = sum / weigh;
  }`

// What is brighter than the screen, halved again and again...
const DOWN = `${HEAD}
  uniform sampler2D uMap;
  uniform vec2 uTexel;
  uniform float uFirst;
  vec3 take( float x, float y ) {
    vec3 c = texture( uMap, vUv + vec2( x, y ) * uTexel ).rgb;
    if ( uFirst < 0.5 ) return c;
    // One point that is not a number would spread through every blur after this.
    if ( ! ( c.r + c.g + c.b >= 0.0 ) ) return vec3( 0.0 );
    c = min( c, vec3( 40.0 ) );
    float most = max( c.r, max( c.g, c.b ) ), over = most - 1.0;
    return c * smoothstep( 0.0, 0.8, over ) * over / max( most, 0.0001 ) / ( 1.0 + most * 0.08 );
  }
  void main() {
    vec3 near = take( -1.0, -1.0 ) + take( 1.0, -1.0 ) + take( -1.0, 1.0 ) + take( 1.0, 1.0 );
    vec3 far = take( -2.0, -2.0 ) + take( 2.0, -2.0 ) + take( -2.0, 2.0 ) + take( 2.0, 2.0 );
    vec3 sides = take( 0.0, -2.0 ) + take( -2.0, 0.0 ) + take( 2.0, 0.0 ) + take( 0.0, 2.0 );
    outColor = vec4( near * 0.125 + take( 0.0, 0.0 ) * 0.125 + sides * 0.0625 + far * 0.03125, 1.0 );
  }`
// ...and laid back over itself, softly.
const UP = `${HEAD}
  uniform sampler2D uMap;
  uniform vec2 uTexel;
  void main() {
    vec3 sum = vec3( 0.0 );
    for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) sum += texture( uMap, vUv + uTexel * vec2( x, y ) ).rgb * float( ( 2 - abs( x ) ) * ( 2 - abs( y ) ) );
    outColor = vec4( sum / 16.0 * 0.8, 1.0 );
  }`

const FINISH = `${HEAD}
  uniform sampler2D uWorld, uCorners, uBloom, uSoft;
  uniform vec4 uSet; // exposure, contrast, colour, bloom
  uniform vec4 uMore; // corners, frame, width against height, whether a lens is on
  uniform vec3 uDark, uLight;
  float chance( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
  void main() {
    vec3 c = texture( uWorld, vUv ).rgb;
    c = c.r + c.g + c.b >= 0.0 ? min( c, vec3( 60.0 ) ) : vec3( 0.0 );
    // What shines of itself has no dark corners.
    c *= mix( 1.0, texture( uCorners, vUv ).r, uMore.x * ( 1.0 - smoothstep( 0.9, 2.2, max( c.r, max( c.g, c.b ) ) ) ) );
    if ( uMore.w > 0.0 ) { vec4 soft = texture( uSoft, vUv ); c = mix( c, soft.rgb, soft.a ); }
    c += texture( uBloom, vUv ).rgb * uSet.w * 0.34;
    vec2 from = ( vUv - 0.5 ) * vec2( min( uMore.z, 1.9 ), 1.0 );
    c *= uSet.x * ( 1.0 - uMore.y * smoothstep( 0.12, 1.05, dot( from, from ) * 1.25 ) );
    c = 0.18 * pow( c / 0.18 + 0.00001, vec3( uSet.y ) );
    float grey = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
    c = max( mix( vec3( grey ), c, uSet.z ), vec3( 0.0 ) ) * mix( uDark, uLight, smoothstep( 0.02, 0.62, grey ) );
    // Colours are left as they were chosen up to three quarters of the way; past that they are eased toward
    // white, by way of their lighter neighbours, and never cut off (after the Khronos neutral tone mapper).
    float peak = max( c.r, max( c.g, c.b ) );
    if ( peak > 0.72 ) {
      float eased = 1.0 - 0.0784 / ( peak - 0.44 ), white = 1.0 - 1.0 / ( 0.12 * ( peak - eased ) + 1.0 );
      c = eased * pow( mix( c / peak, vec3( 1.0 ), 0.2 * white ), vec3( 1.0 - white ) );
    }
    c = clamp( c, 0.0, 1.0 );
    c = mix( c * 12.92, 1.055 * pow( c, vec3( 1.0 / 2.4 ) ) - 0.055, step( vec3( 0.0031308 ), c ) );
    // Half a step of a screen's 256, so that a sky has no bands.
    outColor = vec4( c + ( chance( gl_FragCoord.xy ) + chance( gl_FragCoord.xy + 47.0 ) - 1.0 ) / 255.0 * smoothstep( 0.0, 0.02, c ), 1.0 );
  }`

// Where something dark stands against a light far brighter than the screen, four samples to a dot still leave
// a flight of steps. Each such edge is followed to its two ends and eased (after Timothy Lottes's FXAA).
const EDGES = `${HEAD}
  uniform sampler2D uMap;
  uniform vec2 uTexel;
  float light( vec2 at ) { return dot( textureLod( uMap, at, 0.0 ).rgb, vec3( 0.299, 0.587, 0.114 ) ); }
  void main() {
    outColor = vec4( textureLod( uMap, vUv, 0.0 ).rgb, 1.0 );
    vec2 x = vec2( uTexel.x, 0.0 ), y = vec2( 0.0, uTexel.y );
    float here = light( vUv ), up = light( vUv + y ), down = light( vUv - y ), right = light( vUv + x ), left = light( vUv - x );
    float most = max( here, max( max( up, down ), max( right, left ) ) ), range = most - min( here, min( min( up, down ), min( right, left ) ) );
    if ( range < max( 0.07, most * 0.16 ) ) return;
    float a = light( vUv + y - x ), b = light( vUv + y + x ), c = light( vUv - y - x ), d = light( vUv - y + x );
    bool level = abs( a + c - 2.0 * left ) + 2.0 * abs( up + down - 2.0 * here ) + abs( b + d - 2.0 * right ) >= abs( a + b - 2.0 * up ) + 2.0 * abs( left + right - 2.0 * here ) + abs( c + d - 2.0 * down );
    vec2 over = level ? y : x, along = level ? x : y;
    float one = level ? down : left, two = level ? up : right;
    if ( abs( one - here ) >= abs( two - here ) ) { over = -over; two = one; }
    float middle = 0.5 * ( here + two ), steep = 0.25 * abs( two - here );
    vec2 from = vUv + 0.5 * over - along, to = vUv + 0.5 * over + along;
    float first = light( from ) - middle, last = light( to ) - middle;
    for ( int i = 0; i < 8; i ++ ) {
      bool more = abs( first ) < steep, on = abs( last ) < steep;
      if ( ! more && ! on ) break;
      float stride = i < 2 ? 1.0 : i < 5 ? 2.0 : 4.0;
      if ( more ) { from -= along * stride; first = light( from ) - middle; }
      if ( on ) { to += along * stride; last = light( to ) - middle; }
    }
    float back = dot( vUv - from, along ) / dot( along, along ), ahead = dot( to - vUv, along ) / dot( along, along );
    float share = ( here < middle ) != ( ( back < ahead ? first : last ) < 0.0 ) ? 0.5 - min( back, ahead ) / ( back + ahead ) : 0.0;
    float lone = smoothstep( 0.0, 1.0, clamp( abs( ( 2.0 * ( up + down + left + right ) + a + b + c + d ) / 12.0 - here ) / range, 0.0, 1.0 ) );
    outColor.rgb = textureLod( uMap, vUv + over * max( share, 0.4 * lone * lone ), 0.0 ).rgb;
  }`

export function createPicture(renderer, look, lite) {
  const half = { type: THREE.HalfFloatType, depthBuffer: false }
  const world = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) })
  const corners = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }))
  const blooms = [0, 1, 2, 3, 4].map(() => new THREE.WebGLRenderTarget(1, 1, half))
  const flat = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  white.needsUpdate = true
  const [scene, camera] = [new THREE.Scene(), new THREE.Camera()]
  const sheet = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)))
  sheet.frustumCulled = false
  scene.add(sheet)
  const layer = (fragmentShader, names, blending = THREE.NoBlending) => new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: "in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }",
    fragmentShader, blending, depthTest: false, depthWrite: false,
    uniforms: Object.fromEntries(names.split(" ").map((name) => [name, { value: null }])),
  })
  const passes = {
    corners: layer(CORNERS, "uDepth uBack uTexel uLook uReach"),
    smooth: layer(SMOOTH, "uMap uDepth uStep uNearFar"),
    down: layer(DOWN, "uMap uTexel uFirst"),
    up: layer(UP, "uMap uTexel", THREE.AdditiveBlending),
    finish: layer(FINISH, "uWorld uCorners uBloom uSoft uSet uMore uDark uLight"),
    edges: layer(EDGES, "uMap uTexel"),
  }
  // The lens, where the site has one (`lens: true` in its theme) and the machine can carry it.
  const lens = look.lens && !lite ? createLens(layer) : null
  if (lens) Object.assign(passes, lens.passes)
  const draw = (material, values, target) => {
    for (const [name, value] of Object.entries(values)) material.uniforms[name].value = value
    material.uniformsNeedUpdate = true
    sheet.material = material
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
  }
  const texel = ({ width, height }) => new THREE.Vector2(1 / width, 1 / height)

  return {
    target: world,
    async ready() {
      for (const material of Object.values(passes)) {
        sheet.material = material
        await renderer.compileAsync(scene, camera)
      }
    },
    resize(width, height) {
      world.setSize(width, height)
      flat.setSize(width, height)
      const [w, h] = [Math.ceil(width / 2), Math.ceil(height / 2)]
      corners.forEach((target) => target.setSize(w, h))
      blooms.forEach((target, step) => target.setSize(Math.max(2, w >> step), Math.max(2, h >> step)))
      lens?.resize(width, height)
    },
    // `tired`: a machine that cannot keep up goes without the finer passes.
    draw(what, view, { tired, focus } = {}) {
      renderer.setRenderTarget(world)
      renderer.autoClear = true
      renderer.render(what, view)
      renderer.autoClear = false
      const nearFar = new THREE.Vector2(view.near, view.far)
      const shaded = look.corners > 0 && !tired
      if (shaded) {
        const size = texel(corners[0])
        draw(passes.corners, { uDepth: world.depthTexture, uBack: view.projectionMatrixInverse, uTexel: size, uLook: new THREE.Vector2(view.projectionMatrix.elements[0], view.projectionMatrix.elements[5]), uReach: look.reach ?? 0.6 }, corners[0])
        draw(passes.smooth, { uMap: corners[0].texture, uDepth: world.depthTexture, uStep: new THREE.Vector2(size.x, 0), uNearFar: nearFar }, corners[1])
        draw(passes.smooth, { uMap: corners[1].texture, uStep: new THREE.Vector2(0, size.y) }, corners[0])
      }
      const soft = !tired && focus?.soft > 0.02 && lens?.draw(draw, { world, corners: shaded ? corners[0].texture : white, nearFar, dark: look.corners, focus })
      blooms.forEach((target, step) => draw(passes.down, { uMap: step ? blooms[step - 1].texture : world.texture, uTexel: texel(step ? blooms[step - 1] : world), uFirst: step ? 0 : 1 }, target))
      for (let step = blooms.length - 1; step > 0; step--) draw(passes.up, { uMap: blooms[step].texture, uTexel: texel(blooms[step]) }, blooms[step - 1])
      const fine = !lite && !tired
      draw(passes.finish, {
        uWorld: world.texture, uCorners: shaded ? corners[0].texture : white, uBloom: blooms[0].texture, uSoft: soft || white,
        uSet: new THREE.Vector4(look.exposure, look.contrast, look.colour, look.bloom), uMore: new THREE.Vector4(look.corners, look.frame, world.width / world.height, soft ? 1 : 0),
        uDark: new THREE.Color(look.dark), uLight: new THREE.Color(look.light),
      }, fine ? flat : null)
      if (fine) draw(passes.edges, { uMap: flat.texture, uTexel: texel(flat) }, null)
    },
    dispose() {
      lens?.dispose()
      for (const target of [world, flat, ...corners, ...blooms]) target.dispose()
    },
  }
}
```

## The lens

What the journey's `focus` is set on stays sharp, and the rest goes soft. It is what says how large a
thing is: a small thing photographed close is never sharp from front to back. Use it for products and
close-ups at 0.6 to 0.9, or at about 0.35 where there are hills or a street behind it, which more would turn to mush; for a
middle distance at 0.2 to 0.4; and not at all for a wide view. The lighter picture goes without.

**What can be seen through goes as soft as what is behind it**, because the lens goes by the last solid thing at each dot, and glass, a
stream or a thin sheet is not one. Give it a second mesh of the same shape that writes only how near it is:

```js
const near = new THREE.Mesh(glass.geometry, new THREE.ShaderMaterial({
  colorWrite: false, transparent: true, side: THREE.DoubleSide,
  vertexShader: "varying float vAlong; void main() { vec4 at = modelViewMatrix * vec4( position, 1.0 ); vAlong = 1.0 - abs( dot( normalize( normalMatrix * normal ), normalize( at.xyz ) ) ); gl_Position = projectionMatrix * at; }",
  // Its edges and its lip: the middle of a clear glass may be as soft as what shows through it. For a stream leave the test out.
  fragmentShader: "varying float vAlong; void main() { if ( vAlong < 0.4 ) discard; gl_FragColor = vec4( 0.0 ); }",
}))
near.renderOrder = 5                                                      // after all that is seen through
glass.add(near)
```

**`components/journey/lens.js`**

```js
// The lens: what stands nearer or farther than what is looked at goes soft, and a light in it becomes a disc.
// Worked out at half the size, where it costs little.
import * as THREE from "three"

const HEAD = "precision highp float; precision highp int; in vec2 vUv; out vec4 outColor;"
const ALONG = "uniform vec2 uNearFar; float along( vec2 at ) { return uNearFar.x * uNearFar.y / ( uNearFar.y - textureLod( uDepth, at, 0.0 ).r * ( uNearFar.y - uNearFar.x ) ); }"

// How far out of focus each place is, in dots: less than nothing in front, more than nothing behind.
const SOFT = `${HEAD}
  uniform sampler2D uMap, uCorners;
  uniform highp sampler2D uDepth;
  uniform vec2 uTexel;
  uniform float uFocus, uMost, uDark;
  ${ALONG}
  void main() {
    vec3 sum = vec3( 0.0 );
    float nearest = 1e9;
    for ( int i = 0; i < 4; i ++ ) {
      vec2 at = vUv + ( vec2( i & 1, i >> 1 ) - 0.5 ) * uTexel;
      sum += min( textureLod( uMap, at, 0.0 ).rgb, vec3( 26.0 ) );
      nearest = min( nearest, along( at ) );
    }
    outColor = vec4( sum * 0.25 * mix( 1.0, texture( uCorners, vUv ).r, uDark ), uMost * clamp( ( nearest - uFocus ) / nearest * 1.4, -1.0, 1.0 ) );
  }`

// Each place takes in, in a spiral, the places round it whose own softness reaches it. A sharp thing before a
// soft wall keeps its edge, and a soft thing in front spreads over what is behind it (after Dennis Gustafsson).
const SPREAD = `${HEAD}
  uniform sampler2D uMap;
  uniform vec2 uTexel;
  uniform float uMost;
  void main() {
    vec4 here = textureLod( uMap, vUv, 0.0 );
    vec3 sum = here.rgb;
    float count = 1.0, over = 0.0, pace = max( 0.7, uMost * uMost / 150.0 ), radius = pace, angle = 0.0;
    for ( int i = 0; i < 84; i ++ ) {
      if ( radius >= uMost ) break;
      vec4 there = textureLod( uMap, vUv + vec2( cos( angle ), sin( angle ) ) * uTexel * radius, 0.0 );
      bool behind = there.a > here.a;
      float takes = smoothstep( radius - 0.6, radius + 0.6, behind ? min( abs( there.a ), abs( here.a ) * 2.0 ) : abs( there.a ) );
      sum += mix( sum / count, there.rgb, takes );
      if ( ! behind ) over += takes;
      count += 1.0;
      angle += 2.39996323;
      radius += pace / radius;
    }
    outColor = vec4( sum / count, min( 1.0, over / count * 2.2 ) );
  }`

// The spiral's own dots are evened out, among what is as soft.
const EVEN = `${HEAD}
  uniform sampler2D uMap, uReach;
  uniform vec2 uTexel;
  uniform float uMost;
  float wide( vec2 at, vec4 c ) { return max( abs( textureLod( uReach, at, 0.0 ).a ), c.a * uMost ); }
  void main() {
    vec4 here = textureLod( uMap, vUv, 0.0 ), sum = here * 9.0;
    float apart = 0.075 * uMost * min( 1.0, wide( vUv, here ) / ( 0.35 * uMost ) ), count = 9.0;
    for ( int i = 0; i < 25; i ++ ) {
      vec2 to = vec2( i % 5 - 2, i / 5 - 2 );
      if ( i == 12 || apart < 0.25 ) continue;
      vec4 there = textureLod( uMap, vUv + to * apart * uTexel, 0.0 );
      float share = ( 3.0 - abs( to.x ) ) * ( 3.0 - abs( to.y ) ) * min( 1.0, wide( vUv + to * apart * uTexel, there ) / ( length( to ) * apart + 0.5 ) );
      sum += there * share;
      count += share;
    }
    outColor = sum / count;
  }`

// How much of the soft picture shows at each dot of the sharp one.
const WHERE = `${HEAD}
  uniform sampler2D uMap;
  uniform highp sampler2D uDepth;
  uniform vec2 uTexel;
  uniform float uFocus, uMost;
  ${ALONG}
  float soft( vec2 at ) { float z = along( at ); return uMost * min( 1.0, abs( z - uFocus ) / z * 1.4 ); }
  void main() {
    // The edge of a sharp thing is part of it: taken for the wall behind, it would be cut in steps.
    vec2 x = vec2( uTexel.x, 0.0 ), y = vec2( 0.0, uTexel.y );
    float own = min( soft( vUv ), min( min( soft( vUv + x ), soft( vUv - x ) ), min( soft( vUv + y ), soft( vUv - y ) ) ) );
    vec4 c = texture( uMap, vUv );
    outColor = vec4( c.rgb, max( smoothstep( 0.4, 1.3, own ), c.a ) );
  }`

export function createLens(layer) {
  const half = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false }))
  const whole = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false })
  const passes = {
    soft: layer(SOFT, "uMap uCorners uDepth uTexel uNearFar uFocus uMost uDark"),
    spread: layer(SPREAD, "uMap uTexel uMost"),
    even: layer(EVEN, "uMap uReach uTexel uMost"),
    where: layer(WHERE, "uMap uDepth uTexel uNearFar uFocus uMost"),
  }
  const texel = ({ width, height }) => new THREE.Vector2(1 / width, 1 / height)
  return {
    passes,
    resize(width, height) {
      half.forEach((target) => target.setSize(Math.ceil(width / 2), Math.ceil(height / 2)))
      whole.setSize(width, height)
    },
    // `far`: how far off what is looked at stands. `soft`: 0 all sharp, 1 as soft as a portrait's background.
    draw(draw, { world, corners, nearFar, dark, focus: { far, soft } }) {
      const most = Math.max(1, half[0].height * 0.034 * soft)
      const size = texel(half[0])
      draw(passes.soft, { uMap: world.texture, uCorners: corners, uDepth: world.depthTexture, uTexel: size, uNearFar: nearFar, uFocus: far, uMost: most, uDark: dark }, half[0])
      draw(passes.spread, { uMap: half[0].texture, uTexel: size, uMost: most }, half[1])
      draw(passes.even, { uMap: half[1].texture, uReach: half[0].texture, uTexel: size, uMost: most }, half[2])
      draw(passes.where, { uMap: half[2].texture, uDepth: world.depthTexture, uTexel: texel(whole), uNearFar: nearFar, uFocus: far, uMost: most }, whole)
      return whole.texture
    },
    dispose: () => [...half, whole].forEach((target) => target.dispose()),
  }
}
```
