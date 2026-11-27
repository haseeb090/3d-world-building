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
export default function JourneyShell({ children }) {
  const root = useRef(null)
  const [lite, setLite] = useState(false)

  // Device flags, read after hydration so the server markup matches.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const isLite = window.innerWidth < 768 || (navigator.hardwareConcurrency || 8) <= 4
      setFlags({ lite: isLite, still: window.matchMedia("(prefers-reduced-motion: reduce)").matches })
      setLite(isLite)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div ref={root} className="journey-root">
      <Stage lite={lite} />
      <Loader root={root} />
      {children}
    </div>
  )
}
