// The site's mark: a reel of thread, its end let out.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <path fill="currentColor" d="M12 5h20a2 2 0 0 1 2 2v3.5H10V7a2 2 0 0 1 2-2zM10 37.5h24V41a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2z" />
      <path d="M14 21.5l16-6.5M14 28l16-6.5M14 34.5 30 28" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 34.5c5 .5 5-7 9-6s1.5 10 5.5 9.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
