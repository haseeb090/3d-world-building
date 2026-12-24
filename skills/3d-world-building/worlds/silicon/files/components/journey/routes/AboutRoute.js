"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { ABOUT } from "../journeys/about"
import Board from "../world/Board"
import { ABOUT_COPY } from "./copy"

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
    <div className="journey-panel journey-panel--sheet" data-journey-panel={key}>
      <h2>{title}</h2>
      <p>{words}</p>
      {link && <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>}
    </div>
  )
}

// The page brings its own things into the scene (world/Board.js). None of them throws a shadow, so the
// shadows are drawn again only as the ride moves.
const JOURNEY = { ...ABOUT, Scene: Board, sceneMoves: "ride" }

export default function AboutRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
