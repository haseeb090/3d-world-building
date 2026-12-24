import { SHAPES } from "../journey/world/shapes"

// The ten packs as small drawn silhouettes, cut from the kit's own measures (mm), the label's place
// left light. All in the page's ink: `currentColor` and the paper it stands on.
const outline = (profile) => {
  // From the foot up: a can's base is drawn up inside it, where a silhouette does not show it.
  const foot = profile.reduce((low, [, y], index) => (y <= profile[low][1] ? index : low), 0)
  const points = profile.slice(foot)
  const side = points.map(([r, y]) => `${r.toFixed(1)} ${(-y).toFixed(1)}`)
  const other = [...points].reverse().map(([r, y]) => `${(-r).toFixed(1)} ${(-y).toFixed(1)}`)
  return `M${[...side, ...other].join("L")}Z`
}
const sheet = (x, y, w, h, r = 0) => <rect className="play-pack__label" x={x} y={y} width={w} height={h} rx={r} />

function drawing(id) {
  const shape = SHAPES[id]
  const [w, h, d] = shape.size
  if (shape.kind === "turned") {
    const [low, high] = shape.band
    const wall = shape.profile.reduce((most, [r]) => Math.max(most, r), 0)
    // A jar's is a front label, seen a little narrower than the jar.
    const half = id === "jar" ? wall * 0.72 : wall
    return (
      <>
        <path d={outline(shape.profile)} />
        {(shape.cap || shape.lid) && <path d={outline(shape.cap || shape.lid)} />}
        {sheet(-half, -high, half * 2, high - low)}
      </>
    )
  }
  if (id === "tube") return (<><path d={outline(shape.profile)} /><path className="play-pack__label" d={outline([[18.4, 34], [20, 60], [24, 110], [26.4, 146]])} /></>)
  if (id === "pouch") return (<><path d={`M${-w / 2} ${-h}H${w / 2}Q${w * 0.47} ${-h * 0.5} ${w * 0.5} ${-h * 0.06}Q${w * 0.5} 0 ${w * 0.44} 0Q0 ${h * 0.045} ${-w * 0.44} 0Q${-w * 0.5} 0 ${-w * 0.5} ${-h * 0.06}Q${-w * 0.47} ${-h * 0.5} ${-w / 2} ${-h}Z`} />{sheet(-w * 0.34, -h * 0.76, w * 0.68, h * 0.56)}</>)
  // Seen from a corner, or it could be anything flat.
  if (id === "box") return (<><path d={`M${-w * 0.72} 0V${-h}L${-w * 0.42} ${-h - d * 0.42}H${w * 0.62}L${w * 0.62} ${-d * 0.42}L${w * 0.32} 0Z`} />{sheet(-w * 0.6, -h * 0.86, w * 0.8, h * 0.66)}</>)
  if (id === "laptop") return (<><rect x={-w * 0.42} y={-h} width={w * 0.84} height={h * 0.88} rx="9" />{sheet(-w * 0.385, -h * 0.955, w * 0.77, h * 0.77, 3)}<path d={`M${-w * 0.42} ${-h * 0.1}H${w * 0.42}L${w / 2} ${-h * 0.03}Q${w / 2} 0 ${w * 0.47} 0H${-w * 0.47}Q${-w / 2} 0 ${-w / 2} ${-h * 0.03}Z`} /></>)
  const rim = (w - shape.label[0]) / 2
  if (shape.bezel) return (<><rect x={-w / 2} y={-h} width={w} height={h} rx={shape.corner} />{sheet(-w / 2 + rim * 1.4, -h + rim * 1.4, w - rim * 2.8, h - rim * 2.8, shape.corner * 0.7)}</>)
  return (<><rect x={-w / 2} y={-h} width={w} height={h} rx={shape.corner || 0} />{sheet(-w * 0.4, -h * 0.84, w * 0.8, h * 0.68, 1.5)}</>)
}

// Real packs are of very different sizes: each is drawn a good deal of the way to one size, so that
// a phone can be made out beside a laptop, and still looks the smaller.
export default function Silhouette({ id }) {
  const [w, h, d] = SHAPES[id].size
  const wide = id === "box" ? w * 1.36 : w
  const tall = id === "box" ? h + d * 0.42 : h
  const scale = Math.min(44 / tall, 40 / wide) * Math.min(1, (Math.max(tall, wide) / 150) ** 0.18)
  return (
    <svg className="play-pack" viewBox={`-22 ${-46} 44 47`} aria-hidden="true" focusable="false">
      <g transform={`scale(${scale.toFixed(4)})`}>{drawing(id)}</g>
    </svg>
  )
}
