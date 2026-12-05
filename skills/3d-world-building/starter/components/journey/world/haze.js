// The air. three.js fogs a thing by how far off it is and nothing else, which gives a world an
// even grey veil. Here the same fog also lies low: it is thick along the ground and thins with
// height (`mist`), so hills stand out of it and the feet of far things are lost in it; and it
// takes the sun's colour in the direction the light comes from (`sunHaze`), as real haze does at
// either end of a day. And the low air is not even: it lies in banks that drift slowly over the
// ground and the water, thick here and almost clear there, so at `mist` 3 and more a morning's
// mist is seen lying in the hollows and moving. All of it is worked out for every pixel, with
// no further pass.
//
// It is written into three.js's own fog, so everything drawn with a three.js material takes it:
// the world, its water, a kit's products, the owner's models. `installHaze` is called once, by
// the scene, before anything is compiled.
//
//   SETTING.mist      how much thicker the air is along the ground than the fog alone makes it
//                     (0 none, 1 the default for open country, 3 a misty morning)
//   SETTING.mistTop   metres above `floor` by which it has thinned to about a third (14). Its
//                     banks are about twelve times that across.
//   SETTING.sunHaze   how far the haze takes the sun's colour toward the sun (0 to 1; 0.5)
import * as THREE from "three"

const number = (value) => Number(value).toFixed(4)

// The scene's clock in seconds, for the drift of the banks. One array shared by every material
// three.js makes (it copies a uniform's number for each material, and shares an array).
export const HAZE_CLOCK = { value: new Float32Array(1) }

export function hazeChunks({ mist = 1, mistTop = 14, sunHaze = 0.5, floor = 0 } = {}) {
  return {
    fog_pars_vertex: /* glsl */ `#ifdef USE_FOG
  varying float vFogDepth;
  varying vec3 vFogRay;
#endif`,
    // From the camera to the point, in the world's own directions: the view matrix turns and
    // moves and does nothing else, so its turn is undone by its transpose.
    fog_vertex: /* glsl */ `#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vFogRay = mvPosition.xyz * mat3( viewMatrix );
#endif`,
    fog_pars_fragment: /* glsl */ `#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vFogRay;
  #ifdef FOG_EXP2
    uniform float fogDensity;
    uniform float journeyClock[ 1 ];
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif`,
    fog_fragment: /* glsl */ `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
    #if ${mist > 0 ? 1 : 0}
      // How thick the low air is, averaged along the line of sight (it thins with height by
      // exp(-h / top), which adds up along a line to the bracket below).
      float journeyTop = ${number(Math.max(0.01, mistTop))};
      float journeyFrom = max( cameraPosition.y - ${number(floor)}, - 2.0 * journeyTop ) / journeyTop;
      float journeyTo = max( cameraPosition.y + vFogRay.y - ${number(floor)}, - 2.0 * journeyTop ) / journeyTop;
      float journeySpan = journeyTo - journeyFrom;
      float journeyLow = abs( journeySpan ) > 0.001 ? ( exp( - journeyFrom ) - exp( - journeyTo ) ) / journeySpan : exp( - journeyFrom );
      // It lies in banks, read where the thing seen stands, and they drift at a slow walk.
      vec2 journeyOver = ( cameraPosition.xz + vFogRay.xz + journeyClock[ 0 ] * vec2( 0.5, 0.3 ) ) * ${number(Math.PI / (12 * Math.max(0.01, mistTop)))};
      float journeyBank = 0.5 + 0.5 * sin( journeyOver.x + 1.2 * sin( journeyOver.y * 0.63 + journeyClock[ 0 ] * 0.013 ) ) * sin( journeyOver.y * 0.81 + 1.0 * sin( journeyOver.x * 0.47 ) );
      journeyLow *= mix( 1.0, 3.0 * journeyBank * journeyBank, 0.85 );
      fogFactor = 1.0 - ( 1.0 - fogFactor ) * exp( - ${number(mist * 0.45)} * fogDensity * length( vFogRay ) * journeyLow );
    #endif
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  vec3 journeyFog = fogColor;
  #if ${sunHaze > 0 ? 1 : 0} && NUM_DIR_LIGHTS > 0 && ( defined( STANDARD ) || defined( TOON ) || defined( PHONG ) || defined( LAMBERT ) )
    // Toward the sun the haze is lit by it. (Only a lit material knows where the sun is.)
    vec3 journeySun = directionalLights[ 0 ].color;
    float journeyBright = max( journeySun.r, max( journeySun.g, journeySun.b ) );
    float journeyToward = pow( max( dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ), 0.0 ), 5.0 );
    journeyFog += journeySun / max( journeyBright, 0.001 ) * min( journeyBright, 1.0 ) * journeyToward * ${number(sunHaze * 0.4)};
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, journeyFog, fogFactor );
#endif`,
  }
}

// Idempotent: a second call with other settings writes those (one site has one world).
export function installHaze(setting) {
  Object.assign(THREE.ShaderChunk, hazeChunks(setting))
  for (const lib of Object.values(THREE.ShaderLib)) if (lib.uniforms?.fogColor) lib.uniforms.journeyClock = HAZE_CLOCK
}
