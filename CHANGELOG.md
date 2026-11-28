# Changelog

## 0.2.0

Worlds that move, and a faster engine.

- **Air** (`AIR` in a world file): dust, snow, rain, leaves, fireflies, embers and bubbles. Each
  set is one draw call of points moved on the GPU from the scene's clock, in a box that goes
  with the camera; fireflies come out as night falls; half are drawn on a machine that cannot
  keep up; all of it holds still for reduced motion.
- **Moving water** (`waves` on a sheet): ripples in the light, the sky of the hour given back
  toward the horizon, and a sea that calms with distance so it never shimmers into stripes.
- Every example world now has one or the other: seed over the valley, maple leaves on the
  temple path, dust in the cafe's window light, a lively harbour, rain on the night street.
- **Shadows are kept at rest.** The sun's shadow map is drawn again only when something it
  depends on changes. The same pixels, without drawing the whole world twice a picture.
- **A display held to thirty a second is no longer taken for a slow machine.** On an iPhone in
  Low Power Mode, or a browser saving energy, the scene used to lose its detail and then its
  sharpness for nothing.
- **A browser with no graphics card gets the light scene from the start**, and the light-scene
  decision is made before the canvas exists, so antialiasing really is off where it should be.
- The performance guide covers load scores (LCP, lab versus field), models and textures
  (meshopt, KTX2), bloom, and what was looked at and left (WebGPU, workers, drei's monitors).
- Companion skills: the skill names impeccable, and any other design skill, for the page layer
  over the world.
- A Codex card for the skill (`agents/openai.yaml`), a new icon, and a README with a banner, a
  real ride captured from the example worlds, and the six worlds as single frames.

## 0.1.0

The first version.

- The skill: interview, world ideas, world design, architecture, performance, measuring, review
  and shipping.
- A scaffolder and a starter app: the engine (one scene kept running across pages, paced to
  what is on screen), a builder for any shape, terrain from functions, instanced scatter,
  three shading styles, one theme file for every colour, the light and the fonts.
- Six example worlds, each of a different kind: `valley` (open country), `temple` (buildings and
  gardens), `cafe` (an interior), `harbour` (land meeting water), `street` (a place at night),
  `orbit` (no ground at all).
- Parts that give light of their own (`glow`) and parts coloured point by point (`paint`).
- Seven placeholder themes, among them one for night and one with a single hand-written look.
- Capture, check and measure scripts.
