// A renderer whose name says the browser draws on the processor: no graphics card to give the work to.
export const DRAWN_ON_THE_PROCESSOR = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic|\bwarp\b/i

// Whether the lighter picture should also go without what is worked out for every pixel (the
// shade where things meet, the air lying low, light seen in the air): with no graphics card each of those is the
// processor's own work, and it has none to spare. Asking for `?render=lite` by name gives the
// lighter picture as a phone has it, so that one can be looked at and timed on any machine.
export function plainPicture(gl) {
  try {
    const info = gl.getExtension("WEBGL_debug_renderer_info")
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    return DRAWN_ON_THE_PROCESSOR.test(name) && new URLSearchParams(window.location.search).get("render") !== "lite"
  } catch {
    return false
  }
}

// Check for a context even on small devices. A software renderer can still draw the lite
// scene. Without a context the server-rendered page already has its themed background.
export function rendererMode() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2")
    if (!gl) return "html"
    const info = gl.getExtension("WEBGL_debug_renderer_info")
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    const software = DRAWN_ON_THE_PROCESSOR.test(name)
    gl.getExtension("WEBGL_lose_context")?.loseContext()
    // `?render=full` or `?render=lite` in the address asks for one picture or the other: to see
    // the full picture on a machine that would be given the lighter one, or the other way about.
    const asked = new URLSearchParams(window.location.search).get("render")
    if (asked === "full" || asked === "lite") return asked
    return software || window.innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4 ? "lite" : "full"
  } catch {
    return "html"
  }
}
