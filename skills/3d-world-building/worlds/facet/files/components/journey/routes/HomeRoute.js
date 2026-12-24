"use client"

import Link from "next/link"
import { useSyncExternalStore } from "react"
import JourneyPage from "../JourneyPage"
import Jewel from "../facet/Jewel"
import { chooseStone, chosenStone, watchStone } from "../facet/choice"
import { HOME } from "../journeys/home"
import { HOME_COPY, STONE_NAMES } from "./copy"

// The journey with the ring in it: made once, here, since the scene cuts to a new object.
const RIDE = { ...HOME, Scene: Jewel, sceneMoves: "ride" }

// Which stone is in the ring. The scene turns the one into the other (facet/Jewel.js).
function Stones() {
  const chosen = useSyncExternalStore(watchStone, chosenStone, chosenStone)
  return (
    <div className="stones" data-stone={chosen} role="group" aria-label="The stone in the ring">
      {STONE_NAMES.map(([name, label, colour]) => (
        <button key={name} type="button" aria-pressed={chosen === name} style={{ "--stone": colour }} onClick={() => chooseStone(name)}>{label}</button>
      ))}
    </div>
  )
}

// The home page: one panel of copy a beat, keyed like the journey's beats (copy.js). Real HTML,
// so search engines and screen readers read the same page the visitor rides through.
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
      {key === "worn" && <Stones />}
      {link && <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>}
    </div>
  )
}

export default function HomeRoute() {
  return <JourneyPage journey={RIDE} panel={panel} />
}
