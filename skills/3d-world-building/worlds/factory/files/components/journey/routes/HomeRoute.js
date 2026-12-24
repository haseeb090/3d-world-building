"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import Line from "../world/Line"
import { HOME_COPY } from "./copy"
import Stencil from "./Stencil"

// The journey with the line at work in it: made once, here, since the scene cuts to a new object.
const RIDE = { ...HOME, Scene: Line }

// The home page: one panel of copy a beat, keyed like the journey's beats (copy.js).
function panel(key) {
  const copy = HOME_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className="journey-panel journey-panel--bare journey-panel--hero" data-journey-panel={key}>
        <Stencil as="h1" id="journey-title" lines={copy.title} />
        <p className="journey-lede">{copy.lede}</p>
        <div className="journey-actions">
          <Link href={copy.action[1]} className="primary-button">{copy.action[0]}</Link>
        </div>
      </div>
    )
  }
  const [title, words] = copy
  return (
    <div className="journey-panel journey-panel--sheet" data-journey-panel={key}>
      <Stencil as="h2" lines={title} />
      <p>{words}</p>
    </div>
  )
}

export default function HomeRoute() {
  return <JourneyPage journey={RIDE} panel={panel} />
}
