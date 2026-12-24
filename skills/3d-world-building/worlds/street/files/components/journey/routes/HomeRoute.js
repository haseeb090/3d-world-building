"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import Evening from "../world/Evening"
import { HOME_COPY } from "./copy"

// Each beat of the ride sets its copy straight on the scene.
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

// The page brings what moves in the street into the scene (world/Evening.js). It casts no shadows of its own.
const JOURNEY = { ...HOME, Scene: Evening, sceneMoves: "ride" }

export default function HomeRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
