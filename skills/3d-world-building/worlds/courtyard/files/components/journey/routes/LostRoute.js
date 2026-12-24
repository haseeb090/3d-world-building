"use client"

import Link from "next/link"
import StillPage from "../StillPage"
import { ABOUT } from "../journeys/about"
import { LOST_COPY } from "./copy"

// The page for an address that is not there (app/not-found.js): its words beside the title, like the others.
function panel(key) {
  const { title, lede, action } = LOST_COPY
  return (
    <div className="journey-panel journey-panel--bare journey-panel--title" data-journey-panel={key}>
      <h1>{title}</h1>
      <div className="garden-words">
        <p>{lede}</p>
        <p><Link href={action[1]} className="text-link">{action[0]}</Link></p>
      </div>
    </div>
  )
}

export default function LostRoute() {
  return <StillPage journey={ABOUT} panel={panel} />
}
