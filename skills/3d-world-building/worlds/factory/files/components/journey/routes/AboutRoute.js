"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { ABOUT } from "../journeys/about"
import Line from "../world/Line"
import { ABOUT_COPY } from "./copy"
import Stencil from "./Stencil"

const RIDE = { ...ABOUT, Scene: Line }

function panel(key) {
  const copy = ABOUT_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className="journey-panel journey-panel--bare journey-panel--title" data-journey-panel={key}>
        <Stencil as="h1" lines={copy.title} />
        <p className="journey-lede">{copy.lede}</p>
      </div>
    )
  }
  const [title, words, link] = copy
  return (
    <div className="journey-panel journey-panel--sheet" data-journey-panel={key}>
      <Stencil as="h2" lines={title} />
      <p>{words}</p>
      <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>
    </div>
  )
}

export default function AboutRoute() {
  return <JourneyPage journey={RIDE} panel={panel} />
}
