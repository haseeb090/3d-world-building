"use client"

import Link from "next/link"
import StillPage from "../StillPage"
import { ABOUT } from "../journeys/about"
import { LOST_COPY } from "./copy"
import Stencil from "./Stencil"

// The page for an address that is not there (app/not-found.js), stencilled as the others are.
function panel(key) {
  const { title, lede, action } = LOST_COPY
  return (
    <div className="journey-panel journey-panel--bare journey-panel--title" data-journey-panel={key}>
      <Stencil as="h1" lines={title} />
      <p className="journey-lede">{lede}</p>
      <div className="journey-actions"><Link href={action[1]} className="primary-button">{action[0]}</Link></div>
    </div>
  )
}

export default function LostRoute() {
  return <StillPage journey={ABOUT} panel={panel} />
}
