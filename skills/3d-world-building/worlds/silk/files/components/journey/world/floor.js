// The polished floor of the lighter picture, which has no mirror (mirror.js). What stands on the
// floor is drawn once more, as the eye sees it in the polish: a point goes where the way from the
// eye to its mirror image crosses the floor, so whatever stands in front hides it as it hides the
// floor. A material asks for that with `defines: { FLOOR: "" }`.
export const FLOOR = /* glsl */ `
  #ifdef FLOOR
    #define EYE vec3(cameraPosition.x, -cameraPosition.y, cameraPosition.z)
    // Drawn a millimetre above the floor, and the nearer the image the higher, to keep them in
    // order; but never as high as cloth that lies flat on the floor.
    vec3 drawnAt(vec3 at) {
      vec3 way = vec3(at.x, -at.y, at.z) - cameraPosition;
      float up = max(at.y, 0.0);
      float above = min(0.0014, 0.0003 + 0.3 * up) / (1.0 + 0.04 * length(way));
      return cameraPosition + way * (cameraPosition.y - above) / (cameraPosition.y + up);
    }
    // How much of it black polished stone gives back: little underfoot, most of it far off.
    float given(vec3 at) {
      float steep = clamp((cameraPosition.y + at.y) / distance(EYE, at), 0.0, 1.0);
      return (0.24 + 0.5 * pow(1.0 - steep, 5.0)) / (1.0 + 0.04 * at.y);
    }
  #else
    #define EYE cameraPosition
    vec3 drawnAt(vec3 at) { return at; }
    float given(vec3 at) { return 1.0; }
  #endif
`
