// The site's mark: an anvil, and on it the hot bar. In the header, and in the loader while the
// scene comes up.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <path fill="currentColor" d="M2 18.5C8 18 12.5 17.6 17 17.5V16h29v8c-5.4.4-9.2 2.6-10 6.4-.6 3 1.9 5.4 7 6.6v5H14v-5c5-1.2 7.5-3.6 7-6.6-.6-3.2-3.6-5.4-8-6.6C8.4 22.6 4.6 21.2 2 18.5Z" />
      <path fill="var(--j-accent, currentColor)" d="M22 8.5h17V13H22z" />
    </svg>
  )
}
