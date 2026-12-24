"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { ABOUT } from "../journeys/about"
import Life from "../reef/Life"
import { ABOUT_COPY } from "./copy"

const Below = (props) => <Life {...props} turtle={[-2.2, 1.3, -11.5, 1.2, 1.5, 1]} />
const JOURNEY = { ...ABOUT, Scene: Below, sceneMoves: "ride" }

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
      <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>
    </div>
  )
}

export default function AboutRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
