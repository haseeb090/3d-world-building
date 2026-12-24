"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useState, useSyncExternalStore } from "react"
import { BACKDROP_PARTS, OVER_PARTS } from "./kits"
import { getJourney, setFlags, setJourney, watchJourney } from "./store"
import { asset } from "./asset"
import "./journey.css"
import Loader from "./Loader"
import { rendererMode } from "./renderer"

// Every page of the ride has its style sheets through this file, in one order: the kits' (kits.js), the
// engine's, the loader's, and then the site's own (app/site.css), which has the last word. A page that asked
// for one of them itself could turn that order round in a production build, and only there.

// Where the scene's own file does not come (a dropped connection, a page older than the last deploy),
// the page goes on without it, as it does where WebGL cannot run.
function NoStage({ onFailure }) {
  useEffect(() => onFailure(), [onFailure])
  return null
}
const Stage = dynamic(() => import("./Stage").catch(() => ({ default: NoStage })), { ssr: false })

// `still`: the ride of a page that shows its picture and never the scene (StillPage.js).
export default function JourneyShell({ children, still = null }) {
  const [mode, setMode] = useState("html")
  // "html" is also what the page says before it has looked: `known` once it has.
  const [known, setKnown] = useState(Boolean(still))
  const fallback = useCallback(() => {
    setFlags({ flat: true })
    setMode("html")
  }, [])
  // The page's ride, once the page has handed it over. A page whose backdrop is a film
  // (journey.film, the film kit) is not drawn by the 3D stage, so a site of films alone never
  // loads it; one that mixes the two keeps the stage from the first page that wants it.
  const journey = useSyncExternalStore(watchJourney, getJourney, () => null) || still
  const film = Boolean(journey?.film)
  const [scene, setScene] = useState(false)
  useEffect(() => {
    if (journey && !film) setScene(true)
  }, [journey, film])

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const updateMotion = () => setFlags({ still: motion.matches })
    const next = still ? "html" : rendererMode()
    setFlags({ lite: next === "lite", flat: next === "html", still: motion.matches })
    setMode(next)
    setKnown(true)
    motion.addEventListener("change", updateMotion)
    return () => motion.removeEventListener("change", updateMotion)
  }, [still])

  // A visitor who leaves the ride's pages for another of the site's, and comes back, begins again.
  useEffect(() => () => setJourney(null), [])

  return (
    // (`data-flat`: the page has looked, and no scene can be drawn on it.)
    <div className="journey-root" data-renderer={mode} data-backdrop={film ? "film" : "scene"} data-flat={known && mode === "html" && !film ? "" : undefined} data-still={still ? "" : undefined}>
      <div className="journey-backdrop" aria-hidden="true">
        {mode !== "html" && scene && <Stage lite={mode === "lite"} onFailure={fallback} />}
        {/* Where WebGL cannot run, a still of the page's opening view (`poster`), behind the copy. */}
        {known && mode === "html" && !film && journey?.poster && <img className="journey-poster" src={asset(journey.poster)} alt="" />}
        {BACKDROP_PARTS.map((Part, index) => (
          <Part key={index} mode={mode} journey={journey} />
        ))}
        {/* A film needs no WebGL: its page may have the loader's cover whatever the renderer. */}
        <Loader enabled={film || mode !== "html"} />
      </div>
      {children}
      {OVER_PARTS.map((Part, index) => (
        <Part key={index} mode={mode} journey={journey} />
      ))}
    </div>
  )
}
