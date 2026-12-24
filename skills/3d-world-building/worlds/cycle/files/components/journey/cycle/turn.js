import { hushClick, stirScene } from "../store"

// The bicycle turned by the visitor's hand: a drag across it (or the arrow keys on it) turns it, it
// runs on a little when let go, and it turns back as the page moves on.
const hand = { turn: 0, speed: 0, held: false }
const PIXEL = 0.0055 // radians it turns for each pixel dragged

// The turn to add on this picture. `own` is how much of it the page lets through, 0 to 1.
export function turned(own, step, still) {
  if (!hand.held && hand.speed) {
    hand.turn += hand.speed * step
    hand.speed = still || Math.abs(hand.speed) < 0.02 ? 0 : hand.speed * Math.exp(-step * 3.2)
    stirScene()
  }
  // Out of sight of it, it is put back the short way round.
  if (own === 0) hand.turn = hand.speed = 0
  else if (own < 1) hand.turn = Math.atan2(Math.sin(hand.turn), Math.cos(hand.turn))
  return hand.turn * own
}

// For the box on the page that the bicycle is seen through.
export const turnedBy = {
  onPointerDown(event) {
    if (event.button) return
    event.currentTarget.setPointerCapture(event.pointerId)
    Object.assign(hand, { held: true, speed: 0, x: event.clientX, from: event.clientX, when: event.timeStamp })
  },
  onPointerMove(event) {
    if (!hand.held) return
    const by = (event.clientX - hand.x) * PIXEL
    hand.turn += by
    hand.speed = (by / Math.max(8, event.timeStamp - hand.when)) * 1000
    Object.assign(hand, { x: event.clientX, when: event.timeStamp })
    stirScene()
  },
  onPointerUp(event) {
    if (!hand.held) return
    hand.held = false
    if (event.timeStamp - hand.when > 80) hand.speed = 0
    hand.speed = Math.max(-5, Math.min(5, hand.speed))
    if (Math.abs(event.clientX - hand.from) > 5) hushClick()
    stirScene()
  },
  onPointerCancel() {
    Object.assign(hand, { held: false, speed: 0 })
  },
  onKeyDown(event) {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!way) return
    event.preventDefault()
    hand.turn += way * 0.26
    stirScene()
  },
}
