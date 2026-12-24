"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import Variants from "../product/Variants"
import Shoot from "../tea/Shoot"
import { BLENDS, HOME_COPY } from "./copy"

// The home page: one panel of copy a beat, keyed like the journey's beats (copy.js). The tea table is
// a component of this world's own, given to the ride here, so that the journey stays plain data. The
// last beat keeps a box beside its copy for the carton (`data-journey-stand`, and `stand` in the
// journey): it turns there with a drag, or with the arrow keys once the box has focus.
const RIDE = { ...HOME, Scene: Shoot, sceneMoves: "ride" }

function sheet(key, [title, words, link, hint], more) {
  return (
    <div className="journey-panel--sheet" data-journey-panel={key}>
      <h2>{title}</h2>
      <p>{words}{hint && <span className="with-scene"> {hint}</span>}</p>
      {more}
      {link && <p><Link href={link[1]} className="primary-button">{link[0]}</Link></p>}
    </div>
  )
}

const blends = () => <Variants product="carton" options={BLENDS} label="Choose a blend" />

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
  if (key === "yours") {
    return (
      <div className="journey-panel journey-stand">
        <div className="journey-stand__box" data-journey-stand data-journey-turn tabIndex={0} role="group" aria-label="The carton. Drag it, or use the left and right arrow keys, to turn it." />
        {sheet(key, copy, blends())}
      </div>
    )
  }
  return <div className="journey-panel">{sheet(key, copy, key === "blends" ? blends() : null)}</div>
}

export default function HomeRoute() {
  return <JourneyPage journey={RIDE} panel={panel} />
}
