"use client"

import Link from "next/link"
import StillPage from "../StillPage"
import { ABOUT } from "../journeys/about"
import { LOST_COPY } from "./copy"

// The page for an address that is not there (app/not-found.js): its words in the column, as on every plate.
function panel(key) {
  const { title, lede, action } = LOST_COPY
  return (
    <div className="journey-panel journey-panel--bare journey-panel--title">
      <h1>{title}</h1>
      <div className="column" data-journey-panel={key}>
        <p className="journey-lede">{lede}</p>
        <Link href={action[1]} className="text-link">{action[0]}</Link>
      </div>
    </div>
  )
}

export default function LostRoute() {
  return <StillPage journey={ABOUT} panel={panel} />
}
