"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import Palace from "../world/Palace"
import { HOME_COPY } from "./copy"

// The home page: one panel of copy a beat, keyed like the journey's beats (copy.js). Real HTML,
// so search engines and screen readers read the same page the visitor rides through.
function panel(key) {
  const copy = HOME_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className="journey-panel journey-panel--bare journey-panel--hero" data-journey-panel={key}>
        <h1 id="journey-title">{copy.title}</h1>
        <div className="palace-line">
          <p className="journey-lede">{copy.lede}</p>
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

// The page brings its own things into the scene (world/Palace.js): what moves in them slowly by
// itself casts no shadow, so the shadows are worked out again only as the ride moves.
const JOURNEY = { ...HOME, Scene: Palace, sceneMoves: "ride" }

export default function HomeRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
