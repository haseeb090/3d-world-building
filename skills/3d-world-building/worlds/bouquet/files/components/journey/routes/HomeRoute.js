"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import Slate from "../bouquet/Slate"
import JourneyPage from "../JourneyPage"
import Waiting from "../Waiting"
import { HOME } from "../journeys/home"
import { HOME_COPY } from "./copy"

// The flowers come with the scene and not with the page: they are a good deal of geometry.
const Shop = dynamic(() => import("../bouquet/Shop"), { ssr: false, loading: Waiting })
const JOURNEY = { ...HOME, Scene: Shop, sceneMoves: "ride" }

function panel(key) {
  const copy = HOME_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className="journey-panel journey-panel--bare journey-panel--hero" data-journey-panel={key}>
        <h1 id="journey-title">{copy.title}</h1>
        <p className="journey-lede">{copy.lede}</p>
        <div className="journey-actions">
          <Link href={copy.action[1]} className="primary-button">{copy.action[0]}</Link>
        </div>
      </div>
    )
  }
  const [title, words, link] = copy
  return (
    <div className="journey-panel journey-panel--sheet" data-journey-panel={key}>
      <h2>{title}</h2>
      <p>{words}</p>
      {key === "choose" && <Slate />}
      {link && <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>}
    </div>
  )
}

export default function HomeRoute() {
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
