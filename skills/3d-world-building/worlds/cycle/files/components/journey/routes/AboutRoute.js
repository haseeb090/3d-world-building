"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import JourneyPage from "../JourneyPage"
import Waiting from "../Waiting"
import { ABOUT } from "../journeys/about"
import { ABOUT_COPY } from "./copy"

const Bicycle = dynamic(() => import("../cycle/Bicycle"), { ssr: false, loading: Waiting })
const JOURNEY = { ...ABOUT, Scene: Bicycle }

function panel(key) {
  const { line, fit, tall, words, link } = ABOUT_COPY[key]
  const Line = key === "intro" ? "h1" : "h2"
  return (
    <div className={`journey-panel journey-panel--bare${key === "intro" ? " journey-panel--title" : ""}`}>
      <Line className="line" style={{ "--fit": fit, "--tall": tall }}>{line}</Line>
      <div className="aside" data-journey-panel={key}>
        <p className="journey-lede">{words}</p>
        {link && <Link href={link[1]} className="text-link">{link[0]}</Link>}
        {link && <span data-journey-stand="" hidden />}
      </div>
    </div>
  )
}

export default function AboutRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
