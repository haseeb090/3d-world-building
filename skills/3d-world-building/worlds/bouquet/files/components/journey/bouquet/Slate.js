"use client"

import { useSyncExternalStore } from "react"
import { choose, chosenKinds, FLOWERS, LEAVES, totalOf, watchChoice } from "./choice"

const COUNTS = { 3: "three stems", 4: "four stems", 5: "five stems" }

// The price list, chalked on the tiles: each kind is a button, and the shop (Shop.js) sends its stems over
// or back as it is pressed. The sum is read out when it changes.
export default function Slate() {
  const chosen = useSyncExternalStore(watchChoice, chosenKinds, chosenKinds)
  return (
    <div className="slate">
      <svg className="slate__chalk" width="0" height="0" aria-hidden="true">
        {/* Chalk: a stroke with crumbled edges, and the grain of the wall through it. */}
        <filter id="chalk" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale="1.6" result="edge" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -2.6 0 0 2.15" result="holes" />
          <feComposite in="edge" in2="holes" operator="in" />
        </filter>
      </svg>
      <div role="group" aria-label="Flowers in the bunch">
        {FLOWERS.map(({ kind, name: [colour, name], price, stems }) => (
          <button key={kind} type="button" className={`slate__one slate__one--${kind}`} aria-pressed={chosen.has(kind)} onClick={() => choose(kind)}>
            <span className="slate__name"><i>{colour} </i>{name}</span>
            <small>{COUNTS[stems]}</small>
            <b>£{price}</b>
          </button>
        ))}
      </div>
      <p className="slate__leaves"><span>Fern and eucalyptus</span><b>£{LEAVES}</b></p>
      <p className="slate__sum" aria-live="polite"><span>The bunch</span> <b>£{totalOf(chosen)}</b></p>
    </div>
  )
}
