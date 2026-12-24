"use client"

import JourneyPage from "../JourneyPage"
import { HOME } from "../journeys/home"
import Press from "../world/Press"
import { billOf } from "./Bill"
import { HOME_COPY } from "./copy"

// The journey with the press in it: made once, here, since the scene cuts to a new object.
const RIDE = { ...HOME, Scene: Press, sceneMoves: "ride" }

export default function HomeRoute() {
  return <JourneyPage journey={RIDE} panel={billOf(HOME_COPY, "hero")} />
}
