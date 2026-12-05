"use client"

import Link from "next/link"
import Picture from "../effects/Picture"
import Reveal from "../effects/Reveal"
import Tilt from "../effects/Tilt"
import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import { HOME_COPY, PICTURES } from "./copy"
import "./gallery.css"

// The home page: one panel of copy a beat, keyed like the journey's beats (copy.js). A beat with
// a picture of its own (PICTURES) shows it under its sheet, in the clear, where the scene can
// draw it (effects/Picture.js). The label at the lens opens through an iris the first time it
// comes into view (effects/Reveal.js); the one at the door leans to the pointer (effects/Tilt.js).
function panel(key) {
  const copy = HOME_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className={`journey-panel journey-panel--${copy.sheet ? "sheet" : "bare"} journey-panel--hero`} data-journey-panel={key}>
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
  const [title, words, link] = copy
  const text = (
    <>
      <h2>{title}</h2>
      <p>{words}</p>
      {link && <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>}
    </>
  )
  const picture = PICTURES[key]
  if (key === "focus") return <div className="journey-panel" data-journey-panel={key}><Reveal by="iris" className="journey-panel--sheet">{text}</Reveal></div>
  if (key === "door") {
    return (
      <div className="journey-panel" data-journey-panel={key}>
        <Tilt max={6} className="journey-label"><div className="journey-panel--sheet">{text}</div></Tilt>
      </div>
    )
  }
  if (!picture) return <div className="journey-panel journey-panel--sheet" data-journey-panel={key}>{text}</div>
  return (
    <div className="journey-panel journey-shown" data-journey-panel={key}>
      <div className="journey-panel--sheet">{text}</div>
      <Picture {...picture} className="journey-shown__picture" />
    </div>
  )
}

export default function HomeRoute() {
  return <JourneyPage journey={HOME} panel={panel} />
}
