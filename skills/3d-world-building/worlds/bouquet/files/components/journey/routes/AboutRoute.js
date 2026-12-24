"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import JourneyPage from "../JourneyPage"
import Waiting from "../Waiting"
import { ABOUT } from "../journeys/about"
import { ABOUT_COPY } from "./copy"

const Shop = dynamic(() => import("../bouquet/Shop"), { ssr: false, loading: Waiting })
const JOURNEY = { ...ABOUT, Scene: Shop, sceneMoves: "ride" }

function panel(key) {
  if (key === "intro") {
    return (
      <div className="journey-panel journey-panel--bare journey-panel--title" data-journey-panel={key}>
        <h1 id="journey-title">{ABOUT_COPY.intro.title}</h1>
        <p className="journey-lede">{ABOUT_COPY.intro.lede}</p>
      </div>
    )
  }
  const [title, words, link] = ABOUT_COPY[key]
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
