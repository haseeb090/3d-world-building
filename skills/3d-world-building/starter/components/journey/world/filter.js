// The filter in front of the lens. Where words stand on the picture they need it dark behind them. A
// shade laid over it turns a bright sky to mud; a photographer holds a filter there instead, and the
// sky is still the sky, with less light in it. So does the last pass of the picture (FILTER_GLSL in
// darkroom.js): behind the words and at the head of the window there is less light, leaning to the
// theme's own night, the brightest parts held back the most.
//
// JourneyPage.js says where (setCopy in store.js), from the stylesheet's numbers: `--journey-shade`
// is how deep, `--journey-shade-foot` on a phone, `--journey-scrim` what it leans to. It says nothing
// where a site draws a shade of its own (`.journey-main::before`), or the scene there is light and
// the type dark. A scene that is not drawn as a picture has the stylesheet's shade.
const UP = 0.26 // seconds, roughly: it comes with the words
const DOWN = 0.13 // and is gone before the camera leaves

export const newFilter = () => ({ copy: null, depth: 0, head: 0, reach: 1 })

// What the shader that holds it is told (FILTER_GLSL), and the telling, for a window of this size.
export const filterUniforms = () => ({ uWhere: { value: [0, 0, 0, 0] }, uDeep: { value: [0, 0, 0, 0] }, uTint: { value: [1, 1, 1] } })
export function setFilter({ uWhere, uDeep, uTint }, { copy, depth, head, reach }, { width, height }) {
  if (copy) {
    uWhere.value = [copy.x / width, 1 - copy.y / height, width / copy.wide, height / copy.high]
    uTint.value = leaning(copy.tint)
  }
  uDeep.value = [depth, head, height / reach, copy?.edge ?? 0]
}

// One picture on. It is moved only while it is clear: where the words of one beat follow close on
// those of another, it goes and comes again. `still`: reduced motion, which cuts.
export function stepFilter(filter, copy, delta, still) {
  const cut = still || copy?.now
  if (copy) copy.now = false
  if (copy?.depth && (cut || filter.depth < 0.01 || filter.copy?.beat === copy.beat)) filter.copy = copy
  const deep = copy?.depth && filter.copy?.beat === copy.beat ? copy.depth : 0
  const step = (from, to) => (cut ? to : to + (from - to) * Math.exp(-delta / (to > from ? UP : DOWN)))
  filter.depth = step(filter.depth, deep)
  filter.head = step(filter.head, copy?.head ?? 0)
  filter.reach = copy?.reach || filter.reach
  return filter
}

// What a colour leans to: its share of each light against a grey as bright as it is.
export function leaning([r, g, b]) {
  const light = (value) => (value / 255) ** 2.2
  const [red, green, blue] = [light(r), light(g), light(b)]
  const grey = red * 0.2126 + green * 0.7152 + blue * 0.0722
  return grey < 1e-5 ? [1, 1, 1] : [red, green, blue].map((value) => Math.min(2, Math.max(0.45, value / grey)))
}
