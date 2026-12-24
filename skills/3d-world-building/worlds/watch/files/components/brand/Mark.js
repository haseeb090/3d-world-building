// The site's mark: the watch, shut up in its case.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <circle cx="24" cy="29" r="15.5" fill="none" stroke="currentColor" strokeWidth="3" />
      <path fill="currentColor" d="M21 10h6v3.5h-6z" />
      <circle cx="24" cy="6" r="3.8" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M24 29v-9.5M24 29l6 4" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
