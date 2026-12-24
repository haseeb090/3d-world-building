// A heading as it would be sprayed through a stencil: capitals, with a bridge of bare wall across
// each letter that has an inside to hold (site.css cuts it out). Read aloud, it is plain words.
//   lines   the heading, one line of it an entry
const BRIDGES = { A: 50, B: 40, C: 52, D: 42, G: 50, H: 50, N: 0, O: 50, P: 42, Q: 50, R: 42, S: 50, U: 50 }

export default function Stencil({ as: Heading, lines, ...rest }) {
  return (
    <Heading {...rest} aria-label={lines.join(" ")}>
      {lines.map((line, row) => (
        <span key={line} className="stencil" aria-hidden="true">
          {[...line].map((letter, index) => {
            const at = BRIDGES[letter.toUpperCase()]
            return at ? <span key={index} style={{ "--bridge": `${at}%` }}>{letter}</span> : letter
          })}
          {row < lines.length - 1 && " "}
        </span>
      ))}
    </Heading>
  )
}
