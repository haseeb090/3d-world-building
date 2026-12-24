// The product kit's setup, run once its files are in a site (new-site.cjs, add-kit.cjs).
//
//   --label <file>   the owner's flat label (PNG, JPEG, WebP or SVG): copied to
//                    public/product/label.<ext>, and named in components/journey/world/artwork.js,
//                    which the product example's world file reads. Several, comma-separated
//                    (--label a.png,b.png,c.png), are the product's variants in that order
//                    (label.<ext>, label-2.<ext>, ...: ARTWORK.labels), each checked on its own. It says how the label will
//                    lie (shapes.js fitLabel: all the way round or a front label on a turned
//                    form, covering a face or inside it on a flat one; never stretched), and plainly when the picture is not the form's own shape, with
//                    the pack it is likely for, so the owner can be asked.
//   --form <name>    the form it goes on (can, bottle, jar, tube, pouch, card, box, phone,
//                    tablet, laptop): written there too. (new-site.cjs also picks the example by it.)
//
// Either may be given alone, on a site that has the other: it stays as it was.
//
// It stops with a reason when the file is not there or is not a picture.
const fs = require("fs")
const path = require("path")

// The kit's own shapes.js, so the setup and the site lay a label the same way. It has no imports;
// its exports are read here as plain functions (a setup is synchronous, so no import()).
function shapes(skill) {
  const source = fs.readFileSync(path.join(skill, "kits/product/files/components/journey/world/shapes.js"), "utf8")
  const names = [...source.matchAll(/^export (?:const|function) (\w+)/gm)].map((match) => match[1])
  return new Function(`${source.replace(/^export /gm, "")}\nreturn { ${names.join(", ")} }`)()
}

// The pack a picture's shape is likely for: the skill's table of printed sizes (label-check.cjs
// PACKS) and the kit's own forms, the nearest within 3%.
function likelyFor(aspect, skill, SHAPES) {
  const known = []
  try {
    for (const [name, pack] of Object.entries(require(path.resolve(skill, "scripts/label-check.cjs")).PACKS)) if (pack.wrap) known.push([name, pack.is, pack.wrap])
  } catch {}
  for (const [name, shape] of Object.entries(SHAPES)) if (shape.kind === "turned" && !known.some(([seen]) => seen === name)) known.push([name, shape.is, shape.label])
  const near = known.map(([name, is, [w, h]]) => [name, is, w, h, Math.abs(Math.log(aspect / (w / h)))]).sort((a, b) => a[4] - b[4])[0]
  return near && near[4] < 0.03 ? near : null
}

// The pixel size of a PNG, JPEG or SVG, or null where it cannot be read here.
function sizeOf(file) {
  const bytes = fs.readFileSync(file)
  if (bytes.slice(1, 4).toString() === "PNG") return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    for (let at = 2; at < bytes.length - 9;) {
      if (bytes[at] !== 0xff) return null
      const marker = bytes[at + 1]
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return [bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5)]
      at += 2 + bytes.readUInt16BE(at + 2)
    }
    return null
  }
  const text = bytes.slice(0, 2000).toString()
  const box = text.match(/viewBox="[\d.\s-]*?\s([\d.]+)\s+([\d.]+)"/)
  return box ? [Number(box[1]), Number(box[2])] : null
}

module.exports = ({ target, options, skill }) => {
  const label = typeof options.label === "string" ? options.label : null
  const form = typeof options.form === "string" ? options.form : null
  if (!label && !form) return
  const { SHAPES, shapeOf, fitLabel } = shapes(skill)
  const file = path.join(target, "components/journey/world/artwork.js")
  const source = fs.readFileSync(file, "utf8")
  const line = source.match(/^export const ARTWORK = (\{.*\})$/m)
  if (!line) throw new Error("components/journey/world/artwork.js: its ARTWORK line is not as it was written, so it was left alone")
  const had = new Function(`return ${line[1]}`)()
  if (form && !SHAPES[form] && form !== "device") throw new Error(`--form ${form}: the product kit has ${Object.keys(SHAPES).join(", ")}`)
  const labels = label ? label.split(",").map((each) => each.trim()).filter(Boolean) : []
  const served = []
  for (const [index, each] of labels.entries()) {
    const from = path.resolve(each)
    if (!fs.existsSync(from)) throw new Error(`--label ${each}: no such file`)
    const extension = path.extname(from).toLowerCase()
    if (![".png", ".jpg", ".jpeg", ".webp", ".svg"].includes(extension)) throw new Error(`--label ${each}: give a PNG, JPEG, WebP or SVG (a PNG keeps the clear parts where the pack shows through)`)
    const folder = path.join(target, "public", "product")
    fs.mkdirSync(folder, { recursive: true })
    const saved = `label${index ? `-${index + 1}` : ""}${extension}`
    fs.copyFileSync(from, path.join(folder, saved))
    served.push(`/product/${saved}`)
    const name = form || had.form || "can"
    const shape = shapeOf(name, {})
    const size = sizeOf(from)
    if (shape && size) {
      const aspect = size[0] / size[1]
      const [w, h] = shape.label
      // A flat form takes a picture of its whole label's shape or of its front's (fitLabel's faces).
      const own = shape.kind === "turned" ? Math.abs(Math.log(aspect / (w / h))) <= 0.015 : fitLabel(shape, { aspect }).how === "cover"
      const lines = [`label${labels.length > 1 ? ` ${index + 1} (${path.basename(from)})` : ""}: ${size[0]} x ${size[1]} px on ${shape.is}, whose own label is ${w} x ${h} mm`]
      if (shape.kind === "turned") {
        // Laid as its own shape says: never stretched.
        const fit = fitLabel(shape, { aspect })
        lines.push(`  ${fit.note} (${Math.round(fit.band[0])} to ${Math.round(fit.band[1])} mm up the ${name})`)
        lines.push(`  ${(size[0] / (fit.round * fit.arc)).toFixed(1)} px a mm${size[0] / (fit.round * fit.arc) < 8 ? ": soft for a close-up (10 or more)" : ""}`)
      } else {
        // A flat form: covering a face, cropped from the middle, or whole inside it; never stretched.
        const fit = fitLabel(shape, { aspect })
        lines.push(`  ${fit.note}`)
      }
      if (!own) {
        const near = likelyFor(aspect, skill, SHAPES)
        lines.push(`  NOT the ${name}'s own shape (${(w / h).toFixed(3)} wide to 1 tall; this is ${aspect.toFixed(3)}).${near && near[0] !== name ? ` It has the shape of the label of ${near[1]} (${near[2]} x ${near[3]} mm): likely made for that.` : ""} Ask the owner which pack it is for, or for the ${name}'s own artwork (${w} x ${h} mm)${shape.kind === "turned" ? "; if the printer's drawing gives its size, put it on the product as wrap: [w, h] in mm" : "; the colour round it is the picture's edge colour unless the product names a ground"}.`)
      }
      console.log(lines.join("\n"))
    }
  }
  const labelled = served.length ? served : had.labels || []
  const kept = { label: labelled[0] || null, labels: labelled, form: form || had.form || null }
  fs.writeFileSync(file, source.replace(line[0], () => `export const ARTWORK = { label: ${JSON.stringify(kept.label)}, labels: ${JSON.stringify(kept.labels)}, form: ${JSON.stringify(kept.form)} }`))
  const said = served.length > 1 ? `the labels are ${served.join(", ")}, the product's variants in that order` : served.length ? `the label is ${served[0]}` : ""
  console.log(`product: ${said}${said && form ? ", " : ""}${form ? `the form is ${form}` : ""} (components/journey/world/artwork.js)`)
  if (served.length > 1) console.log(`  each variant is laid by its own picture's shape. The example names three; more flavours are added as \`variants\` in components/journey/world/world.js ({ id, label }), and the journeys turn to them by id.`)
}
