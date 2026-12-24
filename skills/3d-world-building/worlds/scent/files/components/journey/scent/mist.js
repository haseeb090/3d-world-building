// The first of it to leave the bottle: a little mist that rises from the neck, curls, and is drawn out
// until it is gone. Each sheet of it is many fine threads laid side by side, so where it folds, or is
// seen edge on, they run together into a bright line. Drawn over the finished picture
// (PICTURE.after): the lens would take it for part of what is far behind it.
import * as THREE from "three"

const [SHEETS, THREADS, STEPS] = [2, 58, 130]

export function threads() {
  const [points, own, corners] = [[], [], []]
  for (let sheet = 0; sheet < SHEETS; sheet++) {
    for (let thread = 0; thread < THREADS; thread++) {
      // Thicker here than there across it, and gone at its edges.
      const x = (thread / (THREADS - 1)) * 2 - 1
      const share = (1 - x ** 4) * (0.55 + 0.3 * Math.sin(x * 9 + sheet * 2) + 0.15 * Math.sin(x * 31 + sheet))
      for (let step = 0; step <= STEPS; step++) {
        const a = points.length / 3
        for (const side of [-1, 1]) {
          points.push(side, step / STEPS, x)
          own.push(sheet, share)
        }
        if (step < STEPS) corners.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
  }
  const made = new THREE.BufferGeometry()
  made.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  made.setAttribute("aOwn", new THREE.Float32BufferAttribute(own, 2))
  made.setIndex(corners)
  return made
}

export const MIST = {
  vertex: /* glsl */ `
precision highp float;
in vec3 position; // which side of the ribbon, how far up it, how far across its sheet
in vec2 aOwn; // which sheet, and how thick this thread is
uniform mat4 projectionMatrix;
uniform mat4 viewMatrix;
uniform vec3 uNeck;
uniform vec2 uPixels;
uniform float uSeconds;
out float vSide;
out float vHigh;
out float vShare;
vec4 goes(float up, float across, float sheet) {
  float h = up * 1.0, t = uSeconds, loose = smoothstep(0.02, 0.40, h);
  // The whole of it leans off to one side and sways.
  vec3 at = vec3(-0.10 * h - 0.40 * h * h, h, -0.10 * h);
  at.x += loose * (0.060 * sin(h * 6.5 - t * 0.80 + sheet * 2.4) + 0.020 * sin(h * 14.0 - t * 1.2 + sheet * 4.0));
  at.z += loose * 0.07 * sin(h * 6.0 - t * 0.75 + 1.0 + sheet * 1.7);
  // Each sheet is wound about its middle, more so the higher it is, and its edges curl over.
  float turn = sheet * 1.7 + 0.5 + h * 3.6 - t * 0.25 + (across * (1.2 + 2.6 * h) + 0.9 * sin(h * 6.0 - t * 0.7 + sheet * 1.3)) * loose;
  float wide = mix(0.052, 0.030, smoothstep(0.0, 0.14, h)) + 0.15 * smoothstep(0.08, 0.9, h);
  at += wide * across * vec3(cos(turn), 0.75 * sin(turn + 0.4) * loose, sin(turn));
  return projectionMatrix * viewMatrix * vec4(uNeck + at, 1.0);
}
void main() {
  vec4 at = goes(position.y, position.z, aOwn.x), next = goes(position.y + 0.004, position.z, aOwn.x);
  vec2 way = (next.xy / next.w - at.xy / at.w) * uPixels;
  way = normalize(way + vec2(0.0, 0.0001));
  float wide = mix(1.2, 2.6, position.y) * max(uPixels.y / 900.0, 1.0);
  at.xy += vec2(-way.y, way.x) * position.x * wide * 2.0 / uPixels * at.w;
  gl_Position = at;
  vSide = position.x;
  vHigh = position.y;
  vShare = aOwn.y;
}
`,
  fragment: /* glsl */ `
precision highp float;
in float vSide;
in float vHigh;
in float vShare;
uniform float uMist;
out vec4 outColor;
void main() {
  float here = (1.0 - vSide * vSide) * vShare * uMist * smoothstep(0.0, 0.10, vHigh) * pow(1.0 - vHigh, 0.9);
  // A little green-gold where it leaves the neck, and white after that.
  outColor = vec4(mix(vec3(0.93, 1.0, 0.76), vec3(1.0), smoothstep(0.0, 0.25, vHigh)), here * 0.13);
}
`,
}
