"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useState, useSyncExternalStore } from "react"
import { BACKDROP_PARTS, OVER_PARTS } from "./kits"
import { getJourney, setFlags, watchJourney } from "./store"
import { asset } from "./asset"
import "./journey.css"
import Loader from "./Loader"
import { rendererMode } from "./renderer"

const Stage = dynamic(() => import("./Stage"), { ssr: false })

export default function JourneyShell({ children }) {
  const [mode, setMode] = useState("html")
  // "html" is also what the page says before it has looked: `known` once it has.
  const [known, setKnown] = useState(false)
  const fallback = useCallback(() => setMode("html"), [])
  // The page's ride, once the page has handed it over. A page whose backdrop is a film
  // (journey.film, the film kit) is not drawn by the 3D stage, so a site of films alone never
  // loads it; one that mixes the two keeps the stage from the first page that wants it.
  const journey = useSyncExternalStore(watchJourney, getJourney, () => null)
  const film = Boolean(journey?.film)
  const [scene, setScene] = useState(false)
  useEffect(() => {
    if (journey && !film) setScene(true)
  }, [journey, film])

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const updateMotion = () => setFlags({ still: motion.matches })
    const next = rendererMode()
    setFlags({ lite: next === "lite", still: motion.matches })
    setMode(next)
    setKnown(true)
    motion.addEventListener("change", updateMotion)
    return () => motion.removeEventListener("change", updateMotion)
  }, [])

  return (
    <div className="journey-root" data-renderer={mode} data-backdrop={film ? "film" : "scene"}>
      <div className="journey-backdrop" aria-hidden="true">
        {mode !== "html" && scene && <Stage lite={mode === "lite"} onFailure={fallback} />}
        {/* Where WebGL cannot run, a still of the page's opening view (`poster`), behind the copy. */}
        {known && mode === "html" && !film && journey?.poster && <img className="journey-poster" src={asset(journey.poster)} alt="" />}
        {BACKDROP_PARTS.map((Part, index) => (
          <Part key={index} mode={mode} journey={journey} />
        ))}
        {/* A film needs no WebGL, so its page has the loader's cover whatever the renderer. */}
        <Loader enabled={film || mode !== "html"} />
      </div>
      {children}
      {OVER_PARTS.map((Part, index) => (
        <Part key={index} mode={mode} journey={journey} />
      ))}
    </div>
  )
}
