"use client"

import { useEffect, useState } from "react"

// Added by the demo build. On short screens the palette picker folds away; this opens and closes it.
export default function PaletteToggle() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    document.documentElement.toggleAttribute("data-demo-palettes", open)
    if (!open) return
    const close = (event) => event.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", close)
    return () => window.removeEventListener("keydown", close)
  }, [open])
  return (
    <button type="button" className="demo-bar__palettes" aria-expanded={open} onClick={() => setOpen(!open)}>
      Palettes <span aria-hidden="true">{open ? "▴" : "▾"}</span>
    </button>
  )
}
