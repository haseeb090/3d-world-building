// The site's mark: the rim of a planet, and something small going round it.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <path d="M4 39a28 28 0 0 1 40 0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <circle cx="33" cy="15" r="4.5" fill="currentColor" />
    </svg>
  )
}
