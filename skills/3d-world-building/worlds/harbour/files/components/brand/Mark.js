// The site's mark: the light at the end of the quay.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <path fill="currentColor" d="M18 11.5 24 5l6 6.5zM17.5 23.5h13L33.5 44h-19z" />
      <path fill="var(--j-accent, currentColor)" d="M20.5 13.5h7v6h-7z" />
      <path d="M16.5 21.2h15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 14 4.5 10M14 18.5 4.5 22.5M34 14l9.5-4M34 18.5l9.5 4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
