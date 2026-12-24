// The site's mark: paper in four pleats, two of them in shade.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <path fill="currentColor" d="M5 7L14.5 13V35L5 41z" />
      <path fill="currentColor" fillOpacity="0.5" d="M14.5 13L24 7V41L14.5 35z" />
      <path fill="currentColor" d="M24 7L33.5 13V35L24 41z" />
      <path fill="currentColor" fillOpacity="0.5" d="M33.5 13L43 7V41L33.5 35z" />
    </svg>
  )
}
