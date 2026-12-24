"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import Order from "../cycle/Order"
import JourneyPage from "../JourneyPage"
import Waiting from "../Waiting"
import { HOME } from "../journeys/home"
import { HOME_COPY } from "./copy"

// The bicycle comes with the scene and not with the page: it is a good deal of geometry.
const Bicycle = dynamic(() => import("../cycle/Bicycle"), { ssr: false, loading: Waiting })
const JOURNEY = { ...HOME, Scene: Bicycle }

// Each panel is as tall as the window: a few words high on the wall, which are what the page shades the
// scene for (`data-journey-panel`), and one long line under the wheels.
// (The empty `data-journey-stand` has the page say how tall the footer is, `--journey-foot`: site.css
// leaves it that much room under the last panel.)
function panel(key) {
  const { line, fit, tall, title, words, action, link } = HOME_COPY[key]
  const Line = key === "hero" ? "h1" : "h2"
  return (
    <div className={`journey-panel journey-panel--bare${key === "hero" ? " journey-panel--hero" : ""}`}>
      {title ? <Order {...HOME_COPY[key]} /> : (
        <>
          <Line id={key === "hero" ? "journey-title" : undefined} className="line" style={{ "--fit": fit, "--tall": tall }}>{line}</Line>
          <div className="aside" data-journey-panel={key}>
            <p className="journey-lede">{words}</p>
            {action && <Link href={action[1]} className="primary-button">{action[0]}</Link>}
            {link && <Link href={link[1]} className="text-link">{link[0]}</Link>}
            {link && <span data-journey-stand="" hidden />}
          </div>
        </>
      )}
    </div>
  )
}

export default function HomeRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
