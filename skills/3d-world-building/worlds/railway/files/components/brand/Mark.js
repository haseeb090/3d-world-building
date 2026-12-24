// The site's mark: a line of rail on three arches of stone.
export default function Mark({ className }) {
  return (
    <svg className={className} viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M2 14h44" strokeWidth="3.4" />
      <path d="M5 40V26a5.67 5.67 0 0 1 11.33 0v14M18.33 40V26a5.67 5.67 0 0 1 11.34 0v14M31.67 40V26a5.67 5.67 0 0 1 11.33 0v14" strokeWidth="2.6" />
    </svg>
  )
}
