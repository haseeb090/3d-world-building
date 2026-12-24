// The needles of a tree one stands near. A spray is one triangle (woods.js); here it is cut into
// needles that lean out from its middle, and where they would be finer than a dot they run together
// again, so that a wood neither glitters nor grows thin with distance. (Where on its spray a point
// is comes in `aUv`, which a tree has no other use for.)
// `material`: the one the scene gave the tree, `[many, full]` what its geometry asks for.
export function needled(material, [many, full]) {
  if (material.userData.needled) return
  material.userData.needled = true
  const { onBeforeCompile: own, customProgramCacheKey: key } = material
  material.alphaToCoverage = true
  material.onBeforeCompile = (shader, gl) => {
    own.call(material, shader, gl)
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\n  varying vec2 vSpray;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vSpray = aUv;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n  varying vec2 vSpray;")
      .replace("#include <opaque_fragment>", `
  float sprayRim = abs(vSpray.y) / max(1.0 - vSpray.x, 0.001);
  float sprayRun = vSpray.x * ${many.toFixed(1)} - abs(vSpray.y) * ${(many * 0.24).toFixed(1)};
  float spraySoft = max(fwidth(vSpray.x) * ${many.toFixed(1)}, 0.001);
  float sprayWide = mix(1.25, ${full.toFixed(2)}, smoothstep(0.0, 0.9, sprayRim));
  float sprayOpen = clamp((sprayWide - abs(fract(sprayRun) * 2.0 - 1.0)) / (spraySoft * 2.0) + 0.5, 0.0, 1.0);
  sprayOpen = mix(sprayOpen, clamp(sprayWide * 1.15, 0.0, 1.0), smoothstep(0.3, 0.7, spraySoft));
  if (sprayOpen < 0.06) discard;
  diffuseColor.a = sprayOpen;
  #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => `${key.call(material)}-needles-${many}-${full}`
  material.needsUpdate = true
}
