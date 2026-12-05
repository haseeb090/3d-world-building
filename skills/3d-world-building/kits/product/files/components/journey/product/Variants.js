"use client"

import { useEffect, useState } from "react"
import { stirScene } from "../store"
import { THEME } from "../theme"
import { LIVE } from "../world/Products"
import { choiceOf, choose, watchChoice } from "./choice"
import "./product.css"

// The pictures a product can show, as buttons on the page: a flavour, a blend, a colourway. Put
// it in the panel of a beat where the journey lets the visitor choose (`pick: 1` in the product's
// pose there):
//
//   <Variants product="carton" options={[["green", "Jasmine Green"], ["dusk", "Dusk Oolong"]]} />
//
// Each button carries the variant's own accent from the theme (`variants[id].accent`) as its dot.
// The one on show is marked, whether the visitor chose it or the ride brought it round. Without
// WebGL there is no scene to change, so the buttons are not shown (product.css).
export default function Variants({ product, options, label = "Choose one" }) {
  const [shown, setShown] = useState(null)
  useEffect(() => {
    // The scene says which picture is on show a few times a second: cheap, and it follows the
    // ride's own changes as well as the visitor's.
    const read = () => setShown(choiceOf(product) || LIVE.get(product)?.next || LIVE.get(product)?.variant || null)
    const timer = setInterval(read, 250)
    const stop = watchChoice(read)
    read()
    return () => {
      clearInterval(timer)
      stop()
    }
  }, [product])
  return (
    <div className="product-variants" role="group" aria-label={label}>
      {options.map(([id, name]) => (
        <button key={id} type="button" className="product-variants__one" aria-pressed={shown === id} onClick={() => { choose(product, id); stirScene() }}>
          <span className="product-variants__dot" style={{ background: THEME.variants?.[id]?.accent || "currentColor" }} aria-hidden="true" />
          {name}
        </button>
      ))}
    </div>
  )
}
