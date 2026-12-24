"use client"

import { useEffect, useSyncExternalStore } from "react"
import { HOME } from "../journey/journeys/home"
import { phoneStop } from "../journey/journeys/rig"
import Stage from "../journey/Stage"
import { setClick, setJourney, setPointer, setStand, setTarget } from "../journey/store"
import { getSet, standOf, watchSet } from "./set"
import Studio, { POSES, SPIN, hurry } from "./Studio"

// The engine's own stage, for the playground's one page: its journey is made once, since a new
// one would hide the stage and compile it all again, and only the numbers in it change.
const JOURNEY = {
  ...HOME,
  Scene: Studio,
  sceneMoves: "ride",
  sunSpin: () => SPIN.angle,
  poses: POSES,
  stand: { amount: () => 1, eye: [0, 0.8, 3.5], foot: [0, 0, 0], height: 1, width: 1 },
}

// Frames the product into the box the page keeps for it (`frame`), whatever the form and the
// window: by the journey's stand on a wide window, by the phone's own rail on a tall one.
function frameProduct(form, box) {
  const { height, width, eye, aside } = standOf(form)
  const [across, down] = [document.documentElement.clientWidth, window.innerHeight]
  Object.assign(JOURNEY.stand, { height, width, eye, foot: [aside, 0, 0] })
  setStand([box.left, box.top, box.right, box.bottom])
  // The box's middle and its size as shares of the window, and the lens that fills it.
  const fov = 40
  const see = 2 * Math.tan((fov * Math.PI) / 360) // metres seen for each metre away
  const far = Math.max(height / (0.8 * (box.height / down)), width / (0.84 * (box.width / down))) / see
  const middle = 1 - (2 * (box.top + box.height * 0.5)) / down
  JOURNEY.cameraPortrait = phoneStop([aside, height / 2, 0], far, middle, (eye[1] - height / 2) * (far / eye[2]), 0, 2, fov)
  hurry()
}

export default function Room({ form, frame, lite, onFailure }) {
  // What stands there is framed, and the one asked for only once it does.
  const shown = useSyncExternalStore(watchSet, () => getSet().shown, () => null) || form

  useEffect(() => {
    setJourney(JOURNEY)
    setTarget(1.5)
    const point = (event) => {
      setPointer((event.clientX / document.documentElement.clientWidth) * 2 - 1, 1 - (event.clientY / document.documentElement.clientHeight) * 2, event.pointerType !== "touch")
      if (event.buttons) hurry() // a drag
    }
    const click = (event) => {
      if (!event.target.closest?.("a, button, input, textarea, select, label, summary")) setClick((event.clientX / document.documentElement.clientWidth) * 2 - 1, 1 - (event.clientY / document.documentElement.clientHeight) * 2)
    }
    window.addEventListener("pointermove", point, { passive: true })
    window.addEventListener("click", click)
    window.addEventListener("keydown", hurry)
    return () => {
      window.removeEventListener("pointermove", point)
      window.removeEventListener("click", click)
      window.removeEventListener("keydown", hurry)
      setJourney(null)
    }
  }, [])

  useEffect(() => {
    // Its padding is kept clear: the line that says it turns stands there.
    const place = () => {
      if (!frame.current) return
      const { left, top, width, height } = frame.current.getBoundingClientRect()
      frameProduct(shown, new DOMRect(left, top, width, height - parseFloat(getComputedStyle(frame.current).paddingBottom)))
    }
    place()
    const watcher = new ResizeObserver(place)
    watcher.observe(frame.current)
    window.addEventListener("resize", place)
    return () => {
      watcher.disconnect()
      window.removeEventListener("resize", place)
    }
  }, [shown, frame])

  return <Stage lite={lite} onFailure={onFailure} />
}
