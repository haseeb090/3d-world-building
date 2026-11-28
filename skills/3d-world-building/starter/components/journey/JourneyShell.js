"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"
import { setFlags } from "./store"
import "./journey.css"
import Loader from "./Loader" // after journey.css: its stylesheet comes after the ride's

const Stage = dynamic(() => import("./Stage"), { ssr: false })

// What every page of the ride stands in: the one scene, kept running from page to page, and the
// cloud (Loader) it comes up through on first load and that closes over it while the next page
// is fetched. Each page then hands the scene its own journey (JourneyPage), and the scene cuts to
// it under the cloud.
// A browser drawing WebGL without a graphics card (no driver, a blocked one, a remote desktop, a
// page-speed test) does every pixel on the processor: it gets the light scene from the start.
function drawsInSoftware() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2")
    if (!gl) return false
    const info = gl.getExtension("WEBGL_debug_renderer_info")
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension("WEBGL_lose_context")?.loseContext()
    return /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic|\bwarp\b/i.test(name)
  } catch {
    return false
  }
}

export default function JourneyShell({ children }) {
  const root = useRef(null)
  // null until the device has been looked at: the canvas is made once, and what it is made with
  // (antialiasing, shadows) cannot be changed after.
  const [lite, setLite] = useState(null)

  // Device flags, read after hydration so the server markup matches.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const isLite = window.innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4 || drawsInSoftware()
      setFlags({ lite: isLite, still: window.matchMedia("(prefers-reduced-motion: reduce)").matches })
      setLite(isLite)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div ref={root} className="journey-root">
      {lite !== null && <Stage lite={lite} />}
      <Loader root={root} />
      {children}
    </div>
  )
}
