// The site's mark: the chip and its legs.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <rect x="11.5" y="11.5" width="25" height="25" rx="3" fill="none" stroke="currentColor" strokeWidth="3" />
      <rect x="19" y="19" width="10" height="10" rx="1" fill="var(--j-accent, currentColor)" />
      <path d="M17 9.5V4.5M24 9.5V4.5M31 9.5V4.5M17 43.5v-5M24 43.5v-5M31 43.5v-5M9.5 17h-5M9.5 24h-5M9.5 31h-5M43.5 17h-5M43.5 24h-5M43.5 31h-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
