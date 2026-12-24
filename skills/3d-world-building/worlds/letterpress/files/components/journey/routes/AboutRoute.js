"use client"

import JourneyPage from "../JourneyPage"
import { ABOUT } from "../journeys/about"
import Press from "../world/Press"
import { billOf } from "./Bill"
import { ABOUT_COPY } from "./copy"

const RIDE = { ...ABOUT, Scene: Press, sceneMoves: "ride" }

export default function AboutRoute() {
  return <JourneyPage journey={RIDE} panel={billOf(ABOUT_COPY, "title")} />
}
