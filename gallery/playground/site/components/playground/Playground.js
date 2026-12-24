"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { asset } from "../journey/asset"
import { rendererMode } from "../journey/renderer"
import { getReady, setFlags, watchReady } from "../journey/store"
import { mix } from "../journey/theme"
import "../journey/product/product.css"
import "../journey/journey.css"
import EXAMPLES from "./examples"
import Flat from "./Flat"
import Outline from "./Outline"
import Silhouette from "./Silhouette"
import { FINISHES, FORMS, commandFor, dominant, dressOf, fitOf, rowColour, takesCold } from "./label"
import { STAGES, setSet, stageOf, standOf } from "./set"
import "./playground.css"

// Where the room's own file does not come, the label is drawn flat, as it is without WebGL.
function NoRoom({ onFailure }) {
  useEffect(() => onFailure(), [onFailure])
  return null
}
const Room = dynamic(() => import("./Room").catch(() => ({ default: NoRoom })), { ssr: false })

// "Drop your label": a visitor's own label on one of the product kit's forms, turning in a
// photographer's studio. The picture is read in the page (an object URL) and goes nowhere.
// Before anything is dropped each form wears an example (examples.js).
const TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"]

// A picture's size in pixels, the colour that leads it and those of its top and foot, read in the page.
async function readPicture(url) {
  const image = new Image()
  image.src = url
  await image.decode()
  const size = [image.naturalWidth, image.naturalHeight]
  const canvas = document.createElement("canvas")
  canvas.width = 64
  canvas.height = Math.max(1, Math.round((64 * size[1]) / size[0]))
  const context = canvas.getContext("2d", { willReadFrequently: true })
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
  return { size, colour: dominant(data), top: rowColour(data, canvas.width, 0), foot: rowColour(data, canvas.width, canvas.height - 1) }
}

const sentence = (text) => text.charAt(0).toUpperCase() + text.slice(1)
const mm = (value) => String(Math.round(value * 10) / 10)

export default function Playground() {
  const frame = useRef(null)
  const [mode, setMode] = useState(null)
  const [still, setStill] = useState(false)
  const [form, setForm] = useState("can")
  const [finishes, setFinishes] = useState({})
  const [cold, setCold] = useState(true)
  const [stage, setStage] = useState("label")
  const [own, setOwn] = useState("#3d6fb8")
  const [given, setGiven] = useState(null)
  const [problem, setProblem] = useState("")
  const [over, setOver] = useState(false)
  const [copied, setCopied] = useState("")
  const [turned, setTurned] = useState(false)
  const ready = useSyncExternalStore(watchReady, getReady, () => false)

  useEffect(() => {
    const next = rendererMode()
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => {
      setStill(motion.matches)
      setFlags({ still: motion.matches })
    }
    setFlags({ lite: next === "lite", still: motion.matches })
    setStill(motion.matches)
    setMode(next)
    motion.addEventListener("change", update)
    return () => motion.removeEventListener("change", update)
  }, [])

  const take = useCallback(async (file) => {
    if (!file) return
    const type = file.type || (/\.svg$/i.test(file.name) ? "image/svg+xml" : "")
    if (!TYPES.includes(type)) {
      setProblem(`${file.name} is not a picture this page reads. Give a PNG, JPEG, WebP or SVG.`)
      return
    }
    const url = URL.createObjectURL(file)
    try {
      const read = await readPicture(url)
      setProblem("")
      setGiven((now) => ({ url, name: file.name, own: true, svg: type === "image/svg+xml", drops: (now?.drops || 0) + 1, ...read }))
    } catch {
      URL.revokeObjectURL(url)
      setProblem(`${file.name} could not be read as a picture.`)
    }
  }, [])

  // A picture taken off is let go a little after it: the product wearing it stands until the next
  // one is ready.
  useEffect(() => {
    if (!given) return
    return () => setTimeout(() => URL.revokeObjectURL(given.url), 8000)
  }, [given])

  // A file let go anywhere on the page is taken, not opened by the browser in place of it.
  useEffect(() => {
    const drag = (event) => {
      if (![...(event.dataTransfer?.types || [])].includes("Files")) return
      event.preventDefault()
      setOver(event.type !== "dragleave" || event.relatedTarget !== null)
    }
    const drop = (event) => {
      event.preventDefault()
      setOver(false)
      take(event.dataTransfer?.files?.[0])
    }
    window.addEventListener("dragenter", drag)
    window.addEventListener("dragover", drag)
    window.addEventListener("dragleave", drag)
    window.addEventListener("drop", drop)
    return () => {
      window.removeEventListener("dragenter", drag)
      window.removeEventListener("dragover", drag)
      window.removeEventListener("dragleave", drag)
      window.removeEventListener("drop", drop)
    }
  }, [take])

  const shape = FORMS.find((item) => item.id === form)
  const choices = FINISHES[form]
  const finish = choices.find((item) => item.id === finishes[form]) || choices[0]
  const name = shape.name.toLowerCase()
  const picture = given || EXAMPLES[form]
  const fit = fitOf(picture.size, form)
  const set = useMemo(() => stageOf(stage, { lead: picture.colour, own }), [stage, picture.colour, own])
  const command = commandFor(form, picture.own ? picture.name : null)
  const wet = takesCold(form) && cold
  // The product as a world file would give it (world/Products.js). An SVG read from a file has
  // no name to say so: the ending after # is ignored by the browser and read by the kit, which
  // draws an SVG sharp at the texture's size.
  const product = useMemo(() => {
    const { height, open } = standOf(form)
    const label = picture.svg ? `${picture.url}#label.svg` : picture.url
    return {
      key: [form, finish.id, wet, label].join("|"),
      form,
      drops: picture.drops,
      arc: fitOf(picture.size, form).arc,
      spec: { form, label, at: [0, 0, 0], height, ...dressOf(form, finish, picture), cold: wet, drag: true, open },
    }
  }, [form, picture, finish, wet])
  useEffect(() => setSet({ product, stage: set }), [product, set])

  const copy = () => {
    navigator.clipboard.writeText(command).then(() => setCopied("Copied."), () => setCopied("Copying is not available here: select the command instead."))
    setTimeout(() => setCopied(""), 2500)
  }

  const flat = mode === "html"
  return (
    <main
      id="main-content"
      className="play journey-root"
      data-ink={set.ink}
      data-night={set.night || undefined}
      data-over={over || undefined}
      data-shown={ready || flat || undefined}
      style={{ "--paper": set.paper, "--paper-high": mix(set.paper, "#ffffff", 0.08), "--paper-low": mix(set.paper, "#000000", set.night ? 0.5 : 0.34), "--pool": set.night ? mix(set.pool, set.paper, 0.45) : set.paper }}
    >
      <div className="play-room" aria-hidden="true">
        {mode && !flat && <Room form={form} frame={frame} lite={mode === "lite"} onFailure={() => setMode("html")} />}
      </div>
      <div
        ref={frame}
        className="play-stage"
        data-journey-turn
        tabIndex={0}
        role="group"
        aria-label={`${given ? "Your" : "An example"} label on the ${name}. The left and right arrow keys turn it.`}
        onPointerUp={() => setTurned(true)}
        onKeyUp={(event) => event.key.startsWith("Arrow") && setTurned(true)}
      >
        {flat && <Flat product={product.spec} frame={frame} still={still} />}
        {mode && !flat && !ready && <p className="play-hint">Setting the lights</p>}
        {(ready || flat) && <p className="play-hint" data-done={turned || undefined} aria-hidden="true">Drag to turn it</p>}
      </div>

      <section className="play-desk" aria-labelledby="play-title">
        <h1 id="play-title">Drop your label</h1>
        <p className="play-lede">Put your own artwork on a real pack and turn it in studio light. This is the drawing a site made by the skill uses.</p>

        <label className="play-drop">
          <input className="play-hide" type="file" accept={TYPES.join(",")} onChange={(event) => take(event.target.files?.[0])} />
          <Outline form={form} url={asset(picture.url)} fit={fit} />
          <span className="play-drop__words">
            <b>{over ? "Let go to put it on" : <>Drop your label here, or <u>choose a file</u></>}</b>
            <span>{mm(shape.label[0])} × {mm(shape.label[1])} mm, or {Math.round(shape.label[0] * 10)} × {Math.round(shape.label[1] * 10)} px</span>
            <span>The {name}&rsquo;s label is this shape; at 10 px a mm or more it is sharp close up. PNG, JPEG, WebP or SVG.</span>
          </span>
        </label>

        <div className="play-fit" role="status">
          {problem ? <p className="play-problem">{problem}</p> : (
            <p>
              <b>{picture.own ? picture.name : `Showing ${picture.name}`}</b>, {picture.size[0]} × {picture.size[1]} px.{" "}
              {fit.own ? `The ${name}’s own shape: ${fit.note}.` : `${sentence(fit.note)}, never stretched. It is ${fit.aspect.toFixed(2)} wide to 1 tall, and the ${name}’s own label is ${fit.wants.toFixed(2)}.`}
              {fit.soft && ` At ${fit.sharp} px a mm it looks soft close up; 10 or more is sharp.`}
            </p>
          )}
          <p>Your picture stays on this device: the page reads it here and sends it nowhere.</p>
        </div>

        <fieldset className="play-row">
          <legend>Form</legend>
          <div>
            <div className="play-forms">
              {FORMS.map((item) => (
                <label key={item.id} className="play-form">
                  <input className="play-hide" type="radio" name="form" value={item.id} checked={form === item.id} onChange={() => setForm(item.id)} />
                  <Silhouette id={item.id} />
                  <span>{item.name}</span>
                </label>
              ))}
            </div>
            <p className="play-note">{sentence(shape.is)}.</p>
          </div>
        </fieldset>

        <fieldset className="play-row">
          <legend>Finish</legend>
          <div className="play-words">
            {choices.map((item) => (
              <label key={item.id} className="play-word">
                <input className="play-hide" type="radio" name="finish" value={item.id} checked={finish.id === item.id} onChange={() => setFinishes({ ...finishes, [form]: item.id })} />
                <span>{item.name}</span>
              </label>
            ))}
            {takesCold(form) && (
              <label className="play-word play-word--cold">
                <input type="checkbox" checked={cold} onChange={(event) => setCold(event.target.checked)} />
                <span>Cold drops, as from the fridge</span>
              </label>
            )}
          </div>
        </fieldset>

        <fieldset className="play-row">
          <legend>Stage</legend>
          <div className="play-papers">
            {STAGES.map((item) => {
              const { paper, pool, night } = stageOf(item.id, { lead: picture.colour, own })
              return (
                <label key={item.id} className="play-paper">
                  <input className="play-hide" type="radio" name="stage" value={item.id} checked={stage === item.id} onChange={() => setStage(item.id)} />
                  <i style={{ background: night ? `radial-gradient(circle at 50% 30%, ${mix(pool, "#000000", 0.25)}, ${paper} 62%)` : item.id === "own" ? own : paper }} aria-hidden="true" />
                  <span>{item.name}</span>
                </label>
              )
            })}
            {stage === "own" && (
              <label className="play-colour">
                <input type="color" value={own} onChange={(event) => setOwn(event.target.value)} />
                <span>Pick it</span>
              </label>
            )}
          </div>
        </fieldset>

        <div className="play-row play-make">
          <h2>Make it</h2>
          <div>
            <p className="play-command"><code>{command}</code> <button type="button" onClick={copy}>Copy</button> <span role="status">{copied}</span></p>
            <p className="play-note">Lays down a product site in my-site with your label on the {name}. Then run npm install and npm run dev in it.</p>
            {flat && <p className="play-note">This browser is not drawing 3D here, so you see the flat picture a site made by the skill shows in that case.</p>}
            <p className="play-links"><a href="../can/">See the can example</a> <a href="https://github.com/haseeb090/3d-world-building">The skill on GitHub</a></p>
          </div>
        </div>
      </section>
    </main>
  )
}
