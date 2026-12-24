// The type and the small signs printed on the glass, drawn once in the page's own face as the scene
// loads, all of them side by side in one picture. Nothing is downloaded for it.
import * as THREE from "three"

const GAP = 10 // px between two prints, so the small sizes of the picture do not run together

// Sets boxes ([w, h] in px) in rows across a sheet `wide` px wide. Gives back each one's [x, y] and
// how high the sheet comes to.
export function shelve(boxes, wide) {
  const places = []
  let [x, y, row] = [0, 0, 0]
  const order = boxes.map((_, index) => index).sort((a, b) => boxes[b][1] - boxes[a][1])
  for (const index of order) {
    const [w, h] = boxes[index]
    if (x + w > wide) [x, y, row] = [0, y + row + GAP, 0]
    places[index] = [x, y]
    x += w + GAP
    row = Math.max(row, h)
  }
  return { places, high: y + row }
}

const SIGNS = {
  Week: (p) => { p.frame(-6, -5, 12, 11, 2.6); p.stroke([[-6, -1.4], [6, -1.4]]); p.stroke([[-2.8, -7], [-2.8, -4.2]]); p.stroke([[2.8, -7], [2.8, -4.2]]) },
  Notes: (p) => { p.stroke([[-5, -6], [5, -6], [5, 2.5], [1.5, 6], [-5, 6], [-5, -6]]); p.stroke([[-2.2, -2.2], [2.2, -2.2]]); p.stroke([[-2.2, 1], [1, 1]]) },
  Lists: (p) => { for (const y of [-4.4, 0, 4.4]) { p.stroke([[-1.6, y], [6, y]]); p.spot(-5, y, 1.1) } },
  Goals: (p) => { p.circle(0, 0, 6); p.circle(0, 0, 2.4) },
  Files: (p) => { p.stroke([[-6, 4.6], [-6, -4.6], [-1.6, -4.6], [0, -2.6], [6, -2.6], [6, 4.6], [-6, 4.6]]) },
}

// What a slab's `art` draws with, in the slab's own pixels from its top left corner.
function penOn(ctx, family) {
  const pen = {
    text(words, x, y, size, { weight = 500, color = "#0f2342", align = "left", track = 0, soft = 1 } = {}) {
      ctx.font = `${weight} ${size}px ${family}`
      if ("letterSpacing" in ctx) ctx.letterSpacing = `${(track * size).toFixed(3)}px`
      ctx.textAlign = align
      ctx.fillStyle = color
      ctx.globalAlpha = soft
      ctx.fillText(words, x, y)
      ctx.globalAlpha = 1
    },
    line(x0, y0, x1, y1, wide, color) {
      pen.path([[x0, y0], [x1, y1]], wide, color, "butt")
    },
    path(points, wide, color, cap = "round") {
      ctx.lineCap = ctx.lineJoin = cap
      if (cap === "butt") ctx.lineJoin = "miter"
      ctx.lineWidth = wide
      ctx.strokeStyle = color
      ctx.beginPath()
      points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.stroke()
    },
    ring(x, y, r, wide, color) {
      ctx.lineWidth = wide
      ctx.strokeStyle = color
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.stroke()
    },
    box(x, y, w, h, r, color) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, r)
      ctx.fill()
    },
    // The app's sign: two panes, one behind the other.
    mark(x, y, size, color) {
      ctx.globalAlpha = 0.4
      pen.box(x - size * 0.5, y - size * 0.5, size * 0.72, size * 0.72, size * 0.2, color)
      ctx.globalAlpha = 1
      pen.box(x - size * 0.22, y - size * 0.22, size * 0.72, size * 0.72, size * 0.2, color)
    },
    icon(name, x, y, size, color) {
      const at = (points) => points.map(([px, py]) => [x + (px * size) / 14, y + (py * size) / 14])
      const wide = size / 10
      SIGNS[name]({
        stroke: (points) => pen.path(at(points), wide, color),
        circle: (cx, cy, r) => pen.ring(x + (cx * size) / 14, y + (cy * size) / 14, (r * size) / 14, wide, color),
        spot: (cx, cy, r) => pen.box(x + ((cx - r) * size) / 14, y + ((cy - r) * size) / 14, (2 * r * size) / 14, (2 * r * size) / 14, r, color),
        frame: (fx, fy, fw, fh, r) => {
          ctx.lineWidth = wide
          ctx.strokeStyle = color
          ctx.beginPath()
          ctx.roundRect(x + (fx * size) / 14, y + (fy * size) / 14, (fw * size) / 14, (fh * size) / 14, (r * size) / 14)
          ctx.stroke()
        },
      })
    },
  }
  return pen
}

// Draws every slab's print. `scale` is px of the picture to one of the app's; a slab with a `fine` of
// its own is drawn that fine, for being seen close to. Gives back the picture, and where in it each
// slab's print is: [left, top, across, down], as shares of it.
export async function drawPrints(slabs, { scale = 2, wide = 2048, most = 16 } = {}) {
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "sans-serif"
  if (document.fonts) {
    await Promise.all([500, 600].map((weight) => document.fonts.load(`${weight} 32px ${family}`, "Week 0123"))).catch(() => {})
    await document.fonts.ready
  }
  const drawn = slabs.filter((slab) => slab.art)
  const fine = (slab) => (slab.fine ? (slab.fine * scale) / 2 : scale)
  const { places, high } = shelve(drawn.map((slab) => slab.px.map((px) => Math.ceil(px * fine(slab)))), wide)
  const canvas = document.createElement("canvas")
  canvas.width = wide
  canvas.height = high
  const ctx = canvas.getContext("2d")
  const pen = penOn(ctx, family)
  const spots = new Map()
  drawn.forEach((slab, index) => {
    const [x, y] = places[index]
    const at = fine(slab)
    ctx.setTransform(at, 0, 0, at, x, y)
    slab.art(pen)
    spots.set(slab, [x / wide, y / high, (slab.px[0] * at) / wide, (slab.px[1] * at) / high])
  })
  // Kept as it was drawn, colour laid in with its cover: the shader takes the two apart (glass.js),
  // so that no letter has a dark edge.
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.NoColorSpace
  texture.flipY = false
  texture.premultiplyAlpha = true
  texture.anisotropy = most
  return { texture, spots }
}
