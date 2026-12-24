"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { ABOUT } from "../journeys/about"
import Palace from "../world/Palace"
import { ABOUT_COPY } from "./copy"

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
    <div className="journey-panel journey-panel--sheet" data-journey-panel={key}>
      <h2>{title}</h2>
      <p>{words}</p>
      {link && <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>}
    </div>
  )
}

// The page brings its own things into the scene (world/Palace.js).
const JOURNEY = { ...ABOUT, Scene: Palace, sceneMoves: "ride" }

export default function AboutRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
