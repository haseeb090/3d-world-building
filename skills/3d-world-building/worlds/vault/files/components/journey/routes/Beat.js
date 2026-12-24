import Link from "next/link"

// A beat's words at the foot of the window: its heading, and beside it two columns. The last of
// them may be a link.
export function Beat({ name, copy: [title, words, last] }) {
  return (
    <div className="journey-panel journey-panel--sheet" data-journey-panel={name}>
      <h2>{title}</h2>
      <p>{words}</p>
      <p>{Array.isArray(last) ? <Link href={last[1]} className="text-link">{last[0]}</Link> : last}</p>
    </div>
  )
}
