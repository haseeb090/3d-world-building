"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import Pavilion from "../world/Pavilion"
import { HOME_COPY } from "./copy"

// Glass, leaves that slide, light off the water and the evening's lamps are this house's own.
const JOURNEY = { ...HOME, Scene: Pavilion, sceneMoves: "ride" }

// The home page: one panel of copy a beat, keyed like the journey's beats (copy.js). Real HTML,
// so search engines and screen readers read the same page the visitor rides through. The panel is
// the whole window; its words stand in a column, and that is what the picture is darkened behind
// (`data-journey-panel`).
function panel(key) {
  const copy = HOME_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className="journey-panel journey-panel--bare journey-panel--hero">
        <h1 id="journey-title">{copy.title}</h1>
        <div className="column" data-journey-panel={key}>
          <p className="journey-lede">{copy.lede}</p>
          <Link href={copy.action[1]} className="primary-button">{copy.action[0]}</Link>
        </div>
      </div>
    )
  }
  const [title, words, link] = copy
  return (
    <div className="journey-panel journey-panel--sheet">
      <h2>{title}</h2>
      <div className="column" data-journey-panel={key}>
        <p>{words}</p>
        {link && <Link href={link[1]} className="text-link">{link[0]}</Link>}
      </div>
    </div>
  )
}

export default function HomeRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
