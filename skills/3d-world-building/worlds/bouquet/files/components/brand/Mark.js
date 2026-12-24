// The site's mark: one tulip and its two leaves.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <path fill="var(--j-accent, currentColor)" d="M24 27c-7.2 0-11.5-4.5-11.5-11.5V6l6 5.5L24 4l5.5 7.5 6-5.5v9.5C35.5 22.5 31.2 27 24 27z" />
      <path d="M24 27v17" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path fill="currentColor" d="M23 44.5C12.5 44.5 7 38 6 28.5c8.5.5 15 6 17 16zM25 44.5c10.5 0 16-6.5 17-16-8.5.5-15 6-17 16z" />
    </svg>
  )
}
