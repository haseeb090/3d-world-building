"use client"

import { useEffect, useRef, useState } from "react"
import { asset } from "../asset"
import { ramp } from "../journeys/rig"
import { lookNumber } from "../light"
import { getRide, setReady, setUi, stepRide } from "../store"
import { cover, cropAt, filmStep, fitTop, frameAt, frameCount, frameUrl, keepFor, letGo, nearest, nextFetch, onScreen, stopFrames } from "./frames"
import "./film.css"

// A film played by the scroll: a journey whose `film` is set (frames.js says what it holds) is
// drawn here, frame by frame, on a 2D canvas behind the page. No WebGL is asked for, and a site
// of films alone never loads three.js: the shell does not mount the 3D stage for such a page.
//
// The canvas is drawn only when the frame changes. The film steps the ride itself, so the copy,
// the notes and the tone of the page follow it as they follow the scene. Until its first frame
// is up the page shows the poster (FilmPoster.js, a real <img> in the server's HTML), and the
// canvas takes over from it without a jump: both are laid out the same way.
//
// Frames are fetched coarse to fine and kept as they came; only those near the visitor are
// decoded, and while the exact frame is on its way the nearest one in hand is shown (frames.js).
// Between two frames the film shows one or the other, never the two blended: a blend of two
// frames of a move is a double image.
//
// A weak machine (lite) and one with no WebGL take the half-size set where there is one, and
// decode at half size where there is not. Reduced motion fetches and shows the frames at the
// stops alone, and cuts between them.

const smooth = (from, to, x) => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return k * k * (3 - 2 * k)
}

// A frame as a bitmap `width` pixels wide (its own width where none is given). A drawing (SVG)
// has no size of its own to keep, so it is drawn at the size it is shown at.
async function bitmapOf(blob, width) {
  if (!blob.type.includes("svg")) return createImageBitmap(blob, width ? { resizeWidth: width, resizeQuality: "medium" } : undefined)
  const url = URL.createObjectURL(blob)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const w = width || image.naturalWidth
    const h = Math.round((w * image.naturalHeight) / image.naturalWidth)
    const canvas = new OffscreenCanvas(w, h)
    // Drawn on the processor, not the graphics chip: a drawing of many paths is quicker there,
    // and the chip is left free for the page.
    canvas.getContext("2d", { willReadFrequently: true }).drawImage(image, 0, 0, w, h)
    return canvas.transferToImageBitmap()
  } finally {
    URL.revokeObjectURL(url)
  }
}

// The frames of one set: fetched in the order frames.js gives, the files kept as they came, the
// few near the visitor decoded. `wake` is called when something arrives.
function frameStore(set, count, stops, wake) {
  const files = new Map()
  const taken = new Set()
  const decoded = new Map()
  const decoding = new Set()
  let fetching = 0
  let want = 0
  let alive = true
  let width = 0 // what frames are decoded at (0: their own size)
  let keep = 8
  // A drawing is drawn into its bitmap on the page's own thread: one at a time, so the page gets
  // its pictures in between. A photograph is decoded off it, three at a time.
  const most = /\.svg(\?|$)/i.test(frameUrl(set.frames, 0)) ? 1 : 3
  const pump = () => {
    while (alive && fetching < 6) {
      const n = nextFetch(count, taken, want, stops, getRide().still)
      if (n < 0) return
      taken.add(n)
      fetching += 1
      fetch(asset(frameUrl(set.frames, n)))
        .then((response) => (response.ok ? response.blob() : Promise.reject(response.status)))
        .then((blob) => {
          files.set(n, blob)
          wake()
        })
        .catch(() => {})
        .finally(() => {
          fetching -= 1
          pump()
        })
    }
  }
  const decode = (n) => {
    if (n < 0 || n >= count || decoded.has(n) || decoding.has(n) || !files.has(n) || decoding.size >= most) return
    decoding.add(n)
    bitmapOf(files.get(n), width)
      .then((bitmap) => {
        if (!alive || bitmap.width !== (width || bitmap.width)) return bitmap.close()
        decoded.set(n, bitmap)
        for (const far of letGo([...decoded.keys()], want, keep)) {
          decoded.get(far).close()
          decoded.delete(far)
        }
        wake()
      })
      .catch(() => {})
      .finally(() => decoding.delete(n))
  }
  return {
    // The visitor is at frame n, going `way` (1 or -1) at `speed` frames a frame. On the move the
    // next few frames are decoded; at rest, while the visitor reads, as many either side as the
    // budget allows, the way they last went first, so the next move plays from frames in hand.
    want(n, way, speed) {
      if (n !== want) {
        want = n
        pump()
      }
      decode(n)
      const resting = speed < 0.05
      const ahead = resting ? Math.floor(keep * 0.7) : Math.min(12, 3 + Math.ceil(speed * 4))
      for (let k = 1; k <= ahead; k++) decode(n + k * way)
      const behind = resting ? Math.floor(keep * 0.25) : 1
      for (let k = 1; k <= behind; k++) decode(n - k * way)
    },
    // Decoded at a new width: what was decoded at the old one goes.
    size(next) {
      const across = next || set.size[0]
      keep = keepFor(across, (across * set.size[1]) / set.size[0])
      if (next === width) return
      width = next
      decoded.forEach((bitmap) => bitmap.close())
      decoded.clear()
    },
    get: (n) => decoded.get(n),
    nearest: (n, way) => nearest(decoded.keys(), n, way),
    start: pump,
    dispose() {
      alive = false
      decoded.forEach((bitmap) => bitmap.close())
      decoded.clear()
    },
  }
}

// Notes pinned to a point of the frame ([u, v], 0 to 1), written out as the scene writes its own
// (world/Scene.js): each in its own time once the visitor reaches it, clear of the copy column,
// turned to whichever side has room. A film moves under them only between stops, so a film's
// notes belong to its holds.
function placeNotes(journey, ride, box, crop, width, height, delta, pens, sizes) {
  const portrait = width < height
  for (const label of journey.labels || []) {
    const element = ride.labels.get(label.id)
    if (!element) continue
    const t = ride.t
    const due = t >= label.from
    const before = pens.get(label.id) || 0
    const fade = 1 - smooth(label.to - 0.12, label.to, t)
    const [left, y] = onScreen(label.anchor, box, crop)
    const column = label.loose ? 0 : ride.clear[1]
    const clear = column ? smooth(column - 10, column + 36, left) : 1
    const visible = !(label.wide && portrait) && (due || before > 0) && fade * clear > 0.01 && left > -0.025 * width && left < 1.025 * width && y > 0 && y < height
    if (!visible) {
      if (element.style.opacity !== "0") element.style.opacity = "0"
      if (!due && before > 0) pens.set(label.id, 0)
      continue
    }
    const written = ride.still ? (due ? 1 : 0) : Math.min(1, Math.max(0, before + (due ? delta / (label.kind === "lead" ? 1.15 : 0.8) : -delta / 0.3)))
    let size = sizes.get(label.id)
    if (size === undefined) {
      const words = element.lastElementChild
      const offset = (name) => parseFloat(element.style.getPropertyValue(name)) || 0
      size = [Math.max(words?.offsetWidth || 260, words?.firstElementChild?.scrollWidth || 0) + offset("--tx"), (words?.offsetHeight || 56) + offset("--ty") + 4]
      sizes.set(label.id, size)
    }
    let side = label.side
    const room = size[0] + 28
    const toRight = width - left
    const toLeft = left - column
    if (side === "right" && toRight < room && toLeft > toRight) side = "left"
    else if (side === "left" && toLeft < room && toRight > toLeft) side = "right"
    const slide = portrait ? 420 : side === "below" ? 160 : 0
    const placed = side === "left" ? Math.min(Math.max(left, room), left + slide) : Math.max(Math.min(left, width - room), left - slide)
    const top = side === "below" ? y : Math.max(y, ride.clear[0] + size[1] + 10)
    element.style.transform = `translate3d(${placed.toFixed(1)}px, ${top.toFixed(1)}px, 0)`
    const astray = portrait ? 1 - smooth(24, 64, Math.abs(placed - left)) : 1
    element.style.opacity = (fade * clear * astray).toFixed(2)
    if (element.dataset.side !== side) element.dataset.side = side
    if (written !== before) {
      pens.set(label.id, written)
      element.style.setProperty("--draw", written.toFixed(3))
    }
  }
}

export default function FilmStage({ mode, journey }) {
  const film = journey?.film
  const host = useRef(null)
  const canvasRef = useRef(null)
  // A tall window takes the film's portrait set, where it has one.
  const [tall, setTall] = useState(false)
  useEffect(() => {
    const look = () => setTall(window.matchMedia("(orientation: portrait)").matches)
    look()
    window.addEventListener("resize", look, { passive: true })
    return () => window.removeEventListener("resize", look)
  }, [])
  const portrait = tall && Boolean(film?.portrait)
  const small = mode !== "full"

  useEffect(() => {
    if (!film) return
    const stage = host.current
    const canvas = canvasRef.current
    const context = canvas.getContext("2d")
    stage.removeAttribute("data-ready")
    setReady(false)
    const from = portrait ? film.portrait : film
    const set = { frames: small && from.half ? from.half : from.frames, size: from.size }
    // Where the set shown lies on the full frame, at the frame on the screen (a phone cut may
    // follow its subject, frame by frame).
    const cropOf = (n) => (portrait ? cropAt(film.portrait.crop, Math.max(0, n)) : [0, 0, 1, 1])
    const top = portrait && film.portrait.fit === "top"
    const svg = typeof set.frames === "string" ? set.frames.endsWith(".svg") : String(set.frames[0]).endsWith(".svg")
    const count = frameCount(film)
    const last = count - 1
    const stops = stopFrames(film.at, journey.beats.length)
    let dirty = true // something arrived, or the window changed: look again
    const store = frameStore(set, count, stops, () => {
      dirty = true
    })
    store.start()
    const pens = new Map()
    const sizes = new Map()
    let shown = Math.min(last, Math.max(0, frameAt(film.at, getRide().t)))
    let drawn = -1
    let box = [0, 0, 1, 1]
    let across = 0
    let tallNow = false
    let before = performance.now()
    let frame = 0
    let ready = false
    let way = 1

    const tick = (now) => {
      frame = requestAnimationFrame(tick)
      const delta = Math.min((now - before) / 1000, 0.1)
      before = now
      const width = window.innerWidth
      const height = window.innerHeight
      const ride = stepRide(delta, width < height)
      // The scroll is the clock: the film runs to where the ride is, at no more than its pace.
      const wanted = Math.min(last, Math.max(0, frameAt(film.at, ride.t)))
      const was = shown
      shown = ride.still ? wanted : filmStep(shown, wanted, delta, film.pace)
      if (shown !== was) way = Math.sign(shown - was)
      const n = Math.round(shown)
      // The canvas at the window's size, in device pixels (one on a weak machine).
      const dpr = Math.min(window.devicePixelRatio || 1, small ? 1 : 2)
      if (width !== across || width < height !== tallNow || canvas.width !== Math.round(width * dpr)) {
        across = width
        tallNow = width < height
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
        box = top ? fitTop(set.size, [width, height]) : cover(set.size, [width, height], (portrait && film.portrait.focus) || film.focus)
        sizes.clear()
        // A drawing is decoded at the size it is drawn; a photograph at its own, or half.
        store.size(svg ? Math.round(box[2] * dpr) : small && !from.half ? Math.round(set.size[0] / 2) : 0)
        drawn = -1
      }
      store.want(n, way, Math.abs(shown - was))
      if (dirty || n !== drawn) {
        dirty = false
        const pick = store.get(n) ? n : store.nearest(n, way)
        const bitmap = pick >= 0 && store.get(pick)
        if (bitmap && pick !== drawn) {
          context.imageSmoothingQuality = small ? "low" : "high"
          context.drawImage(bitmap, box[0] * dpr, box[1] * dpr, box[2] * dpr, box[3] * dpr)
          drawn = pick
          stage.dataset.journeyFrame = pick
          if (!ready) {
            ready = true
            stage.setAttribute("data-ready", "")
            setReady(true)
          }
        }
      }
      placeNotes(journey, ride, box, cropOf(drawn), width, height, delta, pens, sizes)
      // The copy takes its tone from the journey's light, as over the scene.
      setUi(lookNumber("journey", ramp(journey.daylight, ride.t), "ui"))
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      store.dispose()
      context.clearRect(0, 0, canvas.width, canvas.height)
      setReady(false)
    }
  }, [film, journey, portrait, small])

  if (!film) return null
  return (
    <div ref={host} className="journey-film" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  )
}
