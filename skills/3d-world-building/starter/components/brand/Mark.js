// The site's mark: in the header, and in the loader while the scene comes up. A plain stand-in, a
// ring with a dot: replace it with the subject's own.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="24" cy="24" r="5" fill="currentColor" />
    </svg>
  )
}
