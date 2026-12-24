// How the sleeves in the crate fall. Each stands on its foot: the first to go over lies on the crate's
// front board and the next on it, `each` a little further over; the rest lean back. A choice sends those
// between it and the last one over in turn; each lands, gives a little, and lies still. None can pass
// through the next.
export const LEAN = { back: -0.262, forward: 0.69, each: 0.012 }
// Where their feet are, from the middle of the crate forward: the first, and how far behind it the next.
export const FEET = { first: 1.5, step: 0.13 }
export const lying = (index) => LEAN.forward + index * LEAN.each
const GAP = 0.065 // seconds between one sleeve going and the next
const STEP = 1 / 240

export const createFlick = (count) => ({ angle: Array(count).fill(LEAN.back), speed: Array(count).fill(0), over: Array(count).fill(false), wait: Array(count).fill(0) })

// Moves the crate on by `seconds` toward `choice`; true while anything is still moving.
export function stepFlick(crate, choice, seconds, still = false) {
  const { angle, speed, over, wait } = crate
  const count = angle.length
  const going = []
  for (let index = 0; index < count; index++) if (over[index] !== index < choice) going.push(index)
  // The nearest goes first: the front one when they fall forward, the back one when they are put back.
  if (going.length && going[0] >= choice) going.reverse()
  going.forEach((index, order) => {
    over[index] = index < choice
    wait[index] = order * GAP
  })
  if (still) {
    over.forEach((down, index) => {
      angle[index] = down ? lying(index) : LEAN.back
      speed[index] = wait[index] = 0
    })
    return going.length > 0
  }
  let moving = going.length > 0
  for (let left = Math.min(seconds, 0.1); left > 0; left -= STEP) {
    for (let index = 0; index < count; index++) {
      if (wait[index] > 0) {
        wait[index] -= STEP
        moving = true
        continue
      }
      const goal = over[index] ? lying(index) : LEAN.back
      const way = over[index] ? 1 : -1
      speed[index] += ((goal - angle[index]) * 170 - speed[index] * 9 + way * 5) * STEP
      angle[index] += speed[index] * STEP
      if ((angle[index] - goal) * way >= 0) {
        angle[index] = goal
        speed[index] = Math.abs(speed[index]) < 0.25 ? 0 : -speed[index] * 0.24
      }
      if (speed[index] || angle[index] !== goal) moving = true
    }
    // One that leans on the next pushes it along.
    for (let index = count - 2; index >= 0; index--) angle[index] = Math.max(angle[index], angle[index + 1] - LEAN.each)
  }
  return moving
}
