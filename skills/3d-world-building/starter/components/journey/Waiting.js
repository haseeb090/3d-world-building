"use client"

import { useLayoutEffect } from "react"
import { holdAsset } from "./store"

// In place of a page's own part of the scene while the file it is in is on its way. The first picture waits
// until that part stands in the scene, as it does for any other file, so its shaders are built with the rest.
//
//   const Shop = dynamic(() => import("../bouquet/Shop"), { ssr: false, loading: Waiting })
//   const JOURNEY = { ...HOME, Scene: Shop, sceneMoves: "ride" }
export default function Waiting() {
  useLayoutEffect(() => holdAsset(), [])
  return null
}
