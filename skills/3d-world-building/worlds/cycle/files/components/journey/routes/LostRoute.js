"use client"

import Link from "next/link"
import StillPage from "../StillPage"
import { ABOUT } from "../journeys/about"
import { LOST_COPY } from "./copy"

// The page for an address that is not there (app/not-found.js): its line along the pavement, like the others.
function panel(key) {
  const { line, fit, tall, words, action } = LOST_COPY
  return (
    <div className="journey-panel journey-panel--bare journey-panel--title">
      <h1 className="line" style={{ "--fit": fit, "--tall": tall }}>{line}</h1>
      <div className="aside" data-journey-panel={key}>
        <p className="journey-lede">{words}</p>
        <Link href={action[1]} className="primary-button">{action[0]}</Link>
      </div>
    </div>
  )
}

export default function LostRoute() {
  return <StillPage journey={ABOUT} panel={panel} />
}
