// The site's mark: one line in, and a lamp at the end of every strand.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <path d="M24 45V31M24 33Q21.6 25 4.01 26.7M24 33Q21.88 25 6.34 16.61M24 33Q22.76 25 13.7 8.86M24 33Q24 25 24 6M24 33Q25.24 25 34.3 8.86M24 33Q26.12 25 41.66 16.61M24 33Q26.4 25 43.99 26.7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="4.01" cy="26.7" r="3" fill="var(--j-accent, currentColor)" />
      <circle cx="6.34" cy="16.61" r="3" fill="var(--j-accent, currentColor)" />
      <circle cx="13.7" cy="8.86" r="3" fill="var(--j-accent, currentColor)" />
      <circle cx="24" cy="6" r="3" fill="var(--j-accent, currentColor)" />
      <circle cx="34.3" cy="8.86" r="3" fill="var(--j-accent, currentColor)" />
      <circle cx="41.66" cy="16.61" r="3" fill="var(--j-accent, currentColor)" />
      <circle cx="43.99" cy="26.7" r="3" fill="var(--j-accent, currentColor)" />
    </svg>
  )
}
