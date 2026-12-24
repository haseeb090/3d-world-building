"use client"

import { useMemo } from "react"
import JourneyShell from "./JourneyShell"
import JourneyPage from "./JourneyPage"
import "@/app/site.css"

// A page that is the picture of a ride's opening view and no more: one window, and never the scene, so
// there is nothing to wait for. For an address that is not there (routes/LostRoute.js), and as good for a
// notice or a thank-you after a form. It brings the shell and the site's own sheet itself, so its route stands
// outside app/(journey)/.
export default function StillPage({ journey, panel }) {
  const still = useMemo(
    () => ({ ...journey, beats: journey.beats.slice(0, 1), chapters: [], labels: [], poster: journey.poster || journey.film?.poster, film: undefined, stops: false, words: undefined, cue: undefined, arrive: undefined }),
    [journey]
  )
  return (
    <JourneyShell still={still}>
      <JourneyPage journey={still} panel={panel} />
    </JourneyShell>
  )
}
