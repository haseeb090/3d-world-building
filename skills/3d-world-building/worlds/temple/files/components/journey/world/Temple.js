"use client"

import Lanterns from "./Lanterns"
import Moss from "./Moss"
import Wood from "./Wood"

// What this world has beside world.js: a wood drawn as pictures of trees, the nap of the moss, and
// lanterns that each light in their own time. A journey names it as its `Scene`.
export default function Temple({ lite }) {
  return (
    <>
      <Wood />
      {!lite && <Moss />}
      <Lanterns lite={lite} />
    </>
  )
}
