// The great curtain: two halves on one rail. Nothing is simulated. A half is a grid, and one function
// says where each point of it hangs: the cloth is as long as it was, so the closer it is gathered the
// deeper its folds; the rail leads, and the hem comes after (Palace.js keeps how far each has come).
import { OPEN, STAGE } from "./world"

export const CURTAIN = { z: -32.15, top: 8.3, wide: 5.75, drawn: 1.45, cloth: 11.6, folds: 15 }
const n = (value) => value.toFixed(5)
const { z, top, wide, drawn, cloth, folds } = CURTAIN

export const HUNG = /* glsl */ `
  uniform vec4 uDrawn; // how far aside at the rail, half way down and at the hem; the clock
  const float DROP = ${n(top - STAGE - 0.03)};
  // s runs from the wall to the middle of the stage, v from the rail to the hem.
  vec3 hungAt(float s, float v, float side) {
    float a = 1.0 - v;
    float aside = clamp(uDrawn.x * a * a + (4.0 * uDrawn.y - uDrawn.x - uDrawn.z) * a * v + uDrawn.z * v * v, 0.0, 1.04);
    float span = mix(${n(wide)}, ${n(drawn)}, aside);
    float one = span / ${n(folds)};
    float deep = 0.235 * sqrt(max(${n((cloth / folds) ** 2)} - one * one, 0.0));
    float tight = smoothstep(0.3, 1.4, deep / one);
    float seed = side * 1.7;
    float turns = ${n(folds)} * (s + 0.022 * sin(6.2831853 * (1.31 * s + seed)) + 0.009 * sin(6.2831853 * (3.1 * s + 2.7 * seed)));
    float angle = 6.2831853 * turns + v * 0.9 * sin(turns * 0.83 + 4.0 * seed);
    // Pinched at the rail, full below, and never two folds alike.
    float amp = deep * (0.86 + 0.2 * sin(turns * 1.27 + 5.0 * seed)) * mix(0.62, 1.0, smoothstep(0.0, 0.16, v));
    float breath = 0.018 * v * v * sin(turns * 0.4 - 0.42 * uDrawn.w + seed) * (1.0 - 0.6 * tight);
    return vec3(
      side * (${n(OPEN.half + 0.32)} - span * s + one * 0.16 * tight * sin(2.0 * angle)),
      ${n(top)} - v * DROP,
      ${n(z)} + amp * (sin(angle) + 0.18 * a * sin(2.0 * angle + seed)) + breath
    );
  }
`
