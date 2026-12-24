// The site's mark: one frame, its holes down both sides, and a hill in it.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <rect x="3.5" y="7.5" width="41" height="33" rx="3" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M10.5 14.5v2M10.5 23v2M10.5 31.5v2M37.5 14.5v2M37.5 23v2M37.5 31.5v2" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path fill="currentColor" d="M15 36v-6.5c4-5.5 8.5-5 11.5-1.5 2-1.8 4.5-1.8 6.5.5V36z" />
      <circle cx="28" cy="18" r="3.6" fill="var(--j-accent, currentColor)" />
    </svg>
  )
}
