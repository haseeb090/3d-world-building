// The app itself, laid out in pixels as any app is: a week, its lists, a chart, a dial and a switch, at
// three sizes. Every box of it is a slab of glass (slabs.js); `art` is what is printed on its front.
import { board } from "./slabs.js"

const INK = "#0f2342"
const SOFT = "rgba(15,35,66,0.76)"
const FAINT = "rgba(15,35,66,0.66)"
const LINE = "rgba(15,35,66,0.13)"
const WHITE = "#ffffff"
const ON = { cobalt: WHITE, leaf: WHITE, tangerine: "#2b1000", lemon: "#2f2300", sky: INK }

// What belongs to a card stays by it when the layers draw apart: only the days fly.
const NEAR = 0.17
const HELD = 0.02
// The cards beside the week come further forward than it does, so the days do not hide them.
const BESIDE = 1.6

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
// day, from, to, what it is, colour
const WEEK = [
  [0, 9.25, 10.5, ["Plan", "the week"], "cobalt"],
  [0, 11.5, 14, ["Site visit"], "leaf"],
  [0, 15, 16.5, ["Letters"], "sky"],
  [1, 10, 12.25, ["Write", "the brief"], "tangerine"],
  [1, 14, 15.25, ["Dentist"], "sky"],
  [2, 9, 10, ["Swim"], "sky"],
  [2, 10.5, 12.5, ["Paint", "samples"], "lemon"],
  [2, 13.75, 16.25, ["Review", "drawings"], "cobalt"],
  [3, 9.5, 11.75, ["Drawing", "class"], "leaf"],
  [3, 13, 14.25, ["Lunch out"], "lemon"],
  [3, 15, 16.75, ["Write"], "tangerine"],
  [4, 9.25, 10.75, ["Call the", "printer"], "tangerine"],
  [4, 13.5, 16.5, ["Garden"], "leaf"],
]
const clock = (hour) => `${Math.floor(hour)}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`

// A week, or some days of it, on a sheet at x, y: the hours down the side and the days across.
function week(on, x, y, w, h, { days, title, size = 26, from = 9, to = 17, head = 104, gutter = 54, room = 0 }) {
  const across = (w - gutter - 14 - room) / days.length
  const pitch = (h - head - 16) / (to - from)
  on.add(1, x, y, w, h, "sheet", {
    r: 20,
    art: (pen) => {
      pen.text(title, 22, 24 + size * 0.62, size, { weight: 600, track: -0.03 })
      for (let hour = from; hour <= to; hour++) {
        const at = head + (hour - from) * pitch
        pen.line(gutter - 4, at, w - 16, at, 1, LINE)
        if (hour < to) pen.text(clock(hour), gutter - 12, at + 3.5, 10, { weight: 500, color: FAINT, align: "right" })
      }
      days.forEach((day, index) => {
        const middle = gutter + (index + 0.5) * across
        pen.text(DAYS[day], middle - 4, head - 18, 12, { weight: 500, color: day === 2 ? INK : SOFT, align: "right" })
        pen.text(String(3 + day), middle + 4, head - 18, 15, { weight: 600, color: INK })
      })
    },
  })
  for (const [day, start, end, words, stuff] of WEEK) {
    const column = days.indexOf(day)
    if (column < 0 || end > to + 0.01) continue
    const high = (end - start) * pitch - 4
    on.add(2, x + gutter + column * across + 3, y + head + (start - from) * pitch + 2, across - 6, high, stuff, {
      r: 10,
      art: (pen) => {
        words.forEach((line, index) => pen.text(line, 12, 20 + index * 14, 12.5, { weight: 600, color: ON[stuff], track: -0.015 }))
        if (high > 24 + words.length * 14 + 12) pen.text(clock(start), 12, 22 + words.length * 14, 10.5, { weight: 500, color: ON[stuff], soft: 0.78 })
      },
    })
  }
}

// A list of things to do. The one at `sets` ticks itself as the visitor looks (home.js).
const LIST = ["Order the oak boards", "Send the drawings", "Book the train", "Water the tomatoes"]
function list(on, x, y, w, h, { rows = LIST, done = [0, 1], sets = -1, title = "Before Friday", pitch = 41, size = 13.5, fine }) {
  const top = 74
  on.add(1, x, y, w, h, "sheet", {
    r: 18, fine, near: BESIDE,
    art: (pen) => {
      pen.text(title, 20, 36, 16.5, { weight: 600, track: -0.02 })
      rows.forEach((line, index) => {
        const at = top + index * pitch
        pen.text(line, 64, at + size * 0.34, size, { weight: 500, color: done.includes(index) ? SOFT : INK })
        if (index) pen.line(64, at - pitch / 2, w - 18, at - pitch / 2, 1, LINE)
      })
    },
  })
  rows.forEach((_, index) => {
    const at = y + top + index * pitch
    // (Low ones: seen from the side they stay in line with the words.)
    on.add(2, x + 34 - 12, at - 12, 24, 24, "well", { r: 12, deep: 0.016, bevel: 0.005, near: HELD })
    if (done.includes(index) || index === sets) {
      on.add(3, x + 34 - 9, at - 9, 18, 18, "leaf", {
        r: 9, deep: 0.026, bevel: 0.007, near: HELD, id: index === sets ? "tick" : undefined, fine,
        art: (pen) => pen.path([[5.2, 9.4], [8, 12.1], [13, 6.6]], 1.9, WHITE),
      })
    }
  })
}

function chart(on, x, y, w, h, { title = "Hours outside", tall = [0.42, 0.7, 0.34, 0.86, 0.6, 1, 0.76], best = 5 }) {
  const wide = Math.min(22, (w - 46) / tall.length - 7)
  const pitch = (w - 46 - wide) / (tall.length - 1)
  const foot = h - 30
  const most = foot - 52
  on.add(1, x, y, w, h, "sheet", {
    r: 18, near: BESIDE,
    art: (pen) => {
      pen.text(title, 20, 33, 14.5, { weight: 600, track: -0.02 })
      pen.line(18, foot + 0.5, w - 18, foot + 0.5, 1, LINE)
      tall.forEach((_, index) => pen.text(DAYS[index][0], 20 + wide / 2 + index * pitch, h - 13, 10.5, { weight: 500, color: SOFT, align: "center" }))
    },
  })
  tall.forEach((share, index) => on.add(2, x + 20 + index * pitch, y + foot - most * share, wide, most * share, index === best ? "tangerine" : "cobalt", { r: 6, deep: 0.07, near: NEAR }))
}

function dial(on, x, y, w, h, { title = "Swims", words = "3 of 4", part = 0.75 }) {
  const [cx, cy, reach] = [w / 2, h * 0.41, Math.min(w, h) * 0.255]
  on.add(1, x, y, w, h, "sheet", {
    r: 18, near: BESIDE,
    art: (pen) => {
      pen.ring(cx, cy, reach, 7, "rgba(15,35,66,0.1)")
      pen.text(words, cx, cy + 4, 11.5, { weight: 600, align: "center" })
      pen.text(title, cx, h - 14, 12, { weight: 600, align: "center" })
    },
  })
  // The arc is a long slab bent round: its middle stands at the top, so it is rolled to begin there.
  const turn = Math.PI * 2 * part
  on.add(2, x + cx - (turn * reach) / 2, y + cy - 5.5, turn * reach, 11, "tangerine", { r: 5.5, deep: 0.05, bend: reach, roll: -turn / 2, near: NEAR })
}

function toggle(on, x, y, w, h, { title = "Quiet hours" }) {
  const [cx, cy] = [w / 2, h * 0.41]
  on.add(1, x, y, w, h, "sheet", { r: 18, near: BESIDE, art: (pen) => pen.text(title, cx, h - 14, 12, { weight: 600, align: "center" }) })
  on.add(2, x + cx - 30, y + cy - 17, 60, 34, "leaf", { r: 17, deep: 0.06, near: NEAR })
  on.add(3, x + cx - 1, y + cy - 13, 26, 26, "opal", { r: 13, near: NEAR })
}

// ---------------------------------------------------------------- wide
// The clear glass that shows round the sheets, and between them.
const [RIM, GAP] = [30, 16]
const HIGH = 529
const [DAYS_AT, SIDE_AT] = [RIM + 196 + GAP, RIM + 196 + GAP + 540 + GAP]
export const WIDE = board("wide", SIDE_AT + 256 + RIM, HIGH + 2 * RIM)
WIDE.add(0, 0, 0, SIDE_AT + 256 + RIM, HIGH + 2 * RIM, "frame", { r: 46, bevel: 0.03 })
WIDE.add(1, RIM, RIM, 196, HIGH, "sheet", {
  r: 20,
  art: (pen) => {
    pen.mark(27, 31, 17, "#1a60e6")
    pen.text("Panes", 43, 37, 17, { weight: 600, track: -0.03 })
    ;["Week", "Notes", "Lists", "Goals", "Files"].forEach((line, index) => {
      if (index) pen.text(line, 47, 85 + index * 33, 13, { weight: 500, color: SOFT })
      if (index) pen.icon(line, 28, 80.5 + index * 33, 13, SOFT)
    })
    pen.text("May 2027", 20, 266, 13, { weight: 600, track: -0.01 })
    DAYS.forEach((day, index) => pen.text(day[0], 27 + index * 23.6, 289, 9.5, { weight: 500, color: FAINT, align: "center" }))
    pen.box(16, 317, 164, 20, 7, "rgba(26,96,230,0.12)")
    for (let date = 1; date <= 31; date++) {
      const cell = date + 4
      const on = date >= 3 && date <= 9
      if (date !== 5) pen.text(String(date), 27 + (cell % 7) * 23.6, 310 + Math.floor(cell / 7) * 21, 10.5, { weight: on ? 600 : 500, color: on ? INK : SOFT, align: "center" })
    }
    ;["Studio", "Garden", "Writing", "Home"].forEach((line, index) => pen.text(line, 44, 446 + index * 20, 12, { weight: 500, color: SOFT }))
  },
})
WIDE.add(2, RIM + 10, RIM + 65, 176, 31, "cobalt", { r: 10, deep: 0.06, near: NEAR, art: (pen) => { pen.icon("Week", 18, 15.5, 13, WHITE); pen.text("Week", 37, 20, 13, { weight: 600, color: WHITE }) } })
WIDE.add(2, RIM + 27 + 2 * 23.6 - 10.5, RIM + 316.5, 21, 21, "cobalt", { r: 10.5, near: 0, deep: 0.026, art: (pen) => pen.text("5", 10.5, 14.2, 10.5, { weight: 600, color: WHITE, align: "center" }) })
;["cobalt", "leaf", "tangerine", "lemon"].forEach((stuff, index) => WIDE.add(2, RIM + 22, RIM + 436 + index * 20, 12, 12, stuff, { r: 6, near: 0, deep: 0.018 }))
week(WIDE, DAYS_AT, RIM, 540, HIGH, { days: [0, 1, 2, 3, 4], title: "3 – 9 May" })
WIDE.add(2, DAYS_AT + 342, RIM + 16, 182, 34, "well", { r: 12, deep: 0.05, near: NEAR, art: (pen) => ["Day", "Month"].forEach((line, index) => pen.text(line, 31 + index * 120, 21.5, 12, { weight: 500, color: SOFT, align: "center" })) })
WIDE.add(3, DAYS_AT + 404, RIM + 20, 58, 26, "opal", { r: 9, near: NEAR, art: (pen) => pen.text("Week", 29, 17.3, 12, { weight: 600, align: "center" }) })
list(WIDE, SIDE_AT, RIM, 256, 234, { sets: 2, fine: 5 })
chart(WIDE, SIDE_AT, RIM + 234 + GAP, 256, 150, {})
dial(WIDE, SIDE_AT, RIM + HIGH - 113, 120, 113, {})
toggle(WIDE, SIDE_AT + 136, RIM + HIGH - 113, 120, 113, {})

// ---------------------------------------------------------------- tablet
export const TABLET = board("tablet", 400, 528, 1)
TABLET.add(0, 0, 0, 400, 528, "frame", { r: 38, bevel: 0.03 })
list(TABLET, 20, 20, 204, 166, { rows: LIST.slice(1), done: [0], sets: 1, title: "To do", pitch: 33, size: 12.5, fine: 4 })
toggle(TABLET, 236, 20, 144, 166, {})
week(TABLET, 20, 198, 360, 310, { days: [1, 2, 3], title: "4 – 6 May", size: 21, from: 9, to: 15, head: 86, gutter: 50 })

// ---------------------------------------------------------------- phone
export const PHONE = board("phone", 220, 432, 2)
PHONE.add(0, 0, 0, 220, 432, "frame", { r: 38, bevel: 0.03 })
PHONE.add(1, 17, 17, 186, 398, "sheet", {
  r: 22,
  art: (pen) => {
    pen.text("Wednesday", 18, 38, 19, { weight: 600, track: -0.03 })
    pen.text("5 May", 18, 56, 12, { weight: 500, color: SOFT })
    DAYS.slice(0, 5).forEach((day, index) => {
      pen.text(day[0], 31 + index * 31, 88, 10, { weight: 500, color: FAINT, align: "center" })
      if (index !== 2) pen.text(String(3 + index), 31 + index * 31, 107, 12.5, { weight: 600, color: SOFT, align: "center" })
    })
  },
})
PHONE.add(2, 17 + 31 + 62 - 12, 17 + 90.5, 24, 24, "cobalt", { r: 12, deep: 0.036, near: HELD, art: (pen) => pen.text("5", 12, 16.4, 12.5, { weight: 600, color: WHITE, align: "center" }) })
WEEK.filter(([day]) => day === 2).forEach(([, start, , words, stuff], index) => PHONE.add(2, 27, 144 + index * 74, 166, 66, stuff, {
  r: 13,
  art: (pen) => {
    pen.text(words.join(" "), 14, 28, 14.5, { weight: 600, color: ON[stuff], track: -0.02 })
    pen.text(clock(start), 14, 47, 11.5, { weight: 500, color: ON[stuff], soft: 0.78 })
  },
}))
PHONE.add(2, 27, 368, 166, 36, "well", { r: 13, deep: 0.05, near: NEAR, art: (pen) => ["Week", "Notes", "Lists"].forEach((line, index) => pen.icon(line, 34 + index * 49, 18, 14, index ? SOFT : INK)) })

export const SCREENS = [WIDE, TABLET, PHONE]

// ---------------------------------------------------------------- one slab, and what goes in it
// The second page's: the day of the week cut clear in the frost, and a hole for each of four plugs,
// which stand on boards of their own so that each can be put in by itself (journeys/about.js).
const HOLE = 41
const ALONG = [98, 232, 366, 500].map((x) => [x, 312])
export const SLAB = board("slab", 598, 410)
SLAB.add(0, 0, 0, 598, 410, "pane", {
  r: 66, deep: 0.2, bevel: 0.03, cut: true,
  holes: ALONG.map(([x, y]) => [x, y, HOLE]),
  art: (pen) => {
    pen.text("Wednesday", 54, 116, 64, { weight: 600, track: -0.05 })
    pen.text("5 May", 56, 202, 64, { weight: 600, track: -0.05 })
  },
})
export const PLUGS = ["cobalt", "tangerine", "leaf", "lemon"].map((stuff, index) => {
  const plug = board(stuff, 598, 410)
  const [x, y] = ALONG[index]
  const r = HOLE - 3
  plug.add(1, x - r, y - r, 2 * r, 2 * r, stuff, { r, deep: 0.3, bevel: 0.022, gap: 0.3 })
  return plug
})
