"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"

// (Where its file does not come, the page's own ground is what is seen.)
const IllusionStage = dynamic(() => import("./IllusionStage").catch(() => ({ default: () => null })), { ssr: false })

// The product kit's backdrop part: where there is no WebGL (`mode` "html": no context, or the
// renderer failed), the site's products are still seen, drawn on a 2D canvas behind the copy
// (product/wrap.js). The label really turns as the page moves, the flavour changes and the
// accent follows, read off the journey's `poses` as the scene would.
//
// The shell starts every page in "html" and learns its renderer a moment later, so this waits
// two frames before believing it: a visitor with WebGL never loads the drawing at all.
export default function Illusion({ mode, journey }) {
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setSettled(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  if (!settled || mode !== "html" || !journey || journey.film) return null
  return <IllusionStage journey={journey} />
}
