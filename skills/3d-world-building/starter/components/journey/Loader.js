"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import Mark from "@/components/brand/Mark"
import { site } from "@/data/site"
import { getReady, watchReady } from "./store"
import "./loader.css"

// The mark belongs to the scenery. It starts only after a usable context was found and
// gives up even in a background tab, where the renderer may never receive a frame.
export default function Loader({ enabled }) {
  const ready = useSyncExternalStore(watchReady, getReady, () => false)
  const [waiting, setWaiting] = useState(false)
  useEffect(() => {
    if (!enabled || ready) {
      setWaiting(false)
      return
    }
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
