"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import Variants from "../product/Variants"
import Coast from "../world/Coast"
import { HOME_COPY, SCREENS } from "./copy"

// The home page: one panel of copy a beat, keyed like the journey's beats (copy.js). The screens'
// panel carries the buttons that choose the one on show (the kit's product/Variants.js; the journey
// lets the visitor choose from there on with `pick: 1`).
const JOURNEY = { ...HOME, Scene: Coast, sceneMoves: "ride" }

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
      {key === "screens" && <Variants product="phone" options={SCREENS} label="Choose a screen" />}
      {link && <p><Link href={link[1]} className="primary-button">{link[0]}</Link></p>}
    </div>
  )
}

export default function HomeRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
