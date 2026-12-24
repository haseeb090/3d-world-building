// The site's mark: the wheel on the door.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <circle cx="24" cy="25" r="13" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M24 20L24 6M28.76 23.45L42.07 19.13M26.94 29.05L35.17 40.37M21.06 29.05L12.83 40.37M19.24 23.45L5.93 19.13" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="5" r="3.1" fill="currentColor" /><circle cx="43.02" cy="18.82" r="3.1" fill="currentColor" /><circle cx="35.76" cy="41.18" r="3.1" fill="currentColor" /><circle cx="12.24" cy="41.18" r="3.1" fill="currentColor" /><circle cx="4.98" cy="18.82" r="3.1" fill="currentColor" />
      <circle cx="24" cy="25" r="4.6" fill="currentColor" />
    </svg>
  )
}
