"use client"

import StillPage from "../StillPage"
import { ABOUT } from "../journeys/about"
import { billOf } from "./Bill"
import { LOST_COPY } from "./copy"

// The page for an address that is not there (app/not-found.js), set as the other bills are.
const panel = billOf({ [ABOUT.beats[0].key]: LOST_COPY }, "title")

export default function LostRoute() {
  return <StillPage journey={ABOUT} panel={panel} />
}
