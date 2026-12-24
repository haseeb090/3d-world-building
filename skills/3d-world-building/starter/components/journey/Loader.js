"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import Mark from "@/components/brand/Mark"
import { site } from "@/data/site"
import { getReady, watchReady } from "./store"
import "./loader.css"

// The mark belongs to the scenery. It starts only after a usable context was found and
// gives up even in a background tab, where the renderer may never receive a frame.
export default function Loader({ enabled }) {
  const ready = useSyncExternalStore(watchReady, getReady, () => false)
  const [waiting, setWaiting] = useState(false)
  const opened = useRef(false)
  useEffect(() => {
    if (ready) opened.current = true
    if (!enabled || ready) {
      setWaiting(false)
      return
    }
    // A film's page is sent with the film's first picture on it (the film kit's FilmPoster.js): opened
    // there, a site has something to show from the start, and a cover would only take it away.
    if (!opened.current && document.querySelector(".journey-film-poster")) return
    setWaiting(true)
    const timeout = setTimeout(() => setWaiting(false), 7000)
    return () => clearTimeout(timeout)
  }, [enabled, ready])

  return (
    <div className="journey-loader" data-phase={enabled && !ready && waiting ? "wait" : "off"} aria-hidden="true">
      <div className="journey-loader__status">
        <Mark className="journey-loader__mark" />
        <span>{site.loader}</span>
      </div>
    </div>
  )
}
