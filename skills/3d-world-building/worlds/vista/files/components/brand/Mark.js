// The site's mark: three ridges, one behind the other.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <circle cx="33" cy="10.5" r="4.5" fill="var(--j-accent, currentColor)" />
      <path fill="currentColor" fillOpacity="0.4" d="M3 26l10-9.5 7 6 8.5-7.5 8 7.5 3.5-3 5 4.5v19.5H3z" />
      <path fill="currentColor" fillOpacity="0.5" d="M3 34.5l7-4.5 8 5 9-8 9 7 9-4.5v14H3z" />
      <path fill="currentColor" d="M3 43.5V41l9-3.5 9 3 11-5 13 6v2z" />
    </svg>
  )
}
