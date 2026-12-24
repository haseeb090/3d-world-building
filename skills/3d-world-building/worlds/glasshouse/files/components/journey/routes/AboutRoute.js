"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { ABOUT } from "../journeys/about"
import Palmhouse from "../world/Palmhouse"
import { ABOUT_COPY } from "./copy"

// The scene's own parts (its glass, its water, the mist and the lily) go with the ride.
const JOURNEY = { ...ABOUT, Scene: Palmhouse, sceneMoves: "ride" }

function panel(key) {
  const copy = ABOUT_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className={`journey-panel journey-panel--${copy.sheet ? "sheet" : "bare"} journey-panel--title`} data-journey-panel={key}>
        <h1>{copy.title}</h1>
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

export default function AboutRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
