// The site's mark: a door, seen through a door, seen through a door.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <path d="M6 43V6h36v37" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14.5 43V16h19v27" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path fill="var(--j-accent, currentColor)" d="M20.5 43V26h7v17z" />
    </svg>
  )
}
