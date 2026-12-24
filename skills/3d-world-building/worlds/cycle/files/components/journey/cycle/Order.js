"use client"

import { useSyncExternalStore } from "react"
import { CHOICES, choose, getChosen, optionOf, total, watchChosen } from "./choice"
import { turnedBy } from "./turn"

const price = (amount) => `€${amount.toLocaleString("en")}`

// What can be chosen, as buttons, what it all comes to, and a box over the bicycle to turn it by.
export default function Order({ title, turn, still, words }) {
  const chosen = useSyncExternalStore(watchChosen, getChosen, getChosen)
  return (
    <>
      <div className="aside" data-journey-panel="order">
        <h2>{title}</h2>
        <div className="order">
          {Object.entries(CHOICES).map(([kind, { label, options }]) => (
            <div key={kind} role="group" aria-label={label} className={`order__group order__group--${kind}`}>
              {options.map(({ id, label: said, paint, wall, extra }) => (
                <button key={id} type="button" className="order__one" aria-pressed={chosen[kind] === id} onClick={() => choose(kind, id)} style={{ "--stripe": paint || wall }}>
                  <span>{said}</span>
                  {extra > 0 && <small>+{price(extra)}</small>}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="sum">
        <p><span className="with-scene">{turn} </span><span className="without-scene">{still} </span>{words}</p>
        <output className="line line--sum" aria-live="polite">
          <span>{["frame", "bars", "tyres"].map((kind) => optionOf(kind, chosen[kind]).label).join(", ")}</span> <b>{price(total(chosen))}</b>
        </output>
      </div>
      <div className="order__turn" data-journey-turn role="group" tabIndex={0} aria-label="The bicycle. Drag it, or use the left and right arrow keys, to turn it." {...turnedBy} />
    </>
  )
}
