"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { ABOUT } from "../journeys/about"
import Garden from "../world/Garden"
import { ABOUT_COPY } from "./copy"

const RIDE = { ...ABOUT, Scene: Garden, sceneMoves: "ride" }

function panel(key) {
  const copy = ABOUT_COPY[key]
  const [title, words, link] = Array.isArray(copy) ? copy : [copy.title, copy.lede]
  const Title = Array.isArray(copy) ? "h2" : "h1"
  return (
    <div className={`journey-panel journey-panel--${Title === "h1" ? "bare journey-panel--title" : "sheet"}`} data-journey-panel={key}>
      <Title>{title}</Title>
      <div className="garden-words">
        <p>{words}</p>
        {link && <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>}
      </div>
    </div>
  )
}

export default function AboutRoute() {
  return <JourneyPage journey={RIDE} panel={panel} />
}
