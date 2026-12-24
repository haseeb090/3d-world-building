// Frames for a film page (the film kit), from a video or a folder of stills: the frames at the
// width asked for, a half-size set for weak machines, a set cut for tall windows (a phone), a
// poster, a manifest (film.json), the bytes of each, a contact sheet to look at, and the lines to
// put in the page's journey.
//
//   node <skill>/scripts/film-frames.cjs <video or folder> --out public/film/home [--count 240]
//     [--crop auto | --crop x,y,w,h] [--width 1920] [--half] [--portrait 9:16 [--fit top]]
//     [--focus 0.6,0.5 | --focus "0:0.82 74:0.68 75:0.5"] [--poster 0] [--format webp|avif|jpg]
//     [--quality 80] [--url /film/home]
//
// <video>     any file ffmpeg reads (ffmpeg and ffprobe must be on the PATH; not installed for you).
// <folder>    stills in name order (0001.png, 0002.png...): a render, or bake-ride.cjs's output.
// --count     how many frames, taken evenly from the whole (default: every one).
// --crop      the part of each picture that is the film. Black bars (letterbox above and below,
//             pillarbox at the sides) are looked for in every source; `auto` cuts off the ones
//             found, `x,y,w,h` cuts that box. Without --crop the frames keep any bars, and a page
//             lays frames edge to edge, so the bars show: it says so, loudly.
// --width     the frames' width in pixels (default 1920); a source is never enlarged.
// --half      also a set at half the width, which a weak machine and one with no WebGL take.
// --portrait  also a set cut to this shape (9:16, 4:5...) for tall windows, from the cropped
//             picture. --fit top: the page lays it full width at the top of a phone, the rest of
//             the screen the theme's night with the copy over it (for a short, wide picture).
// --focus     the point the phone cut keeps in its middle (as far as the picture allows), 0 to 1
//             across and down the cropped picture: x,y for the whole film, or keys
//             "frame:x[,y] frame:x[,y]..." (frames as numbered in --out, y 0.5 if left out) for a
//             cut that follows the subject: straight between keys, and a jump where two keys are
//             neighbouring frames (a cut between shots). The page's focus on a wide window (the
//             journey's film.focus) is the keys' average: change it there if that is wrong.
// --poster    the frame the poster is made from (default 0): the frame the page opens on.
// --format    webp (default), avif or jpg.   --quality  0 to 100 (default 80; avif 55).
// --url       where --out is served from (default: the part of --out after public/).
//
// Run it from the project's root: sharp is found there (Next brings it). Frames are numbered
// from 0000, as a journey's `frames: "/film/home/{n}.webp"` reads them. The numbered frames an earlier
// run left in --out are taken away first, so the stills to read may not lie there. The contact sheet
// goes to .journey-check/, not public/.
const { spawnSync } = require("child_process")
const fs = require("fs")
const os = require("os")
const path = require("path")
const site = require("./site.cjs")

const args = {}
const loose = []
for (let index = 2; index < process.argv.length; index++) {
  const word = process.argv[index]
  if (!word.startsWith("--")) {
    loose.push(word)
    continue
  }
  const next = process.argv[index + 1]
  args[word.slice(2)] = next !== undefined && !next.startsWith("--") ? process.argv[++index] : true
}
const source = loose[0] && path.resolve(loose[0])
if (!source || !fs.existsSync(source) || typeof args.out !== "string") {
  console.error("usage: node film-frames.cjs <video or folder> --out public/film/home [--count 240] [--crop auto|x,y,w,h] [--width 1920] [--half] [--portrait 9:16 [--fit top]] [--focus 0.6,0.5 | \"0:0.8 74:0.7 75:0.5\"] [--poster 0] [--format webp|avif|jpg] [--quality 80]")
  process.exit(1)
}
const out = path.resolve(args.out)
// (A set of stills in --out, or in one of the folders this fills under it, would be cleared before it is read.)
if ([out, ...["half", "portrait", "portrait/half"].map((name) => path.join(out, name))].some((folder) => path.relative(folder, source) === "")) throw new Error("the stills lie in --out, which is cleared first: give --out another folder")
const width = Number(args.width || 1920)
const format = { webp: "webp", avif: "avif", jpg: "jpeg", jpeg: "jpeg" }[String(args.format || "webp")]
if (!format) throw new Error("--format is webp, avif or jpg")
const ext = format === "jpeg" ? "jpg" : format
const quality = Number(args.quality || (format === "avif" ? 55 : 80))
const shape = typeof args.portrait === "string" ? args.portrait.split(/[:x/]/).map(Number) : null
if (shape && !(shape.length === 2 && shape.every((x) => x > 0))) throw new Error("--portrait is a shape such as 9:16")
const fit = args.fit === "top" ? "top" : null
if (args.fit !== undefined && !fit) throw new Error("--fit is top")
// The focus: one point, or keys [frame, x, y] in order of frame.
const keys = (() => {
  const text = String(args.focus || "0.5,0.5").trim()
  const list = text.includes(":")
    ? text.split(/[\s;]+/).map((key) => {
        const [frame, point] = key.split(":")
        const [x, y = 0.5] = point.split(",").map(Number)
        return [Number(frame), x, y]
      })
    : [[0, ...text.split(",").map(Number)]]
  const good = list.every(([frame, x, y], index) => Number.isInteger(frame) && frame >= 0 && x >= 0 && x <= 1 && y >= 0 && y <= 1 && (!index || frame > list[index - 1][0]))
  if (!good || list.some((key) => key.length !== 3)) throw new Error('--focus is x,y (each 0 to 1), or keys "frame:x[,y] frame:x[,y]" in order of frame')
  return list
})()
// Straight between keys, held before the first and after the last.
const focusAt = (n) => {
  if (n <= keys[0][0]) return keys[0].slice(1)
  for (let index = 1; index < keys.length; index++) {
    const [f1, x1, y1] = keys[index]
    if (n <= f1) {
      const [f0, x0, y0] = keys[index - 1]
      const k = (n - f0) / (f1 - f0)
      return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]
    }
  }
  return keys[keys.length - 1].slice(1)
}
const average = [0, 1].map((axis) => Number((keys.reduce((sum, key) => sum + key[axis + 1], 0) / keys.length).toFixed(3)))
const posix = (file) => file.split(path.sep).join("/")
const url = typeof args.url === "string" ? args.url.replace(/\/$/, "") : (() => {
  const at = posix(out).lastIndexOf("/public/")
  if (at < 0) throw new Error("--out is not under public/: say where it is served from with --url")
  return posix(out).slice(at + "/public".length)
})()

// Evenly from `total`, `count` of them: the first and the last always.
const spread = (total, count) => (count >= total ? [...Array(total).keys()] : Array.from({ length: count }, (_, k) => Math.round((k * (total - 1)) / Math.max(1, count - 1))))

// The stills to make frames from: a folder's own, or a video's chosen frames written to a
// folder of their own first.
function stills() {
  const pictures = /\.(png|jpe?g|webp|avif|tiff?)$/i
  if (fs.statSync(source).isDirectory()) {
    const files = fs.readdirSync(source).filter((name) => pictures.test(name)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    if (!files.length) throw new Error(`no stills in ${source}`)
    const picked = spread(files.length, Number(args.count || files.length))
    return { files: picked.map((index) => path.join(source, files[index])), from: `${files.length} stills` }
  }
  const run = (tool, list) => spawnSync(tool, list, { encoding: "utf8", maxBuffer: 1 << 26 })
  if (run("ffmpeg", ["-version"]).error) {
    console.error("ffmpeg was not found on the PATH. It reads the video: install it (ffmpeg.org, or winget install ffmpeg, brew install ffmpeg, apt install ffmpeg), or give a folder of stills instead.")
    process.exit(1)
  }
  const probe = run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-count_frames", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", source])
  const total = parseInt(probe.stdout, 10)
  if (!(total > 0)) throw new Error(`ffprobe could not count the frames of ${source}: ${probe.stderr}`)
  const picked = spread(total, Number(args.count || total))
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "film-frames-"))
  const select = picked.length === total ? [] : ["-vf", `select='${picked.map((n) => `eq(n\\,${n})`).join("+")}'`, "-fps_mode", "vfr"]
  const made = run("ffmpeg", ["-v", "error", "-i", source, ...select, path.join(folder, "%05d.png")])
  if (made.status !== 0) throw new Error(`ffmpeg: ${made.stderr}`)
  const files = fs.readdirSync(folder).sort().map((name) => path.join(folder, name))
  return { files, from: `${total} frames of video`, folder }
}

// Black bars: rows from the top and bottom, and columns from the sides, in which hardly a pixel
// is lit, in a dozen stills spread through the film. The picture is the largest box any of them
// shows (a dark scene inside the bars is not a bar); a still that is dark all over is skipped.
async function findBars(sharp, files) {
  const found = []
  for (const index of spread(files.length, 12)) {
    const { data, info } = await sharp(files[index]).greyscale().raw().toBuffer({ resolveWithObject: true })
    const [w, h] = [info.width, info.height]
    const lit = (count, total) => count > total * 0.01
    const row = (y) => {
      let count = 0
      for (let x = 0; x < w; x++) if (data[y * w + x] > 24) count++
      return lit(count, w)
    }
    const column = (x) => {
      let count = 0
      for (let y = 0; y < h; y++) if (data[y * w + x] > 24) count++
      return lit(count, h)
    }
    let top = 0
    while (top < h && !row(top)) top++
    if (top >= h) continue
    let bottom = 0
    while (!row(h - 1 - bottom)) bottom++
    let left = 0
    while (!column(left)) left++
    let right = 0
    while (!column(w - 1 - right)) right++
    found.push({ w, h, top, bottom, left, right })
  }
  if (!found.length) return null
  const [w, h] = [found[0].w, found[0].h]
  const side = (name) => Math.min(...found.map((bars) => bars[name]))
  // Bars of a few pixels are an encoder's edge, not a letterbox.
  const even = (value) => (value >= 4 ? value + (value % 2) : 0)
  const [top, bottom, left, right] = ["top", "bottom", "left", "right"].map((name) => even(side(name)))
  if (!(top || bottom || left || right)) return null
  return { file: [w, h], box: { left, top, width: w - left - right, height: h - top - bottom }, top, bottom, left, right }
}

async function main() {
  const sharp = site.sharp
  const { files, from, folder } = stills()
  if (keys[keys.length - 1][0] >= files.length) throw new Error(`--focus keys name frames from 0 to ${files.length - 1} (the frames made, after --count)`)
  const first = await sharp(files[0]).metadata()
  const bars = await findBars(sharp, files)
  const barsLine = bars && `The source is ${bars.file[0]}x${bars.file[1]}; the picture in it is ${bars.box.width}x${bars.box.height} (black bars: ${[["above", bars.top], ["below", bars.bottom], ["on the left", bars.left], ["on the right", bars.right]].filter(([, size]) => size).map(([where, size]) => `${size} px ${where}`).join(", ")}).`
  // The picture: the whole still, or the part --crop names.
  let picture = { left: 0, top: 0, width: first.width, height: first.height }
  if (args.crop === "auto") {
    if (bars) picture = bars.box
  } else if (typeof args.crop === "string") {
    const [left, top, w, h] = args.crop.split(",").map(Number)
    if (![left, top, w, h].every(Number.isInteger) || left < 0 || top < 0 || w <= 0 || h <= 0 || left + w > first.width || top + h > first.height) throw new Error(`--crop is auto, or x,y,w,h inside the ${first.width}x${first.height} picture`)
    picture = { left, top, width: w, height: h }
  } else if (args.crop !== undefined) throw new Error("--crop is auto, or x,y,w,h")
  const loud = bars && args.crop === undefined && `WARNING: BLACK BARS. ${barsLine} These frames keep the bars, and a page lays frames edge to edge, so the bars will show on every screen. Run it again with --crop auto.`
  if (loud) console.log(loud + "\n")
  else if (bars) console.log(`${barsLine} Cut to ${picture.width}x${picture.height} at ${picture.left},${picture.top}.\n`)
  const [sw, sh] = [picture.width, picture.height]

  const sets = { full: path.join(out) }
  if (args.half) sets.half = path.join(out, "half")
  if (shape) sets.portrait = path.join(out, "portrait")
  if (shape && args.half) sets.portraitHalf = path.join(out, "portrait", "half")
  for (const dir of Object.values(sets)) {
    fs.mkdirSync(dir, { recursive: true })
    for (const name of fs.readdirSync(dir)) if (new RegExp(`^\\d{4}\\.${ext}$`).test(name)) fs.rmSync(path.join(dir, name))
  }
  // The cut for tall windows, from the picture: as tall as it allows, placed by the focus at
  // each frame.
  const cut = shape && (() => {
    const cw = Math.min(sw, Math.round((sh * shape[0]) / shape[1]))
    return { width: cw, height: Math.min(sh, Math.round((cw * shape[1]) / shape[0])) }
  })()
  const cutAt = (n) => {
    const [fx, fy] = focusAt(n)
    // The focus is kept in the middle of the cut, as far as the picture allows.
    const place = (at, whole, part) => Math.min(whole - part, Math.max(0, Math.round(at * whole - part / 2)))
    return { left: place(fx, sw, cut.width), top: place(fy, sh, cut.height), width: cut.width, height: cut.height }
  }
  const inFile = (box) => ({ ...box, left: box.left + picture.left, top: box.top + picture.top })
  const bytes = Object.fromEntries(Object.keys(sets).map((key) => [key, 0]))
  const encode = (image) => image[format]({ quality, ...(format === "jpeg" ? { mozjpeg: true } : {}) })
  const write = async (image, file, key) => {
    const info = await encode(image).toFile(file)
    bytes[key] += info.size
    return info
  }
  let size = null
  let tall = null
  let done = 0
  const one = async (file, index) => {
    const name = String(index).padStart(4, "0") + "." + ext
    const full = await write(sharp(file).extract(inFile({ left: 0, top: 0, width: sw, height: sh })).resize({ width, withoutEnlargement: true }), path.join(sets.full, name), "full")
    size = size || [full.width, full.height]
    if (sets.half) await write(sharp(file).extract(inFile({ left: 0, top: 0, width: sw, height: sh })).resize({ width: Math.round(Math.min(width, sw) / 2) }), path.join(sets.half, name), "half")
    if (cut) {
      // As tall as the full frames are wide, at most; never enlarged.
      const high = Math.min(cut.height, width)
      const box = inFile(cutAt(index))
      const info = await write(sharp(file).extract(box).resize({ height: high }), path.join(sets.portrait, name), "portrait")
      tall = tall || [info.width, info.height]
      if (sets.portraitHalf) await write(sharp(file).extract(box).resize({ height: Math.round(high / 2) }), path.join(sets.portraitHalf, name), "portraitHalf")
    }
    done++
    if (process.stdout.isTTY && done % 25 === 0) process.stdout.write(`  ${done} of ${files.length}\r`)
  }
  // Four at a time.
  let next = 0
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < files.length) {
      const index = next++
      await one(files[index], index)
    }
  }))
  if (process.stdout.isTTY) process.stdout.write(" ".repeat(24) + "\r")
  const count = files.length
  // The poster: the frame the page opens on, as the page's own <img>.
  const posterFrame = Number(args.poster || 0)
  if (!(Number.isInteger(posterFrame) && posterFrame >= 0 && posterFrame < count)) throw new Error(`--poster is a frame from 0 to ${count - 1}`)
  const posterName = String(posterFrame).padStart(4, "0") + "." + ext
  fs.copyFileSync(path.join(sets.full, posterName), path.join(out, "poster." + ext))
  if (cut) fs.copyFileSync(path.join(sets.portrait, posterName), path.join(sets.portrait, "poster." + ext))
  if (folder) fs.rmSync(folder, { recursive: true, force: true })

  // Where the phone cut lies on the frame, 0 to 1: one box, or a box at each focus key.
  const fraction = (box) => [box.left / sw, box.top / sh, (box.left + box.width) / sw, (box.top + box.height) / sh].map((x) => Number(x.toFixed(4)))
  const crop = cut && (keys.length === 1 ? fraction(cutAt(0)) : keys.map(([n]) => [n, ...fraction(cutAt(n))]))
  const film = {
    frames: `${url}/{n}.${ext}`,
    count,
    size,
    ...(sets.half ? { half: `${url}/half/{n}.${ext}` } : {}),
    ...(cut ? { portrait: { frames: `${url}/portrait/{n}.${ext}`, ...(sets.portraitHalf ? { half: `${url}/portrait/half/{n}.${ext}` } : {}), size: tall, crop, ...(fit ? { fit } : {}), poster: `${url}/portrait/poster.${ext}` } } : {}),
    focus: average,
    poster: `${url}/poster.${ext}`,
  }
  fs.writeFileSync(path.join(out, "film.json"), JSON.stringify({ ...film, posterFrame, picture: [picture.left, picture.top, sw, sh], bytes, from: path.basename(source) }, null, 2) + "\n")

  // The contact sheet: every nth frame of the full set beside the phone cut of the same frame.
  const picks = spread(count, Math.min(count, 16))
  const row = 180
  const tiles = []
  let x = 0
  let y = 0
  const sheetWidth = 1600
  let widest = 0
  for (const n of picks) {
    const name = String(n).padStart(4, "0") + "." + ext
    const wide = await sharp(path.join(sets.full, name)).resize({ height: row }).png().toBuffer({ resolveWithObject: true })
    const narrow = cut ? await sharp(path.join(sets.portrait, name)).resize({ height: row }).png().toBuffer({ resolveWithObject: true }) : null
    const across = wide.info.width + (narrow ? narrow.info.width + 4 : 0) + 16
    if (x + across > sheetWidth) {
      x = 0
      y += row + 16
    }
    tiles.push({ input: wide.data, left: x, top: y })
    if (narrow) tiles.push({ input: narrow.data, left: x + wide.info.width + 4, top: y })
    x += across
    widest = Math.max(widest, x - 16)
  }
  const preview = site.out(`film-${path.basename(out)}-preview.jpg`)
  await sharp({ create: { width: widest, height: y + row, channels: 3, background: "#808080" } }).composite(tiles).jpeg({ quality: 82 }).toFile(preview)

  const mb = (value) => (value / 1e6).toFixed(1) + " MB"
  console.log(`${count} frames from ${from} in ${path.relative(process.cwd(), out) || out}`)
  const names = { full: `${size[0]}x${size[1]}`, half: "half", portrait: cut && `portrait ${tall[0]}x${tall[1]}`, portraitHalf: "portrait, half" }
  for (const [key, value] of Object.entries(bytes)) console.log(`  ${names[key].padEnd(22)} ${mb(value).padStart(9)}   ${(value / count / 1e3).toFixed(0)} kB a frame`)
  console.log(`  contact sheet: ${path.relative(process.cwd(), preview)} (frames ${picks.join(", ")}${cut ? ", each beside its phone cut" : ""})`)
  // Sharp on a phone: a 390x844 phone at twice its points, as the page lays the cut there.
  if (cut) {
    const scale = fit ? Math.min(390 / tall[0], 844 / tall[1]) : Math.max(390 / tall[0], 844 / tall[1])
    const shown = Math.round(tall[0] * scale)
    const wants = shown * 2
    if (tall[0] < wants) console.log(`\n  The phone set is ${tall[0]}x${tall[1]}. A 390x844 phone shows it ${shown} points wide, which wants about ${wants} px to be sharp: it will look soft (${(wants / tall[0]).toFixed(1)}x enlarged on a 2x screen). What fixes it: a larger source${cut.width < sw ? ", or a wider cut that shows more of the picture smaller (" + (fit ? "a squarer --portrait, such as 1:1" : "--portrait 4:5 --fit top") + ")" : ""}.`)
    else console.log(`\n  The phone set is ${tall[0]}x${tall[1]}: sharp on a 390x844 phone at 2x (it is shown ${shown} points wide).`)
  }
  const portrait = film.portrait ? `\n    portrait: { frames: "${film.portrait.frames}",${film.portrait.half ? ` half: "${film.portrait.half}",` : ""} size: [${tall}], crop: ${JSON.stringify(crop).replace(/,/g, ", ")},${fit ? ` fit: "top",` : ""} poster: "${film.portrait.poster}" },` : ""
  console.log(`
In the page's journey (the frame each beat holds on is yours to choose: two keys on one frame are a hold):
  film: {
    frames: "${film.frames}",
    count: ${count},
    size: [${size}],${film.half ? `\n    half: "${film.half}",` : ""}${portrait}
    focus: [${average}],
    poster: "${film.poster}",   // made from frame ${posterFrame}: the page's film must open on it
    at: [[0, ${posterFrame}], [0.7, ${posterFrame}], ...],
  },
And in its page file: <FilmPoster film={...film} /> (components/journey/film/FilmPoster.js).`)
  if (loud) console.log("\n" + loud)
}

main().catch((error) => {
  console.error(error.message || error)
  process.exit(1)
})
