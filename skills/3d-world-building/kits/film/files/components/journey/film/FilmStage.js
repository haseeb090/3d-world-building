"use client"

import { useEffect, useRef, useState } from "react"
import { asset } from "../asset"
import { ramp } from "../journeys/rig"
import { lookNumber } from "../light"
import { placeNote } from "../placeNote"
import { getRide, setReady, setUi, stepRide } from "../store"
import { cover, cropAt, filmStep, fitTop, frameAt, frameCount, frameUrl, keepFor, letGo, nearest, nextFetch, onScreen, stopFrames } from "./frames"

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
// decode at half size where there is not. The frame such a film rests on is looked at, though: that
// one is fetched whole, and laid over the canvas until the film moves on (not with data saving on).
// Reduced motion fetches and shows the frames at the stops alone, and cuts between them.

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

export default function FilmStage({ mode, journey }) {
  const film = journey?.film
  const host = useRef(null)
  const canvasRef = useRef(null)
  const wholeRef = useRef(null)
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
    const whole = wholeRef.current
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
    let gone = false
    let way = 1
    let stoodOn = -1 // the frame at the last tick, and how long the film has stood on it
    let stood = 0
    let rests = -1 // the frame that is laid over the canvas whole (-1: none)

    const restOn = async (n) => {
      rests = n
      whole.removeAttribute("data-up")
      if (n < 0 || navigator.connection?.saveData) return
      whole.src = asset(frameUrl(from.frames, n))
      try {
        await whole.decode()
        if (rests === n) whole.setAttribute("data-up", "")
      } catch {} // (it moved on, or there is no such file: the small one stays)
    }
    const show = () => {
      if (gone) return
      stage.setAttribute("data-ready", "")
      setReady(true)
    }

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
      if (width !== across || width < height !== tallNow || canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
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
            // (The page opens on the poster, which is whole: from there to a whole one.)
            if (whole && pick === n) restOn(n).then(show)
            else show()
          }
        }
      }
      if (whole && ready) {
        stood = n === stoodOn ? stood + delta : 0
        stoodOn = n
        if (rests >= 0 && rests !== n) restOn(-1)
        if (stood > 0.3 && rests !== n) restOn(n)
      }
      // Notes pinned to a point of the frame ([u, v], 0 to 1). A film moves under them only between
      // stops, so a film's notes belong to its holds.
      for (const label of journey.labels || []) {
        const element = ride.labels.get(label.id)
        if (!element) continue
        const [left, y] = onScreen(label.anchor, box, cropOf(drawn))
        const seen = left > -0.025 * width && left < 1.025 * width && y > 0 && y < height ? 1 : 0
        placeNote(label, element, { point: [left, y], seen }, { ride, t: ride.t, width, height, delta, pens, sizes })
      }
      // The copy takes its tone from the journey's light, as over the scene.
      setUi(lookNumber("journey", ramp(journey.daylight, ride.t), "ui"))
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      store.dispose()
      gone = true
      rests = -1
      whole?.removeAttribute("data-up")
      context.clearRect(0, 0, canvas.width, canvas.height)
      setReady(false)
    }
  }, [film, journey, portrait, small])

  if (!film) return null
  // (Laid out as the canvas and the poster are.)
  const [x, y] = (portrait && film.portrait.focus) || film.focus || [0.5, 0.5]
  const laid = portrait && film.portrait.fit === "top" ? { objectFit: "contain", objectPosition: "50% 0%" } : { objectPosition: `${x * 100}% ${y * 100}%` }
  return (
    <div ref={host} className="journey-film" aria-hidden="true">
      <canvas ref={canvasRef} />
      {small && <img ref={wholeRef} alt="" style={laid} />}
    </div>
  )
}
