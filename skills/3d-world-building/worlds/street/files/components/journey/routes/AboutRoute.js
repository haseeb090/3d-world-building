"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { ABOUT } from "../journeys/about"
import Evening from "../world/Evening"
import { ABOUT_COPY } from "./copy"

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

// The page brings what moves in the street into the scene (world/Evening.js). It casts no shadows of its own.
const JOURNEY = { ...ABOUT, Scene: Evening, sceneMoves: "ride" }

export default function AboutRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
