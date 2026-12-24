// What the graphics card draws for itself once, as a scene loads: what things are made of (surfaces.js),
// the noise clouds are cut from (shared/clouds.js), a design's own marble or its map of the land.
//
// A shader that is drawn with at once holds the whole page while the browser builds it, and a few
// long ones, one after another, are seconds of that. So every material in `scene` is handed over
// first, to be built side by side in the background while the loader moves, and `draw` is called when
// they are ready. The first picture waits for it as it does for a file (holdAsset in the store).
// `into` is a picture it draws: thrown away before that (`dispose`), nothing is drawn. Gives back a promise
// that is kept either way, for throwing away what was only needed for the drawing.
//
// A drawing that costs seconds all the same is mostly one long function worked out many times over in
// one shader, once for every neighbour of a point: draw what it gives into a picture of its own, and
// read the neighbours from there.
import { Camera, WebGLRenderTarget } from "three"
import { holdAsset } from "../store.js"

const FLAT = new Camera()
const ANY = new WebGLRenderTarget(1, 1) // (three writes a shader for where it is drawn: the screen, or a picture)

export function drawOnce(gl, scene, draw = () => {}, into = null) {
  const arrived = holdAsset()
  let gone = false
  into?.addEventListener("dispose", () => (gone = true))
  const before = gl.getRenderTarget()
  gl.setRenderTarget(ANY)
  const built = gl.compileAsync(scene, FLAT)
  gl.setRenderTarget(before)
  return built.then(() => {
    if (gone) return
    const before = gl.getRenderTarget()
    draw()
    gl.setRenderTarget(before)
  }).finally(arrived)
}

// What a design draws beside the world, on its way or on every picture: a mask, a net of light, steam
// laid over the rest. The stage hands these over with the world itself before the first picture and at
// each new page (Stage.js), or the first drawing with them would hold the page. `onScreen` for what is
// drawn over the finished picture (PICTURE.after): three writes another shader for that. A function in
// place of a scene is called then, and may give back a scene. Returns what takes it out again:
//
//   useEffect(() => buildAhead(scene), [scene])
export const AHEAD = new Map()
export function buildAhead(scene, onScreen = false) {
  AHEAD.set(scene, onScreen)
  return () => AHEAD.delete(scene)
}
