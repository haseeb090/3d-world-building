"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import Vault from "../world/Vault"
import { HOME_COPY } from "./copy"
import { Beat } from "./Beat"

// The journey with the door in it: made once, here, since the scene cuts to a new object.
const RIDE = { ...HOME, Scene: Vault, sceneMoves: "ride" }

// The home page. The two halves of its title are drawn a second time in the scene, so that the
// wheel stands in front of them (world/Behind.js looks for `data-behind`); the words stay here for
// whoever reads the page without the scene, or by ear.
function panel(key) {
  const copy = HOME_COPY[key]
  if (Array.isArray(copy)) return <Beat name={key} copy={copy} />
  return (
    <div className="journey-panel journey-panel--bare journey-panel--hero" data-journey-panel={key}>
      <h1 id="journey-title">{copy.title.map((half, index) => <span key={index} data-behind="">{half}{index ? "" : " "}</span>)}</h1>
      <div className="opening-words">
        {copy.words.map((words, index) => <p key={index} className="journey-lede">{words}</p>)}
        <div className="journey-actions"><Link href={copy.action[1]} className="primary-button">{copy.action[0]}</Link></div>
      </div>
    </div>
  )
}

export default function HomeRoute() {
  return <JourneyPage journey={RIDE} panel={panel} />
}
