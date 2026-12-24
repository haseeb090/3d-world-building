"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { noteMarks } from "./notes"
import { ramp, reading } from "./journeys/rig"
import { lookNumber } from "./light"
import { getReady, getRide, registerLabel, setClear, setClick, setCopy, setJourney, setPointer, setStand, setTaken, setTarget } from "./store"

// Where the stylesheet docks the words at the foot of the window (journey.css says it the same way):
// a phone, and any window as tall as it is wide, which the camera frames for it too.
const docked = () => window.matchMedia("(max-width: 767px) and (min-height: 481px), (orientation: portrait)").matches

// What keeps a beat's words in their place in the window: their own panel, or the one it is set in
// (a product's words, beside the box they leave free for it).
const holder = (words) => words?.closest(".journey-panel") || words

// How much of a beat its words keep their place in the window for, once the page has brought them
// there: from then on the foot of the beat takes them up with it, over what they speak of.
const stays = (section, order, share) => {
  const panel = holder(section.querySelector("[data-journey-panel]"))
  if (!panel) return 1
  const { position, top, bottom } = getComputedStyle(panel)
  if (position === "fixed") return 1
  const viewport = window.innerHeight
  // An opening's words rise with the page: over a scene they go at once, over a still picture a little
  // later, and where the window is too small to hold them they are read by scrolling on.
  if (position !== "sticky") return panel.getBoundingClientRect().bottom + window.scrollY > viewport ? 1 : getRide().flat ? 0.5 : 0.12
  const place = top !== "auto" ? parseFloat(top) : viewport - panel.offsetHeight - parseFloat(bottom)
  if (place + panel.offsetHeight > viewport) return 1 // taller than the window: read by scrolling on
  const scrolled = section.offsetHeight - parseFloat(getComputedStyle(section).paddingBottom) - place - panel.offsetHeight
  return Math.min(1, Math.max(0.12, (scrolled + share * (order ? viewport : Math.min(viewport, scrolled))) / section.offsetHeight))
}

// The boxes the words of an element fill, line by line, [x0, y0, x1, y1] px in the window. What is there
// for a screen reader alone fills none.
const linesOf = (element) => {
  const range = document.createRange()
  const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  const boxes = []
  while (texts.nextNode()) {
    if (!texts.currentNode.data.trim() || texts.currentNode.parentElement.getBoundingClientRect().width < 4) continue
    range.selectNodeContents(texts.currentNode)
    for (const { left, top, right, bottom } of range.getClientRects()) boxes.push([left, top, right, bottom])
  }
  return boxes
}

// A colour as the browser says it (any of the ways CSS has of writing one), as [r, g, b, a], a from 0 to 1.
let paper = null
const channels = (colour) => {
  paper ||= Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })
  paper.clearRect(0, 0, 1, 1)
  paper.fillStyle = colour
  paper.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = paper.getImageData(0, 0, 1, 1).data
  return [r, g, b, a / 255]
}

// The tone the copy takes over the scene at a point on a journey: light where it is day there.
const toneAt = (journey, t) => (lookNumber("journey", ramp(journey.daylight, t), "ui") > 0.5 ? "light" : "dark")

// One page of the ride: a journey's beats as tall sections of copy over the scene the shell keeps
// running (JourneyShell). `journey` is the ride (see journeys/), `panel(key)` the copy for a beat.
export default function JourneyPage({ journey, panel }) {
  const mainRef = useRef(null)
  const layRef = useRef(null) // the page's own `lay` and `settle`, for what watches the scene
  const chapterRef = useRef(0)
  const [chapter, setChapter] = useState(0)
  const { beats, chapters } = journey
  // Each note's marks are worked out once, the same on the server and in the browser.
  const notes = useMemo(
    () => (journey.labels || []).map(({ id, title, detail, kind, from, to }) => ({ id, title, detail, kind, marks: noteMarks(id, title, kind), beat: Math.min(beats.length - 1, Math.floor((from + to) / 2)) })),
    [journey, beats]
  )
  // The first beat of each chapter is the rail's anchor for it.
  const anchors = useMemo(() => new Set(chapters.map((entry) => beats.find((item) => item.chapter === entry.id)?.key)), [beats, chapters])

  // Scroll position to timeline target, plus the rail's chapter and progress.
  useEffect(() => {
    const main = mainRef.current
    const sections = [...main.querySelectorAll("[data-journey-beat]")]
    const last = beats.length - 0.001
    const chapterIndex = Object.fromEntries(chapters.map((entry, index) => [entry.id, index]))
    let tops = []
    let heights = []
    // How far down the page the visitor is, for the two things drawn from it. It is written to
    // them alone: on the page itself every scroll had the browser work the style of everything
    // in the page out again, which was most of what a scroll cost a slow machine.
    const followers = [...main.querySelectorAll(".journey-rail, .journey-cue")]
    let progress = ""
    let foot = ""
    let here = -1
    let copy = ""
    let windows = []
    let share = 0.5
    let across = 0 // the window as it was last measured
    let high = 0
    let cut = false // the words change in place, one beat's for the next's
    let landed = false // whether a visit that began at a chapter has been brought to it
    // The scene is the same one for every page: this page's ride takes it over from here.
    setJourney(journey)

    // The shade behind the words that are up: where they come to stand in the window, for the
    // stylesheet, and for the picture where that lays the shade itself (`data-filter`,
    // world/filter.js). A site's own `::before` stands: then the picture keeps out of it.
    const lay = (now) => {
      if (!main.isConnected) return // the page has just been left
      const up = [...sections].findIndex((section) => section.dataset.words === "up")
      const panel = sections[up]?.querySelector("[data-journey-panel]")
      const side = panel ? journey.sides?.[beats[up].key] || "left" : "none"
      main.dataset.side = side
      const viewport = window.innerHeight
      const phone = docked()
      const box = {}
      // What no note is written over: these words, line by line, and the rail.
      const rail = main.querySelector(".journey-rail")?.getBoundingClientRect()
      const taken = rail?.width ? [[rail.left, rail.top, rail.right, rail.bottom]] : []
      if (panel) {
        const { left, top, width, height } = panel.getBoundingClientRect()
        const held = holder(panel).getBoundingClientRect()
        const style = getComputedStyle(holder(panel))
        const y = style.position === "fixed" ? held.top : style.position !== "sticky" ? held.top + window.scrollY : style.top !== "auto" ? parseFloat(style.top) : viewport - held.height - parseFloat(style.bottom)
        Object.assign(box, { x: left, y: y + top - held.top, w: width, h: height })
        Object.entries(box).forEach(([name, value]) => main.style.setProperty(`--copy-${name}`, `${Math.round(value)}px`))
        const rise = box.y - top
        taken.push(...linesOf(panel).map(([x0, y0, x1, y1]) => [x0, y0 + rise, x1, y1 + rise]))
      }
      setTaken(taken)
      // On a phone the shade runs from the words to the edge of the window they stand at: the foot (1),
      // or the head (-1) where a site has set them there.
      const edge = !phone ? 0 : panel && box.y + box.h / 2 < viewport * 0.45 ? -1 : 1
      main.toggleAttribute("data-words-head", edge < 0)
      if (!main.hasAttribute("data-filter")) return setCopy(null)
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
      const sheet = getComputedStyle(main)
      const number = (name) => parseFloat(sheet.getPropertyValue(name)) || 0
      const [r, g, b, a] = channels(sheet.getPropertyValue("--journey-scrim"))
      const own = getComputedStyle(main, side === "right" && !phone ? "::after" : "::before").backgroundImage !== "none"
      const bar = document.querySelector(".site-header")
      const band = bar && getComputedStyle(bar, "::before")
      setCopy({
        now,
        beat: panel && beats[up].key,
        depth: panel && !own ? (number(phone ? "--journey-shade-foot" : "--journey-shade") / 100) * a : 0,
        edge,
        x: box.x + box.w * number("--copy-middle"),
        y: edge > 0 ? box.y + 3 * rem : edge < 0 ? box.y + box.h - 3 * rem : box.y + box.h * 0.5,
        // (Round the words, and no more of a small window than of a large one.)
        wide: box.w * 0.7 + Math.min(14 * rem, window.innerWidth * 0.17),
        high: phone ? Math.max(12 * rem, viewport * 0.26) : box.h * 0.7 + Math.min(12 * rem, viewport * 0.24),
        head: band && band.content !== "none" && band.backgroundImage === "none" ? 0.62 * band.opacity : 0,
        reach: bar ? bar.offsetTop + bar.offsetHeight + 3.5 * rem : 1,
        tint: [r, g, b],
      })
    }
    // Where on the ride's clock the page stands, in beats.
    const clock = () => {
      const scrollY = window.scrollY
      const viewport = window.innerHeight
      const line = scrollY + viewport * share * Math.min(1, scrollY / viewport)
      if (line < tops[0]) return 0
      let index = tops.length - 1
      while (index > 0 && line < tops[index]) index -= 1
      return Math.min(last, Math.max(0, index + (line - tops[index]) / heights[index]))
    }
    // And the scroll that brings it to a time on that clock.
    const scrollTo = (t) => {
      const viewport = window.innerHeight
      const index = Math.min(tops.length - 1, Math.floor(t))
      const line = tops[index] + (t - index) * heights[index]
      return line < viewport * (1 + share) ? line / (1 + share) : line - viewport * share
    }

    const update = () => {
      if (window.innerWidth !== across) return measure() // turned, and scrolled before it says so
      const target = clock()
      setTarget(target)
      const now = (target / last).toFixed(4)
      if (now !== progress) {
        progress = now
        followers.forEach((follower) => follower.style.setProperty("--journey-progress", now))
      }
      // The beat the visitor is in, for the stylesheet.
      const index = Math.floor(target)
      if (index !== here) {
        sections[here]?.removeAttribute("data-here")
        sections[index].setAttribute("data-here", "")
        here = index
      }
      // And whose copy is up: it comes as the camera comes to rest and is gone before it leaves, and
      // the scene is shaded only while it is there, on the side it stands (journey.css).
      const words = windows.map(([from, to]) => (target < from ? "next" : target > to ? "past" : "up"))
      if (words.join() !== copy) {
        copy = words.join()
        words.forEach((word, order) => (sections[order].dataset.words = word))
        lay()
      }
      const next = chapterIndex[beats[index].chapter] ?? 0
      if (next !== chapterRef.current) {
        chapterRef.current = next
        setChapter(next)
      }
    }
    // Under reduced motion the scene cuts from beat to beat, and the words are there while they stand still.
    // Where there is no scene they come and go in the same way, over the one picture.
    const cuts = () => getRide().still || (getRide().flat && !journey.film)
    const measure = () => {
      // A window of another height (a phone turned, a window dragged) has beats of another height: the
      // visitor is kept at the place on the ride they had reached.
      const changed = across && (across !== window.innerWidth || high !== window.innerHeight) && window.scrollY > 0
      const reached = getRide().target
      const read = sections.findIndex((section) => section.dataset.words === "up")
      const before = heights.join()
      across = window.innerWidth
      high = window.innerHeight
      tops = sections.map((section) => section.getBoundingClientRect().top + window.scrollY)
      heights = sections.map((section) => section.offsetHeight || 1)
      copy = ""
      // How far down the window a beat begins to count: where its copy stands (journey.css).
      share = parseFloat(getComputedStyle(main).getPropertyValue("--journey-start")) || 0.5
      cut = cuts()
      windows = cut ? beats.map((entry, index) => [index, index + (index < beats.length - 1 ? stays(sections[index], index, share) : 1)]) : reading(journey, (window.innerWidth <= window.innerHeight && journey.cameraPortrait) || journey.camera)
      // A link to a chapter comes to rest in the middle of the time its words are up.
      sections.forEach((section, index) => {
        if (!index || !section.id) return
        const [from, to] = windows[index]
        section.style.scrollMarginTop = `${Math.round(tops[index] - scrollTo((Math.max(from, index) + Math.min(to, index + 1)) / 2))}px`
      })
      if (changed && heights.join() !== before) {
        // (Whoever was reading a beat still is: its words may be up for another part of it in this window.)
        const [from, to] = windows[read] || [0, beats.length]
        window.scrollTo({ top: scrollTo(reached >= from && reached <= to ? reached : (from + to) / 2), behavior: "instant" })
      }
      // Opened at a chapter's own address, the browser has gone to the top of its beat, before any of this
      // was known: on from there to where its words are up. A visitor who has moved is left where they are.
      if (!landed) {
        landed = true
        const asked = window.location.hash.slice(1)
        const index = asked ? sections.findIndex(({ id }) => id && (id === asked || encodeURIComponent(id) === asked)) : -1
        if (index > 0 && Math.abs(window.scrollY - tops[index]) < 2) sections[index].scrollIntoView({ behavior: "instant" })
      }
      // What the scene must keep its notes and flags clear of: the header bar and, on a wide
      // screen, the column the copy scrolls in.
      const bar = document.querySelector(".site-header .nav-shell")
      const columns = !docked() ? [...main.querySelectorAll(".journey-beat--left .journey-panel--sheet:not(.journey-panel--wide)")] : []
      setClear(bar ? bar.getBoundingClientRect().bottom : 0, Math.max(0, ...columns.map((panel) => panel.getBoundingClientRect().right)))
      // A box the page keeps free for something standing in the scene, as it will lie once its
      // panel has stuck in place.
      const box = main.querySelector("[data-journey-stand]")
      // What lies under the page (the footer), as --journey-foot: part of making room for such a
      // box, so a site's stylesheet can size the last screen to leave the footer its room (the
      // starter's reads none). Only such a page is told, and only when it has changed: told to
      // any other it changed nothing, and had the style of the whole page worked out again.
      if (box) {
        const under = document.documentElement.scrollHeight - (main.getBoundingClientRect().bottom + window.scrollY)
        const now = `${Math.max(0, Math.round(under))}px`
        if (now !== foot) {
          foot = now
          main.style.setProperty("--journey-foot", now)
        }
      }
      if (box?.offsetWidth > 0 && box.offsetParent) {
        const top = (parseFloat(getComputedStyle(box.offsetParent).top) || 0) + box.offsetTop
        const left = box.getBoundingClientRect().left
        setStand([left, top, left + box.offsetWidth, top + box.offsetHeight])
      } else setStand(null)
      update()
    }
    const onPointer = (event) => {
      const page = document.documentElement
      setPointer((event.clientX / page.clientWidth) * 2 - 1, 1 - (event.clientY / page.clientHeight) * 2, event.pointerType !== "touch")
    }
    // A click that lands on nothing of the page's own is passed to the scene, which may have
    // something under it.
    const onClick = (event) => {
      if (event.target.closest?.("a, button, input, textarea, select, label, summary")) return
      const page = document.documentElement
      setClick((event.clientX / page.clientWidth) * 2 - 1, 1 - (event.clientY / page.clientHeight) * 2)
    }

    measure()
    main.dataset.live = ""
    layRef.current = { lay, settle: () => cut !== cuts() && measure() }
    let alive = true
    document.fonts?.ready.then(() => alive && measure())
    // Pictures and anything else that arrives late change how tall the beats are.
    const watcher = new ResizeObserver(measure)
    watcher.observe(main)
    const footer = document.querySelector(".site-footer")
    if (footer) watcher.observe(footer)
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", measure, { passive: true })
    window.addEventListener("pointermove", onPointer, { passive: true })
    window.addEventListener("click", onClick)
    return () => {
      alive = false
      watcher.disconnect()
      window.removeEventListener("click", onClick)
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", measure)
      window.removeEventListener("pointermove", onPointer)
    }
  }, [journey, beats, chapters])

  // Section stops (a journey's `stops: true`), the wheel's part. The browser's own snapping
  // (journey.css) brings keys, the scrollbar, links, Tab and touch to rest on a stop. A wheel or
  // a trackpad that moves the page less than half a beat it brings back to where it was, so each
  // wheel gesture is taken here instead and carries the page one stop on, however small (a
  // trackpad's swipe opens with a pixel or two). A gesture is a run of wheel events with no pause
  // of 200 ms in it: a swipe and its glide, or a few quick notches. One begun while a move is
  // under way is dropped, glide and all. Zoom (ctrl), a sideways wheel, a wheel over something
  // that scrolls itself, and everything under reduced motion are left to the browser.
  useEffect(() => {
    if (!journey.stops) return
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let last = -Infinity // when the last wheel event came
    let goal = null // where a move under way is going, and since when
    let since = 0
    // Where the stylesheet stops the page: each beat's mark, and the footer, whole in view.
    const stops = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      const marks = [...mainRef.current.querySelectorAll("[data-journey-beat]")].map((section) => section.getBoundingClientRect().top + window.scrollY + (parseFloat(getComputedStyle(section, "::before").top) || 0))
      const footer = document.querySelector(".site-footer")
      const foot = footer ? footer.getBoundingClientRect().bottom + window.scrollY - window.innerHeight : max
      return [...marks, foot].map((y) => Math.round(Math.min(max, Math.max(0, y))))
    }
    const scrollsItself = (element, down) => {
      for (let node = element; node instanceof Element && node !== document.body; node = node.parentElement) {
        if (/auto|scroll/.test(getComputedStyle(node).overflowY) && (down ? node.scrollTop + node.clientHeight < node.scrollHeight - 1 : node.scrollTop > 0)) return true
      }
      return false
    }
    const onWheel = (event) => {
      if (motion.matches || event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
      if (window.visualViewport?.scale > 1) return // a page drawn larger is moved about in, not stepped through
      const down = event.deltaY > 0
      if (scrollsItself(event.target, down)) return
      event.preventDefault()
      const now = performance.now()
      const fresh = now - last > 200
      last = now
      if (goal !== null && Math.abs(window.scrollY - goal) > 1 && now - since < 1500) return
      goal = null
      if (!fresh) return
      const y = window.scrollY
      const all = stops()
      const next = down ? all.find((stop) => stop > y + 2) : all.findLast((stop) => stop < y - 2)
      if (next === undefined) return
      goal = next
      since = now
      window.scrollTo({ top: next, behavior: "smooth" })
    }
    window.addEventListener("wheel", onWheel, { passive: false })
    return () => window.removeEventListener("wheel", onWheel)
  }, [journey])
  // End of section stops.

  // Copy tone follows the scene behind it, with hysteresis so it does not flicker at the midpoint.
  useEffect(() => {
    const main = mainRef.current
    let frame = 0
    let frames = 0
    const tick = () => {
      // For its first few frames the scene may still be showing the page before this one.
      const { ui } = getRide()
      const shown = getReady() && frames++ >= 4
      const tone = !shown ? main.dataset.ui : ui > 0.56 ? "light" : ui < 0.44 ? "dark" : main.dataset.ui
      if (main.dataset.ui !== tone) main.dataset.ui = tone
      // Behind light type the picture lays the shade itself, once there is one.
      const filter = shown && tone === "dark" && getRide().filter && !journey.film
      if (main.hasAttribute("data-filter") !== filter) {
        main.toggleAttribute("data-filter", filter)
        layRef.current?.lay(true)
      }
      // The visitor may ask for reduced motion, or the scene be lost, while the page is up.
      layRef.current?.settle()
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [journey])

  const current = chapters[chapter]
  // The cue in two, "scroll" and what that sets off: a page where no scene can be drawn says the first only.
  const cue = /^(scroll\b|.*$)(.*)$/.exec(journey.cueText || "scroll")

  return (
    <main
      ref={mainRef}
      id="main-content"
      className="journey-main"
      data-journey={journey.id}
      data-ui={toneAt(journey, 0)}
      data-side={journey.sides?.[beats[0].key] || "left"}
      /* Section stops (a journey's `stops: true`): one gesture, one section. The page comes to
         rest where each beat is read, by the browser's own scroll snapping (journey.css). */
      data-journey-stops={journey.stops ? "" : undefined}
      /* End of section stops. */
      /* How a visit that begins here opens (`arrive`, the effects kit): said in the page as the
         server sends it, so that the kit's sheet is up from the first paint. */
      data-journey-arrive={journey.arrive?.by}
    >
      <div className="journey-notes" aria-hidden="true">
        {notes.map(({ id, title, detail, kind, marks }) => (
          <div key={id} className={`journey-note journey-note--${kind}${title.length > 24 ? " journey-note--long" : ""}`} ref={(el) => registerLabel(id, el)} style={{ "--tx": `${marks.text[0]}px`, "--ty": `${marks.text[1]}px`, "--long": marks.long }}>
            <svg className="journey-note__marks" width="1" height="1" focusable="false">
              <path className="journey-note__leader" d={marks.leader} pathLength="1" />
              <path className="journey-note__ring" d={marks.ring} pathLength="1" />
              <path className="journey-note__rule" d={marks.rule} pathLength="1" />
            </svg>
            <span className="journey-note__text"><b>{title}</b>{detail && <em>{detail}</em>}</span>
          </div>
        ))}
      </div>
      {chapters.length > 1 && (
        <nav className="journey-rail" aria-label="Chapters">
          <ol>
            {chapters.map((entry) => (
              <li key={entry.id}>
                <a href={`#journey-${entry.id}`} aria-current={entry === current ? "step" : undefined}>
                  <span>{entry.label}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}
      {beats.map((entry, index) => (
        <section
          key={entry.key}
          id={anchors.has(entry.key) ? `journey-${entry.chapter}` : undefined}
          data-journey-beat={entry.key}
          className={`journey-beat journey-beat--${journey.sides?.[entry.key] || "left"} journey-beat--${entry.key}${index ? "" : " journey-beat--opening"}`}
        >
          {panel(entry.key)}
          {notes.some((note) => note.beat === index) && (
            <ul className="journey-said">
              {notes.filter((note) => note.beat === index).map(({ id, title, detail }) => (
                <li key={id}>{detail ? `${title}: ${detail}` : title}</li>
              ))}
            </ul>
          )}
          {journey.cue === entry.key && (
            <p className="journey-cue" aria-hidden="true">
              <span>{cue[1]}<span className="with-scene">{cue[2]}</span></span>
              <svg viewBox="0 0 24 24" width="24" height="24" focusable="false">
                <path d="M6 9 12 15 18 9" />
              </svg>
            </p>
          )}
        </section>
      ))}
    </main>
  )
}
