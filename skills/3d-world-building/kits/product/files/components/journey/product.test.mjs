// The product kit's own tests (node --test, no browser): every form is whole and takes a flat
// picture the right way round, the world's products, cut-outs and poses are well formed, the
// picture drawn with no WebGL maps the label as a real turn would, and every flavour's accent
// can still be read.
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import test from "node:test"
import * as THREE from "three"

import { drawProduct, wrapColumn, outline, widestAt } from "./product/wrap.js"
import { THEMES, button, contrast } from "./theme.js"
import { formVertices, labelGeometry, makeForm } from "./world/forms.js"
import { checkPoses, checkProducts, checkSprites, spriteCells } from "./world/goods.js"
import { COVER, FORM_NAMES, SHAPES, STRETCH, boxFlaps, boxShape, fitLabel, fitUv, frontTurn, glassOf, roundOf, shapeOf, unionFit } from "./world/shapes.js"
import { softboxes } from "./world/studio.js"
import * as world from "./world/world.js"

const journeys = []
for (const file of readdirSync(new URL("./journeys/", import.meta.url)).filter((name) => name.endsWith(".js") && name !== "rig.js" && !name.startsWith("_"))) {
  journeys.push(...(await import(new URL(`./journeys/${file}`, import.meta.url))).JOURNEYS)
}

test("every form is whole, within its budget, and its label lies 0 to 1", () => {
  for (const name of FORM_NAMES) {
    const { shape, parts } = makeForm(name)
    assert.ok(shape.label.every((side) => side > 0), `${name}: says the size of its label`)
    assert.ok(formVertices(name) < 40000, `${name}: ${formVertices(name)} vertices is over the budget`)
    for (const part of parts) {
      const points = part.geometry.attributes.position.array
      assert.ok(points.length > 0 && points.every(Number.isFinite), `${name} ${part.name}: no point is lost`)
      assert.ok(part.away.length === 3 && part.away.every(Number.isFinite), `${name} ${part.name}: knows where it goes apart`)
      if (part.role === "label" || part.role === "screen") {
        const uv = part.geometry.attributes.uv.array
        assert.ok(uv.every((value) => value >= -1e-6 && value <= 1 + 1e-6), `${name} ${part.name}: its picture runs 0 to 1`)
      }
    }
    assert.ok(parts.some((part) => part.role === "label" || part.role === "screen"), `${name}: takes a picture`)
  }
})

test("a turned form's own label lies where its band says, its middle at the front", () => {
  for (const name of ["can", "bottle", "jar"]) {
    const { shape, parts } = makeForm(name)
    const label = parts.find((part) => part.role === "label")
    assert.ok(Math.abs(roundOf(shape) - 2 * Math.PI * (label.wrap.radius - 0.15)) < 0.5, `${name}: ${roundOf(shape)} mm round`)
    const fit = fitLabel(shape)
    assert.ok(Math.abs(fit.band[0] - shape.band[0]) < 0.01 && Math.abs(fit.band[1] - shape.band[1]) < 0.01, `${name}: its band is where its own label lies`)
    assert.ok(shape.printable[0] <= shape.band[0] && shape.band[1] <= shape.printable[1], `${name}: its band is printable`)
    const points = label.geometry.attributes.position
    const uv = label.geometry.attributes.uv
    for (let index = 0; index < points.count; index++) {
      if (Math.abs(uv.getX(index) - 0.5) < 1e-6) assert.ok(points.getZ(index) > 0 && Math.abs(points.getX(index)) < 1e-6, `${name}: the middle of the picture is at the front`)
      if (Math.abs(uv.getX(index) - 0.75) < 1e-6) assert.ok(points.getX(index) > 0, `${name}: the picture reads left to right from the front`)
    }
  }
})

test("a label lies as its own shape says, never stretched more than 1.5%", () => {
  const can = SHAPES.can
  // A printer's 207 x 100 mm wrap: all the way round, 100 mm tall, onto the neck.
  const wrap = fitLabel(can, { wrap: [207, 100] })
  assert.equal(wrap.how, "round")
  assert.ok(Math.abs(wrap.band[1] - wrap.band[0] - 100) < 1e-9 && wrap.band[1] > 104, "runs onto the neck")
  assert.ok(Math.abs(wrap.stretch) <= STRETCH)
  // A picture of that shape alone lies the same.
  const picture = fitLabel(can, { aspect: 2445 / 1181 })
  assert.equal(picture.how, "round")
  // A wide band: all the way round, shorter. A narrow picture: the full printable height, a front label.
  const band = fitLabel(can, { aspect: 4 })
  assert.equal(band.arc, 1)
  assert.ok(Math.abs(band.band[1] - band.band[0] - roundOf(can) / 4) < 1e-9)
  const front = fitLabel(can, { aspect: 166.5 / 115 })
  assert.equal(front.how, "front")
  assert.deepEqual(front.band, can.printable)
  assert.ok(Math.abs(front.arc - (101 * (166.5 / 115)) / roundOf(can)) < 1e-9 && front.arc < 0.75, front.note)
  assert.match(front.note, /70% of the way round: a front label/)
  // A wrap too tall for the form is laid smaller, whole, never squeezed.
  const tall = fitLabel(can, { wrap: [166.5, 115] })
  assert.ok(tall.scale < 1 && Math.abs((tall.arc * roundOf(can)) / (tall.band[1] - tall.band[0]) - 166.5 / 115) < 1e-9)
  // Its part-way label is built part of the way round, centred on the front, and its v runs with height.
  const geometry = labelGeometry(can, front)
  const points = geometry.attributes.position
  const uv = geometry.attributes.uv
  let back = Infinity
  for (let index = 0; index < points.count; index++) {
    back = Math.min(back, points.getZ(index))
    assert.ok(Math.abs(uv.getY(index) - (points.getY(index) - front.band[0]) / (front.band[1] - front.band[0])) < 1e-6)
  }
  assert.ok(back > 33.3 * Math.cos(Math.PI * front.arc) - 0.5 && back < -15, "the back of the can is bare")
})

test("a box's faces lay out its net with nothing overlapping", () => {
  const [w, h, d] = [90, 150, 50]
  const { shape, parts } = makeForm("box", { size: [w, h, d] })
  assert.deepEqual(shape.label, boxShape([w, h, d]).label)
  const faces = parts.filter((part) => part.role === "label")
  assert.equal(faces.length, 6)
  const area = faces.reduce((sum, face) => sum + (face.net[1] - face.net[0]) * (face.net[3] - face.net[2]), 0)
  assert.ok(Math.abs(area - (2 * w * h + 2 * d * h + 2 * w * d) / (shape.label[0] * shape.label[1])) < 1e-9, "the faces cover the net's printed area once")
  for (const a of faces) for (const b of faces) {
    if (a === b) continue
    const apart = a.net[1] <= b.net[0] + 1e-9 || b.net[1] <= a.net[0] + 1e-9 || a.net[3] <= b.net[2] + 1e-9 || b.net[3] <= a.net[2] + 1e-9
    assert.ok(apart, `${a.face} and ${b.face} do not overlap in the net`)
  }
})

test("the products check catches what would be drawn wrong", () => {
  const good = { id: "can", form: "can", label: "/a.png", at: [0, 0, 0], height: 1.15 }
  assert.deepEqual(checkProducts([good]), [])
  assert.deepEqual(checkProducts([{ ...good, form: { profile: [[20, 0], [20, 80]], band: [10, 70] } }]), [])
  assert.ok(checkProducts([good, good]).length > 0, "two of one id")
  assert.ok(checkProducts([{ ...good, form: "vase" }]).length > 0, "a form there is not")
  assert.ok(checkProducts([{ ...good, label: undefined }]).length > 0, "no picture")
  assert.ok(checkProducts([{ ...good, finish: "chrome" }]).length > 0, "a finish there is not")
  assert.ok(checkProducts([{ ...good, variants: [{ id: "a", label: "/a.png" }, { id: "a", label: "/b.png" }] }]).length > 0, "two variants of one id")
  assert.deepEqual(checkProducts([{ ...good, form: "box", label: { front: "/f.png", back: "/b.png" } }]), [], "a box may take a picture a face")
  assert.deepEqual(checkProducts([{ ...good, maps: { roughness: "/r.png", normal: "/n.png" } }]), [], "foil and embossing maps")
  assert.ok(checkProducts([{ ...good, maps: { foil: "/f.png" } }]).length > 0, "a map there is not")
})

test("what a product does to the hand is asked for in the terms it reads", () => {
  const good = { id: "can", form: "can", label: "/a.png", at: [0, 0, 0], height: 1.15 }
  assert.deepEqual(checkProducts([{ ...good, knock: true, tilt: 0.14, under: "/inside.png", lens: 0.2 }]), [])
  assert.ok(checkProducts([{ ...good, knock: 1 }]).length > 0, "knock is true or false")
  assert.ok(checkProducts([{ ...good, tilt: 0.9 }]).length > 0, "a lean past half a radian")
  assert.ok(checkProducts([{ ...good, under: "/inside.png", lens: 0.8 }]).length > 0, "a lens wider than the product")
  assert.ok(checkProducts([{ ...good, form: "box", label: { front: "/f.png", back: "/b.png" }, under: "/inside.png" }]).length > 0, "a lens needs a label that is one picture")
  // A pose may turn it over and say how far it leans; cut-outs may whirl and be shy of the hand.
  assert.deepEqual(checkPoses({ id: "home", poses: { can: [[0, { flip: Math.PI, tilt: 0.1 }]] } }, [good]), [])
  assert.ok(checkPoses({ id: "home", poses: { can: [[0, { tumble: 1 }]] } }, [good]).length > 0, "a pose it does not read")
  const set = { id: "a", atlas: "/a.png", grid: [2, 2], move: "whirl", count: 8, at: [0, 0, 0], size: 0.2 }
  assert.deepEqual(checkSprites([{ ...set, shy: 0.14 }]), [])
  assert.ok(checkSprites([{ ...set, shy: 2 }]).length > 0, "shy of the whole view")
})

test("this world's products, cut-outs and poses are well formed", () => {
  const products = world.PRODUCTS || []
  const sprites = world.SPRITES || []
  assert.deepEqual(checkProducts(products), [])
  assert.deepEqual(checkSprites(sprites, products), [])
  for (const journey of journeys) assert.deepEqual(checkPoses(journey, products, sprites), [])
})

test("the picture with no WebGL turns the label as the scene does", () => {
  assert.equal(wrapColumn(0, 0), 0.5, "the middle of the body shows the middle of the label")
  assert.ok(Math.abs(wrapColumn(1, 0) - 0.75) < 1e-9 && Math.abs(wrapColumn(-1, 0) - 0.25) < 1e-9, "the edges show a quarter round either way")
  assert.ok(Math.abs(wrapColumn(0, Math.PI / 2) - 0.25) < 1e-9, "a quarter turn brings the label's first quarter to the front")
  assert.ok(Math.abs(wrapColumn(0, Math.PI * 2) - 0.5) < 1e-9, "a whole turn comes home")
  // A product's `front`: that fraction across the label faces the camera at turn 0.
  assert.ok(Math.abs(wrapColumn(0, frontTurn({ front: 0.31 })) - 0.31) < 1e-9, "front 0.31 faces the camera at turn 0")
  assert.equal(frontTurn({}), 0, "no front: the label's middle faces it")
  assert.ok(Math.abs(frontTurn({ front: 0.25 }, 0.6) - 0.6 * (Math.PI / 2)) < 1e-9, "on a front label the turn is that share of its arc")
  for (let across = -0.9; across < 0.9; across += 0.1) assert.ok(wrapColumn(across + 0.1, 0) > wrapColumn(across, 0), "left to right across the body")
  // Near the edge a column of the body covers more of the label than in the middle.
  assert.ok(wrapColumn(1, 0) - wrapColumn(0.9, 0) > wrapColumn(0.1, 0) - wrapColumn(0, 0))
  const can = outline(SHAPES.can)
  assert.ok(can.every(([r]) => r >= 0) && Math.max(...can.map(([r]) => r)) === 33.1, "the can's outline is its widest")
  assert.ok(widestAt(SHAPES.can.profile, 5) > 29, "the base is read at its outside, not the dome inside it")
})

test("an atlas's cells lie inside it", () => {
  const grid = spriteCells({ grid: [3, 2] })
  assert.equal(grid.length, 6)
  assert.ok(grid.every(([x, y, w, h]) => x >= 0 && y >= 0 && x + w <= 1 + 1e-9 && y + h <= 1 + 1e-9))
  assert.deepEqual(spriteCells({ sheet: { width: 200, height: 100, cells: [{ x: 100, y: 0, w: 100, h: 50 }] } }), [[0.5, 0, 0.5, 0.5]])
  assert.ok(checkSprites([{ id: "a", atlas: "/a.png", grid: [2, 2], move: "orbit", count: 8, at: [0, 0, 0], size: 0.2 }]).length === 0)
  assert.ok(checkSprites([{ id: "a", atlas: "/a.png", cells: [[0.8, 0, 0.4, 0.5]], move: "orbit", count: 8, at: [0, 0, 0], size: 0.2 }]).length > 0, "a cell off the atlas")
  assert.ok(checkSprites([{ id: "a", atlas: "/a.png", grid: [2, 2], move: "spiral", count: 8, at: [0, 0, 0], size: 0.2 }]).length > 0, "a move there is not")
})

test("every flavour's accent can still be read", () => {
  for (const [id, theme] of Object.entries(THEMES)) {
    for (const [variant, change] of Object.entries(theme.variants || {})) {
      const [fill, text] = button({ ...theme, ...change })
      assert.ok(contrast(fill, text) >= 4.5, `${id} ${variant}: the button reads`)
    }
  }
  assert.ok(shapeOf("device", { kind: "laptop" }).kind === "laptop")
})

test("every file the kit loads by address goes through asset(), so a site under a base path finds it", async () => {
  const { asset } = await import("./asset.js")
  assert.equal(asset("blob:x"), "blob:x")
  for (const file of ["world/Products.js", "world/Sprites.js", "product/IllusionStage.js", "product/Picture.js"]) {
    const source = readFileSync(new URL(`./${file}`, import.meta.url), "utf8")
    const loads = source.match(/\.src = [^\n]+|loadAsync\([^\n)]*\)/g) || []
    assert.ok(loads.length, `${file}: loads something`)
    for (const load of loads) assert.match(load, /asset\(/, `${file}: ${load} skips asset()`)
  }
})

test("a picture on a flat form covers a face cropped, or stands inside it whole: never stretched", () => {
  for (const name of FORM_NAMES) {
    const shape = shapeOf(name)
    if (shape.kind === "turned") continue
    const [W, H] = shape.label
    for (const aspect of [0.3, 0.46, 0.64, 1, 1.12, 1.6, 2.08, 3.17, 5]) {
      const fit = fitLabel(shape, { aspect })
      const [u0, v0, u1, v1] = fit.rect
      const [a0, b0, a1, b1] = fit.target
      assert.ok(Math.abs(((u1 - u0) * W) / ((v1 - v0) * H) / aspect - 1) < 1e-9, `${name} ${aspect}: the picture keeps its shape`)
      assert.ok(!/stretch|squeez/.test(fit.note), `${name} ${aspect}: ${fit.note}`)
      if (fit.how === "cover") {
        assert.ok(u0 <= a0 + 1e-9 && v0 <= b0 + 1e-9 && u1 >= a1 - 1e-9 && v1 >= b1 - 1e-9 && fit.crop <= 1 - Math.exp(-COVER) + 1e-9, `${name} ${aspect}: covers its ${fit.face}, cropped a little`)
      } else {
        assert.ok(u0 >= a0 - 1e-9 && v0 >= b0 - 1e-9 && u1 <= a1 + 1e-9 && v1 <= b1 + 1e-9, `${name} ${aspect}: stands inside its ${fit.face}`)
      }
    }
  }
  assert.equal(fitLabel(shapeOf("card"), { aspect: 1 }).face, "front")
  assert.equal(fitLabel(shapeOf("card"), { aspect: 171.2 / 54 }).note, "covers the front and back as it is")
})

test("glass shows what it holds in a colour of its own, never a dark fill", () => {
  const light = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0)
  for (const form of ["bottle", "jar"]) {
    const clear = glassOf({ finish: { body: { kind: "glass", tint: "clear" } } }, shapeOf(form))
    assert.ok(light(clear.seen) > 0.45, `${form}: clear glass holds something light (${clear.seen})`)
    for (const tint of ["amber", "green", "blue", "frosted"]) assert.ok(light(glassOf({ finish: { body: { kind: "glass", tint } } }, shapeOf(form)).seen) > 0.1, `${form} ${tint}`)
  }
  assert.equal(glassOf({ liquid: "#d0e4ea" }, shapeOf("bottle")).seen, "#d0e4ea")
  assert.equal(glassOf({}, shapeOf("can")), null)
})

// A 2D context that keeps what is drawn with each picture, for the tests: enough of the canvas's
// own calls for wrap.js, drawing nothing.
function recorder() {
  const drawn = []
  const gradient = { addColorStop() {} }
  const context = new Proxy({ drawImage: (image, ...rest) => drawn.push([image, ...rest]), createLinearGradient: () => gradient, createRadialGradient: () => gradient }, { get: (target, name) => (name in target ? target[name] : () => {}), set: () => true })
  return { context, drawn }
}
globalThis.Path2D ??= class { moveTo() {} lineTo() {} ellipse() {} closePath() {} }

test("each variant lies by its own shape, wrapped, peeled and in 2D: never stretched to the first's", () => {
  const can = SHAPES.can
  // The can's own label and a slim can's (1.448 to 1), as two flavours of one product.
  const fits = [fitLabel(can, { aspect: 2.08 }), fitLabel(can, { aspect: 1.448 })]
  const union = unionFit(fits)
  for (const [index, fit] of fits.entries()) {
    // Its own fit keeps its shape...
    const aspect = [2.08, 1.448][index]
    assert.ok(Math.abs((fit.round * fit.arc) / (fit.band[1] - fit.band[0]) / aspect - 1) <= STRETCH, `variant ${index}: its own fit keeps its shape`)
    // ...and the label's geometry, which takes in both, shows it there and only there.
    assert.ok(union.arc >= fit.arc && union.band[0] <= fit.band[0] && union.band[1] >= fit.band[1], `variant ${index}: inside the label`)
    const halfArc = fit.arc / union.arc / 2
    const [u0, v0] = fitUv(union, fit, [0.5 - halfArc, (fit.band[0] - union.band[0]) / (union.band[1] - union.band[0])])
    const [u1, v1] = fitUv(union, fit, [0.5 + halfArc, (fit.band[1] - union.band[0]) / (union.band[1] - union.band[0])])
    assert.ok([u0, v0].every((x) => Math.abs(x) < 1e-9) && [u1, v1].every((x) => Math.abs(x - 1) < 1e-9), `variant ${index}: its corners are the picture's`)
  }
  assert.notDeepEqual(fits[0].band, fits[1].band, "the two lie differently")
  // In 2D, mid-change, each picture is drawn as tall as its own band.
  const { context, drawn } = recorder()
  const now = { width: 2080, height: 1000 }
  const next = { width: 1448, height: 1000 }
  drawProduct(context, { form: "can" }, { cx: 200, foot: 400, height: 300 }, { turn: 0 }, { now, next, fade: 0.5 })
  const mm = 300 / can.size[1]
  for (const [image, fit] of [[now, fits[0]], [next, fits[1]]]) {
    const strips = drawn.filter(([picture]) => picture === image)
    assert.ok(strips.length > 50, "drawn column by column")
    assert.ok(strips.every((strip) => Math.abs(strip[8] - (fit.band[1] - fit.band[0]) * mm) < 1e-6), "as tall as its own band")
  }
})

test("the 2D picture draws the label when a pose's turn is [x, y, z]", () => {
  const label = { width: 2080, height: 1000 }
  const columns = (turn) => {
    const { context, drawn } = recorder()
    drawProduct(context, { form: "can" }, { cx: 200, foot: 400, height: 300 }, { turn }, { now: label })
    return drawn.filter(([picture]) => picture === label)
  }
  const tipped = columns([0.3, 1.1, 0.25])
  assert.ok(tipped.length > 50 && tipped.every((strip) => strip.slice(1).every(Number.isFinite)), "the label is drawn, at real places")
  assert.deepEqual(tipped.map((strip) => strip[1]), columns(1.1).map((strip) => strip[1]), "as the same turn about the vertical shows it")
})

test("a carton has the flaps that close it, each hung from a panel, and an inner bag only when asked", () => {
  const size = [82, 148, 54]
  const { parts } = makeForm("box", { size, bag: true })
  // A flap is board with no print of its own: not a panel, nor a panel's inside.
  const flaps = parts.filter((part) => part.hinge && part.role !== "label" && !part.name.endsWith("-inside"))
  assert.deepEqual(flaps.map((part) => part.face).sort(), ["dust-left", "dust-left-bottom", "dust-right", "dust-right-bottom", "glue", "tuck", "tuck-bottom"])
  const panels = new Set(parts.filter((part) => part.role === "label").map((part) => part.face))
  for (const flap of flaps) assert.ok(panels.has(flap.parent), `${flap.face} hangs from a panel`)
  const { tuck, dust } = boxFlaps(size)
  assert.ok(tuck < size[2] && dust * 2 < size[0], "the tuck goes in behind the front, and the dust flaps do not meet")
  assert.ok(parts.some((part) => part.name === "bag"), "the bag that was asked for")
  assert.ok(!makeForm("box", { size }).parts.some((part) => part.name === "bag"), "no bag unless asked")
})

test("the studio's cast shadow is a picture the site has, and the set shades no more feet than it can", () => {
  const studio = world.STUDIO || {}
  if (studio.gobo) {
    assert.ok(existsSync(new URL(`../../public${studio.gobo.map}`, import.meta.url)), `${studio.gobo.map} is in public/`)
    assert.ok(new Set(studio.gobo.toward.map(Math.sign)).size > 0 && Math.hypot(...studio.gobo.toward) > 0, "the light travels some way")
  }
  assert.ok((studio.contact || []).length <= 4, "four feet at most (Set.js)")
  for (const piece of world.SET || []) assert.ok(!piece.mottle || [piece.mottle].flat()[0] <= 0.2, "a backdrop is clouded a little, not blotched")
})

test("what stands on the set is whole, and comes and goes with something the site has", () => {
  const shown = new Set((world.PRODUCTS || []).flatMap((product) => (product.variants || []).map((variant) => variant.id)))
  for (const [index, piece] of (world.SET || []).entries()) {
    assert.ok(piece.geometry.attributes.position.array.every(Number.isFinite), `piece ${index} of the set: no point is lost`)
    if (piece.variant) assert.ok(shown.has(piece.variant), `piece ${index} of the set comes with "${piece.variant}", which no product has: ${[...shown].join(", ")}`)
    if (piece.track) assert.ok(journeys.some((journey) => journey.poses?.[piece.track]), `piece ${index} of the set is there while "${piece.track}" says so, and no page has that track`)
    for (const file of [piece.map, piece.relief].filter(Boolean)) {
      assert.ok(existsSync(new URL(`../../public${file}`, import.meta.url)), `piece ${index} of the set: public${file} is not there`)
      assert.ok(piece.geometry.attributes.uv, `piece ${index} of the set wears a picture: build it with createBuilder({ mapped: true })`)
    }
  }
})

test("a studio's softboxes stand round the thing, whatever its size, and look at it", () => {
  for (const [at, height] of [[[0, 0, 0], 2.4], [[3, 1, -2], 0.3]]) {
    const middle = [at[0], at[1] + height / 2, at[2]]
    for (const [index, { at: from, to, size, power }] of softboxes(at, height).entries()) {
      assert.deepEqual(to.map((n) => +n.toFixed(6)), middle.map((n) => +n.toFixed(6)), `box ${index} looks at its middle`)
      const far = Math.hypot(...from.map((value, axis) => value - middle[axis]))
      assert.ok(far > height * 1.5 && far < height * 6 && size.every((side) => side > 0) && power > 0 && power <= 6, `box ${index} stands clear of it, as far off as it is tall`)
    }
  }
})

test("a range by a lead shows the pictures the lead is not showing, and the checks know it", async () => {
  const { besideVariant } = await import("./product/choice.js")
  const variants = [{ id: "a" }, { id: "b" }, { id: "c" }]
  assert.deepEqual([besideVariant(variants, "a", 0), besideVariant(variants, "a", 1)], ["b", "c"])
  assert.deepEqual([besideVariant(variants, "b", 0), besideVariant(variants, "b", 1)], ["a", "c"])
  const lead = { id: "lead", form: "can", at: [0, 0, 0], height: 1, variants: variants.map((variant) => ({ ...variant, label: "/x.png" })) }
  assert.deepEqual(checkProducts([lead, { ...lead, id: "other", beside: ["lead", 1] }]), [])
  assert.equal(checkProducts([lead, { ...lead, id: "other", beside: ["lead", 2] }]).length, 1, "the lead shows one: two are left")
  assert.equal(checkProducts([{ ...lead, id: "other", beside: ["lead", 0] }, lead]).length, 1, "the lead comes first")
})

test("a can's mouth is a hole in its lid, shut by what the tab pushes in, with the drink behind it", () => {
  const { lid, tear, tab, mouth } = Object.fromEntries(makeForm("can").parts.map((part) => [part.name, part]))
  const top = SHAPES.can.lid[SHAPES.can.lid.length - 1][1]
  const under = (part, x, z) => new THREE.Raycaster(new THREE.Vector3(x, 200, z), new THREE.Vector3(0, -1, 0)).intersectObject(new THREE.Mesh(part.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))).length
  for (const [x, z] of [[0.1, 11.8], [8, 11.8], [-8, 13], [0.1, 18.5]]) {
    assert.equal(under(lid, x, z), 0, "the lid is whole over its mouth")
    assert.ok(under(tear, x, z), "the mouth is not shut")
  }
  assert.ok(under(lid, 0.1, -15) && under(lid, 18, 0.1), "the lid has a hole where it should have none")
  // Its hinge is under the tab's nose, and it folds down into the can.
  tab.geometry.computeBoundingBox()
  assert.ok(tear.open.pivot[2] < tab.geometry.boundingBox.max.z && tab.geometry.boundingBox.min.y > top - 0.5, "the tab does not reach over the mouth")
  assert.ok(new THREE.Vector3(0, 0, 14).applyAxisAngle(new THREE.Vector3(...tear.open.axis), tear.open.angle).y < -10, "what gives way does not fold down")
  mouth.geometry.computeBoundingBox()
  assert.ok(mouth.geometry.boundingBox.max.y < top - 4, "the drink stands too near the lid")
  // Its ups and downs, and the light on it, are numbers a picture can hold.
  for (let step = 0; step < 400; step++) {
    const [height, light] = lid.relief.at(((step % 20) - 10) * 2.3, (Math.floor(step / 20) - 10) * 2.3)
    assert.ok(Math.abs(height) < 1.5 && light > 0.1 && light <= 1, "the lid's ups and downs")
  }
})
