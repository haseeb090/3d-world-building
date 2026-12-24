// What is set in type on the desk, drawn on canvases in the page's own face: the gilding of the
// books, the legends of the keys, and the page the laptop has open.
import * as THREE from "three"

const face = () => getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "Georgia, serif"
const plain = "system-ui, sans-serif"

function canvas(wide, high) {
  const made = document.createElement("canvas")
  made.width = wide
  made.height = high
  const texture = new THREE.CanvasTexture(made)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return { texture, wide, high, pen: made.getContext("2d") }
}
// Drawn at once with whatever face there is, and again when the page's own has arrived.
function whenSet(draw) {
  draw()
  document.fonts?.load(`italic 40px ${face()}`).then(() => document.fonts.ready).then(draw).catch(() => {})
}

// Gold on the spines, a row of the picture a book: a frame in each space between the cords, a
// flower in most, the title in one and the author in another.
export function gilding(spines, changed) {
  const { texture, wide, high, pen } = canvas(2048, 1024)
  const tall = high / spines.length
  const flower = (x, y, r) => {
    for (let at = 0; at < 8; at++) {
      pen.save()
      pen.translate(x, y)
      pen.rotate((at / 8) * Math.PI * 2)
      pen.beginPath()
      const long = at % 2 ? r * 0.62 : r
      pen.moveTo(0, -r * 0.14)
      pen.bezierCurveTo(long * 0.34, -long * 0.42, long * 0.2, -long * 0.8, 0, -long)
      pen.bezierCurveTo(-long * 0.2, -long * 0.8, -long * 0.34, -long * 0.42, 0, -r * 0.14)
      pen.fill()
      pen.restore()
    }
    pen.beginPath()
    pen.arc(x, y, r * 0.1, 0, 7)
    pen.fill()
  }
  const draw = () => {
    pen.clearRect(0, 0, wide, high)
    pen.fillStyle = pen.strokeStyle = "#ffffff"
    pen.textAlign = "center"
    pen.textBaseline = "middle"
    spines.forEach(({ long, cords, name }, row) => {
      const y = row * tall
      const place = (x) => (x / long + 0.5) * wide
      const stops = [-long / 2 + 0.03, ...cords, long / 2 - 0.03]
      for (let at = 0; at < stops.length - 1; at++) {
        const [from, to] = [place(stops[at] + 0.052), place(stops[at + 1] - 0.052)]
        const middle = (from + to) / 2
        pen.lineWidth = 5
        pen.strokeRect(from, y + 26, to - from, tall - 52)
        pen.lineWidth = 2
        pen.strokeRect(from + 11, y + 37, to - from - 22, tall - 74)
        for (const [cx, cy] of [[from + 22, y + 48], [to - 22, y + 48], [from + 22, y + tall - 48], [to - 22, y + tall - 48]]) {
          pen.beginPath()
          pen.arc(cx, cy, 5, 0, 7)
          pen.fill()
        }
        const words = at === 1 ? name.title : at === stops.length - 3 ? name.by : null
        if (words) {
          let size = 74
          const lines = words.length > 9 && words.includes(" ") ? [words.slice(0, words.lastIndexOf(" ")), words.slice(words.lastIndexOf(" ") + 1)] : [words]
          do {
            size -= 2
            pen.font = `${at === 1 ? "600" : "italic 500"} ${size}px ${face()}`
          } while (Math.max(...lines.map((line) => pen.measureText(line).width)) > to - from - 46 && size > 20)
          lines.forEach((line, index) => pen.fillText(line, middle, y + tall / 2 + (index - (lines.length - 1) / 2) * size * 1.02 + 3))
        } else flower(middle, y + tall / 2, Math.min(tall * 0.3, (to - from) * 0.36))
      }
    })
    texture.needsUpdate = true
    changed()
  }
  whenSet(draw)
  return texture
}

// The keys' legends, laid over all of them at once: 2.66 by 1.08 metres of it.
export function legends() {
  const { texture, pen } = canvas(2048, 832)
  const scale = 2048 / 2.66
  pen.fillStyle = "#e8ecef"
  pen.textAlign = "center"
  pen.textBaseline = "middle"
  const rows = ["esc,,,,,,,,,,,,,", "`,1,2,3,4,5,6,7,8,9,0,-,=,delete", "tab,Q,W,E,R,T,Y,U,I,O,P,[,],\\", "caps,A,S,D,F,G,H,J,K,L,;,',return", "shift,Z,X,C,V,B,N,M,',',.,/,shift", "fn,ctrl,alt,cmd,,cmd,alt,<,>"]
  const wides = [[], [[13, 1.45]], [[0, 1.45]], [[0, 1.72], [12, 1.72]], [[0, 2.2], [11, 2.2]], [[4, 5.2], [3, 1.25], [5, 1.25]]]
  let z = 0.025
  rows.forEach((row, at) => {
    const keys = at === 4 ? ["shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "shift"] : row.split(",")
    const tall = at ? 0.165 : 0.105
    const each = keys.map((_, index) => wides[at].find(([which]) => which === index)?.[1] ?? 1)
    const unit = (2.62 - 0.026 * (keys.length - 1)) / each.reduce((sum, one) => sum + one, 0)
    let x = 0.02
    keys.forEach((key, index) => {
      const w = unit * each[index]
      pen.font = `${key.length > 1 ? 400 : 500} ${(key.length > 1 ? 0.038 : 0.066) * scale}px ${plain}`
      pen.fillText(key, (x + w / 2) * scale, (z + tall / 2 + 0.003) * scale)
      x += w + 0.026
    })
    z += tall + 0.024
  })
  return texture
}

// The words of the page as they stand over the scene: the head of the page and this beat's copy.
export function pageWords(changed) {
  const { texture, wide, high, pen } = canvas(1280, 800)
  let shown = null
  const lines = (words, width) => {
    const out = [""]
    for (const word of words.split(" ")) {
      const longer = out[out.length - 1] ? `${out[out.length - 1]} ${word}` : word
      if (pen.measureText(longer).width > width && out[out.length - 1]) out.push(word)
      else out[out.length - 1] = longer
    }
    return out
  }
  // As even as the page's own (text-wrap: balance): the narrowest that makes no more of them.
  const even = (words, width) => {
    const { length } = lines(words, width)
    while (width > 1 && lines(words, width - 1).length === length) width -= 1
    return lines(words, width)
  }
  const draw = () => {
    if (!shown) return
    pen.clearRect(0, 0, wide, high)
    const shade = pen.createLinearGradient(wide * 0.42, high * 0.4, wide, high)
    shade.addColorStop(0, "rgba(5,8,9,0)")
    shade.addColorStop(1, "rgba(5,8,9,0.72)")
    pen.fillStyle = shade
    pen.fillRect(0, 0, wide, high)
    pen.fillStyle = "#f4eedf"
    pen.textBaseline = "alphabetic"
    pen.font = `italic 500 34px ${face()}`
    pen.fillText("Desk", 46, 62)
    pen.font = `italic 400 22px ${face()}`
    pen.textAlign = "right"
    pen.fillText("Home     About", wide - 46, 60)
    pen.textAlign = "left"
    const left = wide * 0.58
    pen.font = `italic 400 ${shown.first ? 86 : 72}px ${face()}`
    const title = even(shown.title, shown.first ? 86 * 4.8 : 72 * 4.6)
    pen.font = `400 23px ${face()}`
    const words = even(shown.words, 420)
    let y = high - 70 - words.length * 32 - title.length * (shown.first ? 78 : 66)
    pen.font = `italic 400 ${shown.first ? 86 : 72}px ${face()}`
    for (const line of title) pen.fillText(line, left, (y += shown.first ? 78 : 66))
    y += 22
    pen.font = `400 23px ${face()}`
    for (const line of words) pen.fillText(line, left, (y += 32))
    texture.needsUpdate = true
    changed()
  }
  return {
    texture,
    show(next) {
      if (next.title === shown?.title) return
      shown = next
      whenSet(draw)
    },
  }
}
