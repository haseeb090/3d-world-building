"use client"

import { useEffect, useState } from "react"
import { DEFAULT_THEME, STORE, THEMES } from "@/components/journey/theme"

// The themes on trial, to compare on the real page. It shows while theme.js holds more than one
// theme. When one is chosen: make it DEFAULT_THEME, delete the others, and take this component
// out of app/layout.js. A choice is kept for the visit; choosing reloads the page, because the
// 3D model's paints are baked into its geometry when the page loads.
export default function ThemePicker() {
  const [current, setCurrent] = useState(DEFAULT_THEME)
  const ids = Object.keys(THEMES)

  // Read after hydration, so the server's markup matches.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setCurrent(document.documentElement.dataset.theme || DEFAULT_THEME))
    return () => cancelAnimationFrame(frame)
  }, [])

  if (ids.length < 2) return null

  const choose = (id) => {
    try {
      window.sessionStorage.setItem(STORE, id)
    } catch {}
    const url = new URL(window.location.href)
    url.searchParams.delete("theme")
    // (With a place on the page left in it the browser would only scroll there, and load nothing.)
    url.hash = ""
    window.location.replace(url)
  }

  return (
    <div className="theme-picker" role="group" aria-label="Palette on trial">
      <span>Palette on trial</span>
      {ids.map((id) => (
        <button key={id} type="button" aria-pressed={id === current} title={THEMES[id].why} onClick={() => choose(id)}>
          {THEMES[id].label}
          {id === DEFAULT_THEME ? " (the default)" : ""}
        </button>
      ))}
    </div>
  )
}
