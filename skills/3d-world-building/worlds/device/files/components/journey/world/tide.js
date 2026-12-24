// One night's tide at a made-up bay: the only place its numbers are written. The app's screens are
// drawn from it, the point on the phone's curve is placed by it, and the sea round the phone stands
// at it, so none of the three can say anything different.
//
// Hours run on past midnight (24.5 is half past twelve), so the whole night is one run of numbers.
export const NIGHT = [16.5, 32.3] // the hours the phone's curve goes across
export const HIGH = 24.4
export const LOWS = [18.19, 30.61]
export const SUN = { sets: 18.35, rises: 30.72 }
export const MOON = { rises: 20.77, sets: 31.33 }
const [MIDDLE, SWING] = [2.45, 1.75] // metres above the chart's zero
const PERIOD = LOWS[1] - LOWS[0]

export const heightAt = (hour) => MIDDLE + SWING * Math.cos(((hour - HIGH) / PERIOD) * Math.PI * 2)

// The same tide in the set, in the world's metres: the phone's foot stands at 0, so at high water
// the sea is just over it, and at low water the stone stands clear.
export const SEA = { low: -0.46, high: 0.014 }
export const levelAt = (hour) => SEA.low + ((SEA.high - SEA.low) * (heightAt(hour) - MIDDLE + SWING)) / (2 * SWING)

// How far up the stone the sea has been, by this hour of the night.
export const wetTo = (hour) => levelAt(Math.min(hour, HIGH))

export const clock = (hour) => {
  const minutes = Math.round(hour * 60)
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`
}

// Where the moon stands: up out of the sea at its rising, highest halfway, down at its setting. As
// [degrees right of straight ahead, degrees up]; its path is laid low, where the picture shows it.
export function moonAt(hour) {
  const through = (hour - MOON.rises) / (MOON.sets - MOON.rises)
  return [-2.2 + 3.8 * through, through > 0 && through < 1 ? 6.2 * Math.sin(through * Math.PI) ** 0.7 : -3]
}

// Where the curve lies on the phone's screen, in the points its picture is laid out in: how wide
// the screen is, and how far down it high and low water are.
export const DRAWN = { width: 430, high: 416, low: 594 }

// What the tide is doing, in the app's own words.
export function doing(hour) {
  const gone = (((hour - HIGH) / PERIOD) % 1 + 1) % 1 // 0 at high water, a half at low
  if (gone < 0.035 || gone > 0.965) return "high water"
  if (Math.abs(gone - 0.5) < 0.05) return "low water"
  return gone < 0.5 ? "falling" : "rising"
}
