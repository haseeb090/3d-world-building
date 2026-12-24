"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import Orbit from "../world/Orbit"
import { HOME_COPY } from "./copy"

// The planet, the stars, the wings and the ring that reaches out are this world's own (world/Orbit.js).
const JOURNEY = { ...HOME, Scene: Orbit, sceneMoves: "ride" }

// The home page: one panel of copy a beat, keyed like the journey's beats (copy.js). Real HTML,
// so search engines and screen readers read the same page the visitor rides through.
function panel(key) {
  const copy = HOME_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className={`journey-panel journey-panel--${copy.sheet ? "sheet" : "bare"} journey-panel--hero`} data-journey-panel={key}>
        <h1 id="journey-title">{copy.title}</h1>
        <p className="journey-lede">{copy.lede}</p>
        {copy.action && (
          <div className="journey-actions">
            <Link href={copy.action[1]} className="primary-button">{copy.action[0]}</Link>
          </div>
        )}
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
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
