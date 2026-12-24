"use client"

import Link from "next/link"
import { useEffect, useState, useSyncExternalStore } from "react"
import { asset } from "../asset"
import JourneyPage from "../JourneyPage"
import { HOME, WHEN, flicked } from "../journeys/home"
import { getRide, stirScene } from "../store"
import Shop from "../shop/Shop"
import { RECORDS, addToBag, choose, getBag, getChoice, scrolledTo, watchShop } from "../shop/records"
import { HOME_COPY } from "./copy"

// The journey with the shop's own things in it: made once, here, since the scene cuts to a new object.
const JOURNEY = { ...HOME, Scene: Shop, sceneMoves: "ride" }

const useChoice = () => useSyncExternalStore(watchShop, getChoice, () => 0)
const EMPTY = []
const useBag = () => useSyncExternalStore(watchShop, getBag, () => EMPTY)
const pick = (index) => {
  if (getRide().target > WHEN.carry[0]) return // it is on its way to the deck
  choose(index)
  stirScene()
}

// The eight sleeves, small, as buttons: the way to choose without the wheel. Their picture is named here
// and not in site.css, where an address cannot take the site's base path.
const COVERS = { "--covers": `url("${asset("/records/small.webp")}")` }
function Crate() {
  const choice = useChoice()
  return (
    <div className="crate" role="group" aria-label="Choose a record" style={COVERS}>
      {RECORDS.map(({ id, title, artist }, index) => (
        <button key={id} type="button" className="crate__one" style={{ "--cover": index }} aria-pressed={index === choice} aria-label={`${title}, ${artist}`} title={title} onClick={() => pick(index)} />
      ))}
    </div>
  )
}

function Chosen() {
  const { title, artist } = RECORDS[useChoice()]
  return <p className="chosen" aria-live="polite"><b>{title}</b> <span>{artist}</span></p>
}

function Sale() {
  const record = RECORDS[useChoice()]
  const bag = useBag()
  const [said, say] = useState("")
  const total = bag.reduce((sum, id) => sum + RECORDS.find((one) => one.id === id).price, 0)
  const add = () => {
    addToBag(record.id)
    say(`${record.title} is in your bag.`)
    stirScene()
  }
  return (
    <div className="sale">
      <h2>{record.title}</h2>
      <p>{record.artist}</p>
      <div className="sale__row">
        <span className="sale__price">€{record.price}</span>
        <button type="button" className="primary-button" onClick={add}>Add to bag</button>
      </div>
      <p className="sale__bag">{bag.length ? `In your bag: ${bag.length} ${bag.length === 1 ? "record" : "records"}, €${total}` : "Your bag is empty."}</p>
      <span className="visually-hidden" aria-live="polite">{said}</span>
    </div>
  )
}

function panel(key) {
  const copy = HOME_COPY[key]
  if (key === "room") {
    return (
      <div className="journey-panel journey-panel--bare journey-panel--hero" data-journey-panel={key}>
        <h1 id="journey-title">{copy.title.map((line) => <span key={line}>{line} </span>)}</h1>
        <p className="journey-lede">{copy.lede}</p>
        <div className="journey-actions"><Link href={copy.action[1]} className="primary-button">{copy.action[0]}</Link></div>
      </div>
    )
  }
  if (key === "deck") return <div className="journey-panel journey-panel--sheet" data-journey-panel={key}><Sale /></div>
  const [title, words, hint] = copy // the hint is for a mouse or a keyboard, and the light's for a scene
  return (
    <div className="journey-panel journey-panel--sheet" data-journey-panel={key}>
      <h2>{title}</h2>
      <p>{words} <span className={key === "disc" ? "for-mouse with-scene" : "for-mouse"}>{hint}</span></p>
      <Chosen />
      <Crate />
    </div>
  )
}

export default function HomeRoute() {
  useEffect(() => {
    // The page's own scroll says how many sleeves have been flicked, so it works without the scene.
    const follow = () => scrolledTo(flicked(getRide().target))
    const onKey = (event) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
      const { target } = getRide()
      if (!step || event.altKey || event.ctrlKey || event.metaKey || target < 0.8 || target > WHEN.carry[0]) return
      event.preventDefault()
      pick(getChoice() + step)
    }
    const frame = requestAnimationFrame(follow)
    window.addEventListener("scroll", follow, { passive: true })
    window.addEventListener("keydown", onKey)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", follow)
      window.removeEventListener("keydown", onKey)
    }
  }, [])
  return <JourneyPage journey={JOURNEY} panel={panel} />
}
