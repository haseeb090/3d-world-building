"use client"

import Link from "next/link"
import Bar from "../bar/Bar"
import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import { HOME_COPY } from "./copy"

// The home page: one panel of copy a beat (copy.js), over a journey that brings what stands on
// the bar with it (bar/Bar.js). Made once, or the scene would take each render for a new page.
const JOURNEY = { ...HOME, Scene: Bar, sceneMoves: "ride" }

function panel(key) {
  const copy = HOME_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className="journey-panel journey-panel--bare journey-panel--hero" data-journey-panel={key}>
        <h1 id="journey-title">{copy.title}</h1>
        <p className="journey-lede">{copy.lede}</p>
        <div className="journey-actions">
          <Link href={copy.action[1]} className="primary-button">{copy.action[0]}</Link>
        </div>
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
