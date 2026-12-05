"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import Variants from "../product/Variants"
import { BLENDS, HOME_COPY } from "./copy"
import "./carton.css"

// The home page: one panel of copy a beat, keyed like the journey's beats (copy.js). The blends'
// panel carries the buttons that choose the blend on show (the kit's product/Variants.js; the
// journey lets the visitor choose from there on with `pick: 1`). The last beat keeps a box beside
// its copy for the carton (`data-journey-stand`, and `stand` in the journey): the carton is
// framed into it, and turns with a drag, or with the arrow keys once the box has focus.
function sheet(key, [title, words, link], more) {
  return (
    <div className="journey-panel--sheet" data-journey-panel={key}>
      <h2>{title}</h2>
      <p>{words}</p>
      {more}
      {link && <p><Link href={link[1]} className="primary-button">{link[0]}</Link></p>}
    </div>
  )
}

function panel(key) {
  const copy = HOME_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className={`journey-panel journey-panel--${copy.sheet ? "sheet" : "bare"} journey-panel--hero`} data-journey-panel={key}>
        {copy.kicker && <p className="carton-kicker">{copy.kicker}</p>}
        <h1 id="journey-title">{copy.title}</h1>
        <p className="journey-lede">{copy.lede}</p>
        {copy.action && (
          <div className="journey-actions">
            <Link href={copy.action[1]} className="primary-button">{copy.action[0]}</Link>
          </div>
        )}
      </div>
    )
  }
  if (key === "yours") {
    return (
      <div className="journey-panel journey-stand">
        {sheet(key, copy, <Variants product="carton" options={BLENDS} label="Choose a blend" />)}
        <div className="journey-stand__box" data-journey-stand data-journey-turn tabIndex={0} role="group" aria-label="The carton. Drag it, or use the left and right arrow keys, to turn it." />
      </div>
    )
  }
  if (key === "blends") return <div className="journey-panel">{sheet(key, copy, <Variants product="carton" options={BLENDS} label="Choose a blend" />)}</div>
  return <div className="journey-panel">{sheet(key, copy)}</div>
}

export default function HomeRoute() {
  return <JourneyPage journey={HOME} panel={panel} />
}
