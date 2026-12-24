"use client"

import JourneyPage from "../JourneyPage"
import { ABOUT } from "../journeys/about"
import Vault from "../world/Vault"
import { ABOUT_COPY } from "./copy"
import { Beat } from "./Beat"

const RIDE = { ...ABOUT, Scene: Vault, sceneMoves: "ride" }

function panel(key) {
  const copy = ABOUT_COPY[key]
  if (Array.isArray(copy)) return <Beat name={key} copy={copy} />
  return (
    <div className="journey-panel journey-panel--bare journey-panel--title" data-journey-panel={key}>
      <h1>{copy.title}</h1>
      {copy.words.map((words, index) => <p key={index} className="journey-lede">{words}</p>)}
    </div>
  )
}

export default function AboutRoute() {
  return <JourneyPage journey={RIDE} panel={panel} />
}
