// Checks an owner's label artwork against the pack it will be wrapped on, before a site uses it,
// and draws it wrapped on a cylinder so a seam or a squeezed word is seen now.
//   node label-check.cjs <label> --form can|can-slim|can-tall|bottle|jar|card|box [--wrap 207x100] [--round 207] [--close 1080] [--out folder]
//
// --wrap   the label's printed size in millimetres, width x height. The printer's drawing of the
//          label (its dieline) says it exactly; it wins over the table below.
// --round  the distance round the pack in millimetres, where the label covers only part of it.
// --close  how many pixels tall the label stands on screen in the site's closest view (1080: a
//          close-up that fills a full-HD screen). The sharpness check asks for this.
//
// It says: the picture's size and how many pixels it gives a millimetre; whether its shape
// matches the label's, and how far it would be stretched if not; whether it is sharp enough for
// the close-up; where the seam falls and whether its two edges meet; and how much of it is clear
// (transparent), where the pack's own material shows through: bare metal on a can, glass on a jar.
//
// Writes <name>.wrap.png: the label on the pack, front and back (the back shows the seam), lit
// from the left, with the camera a little above. Exits 1 when the picture will not do: the wrong
// shape (more than 3% off), or too few pixels (under three quarters of what the close-up needs).
const fs = require("fs")
const path = require("path")

// Rough sizes of common packs, from figures commonly quoted for them, not measured here and not
// any one maker's: ask for the dieline. `round` is the distance round the body; `wrap` the label.
const PACKS = {
  // can, bottle and jar are the product kit's own forms and must agree with its shapes.js
  // (SHAPES: roundOf(shape) and `label`); scripts/workshop.test.mjs fails when they drift.
  can: { is: "a 330 ml drinks can, about 66 mm across", round: 208, wrap: [208, 100] },
  "can-slim": { is: "a 250 ml slim can, about 53 mm across", round: 166.5, wrap: [166.5, 115] },
  "can-tall": { is: "a 500 ml drinks can, about 66 mm across", round: 208, wrap: [208, 150] },
  bottle: { is: "a 330 ml glass bottle with a crown cap, about 60 mm across, a band label all round", round: 190, wrap: [190, 70] },
  jar: { is: "a 370 ml jam jar, about 71 mm across, a front label", round: 223, wrap: [110, 70] },
  card: { is: "a card the size of a bank card", wrap: [85.6, 54], flat: true },
  box: { is: "one face of a box", flat: true },
}

// Where a column of a round pack meets the label. `x` runs across the body as seen, -1 at the
// left edge to 1 at the right; the arcsine of it is the column's angle round the body, so the
// label crowds together towards the edges as a real wrap does. `centre` is the share of the
// label's width that faces front (0.5 its middle, 0 its seam); `round` and `wide` are the
// distance round the pack and the label's width, in millimetres. Returns whether the column
// lies on the label, and where across it (0 to 1).
function wrapAt(x, centre, round, wide) {
  const angle = Math.asin(x)
  // Millimetres round the pack from the label's middle, which faces front when centre is 0.5.
  const mm = ((((centre - 0.5) * round + (angle / (2 * Math.PI)) * round) % round) + round * 1.5) % round - round / 2
  return { onLabel: round === wide || Math.abs(mm) <= wide / 2, u: (((0.5 + mm / wide) % 1) + 1) % 1 }
}

// The product kit's own shapes.js, so this lays a label as the site will (fitLabel). It has no
// imports; its exports are read as plain functions, as kits/product/setup.cjs does.
function kitShapes() {
  const source = fs.readFileSync(path.join(__dirname, "../kits/product/files/components/journey/world/shapes.js"), "utf8")
  const names = [...source.matchAll(/^export (?:const|function) (\w+)/gm)].map((match) => match[1])
  return new Function(`${source.replace(/^export /gm, "")}
return { ${names.join(", ")} }`)()
}

module.exports = { PACKS, wrapAt }

if (require.main === module) {
  const args = { _: [] }
  for (let index = 2; index < process.argv.length; index++) {
    const word = process.argv[index]
    if (!word.startsWith("--")) { args._.push(word); continue }
    const next = process.argv[index + 1]
    args[word.slice(2)] = next && !next.startsWith("--") ? process.argv[++index] : true
  }
  const stop = (reason) => { console.error("label-check: " + reason); process.exit(1) }
  const file = args._[0]
  if (!file || !fs.existsSync(file)) stop("give a label picture: node label-check.cjs <label> --form can [--wrap 207x100]")
  const pack = PACKS[args.form || "can"] || (args.wrap && { is: "a pack of the size given" })
  if (!pack) stop(`no form "${args.form}". Known: ${Object.keys(PACKS).join(", ")}; or give --wrap WxH (and --round, if it covers only part of the way round) for any other.`)
  const wrap = args.wrap ? String(args.wrap).split("x").map(Number) : pack.wrap
  if (!wrap || wrap.length !== 2 || !(wrap[0] > 0 && wrap[1] > 0)) stop(`a ${args.form} needs its size: --wrap WxH in millimetres`)
  const flat = pack.flat && !args.round
  const round = Number(args.round || (args.wrap && !pack.round ? wrap[0] : pack.round || wrap[0]))
  const close = Number(args.close || 1080)
  const { STRETCH, COVER, turnedShape, fitLabel } = kitShapes()
  // Within STRETCH of the way round is all the way round, as the kit lays it (shapes.js fitLabel).
  const whole = !flat && Math.abs(wrap[0] / round - 1) <= STRETCH

  ;(async () => {
    const { sharp } = require("./site.cjs")
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const { width, height } = info
    const per = (n, mm) => n / mm
    const dpi = (n, mm) => Math.round((n / mm) * 25.4)
    const bad = []
    console.log(`${path.basename(file)}: ${width}x${height} px, for ${pack.is}${args.wrap ? "" : " (table size)"}; the label is ${wrap[0]}x${wrap[1]} mm` + (flat ? "" : `, ${whole ? "all the way round" : `${Math.round((100 * wrap[0]) / round)}% of the way round`}`))
    console.log(`  ${per(width, wrap[0]).toFixed(1)} px a mm across (${dpi(width, wrap[0])} dpi), ${per(height, wrap[1]).toFixed(1)} px a mm up (${dpi(height, wrap[1])} dpi)`)

    // Shape: the product kit never stretches a picture. One of another shape goes on as a front
    // label, or whole inside a face: say so, and name the pack it was likely made for.
    const stretch = (wrap[0] / wrap[1]) / (width / height)
    if (Math.abs(stretch - 1) <= 0.03) console.log(`  shape: matches the label (${((stretch - 1) * 100).toFixed(1)}%)`)
    else {
      const near = Object.values(PACKS).filter((each) => each.wrap && each !== pack).map((each) => [each, Math.abs(Math.log(width / height / (each.wrap[0] / each.wrap[1])))]).sort((a, b) => a[1] - b[1])[0]
      const likely = near && near[1] < 0.03 ? ` It has the shape of the label of ${near[0].is} (${near[0].wrap[0]} x ${near[0].wrap[1]} mm): likely made for that.` : ""
      const say = `shape: NOT this label's shape: the picture is ${(width / height).toFixed(3)} wide to 1 tall, the label ${(wrap[0] / wrap[1]).toFixed(3)}. The product kit does not stretch it (it goes on as a front label, or whole inside a face).${likely} Ask the owner which pack it is for, or for artwork at ${Math.round(Math.max(height, close) * (wrap[0] / wrap[1]))}x${Math.max(height, close)} px or larger, or the dieline.`
      console.log("  " + say)
      bad.push(say)
    }

    // Sharpness: in the close-up the label stands `close` pixels tall, and across the middle of a
    // round pack a millimetre of label takes as many screen pixels as a millimetre up.
    const need = [Math.round((wrap[0] * close) / wrap[1]), close]
    const share = Math.min(width / need[0], height / need[1])
    const sharp_ = `sharpness: a close-up ${close} px tall wants ${need[0]}x${need[1]} px; this has ${Math.round(share * 100)}% of that`
    if (share >= 1) console.log(`  ${sharp_}: sharp`)
    else if (share >= 0.75) console.log(`  ${sharp_}: a little soft in the closest view, fine further back`)
    else { console.log(`  ${sharp_}: soft. Ask for a bigger export or the vector file.`); bad.push(sharp_) }

    // Transparency: what shows through.
    let clear = 0, part = 0
    for (let i = 3; i < data.length; i += 4) { if (data[i] < 8) clear++; else if (data[i] < 248) part++ }
    const n = width * height
    if (clear + part === 0) console.log("  transparency: none; the label covers the pack" + (flat ? "" : " where it lies"))
    else console.log(`  transparency: ${((100 * clear) / n).toFixed(1)}% clear, ${((100 * part) / n).toFixed(1)}% part clear: the pack's own material (bare metal on a can) shows there`)

    // The picture laid by its own shape on a body `round` round and the label's height tall, as
    // the site lays a picture with no `wrap` on its product: never stretched past STRETCH.
    const fit = flat ? null : fitLabel(turnedShape({ profile: [[round / (2 * Math.PI), 0], [round / (2 * Math.PI), wrap[1]]], band: [0, wrap[1]] }), { aspect: width / height })

    // The seam: where the picture's left and right edges meet, at the back as the preview stands it.
    if (fit && fit.how === "round") {
      let sum = 0
      for (let y = 0; y < height; y++) {
        const a = y * width * 4, b = (y * width + width - 1) * 4
        sum += Math.hypot(data[a] - data[b], data[a + 1] - data[b + 1], data[a + 2] - data[b + 2], data[a + 3] - data[b + 3]) / 510
      }
      const differ = sum / height
      if (differ < 0.03) console.log(`  seam: the left and right edges meet (they differ by ${(differ * 100).toFixed(1)}%): the seam will hardly show`)
      else console.log(`  seam: the left and right edges differ by ${(differ * 100).toFixed(0)}% on average: a hard line runs up the pack where they meet. Fine if the design means it; otherwise the artwork should run on across the edge. Turn the pack so the seam faces away (see the preview's second view).`)
    } else if (!flat) console.log(`  seam: none on the pack; this picture is ${fit.note}, its two ends on the bare body`)

    // The preview: front and back of a round pack, or the flat face.
    const folder = args.out || path.dirname(file)
    fs.mkdirSync(folder, { recursive: true })
    const out = path.join(folder, path.basename(file, path.extname(file)) + ".wrap.png")
    const tall = 600
    const metal = [168, 172, 178]
    if (flat) {
      // As the kit lays it: covering the face, cropped from the middle, within COVER of its shape;
      // otherwise whole inside it. Never stretched.
      const w = Math.round((tall * wrap[0]) / wrap[1])
      const fit = Math.abs(Math.log((width / height) / (wrap[0] / wrap[1]))) <= COVER ? "cover" : "contain"
      const face = await sharp(file).resize(w, tall, { fit, background: "#5c6066" }).png().toBuffer()
      await sharp({ create: { width: w + 120, height: tall + 120, channels: 3, background: "#5c6066" } }).composite([{ input: face, left: 60, top: 60 }]).png().toFile(out)
    } else {
      const across = Math.round((tall * round) / Math.PI / wrap[1]) // the body's width on screen
      const wide = fit.how === "round" ? round : fit.arc * round
      const lw = Math.round(Math.PI * across * fit.arc) // the label at the screen's own scale, as drawn
      const lh = Math.max(1, Math.round((tall * (fit.band[1] - fit.band[0])) / wrap[1]))
      const ltop = Math.round(tall * (1 - fit.band[1] / wrap[1]))
      const label = await sharp(file).ensureAlpha().resize(lw, lh, { fit: "fill" }).raw().toBuffer()
      const lift = Math.round(across * 0.09) // how far the top and bottom edges bow: the camera stands a little above
      const W = across * 2 + 180, H = tall + lift * 2 + 120
      const img = Buffer.alloc(W * H * 3)
      for (let i = 0; i < W * H; i++) img.set([92, 96, 102], i * 3)
      for (const [view, centre] of [[0, 0.5], [1, 0]]) {
        const left = 60 + view * (across + 60), top = 60 + lift
        for (let px = 0; px < across; px++) {
          const x = ((px + 0.5) / across) * 2 - 1
          const angle = Math.asin(x)
          const bow = lift * Math.sqrt(1 - x * x)
          // Light from the upper left, a soft highlight, darker at the turning edges.
          const light = 0.42 + 0.58 * Math.max(0, Math.cos(angle + 0.6)) ** 0.8
          const shine = 0.55 * Math.exp(-(((x + 0.42) / 0.08) ** 2))
          const { onLabel, u: lu } = wrapAt(x, centre, round, wide)
          for (let py = -lift; py < tall + lift; py++) {
            const v = py - bow
            let rgb
            if (v >= tall) continue
            if (v < 0) {
              // Above the band: the top of the pack, an ellipse seen from a little above.
              if ((py / lift) ** 2 + x * x > 1) continue
              rgb = metal.map((c) => c * 1.08)
            } else if (!onLabel || v < ltop || v >= ltop + lh) rgb = metal.map((c) => c * light)
            else {
              const at = (Math.min(lh - 1, Math.floor(v - ltop)) * lw + Math.min(lw - 1, Math.floor(lu * lw))) * 4
              const a = label[at + 3] / 255
              rgb = [0, 1, 2].map((c) => (label[at + c] * a + metal[c] * (1 - a)) * light)
            }
            rgb = rgb.map((c) => Math.min(255, c + 255 * shine))
            const o = ((top + py) * W + left + px) * 3
            img[o] = rgb[0]; img[o + 1] = rgb[1]; img[o + 2] = rgb[2]
          }
        }
      }
      const caption = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Arial" font-size="22" fill="#e8e8e8"><text x="${60 + across / 2}" y="36" text-anchor="middle">front: the middle of the picture</text><text x="${120 + across * 1.5}" y="36" text-anchor="middle">back: ${fit.how === "round" ? "the seam" : "where its two ends meet"}</text></svg>`
      await sharp(img, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: Buffer.from(caption) }]).png().toFile(out)
    }
    console.log("wrote " + out)
    if (bad.length) stop(`this picture will not do as it is (${bad.length} problem${bad.length > 1 ? "s" : ""} above). The preview shows how it would look.`)
  })().catch((error) => stop(error.message))
}
