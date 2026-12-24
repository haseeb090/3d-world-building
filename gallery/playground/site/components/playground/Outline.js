import { SHAPES } from "../journey/world/shapes"

// The label's own outline at its true proportions, as a printer's sheet shows it: cut line, fold
// lines, crop marks at the corners, and the picture in it where the kit will lay it.
const ROOM = [290, 132] // px at the most

export default function Outline({ form, url, fit }) {
  const shape = SHAPES[form]
  const [W, H] = shape.label
  // The picture may be laid past the usual label (a tall one on a bottle): the sheet takes in both.
  const [u0, v0, u1, v1] = fit.turned ? fit.rect : [0, 0, 1, 1]
  const [left, right, top, foot] = [Math.min(0, u0) * W, Math.max(1, u1) * W, (1 - Math.max(1, v1)) * H, (1 - Math.min(0, v0)) * H]
  const scale = Math.min(ROOM[0] / (right - left), ROOM[1] / (foot - top)) // px a mm
  const mark = 13 / scale
  const gap = 5 / scale
  const [w, h, d] = shape.size
  const net = shape.kind === "box"
  const round = shape.bezel ? shape.corner - shape.bezel : shape.kind === "laptop" ? 5 : 0
  const cut = net ? `M0 ${d}H${d}V0H${d + w}V${d}H${W}V${d + h}H${d + w}V${H}H${d}V${d + h}H0Z` : null
  const folds = net ? [`M${d} ${d}V${d + h}`, `M${d + w} ${d}V${d + h}`, `M${d * 2 + w} ${d}V${d + h}`, `M${d} ${d}H${d + w}`, `M${d} ${d + h}H${d + w}`] : ["pouch", "card"].includes(shape.kind) ? [`M${W / 2} 0V${H}`] : []
  const corners = [[0, 0, -1, -1], [W, 0, 1, -1], [0, H, -1, 1], [W, H, 1, 1]]
  const box = [left - mark, top - mark, right - left + mark * 2, foot - top + mark * 2]
  const { rect } = fit
  return (
    <svg className="play-outline" viewBox={box.map((value) => value.toFixed(2)).join(" ")} style={{ width: `${(box[2] * scale) / 16}rem` }} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="play-cut">{fit.turned ? <rect x={left} y={top} width={right - left} height={foot - top} /> : cut ? <path d={cut} /> : <rect width={W} height={H} rx={round} />}</clipPath>
      </defs>
      {cut ? <path className="play-outline__sheet" d={cut} /> : <rect className="play-outline__sheet" width={W} height={H} rx={round} />}
      <image href={url} x={rect[0] * W} y={(1 - rect[3]) * H} width={(rect[2] - rect[0]) * W} height={(rect[3] - rect[1]) * H} preserveAspectRatio="none" clipPath="url(#play-cut)" />
      {folds.map((line) => <path key={line} className="play-outline__fold" d={line} />)}
      {cut ? <path className="play-outline__cut" d={cut} /> : <rect className="play-outline__cut" width={W} height={H} rx={round} />}
      {corners.map(([x, y, a, b]) => <path key={`${x} ${y}`} className="play-outline__mark" d={`M${x + a * gap} ${y}h${a * (mark - gap)}M${x} ${y + b * gap}v${b * (mark - gap)}`} />)}
    </svg>
  )
}
