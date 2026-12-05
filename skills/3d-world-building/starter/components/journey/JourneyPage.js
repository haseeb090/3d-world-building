"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { noteMarks } from "./notes"
import { ramp } from "./journeys/rig"
import { lookNumber } from "./light"
import { getReady, getRide, registerLabel, setClear, setClick, setJourney, setPointer, setStand, setTarget } from "./store"
import "./journey.css"

// The tone the copy takes over the scene at a point on a journey: light where it is day there.
const toneAt = (journey, t) => (lookNumber("journey", ramp(journey.daylight, t), "ui") > 0.5 ? "light" : "dark")

// One page of the ride: a journey's beats as tall sections of copy over the scene the shell keeps
// running (JourneyShell). `journey` is the ride (see journeys/), `panel(key)` the copy for a beat.
export default function JourneyPage({ journey, panel }) {
  const mainRef = useRef(null)
  const chapterRef = useRef(0)
  const [chapter, setChapter] = useState(0)
  const { beats, chapters } = journey
  // Each note's marks are worked out once, the same on the server and in the browser.
  const notes = useMemo(() => (journey.labels || []).map(({ id, title, detail, kind }) => ({ id, title, detail, kind, marks: noteMarks(id, title, kind) })), [journey])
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
    // The scene is the same one for every page: this page's ride takes it over from here.
    setJourney(journey)

    const update = () => {
      const scrollY = window.scrollY
      const viewport = window.innerHeight
      const line = scrollY + viewport * 0.5 * Math.min(1, scrollY / viewport)
      let target = 0
      if (line >= tops[0]) {
        let index = tops.length - 1
        while (index > 0 && line < tops[index]) index -= 1
        target = index + (line - tops[index]) / heights[index]
      }
      target = Math.min(last, Math.max(0, target))
      setTarget(target)
      const now = (target / last).toFixed(4)
      if (now !== progress) {
        progress = now
        followers.forEach((follower) => follower.style.setProperty("--journey-progress", now))
      }
      const next = chapterIndex[beats[Math.floor(target)].chapter] ?? 0
      if (next !== chapterRef.current) {
        chapterRef.current = next
        setChapter(next)
      }
    }
    const measure = () => {
      tops = sections.map((section) => section.getBoundingClientRect().top + window.scrollY)
      heights = sections.map((section) => section.offsetHeight || 1)
      // What the scene must keep its notes and flags clear of: the header bar and, on a wide
      // screen, the column the copy scrolls in.
      const bar = document.querySelector(".site-header .nav-shell")
      const columns = window.innerWidth >= 768 ? [...main.querySelectorAll(".journey-beat--left .journey-panel--sheet:not(.journey-panel--wide)")] : []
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
      const tone = !getReady() || frames++ < 4 ? main.dataset.ui : ui > 0.56 ? "light" : ui < 0.44 ? "dark" : main.dataset.ui
      if (main.dataset.ui !== tone) main.dataset.ui = tone
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const current = chapters[chapter]

  return (
    <main
      ref={mainRef}
      id="main-content"
      className="journey-main"
      data-journey={journey.id}
      data-ui={toneAt(journey, 0)}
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
          <div key={id} className={`journey-note journey-note--${kind}${title.length > 24 ? " journey-note--long" : ""}`} ref={(el) => registerLabel(id, el)} style={{ "--tx": `${marks.text[0]}px`, "--ty": `${marks.text[1]}px` }}>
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
          {journey.cue === entry.key && (
            <p className="journey-cue" aria-hidden="true">
              {journey.cueText || "scroll"}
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
