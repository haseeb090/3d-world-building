"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import Desk from "../desk/Desk"
import { ABOUT } from "../journeys/about"
import { ABOUT_COPY } from "./copy"

// The walnut, the paper, the glass, the pen and the rain are this site's own (desk/Desk.js).
const JOURNEY = { ...ABOUT, Scene: Desk }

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
