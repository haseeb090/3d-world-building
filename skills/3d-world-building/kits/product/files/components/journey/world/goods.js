// The plain side of the product kit: what a world's PRODUCTS and SPRITES must look like, the
// cells of a sprite atlas, and the poses a journey may give them. Each check returns what is
// wrong in words, an empty list when all is well, for the tests (product.test.mjs) and for
// Products.js, which warns rather than draw something half made.
import { FINISH_NAMES } from "./finish.js"
import { FORM_NAMES, shapeOf } from "./shapes.js"

const real = (value) => Number.isFinite(value)
const point = (value) => Array.isArray(value) && value.length === 3 && value.every(real)
const turnOk = (value) => value === undefined || real(value) || point(value)
const finishOk = (spec) => (typeof spec === "string" ? FINISH_NAMES.includes(spec) : Boolean(spec) && FINISH_NAMES.includes(spec.kind))
const BOX_FACES = ["front", "back", "left", "right", "top", "bottom"]

// The names a product's pose may carry (journeys' `poses[id]`, and a product's own rest).
export const PRODUCT_POSE = ["at", "turn", "scale", "open", "apart", "peel", "variant", "drag", "spin", "pick", "rock", "flip", "tilt"]
// The way cut-outs move.
export const SPRITE_MOVES = ["orbit", "float", "burst", "fall", "rise", "whirl"]

export function checkProducts(list) {
  const wrong = []
  if (!Array.isArray(list)) return ["PRODUCTS is a list"]
  const ids = new Set()
  list.forEach((product, index) => {
    const name = product?.id || `product ${index}`
    if (typeof product?.id !== "string" || !product.id) wrong.push(`product ${index} has no id`)
    else if (ids.has(product.id)) wrong.push(`${name}: an id of its own`)
    ids.add(product?.id)
    const shape = typeof product?.form === "string" ? shapeOf(product.form, product) : product?.form && typeof product.form === "object" ? (Array.isArray(product.form.profile) && Array.isArray(product.form.band) ? shapeOf(product.form) : null) : null
    if (!shape) wrong.push(`${name}: form is one of ${FORM_NAMES.join(", ")}, or { profile, band }`)
    const pictures = product.variants?.length ? product.variants.map((variant) => variant.label) : [product.label]
    pictures.forEach((label, at) => {
      const each = typeof label === "string" && label.length > 0
      const faces = label && typeof label === "object" && Object.keys(label).every((face) => BOX_FACES.includes(face) && typeof label[face] === "string")
      if (!each && !(faces && shape?.kind === "box")) wrong.push(`${name}: picture ${at} is a path (or, for a box, one a face)`)
    })
    if (product.variants !== undefined) {
      if (!Array.isArray(product.variants) || !product.variants.length) wrong.push(`${name}: variants is a list of { id, label }`)
      else if (new Set(product.variants.map((variant) => variant.id)).size !== product.variants.length || product.variants.some((variant) => typeof variant.id !== "string")) wrong.push(`${name}: each variant has an id of its own`)
    }
    if (!point(product.at)) wrong.push(`${name}: at is [x, y, z]`)
    if (!(real(product.height) && product.height > 0)) wrong.push(`${name}: height is how tall it stands, in metres of the world`)
    if (!turnOk(product.turn)) wrong.push(`${name}: turn is radians, or [x, y, z]`)
    const finish = product.finish
    if (finish !== undefined && !finishOk(finish) && !(typeof finish === "object" && !finish.kind && Object.values(finish).every(finishOk))) wrong.push(`${name}: finish names one of ${FINISH_NAMES.join(", ")}`)
    if (product.maps !== undefined && !(product.maps && typeof product.maps === "object" && Object.entries(product.maps).every(([key, url]) => ["roughness", "metalness", "normal"].includes(key) && typeof url === "string"))) wrong.push(`${name}: maps is { roughness, metalness, normal }, each a path`)
    if (product.wrap !== undefined && !(shape?.kind === "turned" && Array.isArray(product.wrap) && product.wrap.length === 2 && product.wrap.every((mm) => real(mm) && mm > 0))) wrong.push(`${name}: wrap is a turned form's label at print size, [width, height] in mm`)
    if (product.front !== undefined && !(product.front >= 0 && product.front <= 1)) wrong.push(`${name}: front is a fraction across the label, 0 to 1 (0.5 its middle)`)
    if (product.ground !== undefined && typeof product.ground !== "string") wrong.push(`${name}: ground is a colour, the face's own round a picture of another shape`)
    if (product.liquid !== undefined && !(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(product.liquid) && shape?.liquid)) wrong.push(`${name}: liquid is a colour written #rrggbb, for a form that holds one (bottle, jar)`)
    if (product.layers !== undefined && !(Array.isArray(product.layers) && product.layers.every((layer) => typeof layer === "string") && !["turned", "tube"].includes(shape?.kind))) wrong.push(`${name}: layers is a list of paths, for a form with a flat face (box, pouch, card, phone, tablet, laptop)`)
    for (const flag of ["drag", "cold", "accent", "knock"]) if (product[flag] !== undefined && typeof product[flag] !== "boolean") wrong.push(`${name}: ${flag} is true or false`)
    if (product.under !== undefined && !(typeof product.under === "string" && product.under.length > 0 && pictures.every((label) => typeof label === "string"))) wrong.push(`${name}: under is the path of one picture, for a product whose label is one picture`)
    if (product.lens !== undefined && !(real(product.lens) && product.lens > 0 && product.lens <= 0.6)) wrong.push(`${name}: lens is its radius as a part of the product's height, up to 0.6`)
    if (product.tilt !== undefined && !(real(product.tilt) && product.tilt >= 0 && product.tilt <= 0.5)) wrong.push(`${name}: tilt is radians at most, up to 0.5`)
    if (product.shadow !== undefined && typeof product.shadow !== "boolean" && !(real(product.shadow) && product.shadow >= 0 && product.shadow <= 1)) wrong.push(`${name}: shadow is true, false, or how dark (0 to 1)`)
    if (product.beside !== undefined) {
      // One of a range by a lead: the lead comes before it in the list, and leaves it a picture.
      const lead = Array.isArray(product.beside) ? list.slice(0, index).find((other) => other?.id === product.beside[0]) : null
      if (!lead) wrong.push(`${name}: beside is [the id of a product earlier in the list, which of the pictures it is not showing]`)
      else if (!(Number.isInteger(product.beside[1]) && product.beside[1] >= 0 && product.beside[1] < (product.variants?.length || 0) - 1)) wrong.push(`${name}: beside's second number is 0 to ${Math.max(0, (product.variants?.length || 1) - 2)}: it has ${product.variants?.length || 0} pictures, and the lead shows one`)
    }
  })
  if (list.filter((product) => product.accent).length > 1) wrong.push("only one product leads the page's accent")
  return wrong
}

// An atlas's cells as [x, y, w, h], fractions of the picture from its top left. A set gives
// `cells` so, or `grid: [columns, rows]`, or `sheet`: the JSON a packing tool writes,
// { width, height, cells: [{ x, y, w, h }] } in pixels (`width`/`height` for w and h also do).
export function spriteCells(set) {
  if (Array.isArray(set.cells)) return set.cells
  if (Array.isArray(set.grid)) {
    const [columns, rows] = set.grid
    const cells = []
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) cells.push([column / columns, row / rows, 1 / columns, 1 / rows])
    return cells
  }
  if (set.sheet?.cells) {
    const { width, height } = set.sheet
    return set.sheet.cells.map((cell) => [cell.x / width, cell.y / height, (cell.w ?? cell.width) / width, (cell.h ?? cell.height) / height])
  }
  return []
}

export function checkSprites(list, products = []) {
  const wrong = []
  if (!Array.isArray(list)) return ["SPRITES is a list"]
  const ids = new Set()
  const byId = new Map(products.map((product) => [product.id, product]))
  list.forEach((set, index) => {
    const name = set?.id || `sprite set ${index}`
    if (typeof set?.id !== "string" || !set.id) wrong.push(`sprite set ${index} has no id`)
    else if (ids.has(set.id)) wrong.push(`${name}: an id of its own`)
    ids.add(set?.id)
    if (typeof set.atlas !== "string") wrong.push(`${name}: atlas is the path of a picture`)
    const cells = spriteCells(set)
    if (!cells.length) wrong.push(`${name}: give cells, grid or sheet`)
    if (!cells.every((cell) => cell.length === 4 && cell.every((value) => real(value) && value >= 0 && value <= 1) && cell[0] + cell[2] <= 1.0001 && cell[1] + cell[3] <= 1.0001 && cell[2] > 0 && cell[3] > 0)) wrong.push(`${name}: every cell lies inside the atlas`)
    if (set.use !== undefined && !(Array.isArray(set.use) && set.use.length && set.use.every((at) => Number.isInteger(at) && at >= 0 && at < cells.length))) wrong.push(`${name}: use names cells the atlas has`)
    if (!SPRITE_MOVES.includes(set.move)) wrong.push(`${name}: move is one of ${SPRITE_MOVES.join(", ")}`)
    if (!(Number.isInteger(set.count) && set.count > 0 && set.count <= 400)) wrong.push(`${name}: count is a whole number up to 400`)
    if (set.around !== undefined && !byId.has(set.around)) wrong.push(`${name}: goes round ${set.around}, which is not a product`)
    if (set.around === undefined && !point(set.at)) wrong.push(`${name}: stands round a product (around) or at [x, y, z]`)
    const owners = set.around ? [byId.get(set.around)] : [...byId.values()]
    if (set.variant !== undefined && !owners.some((product) => (product?.variants || []).some((variant) => variant.id === set.variant))) wrong.push(`${name}: shows with variant ${set.variant}, which ${set.around || "no product"} ${set.around ? "does not have" : "has"}`)
    if (!(real(set.size) && set.size > 0)) wrong.push(`${name}: size is how wide each is, in metres of the world`)
    if (set.shy !== undefined && !(real(set.shy) && set.shy > 0 && set.shy <= 0.3)) wrong.push(`${name}: shy is a part of the view, up to 0.3`)
  })
  const atlases = new Set(list.map((set) => set.atlas))
  for (const atlas of atlases) if (list.filter((set) => set.atlas === atlas).length > 12) wrong.push(`${atlas}: twelve sets an atlas at most`)
  return wrong
}

// What is wrong with a journey's poses for this world's products and cut-outs: a track named for
// one says only what it reads. A track of another name is another part's (a page's own Scene,
// another kit) and is left to it.
export function checkPoses(journey, products = [], sprites = []) {
  const wrong = []
  const byId = new Map(products.map((product) => [product.id, product]))
  const tracks = new Set(sprites.map((set) => set.track || set.id))
  for (const [id, stops] of Object.entries(journey.poses || {})) {
    const product = byId.get(id)
    if (!product && !tracks.has(id)) continue
    const names = product ? PRODUCT_POSE : ["amount"]
    for (const [, pose] of stops) {
      for (const [key, value] of Object.entries(pose)) {
        if (!names.includes(key)) wrong.push(`${journey.id}: poses.${id} has ${key}, which it does not read (${names.join(", ")})`)
        if (product && key === "variant" && !(product.variants || []).some((variant) => variant.id === value)) wrong.push(`${journey.id}: poses.${id} asks for variant ${value}, which it does not have`)
      }
    }
  }
  return wrong
}
