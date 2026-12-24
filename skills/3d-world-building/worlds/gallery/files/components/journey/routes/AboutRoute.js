"use client"

import Link from "next/link"
import Picture from "../effects/Picture"
import JourneyPage from "../JourneyPage"
import { ABOUT } from "../journeys/about"
import Works from "../world/Works"
import { ABOUT_COPY, PICTURE } from "./copy"

const JOURNEY = { ...ABOUT, Scene: Works, sceneMoves: "ride" }

function panel(key) {
  const copy = ABOUT_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className="journey-panel journey-panel--bare journey-panel--title" data-journey-panel={key}>
        <h1>{copy.title}</h1>
        <p className="journey-lede">{copy.lede}</p>
      </div>
    )
  }
  const [title, words, link] = copy
  return (
    <div className="journey-panel journey-panel--sheet journey-panel--wide" data-journey-panel={key}>
      <Picture {...PICTURE} />
      <div>
        <h2>{title}</h2>
        <p>{words}</p>
        <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>
      </div>
    </div>
  )
}

export default function AboutRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
