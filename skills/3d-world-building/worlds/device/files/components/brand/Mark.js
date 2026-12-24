// Neap's mark, as it stands on the app: one tide, and the point that is now.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <path d="M4 30 C12 30 12 11 20 11 S30 36 37 36 S42 29 45 29" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <circle cx="20" cy="11" r="6" fill="var(--j-accent, currentColor)" />
    </svg>
  )
}
