"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import Motes from "../world/Motes"
import { HOME_COPY } from "./copy"

HOME.Scene = Motes

// The home page: one panel of copy a beat, keyed like the journey's beats (copy.js). Real HTML,
// so search engines and screen readers read the same page the visitor rides through.
function panel(key) {
  const copy = HOME_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className="journey-panel journey-panel--bare journey-panel--hero" data-journey-panel={key}>
        <h1 id="journey-title">{copy.title}</h1>
        <p className="journey-lede">{copy.lede}</p>
      </div>
    )
  }
  const [title, words, link] = copy
  return (
    <div className="journey-panel journey-panel--sheet" data-journey-panel={key}>
      <h2>{title}</h2>
      <p>{words}</p>
      {link && <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>}
    </div>
  )
}

export default function HomeRoute() {
  return <JourneyPage journey={HOME} panel={panel} />
}
