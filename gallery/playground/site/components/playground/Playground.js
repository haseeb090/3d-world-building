"use client"

import dynamic from "next/dynamic"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { asset } from "../journey/asset"
import { rendererMode } from "../journey/renderer"
import { setFlags } from "../journey/store"
import Flat from "./Flat"
import { FINISHES, FORMS, commandFor, dominant, fitOf, layLabel, takesCold, washOf } from "./label"
import { productHeight } from "./PlayStage"
import "./playground.css"

const PlayStage = dynamic(() => import("./PlayStage"), { ssr: false })

// "Drop your label": a visitor's own label on one of the product kit's forms, turning in the
// kit's studio light. The picture is read in the page (an object URL) and goes nowhere.
// Before anything is dropped it shows the can example's own label.
const EXAMPLE = { url: "/product/citrus.webp", name: "the can example's Lemon & Lime label", own: false }
const TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"]
const STAGES = [
  { id: "label", name: "From the label" },
  { id: "paper", name: "Paper", wash: { light: "hsl(200 12% 94%)", deep: "hsl(204 12% 80%)" } },
  { id: "sky", name: "Sky", wash: { light: "hsl(204 58% 90%)", deep: "hsl(210 44% 72%)" } },
  { id: "sage", name: "Sage", wash: { light: "hsl(140 26% 88%)", deep: "hsl(150 20% 70%)" } },
  { id: "night", name: "Night", wash: { light: "hsl(215 26% 26%)", deep: "hsl(220 32% 10%)" } },
]

// A picture's size in pixels and the colour that leads it, read in the page.
async function readPicture(url) {
  const image = new Image()
  image.src = asset(url)
  await image.decode()
  const size = [image.naturalWidth, image.naturalHeight]
  const canvas = document.createElement("canvas")
  canvas.width = 64
  canvas.height = Math.max(1, Math.round((64 * size[1]) / size[0]))
  const context = canvas.getContext("2d", { willReadFrequently: true })
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return { size, colour: dominant(context.getImageData(0, 0, canvas.width, canvas.height).data) }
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
  const [picture, setPicture] = useState({ ...EXAMPLE, size: null, colour: null })
  const [problem, setProblem] = useState("")
  const [over, setOver] = useState(false)
  const [copied, setCopied] = useState("")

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

  // The example's label is measured too, so it is never shown stretched without saying so.
  useEffect(() => {
    readPicture(EXAMPLE.url).then((read) => setPicture((now) => (now.own ? now : { ...now, ...read })), () => {})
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
      setPicture((now) => {
        if (now.own) URL.revokeObjectURL(now.url)
        return { url, name: file.name, own: true, svg: type === "image/svg+xml", ...read }
      })
    } catch {
      URL.revokeObjectURL(url)
      setProblem(`${file.name} could not be read as a picture.`)
    }
  }, [])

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
  const laid = layLabel(picture.url)
  const name = shape.name.toLowerCase()
  const fit = picture.size && fitOf(picture.size, form)
  const wash = stage === "label" ? washOf(picture.colour) : stage === "own" ? washOf(hexToRgb(own)) : STAGES.find((item) => item.id === stage).wash
  const command = commandFor(form, picture.own ? picture.name : null)
  // The product as a world file would give it (world/Products.js). An SVG read from a file has
  // no name to say so: the ending after # is ignored by the browser and read by the kit, which
  // draws an SVG sharp at the texture's size.
  const product = useMemo(() => ({
    id: "yours",
    form,
    label: picture.svg ? `${laid.url}#label.svg` : laid.url,
    at: [0, 0, 0],
    turn: -0.35,
    height: productHeight(form),
    finish: finish.finish,
    cold: takesCold(form) && cold,
    drag: true,
  }), [form, picture.svg, laid.url, finish, cold])

  const copy = () => {
    navigator.clipboard.writeText(command).then(() => setCopied("Copied."), () => setCopied("Copying is not available here: select the command instead."))
    setTimeout(() => setCopied(""), 2500)
  }

  return (
    <main id="main-content" className="play" data-over={over || undefined} style={{ "--play-light": wash.light, "--play-deep": wash.deep }}>
      <div className="play-wash" aria-hidden="true" />
      {mode && mode !== "html" && <PlayStage product={product} frame={frame} lite={mode === "lite"} still={still} onFailure={() => setMode("html")} />}
      <div ref={frame} className="play-stage" data-journey-turn tabIndex={0} role="group" aria-label={`Your label on the ${shape.name.toLowerCase()}. The left and right arrow keys turn it.`}>
        {mode === "html" && <Flat form={form} label={laid.url} cold={takesCold(form) && cold} frame={frame} still={still} />}
        <p className="play-hint" aria-hidden="true">Drag to turn it</p>
      </div>

      <section className="play-panel" aria-labelledby="play-title">
        <p className="play-eyebrow">Playground · the product kit</p>
        <h1 id="play-title">Drop your label</h1>
        <p className="play-lede">Put your own artwork on a real pack and turn it in studio light. This is the drawing a site made by the skill uses.</p>
        <p className="play-private">Your picture stays on this device: the page reads it here and sends it nowhere.</p>

        <label className="play-drop">
          <input type="file" accept={TYPES.join(",")} onChange={(event) => take(event.target.files?.[0])} />
          {/* The label's shape, with the picture in it at its own shape, so a wrong one shows. */}
          <span className="play-drop__shape" style={{ aspectRatio: `${shape.label[0]} / ${shape.label[1]}`, backgroundImage: `url("${asset(picture.url)}")` }}></span>
          <span className="play-drop__mm">{mm(shape.label[0])} × {mm(shape.label[1])} mm · {Math.round(shape.label[0] * 10)} × {Math.round(shape.label[1] * 10)} px</span>
          <span className="play-drop__words">
            <b>{over ? "Let go to put it on" : "Drop your label here, or choose a file"}</b>
            <span>The {name}&rsquo;s label is this shape; at 10 px a mm or more it is sharp close up. PNG, JPEG, WebP or SVG.</span>
          </span>
        </label>

        <div className="play-fit" role="status">
          {problem ? <p className="play-problem">{problem}</p> : fit && (
            <>
              <p><b>{picture.own ? picture.name : `Showing ${picture.name}`}</b>: {picture.size[0]} × {picture.size[1]} px.</p>
              {fit.turned && <p>{sentence(fit.note)}, as its own shape says: a site made with it lays it the same way, never stretched.</p>}
              {!fit.own && <p className="play-warn">Not the {name}&rsquo;s own shape: it is {fit.aspect.toFixed(2)} wide to 1 tall, the {name}&rsquo;s label {fit.wants.toFixed(2)}.{fit.turned ? "" : ` Laid on, it is ${fit.by}% ${fit.way} across.`} For the {name}&rsquo;s own artwork, ask for {mm(fit.want[0])} × {mm(fit.want[1])} mm.</p>}
              {fit.own && !fit.turned && <p>The {name}&rsquo;s own shape ({mm(fit.want[0])} × {mm(fit.want[1])} mm): laid on as it is.</p>}
              {fit.soft && <p>At {fit.sharp} px a mm it looks soft close up; 10 or more is sharp.</p>}
            </>
          )}
        </div>

        <fieldset className="play-group">
          <legend>Form</legend>
          <div className="play-chips">
            {FORMS.map((item) => (
              <label key={item.id} className="play-chip">
                <input type="radio" name="form" value={item.id} checked={form === item.id} onChange={() => setForm(item.id)} />
                <span>{item.name}</span>
              </label>
            ))}
          </div>
          <p className="play-note">{shape.is.charAt(0).toUpperCase() + shape.is.slice(1)}.</p>
        </fieldset>

        <fieldset className="play-group">
          <legend>Finish</legend>
          <div className="play-chips">
            {choices.map((item) => (
              <label key={item.id} className="play-chip">
                <input type="radio" name="finish" value={item.id} checked={finish.id === item.id} onChange={() => setFinishes({ ...finishes, [form]: item.id })} />
                <span>{item.name}</span>
              </label>
            ))}
          </div>
          {takesCold(form) && (
            <label className="play-check">
              <input type="checkbox" checked={cold} onChange={(event) => setCold(event.target.checked)} />
              <span>Cold drops, as from the fridge</span>
            </label>
          )}
        </fieldset>

        <fieldset className="play-group">
          <legend>Stage</legend>
          <div className="play-chips">
            {STAGES.map((item) => (
              <label key={item.id} className="play-chip play-chip--swatch">
                <input type="radio" name="stage" value={item.id} checked={stage === item.id} onChange={() => setStage(item.id)} />
                <span><i style={{ background: item.wash ? item.wash.light : washOf(picture.colour).light }} aria-hidden="true" />{item.name}</span>
              </label>
            ))}
            <label className="play-chip play-chip--swatch">
              <input type="radio" name="stage" value="own" checked={stage === "own"} onChange={() => setStage("own")} />
              <span><i style={{ background: washOf(hexToRgb(own)).light }} aria-hidden="true" />Your colour</span>
            </label>
            {stage === "own" && (
              <label className="play-colour">
                <input type="color" value={own} onChange={(event) => setOwn(event.target.value)} />
                <span>Pick it</span>
              </label>
            )}
          </div>
        </fieldset>

        <div className="play-make">
          <h2>Make the site</h2>
          <div className="play-command">
            <code>{command}</code>
            <button type="button" onClick={copy}>Copy</button>
          </div>
          <p className="play-note" role="status">{copied}</p>
          <p className="play-note">Lays down a product site in my-site with your label on the {shape.name.toLowerCase()}. Then run npm install and npm run dev in it.</p>
          {mode === "html" && <p className="play-note">This browser is not drawing 3D here, so you see the flat picture a site made by the skill shows in that case.</p>}
          <p className="play-links"><a href="../can/">See the can example</a><a href="https://github.com/haseeb090/3d-world-building">The skill on GitHub</a></p>
        </div>
      </section>
    </main>
  )
}

const hexToRgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))
