// The stand-in films, drawn when the site is made, so the skill carries none of their frames: a
// paper theatre at first light for the home page (six cut-paper hills sliding at their own
// speeds as the sun comes up, ending on a house), and a lake for the second page (strips of
// paper water sliding against each other while a boat crosses to a jetty). Each frame is an SVG
// written here with no dependency; the film kit draws them as it would a real film's frames.
//
// A real film's frames come from a render, a video or a baked ride (scripts/film-frames.cjs,
// scripts/bake-ride.cjs) and replace these. The two films are made with eased moves between
// still frames: the page holds on each still while the visitor reads (`at` in the journeys).
const fs = require("fs")
const path = require("path")

const W = 1920
const H = 1080
// The set for tall windows (a phone): a part of the frame PW wide, drawn as tall as a phone's
// window (390x844) with more ground under it, so the land and the sky stand above the copy,
// which sits low on a phone. FilmStage lays it from the top (the journeys' portrait focus).
const PW = 800
const PH = 1732

const channels = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))
const mix = (from, to, k) => {
  const b = channels(to)
  return "#" + channels(from).map((value, index) => Math.round(value + (b[index] - value) * Math.min(1, Math.max(0, k))).toString(16).padStart(2, "0")).join("")
}
const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (from, to, x) => {
  const k = clamp((x - from) / (to - from))
  return k * k * (3 - 2 * k)
}
// Every move starts and lands softly: no frame of a move is a jolt.
const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10)
const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const n = (value) => Math.round(value)

// A smooth line through points (Catmull-Rom, as cubic curves).
function smoothLine(points) {
  let d = `M${n(points[0][0])},${n(points[0][1])}`
  for (let index = 0; index < points.length - 1; index++) {
    const [p0, p1, p2, p3] = [points[Math.max(0, index - 1)], points[index], points[index + 1], points[Math.min(points.length - 1, index + 2)]]
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)},${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)},${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])},${n(p2[1])}`
  }
  return d
}

// A ridge of hills: its height at x, made of a few long waves.
function ridge(seed, base, height, length) {
  const next = random(seed)
  const waves = [0, 1, 2].map((index) => ({ k: (Math.PI * 2) / (length / (index * 1.7 + 1)), phase: next() * 6.28, size: height / (index * 1.6 + 1) }))
  return (x) => base - waves.reduce((sum, wave) => sum + wave.size * (0.5 + 0.5 * Math.sin(wave.k * x + wave.phase)), 0)
}

// A cut sheet whose top edge is `top(x)`, shifted `dx` across, closed below the frame (and
// below the tall set's extra ground).
function sheet(top, dx, from = -60, to = W + 60) {
  const points = []
  for (let x = from; x <= to + 1; x += 40) points.push([x, top(x - dx)])
  return `${smoothLine(points)}L${to},${PH + 40}L${from},${PH + 40}Z`
}

// One frame of a story: where along the film each named quantity stands, eased between stops.
function story(frame, stops) {
  let index = 0
  while (index < stops.length - 2 && frame > stops[index + 1].frame) index++
  const [a, b] = [stops[index], stops[index + 1]]
  const k = ease(clamp((frame - a.frame) / (b.frame - a.frame)))
  return Object.fromEntries(Object.keys(a).filter((key) => key !== "frame").map((key) => [key, a[key] + (b[key] - a[key]) * k]))
}

// Six sheets, far to near: where each stands, how high its hills run, how far it slides over the
// film, and its paper at first light and by day. The far ones are pale with air, the near deep.
const HILLS = [
  { base: 0.56, height: 70, length: 1500, slide: 110, dusk: "#2d4b5e", day: "#a8cfc8" },
  { base: 0.61, height: 90, length: 1300, slide: 250, dusk: "#264253", day: "#83b9a8" },
  { base: 0.67, height: 100, length: 1150, slide: 450, dusk: "#203a49", day: "#609f84" },
  { base: 0.74, height: 95, length: 1000, slide: 720, dusk: "#1a313e", day: "#418368" },
  { base: 0.82, height: 85, length: 900, slide: 1050, dusk: "#142833", day: "#2c6750" },
  { base: 0.92, height: 70, length: 800, slide: 1450, dusk: "#0f2029", day: "#1e4c3b" },
].map((hill, index) => ({ ...hill, top: ridge(101 + index * 37, hill.base * H, hill.height, hill.length) }))

// The sun stands still; the hills slide past it. Gold, never orange, and a paper white by day.
const SUN = { x: 1150, low: 700, high: 300, size: 64 }
// The house the film ends on, on the fourth sheet: where it stands on that sheet, so that at the
// end of the slide it is just right of the sun, and out of the frame at the start.
const HOUSE_AT = 1265 + HILLS[3].slide
const STARS = (() => {
  const next = random(7)
  return Array.from({ length: 46 }, () => [next() * W, next() * H * 0.42, 0.8 + next() * 1.6])
})()
const GRASS = (() => {
  const next = random(41)
  return Array.from({ length: 34 }, () => ({ x: -100 + next() * (W + HILLS[5].slide + 200), size: 0.8 + next() * 0.7 }))
})()
const TREES = (() => {
  const next = random(23)
  // None stands in front of the house, or beside it on its own sheet, or in front of the sun
  // where the film rests, or where the last frame's note runs out to the right of the house.
  const clear = (layer, x) => [0, 0.33, 0.67, 1].every((pan) => {
    const at = x - pan * HILLS[layer].slide
    const house = HOUSE_AT - pan * HILLS[3].slide
    const note = pan === 1 && layer <= 3 && at > house && at < house + 420
    return Math.abs(at - SUN.x) > 110 && !note && (layer < 3 || Math.abs(at - house) > (layer === 3 ? 110 : 150))
  })
  return [2, 3, 4].map((layer) => Array.from({ length: layer === 4 ? 7 : 12 }, () => ({ x: -200 + next() * (W + HILLS[layer].slide + 400), size: 0.7 + next() * 0.6, round: layer === 4 ? next() > 0.4 : next() > 0.8 })).filter((tree) => clear(layer, tree.x)))
})()

function hillsFrame(frame, view) {
  // pan: 0 to 1 across the film; light: blue hour 0 to morning 1.
  const { pan, light } = story(frame, [
    { frame: 0, pan: 0, light: 0 },
    { frame: 40, pan: 0.33, light: 0.36 },
    { frame: 80, pan: 0.67, light: 0.72 },
    { frame: 119, pan: 1, light: 1 },
  ])
  const dawn = smooth(0.1, 0.5, light) * (1 - smooth(0.75, 1, light) * 0.6) // the gold of first light
  const out = []
  const sky = [mix("#122339", "#76acd0", light), mix("#25445c", "#b2d4dc", light), mix(mix("#36606f", "#e1eee4", light), "#f2c757", dawn * 0.75)]
  out.push(`<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="0.42" stop-color="${sky[1]}"/><stop offset="0.62" stop-color="${sky[2]}"/></linearGradient>
<radialGradient id="glow" cx="${SUN.x}" cy="${SUN.low - 80}" r="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#f6d36a" stop-opacity="${(0.75 * dawn).toFixed(2)}"/><stop offset="0.45" stop-color="#f6d36a" stop-opacity="${(0.18 * dawn).toFixed(2)}"/><stop offset="1" stop-color="#f6d36a" stop-opacity="0"/></radialGradient>
<radialGradient id="halo"><stop offset="0.3" stop-color="#fff2c0" stop-opacity="0.55"/><stop offset="1" stop-color="#fff2c0" stop-opacity="0"/></radialGradient>
<radialGradient id="vignette" cx="0.5" cy="0.45" r="0.75"><stop offset="0.6" stop-color="#07121a" stop-opacity="0"/><stop offset="1" stop-color="#07121a" stop-opacity="0.38"/></radialGradient>
<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9e8ea" stop-opacity="0"/><stop offset="0.35" stop-color="#d9e8ea" stop-opacity="0.7"/><stop offset="0.55" stop-color="#d9e8ea" stop-opacity="0.8"/><stop offset="1" stop-color="#d9e8ea" stop-opacity="0"/></linearGradient>
</defs>`)
  out.push(`<rect width="${W}" height="${H}" fill="url(#sky)"/>`)
  out.push(`<rect width="${W}" height="${H}" fill="url(#glow)"/>`)
  // Stars go out as the light comes; none of them flickers.
  const stars = 1 - smooth(0.05, 0.4, light)
  if (stars > 0.01) out.push(`<g fill="#e6eefb" opacity="${stars.toFixed(2)}">${STARS.map(([x, y, r]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r.toFixed(1)}"/>`).join("")}</g>`)
  // The sun: one circle and its halo, rising behind the far hills.
  const sunY = SUN.low + (SUN.high - SUN.low) * smooth(0.05, 1, light)
  out.push(`<circle cx="${SUN.x}" cy="${n(sunY)}" r="${SUN.size * 3.2}" fill="url(#halo)" opacity="${clamp(light * 2).toFixed(2)}"/>`)
  out.push(`<circle cx="${SUN.x}" cy="${n(sunY)}" r="${SUN.size}" fill="${mix("#f4bb35", "#fff4cf", smooth(0.5, 1, light))}"/>`)
  // Two clouds of torn paper, drifting a little.
  const cloud = mix("#3a5a71", "#f3f6ef", light)
  // Both stand clear of the copy's column at every stop.
  for (const [cx, cy, scale] of [[1000, 250, 0.7], [1640, 150, 0.8]]) {
    const x = cx - pan * 120 * scale
    const shape = (dy) => `<g transform="translate(${n(x)},${n(cy + dy)}) scale(${scale})"><rect x="-150" y="-6" width="300" height="46" rx="23"/><circle cx="-60" cy="-8" r="48"/><circle cx="20" cy="-30" r="62"/><circle cx="95" cy="0" r="40"/></g>`
    out.push(`<g fill="${mix("#0d1b26", "#6f93a8", light)}" opacity="0.35">${shape(8)}</g>`)
    out.push(`<g fill="${cloud}">${shape(0)}</g>`)
  }
  HILLS.forEach((hill, index) => {
    const dx = -pan * hill.slide
    // Light reaches the far hills first.
    const lit = smooth(index * 0.06, 0.62 + index * 0.07, light)
    const paper = mix(hill.dusk, hill.day, lit)
    // Each edge catches the light: cool before the sun is up, gold as it comes.
    const rim = mix(paper, mix("#9db9c4", "#f8d36b", smooth(0.15, 0.45, light)), (0.22 + 0.55 * dawn) * (1 - index * 0.1))
    // A cut sheet throws a soft shadow on the one behind it.
    out.push(`<defs><path id="h${index}" d="${sheet(hill.top, dx)}"/></defs>`)
    out.push(`<use href="#h${index}" fill="#06131a" opacity="0.16" transform="translate(0,-${6 + index * 2})"/>`)
    out.push(`<use href="#h${index}" fill="#06131a" opacity="0.14" transform="translate(0,-${2 + index})"/>`)
    out.push(`<use href="#h${index}" fill="${paper}" stroke="${rim}" stroke-width="${index < 2 ? 2 : 3}" stroke-linejoin="round"/>`)
    // Grass on the nearest sheet, cut in tufts of three blades.
    if (index === 5) {
      out.push(`<g fill="${mix(paper, "#06131a", 0.25)}">${GRASS.map(({ x, size }) => {
        const at = x + dx
        if (at < -60 || at > W + 60) return ""
        const foot = hill.top(x) + 8
        return `<path d="M${n(at - 16 * size)},${n(foot)}L${n(at - 10 * size)},${n(foot - 34 * size)}L${n(at - 4 * size)},${n(foot)}L${n(at)},${n(foot - 52 * size)}L${n(at + 5 * size)},${n(foot)}L${n(at + 12 * size)},${n(foot - 30 * size)}L${n(at + 17 * size)},${n(foot)}Z"/>`
      }).join("")}</g>`)
    }
    // Trees and the house stand on their sheet and slide with it.
    const trees = TREES[index - 2]
    if (trees) {
      const leaf = mix(paper, "#06131a", 0.28)
      out.push(`<g fill="${leaf}">${trees.map(({ x, size, round }) => {
        const at = x + dx
        if (at < -80 || at > W + 80) return ""
        const foot = hill.top(x) + 6
        const s = size * (index === 4 ? 1.5 : index === 3 ? 1.15 : 0.85)
        return round
          ? `<rect x="${n(at - 3 * s)}" y="${n(foot - 34 * s)}" width="${n(6 * s)}" height="${n(34 * s)}"/><circle cx="${n(at)}" cy="${n(foot - 46 * s)}" r="${n(24 * s)}"/>`
          : `<path d="M${n(at)},${n(foot - 92 * s)}L${n(at + 22 * s)},${n(foot - 40 * s)}L${n(at + 12 * s)},${n(foot - 40 * s)}L${n(at + 30 * s)},${n(foot)}L${n(at - 30 * s)},${n(foot)}L${n(at - 12 * s)},${n(foot - 40 * s)}L${n(at - 22 * s)},${n(foot - 40 * s)}Z"/>`
      }).join("")}</g>`)
    }
    if (index === 3) {
      const x = HOUSE_AT + dx
      const foot = hill.top(HOUSE_AT) + 10
      const wall = mix("#2b3e47", "#eef1e6", lit)
      const roof = mix("#1c2c33", "#27596a", lit)
      const pane = mix("#f7cf5c", "#bcd6dc", smooth(0.55, 0.95, light))
      out.push(`<g transform="translate(${n(x)},${n(foot)})"><path d="M-62,-70L0,-118L62,-70Z" fill="#06131a" opacity="0.2" transform="translate(5,4)"/><rect x="22" y="-112" width="14" height="30" fill="${roof}"/><rect x="-46" y="-72" width="92" height="72" fill="${wall}"/><path d="M-62,-70L0,-118L62,-70Z" fill="${roof}"/><rect x="-30" y="-52" width="22" height="20" fill="${pane}"/><rect x="10" y="-42" width="20" height="42" fill="${mix(roof, "#06131a", 0.3)}"/><path d="M20,0C46,26 -24,52 14,84S70,130 40,170" fill="none" stroke="${mix(paper, "#f3f6ef", 0.4)}" stroke-width="12" stroke-linecap="round"/></g>`)
    }
    // Mist lies in the valley behind the near hills until the sun is up.
    if (index === 3 && light < 0.85) out.push(`<rect x="0" y="${n(H * 0.64)}" width="${W}" height="220" fill="url(#mist)" opacity="${(0.34 * (1 - smooth(0.3, 0.85, light))).toFixed(2)}"/>`)
  })
  // Three birds come over in the last move: their wings beat with the film, not the clock.
  if (frame >= 84) {
    const k = clamp((frame - 84) / 35)
    out.push(`<g fill="none" stroke="#173543" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${[[0, 0], [70, 36], [150, 14]].map(([ox, oy], index) => {
      const x = W + 120 + ox - k * 900
      const y = 300 + oy - k * 60
      const beat = Math.sin(frame * 0.9 + index * 1.3) * 10
      return `<path d="M${n(x - 22)},${n(y - beat)}Q${n(x - 10)},${n(y - 6)} ${n(x)},${n(y)}Q${n(x + 10)},${n(y - 6)} ${n(x + 22)},${n(y - beat)}"/>`
    }).join("")}</g>`)
  }
  out.push(`<rect x="${view[0]}" y="${view[1]}" width="${view[2]}" height="${view[3]}" fill="url(#vignette)"/>`)
  return out.join("\n")
}

// The lake: a sky and two far sheets of hill, five strips of water sliding against each other,
// and a paper boat that crosses to a jetty.
const SHORE = [ridge(311, H * 0.5, 80, 1400), ridge(347, H * 0.56, 60, 1100)]
const WATER = ["#86c3c6", "#66b0b5", "#4b98a3", "#357f8d", "#246676"]
const SHORE_TREES = (() => {
  const next = random(59)
  // None on the left third, where the opening's words stand over the shore on a wide screen.
  return Array.from({ length: 16 }, () => ({ x: next() * (W + 200), size: 0.6 + next() * 0.6 })).filter((tree) => tree.x > 940)
})()
function lakeFrame(frame, view) {
  const { cross } = story(frame, [
    { frame: 0, cross: 0 },
    { frame: 59, cross: 1 },
  ])
  const out = []
  out.push(`<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6aa7cc"/><stop offset="0.55" stop-color="#cfe6e4"/></linearGradient>
<radialGradient id="halo"><stop offset="0.3" stop-color="#fff6d6" stop-opacity="0.7"/><stop offset="1" stop-color="#fff6d6" stop-opacity="0"/></radialGradient>
<radialGradient id="vignette" cx="0.5" cy="0.45" r="0.75"><stop offset="0.6" stop-color="#07121a" stop-opacity="0"/><stop offset="1" stop-color="#07121a" stop-opacity="0.3"/></radialGradient>
</defs>`)
  out.push(`<rect width="${W}" height="${H}" fill="url(#sky)"/>`)
  out.push(`<circle cx="1480" cy="210" r="220" fill="url(#halo)"/><circle cx="1480" cy="210" r="58" fill="#fff6d6"/>`)
  for (const [cx, cy, scale] of [[1040, 240, 0.75], [1800, 110, 0.6]]) {
    const x = cx + cross * 70 * scale
    const shape = (dy) => `<g transform="translate(${n(x)},${n(cy + dy)}) scale(${scale})"><rect x="-150" y="-6" width="300" height="46" rx="23"/><circle cx="-60" cy="-8" r="48"/><circle cx="20" cy="-30" r="62"/><circle cx="95" cy="0" r="40"/></g>`
    out.push(`<g fill="#5f8aa1" opacity="0.3">${shape(8)}</g><g fill="#f5f7f1">${shape(0)}</g>`)
  }
  SHORE.forEach((top, index) => {
    const paper = index ? "#5f9a86" : "#97c2c0"
    const dx = -cross * (40 + index * 50)
    out.push(`<defs><path id="s${index}" d="${sheet(top, dx)}"/></defs><use href="#s${index}" fill="#06131a" opacity="0.14" transform="translate(0,-5)"/><use href="#s${index}" fill="${paper}" stroke="${mix(paper, "#ffffff", 0.35)}" stroke-width="2"/>`)
    // A wood along the nearer shore.
    if (index === 1) out.push(`<g fill="${mix(paper, "#06131a", 0.3)}">${SHORE_TREES.map(({ x, size }) => {
      const at = x + dx
      const foot = top(x) + 6
      return `<path d="M${n(at)},${n(foot - 70 * size)}L${n(at + 18 * size)},${n(foot - 30 * size)}L${n(at + 9 * size)},${n(foot - 30 * size)}L${n(at + 24 * size)},${n(foot)}L${n(at - 24 * size)},${n(foot)}L${n(at - 9 * size)},${n(foot - 30 * size)}L${n(at - 18 * size)},${n(foot - 30 * size)}Z"/>`
    }).join("")}</g>`)
  })
  // The boat crosses, rising and falling a little with the water.
  const boatX = 1060 + 250 * cross
  const bob = Math.sin(cross * Math.PI * 3) * 6
  WATER.forEach((paper, index) => {
    const level = H * (0.6 + index * 0.085)
    const length = 220 + index * 40
    const size = 9 + index * 3
    // Neighbouring strips slide opposite ways.
    const slide = (index % 2 ? 1 : -1) * cross * (120 + index * 60)
    const top = (x) => level + size * Math.sin(((x - slide) / length) * Math.PI * 2)
    out.push(`<defs><path id="w${index}" d="${sheet(top, 0)}"/></defs><use href="#w${index}" fill="#06131a" opacity="0.15" transform="translate(0,-5)"/><use href="#w${index}" fill="${paper}" stroke="${mix(paper, "#ffffff", 0.4)}" stroke-width="3"/>`)
    // The sun's glints on the two far strips, carried along with their water.
    if (index < 2) out.push(`<g fill="#fff3c8" opacity="${index ? 0.7 : 0.85}">${[-160, -60, 30, 120, 210].map((ox, k) => {
      const x = 1480 + ox + slide + (index ? 40 : 0)
      const y = top(x) + 16 + ((k * 7) % 11)
      const long = 34 + ((k * 13) % 3) * 14
      return `<rect x="${n(x - long / 2)}" y="${n(y)}" width="${n(long)}" height="5" rx="2.5"/>`
    }).join("")}</g>`)
    if (index === 1) {
      // The jetty, standing in the water at the right.
      out.push(`<g fill="#3d4c4f"><rect x="1400" y="${n(level - 30)}" width="560" height="16"/>${[1420, 1520, 1620, 1720].map((x) => `<rect x="${x}" y="${n(level - 22)}" width="14" height="90"/>`).join("")}</g>`)
      // The boat sits between this strip and the next, so the water in front covers its keel.
      const y = level + 34 + bob
      out.push(`<g transform="translate(${n(boatX)},${n(y)}) rotate(${n(Math.cos(cross * Math.PI * 3) * 2)})"><path d="M-84,-20L84,-20L56,22L-58,22Z" fill="#06131a" opacity="0.2" transform="translate(6,5)"/><path d="M-84,-20L84,-20L56,22L-58,22Z" fill="#f4f6ef"/><rect x="-3" y="-140" width="6" height="122" fill="#3d4c4f"/><path d="M6,-136L70,-30L6,-30Z" fill="#f2b632"/><path d="M-6,-120L-58,-30L-6,-30Z" fill="#eef2e8"/></g>`)
    }
  })
  out.push(`<rect x="${view[0]}" y="${view[1]}" width="${view[2]}" height="${view[3]}" fill="url(#vignette)"/>`)
  return out.join("\n")
}

const svg = (view, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${view[2]}" height="${view[3]}" viewBox="${view.join(" ")}">
${body}
</svg>
`

// Each film, and where its tall set is cut from: the part that holds the sun and what the notes
// point at. The journeys' film.portrait.crop is this, as fractions of the frame.
const FILMS = [
  ["home", 120, hillsFrame, 790],
  ["about", 60, lakeFrame, 830],
]

module.exports = ({ target }) => {
  let bytes = 0
  for (const [name, count, draw, left] of FILMS) {
    const folder = path.join(target, "public", "film", name)
    fs.mkdirSync(path.join(folder, "portrait"), { recursive: true })
    for (let frame = 0; frame < count; frame++) {
      const file = String(frame).padStart(4, "0") + ".svg"
      for (const [view, where] of [[[0, 0, W, H], folder], [[left, 0, PW, PH], path.join(folder, "portrait")]]) {
        const text = svg(view, draw(frame, view))
        fs.writeFileSync(path.join(where, file), text)
        bytes += text.length
      }
    }
  }
  console.log(`film: ${FILMS.map(([name, count]) => `${count} frames for ${name}`).join(", ")}, each with a set for tall windows, drawn in public/film (${(bytes / 1e6).toFixed(1)} MB of SVG)`)
}

// For home.js: where the things the notes point at stand, as [u, v] of the frame.
module.exports.points = () => {
  const end = HILLS[3]
  return {
    layers: [(1380 / W).toFixed(3), (HILLS[4].top(1380) / H).toFixed(3)],
    sun40: [(SUN.x / W).toFixed(3), ((SUN.low + (SUN.high - SUN.low) * smooth(0.05, 1, 0.36)) / H).toFixed(3)],
    rim80: [(1300 / W).toFixed(3), (HILLS[2].top(1300 + 0.67 * HILLS[2].slide) / H).toFixed(3)],
    door: [((HOUSE_AT - end.slide + 20) / W).toFixed(3), ((end.top(HOUSE_AT) + 10 - 30) / H).toFixed(3)],
  }
}
