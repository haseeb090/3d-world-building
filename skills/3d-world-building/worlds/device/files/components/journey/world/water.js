// The sea. It is one level sheet at the tide's height, drawn twice over: what stands above it is
// drawn first as it is seen in that sheet, and the sheet then gives it back, bent by its ripples.
//
// The engine's own mirror (mirror.js) keeps one height for good; this one is drawn at whatever
// height the tide stands, so a reflection meets the thing it belongs to at every moment.
import * as THREE from "three"
import { glowHead } from "./glow.js"
import { HAZE_CLOCK } from "./haze"
import { LAMP } from "./shore.js"
import { SEA_GLSL, layerOf } from "./wet.js"

const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)

// What the scene's picture asks of a mirror (Picture.js): `draw` once a picture, before the world.
export function createReflection(scale = 0.75) {
  const uniforms = { uSeen: { value: null }, uSeenDepth: { value: null }, uSeenAt: { value: new THREE.Matrix4() }, uSeenBack: { value: new THREE.Matrix4() }, uSeenOn: { value: 0 } }
  const eye = new THREE.PerspectiveCamera()
  eye.name = "under" // (the moon and the stars are not drawn for it: shore.js)
  const turn = new THREE.Matrix4()
  const [at, to, up] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const plane = new THREE.Plane()
  const [clip, corner] = [new THREE.Vector4(), new THREE.Vector4()]
  let target = null
  const drop = () => {
    target?.depthTexture?.dispose()
    target?.dispose()
  }
  const reflection = {
    uniforms,
    level: 0,
    draw(gl, scene, camera, width, height, off = false) {
      const { level } = reflection
      const [w, h] = [width, height].map((side) => Math.max(16, Math.round(side * scale)))
      if (target?.width !== w || target?.height !== h) {
        drop()
        target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthTexture: new THREE.DepthTexture(w, h) })
        uniforms.uSeen.value = target.texture
        uniforms.uSeenDepth.value = target.depthTexture
      }
      uniforms.uSeenOn.value = 0
      if (off || camera.position.y <= level + 0.01) return
      // The eye as far below the water as the camera is above it, looking up as it looks down.
      turn.extractRotation(camera.matrixWorld)
      at.copy(camera.position)
      to.set(0, 0, -1).applyMatrix4(turn).add(at)
      up.set(0, 1, 0).applyMatrix4(turn)
      at.y = 2 * level - at.y
      to.y = 2 * level - to.y
      up.y = -up.y
      eye.position.copy(at)
      eye.up.copy(up)
      eye.lookAt(to)
      eye.near = camera.near
      eye.far = camera.far
      eye.updateMatrixWorld()
      eye.projectionMatrix.copy(camera.projectionMatrix)
      // What is under the water is cut away (Lengyel's oblique near plane).
      plane.setFromNormalAndCoplanarPoint(up.set(0, 1, 0), to.set(0, level + 0.0003, 0)).applyMatrix4(eye.matrixWorldInverse)
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
      const p = eye.projectionMatrix.elements
      corner.set((Math.sign(clip.x) + p[8]) / p[0], (Math.sign(clip.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14])
      clip.multiplyScalar(2 / clip.dot(corner))
      p[2] = clip.x
      p[6] = clip.y
      p[10] = clip.z + 1
      p[14] = clip.w
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
      turn.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
      uniforms.uSeenAt.value.multiplyMatrices(BIAS, turn)
      uniforms.uSeenBack.value.copy(turn).invert()
      gl.setRenderTarget(target)
      gl.render(scene, eye)
      gl.setRenderTarget(null)
      uniforms.uSeenOn.value = 1
    },
    dispose: drop,
  }
  return reflection
}

const VERTEX = /* glsl */ `
  #include <common>
  #include <fog_pars_vertex>
  varying vec3 vAt;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vAt = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const FRAGMENT = (count) => /* glsl */ `
  #include <common>
  #include <fog_pars_fragment>
  varying vec3 vAt;
  uniform float uRipple;
  uniform sampler2D uSeen;
  uniform highp sampler2D uSeenDepth;
  uniform mat4 uSeenAt;
  uniform mat4 uSeenBack;
  uniform float uSeenOn;
  uniform vec3 uLampAt;
  ${SEA_GLSL}
  ${glowHead(count)}

  vec2 ripple(vec2 p, float span, vec2 drift) { return (texture(uSurfaces, vec3(p / span + drift * uSeconds, uRipple)).xy - 0.5) * uGrain; }

  // What is seen in the water, for one tilt of it. (Quite smooth, the sky leaves its moon out: that has a
  // way of its own over the water, further down.)
  vec3 seenBy(vec2 slope, vec3 eyeTo, float reach, float level) {
    vec3 up = normalize(vec3(slope.x, 1.0, slope.y));
    vec3 way = reflect(eyeTo, up);
    way.y = abs(way.y) + 0.002;
    vec3 seen = vec3(0.0);
    #ifdef SEEN
      if (uSeenOn > 0.5) {
        vec4 place = uSeenAt * vec4(vAt + way * reach, 1.0);
        vec2 uv = place.xy / place.w;
        vec2 out2 = smoothstep(0.0, 0.03, uv) * smoothstep(0.0, 0.03, 1.0 - uv);
        seen = mix(skySeen(way, 0.0), textureLod(uSeen, clamp(uv, 0.002, 0.998), level).rgb, out2.x * out2.y);
      } else seen = screensSeen(skySeen(way, 0.0), vAt, way, 0.05 + 0.006 * distance(vAt, cameraPosition));
    #else
      seen = screensSeen(skySeen(way, 0.0), vAt, way, 0.05 + 0.006 * distance(vAt, cameraPosition));
    #endif
    return seen;
  }

  // The way a light lays over the water: all the ripples that tip it to the eye.
  float wayOf(vec3 light, vec3 eyeTo, vec2 toward, vec2 slope, float stray, float wide) {
    vec3 between = normalize(light - eyeTo);
    vec2 off = between.xz / max(between.y, 0.05) - slope * 2.2;
    float down = dot(off, toward) / 0.064, aside = (dot(off, vec2(-toward.y, toward.x)) + stray) / wide;
    float path = exp(-0.5 * (down * down + aside * aside)) + 0.8 * exp(-4.0 * down * down - 1.1 * aside * aside);
    return path * (0.02 + 0.98 * pow(1.0 - clamp(dot(between, light), 0.0, 1.0), 5.0));
  }

  void main() {
    vec3 eyeTo = vAt - cameraPosition;
    float far = length(eyeTo);
    eyeTo /= far;
    vec2 p = vAt.xz;

    // A still night: long low swell, a skin of small ripples that comes and goes in patches.
    vec2 slope = vec2(0.0035 * 0.9 * cos(p.x * 0.9 + p.y * 1.7 - uSeconds * 0.8) - 0.0025 * 1.9 * cos(p.x * -1.9 + p.y * 0.8 - uSeconds * 1.13), 0.0035 * 1.7 * cos(p.x * 0.9 + p.y * 1.7 - uSeconds * 0.8) + 0.0025 * 0.8 * cos(p.x * -1.9 + p.y * 0.8 - uSeconds * 1.13));
    float patches = 0.5 + 1.6 * dot(ripple(p, 61.0, vec2(0.0016, 0.0011)), vec2(0.8, 0.6));
    float stir = mix(0.35, 1.5, smoothstep(0.2, 0.8, patches));
    slope += ripple(p, 5.2, vec2(0.012, 0.017)) * 0.05 * stir;
    slope += ripple(p.yx, 1.7, vec2(-0.03, 0.022)).yx * 0.032 * stir;
    slope += ripple(p * mat2(0.8, 0.6, -0.6, 0.8), 17.0, vec2(0.004, -0.006)) * 0.06;
    // What is too small to draw this far off still scatters what is seen in it, up and down most.
    float loose = (0.004 + 0.03 * smoothstep(3.0, 60.0, far)) * mix(0.6, 1.4, smoothstep(0.2, 0.8, patches));
    slope *= 1.0 - 0.6 * smoothstep(30.0, 300.0, far);

    float reach = 40.0;
    #ifdef SEEN
      if (uSeenOn > 0.5) {
        // How far off the thing seen here is: near its foot a reflection hardly moves.
        vec4 place = uSeenAt * vec4(vAt, 1.0);
        vec2 uv = place.xy / place.w;
        float deep = textureLod(uSeenDepth, uv, 0.0).r;
        vec4 found = uSeenBack * vec4(vec3(uv, deep) * 2.0 - 1.0, 1.0);
        if (deep < 0.99999) reach = clamp(distance(found.xyz / found.w, vAt), 0.02, 40.0); // (or it is the sky)
      }
    #endif
    vec2 toward = normalize(eyeTo.xz);
    vec3 seen = vec3(0.0);
    float weigh = 0.0;
    float level = clamp(log2(1.0 + loose * reach / (reach + far) * 260.0), 0.0, 4.0);
    for (int i = -3; i <= 3; i++) {
      float k = exp(-float(i * i) * 0.24);
      seen += k * seenBy(slope + toward * loose * float(i) * 0.62, eyeTo, reach, level);
      weigh += k;
    }
    seen /= weigh;

    vec3 up = normalize(vec3(slope.x, 1.0, slope.y));
    float faces = clamp(-dot(up, eyeTo), 0.0, 1.0);
    faces = sqrt(faces * faces + loose * loose * 2.0);
    float give = 0.02 + 0.98 * pow(1.0 - faces, 5.0);
    // The screen's light goes a little way into the water, and the water glows with it.
    vec3 lit = screenLight(vAt, vec3(0.0, 1.0, 0.0)) * vec3(0.004, 0.02, 0.019);
    gl_FragColor = vec4(seen * give + lit * (1.0 - give), give);
    // The moon's way. Where something stands before it the water gives that back, and not the moon.
    vec2 flake = ripple(vec2(p.x * 0.5, p.y), 2.1, vec2(0.004, 0.012)), glint = ripple(vec2(p.x * 0.6, p.y), 0.74, vec2(-0.012, 0.02));
    float comb = clamp(0.85 + 5.5 * flake.y + 4.0 * glint.y, 0.0, 3.0);
    // Near by each ripple is seen for itself: few of them turn the moon this way, and those shine.
    float close = 1.0 - smoothstep(6.0, 16.0, far);
    #ifdef SEEN
      comb = mix(comb, comb * comb * comb * 0.3, close);
    #else
      comb *= 1.0 - close; // (with nothing drawn in the water, what stands in its way is not known)
    #endif
    vec3 shining = vec3(0.64, 0.92, 0.98) * 0.52 * wayOf(uBayMoon, eyeTo, toward, slope, 0.16 * flake.x, 0.046) * comb * smoothstep(0.0, 0.05, uBayMoon.y) * smoothstep(12.0, 30.0, reach);
    #ifndef SEEN
      // The buoy's lamp has its way too, where no mirror shows it: as far as the stones, which hide it.
      shining += vec3(1.0, 0.34, 0.05) * 0.7 * wayOf(normalize(uLampAt - vAt), eyeTo, toward, slope, 0.06 * flake.x, 0.014) * comb * step(uLampAt.z, vAt.z) * (1.0 - smoothstep(-4.4, -2.4, vAt.z));
    #endif
    #ifdef USE_FOG
      // (Laid over what is under it, the haze has to close over that as well.)
      float clear = gl_FragColor.a;
      #include <fog_fragment>
      gl_FragColor.a = 1.0 - (1.0 - clear) * (1.0 - fogFactor);
    #endif
    // At its far edge the sea is seen along its face, and gives back the foot of the sky.
    gl_FragColor = mix(gl_FragColor, vec4(skySeen(normalize(vec3(eyeTo.x, 0.0, eyeTo.z)), 0.0) * 0.62, 1.0), smoothstep(70.0, 560.0, far));
    gl_FragColor.rgb += shining;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function createWater(tide, glow, count, reflection) {
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT(count),
    defines: reflection ? { SEEN: 1 } : {},
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), tide, glow.uniforms, reflection?.uniforms, { uRipple: { value: layerOf("ripple") }, uLampAt: { value: new THREE.Vector3(...LAMP) }, journeyClock: HAZE_CLOCK }),
    fog: true,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
  })
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), material)
  sheet.frustumCulled = false
  sheet.renderOrder = 6 // over the screens, which it may stand in front of
  return sheet
}
