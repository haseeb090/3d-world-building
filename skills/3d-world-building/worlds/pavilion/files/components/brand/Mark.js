// The site's mark: a flat roof on three columns, and the same again in the water.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M3 12h42" strokeWidth="4" />
      <path d="M11 13v10M24 13v10M37 13v10M3 24h42" strokeWidth="2" />
      <path d="M11 26v8M24 26v8M37 26v8" strokeWidth="2" opacity="0.5" />
      <path d="M3 36h42" strokeWidth="4" opacity="0.5" />
    </svg>
  )
}
