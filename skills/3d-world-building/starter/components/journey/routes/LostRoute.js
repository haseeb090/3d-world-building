"use client"

import Link from "next/link"
import StillPage from "../StillPage"
import { ABOUT } from "../journeys/about"
import { LOST_COPY } from "./copy"

// The page for an address that is not there (app/not-found.js): the picture the second page opens on, with
// other words in it and the way back.
function panel(key) {
  const { title, lede, action } = LOST_COPY
  const [words, to, look = "primary-button"] = action
  return (
    <div className="journey-panel journey-panel--bare journey-panel--title" data-journey-panel={key}>
      <h1>{title}</h1>
      <p className="journey-lede">{lede}</p>
      <div className="journey-actions">
        <Link href={to} className={look}>{words}</Link>
      </div>
    </div>
  )
}

export default function LostRoute() {
  return <StillPage journey={ABOUT} panel={panel} />
}
