"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useState } from "react"
import { setFlags } from "./store"
import "./journey.css"
import Loader from "./Loader"

const Stage = dynamic(() => import("./Stage"), { ssr: false })

// Check for a context even on small devices. A software renderer can still draw the lite
// scene. Without a context the server-rendered page already has its themed background.
function rendererMode() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2")
    if (!gl) return "html"
    const info = gl.getExtension("WEBGL_debug_renderer_info")
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    const software = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic|\bwarp\b/i.test(name)
    gl.getExtension("WEBGL_lose_context")?.loseContext()
    return software || window.innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4 ? "lite" : "full"
  } catch {
    return "html"
  }
}

export default function JourneyShell({ children }) {
  const [mode, setMode] = useState("html")
  const fallback = useCallback(() => setMode("html"), [])

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const updateMotion = () => setFlags({ still: motion.matches })
    const next = rendererMode()
    setFlags({ lite: next === "lite", still: motion.matches })
    setMode(next)
    motion.addEventListener("change", updateMotion)
    return () => motion.removeEventListener("change", updateMotion)
  }, [])

  return (
    <div className="journey-root" data-renderer={mode}>
      <div className="journey-backdrop" aria-hidden="true">
        {mode !== "html" && <Stage lite={mode === "lite"} onFailure={fallback} />}
        <Loader enabled={mode !== "html"} />
      </div>
      {children}
    </div>
  )
}
