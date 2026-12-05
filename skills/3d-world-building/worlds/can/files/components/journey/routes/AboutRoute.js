"use client"

import Link from "next/link"
import JourneyPage from "../JourneyPage"
import { ABOUT } from "../journeys/about"
import ProductPicture from "../product/Picture"
import { PRODUCTS } from "../world/world"
import { ABOUT_COPY, FLAVOURS } from "./copy"
import "./can.css"

// The flavours, as pictures in the copy: drawn with no WebGL, each turning under the pointer.
const can = PRODUCTS[0]

function panel(key) {
  const copy = ABOUT_COPY[key]
  if (!Array.isArray(copy)) {
    return (
      <div className={`journey-panel journey-panel--${copy.sheet ? "sheet" : "bare"} journey-panel--title`} data-journey-panel={key}>
        <h1>{copy.title}</h1>
        <p className="journey-lede">{copy.lede}</p>
      </div>
    )
  }
  const [title, words, link] = copy
  return (
    <div className="journey-panel journey-panel--sheet" data-journey-panel={key}>
      <h2>{title}</h2>
      <p>{words}</p>
      {key === "parts" && (
        <div className="journey-flavours">
          {can.variants.map((variant) => (
            <ProductPicture key={variant.id} form={can.form} label={variant.label} title={`The ${FLAVOURS.find(([id]) => id === variant.id)?.[1] || variant.id} can`} />
          ))}
        </div>
      )}
      {link && <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>}
    </div>
  )
}

export default function AboutRoute() {
  return <JourneyPage journey={ABOUT} panel={panel} />
}
