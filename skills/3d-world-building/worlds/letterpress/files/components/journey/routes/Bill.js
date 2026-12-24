import Link from "next/link"
import { WIDTHS } from "../world/glyphs"

// The copy, set as a printed bill: every line of a title as large as fills the one width, whatever
// its length. How wide the face sets each letter is known (glyphs.js), so the sizes are worked out
// here and nothing is measured on the page. Capitals only: the stylesheet sets them so.
const widthOf = (line) => [...line.toUpperCase()].reduce((sum, letter) => sum + (WIDTHS[letter] ?? 640), 0) / 1000

function Title({ as: Tag, lines, id }) {
  return (
    <Tag id={id} className="bill__title">
      {lines.map((line, index) => (
        <span key={line} style={{ "--fill": (1 / widthOf(line)).toFixed(4) }}>{line}{index < lines.length - 1 ? " " : ""}</span>
      ))}
    </Tag>
  )
}

// A panel for each beat of a journey, from its words (copy.js). Real HTML, so search engines and
// screen readers read the same page the visitor rides through. `first` is what the opening is
// styled as: "hero" or "title".
export const billOf = (words, first) => function panel(key) {
  const copy = words[key]
  const opening = !Array.isArray(copy)
  const [title, text, link] = opening ? [copy.title, copy.lede, copy.action] : copy
  return (
    <div className={`journey-panel bill journey-panel--${opening ? `bare journey-panel--${first}` : "sheet"}`} data-journey-panel={key}>
      <Title as={opening ? "h1" : "h2"} lines={title} id={opening ? "journey-title" : undefined} />
      <p className={opening ? "journey-lede" : undefined}>{text}</p>
      {link && (opening ? <div className="journey-actions"><Link href={link[1]} className="primary-button">{link[0]}</Link></div> : <p><Link href={link[1]} className="text-link">{link[0]}</Link></p>)}
    </div>
  )
}
