"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { ABOUT } from "../journeys/about"
import Pavilion from "../world/Pavilion"
import { ABOUT_COPY } from "./copy"

// Glass, leaves that slide, light off the water and the evening's lamps are this house's own.
const JOURNEY = { ...ABOUT, Scene: Pavilion, sceneMoves: "ride" }

function panel(key) {
  const copy = ABOUT_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className="journey-panel journey-panel--bare journey-panel--title">
        <h1>{copy.title}</h1>
        <div className="column" data-journey-panel={key}>
          <p className="journey-lede">{copy.lede}</p>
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

export default function AboutRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
