// The site's mark: the bottle, half full.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <rect x="17" y="3.5" width="14" height="9" rx="2" fill="currentColor" />
      <path d="M20.5 14v4.5M27.5 14v4.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="8.5" y="18.5" width="31" height="25" rx="5" fill="none" stroke="currentColor" strokeWidth="3" />
      <path fill="var(--j-accent, currentColor)" d="M13 30h22v6a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3z" />
    </svg>
  )
}
