// The site's mark: two slopes, the river between them and the sun over it.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <path fill="currentColor" d="M2.5 11c6 2.5 11.5 9.5 15 16.5 2 4 .5 6-1 8.5-1.5 2.6-1 5 1.5 7.5H2.5zM45.5 7C38 11.5 31.5 19 27 26c-2.6 4-1.5 6.5.5 9 2 2.6 2.5 5.5.5 8.5h17.5z" />
      <circle cx="23" cy="11" r="5" fill="var(--j-accent, currentColor)" />
    </svg>
  )
}
