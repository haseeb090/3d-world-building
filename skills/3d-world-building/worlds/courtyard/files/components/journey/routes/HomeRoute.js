"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import Garden from "../world/Garden"
import { HOME_COPY } from "./copy"

// The page brings what moves in the garden into the scene (world/Garden.js).
const RIDE = { ...HOME, Scene: Garden, sceneMoves: "ride" }

// Every beat sets its words along the foot of the window: the line first, then what it means.
function panel(key) {
  const copy = HOME_COPY[key]
  const [title, words, link] = Array.isArray(copy) ? copy : [copy.title, copy.lede]
  const Title = Array.isArray(copy) ? "h2" : "h1"
  return (
    <div className={`journey-panel journey-panel--${Title === "h1" ? "bare journey-panel--hero" : "sheet"}`} data-journey-panel={key}>
      <Title id={Title === "h1" ? "journey-title" : undefined}>{title}</Title>
      <div className="garden-words">
        <p>{words}</p>
        {link && <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>}
      </div>
    </div>
  )
}

export default function HomeRoute() {
  return <JourneyPage journey={RIDE} panel={panel} />
}
