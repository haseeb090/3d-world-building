"use client"

import Link from "next/link"
import Picture from "../effects/Picture"
import Reveal from "../effects/Reveal"
import JourneyPage from "../JourneyPage"
import { ABOUT } from "../journeys/about"
import { ABOUT_COPY, PICTURES } from "./copy"
import "./gallery.css"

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
    <div className="journey-panel journey-shown journey-shown--wide" data-journey-panel={key}>
      <Reveal className="journey-panel--sheet">
        <h2>{title}</h2>
        <p>{words}</p>
        {link && <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>}
      </Reveal>
      {PICTURES[key] && <Picture {...PICTURES[key]} className="journey-shown__picture" />}
    </div>
  )
}

export default function AboutRoute() {
  return <JourneyPage journey={ABOUT} panel={panel} />
}
